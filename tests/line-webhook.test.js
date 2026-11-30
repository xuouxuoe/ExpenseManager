'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { createDbContext } = require('./gas-shim');

const plain = (x) => JSON.parse(JSON.stringify(x));
let seq = 0;
const key = () => `line-test-${String(++seq).padStart(6, '0')}`;
const USER = 'U' + 'a'.repeat(32);
const STRANGER = 'U' + 'f'.repeat(32);
const LINE_TOKEN = 'line-token-' + 'T'.repeat(40);
const newApiKey = () => 'emk_' + crypto.randomBytes(32).toString('base64url');

function setup(clientInput = {}, props = {}) {
  const ctx = createDbContext();
  Object.assign(ctx.__props, { DB_TARGET: 'TEST', AI_API_KEY: 'sk-test-xxxxxxxxxxxx', AI_MODEL: 'test-model', LINE_CHANNEL_ACCESS_TOKEN: LINE_TOKEN }, props);
  const actor = { actorId: 'owner@example.com' };
  const mk = (type, input) => plain(ctx.MasterData.create(type, input, { idempotencyKey: key(), actor }));
  const dad = mk('owner', { owner_name: 'พ่อ' });
  const kbank = mk('account', { account_name: 'KBank', account_type: 'BANK' });
  const food = mk('category', { category_name: 'อาหาร', category_type: 'EXPENSE' });
  const createClient = (input) => {
    const apiKey = newApiKey();
    const res = ctx.api_createApiClient({ client_name: 'LINE', scopes: ['READ', 'WRITE'], api_key: apiKey, ...input }, key());
    assert.equal(res.ok, true, JSON.stringify(res));
    return apiKey;
  };
  const lineKey = createClient({ allowed_channel_user_ids: USER, default_account_id: kbank.account_id, default_owner_id: dad.owner_id, ...clientInput });
  const ai = { reply: null, calls: 0 };
  const replies = [];
  ctx.__state.fetch = (url, options) => {
    const body = JSON.parse(options.payload);
    if (url === 'https://api.line.me/v2/bot/message/reply') {
      assert.equal(options.headers.Authorization, 'Bearer ' + LINE_TOKEN);
      replies.push(body);
      return { code: 200, body: {} };
    }
    ai.calls += 1;
    return { code: 200, body: { choices: [{ message: { content: JSON.stringify(ai.reply) } }] } };
  };
  const send = (events, k = lineKey) => plain(ctx.LineWebhook.handle({ parameter: { line_key: k }, postData: { contents: JSON.stringify({ destination: 'Uxxx', events }) } }));
  let n = 0;
  const textEvent = (t, userId = USER) => ({ type: 'message', webhookEventId: '01HZZZTEST' + String(++n).padStart(16, '0'), replyToken: 'rt-' + n,
    source: { type: 'user', userId }, message: { type: 'text', id: 'm' + n, text: t } });
  const postback = (data, userId = USER) => ({ type: 'postback', webhookEventId: '01HZZZPOST' + String(++n).padStart(16, '0'), replyToken: 'rt-' + n,
    source: { type: 'user', userId }, postback: { data } });
  const rows = (sheet) => plain(ctx.Database.readAll(sheet).rows);
  const lastReply = () => replies[replies.length - 1];
  const buttonsOf = (msg) => msg.contents.footer.contents.map((b) => b.action);
  return { ctx, dad, kbank, food, lineKey, createClient, ai, replies, send, textEvent, postback, rows, lastReply, buttonsOf };
}

const coffee = (s) => ({ intent: 'TRANSACTION', transaction_type: 'EXPENSE', transaction_date: null, amount: 65, from_account: null, to_account: null,
  category: s.food.category_id, owner: null, item_name: 'กาแฟ', description: null, note: null, message: null });

test('explicit cash account and amount survive AI result → draft preview → confirmation without using bank default', () => {
  const s = setup();
  const cash = plain(s.ctx.MasterData.create('account', { account_name: 'กระเป๋าเงินสดทดสอบ', account_type: 'CASH' },
    { actor: { actorId: 'owner@example.com' }, idempotencyKey: key() }));
  s.ai.reply = { ...coffee(s), amount: 60, item_name: 'อาหาร', from_account: cash.account_id };
  s.send([s.textEvent('อาหาร 60 จ่ายด้วย กระเป๋าเงินสดทดสอบ หมวดอาหาร')]);
  const summary = s.lastReply().messages[0].contents.body.contents[1].text;
  assert.match(summary, /รายจ่าย 60\.00 บาท — อาหาร/);
  assert.match(summary, /บัญชี กระเป๋าเงินสดทดสอบ/);
  assert.match(summary, /หมวด อาหาร/);
  const stored = JSON.parse(s.rows('ApiDrafts')[0].draft_json);
  assert.equal(stored.amount, 60);
  assert.equal(stored.from_account_id, cash.account_id);
  assert.notEqual(stored.from_account_id, s.kbank.account_id);
  assert.equal(s.rows('Transactions').length, 0);
  const confirm = s.buttonsOf(s.lastReply().messages[0])[1].data;
  s.send([s.postback(confirm)]);
  const tx = s.rows('Transactions')[0];
  assert.equal(tx.amount, 60);
  assert.equal(tx.item_name, 'อาหาร');
  assert.equal(tx.from_account_id, cash.account_id);
  assert.equal(tx.category_id, s.food.category_id);
});

test('stale draft counter must not return an old confirmed draft for a new LINE message', () => {
  const s = setup();
  s.ai.reply = { ...coffee(s), amount: 62, item_name: 'ผู้ขายทดสอบ' };
  s.send([s.textEvent('รายการเก่า 62')]);
  s.send([s.postback(s.buttonsOf(s.lastReply().messages[0])[1].data)]);
  const old = s.rows('ApiDrafts')[0];
  assert.equal(old.draft_status, 'CONFIRMED');
  const cash = plain(s.ctx.MasterData.create('account', { account_name: 'เงินสดทดสอบ', account_type: 'CASH' },
    { actor: { actorId: 'owner@example.com' }, idempotencyKey: key() }));
  // Simulate a Sheet restored/copied ahead of its Script Properties counter.
  s.ctx.IdSequence.reset();
  s.ctx.__props['ID_SEQ_' + s.ctx.Database.spreadsheetKey() + '_ApiDrafts'] = '0';
  s.ctx.__props['ID_SEQ_' + s.ctx.Database.spreadsheetKey() + '_Transactions'] = '0';
  s.ctx.Database.resetExecutionCache();
  s.ai.reply = { ...coffee(s), amount: 60, item_name: 'อาหาร', from_account: cash.account_id };
  s.send([s.textEvent('อาหาร 60 จ่ายด้วย เงินสดทดสอบ หมวดอาหาร')]);
  const summary = s.lastReply().messages[0].contents.body.contents[1].text;
  assert.equal(s.rows('ApiDrafts').length, 2);
  assert.doesNotMatch(summary, /บันทึกแล้ว|62\.00|ผู้ขายทดสอบ/);
  assert.match(summary, /รายจ่าย 60\.00 บาท — อาหาร/);
  assert.match(summary, /บัญชี เงินสดทดสอบ/);
  const fresh = s.rows('ApiDrafts').find(d => d.draft_id !== old.draft_id);
  assert.equal(fresh.draft_status, 'PENDING');
  assert.equal(s.rows('Transactions').length, 1, 'new message must not write a transaction');
  const confirmFresh = s.buttonsOf(s.lastReply().messages[0])[1].data;
  assert.deepEqual(s.send([s.postback(confirmFresh)]).results, ['confirmed']);
  assert.equal(s.rows('Transactions').length, 2);
  const saved = s.rows('Transactions').find(t => t.item_name === 'อาหาร');
  assert.equal(saved.amount, 60);
  assert.equal(saved.from_account_id, cash.account_id);
  assert.match(s.lastReply().messages[0].text, new RegExp('รายการ #' + saved.transaction_id + ' · ฐานข้อมูล TEST'));
  assert.deepEqual(s.send([s.postback(confirmFresh)]).results, ['confirmed']);
  assert.equal(s.rows('Transactions').length, 2, 'repeat confirmation must not create another transaction');
});

test('draft creation rejects an occupied ID instead of replying with unrelated historical data', () => {
  const s = setup();
  s.ai.reply = { ...coffee(s), amount: 62, item_name: 'รายการเก่าทดสอบ' };
  s.send([s.textEvent('เก่า 62')]);
  const old = s.rows('ApiDrafts')[0];
  s.send([s.postback(s.buttonsOf(s.lastReply().messages[0])[1].data)]);
  const next = s.ctx.IdSequence.next;
  s.ctx.IdSequence.next = sheet => sheet === 'ApiDrafts' ? old.draft_id : next(sheet);
  s.ai.reply = { ...coffee(s), amount: 60, item_name: 'อาหาร' };
  assert.deepEqual(s.send([s.textEvent('อาหาร 60')]).results, ['error:VALIDATION_DRAFT_CONFLICT']);
  assert.equal(s.rows('ApiDrafts').length, 1);
  assert.doesNotMatch(s.lastReply().messages[0].text, /รายการเก่าทดสอบ|62\.00/);
  assert.equal(s.rows('Transactions').length, 1);
});

test('ข้อความ → AI → ร่าง → ตอบ Flex พร้อมปุ่มยืนยัน/ยกเลิก โดยยังไม่บันทึก', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  const res = s.send([s.textEvent('กาแฟ 65')]);
  assert.deepEqual(res, { ok: true, results: ['draft'] });
  const msg = s.lastReply().messages[0];
  assert.equal(s.lastReply().replyToken, 'rt-1');
  assert.equal(msg.type, 'flex');
  assert.match(msg.contents.body.contents[1].text, /รายจ่าย 65\.00 บาท — กาแฟ/);
  const [cancel, confirm] = s.buttonsOf(msg);
  assert.equal(confirm.label, 'ยืนยัน');
  assert.ok(confirm.data.length <= 300);
  assert.match(confirm.data, /^em=1&a=c&d=\d+&t=[a-f0-9]{32}$/);
  assert.match(cancel.data, /^em=1&a=x&/);
  const draft = s.rows('ApiDrafts')[0];
  assert.equal(draft.channel_user_id, USER);
  assert.equal(draft.draft_status, 'PENDING');
  assert.equal(s.rows('Transactions').length, 0);
  assert.equal(s.ctx.__state.logs.join('\n').includes('กาแฟ'), false, 'ไม่ log ข้อความผู้ใช้');
  assert.ok(s.ctx.__state.logs.includes('LINE_WEBHOOK: draft'));
});

test('กดยืนยัน → บันทึกธุรกรรม source AI ครั้งเดียว; กดซ้ำได้ผลเดิม; กดยกเลิกหลังยืนยันแจ้งสถานะ', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  s.send([s.textEvent('กาแฟ 65')]);
  const [cancel, confirm] = s.buttonsOf(s.lastReply().messages[0]);
  assert.deepEqual(s.send([s.postback(confirm.data)]).results, ['confirmed']);
  assert.match(s.lastReply().messages[0].text, /^บันทึกแล้ว/);
  assert.deepEqual(s.send([s.postback(confirm.data)]).results, ['confirmed']);
  const txs = s.rows('Transactions');
  assert.equal(txs.length, 1);
  assert.equal(txs[0].source, 'AI');
  assert.equal(txs[0].from_account_id, s.kbank.account_id);
  assert.deepEqual(s.send([s.postback(cancel.data)]).results, ['error:DRAFT_NOT_PENDING']);
  assert.match(s.lastReply().messages[0].text, /ยืนยันแล้ว/);
});

test('กดยกเลิก → ร่าง CANCELLED ไม่บันทึก; postback ที่ token ผิดหรือไม่ใช่ของระบบถูกปฏิเสธ/ข้าม', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  s.send([s.textEvent('กาแฟ 65')]);
  const [cancel, confirm] = s.buttonsOf(s.lastReply().messages[0]);
  assert.deepEqual(s.send([s.postback(confirm.data.replace(/t=[a-f0-9]+/, 't=' + '0'.repeat(32)))]).results, ['error:INVALID_CONFIRM_TOKEN']);
  assert.deepEqual(s.send([s.postback('action=other')]).results, ['ignored']);
  assert.deepEqual(s.send([s.postback(cancel.data)]).results, ['cancelled']);
  assert.equal(s.rows('ApiDrafts')[0].draft_status, 'CANCELLED');
  assert.equal(s.rows('Transactions').length, 0);
});

test('userId ที่ไม่ได้รับอนุญาต: ตอบ userId ให้ผู้ดูแลเพิ่ม โดยไม่เรียก AI และกดปุ่มของคนอื่นไม่ได้', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  assert.deepEqual(s.send([s.textEvent('กาแฟ 65', STRANGER)]).results, ['forbidden']);
  assert.match(s.lastReply().messages[0].text, new RegExp(STRANGER));
  assert.equal(s.ai.calls, 0);
  s.send([s.textEvent('กาแฟ 65')]);
  const [, confirm] = s.buttonsOf(s.lastReply().messages[0]);
  assert.deepEqual(s.send([s.postback(confirm.data, STRANGER)]).results, ['forbidden']);
  assert.equal(s.rows('Transactions').length, 0);
});

test('LINE ส่งเหตุการณ์ซ้ำ (webhookEventId เดิม) → เรียก AI และสร้างร่างครั้งเดียว', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  const ev = s.textEvent('กาแฟ 65');
  s.send([ev]);
  assert.deepEqual(s.send([{ ...ev, deliveryContext: { isRedelivery: true } }]).results, ['duplicate']);
  assert.equal(s.ai.calls, 1);
  assert.equal(s.rows('ApiDrafts').length, 1);
});

test('ข้อความที่ไม่ใช่รายการ / ข้อมูลผิด / วิธีใช้ / รูปภาพ / กลุ่ม', () => {
  const s = setup();
  s.ai.reply = { ...coffee(s), intent: 'OTHER', message: 'ไม่พบจำนวนเงิน' };
  assert.deepEqual(s.send([s.textEvent('สวัสดี')]).results, ['other']);
  assert.match(s.lastReply().messages[0].text, /ไม่พบจำนวนเงิน/);
  s.ai.reply = { ...coffee(s), from_account: 'SCB' };
  assert.deepEqual(s.send([s.textEvent('กาแฟ 65 scb')]).results, ['error:VALIDATION_NOT_FOUND']);
  assert.match(s.lastReply().messages[0].text, /ตัวเลือก: .*KBank/);
  const before = s.ai.calls;
  assert.deepEqual(s.send([s.textEvent('วิธีใช้')]).results, ['help']);
  assert.equal(s.ai.calls, before);
  assert.deepEqual(s.send([{ type: 'message', webhookEventId: '01HZZZSTICK000000000000001', replyToken: 'rt-img', source: { type: 'user', userId: USER }, message: { type: 'sticker', id: 'i1' } }]).results, ['unsupported']);
  assert.deepEqual(s.send([{ type: 'message', webhookEventId: '01HZZZGROUP000000000000001', replyToken: 'rt-g', source: { type: 'group', groupId: 'C1', userId: USER }, message: { type: 'text', text: 'กาแฟ 65' } }]).results, ['ignored']);
  assert.deepEqual(s.send([{ type: 'follow', webhookEventId: '01HZZZFOLLOW00000000000001', replyToken: 'rt-f', source: { type: 'user', userId: USER } }]).results, ['help']);
  s.ctx.__props.AI_API_KEY = '';
  assert.deepEqual(s.send([s.textEvent('กาแฟ 65')]).results, ['error:AI_NOT_CONFIGURED']);
  assert.match(s.lastReply().messages[0].text, /ยังไม่ได้ตั้งค่า AI/);
  assert.equal(s.rows('ApiDrafts').length, 0);
});

test('การยืนยันตัวตนของ webhook: line_key ผิด, ไม่มีสิทธิ์ WRITE, ไม่กำหนด userId → ไม่ประมวลผล; ปุ่ม Verify (events ว่าง) ตอบ ok', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  assert.deepEqual(s.send([], s.lineKey), { ok: true, results: [] });
  // Verify ตอบทันทีโดยไม่เปิด Spreadsheet (LINE รอคำตอบไม่นาน) แม้ key ผิด เพราะไม่มีการประมวลผล
  const { countCalls, resetCalls } = require('./gas-shim');
  resetCalls(s.ctx.__ss);
  assert.deepEqual(s.send([], newApiKey()), { ok: true, results: [] });
  const calls = countCalls(s.ctx.__ss);
  assert.equal(calls.getRange + calls.getSheetByName, 0, JSON.stringify(calls));
  assert.equal(s.send([s.textEvent('กาแฟ 65')], newApiKey()).code, 'UNAUTHORIZED');
  const readOnly = s.createClient({ scopes: ['READ'], allowed_channel_user_ids: USER });
  assert.equal(s.send([s.textEvent('กาแฟ 65')], readOnly).code, 'FORBIDDEN_SCOPE');
  assert.equal(plain(s.ctx.LineWebhook.handle({ parameter: { line_key: s.lineKey }, postData: { contents: '{bad' } })).code, 'BAD_REQUEST');
  assert.equal(s.replies.length, 0, 'key ผิด/ไม่มีสิทธิ์ ไม่ตอบอะไร');
  // ยังไม่กำหนด userId: ไม่ประมวลผลรายการ แต่ตอบ userId ของผู้ส่งเพื่อให้ผู้ดูแลนำไปใส่
  const noUsers = s.createClient({});
  const setupRes = s.send([s.textEvent('กาแฟ 65')], noUsers);
  assert.equal(setupRes.code, 'FORBIDDEN_CHANNEL');
  assert.deepEqual(setupRes.results, ['setup']);
  assert.equal(s.replies.length, 1);
  assert.match(s.lastReply().messages[0].text, new RegExp('ใส่ LINE userId นี้[\\s\\S]*' + USER));
  assert.equal(s.ai.calls, 0);
  assert.equal(s.rows('ApiDrafts').length, 0);
  assert.deepEqual(s.send([{ type: 'message', webhookEventId: '01HZZZGROUP000000000000009', replyToken: 'rt-g9', source: { type: 'group', groupId: 'C1', userId: USER }, message: { type: 'text', text: 'x' } }], noUsers).results, ['ignored']);
  assert.equal(s.replies.length, 1, 'กลุ่มไม่ตอบ');
  const logs = s.ctx.__state.logs.join('\n');
  ['LINE_WEBHOOK: UNAUTHORIZED', 'LINE_WEBHOOK: FORBIDDEN_SCOPE', 'LINE_WEBHOOK: FORBIDDEN_CHANNEL', 'LINE_WEBHOOK: BAD_REQUEST'].forEach((l) => assert.ok(logs.includes(l), l));
  assert.equal(logs.includes(s.lineKey), false);
  assert.equal(logs.includes(USER), false);
});

test('doPost แยกเส้นทาง: มี ?line_key → LINE webhook, ไม่มี → JSON API เดิม', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  const lineOut = JSON.parse(s.ctx.doPost({ parameter: { line_key: s.lineKey }, postData: { contents: JSON.stringify({ events: [] }) } }).getContent());
  assert.deepEqual(lineOut, { ok: true, results: [] });
  const apiOut = JSON.parse(s.ctx.doPost({ parameter: {}, postData: { contents: JSON.stringify({ api_key: s.lineKey, action: 'ping' }) } }).getContent());
  assert.equal(apiOut.ok, true);
  assert.equal(apiOut.data.db_target, 'TEST');
});

test('ไม่ได้ตั้ง LINE token: ประมวลผลได้แต่ไม่ส่งข้อความตอบ และ log เฉพาะสถานะ', () => {
  const s = setup({}, { LINE_CHANNEL_ACCESS_TOKEN: '' });
  s.ai.reply = coffee(s);
  assert.deepEqual(s.send([s.textEvent('กาแฟ 65')]).results, ['draft']);
  assert.equal(s.replies.length, 0);
  assert.match(s.ctx.__state.logs.join('\n'), /LINE_NOT_CONFIGURED/);
});

test('LineSettings: เจ้าของตั้ง token ได้ ไม่ส่งค่ากลับ; ผู้ใช้อื่นตั้งไม่ได้', () => {
  const owner = createDbContext({ properties: { ALLOWED_EMAILS: 'owner@example.com,family@example.com' } });
  assert.equal(owner.api_saveLineSettings({ channel_access_token: 'short' }, key()).code, 'VALIDATION_LINE_SETTINGS');
  const saved = plain(owner.api_saveLineSettings({ channel_access_token: LINE_TOKEN }, key()));
  assert.equal(saved.ok, true, JSON.stringify(saved));
  assert.deepEqual(saved.data, { has_token: true, token_hint: LINE_TOKEN.slice(-4), can_edit: true, last_webhook: null });
  assert.equal(owner.__props.LINE_CHANNEL_ACCESS_TOKEN, LINE_TOKEN);
  assert.equal(JSON.stringify(owner.__ss.sheets.map((x) => x.data)).includes(LINE_TOKEN), false);
  const family = createDbContext({ activeEmail: 'family@example.com', properties: { ALLOWED_EMAILS: 'owner@example.com,family@example.com' } });
  assert.equal(plain(family.api_getLineSettings()).data.can_edit, false);
  assert.equal(family.api_saveLineSettings({ channel_access_token: LINE_TOKEN }, key()).code, 'FORBIDDEN');
});

test('ผลล่าสุดของ webhook แสดงในหน้าเว็บ: Verify, ถูกปฏิเสธ, ร่าง, และปัญหาการตอบกลับ โดยไม่มีข้อมูลลับ', () => {
  const s = setup();
  s.ai.reply = coffee(s);
  const last = () => plain(s.ctx.api_getLineSettings()).data.last_webhook;
  s.send([]);
  assert.equal(last().outcome, 'VERIFY');
  assert.match(last().at, /^\d{4}-\d{2}-\d{2}T/);
  s.send([s.textEvent('กาแฟ 65')], newApiKey());
  assert.equal(last().outcome, 'UNAUTHORIZED');
  s.send([s.textEvent('กาแฟ 65')]);
  assert.equal(last().outcome, 'draft');
  s.ctx.__props.LINE_CHANNEL_ACCESS_TOKEN = '';
  s.send([s.textEvent('ข้าว 50', STRANGER)]);
  assert.equal(last().outcome, 'forbidden / LINE_NOT_CONFIGURED');
  const stored = s.ctx.__props.LINE_LAST_WEBHOOK;
  assert.equal(stored.includes(s.lineKey) || stored.includes(STRANGER) || stored.includes('ข้าว'), false);
  // fetch โยน exception (เช่น ไม่มีสิทธิ์ external_request): เก็บสาเหตุแบบปิดข้อมูลลับ
  s.ctx.__props.LINE_CHANNEL_ACCESS_TOKEN = LINE_TOKEN;
  s.ctx.__state.fetch = () => { throw new Error('You do not have permission to call UrlFetchApp.fetch for ' + STRANGER + ' Bearer ' + LINE_TOKEN); };
  s.send([s.textEvent('ข้าว 60', STRANGER)]);
  const outcome = last().outcome;
  assert.match(outcome, /^forbidden \/ LINE_REPLY_FAILED \[You do not have permission to call UrlFetchApp\.fetch/);
  assert.equal(outcome.includes(STRANGER) || outcome.includes(LINE_TOKEN), false);
  assert.equal(s.ctx.__state.logs.join('\n').includes(LINE_TOKEN), false);
});

test('จ่ายค่าบัตร: EXPENSE+to_account บัตร และ CREDIT_PAYMENT ตรง ๆ → ร่างชำระค่าบัตร ไม่ใช้หมวด; ยืนยันแล้วลดเงินและหนี้ ไม่นับรายจ่าย', () => {
  const s = setup();
  const mk = (input) => plain(s.ctx.MasterData.create('account', input, { actor: { actorId: 'owner@example.com' }, idempotencyKey: key() }));
  const cashCard = mk({ account_name: 'TTB Cash', account_type: 'CASH_CARD' });
  const payCat = plain(s.ctx.MasterData.create('category', { category_name: 'จ่ายค่าบัตร', category_type: 'EXPENSE' }, { actor: { actorId: 'owner@example.com' }, idempotencyKey: key() }));
  const base = { intent: 'TRANSACTION', transaction_date: null, amount: 3295, from_account: s.kbank.account_id, to_account: cashCard.account_id, owner: null,
    item_name: 'จ่ายค่าบัตร TTB Cash', description: null, note: null, message: null };
  // AI จัดเป็นรายจ่ายพร้อมหมวด (กรณีที่ผู้ใช้เจอ) → แปลงเป็นชำระค่าบัตรในร่าง
  s.ai.reply = { ...base, transaction_type: 'EXPENSE', category: payCat.category_id };
  s.send([s.textEvent('จ่ายค่าบัตร TTB Cash ด้วยบัญชีรหัส ' + s.kbank.account_id + ' ยอด 3295 บาท หมวดจ่ายค่าบัตร')]);
  const summary = s.lastReply().messages[0].contents.body.contents[1].text;
  assert.match(summary, /ชำระค่าบัตร\/หนี้ 3,?295\.00 บาท/);
  assert.match(summary, /จาก KBank → TTB Cash/);
  assert.doesNotMatch(summary, /หมวด/);
  const stored = JSON.parse(s.rows('ApiDrafts')[0].draft_json);
  assert.equal(stored.transaction_type, 'CREDIT_PAYMENT'); assert.equal(stored.category_id, '');
  s.send([s.postback(s.buttonsOf(s.lastReply().messages[0])[1].data)]);
  const tx = s.rows('Transactions')[0];
  assert.equal(tx.transaction_type, 'CREDIT_PAYMENT'); assert.equal(tx.from_account_id, s.kbank.account_id); assert.equal(tx.to_account_id, cashCard.account_id);
  assert.equal(tx.category_id, ''); assert.equal(tx.amount, 3295);
  // AI ส่ง CREDIT_PAYMENT ตรง ๆ ก็ได้ร่างเดียวกัน
  s.ai.reply = { ...base, transaction_type: 'CREDIT_PAYMENT', category: null, amount: 100 };
  s.send([s.textEvent('ชำระบัตร TTB Cash 100')]);
  assert.match(s.lastReply().messages[0].contents.body.contents[1].text, /ชำระค่าบัตร\/หนี้ 100\.00 บาท/);
  // รายจ่ายที่ปลายทางเป็นบัญชีสินทรัพย์ยังถูกปฏิเสธเหมือนเดิม
  const cash = mk({ account_name: 'เงินสด2', account_type: 'CASH' });
  s.ai.reply = { ...base, transaction_type: 'EXPENSE', to_account: cash.account_id, category: s.food.category_id };
  s.send([s.textEvent('ข้าว 50')]);
  assert.match(s.lastReply().messages[0].text, /ไม่ใช้ to_account_id/);
  // schema ของ AI มี CREDIT_PAYMENT และ prompt อธิบาย
  assert.ok(s.ctx.AiParser.outputSchema().properties.transaction_type.enum.includes('CREDIT_PAYMENT'));
});

test('เบิกเงินสดจากบัตร/ดอกเบี้ย/ค่าธรรมเนียมผ่านแชต; เบิกเงินสดไม่เป็นรายรับ/สุทธิ และยอดบัตรไม่อยู่ใน "ใช้ได้"', () => {
  const s = setup();
  const req = () => ({ actor: { actorId: 'owner@example.com' }, idempotencyKey: key() });
  const card = plain(s.ctx.MasterData.create('account', { account_name: 'TTB Cash', account_type: 'CASH_CARD' }, req()));
  const interestCat = plain(s.ctx.MasterData.create('category', { category_name: 'ดอกเบี้ย', category_type: 'EXPENSE' }, req()));
  const base = { intent: 'TRANSACTION', transaction_date: null, owner: null, description: null, note: null, message: null, budget: null };
  const confirmLast = () => s.send([s.postback(s.buttonsOf(s.lastReply().messages[0])[1].data)]);
  const summaryText = () => s.lastReply().messages[0].contents.body.contents[1].text;
  const before = plain(s.ctx.Transactions.list({}).summary);
  const availableBefore = plain(s.ctx.FinanceReports.dashboard({})).accountTotals.available;

  // AI จัดเป็นรายรับ (กดเงินจากบัตรเข้า KBank) → แปลงเป็นเบิกเงินสด ไม่มีหมวด
  s.ai.reply = { ...base, transaction_type: 'INCOME', amount: 5000, from_account: card.account_id, to_account: s.kbank.account_id, category: null, item_name: 'กดเงิน TTB Cash' };
  s.send([s.textEvent('กดเงินจากบัตร TTB Cash 5000 เข้า KBank')]);
  assert.match(summaryText(), /เบิกเงินสดจากบัตร\/รับเงินกู้ 5,?000\.00 บาท/);
  assert.match(summaryText(), /จาก TTB Cash → KBank/);
  confirmLast();
  let tx = s.rows('Transactions').at(-1);
  assert.equal(tx.transaction_type, 'CASH_ADVANCE'); assert.equal(tx.category_id, '');

  // ดอกเบี้ยบนบัตร: เป็นรายจ่าย ต้องมีหมวด และไม่ใช้บัญชีเริ่มต้น
  s.ai.reply = { ...base, transaction_type: 'INTEREST', amount: 120, from_account: null, to_account: null, category: interestCat.category_id, item_name: 'ดอกเบี้ยบัตร' };
  s.send([s.textEvent('ดอกเบี้ยบัตร 120')]);
  assert.match(s.lastReply().messages[0].text, /from_account \(บัญชีหรือบัตรที่ถูกคิดดอกเบี้ย\)/);
  s.ai.reply = { ...s.ai.reply, from_account: card.account_id };
  s.send([s.textEvent('ดอกเบี้ยบัตร TTB Cash 120')]);
  assert.match(summaryText(), /ดอกเบี้ย 120\.00 บาท/); assert.match(summaryText(), /หมวด ดอกเบี้ย/);
  confirmLast();
  s.ai.reply = { ...base, transaction_type: 'FEE', amount: 30, from_account: card.account_id, to_account: null, category: interestCat.category_id, item_name: 'ค่าธรรมเนียม' };
  s.send([s.textEvent('ค่าธรรมเนียมบัตร TTB Cash 30')]);
  assert.match(summaryText(), /ค่าธรรมเนียม 30\.00 บาท/);
  confirmLast();
  assert.deepEqual(s.rows('Transactions').slice(-2).map(t => t.transaction_type), ['INTEREST', 'FEE']);

  // ผลรวม: เบิกเงินสดไม่เพิ่มรายรับ; ดอกเบี้ย+ค่าธรรมเนียมเป็นรายจ่าย 150
  const after = plain(s.ctx.Transactions.list({}).summary);
  assert.equal(after.income, before.income);
  assert.equal(Math.round((after.expense - before.expense) * 100), 15000);
  assert.equal(Math.round((after.net - before.net) * 100), -15000);
  // ใช้ได้เพิ่มเฉพาะเงินสดจริงที่เข้า KBank (5000) ยอดหนี้บัตรไม่ถูกนับ; หนี้บัตร = 5000 + 120 + 30
  const dash = plain(s.ctx.FinanceReports.dashboard({}));
  assert.equal(Math.round((dash.accountTotals.available - availableBefore) * 100), 500000);
  const cardRow = plain(s.ctx.Transactions.accountSummary()).find(a => a.account_id === card.account_id);
  assert.equal(cardRow.balance, 5150); assert.equal(cardRow.available, null);
  assert.ok(s.ctx.AiParser.outputSchema().properties.transaction_type.enum.includes('CASH_ADVANCE'));
});
