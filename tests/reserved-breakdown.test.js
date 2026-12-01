'use strict';
// มุมมองเงินกันไว้แยกบัญชี × แผน/งบทริป (ReportService.reservedBreakdown ผ่าน api_dashboard)
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDbContext } = require('./gas-shim');

const plain = (v) => JSON.parse(JSON.stringify(v));
let seq = 0;
const key = () => `held-test-${String(++seq).padStart(6, '0')}`;

function fixture() {
  const ctx = createDbContext();
  const actor = { actorId: 'owner@example.com' };
  const today = ctx.Util.todayIso();
  const month = Number(today.slice(0, 7).replace('-', ''));
  const mk = (type, input) => plain(ctx.MasterData.create(type, input, { idempotencyKey: key(), actor }));
  const ids = {
    owner: mk('owner', { owner_name: 'พ่อ' }),
    scb: mk('account', { account_name: 'SCB', account_type: 'BANK', opening_balance: 50000 }),
    kbank: mk('account', { account_name: 'KBank', account_type: 'BANK', opening_balance: 50000 }),
    card: mk('account', { account_name: 'บัตร', account_type: 'CREDIT_CARD' }),
    cat: mk('category', { category_name: 'ของใช้', category_type: 'EXPENSE' })
  };
  const plan = (item, count, total, nextMonth) => {
    const res = plain(ctx.api_createPaymentPlan({ purchase_date: today, plan_type: count > 1 ? 'INSTALLMENT' : 'ONE_TIME', item_name: item,
      account_id: ids.card.account_id, owner_id: ids.owner.owner_id, category_id: ids.cat.category_id, principal_amount: total,
      installment_count: count, first_saving_month: month, first_payment_month: nextMonth || month, purchase_link: 'NEW' }, key()));
    assert.equal(res.ok, true, JSON.stringify(res));
    const planId = res.data.plan_id;
    const rows = plain(ctx.Database.readAll('PaymentSchedules').rows).filter((r) => r.plan_id === planId)
      .sort((a, b) => a.installment_no - b.installment_no);
    return { planId, rows };
  };
  const act = (input) => {
    const res = plain(ctx.api_paymentActivity(Object.assign({ date: today }, input), key()));
    assert.equal(res.ok, true, JSON.stringify(res));
    return res;
  };
  const reserve = (p, index, accountId, amount) => act({ action: 'RESERVE', plan_id: p.planId, account_id: accountId,
    schedule_id: p.rows[index].schedule_id, amount });
  const dash = () => plain(ctx.api_dashboard({})).data;
  const account = (id) => dash().accounts.find((a) => a.account_id === id);
  const sumOf = (items) => Math.round(items.reduce((s, i) => s + i.amount * 100, 0)) / 100;
  return { ctx, today, month, ids, plan, act, reserve, dash, account, sumOf };
}

test('แยกตามแผน: รวมหลายงวดของแผนเดียว ผลรวมรายการเท่ากับยอดกันไว้ของบัญชี และแยกบัญชีถูก', () => {
  const f = fixture();
  const tv = f.plan('ทีวี', 3, 900);
  const ins = f.plan('ค่าประกันรถ', 1, 5000, f.ctx.Validation.addMonths(f.month, 2));
  f.reserve(tv, 0, f.ids.scb.account_id, 300);
  f.reserve(tv, 1, f.ids.scb.account_id, 100);
  f.reserve(tv, 1, f.ids.kbank.account_id, 50.25);
  f.reserve(ins, 0, f.ids.scb.account_id, 4000);

  const scb = f.account(f.ids.scb.account_id);
  assert.equal(scb.reserved, 4400);
  assert.deepEqual(scb.reserved_breakdown, [
    { kind: 'PLAN', id: ins.planId, name: 'ค่าประกันรถ', amount: 4000, schedules: 1, next_payment_month: f.ctx.Validation.addMonths(f.month, 2), cancelled: false },
    { kind: 'PLAN', id: tv.planId, name: 'ทีวี', amount: 400, schedules: 2, next_payment_month: f.month, cancelled: false }
  ]);
  assert.equal(f.sumOf(scb.reserved_breakdown), scb.reserved);
  const kbank = f.account(f.ids.kbank.account_id);
  assert.deepEqual(kbank.reserved_breakdown.map((i) => [i.name, i.amount, i.schedules]), [['ทีวี', 50.25, 1]]);
  assert.equal(f.sumOf(kbank.reserved_breakdown), kbank.reserved);
  assert.deepEqual(f.account(f.ids.card.account_id).reserved_breakdown, [], 'บัตรไม่มีเงินกัน');
  assert.equal(f.dash().accountTotals.reserved, 4450.25, 'ยอดรวมเดิมไม่เปลี่ยน');
});

test('ปลดเงินและชำระด้วยเงินกันไว้: งวดที่เหลือ 0 ไม่แสดง; กลับรายการชำระแล้วเงินกลับมาเป็นกันไว้', () => {
  const f = fixture();
  const tv = f.plan('ทีวี', 3, 900);
  f.reserve(tv, 0, f.ids.scb.account_id, 300);
  f.reserve(tv, 1, f.ids.scb.account_id, 300);
  f.act({ action: 'RELEASE', plan_id: tv.planId, account_id: f.ids.scb.account_id, schedule_id: tv.rows[1].schedule_id, amount: 300 });
  let scb = f.account(f.ids.scb.account_id);
  assert.deepEqual(scb.reserved_breakdown.map((i) => [i.amount, i.schedules]), [[300, 1]]);

  const pay = f.act({ action: 'PAY', plan_id: tv.planId, account_id: f.ids.scb.account_id, lines: [{ schedule_id: tv.rows[0].schedule_id, amount: 300 }] });
  scb = f.account(f.ids.scb.account_id);
  assert.equal(scb.reserved, 0);
  assert.deepEqual(scb.reserved_breakdown, [], 'ใช้เงินกันจ่ายแล้วไม่เหลือรายการ');

  const tx = plain(f.ctx.Database.readAll('Transactions').rows).find((t) => t.plan_id === tv.planId && !t.reversal_of && t.from_account_id === f.ids.scb.account_id);
  assert.ok(tx, JSON.stringify(pay));
  f.act({ action: 'REVERSE_PAY', plan_id: tv.planId, transaction_id: tx.transaction_id, note: 'บันทึกผิด' });
  scb = f.account(f.ids.scb.account_id);
  assert.equal(scb.reserved, 300);
  assert.deepEqual(scb.reserved_breakdown.map((i) => [i.name, i.amount]), [['ทีวี', 300]]);
});

test('ยกเลิกแผนปลดเงินกันอัตโนมัติ: แผนนั้นหายจากรายการ', () => {
  const f = fixture();
  const tv = f.plan('ทีวี', 3, 900);
  f.reserve(tv, 0, f.ids.scb.account_id, 300);
  f.act({ action: 'CANCEL', plan_id: tv.planId, note: 'ไม่ซื้อแล้ว' });
  const scb = f.account(f.ids.scb.account_id);
  assert.equal(scb.reserved, 0);
  assert.deepEqual(scb.reserved_breakdown, []);
});

test('งบทริปแสดงเป็นรายการแยก (kind BUDGET) รวมกับแผน และผลรวมเท่ายอดกันไว้', () => {
  const f = fixture();
  const tv = f.plan('ทีวี', 3, 900);
  f.reserve(tv, 0, f.ids.scb.account_id, 300);
  const saved = plain(f.ctx.api_saveEventBudget({ budget_name: 'เที่ยวญี่ปุ่น', amount: 20000, start_date: f.today, end_date: f.today }, key(), f.month));
  assert.equal(saved.ok, true, JSON.stringify(saved));
  const budgetId = saved.data.result.budget_id;
  const res = plain(f.ctx.api_budgetReservation({ budget_id: budgetId, action: 'RESERVE', account_id: f.ids.scb.account_id, amount: 1000 }, key(), f.month));
  assert.equal(res.ok, true, JSON.stringify(res));
  const scb = f.account(f.ids.scb.account_id);
  assert.equal(scb.reserved, 1300);
  assert.deepEqual(scb.reserved_breakdown, [
    { kind: 'BUDGET', id: String(budgetId), name: 'เที่ยวญี่ปุ่น', amount: 1000 },
    { kind: 'PLAN', id: tv.planId, name: 'ทีวี', amount: 300, schedules: 1, next_payment_month: f.month, cancelled: false }
  ]);
  assert.equal(f.sumOf(scb.reserved_breakdown), scb.reserved);
  assert.deepEqual(plain(f.ctx.Budgets.accountHolds()), { [f.ids.scb.account_id]: 100000 }, 'accountHolds เดิมยังได้ผลเท่าเดิม (สตางค์)');
});
