/** Financial LINE actions remain in ApiDrafts until explicit confirmation. */
var LineActions = (function () {
  function assertScope(data, call) {
    var s = LineAccess.scope(call), p = data.input || {};
    if (data.client_id !== s.client.client_id || data.channel_user_id !== call.channelUserId || p.owner_id !== s.owner.owner_id) LineAccess.fail('บริบทร่างไม่ตรงกับเจ้าของการเชื่อมต่อ');
    return s;
  }
  function validate(data, call) {
    var s = assertScope(data, call), p = data.input || {}, action = data.action;
    if (['PLAN', 'SPEND', 'BUDGET'].indexOf(action) < 0) LineAccess.fail('ชนิดร่างไม่ถูกต้อง');
    var clean;
    if (action === 'PLAN') {
      LineAccess.account(p.account_id, s);
      var shapeOk = (p.plan_type === 'INSTALLMENT' && Number(p.installment_count) >= 2) || (p.plan_type === 'ONE_TIME' && Number(p.installment_count) === 1);
      if (!shapeOk || (p.purchase_link && p.purchase_link !== 'NONE')) LineAccess.fail('แบบฟอร์มนี้รองรับเฉพาะแผนผ่อน/รอชำระครั้งเดียวที่ไม่สร้างรายการซื้อ');
      var plan = PaymentPlanner.preview(p).plan;
      clean = {};
      ['plan_type', 'purchase_date', 'item_name', 'description', 'principal_amount', 'interest_amount', 'fee_amount', 'installment_count', 'first_payment_month', 'first_saving_month', 'due_day', 'account_id', 'owner_id', 'category_id', 'note'].forEach(function (k) { clean[k] = plan[k]; });
    } else if (action === 'BUDGET') {
      if (['EVENT', 'MONTHLY'].indexOf(data.budget_kind) < 0 || p.budget_id) LineAccess.fail('ชนิดงบไม่ถูกต้อง');
      clean = Budgets.previewCreate(p, data.budget_kind);
      if (data.budget_kind === 'MONTHLY') clean.category_ids.forEach(function (id) { LineAccess.resolve(id, 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === 'EXPENSE'; }); });
    } else {
      var account = LineAccess.account(p.from_account_id, s), budget = LineAccess.budget(p.budget_id, s);
      if (account.account_type === 'LOAN') LineAccess.fail('บันทึกใช้เงินไม่รองรับบัญชีสินเชื่อ');
      if (['EXPENSE', 'CREDIT_PURCHASE'].indexOf(p.transaction_type) < 0) LineAccess.fail('ต้องเป็นรายจ่ายหรือซื้อด้วยบัตร');
      if (budget.budget_kind !== 'EVENT') {
        var links = Database.readAll('BudgetCategories').rows;
        if (Number(p.transaction_date.slice(0, 7).replace('-', '')) !== budget.budget_month || !links.some(function (l) { return l.budget_id === budget.budget_id && l.category_id === p.category_id; })) LineAccess.fail('วันที่/หมวดหมู่ไม่อยู่ในงบรายเดือน');
      }
      clean = Transactions.validate(p, Projection.loadMasters(), null, { allowMonthlyBudget: true });
      // Keep only writable transaction input; projection names are filled by backend at commit.
      var tx = {};
      ['transaction_type', 'transaction_date', 'amount', 'from_account_id', 'to_account_id', 'owner_id', 'category_id', 'item_name', 'description', 'note', 'budget_id'].forEach(function (k) { tx[k] = clean[k] === undefined ? '' : clean[k]; });
      clean = tx;
    }
    return { kind: 'LINE_ACTION', action: action, client_id: data.client_id, channel_user_id: data.channel_user_id, budget_kind: data.budget_kind || '', input: clean };
  }
  function insertWithin(ctx, data) {
    if (data.action === 'PLAN') return PaymentPlanner.createWithin(ctx, data.input, { actor: { actorId: ctx.actorId } });
    if (data.action === 'BUDGET') return Budgets.createWithin(ctx, data.input, data.budget_kind);
    return Transactions.insertWithin(ctx, Object.assign({}, data.input, { allow_duplicate: true }), { source: 'QUICK_ENTRY', allowMonthlyBudget: true });
  }
  function toPublic(row, data) {
    var p = data.input, lines = [], plan, tx, duplicates = [];
    if (row.draft_status === 'CONFIRMED') lines.push('บันทึกแล้ว ✅');
    if (data.action === 'PLAN') {
      var preview;
      try { preview = PaymentPlanner.preview(p); }
      catch (err) {
        // A closed master must not make historical/cancelled drafts or the approvals page unreadable.
        var masters = Projection.loadMasters(), amounts = Validation.splitSatang(Validation.toSatang(Number(p.principal_amount) + Number(p.interest_amount || 0) + Number(p.fee_amount || 0), 'total'), p.installment_count);
        preview = { plan: Object.assign({}, p, { total_amount: Validation.fromSatang(amounts.reduce(function (a, b) { return a + b; }, 0)),
          account_name: (masters.accounts[p.account_id] || {}).name || p.account_id, category_name: (masters.categories[p.category_id] || {}).name || p.category_id,
          owner_name: (masters.owners[p.owner_id] || {}).name || p.owner_id }), schedules: amounts.map(function (v, i) {
            return { amount_due: Validation.fromSatang(v), due_date: Validation.dueDateOf(Validation.addMonths(p.first_payment_month, i), p.due_day) };
          }) };
      }
      var schedules = preview.schedules;
      plan = preview.plan;
      if (p.plan_type === 'ONE_TIME') {
        lines.push('รอชำระครั้งเดียว — ' + p.item_name, 'ยอด ' + plan.total_amount + ' บาท · ครบกำหนด ' + schedules[0].due_date,
          'บัญชี ' + plan.account_name + ' · หมวด ' + plan.category_name + ' · เจ้าของ ' + plan.owner_name,
          'ยังไม่สร้างรายการจ่ายเงินจริง เก็บเงินเดือนเดียวกับเดือนชำระ');
      } else {
        lines.push('แผนผ่อน — ' + p.item_name, 'รวม ' + plan.total_amount + ' บาท · ' + p.installment_count + ' งวด',
          'งวดแรก ' + schedules[0].amount_due + ' · งวดสุดท้าย ' + schedules[schedules.length - 1].amount_due + ' บาท',
          'ชำระ ' + schedules[0].due_date + ' ถึง ' + schedules[schedules.length - 1].due_date,
          'บัญชี ' + plan.account_name + ' · หมวด ' + plan.category_name + ' · เจ้าของ ' + plan.owner_name,
          'ยังไม่สร้างรายการซื้อ/ชำระเงินจริง เริ่มเก็บเดือนเดียวกับเดือนชำระ');
      }
    } else if (data.action === 'BUDGET') {
      lines.push('สร้าง' + (data.budget_kind === 'EVENT' ? 'ทริป/โครงการ' : 'งบรายเดือน') + ' — ' + p.budget_name, 'งบ ' + p.amount + ' บาท',
        data.budget_kind === 'EVENT' ? p.start_date + ' ถึง ' + p.end_date : 'เดือน ' + p.budget_month + ' · หมวด ' + p.category_ids.join(', '));
    } else {
      var masters = Projection.loadMasters();
      var b = Database.readAll('Budgets').rows.filter(function (r) { return r.budget_id === p.budget_id; })[0];
      tx = Object.assign({}, p, { from_account_name: masters.accounts[p.from_account_id] ? masters.accounts[p.from_account_id].name : p.from_account_id });
      lines.push('ใช้เงิน — ' + p.item_name + ' · ' + p.amount + ' บาท', 'จาก ' + (b ? b.budget_name : p.budget_id) + ' (#' + p.budget_id + ')',
        'วันที่ ' + p.transaction_date + ' · บัญชี ' + tx.from_account_name,
        'หมวด ' + (masters.categories[p.category_id] || {}).name + ' · เจ้าของ ' + (masters.owners[p.owner_id] || {}).name);
      var status = b && (b.budget_kind === 'EVENT' ? Budgets.listEvents({ includeInactive: true }) : Budgets.list(b.budget_month, { includeInactive: true })).filter(function (x) { return x.budget_id === b.budget_id; })[0];
      if (status && row.draft_status === 'PENDING' && p.amount > status.remaining) lines.push('⚠️ เกินงบ ' + (p.amount - status.remaining).toFixed(2) + ' บาท ตรวจสอบก่อนยืนยัน');
      if (status && row.draft_status === 'CONFIRMED' && status.remaining < 0) lines.push('⚠️ ยอดที่บันทึกแล้วเกินงบ ' + Math.abs(status.remaining).toFixed(2) + ' บาท');
      if (status) lines.push('คงเหลือที่บันทึกแล้ว ' + status.remaining + ' บาท');
      if (row.draft_status === 'PENDING') {
        duplicates = Transactions.findPossibleDuplicates(Database.readAll('Transactions').rows, p, '').slice(0, 3).map(function (d) {
          return { transaction_id: d.transaction_id, transaction_date: d.transaction_date, item_name: d.item_name, amount: d.amount };
        });
        if (duplicates.length) lines.push('⚠️ พบรายการที่อาจซ้ำ ' + duplicates.length + ' รายการ ตรวจสอบก่อนยืนยัน');
      }
    }
    if (p.note) lines.push('หมายเหตุ: ' + p.note);
    if (row.draft_status === 'PENDING') lines.push('ตรวจรายการแล้วกดยืนยัน หรือยกเลิก');
    return { draft_id: row.draft_id, draft_status: row.draft_status, expires_at: row.expires_at, transaction_id: row.transaction_id || '',
      plan: plan, transaction: tx, possible_duplicates: duplicates, summary_text: lines.join('\n') };
  }
  return { validate: validate, assertScope: assertScope, insertWithin: insertWithin, toPublic: toPublic };
})();

/** Web CRUD: authenticated Google actor must own the chosen integration. */
function lineTemplateCall_(clientId, channelUserId, actor, key) {
  var call = { client: { client_id: String(clientId) }, channelUserId: String(channelUserId), actor: actor, requestId: key };
  LineAccess.scope(call);
  return call;
}
function api_lineTemplateContexts() {
  return handleApi_(function (actor) { return ApiClients.list().filter(function (c) { return c.is_active && c.actor_id === actor.actorId && c.scopes.indexOf('WRITE') >= 0; }); });
}
function api_lineTemplates(clientId, channelUserId) {
  return handleApi_(function (actor) {
    var call = lineTemplateCall_(clientId, channelUserId, actor), s = LineAccess.scope(call);
    return { items: QuickTemplates.list(call), accounts: Database.readAll('Accounts').rows.filter(function (a) { return a.is_active && (!a.owner_id || a.owner_id === s.owner.owner_id) && a.account_type !== 'LOAN'; }),
      categories: Database.readAll('Categories').rows.filter(function (c) { return c.is_active; }) };
  });
}
function api_saveLineTemplate(clientId, channelUserId, input, idempotencyKey) {
  return handleApi_(function (actor) { return QuickTemplates.save(input, lineTemplateCall_(clientId, channelUserId, actor, idempotencyKey), false); });
}
function api_deleteLineTemplate(clientId, channelUserId, templateId, idempotencyKey) {
  return handleApi_(function (actor) { return QuickTemplates.save({ template_id: templateId }, lineTemplateCall_(clientId, channelUserId, actor, idempotencyKey), true); });
}
