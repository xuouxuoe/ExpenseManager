'use strict';
// ลูกหนี้ / เงินให้ยืม (docs/receivables-plan.md)
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDbContext } = require('./gas-shim');
const plain = (v) => JSON.parse(JSON.stringify(v));

function fixture() {
  const ctx = createDbContext();
  const create = (type, input, suffix) => ctx.MasterData.create(type, input,
    { actor: { actorId: 'owner@example.com' }, idempotencyKey: 'recv-seed-' + suffix });
  const ids = {
    dad: create('owner', { owner_name: 'พ่อ' }, 'dad'),
    bank: create('account', { account_name: 'ธนาคาร', account_type: 'BANK', opening_balance: 20000 }, 'bank'),
    cash: create('account', { account_name: 'เงินสด', account_type: 'CASH', opening_balance: 1000 }, 'cash'),
    card: create('account', { account_name: 'บัตร', account_type: 'CREDIT_CARD' }, 'card'),
    food: create('category', { category_name: 'อาหาร', category_type: 'EXPENSE' }, 'food'),
    bad: create('category', { category_name: 'หนี้สูญ', category_type: 'EXPENSE' }, 'bad'),
    interest: create('category', { category_name: 'ดอกเบี้ยรับ', category_type: 'INCOME' }, 'interest')
  };
  let n = 0;
  const key = (label) => 'recv-' + label + '-' + (++n);
  const lend = (input = {}, k = key('lend')) => ctx.api_createReceivable({ debtor_name: 'สมชาย', owner_id: ids.dad.owner_id, item_name: 'ยืมค่าเทอม',
    lend_date: '2026-11-01', due_date: '2026-11-30', amount: 1000, from_account_id: ids.bank.account_id, ...input }, k, {});
  const act = (input, k = key('act')) => ctx.api_receivableActivity({ transaction_date: '2026-11-10', ...input }, k, {});
  const balances = () => plain(ctx.Transactions.accountBalances());
  const page = (filters = {}) => plain(ctx.Receivables.list({ today: '2026-12-02', ...filters }));
  return { ctx, ids, lend, act, balances, page, key };
}

test('ให้ยืม 1,000: เงินธนาคารลด แต่รายรับรายจ่ายไม่เปลี่ยน และยอดลูกหนี้ 1,000 สร้างผู้ยืมใหม่จากชื่อ', () => {
  const f = fixture();
  const res = f.lend();
  assert.equal(res.ok, true, JSON.stringify(res));
  assert.equal(f.balances()[f.ids.bank.account_id], 19000);
  const list = plain(f.ctx.Transactions.list({}));
  assert.equal(list.summary.income, 0);
  assert.equal(list.summary.expense, 0);
  const tx = list.rows[0];
  assert.equal(tx.transaction_type, 'LEND');
  assert.equal(tx.receivable_id, res.data.result.receivable_id);
  assert.equal(tx.debtor_name, 'สมชาย');
  const p = f.page();
  assert.equal(p.rows.length, 1);
  assert.equal(p.rows[0].outstanding_amount, 1000);
  assert.equal(p.rows[0].receivable_status, 'OPEN');
  assert.equal(p.rows[0].debtor_name, 'สมชาย');
  assert.equal(p.rows[0].owner_name, 'พ่อ');
  assert.equal(p.debtors.length, 1);
  // ชีตเก็บ derived สำหรับ Pivot
  const stored = plain(f.ctx.Database.readAll('Receivables').rows[0]);
  assert.equal(stored.amount_lent, 1000);
  assert.equal(stored.outstanding_amount, 1000);
  // ชื่อผู้ยืมเดิม (ต่างช่องว่าง/ตัวพิมพ์) ใช้ผู้ยืมเดิม ไม่สร้างซ้ำ
  assert.equal(f.lend({ debtor_name: '  สมชาย ', item_name: 'ยืมอีกก้อน' }).ok, true);
  assert.equal(f.page().debtors.length, 1);
});

test('รับคืนบางส่วน → PARTIAL แล้วครบ → SETTLED พร้อม settled_date; รับคืนเกินยอดถูกปฏิเสธ; ไม่นับเป็นรายรับ', () => {
  const f = fixture();
  const id = f.lend().data.result.receivable_id;
  assert.equal(f.act({ receivable_id: id, action: 'COLLECT', amount: 300, account_id: f.ids.cash.account_id }).ok, true);
  let r = f.page().rows[0];
  assert.equal(r.receivable_status, 'PARTIAL');
  assert.equal(r.outstanding_amount, 700);
  const over = f.act({ receivable_id: id, action: 'COLLECT', amount: 701, account_id: f.ids.cash.account_id });
  assert.equal(over.ok, false);
  assert.match(over.message, /เกินยอดค้าง/);
  assert.equal(f.act({ receivable_id: id, action: 'COLLECT', amount: 700, account_id: f.ids.bank.account_id, transaction_date: '2026-11-20' }).ok, true);
  assert.equal(f.page().rows.length, 0, 'ค่าเริ่มต้นแสดงเฉพาะที่ยังค้าง');
  r = f.page({ status: 'CLOSED' }).rows[0];
  assert.equal(r.receivable_status, 'SETTLED');
  assert.equal(r.settled_date, '2026-11-20');
  assert.equal(r.is_overdue, false);
  const b = f.balances();
  assert.equal(b[f.ids.bank.account_id], 19700);
  assert.equal(b[f.ids.cash.account_id], 1300);
  const s = plain(f.ctx.Transactions.list({})).summary;
  assert.equal(s.income, 0);
  assert.equal(s.expense, 0);
});

test('ให้ยืมเพิ่มในก้อนเดิม, ดอกเบี้ยรับเป็นรายรับแต่ไม่ลดยอดค้าง, ตัดหนี้สูญรับรู้รายจ่ายและต้องมีหมายเหตุ', () => {
  const f = fixture();
  const id = f.lend().data.result.receivable_id;
  assert.equal(f.act({ receivable_id: id, action: 'LEND', amount: 500, account_id: f.ids.cash.account_id }).ok, true);
  assert.equal(f.act({ receivable_id: id, action: 'INTEREST', amount: 50, account_id: f.ids.bank.account_id, category_id: f.ids.interest.category_id }).ok, true);
  let r = f.page().rows[0];
  assert.equal(r.amount_lent, 1500);
  assert.equal(r.interest_received, 50);
  assert.equal(r.outstanding_amount, 1500);
  const noNote = f.act({ receivable_id: id, action: 'WRITE_OFF', amount: 1500, category_id: f.ids.bad.category_id });
  assert.equal(noNote.ok, false);
  const wrongCat = f.act({ receivable_id: id, action: 'WRITE_OFF', amount: 1500, category_id: f.ids.interest.category_id, note: 'ติดต่อไม่ได้' });
  assert.equal(wrongCat.ok, false);
  assert.equal(f.act({ receivable_id: id, action: 'WRITE_OFF', amount: 1500, category_id: f.ids.bad.category_id, note: 'ติดต่อไม่ได้' }).ok, true);
  r = f.page({ status: 'CLOSED' }).rows[0];
  assert.equal(r.receivable_status, 'WRITTEN_OFF');
  assert.equal(r.amount_written_off, 1500);
  const s = plain(f.ctx.Transactions.list({})).summary;
  assert.equal(s.income, 50);
  assert.equal(s.expense, 1500);
  const b = f.balances();
  assert.equal(b[f.ids.bank.account_id], 19050);
  assert.equal(b[f.ids.cash.account_id], 500);
});

test('ค้างเกินกำหนดและอายุหนี้: ไม่มีวันนัดไม่ overdue, กรอง OVERDUE, by_debtor และ aging', () => {
  const f = fixture();
  for (const input of [
    { due_date: '2026-11-30', amount: 1000 },                                              // เลย 2 วัน
    { debtor_name: 'สมหญิง', lend_date: '2026-07-01', due_date: '2026-08-01', amount: 400 }, // เลย 123 วัน
    { debtor_name: 'สมหญิง', due_date: '', amount: 200, item_name: 'ไม่มีกำหนด' }
  ]) assert.equal(f.lend(input).ok, true);
  const p = f.page();
  assert.equal(p.summary.outstanding, 1600);
  assert.equal(p.summary.overdue, 1400);
  assert.equal(p.summary.overdue_count, 2);
  assert.equal(p.aging.D1_30.amount, 1000);
  assert.equal(p.aging.D90_PLUS.amount, 400);
  assert.equal(p.aging.NOT_DUE.amount, 200);
  assert.equal(p.rows[0].days_overdue, 123, 'ค้างนานสุดก่อน');
  assert.equal(f.page({ status: 'OVERDUE' }).rows.length, 2);
  const somying = p.by_debtor.find((d) => d.debtor_name === 'สมหญิง');
  assert.equal(somying.outstanding, 600);
  assert.equal(somying.count, 2);
  assert.equal(f.page({ q: 'ไม่มีกำหนด' }).rows.length, 1);
});

test('กลับรายการ: รับคืนกลับแล้วยอดค้างกลับมา, กลับ LEND ที่ทำให้ติดลบถูกปฏิเสธ, กลับ LEND ก้อนเดียวเป็น CANCELLED', () => {
  const f = fixture();
  const id = f.lend().data.result.receivable_id;
  const lendTx = plain(f.ctx.Transactions.list({ receivable_id: id })).rows[0];
  const col = f.act({ receivable_id: id, action: 'COLLECT', amount: 400, account_id: f.ids.bank.account_id });
  const blocked = f.ctx.api_reverseReceivableTransaction(lendTx.transaction_id, { reason: 'ผิด', transaction_date: '2026-11-11' }, f.key('rev'), {});
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /กลับรายการรับคืน/);
  const rev = f.ctx.api_reverseReceivableTransaction(col.data.result.transaction_id, { reason: 'บันทึกผิด', transaction_date: '2026-11-11' }, f.key('rev'), {});
  assert.equal(rev.ok, true, JSON.stringify(rev));
  assert.equal(rev.data.page.rows[0].outstanding_amount, 1000);
  assert.equal(plain(f.ctx.Database.readAll('Receivables').rows[0]).outstanding_amount, 1000, 'derived ในชีตถูกคำนวณใหม่');
  assert.equal(f.ctx.api_reverseReceivableTransaction(lendTx.transaction_id, { reason: 'ไม่ได้ให้ยืมจริง', transaction_date: '2026-11-12' }, f.key('rev'), {}).ok, true);
  const r = f.page({ status: 'ALL' }).rows[0];
  assert.equal(r.receivable_status, 'CANCELLED');
  assert.equal(f.balances()[f.ids.bank.account_id], 20000);
  const late = f.act({ receivable_id: id, action: 'COLLECT', amount: 1, account_id: f.ids.bank.account_id });
  assert.equal(late.ok, false);
  // กลับรายการที่ไม่ใช่ลูกหนี้ผ่าน endpoint นี้ไม่ได้
  const plainTx = f.ctx.api_createTransaction({ transaction_date: '2026-11-05', transaction_type: 'EXPENSE', from_account_id: f.ids.bank.account_id,
    owner_id: f.ids.dad.owner_id, category_id: f.ids.food.category_id, item_name: 'ข้าว', amount: 50 }, f.key('tx'));
  assert.equal(f.ctx.api_reverseReceivableTransaction(plainTx.data.transaction_id, { reason: 'x' }, f.key('rev'), {}).ok, false);
});

test('ฟอร์มรายการทั่วไป/AI บันทึก LEND COLLECT WRITE_OFF ไม่ได้ และแก้ไขรายการลูกหนี้ไม่ได้ (ต้องกลับรายการ)', () => {
  const f = fixture();
  const direct = f.ctx.api_createTransaction({ transaction_date: '2026-11-05', transaction_type: 'LEND', from_account_id: f.ids.bank.account_id,
    owner_id: f.ids.dad.owner_id, item_name: 'ให้ยืม', amount: 50 }, f.key('tx'));
  assert.equal(direct.ok, false);
  assert.match(direct.message, /หน้าลูกหนี้/);
  const id = f.lend().data.result.receivable_id;
  const tx = plain(f.ctx.Transactions.list({ receivable_id: id })).rows[0];
  const edit = f.ctx.api_updateTransaction(tx.transaction_id, { ...tx, amount: 10 }, f.key('edit'));
  assert.equal(edit.ok, false);
  assert.match(edit.message, /กลับรายการ/);
  // ตัวช่วยกรอกไม่เสนอรายการลูกหนี้
  const sug = plain(f.ctx.Transactions.suggestions({ today: '2026-11-05' }));
  assert.equal(sug.recent.some((s) => s.transaction_type === 'LEND'), false);
});

test('ตรวจข้อมูล: ให้ยืมจากบัตรเครดิตไม่ได้และไม่ทิ้งแถวผู้ยืม/ลูกหนี้, วันนัดก่อนวันยืม, ชื่อที่มีเลขบัตร', () => {
  const f = fixture();
  const card = f.lend({ debtor_name: 'คนใหม่', from_account_id: f.ids.card.account_id });
  assert.equal(card.ok, false);
  assert.equal(f.ctx.Database.readAll('Debtors').rows.length, 0);
  assert.equal(f.ctx.Database.readAll('Receivables').rows.length, 0);
  assert.equal(f.lend({ due_date: '2026-10-01' }).ok, false);
  assert.equal(f.lend({ debtor_name: 'สมชาย 1234567890123' }).ok, false);
  assert.equal(f.lend({ amount: 0 }).ok, false);
  assert.equal(f.lend({ amount: 'abc' }).ok, false);
});

test('idempotency: retry ด้วย key เดิมไม่สร้างซ้ำ, key เดิม payload ต่างถูกปฏิเสธ', () => {
  const f = fixture();
  const a = f.lend({}, 'recv-same-key-1');
  const b = f.lend({}, 'recv-same-key-1');
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(b.data.result.receivable_id, a.data.result.receivable_id);
  assert.equal(f.ctx.Database.readAll('Receivables').rows.length, 1);
  assert.equal(plain(f.ctx.Transactions.list({})).rows.length, 1);
  const c = f.lend({ amount: 999 }, 'recv-same-key-1');
  assert.equal(c.ok, false);
});

test('ล้มเหลวกลางทางหลังเขียน Receivables แล้ว: retry key เดิมเขียน LEND ต่อโดยไม่ซ้ำ', () => {
  const f = fixture();
  const original = f.ctx.Transactions.insertWithin;
  f.ctx.Transactions.insertWithin = function () { throw new Error('simulated timeout'); };
  const failed = f.lend({}, 'recv-recover-key-1');
  assert.equal(failed.ok, false);
  assert.equal(f.ctx.Database.readAll('Receivables').rows.length, 1);
  f.ctx.Transactions.insertWithin = original;
  const retry = f.lend({}, 'recv-recover-key-1');
  assert.equal(retry.ok, true, JSON.stringify(retry));
  assert.equal(f.ctx.Database.readAll('Receivables').rows.length, 1);
  assert.equal(f.ctx.Database.readAll('Debtors').rows.length, 1);
  assert.equal(plain(f.ctx.Transactions.list({})).rows.length, 1);
  assert.equal(f.page().rows[0].outstanding_amount, 1000);
});

test('เปลี่ยนชื่อผู้ยืม → ชื่อใน Receivables และ Transactions ตรงกัน โดย ID ไม่เปลี่ยน; ชื่อซ้ำถูกปฏิเสธ; แก้ข้อมูลลูกหนี้', () => {
  const f = fixture();
  const res = f.lend().data.result;
  assert.equal(f.ctx.api_saveDebtor({ debtor_name: 'สมหญิง' }, f.key('debtor'), {}).ok, true);
  assert.equal(f.ctx.api_saveDebtor({ debtor_id: res.debtor_id, debtor_name: 'สมหญิง' }, f.key('debtor'), {}).ok, false);
  const renamed = f.ctx.api_saveDebtor({ debtor_id: res.debtor_id, debtor_name: 'สมชาย ใจดี' }, f.key('debtor'), {});
  assert.equal(renamed.ok, true, JSON.stringify(renamed));
  assert.equal(plain(f.ctx.Database.readAll('Receivables').rows[0]).debtor_name, 'สมชาย ใจดี');
  const tx = plain(f.ctx.Transactions.list({})).rows[0];
  assert.equal(tx.debtor_name, 'สมชาย ใจดี');
  assert.equal(tx.debtor_id, res.debtor_id);
  const upd = f.ctx.api_updateReceivable({ receivable_id: res.receivable_id, item_name: 'ค่าเทอมลูก', due_date: '2027-01-15', note: 'นัดคืนหลังปีใหม่' }, f.key('upd'), {});
  assert.equal(upd.ok, true, JSON.stringify(upd));
  const r = f.page().rows[0];
  assert.equal(r.item_name, 'ค่าเทอมลูก');
  assert.equal(r.is_overdue, false);
  assert.equal(f.ctx.api_setDebtorActive(res.debtor_id, false, f.key('off'), {}).ok, true);
  assert.equal(f.lend({ debtor_id: res.debtor_id, debtor_name: undefined }).ok, false, 'ผู้ยืมที่ปิดแล้วให้ยืมใหม่ไม่ได้');
});

test('Dashboard: ลูกหนี้คงค้างแสดงแยก ไม่รวมในสินทรัพย์รวม/เงินใช้ได้จริง, history เรียงใหม่สุดก่อน', () => {
  const f = fixture();
  const id = f.lend().data.result.receivable_id;
  f.act({ receivable_id: id, action: 'COLLECT', amount: 250, account_id: f.ids.bank.account_id });
  const dash = f.ctx.api_dashboard({ month: 202611 });
  assert.equal(dash.ok, true, JSON.stringify(dash));
  assert.deepEqual(plain(dash.data.receivables), { outstanding: 750, count: 1, debtor_count: 1, due_this_month: 0, installments_overdue: 0 });
  assert.equal(dash.data.accountTotals.assets, 20000 - 1000 + 250 + 1000, 'สินทรัพย์รวม = เงินจริงในบัญชีเท่านั้น');
  assert.equal(dash.data.summary.income, 0);
  assert.equal(dash.data.summary.expense, 0);
  const h = plain(f.ctx.api_receivableHistory(id).data);
  assert.equal(h.transactions.length, 2);
  assert.equal(h.transactions[0].transaction_type, 'COLLECT');
  assert.equal(h.receivable.outstanding_amount, 750);
});

// ---------- แผนรับคืนรายงวด (R5, docs/receivables-plan.md §10) ----------

test('แผนงวดตอนให้ยืม: 1,000 / 3 งวด ทุกเดือนจาก 31 ธ.ค. → ข้ามปี วันสิ้นเดือน เศษงวดสุดท้าย และ due_date = งวดสุดท้าย', () => {
  const f = fixture();
  const res = f.lend({ lend_date: '2026-12-01', due_date: '', amount: 1000, schedule: { installment_count: 3, first_due_date: '2026-12-31', every_months: 1 } });
  assert.equal(res.ok, true, JSON.stringify(res));
  const rows = plain(f.ctx.Database.readAll('ReceivableSchedules').rows);
  assert.deepEqual(rows.map((r) => [r.installment_no, r.installment_count, r.due_date, r.due_month, r.amount_due]),
    [[1, 3, '2026-12-31', 202612, 333.33], [2, 3, '2027-01-31', 202701, 333.33], [3, 3, '2027-02-28', 202702, 333.34]]);
  assert.ok(rows.every((r) => r.debtor_name === 'สมชาย' && r.owner_name === 'พ่อ' && r.item_name === 'ยืมค่าเทอม'));
  const r = f.page({ today: '2026-12-02' }).rows[0];
  assert.equal(r.due_date, '2027-02-28');
  assert.equal(r.has_plan, true);
  assert.deepEqual(r.next_installment, { installment_no: 1, installment_count: 3, due_date: '2026-12-31', remaining: 333.33 });
  assert.equal(r.due_this_month, 333.33);
  assert.equal(f.page({ today: '2026-12-02' }).summary.due_this_month, 333.33);
  // ทุก 2 เดือน
  f.lend({ lend_date: '2026-12-01', item_name: 'ก้อนสอง', amount: 600, schedule: { installment_count: 3, first_due_date: '2027-01-15', every_months: 2 } });
  const two = plain(f.ctx.Database.readAll('ReceivableSchedules').rows).filter((x) => x.item_name === 'ก้อนสอง').map((x) => x.due_date);
  assert.deepEqual(two, ['2027-01-15', '2027-03-15', '2027-05-15']);
});

test('ตัดยอดรับคืนเข้างวดแบบงวดเก่าก่อน: รับ 500 → งวด 1 ครบ งวด 2 บางส่วน; กลับรายการแล้วคำนวณใหม่; เกินกำหนดตามงวด', () => {
  const f = fixture();
  const id = f.lend({ lend_date: '2026-10-01', amount: 900, schedule: { installment_count: 3, first_due_date: '2026-10-31' } }).data.result.receivable_id;
  let r = f.page({ today: '2026-12-02' }).rows[0];
  assert.equal(r.is_overdue, true, 'งวด 1–2 เลยกำหนด');
  assert.equal(r.overdue_amount, 600);
  assert.equal(r.days_overdue, 32);
  const col = f.act({ receivable_id: id, action: 'COLLECT', amount: 500, account_id: f.ids.bank.account_id, transaction_date: '2026-11-05' });
  assert.equal(col.ok, true, JSON.stringify(col));
  const rows = () => plain(f.ctx.Database.readAll('ReceivableSchedules').rows);
  assert.deepEqual(rows().map((x) => [x.amount_collected, x.remaining_amount, x.schedule_status, x.collected_date]),
    [[300, 0, 'PAID', '2026-11-05'], [200, 100, 'PARTIAL', ''], [0, 300, 'UNPAID', '']]);
  r = f.page({ today: '2026-12-02' }).rows[0];
  assert.equal(r.overdue_amount, 100);
  assert.equal(r.paid_installments, 1);
  assert.equal(f.ctx.api_reverseReceivableTransaction(col.data.result.transaction_id, { reason: 'ผิด', transaction_date: '2026-11-06' }, f.key('rev'), {}).ok, true);
  assert.deepEqual(rows().map((x) => x.schedule_status), ['UNPAID', 'UNPAID', 'UNPAID']);
  // ตัดหนี้สูญนับเป็นการปิดงวดด้วย
  assert.equal(f.act({ receivable_id: id, action: 'WRITE_OFF', amount: 900, category_id: f.ids.bad.category_id, note: 'ยกหนี้' }).ok, true);
  assert.deepEqual(rows().map((x) => x.schedule_status), ['PAID', 'PAID', 'PAID']);
  assert.equal(f.page({ status: 'CLOSED', today: '2026-12-02' }).rows[0].is_overdue, false);
});

test('ปรับแผนจากยอดค้าง: งวดได้รับครบคงไว้ งวดบางส่วนลดยอด งวดค้างยกเลิก; ให้ยืมเพิ่มแสดงยอดนอกแผน; ยกเลิกแผน', () => {
  const f = fixture();
  const id = f.lend({ lend_date: '2026-10-01', amount: 900, schedule: { installment_count: 3, first_due_date: '2026-10-31' } }).data.result.receivable_id;
  f.act({ receivable_id: id, action: 'COLLECT', amount: 400, account_id: f.ids.bank.account_id, transaction_date: '2026-11-05' });
  assert.equal(f.act({ receivable_id: id, action: 'LEND', amount: 100, account_id: f.ids.bank.account_id }).ok, true);
  assert.equal(f.page({ today: '2026-12-02' }).rows[0].unplanned_amount, 100);
  const set = f.ctx.api_setReceivablePlan({ receivable_id: id, installment_count: 2, first_due_date: '2027-01-10', amounts: [400, 200] }, f.key('plan'), {});
  assert.equal(set.ok, true, JSON.stringify(set));
  const rows = plain(f.ctx.Database.readAll('ReceivableSchedules').rows);
  assert.deepEqual(rows.map((x) => [x.amount_due, x.schedule_status, x.is_cancelled]),
    [[300, 'PAID', false], [100, 'PAID', false], [300, 'CANCELLED', true], [400, 'UNPAID', false], [200, 'UNPAID', false]]);
  let r = f.page({ today: '2026-12-02' }).rows[0];
  assert.equal(r.unplanned_amount, 0);
  assert.equal(r.is_overdue, false);
  assert.equal(r.due_date, '2027-02-10');
  assert.equal(r.next_installment.remaining, 400);
  // ผลรวมยอดรายงวดต้องเท่ายอดค้าง
  const bad = f.ctx.api_setReceivablePlan({ receivable_id: id, installment_count: 2, first_due_date: '2027-01-10', amounts: [400, 100] }, f.key('plan'), {});
  assert.equal(bad.ok, false);
  assert.match(bad.message, /ต้องเท่ากับ 600/);
  assert.equal(f.ctx.api_setReceivablePlan({ receivable_id: id, installment_count: 2, first_due_date: '2026-09-01' }, f.key('plan'), {}).ok, false, 'ก่อนวันให้ยืม');
  assert.equal(f.ctx.api_setReceivablePlan({ receivable_id: id, installment_count: 0, first_due_date: '2027-01-10' }, f.key('plan'), {}).ok, false);
  assert.equal(f.ctx.api_cancelReceivablePlan(id, f.key('cancel'), {}).ok, true);
  r = f.page({ today: '2026-12-02' }).rows[0];
  assert.equal(r.has_plan, false);
  assert.equal(r.outstanding_amount, 600);
  assert.equal(plain(f.ctx.Database.readAll('ReceivableSchedules').rows).filter((x) => !x.is_cancelled).length, 2, 'เหลือเฉพาะงวดที่ได้รับแล้ว');
});

test('แผนงวด: idempotency, เปลี่ยนชื่อรายการ/ผู้ยืมไปทุกงวด, Dashboard ต้องได้รับเดือนนี้, แผนไม่ถูกต้องไม่ทิ้งแถว', () => {
  const f = fixture();
  const input = { lend_date: '2026-11-01', amount: 1200, schedule: { installment_count: 12, first_due_date: '2026-12-05' } };
  const a = f.lend(input, 'recv-plan-same-1');
  const b = f.lend(input, 'recv-plan-same-1');
  assert.equal(b.data.result.receivable_id, a.data.result.receivable_id);
  assert.equal(f.ctx.Database.readAll('ReceivableSchedules').rows.length, 12);
  const id = a.data.result.receivable_id;
  assert.equal(f.ctx.api_updateReceivable({ receivable_id: id, item_name: 'ค่ารถ', due_date: '' }, f.key('upd'), {}).ok, true);
  assert.equal(f.ctx.api_saveDebtor({ debtor_id: a.data.result.debtor_id, debtor_name: 'สมชาย ใหม่' }, f.key('debtor'), {}).ok, true);
  const rows = plain(f.ctx.Database.readAll('ReceivableSchedules').rows);
  assert.ok(rows.every((r) => r.item_name === 'ค่ารถ' && r.debtor_name === 'สมชาย ใหม่'));
  const dash = plain(f.ctx.Receivables.outstandingFrom(f.ctx.Database.readAll('Transactions').rows, f.ctx.Database.readAll('ReceivableSchedules').rows, '2026-12-02'));
  assert.equal(dash.due_this_month, 100);
  assert.equal(dash.installments_overdue, 0);
  const before = f.ctx.Database.readAll('Receivables').rows.length;
  assert.equal(f.lend({ amount: 100, schedule: { installment_count: 2, first_due_date: '2026-10-01' } }).ok, false);
  assert.equal(f.lend({ amount: 100, schedule: { installment_count: 2, first_due_date: '2026-12-01', amounts: [50, 40] } }).ok, false);
  assert.equal(f.ctx.Database.readAll('Receivables').rows.length, before);
});
