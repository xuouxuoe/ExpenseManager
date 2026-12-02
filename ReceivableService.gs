/**
 * ReceivableService.gs — ลูกหนี้ / เงินให้ยืม (อนุมัติ 2026-12-02, docs/receivables-plan.md)
 *
 * - Debtors: ผู้ยืม (master; ไม่เก็บเลขบัตร/เบอร์/เลขบัญชี) · Receivables: หนึ่งก้อนเงินให้ยืม
 * - เงินเคลื่อนไหวจริงอยู่ใน Transactions ที่มี receivable_id:
 *     LEND (ให้ยืม: เงินออกจากบัญชีสินทรัพย์ ไม่ใช่รายจ่าย)
 *     COLLECT (รับคืนเงินต้น: เงินเข้า ไม่ใช่รายรับ)
 *     WRITE_OFF (ตัดหนี้สูญ: รับรู้รายจ่ายหมวดที่เลือก ไม่มีเงินเคลื่อนไหว)
 *     INCOME (ดอกเบี้ยรับ: รายรับปกติ ไม่ลดยอดค้าง)
 * - ยอดค้าง = Σ LEND − Σ COLLECT − Σ WRITE_OFF (รายการกลับรายการมีผลตรงข้าม) คำนวณจาก Transactions เสมอ
 *   คอลัมน์ derived ใน Receivables เขียนใหม่ทุกครั้งที่มี activity (สำหรับ Pivot) หน้าจอคำนวณสด
 * - ลูกหนี้ไม่นับใน "เงินที่ใช้ได้จริง" และไม่รวมในสินทรัพย์รวม (แสดงแยก)
 * - แผนรับคืนรายงวด (R5, docs/receivables-plan.md §10): ReceivableSchedules หนึ่งแถวต่องวด (เงินต้นเท่านั้น)
 *   ยอดรับคืน + ตัดหนี้สูญ ตัดเข้างวดแบบงวดเก่าก่อน (FIFO ตามลำดับ receivable_schedule_id ที่สร้าง) ไม่มีตาราง allocation
 *   ปรับ/ยกเลิกแผน: งวดที่ได้รับครบคงไว้, งวดที่ได้รับบางส่วนลด amount_due เท่ายอดที่ได้รับ, งวดที่ยังไม่ได้รับ is_cancelled
 */
var Receivables = (function () {
  var SHEET = 'Receivables';
  var DEBTORS = 'Debtors';
  var TX = 'Transactions';
  var SCHED = 'ReceivableSchedules';
  var MAX_INSTALLMENTS = 120;
  var ACTIONS = ['LEND', 'COLLECT', 'WRITE_OFF', 'INTEREST'];
  var ACTION_PREFIX = { LEND: 'ให้ยืมเพิ่ม: ', COLLECT: 'รับคืน: ', WRITE_OFF: 'ตัดหนี้สูญ: ', INTEREST: 'ดอกเบี้ยรับ: ' };

  function sat(v) { return Validation.toSatang(v, 'amount', { allowZero: true }); }
  function baht(v) { return Validation.fromSatang(v); }
  function fail(field, message) { return Util.AppError('VALIDATION_RECEIVABLE', message, { field: field }); }
  function normalizeName(text) { return String(text || '').trim().replace(/\s+/g, ' ').toLowerCase(); }

  function daysBetween(fromIso, toIso) {
    var a = fromIso.split('-').map(Number);
    var b = toIso.split('-').map(Number);
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }

  // ---------- คำนวณยอด ----------

  /** รายการธุรกรรมของลูกหนี้แต่ละก้อน (รวมรายการกลับรายการ) เรียงตามวันที่/เวลาบันทึก */
  function groupTransactions(transactions) {
    var out = Object.create(null);
    transactions.forEach(function (t) {
      if (Validation.isBlank(t.receivable_id)) return;
      (out[t.receivable_id] = out[t.receivable_id] || []).push(t);
    });
    Object.keys(out).forEach(function (id) {
      out[id].sort(function (a, b) {
        return a.transaction_date.localeCompare(b.transaction_date) || String(a.created_at).localeCompare(String(b.created_at));
      });
    });
    return out;
  }

  /** ยอดของลูกหนี้หนึ่งก้อน (สตางค์) จากธุรกรรมที่เชื่อม */
  function totalsOf(txs) {
    var t = { lent: 0, collected: 0, writtenOff: 0, interest: 0, outstanding: 0, settledDate: '', lastDate: '' };
    (txs || []).forEach(function (tx) {
      var a = Validation.toSatang(tx.amount, 'amount');
      var sign = Validation.isBlank(tx.reversal_of) ? 1 : -1;
      if (tx.transaction_type === 'LEND') t.lent += sign * a;
      else if (tx.transaction_type === 'COLLECT') t.collected += sign * a;
      else if (tx.transaction_type === 'WRITE_OFF') t.writtenOff += sign * a;
      else if (tx.transaction_type === 'INCOME') t.interest += sign * a;
      else return;
      var before = t.outstanding;
      t.outstanding = t.lent - t.collected - t.writtenOff;
      if (t.outstanding <= 0 && before > 0) t.settledDate = tx.transaction_date;
      else if (t.outstanding > 0) t.settledDate = '';
      t.lastDate = tx.transaction_date;
    });
    return t;
  }

  function statusOf(t) {
    if (t.lent <= 0) return 'CANCELLED';
    if (t.outstanding > 0) return (t.collected + t.writtenOff) > 0 ? 'PARTIAL' : 'OPEN';
    return t.writtenOff > 0 ? 'WRITTEN_OFF' : 'SETTLED';
  }

  /** ช่วงอายุหนี้: NOT_DUE (ยังไม่ถึง/ไม่ระบุวันนัด), D1_30, D31_90, D90_PLUS */
  function agingOf(dueDate, outstanding, today) {
    if (outstanding <= 0 || Validation.isBlank(dueDate) || dueDate >= today) return 'NOT_DUE';
    var days = daysBetween(dueDate, today);
    if (days <= 30) return 'D1_30';
    if (days <= 90) return 'D31_90';
    return 'D90_PLUS';
  }

  // ---------- แผนรับคืนรายงวด ----------

  function ymOf(iso) { return Number(iso.slice(0, 7).replace('-', '')); }

  function groupSchedules(rows) {
    var out = Object.create(null);
    rows.forEach(function (r) { (out[r.receivable_id] = out[r.receivable_id] || []).push(r); });
    return out;
  }

  function orderSchedule(a, b) {
    // running number เพิ่มตามลำดับที่สร้าง (แผนเก่าก่อน งวดตามลำดับในแผน) จึงใช้เป็นลำดับตัดยอด
    return Number(a.receivable_schedule_id) - Number(b.receivable_schedule_id);
  }

  /**
   * สถานะงวดของลูกหนี้หนึ่งก้อน (สตางค์): ตัดยอด (รับคืน + ตัดหนี้สูญ) เข้างวดที่ยังไม่ยกเลิกแบบงวดเก่าก่อน
   * remaining รวมถูกจำกัดไม่เกินยอดค้าง (เช่น หลังกลับรายการให้ยืม) โดยตัดจากงวดท้าย
   * คืน { rows: [{row, due, collected, remaining, status, overdue, collectedDate}], planned, remaining, unplanned, ... }
   */
  function scheduleState(schedRows, txs, today) {
    var all = (schedRows || []).slice().sort(orderSchedule);
    var active = all.filter(function (r) { return r.is_cancelled !== true; });
    var t = totalsOf(txs);
    var outstanding = Math.max(0, t.outstanding);
    var cum = [];
    var c = 0;
    active.forEach(function (r) { c += sat(r.amount_due); cum.push(c); });
    // วันที่ได้รับครบของแต่ละงวด: เดินตามธุรกรรมตามลำดับเวลา
    var dates = active.map(function () { return ''; });
    var pool = 0;
    (txs || []).forEach(function (tx) {
      if (tx.transaction_type !== 'COLLECT' && tx.transaction_type !== 'WRITE_OFF') return;
      pool += (Validation.isBlank(tx.reversal_of) ? 1 : -1) * Validation.toSatang(tx.amount, 'amount');
      active.forEach(function (r, i) {
        if (pool >= cum[i]) { if (!dates[i]) dates[i] = tx.transaction_date; } else dates[i] = '';
      });
    });
    var left = t.collected + t.writtenOff;
    var states = active.map(function (r, i) {
      var due = sat(r.amount_due);
      var got = Math.min(due, Math.max(0, left));
      left -= got;
      return { row: r, due: due, collected: got, remaining: due - got, collectedDate: dates[i] };
    });
    var excess = states.reduce(function (sum, x) { return sum + x.remaining; }, 0) - outstanding;
    for (var i = states.length - 1; i >= 0 && excess > 0; i--) {
      var cut = Math.min(states[i].remaining, excess);
      states[i].remaining -= cut;
      excess -= cut;
    }
    var remainingTotal = 0;
    states.forEach(function (x) {
      x.status = x.remaining > 0 ? (x.collected > 0 ? 'PARTIAL' : 'UNPAID') : (x.collected >= x.due ? 'PAID' : 'CANCELLED');
      x.overdue = x.remaining > 0 && x.row.due_date < today;
      if (x.status !== 'PAID') x.collectedDate = '';
      remainingTotal += x.remaining;
    });
    var cancelled = all.filter(function (r) { return r.is_cancelled === true; }).map(function (r) {
      return { row: r, due: sat(r.amount_due), collected: sat(r.amount_collected || 0), remaining: 0, status: 'CANCELLED', overdue: false,
        collectedDate: r.collected_date || '' };
    });
    // มีแผน = มีงวดที่ยังค้าง หรือแผนปิดครบพร้อมยอดค้าง 0; งวดที่ได้รับแล้วหลังยกเลิกแผนเป็นเพียงประวัติ
    var hasPlan = states.length > 0 && (remainingTotal > 0 || outstanding === 0);
    return { active: states, cancelled: cancelled, hasPlan: hasPlan, planned: c, remaining: remainingTotal,
      unplanned: hasPlan ? Math.max(0, outstanding - remainingTotal) : 0 };
  }

  function scheduleView(x) {
    return Object.assign({}, x.row, { amount_due: baht(x.due), amount_collected: baht(x.collected), remaining_amount: baht(x.remaining),
      schedule_status: x.status, is_overdue: x.overdue, collected_date: x.collectedDate });
  }

  /** แถว Receivables พร้อมค่าที่คำนวณสด (บาท); schedRows = งวดของก้อนนี้ (ไม่บังคับ) */
  function view(rec, txs, today, schedRows) {
    var t = totalsOf(txs);
    var outstanding = Math.max(0, t.outstanding);
    var plan = scheduleState(schedRows, txs, today);
    var overdueDate = '';
    var overdue;
    var extra = { has_plan: plan.hasPlan, installments: [], next_installment: null, due_this_month: 0, overdue_amount: 0, unplanned_amount: baht(plan.unplanned),
      paid_installments: 0, installment_total: plan.active.length };
    if (plan.hasPlan) {
      var ym = ymOf(today);
      var dueMonth = 0;
      var overdueAmount = 0;
      plan.active.forEach(function (x) {
        if (x.status === 'PAID') extra.paid_installments++;
        if (x.overdue) { overdueAmount += x.remaining; if (!overdueDate) overdueDate = x.row.due_date; }
        if (x.remaining > 0 && ymOf(x.row.due_date) === ym) dueMonth += x.remaining;
        if (!extra.next_installment && x.remaining > 0) {
          extra.next_installment = { installment_no: x.row.installment_no, installment_count: x.row.installment_count, due_date: x.row.due_date, remaining: baht(x.remaining) };
        }
      });
      extra.due_this_month = baht(dueMonth);
      extra.overdue_amount = baht(overdueAmount);
      extra.installments = plan.active.concat(plan.cancelled).map(scheduleView);
      overdue = outstanding > 0 && !!overdueDate;
    } else {
      extra.installments = plan.active.concat(plan.cancelled).map(scheduleView); // แผนที่ยกเลิก/จบแล้ว (ประวัติ)
      overdueDate = outstanding > 0 && !Validation.isBlank(rec.due_date) && rec.due_date < today ? rec.due_date : '';
      overdue = !!overdueDate;
    }
    return Object.assign({}, rec, {
      amount_lent: baht(t.lent), amount_collected: baht(t.collected), amount_written_off: baht(t.writtenOff),
      outstanding_amount: baht(outstanding), interest_received: baht(t.interest), receivable_status: statusOf(t),
      is_overdue: overdue, settled_date: outstanding > 0 ? '' : t.settledDate,
      days_overdue: overdue ? daysBetween(overdueDate, today) : 0, aging: agingOf(overdueDate || (plan.hasPlan ? '' : rec.due_date), outstanding, today),
      last_activity_date: t.lastDate
    }, extra);
  }

  var DERIVED = ['amount_lent', 'amount_collected', 'amount_written_off', 'outstanding_amount', 'receivable_status', 'is_overdue', 'settled_date'];

  /** เขียนคอลัมน์ derived ใหม่จาก Transactions (idempotent; เปลี่ยน updated_at เฉพาะเมื่อค่าเปลี่ยน) */
  function refreshDerived(ids, now) {
    var wanted = Object.create(null);
    (ids || []).forEach(function (id) { wanted[id] = true; });
    var groups = groupTransactions(Database.readAll(TX).rows);
    var schedules = groupSchedules(Database.readAll(SCHED).rows);
    var today = Util.todayIso();
    var changed = [];
    var changedSchedules = [];
    Database.readAll(SHEET).rows.forEach(function (rec) {
      if (!wanted[rec.receivable_id]) return;
      var v = view(rec, groups[rec.receivable_id], today, schedules[rec.receivable_id]);
      v.installments.forEach(function (sv) {
        var cur = schedules[rec.receivable_id].filter(function (r) { return r.receivable_schedule_id === sv.receivable_schedule_id; })[0];
        if (!cur || cur.is_cancelled === true) return; // งวดที่ยกเลิกเก็บค่า ณ ตอนยกเลิก
        if (!SCHEDULE_DERIVED.some(function (k) { return String(cur[k]) !== String(sv[k]); })) return;
        var srow = Object.assign({}, cur);
        SCHEDULE_DERIVED.forEach(function (k) { srow[k] = sv[k]; });
        srow.updated_at = now || Util.nowIso();
        changedSchedules.push(srow);
      });
      var diff = DERIVED.some(function (k) { return String(rec[k]) !== String(v[k]); });
      if (!diff) return;
      var row = Object.assign({}, rec);
      DERIVED.forEach(function (k) { row[k] = v[k]; });
      row.updated_at = now || Util.nowIso();
      changed.push(row);
    });
    if (changed.length) Database.updateRows(SHEET, changed);
    if (changedSchedules.length) Database.updateRows(SCHED, changedSchedules);
    return changed.length + changedSchedules.length;
  }

  var SCHEDULE_DERIVED = ['amount_collected', 'remaining_amount', 'schedule_status', 'is_overdue', 'collected_date'];

  /**
   * ตรวจ input แผนงวดและสร้างรายการงวด (สตางค์): { installment_count, first_due_date, every_months, amounts? }
   * วันครบกำหนดงวดถัดไป = เดือนถัดไปตาม every_months วันเดียวกับงวดแรก (เกินสิ้นเดือนใช้วันสุดท้าย)
   */
  function buildPlan(input, totalSatang, minDate) {
    var f = input || {};
    var count = Validation.requireInt(f.installment_count, 'installment_count', { min: 1, max: MAX_INSTALLMENTS });
    var every = Validation.isBlank(f.every_months) ? 1 : Validation.requireInt(f.every_months, 'every_months', { min: 1, max: 12 });
    var first = Validation.requireDate(f.first_due_date, 'first_due_date');
    if (minDate && first < minDate) throw fail('first_due_date', 'วันครบกำหนดงวดแรกต้องไม่ก่อนวันที่ให้ยืม');
    if (totalSatang <= 0) throw fail('installment_count', 'ไม่มียอดค้างให้แบ่งงวด');
    var amounts;
    if (Array.isArray(f.amounts) && f.amounts.length) {
      if (f.amounts.length !== count) throw fail('amounts', 'จำนวนยอดรายงวดต้องเท่ากับจำนวนงวด');
      amounts = f.amounts.map(function (a) { return Validation.toSatang(a, 'amounts'); });
      var sum = amounts.reduce(function (x, y) { return x + y; }, 0);
      if (sum !== totalSatang) throw fail('amounts', 'ยอดรวมทุกงวด (' + baht(sum) + ') ต้องเท่ากับ ' + baht(totalSatang) + ' บาท');
    } else {
      if (count > totalSatang) throw fail('installment_count', 'จำนวนงวดมากเกินยอดเงิน');
      amounts = Validation.splitSatang(totalSatang, count);
    }
    var day = Number(first.slice(8, 10));
    var ym = ymOf(first);
    return amounts.map(function (a, i) {
      var due = Validation.dueDateOf(Validation.addMonths(ym, i * every), day);
      return { installment_no: i + 1, installment_count: count, due_date: due, due_month: ymOf(due), amount: a };
    });
  }

  function scheduleRows(ctx, rec, plan, labelPrefix) {
    return plan.map(function (p, i) {
      return { receivable_schedule_id: ctx.id(SCHED, labelPrefix + '-' + i), receivable_id: rec.receivable_id, debtor_id: rec.debtor_id,
        debtor_name: rec.debtor_name, owner_id: rec.owner_id, owner_name: rec.owner_name, item_name: rec.item_name,
        installment_no: p.installment_no, installment_count: p.installment_count, due_date: p.due_date, due_month: p.due_month,
        amount_due: baht(p.amount), amount_collected: 0, remaining_amount: baht(p.amount), schedule_status: 'UNPAID', is_overdue: false,
        collected_date: '', is_cancelled: false, note: '', created_at: ctx.now, updated_at: ctx.now };
    });
  }

  /** ปิดแผนเดิม: งวดที่ได้รับครบคงไว้, ได้รับบางส่วนลด amount_due เท่าที่ได้รับ, ยังไม่ได้รับยกเลิก (idempotent) */
  function freezePlan(rec, txs, schedRows, skipIds, now) {
    var plan = scheduleState(schedRows.filter(function (r) { return !skipIds[r.receivable_schedule_id]; }), txs, Util.todayIso());
    var updates = [];
    plan.active.forEach(function (x) {
      if (x.collected >= x.due) return;
      var row = Object.assign({}, x.row, { updated_at: now, remaining_amount: 0, is_overdue: false });
      if (x.collected > 0) Object.assign(row, { amount_due: baht(x.collected), amount_collected: baht(x.collected), schedule_status: 'PAID', collected_date: x.collectedDate || '' });
      else Object.assign(row, { is_cancelled: true, amount_collected: 0, schedule_status: 'CANCELLED', collected_date: '' });
      updates.push(row);
    });
    if (updates.length) Database.updateRows(SCHED, updates);
  }

  function schedulesOf(receivableId) {
    return Database.readAll(SCHED).rows.filter(function (r) { return r.receivable_id === receivableId; });
  }

  /**
   * ตั้ง/ปรับแผนรับคืนจากยอดค้างปัจจุบัน: input { receivable_id, installment_count, first_due_date, every_months, amounts? }
   * แผนเดิม (ถ้ามี) ถูกปิดตาม freezePlan; Receivables.due_date = วันครบกำหนดงวดสุดท้าย
   */
  function setPlan(input, request) {
    return Operation.run({ operationType: 'SET_RECEIVABLE_PLAN', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: input }, function (ctx) {
      var f = input || {};
      var rec = findReceivable(f.receivable_id);
      var txs = groupTransactions(Database.readAll(TX).rows)[rec.receivable_id] || [];
      var t = totalsOf(txs);
      if (statusOf(t) === 'CANCELLED') throw fail('receivable_id', 'ลูกหนี้รายการนี้ถูกยกเลิกแล้ว');
      var plan = buildPlan(f, Math.max(0, t.outstanding), rec.lend_date);
      var rows = scheduleRows(ctx, rec, plan, 'receivable-plan');
      var newIds = Object.create(null);
      rows.forEach(function (r) { newIds[r.receivable_schedule_id] = true; });
      freezePlan(rec, txs, schedulesOf(rec.receivable_id), newIds, ctx.now);
      Database.appendRowsIfAbsent(SCHED, rows);
      var last = rows[rows.length - 1].due_date;
      if (rec.due_date !== last) Database.updateRows(SHEET, [Object.assign({}, rec, { due_date: last, updated_at: ctx.now })]);
      refreshDerived([rec.receivable_id], ctx.now);
      return { receivable_id: rec.receivable_id, installments: rows.length };
    }).result;
  }

  /** ยกเลิกแผนรับคืน (งวดที่ได้รับแล้วคงเป็นประวัติ) */
  function cancelPlan(receivableId, request) {
    var id = Validation.requireId(receivableId, 'receivable_id');
    return Operation.run({ operationType: 'CANCEL_RECEIVABLE_PLAN', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: { receivable_id: id } }, function (ctx) {
      var rec = findReceivable(id);
      var txs = groupTransactions(Database.readAll(TX).rows)[rec.receivable_id] || [];
      freezePlan(rec, txs, schedulesOf(rec.receivable_id), {}, ctx.now);
      refreshDerived([rec.receivable_id], ctx.now);
      return { receivable_id: rec.receivable_id };
    }).result;
  }

  /** ก่อนกลับรายการธุรกรรมลูกหนี้: กลับ LEND ได้เฉพาะเมื่อยอดค้างไม่ติดลบ */
  function assertReversible(original, transactions) {
    if (original.transaction_type !== 'LEND') return;
    var txs = transactions.filter(function (t) { return t.receivable_id === original.receivable_id; });
    var t = totalsOf(txs);
    if (t.outstanding - Validation.toSatang(original.amount, 'amount') < 0) {
      throw fail('transaction_id', 'กลับรายการให้ยืมนี้ไม่ได้ เพราะยอดรับคืน/ตัดหนี้สูญจะเกินยอดให้ยืม ให้กลับรายการรับคืนหรือตัดหนี้สูญก่อน');
    }
  }

  // ---------- ผู้ยืม (Debtors) ----------

  function readDebtors() { return Database.readAll(DEBTORS).rows; }

  function cleanDebtorName(value) {
    var name = Validation.requireText(value, 'debtor_name', { required: true, max: Config.TEXT_LIMITS.NAME });
    // ห้ามเก็บเลขบัตรประชาชน/บัตร/บัญชีเต็มในชื่อผู้ยืม (ข้อมูลส่วนบุคคล)
    if (/\d[\d -]{8,}\d/.test(name)) throw fail('debtor_name', 'ห้ามใส่เลขบัตร/เลขบัญชี/เบอร์โทรในชื่อผู้ยืม');
    return name;
  }

  function assertUniqueDebtor(rows, name, selfId) {
    var key = normalizeName(name);
    if (rows.some(function (d) { return d.debtor_id !== selfId && d.is_active === true && normalizeName(d.debtor_name) === key; })) {
      throw fail('debtor_name', 'มีผู้ยืมชื่อนี้แล้ว');
    }
  }

  /** input: { debtor_id? (ว่าง = เพิ่มใหม่), debtor_name, note } */
  function saveDebtor(input, request) {
    return Operation.run({ operationType: 'SAVE_DEBTOR', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: input }, function (ctx) {
      var f = input || {};
      var name = cleanDebtorName(f.debtor_name);
      var note = Validation.requireText(f.note, 'note', { max: Config.TEXT_LIMITS.NOTE, multiline: true });
      var rows = readDebtors();
      var id = Validation.requireId(f.debtor_id, 'debtor_id', { required: false });
      if (!id) {
        var newId = ctx.id(DEBTORS, 'debtor');
        var existing = rows.filter(function (d) { return d.debtor_id === newId; })[0];
        if (existing) return existing;
        assertUniqueDebtor(rows, name, newId);
        var row = { debtor_id: newId, debtor_name: name, is_active: true, note: note, created_at: ctx.now, updated_at: ctx.now };
        Database.appendRowsIfAbsent(DEBTORS, [row]);
        return row;
      }
      var current = rows.filter(function (d) { return d.debtor_id === id; })[0];
      if (!current) throw Util.AppError('NOT_FOUND', 'ไม่พบผู้ยืมที่ต้องการแก้ไข');
      if (current.is_active === true) assertUniqueDebtor(rows, name, id);
      var renamed = current.debtor_name !== name;
      var recordRename = renamed || !!(ctx.recoveryData && ctx.recoveryData.renamed);
      if (renamed && !ctx.recoveryData) ctx.checkpoint({ renamed: true });
      var updated = Object.assign({}, current, { debtor_name: name, note: note, updated_at: renamed || current.note !== note ? ctx.now : current.updated_at });
      if (renamed || current.note !== note) Database.updateRows(DEBTORS, [updated]);
      // เปลี่ยนชื่อ: refresh debtor_name ใน Transactions/Receivables โดย ID ไม่เปลี่ยน (ไม่แก้ updated_at ของรายการ)
      if (renamed || ctx.replay) Projection.refresh({ masterKeys: ['debtors'] });
      if (recordRename) {
        Audit.log({ actorId: ctx.actorId, action: 'RENAME_MASTER', entityType: DEBTORS, entityId: id, operationId: ctx.operationId,
          result: 'SUCCESS', auditId: ctx.id('AuditLogs', 'debtor-rename-audit'), deduplicate: ctx.replay });
      }
      return updated;
    }).result;
  }

  function setDebtorActive(debtorId, active, request) {
    var id = Validation.requireId(debtorId, 'debtor_id');
    var on = Validation.requireBoolean(active, 'is_active');
    return Operation.run({ operationType: 'SET_DEBTOR_ACTIVE', idempotencyKey: request.idempotencyKey, actor: request.actor,
      payload: { debtor_id: id, is_active: on } }, function (ctx) {
      var rows = readDebtors();
      var current = rows.filter(function (d) { return d.debtor_id === id; })[0];
      if (!current) throw Util.AppError('NOT_FOUND', 'ไม่พบผู้ยืม');
      if (current.is_active === on) return current;
      if (on) assertUniqueDebtor(rows, current.debtor_name, id);
      var updated = Object.assign({}, current, { is_active: on, updated_at: ctx.now });
      Database.updateRows(DEBTORS, [updated]);
      return updated;
    }).result;
  }

  // ---------- ลูกหนี้ (Receivables) ----------

  function findReceivable(id) {
    var cleanId = Validation.requireId(id, 'receivable_id');
    var rec = Database.readAll(SHEET).rows.filter(function (r) { return r.receivable_id === cleanId; })[0];
    if (!rec) throw Util.AppError('NOT_FOUND', 'ไม่พบรายการลูกหนี้');
    return rec;
  }

  function txInputOf(rec, f, type, extra) {
    return Object.assign({
      transaction_type: type,
      transaction_date: f.transaction_date,
      owner_id: rec.owner_id,
      amount: f.amount,
      note: f.note,
      allow_duplicate: true
    }, extra);
  }

  /**
   * ให้ยืมก้อนใหม่: เขียน Receivables + LEND แรกใน Operation เดียว
   * input: { debtor_id | debtor_name (เพิ่มผู้ยืมใหม่ หรือใช้ผู้ยืมที่ชื่อตรงกัน), owner_id, item_name, description, lend_date,
   *          due_date?, amount, from_account_id, from_sub_account_id?, note? }
   */
  function create(input, request) {
    return Operation.run({ operationType: 'CREATE_RECEIVABLE', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: input }, function (ctx) {
      var f = input || {};
      var lendDate = Validation.requireDate(f.lend_date, 'lend_date');
      var dueDate = Validation.requireDate(f.due_date, 'due_date', { required: false }) || '';
      if (dueDate && !f.schedule && dueDate < lendDate) throw fail('due_date', 'วันนัดคืนต้องไม่ก่อนวันที่ให้ยืม');
      var itemName = Validation.requireText(f.item_name, 'item_name', { required: true, max: Config.TEXT_LIMITS.ITEM_NAME });
      var description = Validation.requireText(f.description, 'description', { max: Config.TEXT_LIMITS.DESCRIPTION, multiline: true });
      var note = Validation.requireText(f.note, 'note', { max: Config.TEXT_LIMITS.NOTE, multiline: true });
      var ownerId = Validation.requireId(f.owner_id, 'owner_id');
      Validation.toSatang(f.amount, 'amount');

      var recId = ctx.id(SHEET, 'receivable');
      var existingRec = Database.readAll(SHEET).rows.filter(function (r) { return r.receivable_id === recId; })[0];
      var debtors = readDebtors();
      var debtorId = existingRec ? existingRec.debtor_id : Validation.requireId(f.debtor_id, 'debtor_id', { required: false });
      var newDebtor = null;
      if (!debtorId) {
        var name = cleanDebtorName(f.debtor_name);
        var same = debtors.filter(function (d) { return d.is_active === true && normalizeName(d.debtor_name) === normalizeName(name); })[0];
        if (same) debtorId = same.debtor_id;
        else {
          debtorId = ctx.id(DEBTORS, 'debtor');
          if (!debtors.some(function (d) { return d.debtor_id === debtorId; })) {
            newDebtor = { debtor_id: debtorId, debtor_name: name, is_active: true, note: '', created_at: ctx.now, updated_at: ctx.now };
          }
        }
      } else if (!existingRec) {
        var debtor = debtors.filter(function (d) { return d.debtor_id === debtorId; })[0];
        if (!debtor) throw fail('debtor_id', 'ไม่พบผู้ยืมที่เลือก');
        if (debtor.is_active !== true) throw fail('debtor_id', 'ผู้ยืมนี้ถูกปิดใช้งานแล้ว');
      }
      var link = { receivable_id: recId, debtor_id: debtorId };
      // แผนรับคืนรายงวด (ไม่บังคับ): ตรวจก่อนเขียนชีตแรก; วันนัดคืน = งวดสุดท้าย
      var plan = f.schedule ? buildPlan(f.schedule, Validation.toSatang(f.amount, 'amount'), lendDate) : null;
      if (plan) dueDate = plan[plan.length - 1].due_date;
      var txInput = txInputOf({ owner_id: ownerId }, { transaction_date: lendDate, amount: f.amount, note: '' }, 'LEND', {
        from_account_id: f.from_account_id, from_sub_account_id: f.from_sub_account_id, item_name: itemName, description: description
      });

      var rec = existingRec;
      if (!rec) {
        // ตรวจทุกอย่างก่อนเขียนชีตแรก เพื่อไม่ทิ้งแถวผู้ยืม/ลูกหนี้เมื่อข้อมูลไม่ถูกต้อง
        var masters = Projection.loadMasters();
        var owner = masters.owners[ownerId];
        if (!owner || !owner.isActive) throw fail('owner_id', 'เจ้าของที่เลือกใช้ไม่ได้');
        Transactions.check(txInput, { receivable: link });
        if (newDebtor) Database.appendRowsIfAbsent(DEBTORS, [newDebtor]);
        rec = Projection.apply(SHEET, { receivable_id: recId, lend_date: lendDate, debtor_id: debtorId, owner_id: ownerId, item_name: itemName,
          description: description, due_date: dueDate, amount_lent: 0, amount_collected: 0, amount_written_off: 0, outstanding_amount: 0,
          receivable_status: 'OPEN', is_overdue: false, settled_date: '', note: note, created_at: ctx.now, updated_at: ctx.now }, masters);
        Database.appendRowsIfAbsent(SHEET, [rec]);
      }
      if (plan) Database.appendRowsIfAbsent(SCHED, scheduleRows(ctx, rec, plan, 'receivable-schedule'));
      // replay ใช้ receivable/transaction ID เดิมจาก journal จึงไม่สร้างซ้ำ
      var tx = Transactions.insertWithin(ctx, txInput, { receivable: link });
      refreshDerived([recId], ctx.now);
      return { receivable_id: recId, debtor_id: debtorId, transaction_id: tx.transaction_id };
    }).result;
  }

  /**
   * บันทึกความเคลื่อนไหวของลูกหนี้
   * input: { receivable_id, action: LEND|COLLECT|WRITE_OFF|INTEREST, amount, transaction_date, account_id?, sub_account_id?, category_id?, note? }
   * - LEND: ให้ยืมเพิ่ม (account_id = บัญชีที่จ่ายออก) · COLLECT: รับคืนเงินต้น ≤ ยอดค้าง (account_id = บัญชีที่รับเข้า)
   * - WRITE_OFF: ตัดหนี้สูญ ≤ ยอดค้าง ต้องมี category_id (หมวดรายจ่าย) และ note · INTEREST: ดอกเบี้ยรับ (category_id หมวดรายรับ)
   */
  function record(input, request) {
    return Operation.run({ operationType: 'RECEIVABLE_ACTIVITY', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: input }, function (ctx) {
      var f = input || {};
      var action = Validation.requireEnum(f.action, ACTIONS, 'action');
      var rec = findReceivable(f.receivable_id);
      var date = Validation.requireDate(f.transaction_date, 'transaction_date');
      var amount = Validation.toSatang(f.amount, 'amount');
      var txId = ctx.id(TX, 'transaction');
      var transactions = Database.readAll(TX).rows;
      var replay = transactions.some(function (t) { return t.transaction_id === txId; });
      if (!replay) {
        var t = totalsOf(groupTransactions(transactions)[rec.receivable_id]);
        if (statusOf(t) === 'CANCELLED') throw fail('receivable_id', 'ลูกหนี้รายการนี้ถูกยกเลิกแล้ว');
        if (date < rec.lend_date) throw fail('transaction_date', 'วันที่ต้องไม่ก่อนวันที่ให้ยืม');
        if ((action === 'COLLECT' || action === 'WRITE_OFF') && amount > Math.max(0, t.outstanding)) {
          throw fail('amount', 'ยอดเกินยอดค้าง (' + baht(Math.max(0, t.outstanding)) + ' บาท) — ส่วนเกินให้บันทึกเป็นดอกเบี้ยรับ');
        }
      }
      var name = ACTION_PREFIX[action] + rec.item_name;
      var extra = { item_name: name.slice(0, Config.TEXT_LIMITS.ITEM_NAME), description: rec.description };
      if (action === 'LEND') { extra.from_account_id = f.account_id; extra.from_sub_account_id = f.sub_account_id; }
      if (action === 'COLLECT' || action === 'INTEREST') { extra.to_account_id = f.account_id; extra.to_sub_account_id = f.sub_account_id; }
      if (action === 'WRITE_OFF' || action === 'INTEREST') extra.category_id = f.category_id;
      var tx = Transactions.insertWithin(ctx, txInputOf(rec, { transaction_date: date, amount: f.amount, note: f.note },
        action === 'INTEREST' ? 'INCOME' : action, extra), { receivable: { receivable_id: rec.receivable_id, debtor_id: rec.debtor_id } });
      refreshDerived([rec.receivable_id], ctx.now);
      return { receivable_id: rec.receivable_id, transaction_id: tx.transaction_id };
    }).result;
  }

  /** แก้ข้อมูลที่ไม่กระทบยอด: { receivable_id, item_name, description, due_date, note } (ยอดแก้ผ่านการกลับรายการ) */
  function update(input, request) {
    return Operation.run({ operationType: 'UPDATE_RECEIVABLE', idempotencyKey: request.idempotencyKey, actor: request.actor, payload: input }, function (ctx) {
      var f = input || {};
      var rec = findReceivable(f.receivable_id);
      var dueDate = Validation.requireDate(f.due_date, 'due_date', { required: false }) || '';
      if (dueDate && dueDate < rec.lend_date) throw fail('due_date', 'วันนัดคืนต้องไม่ก่อนวันที่ให้ยืม');
      var updated = Object.assign({}, rec, {
        item_name: Validation.requireText(f.item_name, 'item_name', { required: true, max: Config.TEXT_LIMITS.ITEM_NAME }),
        description: Validation.requireText(f.description, 'description', { max: Config.TEXT_LIMITS.DESCRIPTION, multiline: true }),
        due_date: dueDate,
        note: Validation.requireText(f.note, 'note', { max: Config.TEXT_LIMITS.NOTE, multiline: true }),
        updated_at: ctx.now
      });
      Database.updateRows(SHEET, [updated]);
      // ชื่อรายการคัดลอกไปทุกงวด (projection ของแผนรับคืน); วันนัดคืนของก้อนที่มีแผนใช้งวดของแผน
      var rename = schedulesOf(rec.receivable_id).filter(function (r) { return r.item_name !== updated.item_name; })
        .map(function (r) { return Object.assign({}, r, { item_name: updated.item_name, updated_at: ctx.now }); });
      if (rename.length) Database.updateRows(SCHED, rename);
      refreshDerived([rec.receivable_id], ctx.now); // is_overdue ขึ้นกับ due_date
      return { receivable_id: rec.receivable_id };
    }).result;
  }

  // ---------- อ่าน ----------

  var AGING_KEYS = ['NOT_DUE', 'D1_30', 'D31_90', 'D90_PLUS'];

  /**
   * หน้าลูกหนี้: { rows, debtors, summary, by_debtor, aging }
   * filters: { status: OUTSTANDING (ค่าเริ่มต้น) | OVERDUE | CLOSED | ALL, debtor_id, q, today }
   */
  function list(filters) {
    var f = filters || {};
    var status = Validation.requireEnum(Validation.isBlank(f.status) ? 'OUTSTANDING' : f.status, ['OUTSTANDING', 'OVERDUE', 'CLOSED', 'ALL'], 'status');
    var debtorId = Validation.requireId(f.debtor_id, 'debtor_id', { required: false });
    var q = normalizeName(Validation.requireText(f.q, 'q', { max: 100 }));
    var today = Validation.isBlank(f.today) ? Util.todayIso() : Validation.requireDate(f.today, 'today');
    var groups = groupTransactions(Database.readAll(TX).rows);
    var schedules = groupSchedules(Database.readAll(SCHED).rows);
    var all = Database.readAll(SHEET).rows.map(function (rec) { return view(rec, groups[rec.receivable_id], today, schedules[rec.receivable_id]); });

    var summary = { outstanding: 0, overdue: 0, lent: 0, collected: 0, written_off: 0, interest: 0, open_count: 0, overdue_count: 0,
      due_this_month: 0, installments_overdue: 0 };
    var aging = {};
    AGING_KEYS.forEach(function (k) { aging[k] = { amount: 0, count: 0 }; });
    var byDebtor = Object.create(null);
    all.forEach(function (r) {
      var out = sat(r.outstanding_amount);
      summary.lent += sat(r.amount_lent);
      summary.collected += sat(r.amount_collected);
      summary.written_off += sat(r.amount_written_off);
      summary.interest += sat(r.interest_received);
      if (out <= 0) return;
      summary.due_this_month += sat(r.due_this_month);
      summary.installments_overdue += sat(r.overdue_amount);
      summary.outstanding += out;
      summary.open_count++;
      if (r.is_overdue) { summary.overdue += out; summary.overdue_count++; }
      aging[r.aging].amount += out;
      aging[r.aging].count++;
      var d = byDebtor[r.debtor_id] = byDebtor[r.debtor_id] || { debtor_id: r.debtor_id, debtor_name: r.debtor_name, outstanding: 0, overdue: 0, count: 0 };
      d.outstanding += out;
      if (r.is_overdue) d.overdue += out;
      d.count++;
    });

    var rows = all.filter(function (r) {
      var open = sat(r.outstanding_amount) > 0;
      if (status === 'OUTSTANDING' && !open) return false;
      if (status === 'OVERDUE' && !r.is_overdue) return false;
      if (status === 'CLOSED' && open) return false;
      if (debtorId && r.debtor_id !== debtorId) return false;
      if (q && normalizeName([r.debtor_name, r.item_name, r.description, r.note, r.owner_name].join(' ')).indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      // ค้างเกินกำหนดนานสุดก่อน แล้ววันนัดคืนใกล้สุด แล้ววันที่ให้ยืมล่าสุด
      if (a.days_overdue !== b.days_overdue) return b.days_overdue - a.days_overdue;
      var ad = a.due_date || '9999-12-31';
      var bd = b.due_date || '9999-12-31';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return b.lend_date.localeCompare(a.lend_date) || Number(b.receivable_id) - Number(a.receivable_id);
    });

    Object.keys(summary).forEach(function (k) { if (k.indexOf('_count') < 0) summary[k] = baht(summary[k]); });
    AGING_KEYS.forEach(function (k) { aging[k].amount = baht(aging[k].amount); });
    return {
      today: today,
      rows: rows,
      summary: summary,
      aging: aging,
      by_debtor: Object.keys(byDebtor).map(function (k) {
        var d = byDebtor[k];
        return { debtor_id: d.debtor_id, debtor_name: d.debtor_name, outstanding: baht(d.outstanding), overdue: baht(d.overdue), count: d.count };
      }).sort(function (a, b) { return sat(b.outstanding) - sat(a.outstanding); }),
      debtors: readDebtors()
    };
  }

  /** ประวัติธุรกรรมของลูกหนี้หนึ่งก้อน (ใหม่สุดก่อน) พร้อม flag is_reversed */
  function history(receivableId) {
    var rec = findReceivable(receivableId);
    var rows = Database.readAll(TX).rows;
    var reversed = Object.create(null);
    rows.forEach(function (r) { if (!Validation.isBlank(r.reversal_of)) reversed[r.reversal_of] = true; });
    var txs = rows.filter(function (r) { return r.receivable_id === rec.receivable_id; });
    return {
      receivable: view(rec, groupTransactions(txs)[rec.receivable_id], Util.todayIso(), schedulesOf(rec.receivable_id)),
      transactions: txs.map(function (r) { return Object.assign({}, r, { is_reversed: !!reversed[r.transaction_id] }); })
        .sort(function (a, b) { return b.transaction_date.localeCompare(a.transaction_date) || String(b.created_at).localeCompare(String(a.created_at)); })
    };
  }

  /** ยอดลูกหนี้คงค้างจาก Transactions + ยอดงวดที่ต้องได้รับเดือนนี้จาก ReceivableSchedules สำหรับ Dashboard */
  function outstandingFrom(transactions, scheduleRows, today) {
    var groups = groupTransactions(transactions);
    var schedules = null; // scheduleRows: array หรือ function (โหลดเมื่อมีลูกหนี้ค้างเท่านั้น ไม่เพิ่มการอ่านชีตให้ผู้ที่ไม่ใช้ลูกหนี้)
    var day = today || Util.todayIso();
    var total = 0;
    var count = 0;
    var dueMonth = 0;
    var overdue = 0;
    var debtors = Object.create(null);
    Object.keys(groups).forEach(function (id) {
      var t = totalsOf(groups[id]);
      if (t.outstanding <= 0) return;
      if (!schedules) schedules = groupSchedules((typeof scheduleRows === 'function' ? scheduleRows() : scheduleRows) || []);
      if (schedules[id]) {
        scheduleState(schedules[id], groups[id], day).active.forEach(function (x) {
          if (x.overdue) overdue += x.remaining;
          else if (x.remaining > 0 && ymOf(x.row.due_date) === ymOf(day)) dueMonth += x.remaining;
        });
      }
      total += t.outstanding;
      count++;
      var last = groups[id][groups[id].length - 1];
      debtors[last.debtor_id] = true;
    });
    return { outstanding: baht(total), count: count, debtor_count: Object.keys(debtors).length, due_this_month: baht(dueMonth), installments_overdue: baht(overdue) };
  }

  return {
    ACTIONS: ACTIONS,
    totalsOf: totalsOf,
    refreshDerived: refreshDerived,
    assertReversible: assertReversible,
    saveDebtor: saveDebtor,
    setDebtorActive: setDebtorActive,
    create: create,
    record: record,
    update: update,
    buildPlan: buildPlan,
    setPlan: setPlan,
    cancelPlan: cancelPlan,
    list: list,
    history: history,
    outstandingFrom: outstandingFrom
  };
})();
