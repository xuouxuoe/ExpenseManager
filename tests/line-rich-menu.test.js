'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createDbContext } = require('./gas-shim');
const plain = x => JSON.parse(JSON.stringify(x));
const USER = 'U' + 'a'.repeat(32), OTHER = 'U' + 'b'.repeat(32);
let seq = 0;
const key = () => 'rich-menu-' + String(++seq).padStart(8, '0');
function setup() {
  const ctx = createDbContext();
  Object.assign(ctx.__props, { DB_TARGET: 'TEST', LINE_CHANNEL_ACCESS_TOKEN: 'local-fake-line-token' });
  const actor = { actorId: 'owner@example.com' };
  const mk = (t, p) => plain(ctx.MasterData.create(t, p, { actor, idempotencyKey: key() }));
  const owner = mk('owner', { owner_name: 'เรา' });
  const otherOwner = mk('owner', { owner_name: 'คนอื่น' });
  const bank = mk('account', { account_name: 'KBank', account_type: 'BANK', owner_id: owner.owner_id });
  const foreign = mk('account', { account_name: 'OtherBank', account_type: 'BANK', owner_id: otherOwner.owner_id });
  const card = mk('account', { account_name: 'Card', account_type: 'CREDIT_CARD', owner_id: owner.owner_id });
  const food = mk('category', { category_name: 'อาหาร', category_type: 'EXPENSE' });
  const income = mk('category', { category_name: 'เงินเดือน', category_type: 'INCOME' });
  const apiKey = 'emk_' + crypto.randomBytes(32).toString('base64url');
  const res = ctx.api_createApiClient({ client_name: 'Test LINE', api_key: apiKey, scopes: ['READ', 'WRITE'], allowed_channel_user_ids: USER + ',' + OTHER,
    default_account_id: bank.account_id, default_owner_id: owner.owner_id }, key());
  assert.equal(res.ok, true, JSON.stringify(res));
  const client = plain(ctx.ApiClients.authenticate(apiKey));
  const call = { client, actor, channelUserId: USER, requestId: key() };
  const replies = [], ai = { count: 0 };
  ctx.__state.fetch = (url, options) => {
    if (url.includes('/message/reply')) { replies.push(JSON.parse(options.payload)); return { code: 200, body: {} }; }
    ai.count++; throw new Error('Unexpected AI call');
  };
  const event = (value, user = USER, postback = false) => ({ type: postback ? 'postback' : 'message', source: { type: 'user', userId: user }, replyToken: key(), webhookEventId: key(),
    ...(postback ? { postback: { data: value } } : { message: { type: 'text', id: key(), text: value } }) });
  const sendEvent = ev => plain(ctx.LineWebhook.handle({ parameter: { line_key: apiKey }, postData: { contents: JSON.stringify({ events: [ev] }) } }));
  const send = (value, user, pb) => sendEvent(event(value, user, pb));
  const last = () => replies.at(-1).messages;
  const rows = sheet => plain(ctx.Database.readAll(sheet).rows);
  const buttons = () => last()[0].contents.footer.contents.map(b => b.action);
  const confirm = () => send(buttons()[1].data, USER, true);
  const template = (extra = {}) => ({ item_name: 'กาแฟ', transaction_type: 'EXPENSE', account_id: bank.account_id, category_id: food.category_id, amount: '', sort_order: 0, is_active: true, ...extra });
  const save = input => ctx.api_saveLineTemplate(client.client_id, USER, input, key());
  const plan = (extra = {}) => {
    const fields = { 'ชื่อรายการ': 'ทีวี', 'ยอดรวมที่ต้องชำระ': '100', 'จำนวนงวด': '3', 'วันที่เริ่มชำระ': '2026-12-31', 'บัญชี': 'KBank', 'หมวดหมู่': 'อาหาร', 'หมายเหตุ': 'ทดสอบในหน่วยความจำ', ...extra };
    return 'เพิ่มรายการผ่อน\n' + Object.entries(fields).map(([k, v]) => k + ': ' + v).join('\n');
  };
  const budgetForm = (extra = {}) => 'สร้างงบ/ทริป\n' + Object.entries({ 'ประเภท': 'ทริป', 'ชื่อ': 'เชียงใหม่', 'งบประมาณ': '200', 'วันที่เริ่มต้น': ctx.Util.todayIso(), 'วันที่สิ้นสุด': ctx.Util.todayIso(), 'หมายเหตุ': '', ...extra }).map(([k,v]) => k + ': ' + v).join('\n');
  function eventBudget(extra = {}) {
    return ctx.Budgets.saveEvent({ budget_name: key(), owner_id: owner.owner_id, amount: 200, start_date: ctx.Util.todayIso(), end_date: ctx.Util.todayIso(), ...extra }, { actor, idempotencyKey: key() });
  }
  function spendInput(id, amount = '65') {
    send('rm=1&a=budgets', USER, true);
    const action = last()[0].contents.body.contents.find(x => x.action && x.action.data.includes('a=spend') && x.action.fillInText.includes(rows('Budgets').find(b => b.budget_id === id).budget_name)).action;
    return action.fillInText.replace('รายการ:', 'รายการ: กาแฟ').replace('ยอดเงิน:', 'ยอดเงิน: ' + amount).replace('บัญชี:', 'บัญชี: KBank').replace('หมวดหมู่:', 'หมวดหมู่: อาหาร');
  }
  return { ctx, actor, owner, otherOwner, bank, foreign, card, food, income, client, call, ai, send, sendEvent, event, rows, last, buttons, confirm, template, save, plan, budgetForm, eventBudget, spendInput };
}

test('TC-A01: empty/CRUD/order/optional amount/active/delete are scoped Settings configuration, no finance or AI', () => {
  const s = setup();
  assert.deepEqual(s.send('รายการประจำ').results, ['rich-menu']);
  assert.match(JSON.stringify(s.last()), /ยังไม่มีแม่แบบ/);
  assert.equal(s.save(s.template()).ok, true);
  assert.equal(s.save(s.template({ item_name: 'อาหาร', sort_order: -1, amount: 90 })).ok, true);
  let list = plain(s.ctx.QuickTemplates.list(s.call));
  assert.equal(list[0].item_name, 'อาหาร');
  assert.equal(s.save({ ...list[0], is_active: false }).ok, true);
  assert.equal(s.ctx.QuickTemplates.list(s.call, true).length, 1);
  assert.equal(s.ctx.api_deleteLineTemplate(s.client.client_id, USER, list[0].template_id, key()).ok, true);
  assert.equal(s.ctx.QuickTemplates.list(s.call).length, 1);
  assert.equal(s.rows('Settings').filter(r => r.setting_key.startsWith('line.quick.')).length, 1);
  assert.equal(s.rows('Transactions').length + s.rows('ApiDrafts').length, 0);
  assert.equal(s.ai.count, 0);
});
test('TC-A02: prefill and fallback produce no draft; pagination <=6 items and stale template is rejected', () => {
  const s = setup();
  for (let i = 0; i < 8; i++) assert.equal(s.save(s.template({ item_name: 'กาแฟ' + i })).ok, true);
  s.send('รายการประจำ');
  const parts = s.last()[0].contents.body.contents;
  const a = parts[1].action;
  assert.equal(a.inputOption, 'openKeyboard'); assert.match(a.fillInText, /\[ยอดเงิน\]/); assert.ok(a.fillInText.length <= 300);
  assert.equal(parts.filter(x => x.action).length, 7);
  assert.deepEqual(s.send(a.data, USER, true).results, ['prefill']);
  assert.equal(s.last()[1].text, a.fillInText);
  assert.equal(s.rows('ApiDrafts').length + s.rows('Transactions').length, 0);
  s.send(parts.at(-1).action.data, USER, true);
  assert.match(s.last()[0].altText, /หน้า 2/);
  const first = plain(s.ctx.QuickTemplates.list(s.call))[0]; s.save({ ...first, is_active: false });
  assert.match(s.send(a.data, USER, true).results[0], /^error:/);
  assert.equal(s.ai.count, 0);
});
test('TC-A03: foreign account, wrong category, invalid amount and unowned client blocked; income valid', () => {
  const s = setup();
  for (const input of [s.template({ account_id: s.foreign.account_id }), s.template({ category_id: s.income.category_id }), s.template({ amount: -1 }), s.template({ sort_order: 1.1 })]) assert.equal(s.save(input).ok, false);
  assert.equal(s.save(s.template({ transaction_type: 'INCOME', category_id: s.income.category_id })).ok, true);
  assert.equal(s.ctx.QuickTemplates.list({ ...s.call, channelUserId: OTHER }).length, 0);
  assert.throws(() => s.ctx.QuickTemplates.list({ ...s.call, actor: { actorId: 'stranger@example.com' } }));
  assert.equal(s.rows('Transactions').length, 0);
});
test('TC-B01: deterministic installment preview, year/monthend/satang, confirm and repeated confirm exactly once', () => {
  const s = setup();
  assert.deepEqual(s.send('เพิ่มรายการผ่อน').results, ['rich-menu']);
  assert.equal(s.rows('ApiDrafts').length, 0);
  assert.deepEqual(s.send(s.plan()).results, ['draft']);
  assert.match(s.last()[0].contents.body.contents[1].text, /2026-12-31 ถึง 2027-02-28/);
  assert.equal(s.rows('PaymentPlans').length + s.rows('Transactions').length, 0);
  const confirm = s.buttons()[1].data;
  assert.deepEqual(s.send(confirm, USER, true).results, ['confirmed']);
  assert.deepEqual(s.send(confirm, USER, true).results, ['confirmed']);
  const schedules = s.rows('PaymentSchedules');
  assert.deepEqual(schedules.map(x => x.amount_due), [33.33, 33.33, 33.34]);
  assert.deepEqual(schedules.map(x => x.due_date), ['2026-12-31', '2027-01-31', '2027-02-28']);
  assert.equal(s.rows('PaymentPlans').length, 1); assert.equal(s.rows('Transactions').length, 0);
  assert.ok(schedules.every(x => x.payment_status === 'UNPAID'));
  assert.equal(s.ai.count, 0);
});
test('TC-B02: structured invalid/incomplete/duplicate fields never reach AI', () => {
  const s = setup();
  for (const form of [s.plan({ 'ชื่อรายการ': '' }), s.plan({ 'จำนวนงวด': '2.5' }), s.plan({ 'ยอดรวมที่ต้องชำระ': '1,2' }), s.plan({ 'วันที่เริ่มชำระ': '2027-02-31' }), s.plan({ 'บัญชี': 'OtherBank' }), s.plan() + '\nจำนวนงวด: 4']) assert.match(s.send(form).results[0], /^error:/);
  assert.equal(s.rows('ApiDrafts').length + s.rows('PaymentPlans').length, 0); assert.equal(s.ai.count, 0);
});
test('TC-B03: cancel, expired, changed master, foreign postback and duplicate webhook', () => {
  const s = setup(), event = s.event(s.plan());
  s.sendEvent(event); const [cancel, confirm] = s.buttons();
  assert.deepEqual(s.sendEvent(event).results, ['duplicate']);
  assert.match(s.send(confirm.data, OTHER, true).results[0], /^error:/);
  assert.deepEqual(s.send(cancel.data, USER, true).results, ['cancelled']);
  assert.match(s.send(confirm.data, USER, true).results[0], /^error:/);
  s.send(s.plan()); const next = s.buttons()[1].data;
  const draft = s.rows('ApiDrafts').at(-1); draft.expires_at = '2000-01-01T00:00:00+07:00'; s.ctx.Database.updateRows('ApiDrafts', [draft]);
  assert.match(s.send(next, USER, true).results[0], /^error:DRAFT_EXPIRED/);
  s.send(s.plan()); const changed = s.buttons()[1].data;
  s.ctx.MasterData.setActive('account', s.bank.account_id, false, { actor: s.actor, idempotencyKey: key() });
  assert.match(s.send(changed, USER, true).results[0], /^error:/);
  assert.equal(s.rows('PaymentPlans').length, 0); assert.equal(s.ai.count, 0);
});
test('TC-C01: create trip and monthly only after confirm; canceled budget stays absent', () => {
  const s = setup();
  s.send('งบ/ทริป'); assert.equal(s.last()[0].type, 'flex');
  assert.deepEqual(s.send(s.budgetForm()).results, ['draft']); assert.equal(s.rows('Budgets').length, 0);
  const confirm = s.buttons()[1].data; assert.deepEqual(s.send(confirm, USER, true).results, ['confirmed']); s.send(confirm, USER, true);
  assert.equal(s.rows('Budgets').length, 1); assert.equal(s.rows('Budgets')[0].budget_kind, 'EVENT');
  s.send(s.budgetForm({ 'ชื่อ': 'ไม่สร้าง' })); s.send(s.buttons()[0].data, USER, true); assert.equal(s.rows('Budgets').length, 1);
  const today = s.ctx.Util.todayIso(), ym = Number(today.slice(0,7).replace('-', ''));
  s.send(s.budgetForm({ 'ประเภท': 'งบประมาณ', 'ชื่อ': 'อาหารเดือนนี้', 'วันที่เริ่มต้น': today.slice(0,7) + '-01', 'วันที่สิ้นสุด': s.ctx.Validation.dueDateOf(ym, 31), 'หมวดหมู่': 'อาหาร' }));
  assert.equal(s.rows('Budgets').length, 1); assert.deepEqual(s.confirm().results, ['confirmed']);
  assert.equal(s.rows('Budgets').at(-1).budget_kind, 'MONTHLY'); assert.equal(s.rows('BudgetCategories').length, 1); assert.equal(s.ai.count, 0);
});
test('TC-C02: spend context binds user/budget; preview balance unchanged, warning, confirm once and reversal', () => {
  const s = setup(), b = s.eventBudget({ budget_name: 'เชียงใหม่', amount: 50 });
  const form = s.spendInput(b.budget_id, '65');
  assert.match(s.send(form, OTHER).results[0], /^error:/);
  assert.deepEqual(s.send(form).results, ['draft']);
  assert.match(s.last()[0].contents.body.contents[1].text, /เกินงบ 15.00/);
  assert.equal(s.ctx.Budgets.listEvents()[0].spent, 0);
  const c = s.buttons()[1].data; s.send(c, USER, true); s.send(c, USER, true);
  assert.equal(s.rows('Transactions').length, 1); assert.equal(s.rows('Transactions')[0].budget_id, b.budget_id);
  assert.equal(s.ctx.Budgets.listEvents()[0].remaining, -15);
  s.ctx.Transactions.reverse(s.rows('Transactions')[0].transaction_id, { reason: 'test reversal' }, { actor: s.actor, idempotencyKey: key() });
  assert.equal(s.ctx.Budgets.listEvents()[0].remaining, 50); assert.equal(s.ai.count, 0);
});
test('TC-C03: foreign/inactive budget hidden, tampered name/context blocked, active checked again on confirm', () => {
  const s = setup();
  s.eventBudget({ owner_id: s.otherOwner.owner_id, budget_name: 'PRIVATE' });
  const b = s.eventBudget({ budget_name: 'ของเรา' });
  const form = s.spendInput(b.budget_id);
  assert.equal(JSON.stringify(s.last()).includes('PRIVATE'), false);
  assert.match(s.send(form.replace('ของเรา', 'เปลี่ยนงบ')).results[0], /^error:/);
  assert.match(s.send(form.replace(/บริบทงบ: .+/, 'บริบทงบ: forged')).results[0], /^error:/);
  s.send(form); const c = s.buttons()[1].data;
  s.ctx.Budgets.setActive(b.budget_id, false, { actor: s.actor, idempotencyKey: key() });
  assert.match(s.send(c, USER, true).results[0], /^error:/);
  assert.equal(s.rows('Transactions').length, 0); assert.equal(s.ai.count, 0);
});
test('TC-C04: monthly explicit budget link counts once and validates category/date', () => {
  const s = setup(), ym = Number(s.ctx.Util.todayIso().slice(0,7).replace('-', ''));
  const b = s.ctx.Budgets.save({ budget_month: ym, budget_name: 'เดือนนี้', owner_id: s.owner.owner_id, amount: 100, category_ids: [s.food.category_id] }, { actor: s.actor, idempotencyKey: key() });
  s.send(s.spendInput(b.budget_id)); assert.deepEqual(s.confirm().results, ['confirmed']);
  assert.equal(s.ctx.Budgets.list(ym)[0].spent, 65); assert.equal(s.ctx.Budgets.list(ym)[0].remaining, 35);
  assert.equal(s.rows('Transactions')[0].budget_id, b.budget_id);
  const tx = { ...s.rows('Transactions')[0], transaction_date: '2000-01-01' };
  assert.throws(() => s.ctx.Transactions.validate(tx, s.ctx.Projection.loadMasters())); assert.equal(s.ai.count, 0);
});
test('TC-X01: menus/forms/postbacks produce no AI usage or sensitive logs; old reads still work', () => {
  const s = setup();
  for (const command of ['รายการประจำ', 'เพิ่มรายการผ่อน', 'งบ/ทริป', 'สรุป', 'ยอดเงิน', 'หนี้', 'วิธีใช้', 'ยืนยัน', 'ยกเลิก']) assert.equal(s.send(command).ok, true);
  assert.deepEqual(s.send('rm=1&a=unknown', USER, true).results, ['ignored']);
  assert.equal(s.ai.count, 0); assert.equal(Object.keys(s.ctx.__props).some(k => k.startsWith('AI_USAGE')), false);
  assert.equal(s.ctx.__state.logs.join('\n').includes(USER), false);
});

test('TC-X02: lost replies after financial writes recover using original draft IDs; cancel cannot orphan partial writes', () => {
  for (const target of ['PaymentPlans', 'PaymentSchedules', 'Budgets', 'Transactions', 'ApiDrafts']) {
    const s = setup();
    if (target === 'Transactions') {
      const b = s.eventBudget({ budget_name: 'Recovery' }); s.send(s.spendInput(b.budget_id));
    } else if (target === 'Budgets') s.send(s.budgetForm());
    else s.send(s.plan());
    const [cancel, confirm] = s.buttons();
    let fired = false;
    const method = target === 'ApiDrafts' ? 'writeRowAt' : 'appendRowsIfAbsent';
    const original = s.ctx.Database[method];
    s.ctx.Database[method] = function (...args) {
      const result = original.apply(this, args);
      if (!fired && args[0] === target) { fired = true; throw new Error('Injected lost write reply'); }
      return result;
    };
    assert.match(s.send(confirm.data, USER, true).results[0], /^error:/, target);
    s.ctx.Database[method] = original;
    assert.equal(fired, true, target);
    assert.match(s.send(cancel.data, USER, true).results[0], /^error:/, target);
    assert.deepEqual(s.send(confirm.data, USER, true).results, ['confirmed'], target);
    assert.deepEqual(s.send(confirm.data, USER, true).results, ['confirmed'], target);
    assert.equal(s.rows('ApiDrafts')[0].draft_status, 'CONFIRMED');
    if (target === 'PaymentPlans' || target === 'PaymentSchedules' || target === 'ApiDrafts') {
      assert.equal(s.rows('PaymentPlans').length, 1); assert.equal(s.rows('PaymentSchedules').length, 3);
    }
    if (target === 'Transactions') assert.equal(s.rows('Transactions').length, 1);
    if (target === 'Budgets') assert.equal(s.rows('Budgets').length, 1);
    assert.equal(s.ai.count, 0);
  }
});
test('TC-X03: stale masters do not break approvals; web confirmation has same identity/idempotency as chat', () => {
  const s = setup();
  s.send(s.plan()); const confirm = s.buttons()[1].data;
  const id = s.rows('ApiDrafts')[0].draft_id;
  assert.equal(s.ctx.api_approveApiDraft(id).ok, true);
  assert.deepEqual(s.send(confirm, USER, true).results, ['confirmed']);
  s.ctx.MasterData.setActive('account', s.bank.account_id, false, { actor: s.actor, idempotencyKey: key() });
  assert.equal(s.ctx.ApiDrafts.listForWeb().recent.length, 1);
  assert.deepEqual(s.send(confirm, USER, true).results, ['confirmed']);
  assert.equal(s.rows('PaymentPlans').length, 1);
});
test('TC-A04: template text is sent manually into existing AI/draft flow; quota is untouched until send', () => {
  const s = setup(); s.save(s.template({ amount: 65 })); s.send('รายการประจำ');
  const action = s.last()[0].contents.body.contents[1].action;
  s.send(action.data, USER, true); assert.equal(s.rows('ApiDrafts').length, 0);
  let parses = 0;
  s.ctx.AiParser.parse = () => { parses++; return { intent: 'TRANSACTION', params: { transaction_type: 'EXPENSE', amount: 65, category: s.food.category_id, item_name: 'กาแฟ' } }; };
  assert.deepEqual(s.send(action.fillInText).results, ['draft']); assert.equal(parses, 1);
  assert.equal(s.rows('Transactions').length, 0); assert.deepEqual(s.confirm().results, ['confirmed']); assert.equal(s.rows('Transactions').length, 1);
});
test('TC-C05: expired selection context and invalid monthly/trip fields are rejected without AI', () => {
  const s = setup(), b = s.eventBudget({ budget_name: 'Expired' });
  const form = s.spendInput(b.budget_id), token = /บริบทงบ: (\w+)/.exec(form)[1];
  const cache = s.ctx.CacheService.getScriptCache(), state = JSON.parse(cache.get('line-budget:' + token));
  state.expires = 0; cache.put('line-budget:' + token, JSON.stringify(state), 21600);
  assert.match(s.send(form).results[0], /^error:/);
  for (const invalid of [s.budgetForm({ 'ประเภท': 'Other' }), s.budgetForm({ 'งบประมาณ': '0' }), s.budgetForm({ 'ชื่อ': '' }), s.budgetForm({ 'วันที่สิ้นสุด': '2000-01-01' }), s.budgetForm({ 'ประเภท': 'งบประมาณ', 'หมวดหมู่': '' })]) assert.match(s.send(invalid).results[0], /^error:/);
  assert.equal(s.rows('ApiDrafts').length, 0); assert.equal(s.ai.count, 0);
});
test('TC-C06: only current-month monthly budgets are listed, card expense and pagination; duplicate warning remains advisory', () => {
  const s = setup(), ym = Number(s.ctx.Util.todayIso().slice(0,7).replace('-', '')), old = s.ctx.Validation.addMonths(ym, -1);
  s.ctx.Budgets.save({ budget_month: old, budget_name: 'เดือนก่อน', owner_id: s.owner.owner_id, amount: 100, category_ids: [s.food.category_id] }, { actor: s.actor, idempotencyKey: key() });
  s.ctx.Budgets.save({ budget_month: ym, budget_name: 'เดือนนี้', owner_id: s.owner.owner_id, amount: 100, category_ids: [s.food.category_id] }, { actor: s.actor, idempotencyKey: key() });
  const listed = s.ctx.LineRichMenu.activeBudgets(s.call).map(b => b.budget_name);
  assert.ok(listed.includes('เดือนนี้')); assert.ok(!listed.includes('เดือนก่อน'), 'งบเดือนก่อนใช้วันที่วันนี้ไม่ได้ จึงไม่แสดง');
  const b = s.eventBudget({ budget_name: 'Card spending' });
  const form = s.spendInput(b.budget_id).replace('บัญชี: KBank', 'บัญชี: Card');
  s.send(form); assert.deepEqual(s.confirm().results, ['confirmed']);
  assert.equal(s.rows('Transactions')[0].transaction_type, 'CREDIT_PURCHASE');
  s.send(form); assert.match(s.last()[0].contents.body.contents[1].text, /อาจซ้ำ/);
  s.send(s.buttons()[0].data, USER, true); assert.equal(s.rows('Transactions').length, 1);
  for (let i=0;i<7;i++) s.eventBudget({ budget_name: 'Page '+i });
  s.send('rm=1&a=budgets', USER, true);
  const next = s.last()[0].contents.body.contents.find(x=>x.action&&x.action.label==='ถัดไป').action;
  s.send(next.data, USER, true); assert.match(s.last()[0].altText,/หน้า 2/); assert.equal(s.ai.count,0);
});
test('TC-X04: another authorized Google actor cannot confirm/cancel a new scoped LINE draft', () => {
  const s = setup(); s.send(s.plan());
  const id = s.rows('ApiDrafts')[0].draft_id;
  s.ctx.__props.ALLOWED_EMAILS = 'owner@example.com,reviewer@example.com';
  s.ctx.__state.activeEmail = 'reviewer@example.com';
  assert.equal(s.ctx.api_approveApiDraft(id).ok, false);
  assert.equal(s.ctx.api_cancelApiDraft(id).ok, false);
  assert.equal(s.rows('ApiDrafts')[0].draft_status,'PENDING');
  assert.equal(s.rows('PaymentPlans').length,0);
  s.ctx.__state.activeEmail = 'owner@example.com';
  assert.equal(s.ctx.api_cancelApiDraft(id).ok,true);
});
test('TC-LINE-ALIASES: actual OA menu labels open deterministic menus without AI or drafts', () => {
  const s = setup();
  for (const command of ['รายการที่ใช้ประจำ','เพิ่มรายการผ่อนชำระ','งบ/ทริป','สรุปเดือนนี้','ยอดเงิน','วิธีใช้']) {
    assert.equal(s.send(command).ok,true);
  }
  assert.equal(s.ai.count,0); assert.equal(s.rows('ApiDrafts').length,0); assert.equal(s.rows('Transactions').length,0);
  assert.deepEqual(s.send(s.plan().replace(/^เพิ่มรายการผ่อน/, 'เพิ่มรายการผ่อนชำระ')).results,['draft']);
  assert.equal(s.ai.count,0); assert.equal(s.rows('PaymentPlans').length,0);
});

test('TC-FIX-TEMPLATE-CORRUPT: corrupt template setting gives clear error and is never overwritten', () => {
  const s = setup();
  assert.equal(s.save(s.template()).ok, true);
  const hit = s.ctx.Database.findRowsByValue('Settings', 'description', 'LINE quick templates')[0];
  s.ctx.Database.writeRowAt('Settings', hit.rowNumber, Object.assign({}, plain(hit.row), { setting_value: '{broken' }));
  assert.deepEqual(s.send('รายการประจำ').results, ['error:LINE_TEMPLATES_CORRUPT']);
  assert.match(s.last()[0].text, /แม่แบบ LINE ใน Settings เสีย/);
  const saved = s.save(s.template({ item_name: 'ชา' }));
  assert.equal(saved.ok, false); assert.equal(saved.code, 'LINE_TEMPLATES_CORRUPT');
  assert.equal(s.ctx.Database.findRowsByValue('Settings', 'description', 'LINE quick templates')[0].row.setting_value, '{broken');
  assert.equal(s.rows('Transactions').length, 0);
});

test('TC-FIX-PLACEHOLDER: template sent with [ยอดเงิน] unedited is answered without AI, quota or draft', () => {
  const s = setup();
  assert.equal(s.save(s.template()).ok, true);
  s.send('รายการประจำ');
  const fill = s.last()[0].contents.body.contents.find(x => x.action && x.action.fillInText).action.fillInText;
  assert.match(fill, /\[ยอดเงิน\]/);
  assert.deepEqual(s.send(fill).results, ['template-amount-missing']);
  assert.match(s.last()[0].text, /แทน \[ยอดเงิน\] ด้วยยอดเงินจริง/);
  assert.equal(s.ai.count, 0);
  assert.equal(s.rows('ApiDrafts').length, 0);
  assert.equal(s.rows('Transactions').length, 0);
});

test('TC-PLAN-TEMPLATE: plan template prefills installment form; send creates plan only after confirm, no AI', () => {
  const s = setup();
  // validation: plan uses EXPENSE category, count 2–360 or blank, no LOAN
  assert.equal(s.save(s.template({ transaction_type: 'PLAN', category_id: s.income.category_id })).ok, false);
  for (const n of ['1', '361', '2.5']) assert.equal(s.save(s.template({ transaction_type: 'PLAN', installment_count: n })).ok, false, n);
  assert.equal(s.save(s.template({ transaction_type: 'PLAN', item_name: 'มือถือ', account_id: s.card.account_id, amount: '1200', installment_count: '3' })).ok, true);
  assert.equal(s.save(s.template({ transaction_type: 'PLAN', item_name: 'ทีวี', installment_count: '' })).ok, true);
  const items = plain(s.ctx.QuickTemplates.list(s.call));
  assert.equal(items.find(i => i.item_name === 'มือถือ').installment_count, 3);
  assert.equal(items.find(i => i.item_name === 'ทีวี').installment_count, '');
  s.send('รายการประจำ');
  const actions = s.last()[0].contents.body.contents.filter(x => x.action).map(x => x.action);
  const full = actions.find(a => a.label === 'ผ่อน: มือถือ');
  assert.ok(full, JSON.stringify(actions.map(a => a.label)));
  assert.equal(full.fillInText, 'เพิ่มรายการผ่อน\nชื่อรายการ: มือถือ\nยอดรวมที่ต้องชำระ: 1200\nจำนวนงวด: 3\nวันที่เริ่มชำระ:\nบัญชี: Card\nหมวดหมู่: อาหาร\nหมายเหตุ:');
  // blank fields are rejected by the deterministic form, never sent to AI
  assert.match(s.send(full.fillInText).results[0], /^error:/);
  assert.match(s.last()[0].text, /วันที่เริ่มชำระ/);
  const blank = actions.find(a => a.label === 'ผ่อน: ทีวี').fillInText;
  assert.match(blank, /ยอดรวมที่ต้องชำระ:\nจำนวนงวด:\n/);
  // user fills the date and sends: draft only, plan after confirm
  assert.deepEqual(s.send(full.fillInText.replace('วันที่เริ่มชำระ:', 'วันที่เริ่มชำระ: 2026-12-25')).results, ['draft']);
  assert.equal(s.rows('PaymentPlans').length, 0);
  assert.deepEqual(s.confirm().results, ['confirmed']);
  const plans = s.rows('PaymentPlans');
  assert.equal(plans.length, 1);
  assert.equal(plans[0].account_id, s.card.account_id);
  assert.equal(plans[0].installment_count, 3);
  assert.equal(plans[0].total_amount, 1200);
  assert.equal(s.rows('PaymentSchedules').length, 3);
  assert.equal(s.rows('Transactions').length, 0);
  assert.equal(s.ai.count, 0);
  // legacy templates without installment_count still render
  assert.equal(s.save(s.template()).ok, true);
  s.send('รายการประจำ'); assert.equal(s.ai.count, 0);
});

test('TC-ONETIME: pending one-time payment form with due shortcuts; template; plan only after confirm, no AI', () => {
  const s = setup(), today = s.ctx.Util.todayIso(), ym = Number(today.slice(0, 7).replace('-', ''));
  const next = s.ctx.Validation.addMonths(ym, 1);
  const form = (due, extra = {}) => 'เพิ่มรายการรอชำระ\n' + Object.entries({ 'ชื่อรายการ': 'ค่าประกัน', 'ยอดเงิน': '8,500', 'ครบกำหนด': due, 'บัญชี': 'Card', 'หมวดหมู่': 'อาหาร', 'หมายเหตุ': '', ...extra }).map(([k, v]) => k + ': ' + v).join('\n');
  // menu buttons: from installment menu and from short command
  s.send('เพิ่มรายการผ่อน');
  const btn = s.last()[0].contents.body.contents.find(x => x.action && x.action.data === 'rm=1&a=onetime-form').action;
  assert.equal(btn.fillInText, 'เพิ่มรายการรอชำระ\nชื่อรายการ:\nยอดเงิน:\nครบกำหนด:\nบัญชี:\nหมวดหมู่:\nหมายเหตุ:');
  assert.deepEqual(s.send('รอชำระ').results, ['rich-menu']);
  assert.deepEqual(s.send('rm=1&a=onetime-form', USER, true).results, ['prefill']);
  // shortcuts → due date
  const cases = [['สิ้นเดือนนี้', s.ctx.Validation.dueDateOf(ym, 31)], ['สิ้นเดือน หน้า', s.ctx.Validation.dueDateOf(next, 31)],
    ['เดือนหน้า', s.ctx.Validation.dueDateOf(next, Number(today.slice(8)))], ['2027-02-15', '2027-02-15']];
  for (const [due, expect] of cases) {
    assert.deepEqual(s.send(form(due)).results, ['draft'], due);
    const summary = s.last()[0].contents.body.contents[1].text;
    assert.match(summary, /รอชำระครั้งเดียว — ค่าประกัน/);
    assert.ok(summary.includes('ครบกำหนด ' + expect), due + ' → ' + summary);
    s.send(s.buttons()[0].data, USER, true); // cancel
  }
  // invalid input rejected without AI or draft
  const draftsBefore = s.rows('ApiDrafts').length;
  for (const bad of [form('พรุ่งนี้ก่อนเที่ยง'), form(''), form('สิ้นเดือนนี้', { 'ยอดเงิน': 'abc' }), form('สิ้นเดือนนี้', { 'หมวดหมู่': 'เงินเดือน' })]) assert.match(s.send(bad).results[0], /^error:/);
  assert.equal(s.rows('ApiDrafts').length, draftsBefore);
  // confirm creates ONE_TIME plan with one schedule, no transaction
  s.send(form('สิ้นเดือนหน้า')); assert.equal(s.rows('PaymentPlans').length, 0);
  assert.deepEqual(s.confirm().results, ['confirmed']);
  const plan = s.rows('PaymentPlans')[0], sch = s.rows('PaymentSchedules');
  assert.equal(plan.plan_type, 'ONE_TIME'); assert.equal(plan.installment_count, 1); assert.equal(plan.total_amount, 8500); assert.equal(plan.account_id, s.card.account_id);
  assert.equal(sch.length, 1); assert.equal(sch[0].payment_month, next); assert.equal(sch[0].saving_month, next); assert.equal(sch[0].due_date, s.ctx.Validation.dueDateOf(next, 31));
  assert.equal(s.rows('Transactions').length, 0);
  // template type ONE_TIME
  assert.equal(s.save(s.template({ transaction_type: 'ONE_TIME', category_id: s.income.category_id })).ok, false);
  assert.equal(s.save(s.template({ transaction_type: 'ONE_TIME', item_name: 'ค่าน้ำ', amount: '350' })).ok, true);
  s.send('รายการประจำ');
  const t = s.last()[0].contents.body.contents.find(x => x.action && x.action.label === 'รอชำระ: ค่าน้ำ').action;
  assert.equal(t.fillInText, 'เพิ่มรายการรอชำระ\nชื่อรายการ: ค่าน้ำ\nยอดเงิน: 350\nครบกำหนด:\nบัญชี: KBank\nหมวดหมู่: อาหาร\nหมายเหตุ:');
  assert.deepEqual(s.send(t.fillInText.replace('ครบกำหนด:', 'ครบกำหนด: สิ้นเดือนนี้')).results, ['draft']);
  assert.equal(s.ai.count, 0);
});

test('TC-ACCOUNT-DISPLAY-NAME: LINE forms accept the account display name shown on the web, spacing/case-insensitive; unknown lists options', () => {
  const s = setup();
  s.ctx.MasterData.update('account', s.card.account_id, { account_name: 'Card', account_type: 'CREDIT_CARD', owner_id: s.owner.owner_id, display_name: 'KTC Visa' }, { actor: s.actor, idempotencyKey: key() });
  const form = acc => 'เพิ่มรายการรอชำระ\nชื่อรายการ: ค่าประกัน\nยอดเงิน: 100\nครบกำหนด: สิ้นเดือนนี้\nบัญชี: ' + acc + '\nหมวดหมู่: อาหาร\nหมายเหตุ:';
  for (const acc of ['KTC Visa', 'ktc   visa', 'Card', s.card.account_id]) {
    assert.deepEqual(s.send(form(acc)).results, ['draft'], acc);
    s.send(s.buttons()[0].data, USER, true);
  }
  assert.match(s.send(form('KTC Master')).results[0], /^error:/);
  const msg = s.last()[0].text;
  assert.match(msg, /ไม่พบบัญชี "KTC Master"/);
  assert.match(msg, /เลือกจาก: .*KTC Visa/);
  // installment form too, and template prefill uses the display name
  assert.deepEqual(s.send(s.plan({ 'บัญชี': 'KTC Visa' })).results, ['draft']);
  assert.equal(s.save(s.template({ transaction_type: 'ONE_TIME', item_name: 'ค่าน้ำ', account_id: s.card.account_id })).ok, true);
  s.send('รายการประจำ');
  const t = s.last()[0].contents.body.contents.find(x => x.action && x.action.label === 'รอชำระ: ค่าน้ำ').action;
  assert.match(t.fillInText, /บัญชี: KTC Visa/);
  assert.equal(s.ai.count, 0);
});

test('TC-ACCOUNT-DUP-DISPLAY: same display name on another owner resolves to own account; same-owner duplicate lists ids and id works', () => {
  const s = setup(), req = () => ({ actor: s.actor, idempotencyKey: key() });
  s.ctx.MasterData.update('account', s.card.account_id, { account_name: 'Card', account_type: 'CREDIT_CARD', owner_id: s.owner.owner_id, display_name: 'KTC Visa' }, req());
  const other = plain(s.ctx.MasterData.create('account', { account_name: 'Card2', account_type: 'CREDIT_CARD', owner_id: s.otherOwner.owner_id, display_name: 'KTC Visa' }, req()));
  const form = acc => 'เพิ่มรายการรอชำระ\nชื่อรายการ: ค่าประกัน\nยอดเงิน: 100\nครบกำหนด: สิ้นเดือนนี้\nบัญชี: ' + acc + '\nหมวดหมู่: อาหาร\nหมายเหตุ:';
  assert.deepEqual(s.send(form('KTC Visa')).results, ['draft']);
  s.confirm();
  assert.equal(s.rows('PaymentPlans')[0].account_id, s.card.account_id);
  // other owner's account is not offered and cannot be chosen even by id
  assert.match(s.send(form(other.account_id)).results[0], /^error:/);
  assert.doesNotMatch(s.last()[0].text, /Card2/);
  // genuine duplicate within the same owner: options show ids, id resolves
  const dup = plain(s.ctx.MasterData.create('account', { account_name: 'KTC Old', account_type: 'CREDIT_CARD', owner_id: s.owner.owner_id, display_name: 'KTC Visa' }, req()));
  assert.match(s.send(form('KTC Visa')).results[0], /^error:/);
  const msg = s.last()[0].text;
  assert.match(msg, /ชื่อบัญชีซ้ำ/);
  assert.ok(msg.includes('KTC Visa (รหัส ' + s.card.account_id + ')') && msg.includes('KTC Visa (รหัส ' + dup.account_id + ')'), msg);
  assert.deepEqual(s.send(form(dup.account_id)).results, ['draft']);
  assert.equal(s.ai.count, 0);
});

test('TC-TEMPLATE-DUP-DISPLAY: template prefill uses account id when its display name is ambiguous, so the form sends', () => {
  const s = setup(), req = () => ({ actor: s.actor, idempotencyKey: key() });
  s.ctx.MasterData.update('account', s.card.account_id, { account_name: 'Card', account_type: 'CREDIT_CARD', owner_id: s.owner.owner_id, display_name: 'KTC Visa' }, req());
  s.ctx.MasterData.create('account', { account_name: 'KTC Old', account_type: 'CREDIT_CARD', owner_id: s.owner.owner_id, display_name: 'KTC Visa' }, req());
  assert.equal(s.save(s.template({ transaction_type: 'ONE_TIME', item_name: 'ค่าน้ำ', amount: '350', account_id: s.card.account_id })).ok, true);
  s.send('รายการประจำ');
  const fill = s.last()[0].contents.body.contents.find(x => x.action && x.action.label === 'รอชำระ: ค่าน้ำ').action.fillInText;
  assert.match(fill, new RegExp('บัญชี: ' + s.card.account_id + '\n'));
  assert.deepEqual(s.send(fill.replace('ครบกำหนด:', 'ครบกำหนด: สิ้นเดือนนี้')).results, ['draft']);
});
