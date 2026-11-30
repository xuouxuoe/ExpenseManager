'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { createDbContext } = require('./gas-shim');
const plain = x => JSON.parse(JSON.stringify(x));
const OWNER = { actorId: 'owner@example.com' };
let seq = 0;
const key = () => 'profiles-test-' + ++seq;
const secret = 'sk-test-private-profile-0123456789';
const entry = (id, extra = {}) => ({ id, name: 'AI ' + id, provider: 'OPENAI', model: 'test-model', base_url: '', monthly_limit: 200, enabled: true, api_key: secret, ...extra });
function setup() {
  const ctx = createDbContext({ properties: { ALLOWED_EMAILS: 'owner@example.com,family@example.com' } });
  ctx.__state.fetch = () => ({ code: 200, body: { choices: [{ message: { content: JSON.stringify({ intent: 'OTHER', message: 'ตัวอย่าง' }) } }] } });
  return ctx;
}
function save(ctx, profiles, k = key()) {
  const res = plain(ctx.api_saveAiSettings({ profiles }, k));
  assert.equal(res.ok, true, JSON.stringify(res));
  return res.data;
}
function read(ctx) { return plain(ctx.api_getAiSettings()).data; }
function parse(ctx) { return ctx.AiParser.parse('กาแฟ 65', {}); }

test('ครบ 200 ครั้งแล้วข้ามไป provider ถัดไป; เต็มทุกตัวไม่ส่ง HTTP; view ไม่เพิ่มตัวนับ', () => {
  const c = setup();
  save(c, [entry('a'), entry('b', { provider: 'OPENAI_COMPATIBLE', base_url: 'https://example.com/v1', monthly_limit: 1 })]);
  for (let i = 0; i < 200; i++) assert.equal(parse(c).profile_id, 'a');
  assert.equal(read(c).profiles[0].used, 200);
  assert.equal(parse(c).profile_id, 'b');
  assert.throws(() => parse(c), e => e.code === 'AI_QUOTA_EXHAUSTED');
  assert.equal(c.__state.fetches, 201);
  assert.deepEqual(read(c).profiles.map(r => r.used), [200, 1]);
});

test('เปลี่ยนเดือนที่เที่ยงคืนไทยแล้วกลับรายการแรก โดยไม่ต้องตั้ง trigger และไม่แก้ค่า limit', () => {
  const c = setup();
  // 16:59 UTC = 23:59 Bangkok; 17:00 UTC = midnight of December.
  vm.runInContext("var NativeDate = Date; var instant = '2026-11-30T16:59:59Z'; Date = class extends NativeDate { constructor(...a) { super(...(a.length ? a : [instant])); } static now() { return NativeDate.parse(instant); } };", c);
  save(c, [entry('a', { monthly_limit: 1 }), entry('b', { monthly_limit: 1 })]);
  assert.equal(parse(c).profile_id, 'a');
  assert.equal(parse(c).profile_id, 'b');
  assert.equal(read(c).quota_month, '2026-11');
  c.instant = '2026-11-30T17:00:00Z';
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 0]);
  assert.equal(parse(c).profile_id, 'a');
  assert.equal(read(c).quota_month, '2026-12');
  assert.equal(read(c).profiles[0].monthly_limit, 1);
  c.instant = '2026-12-31T17:00:00Z';
  assert.equal(read(c).quota_month, '2027-01');
  assert.equal(parse(c).profile_id, 'a');
});

test('นับทั้งข้อความ รูป ปุ่มทดสอบ และ failed attempts; validation ก่อนเรียกไม่ใช้โควตา', () => {
  const c = setup();
  save(c, [entry('a')]);
  parse(c);
  c.AiParser.parseImage({ mime: 'image/png', data: 'AAAA' }, {});
  assert.equal(c.api_testAiSettings().ok, true);
  assert.throws(() => c.AiParser.parseImage({ mime: 'text/plain', data: 'AAAA' }, {}));
  assert.throws(() => c.AiParser.parse('', {}));
  assert.equal(read(c).profiles[0].used, 3);
  c.__state.fetch = () => ({ code: 500, body: {} });
  assert.throws(() => parse(c), e => e.code === 'AI_ERROR');
  assert.equal(read(c).profiles[0].used, 4);
});

test('จองโควตาก่อน HTTP และปล่อย lock ก่อนเรียก; คำขอถัดไปข้ามตัวที่จองเต็มแล้ว', () => {
  const c = setup();
  save(c, [entry('a', { monthly_limit: 1 }), entry('b', { monthly_limit: 1 })]);
  const original = c.__state.fetch;
  let nested = false;
  c.__state.fetch = () => {
    if (!nested) {
      nested = true;
      assert.equal(read(c).profiles[0].used, 1);
      assert.equal(parse(c).profile_id, 'b');
    }
    return original();
  };
  assert.equal(parse(c).profile_id, 'a');
  assert.deepEqual(read(c).profiles.map(r => r.used), [1, 1]);
});

test('แก้ limit ชื่อ โมเดล และลำดับไม่ล้างยอด; ใช้ key เดิมได้; retry บันทึกไม่สร้างรายการเพิ่ม', () => {
  const c = setup();
  const firstKey = key();
  const initial = [entry('', { name: 'ใหม่' }), entry('b')];
  const first = save(c, initial, firstKey);
  const again = save(c, initial, firstKey);
  assert.deepEqual(first.profiles.map(r => r.id), again.profiles.map(r => r.id));
  parse(c);
  const list = read(c).profiles.reverse().map(r => ({ ...r, api_key: '' }));
  list[1].monthly_limit = 1;
  list[1].name = 'เปลี่ยนชื่อ';
  list[1].model = 'test-model-new';
  save(c, list);
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 1]);
  assert.equal(parse(c).profile_id, 'b');
});

test('ปิดรายการ ข้ามรายการตั้งค่าไม่ครบ และไม่มีรายการพร้อมใช้', () => {
  const c = setup();
  save(c, [entry('a', { enabled: false }), entry('oauth', { provider: 'CHATGPT_OAUTH', api_key: '' }), entry('b')]);
  assert.equal(parse(c).profile_id, 'b');
  save(c, [entry('a', { enabled: false })]);
  assert.throws(() => parse(c), e => e.code === 'AI_NOT_CONFIGURED');
  save(c, []);
  assert.throws(() => parse(c), e => e.code === 'AI_NOT_CONFIGURED');
});

test('key ไม่อยู่ในผลตอบกลับ ชีต Journal หรือ log; ผู้ใช้อื่นดูได้แต่แก้หรือทดสอบไม่ได้', () => {
  const c = setup();
  const out = save(c, [entry('a')]);
  const all = JSON.stringify(out) + JSON.stringify(c.__ss.sheets.map(s => s.data)) + c.__state.logs.join('');
  assert.equal(all.includes(secret), false);
  assert.equal(out.profiles[0].key_hint, secret.slice(-4));
  assert.equal('key_ref' in out.profiles[0], false);
  assert.throws(() => c.AiProfiles.save({ profiles: [] }, { actor: { actorId: 'family@example.com' }, idempotencyKey: key() }), e => e.code === 'FORBIDDEN');
  assert.throws(() => c.AiSettings.test({ actorId: 'family@example.com' }), e => e.code === 'FORBIDDEN');
});

test('legacy นับก่อนย้าย; บันทึกเป็นรายการแล้วบังคับโควตา 200 โดยรักษา key/ยอด และปฏิเสธการแก้ผ่าน API เดิม', () => {
  const c = setup();
  c.__props.AI_PROVIDER = 'OPENAI'; c.__props.AI_MODEL = 'test'; c.__props.AI_API_KEY = secret;
  parse(c);
  assert.equal(read(c).profiles_enabled, false);
  save(c, read(c).profiles);
  assert.equal(read(c).profiles_enabled, true);
  assert.equal(parse(c).profile_id, 'legacy');
  assert.equal(read(c).profiles[0].used, 2);
  assert.equal(c.api_saveAiSettings({ provider: 'OPENAI', model: 'test', api_key: secret }, key()).code, 'VALIDATION_AI_SETTINGS');
});

test('ปฏิเสธข้อมูลผิดก่อนเขียน และไม่ย้าย key ของคนละ provider เมื่อเว้นว่าง', () => {
  const c = setup();
  save(c, [entry('a')]);
  const before = JSON.stringify(c.__props);
  for (const value of [0, -1, 1.5, '200', 1000001]) {
    assert.equal(c.api_saveAiSettings({ profiles: [entry('a', { monthly_limit: value })] }, key()).code, 'VALIDATION_AI_SETTINGS');
  }
  assert.equal(c.api_saveAiSettings({ profiles: [entry('a'), entry('a')] }, key()).code, 'VALIDATION_AI_SETTINGS');
  assert.equal(c.api_saveAiSettings({ profiles: [entry('a', { provider: 'GEMINI', api_key: '' })] }, key()).code, 'VALIDATION_AI_SETTINGS');
  assert.equal(read(c).profiles[0].provider, 'OPENAI');
  // Journal may record the rejected operation, but the credential/config properties stay intact.
  assert.equal(c.__props.AI_PROFILES_V1, JSON.parse(before).AI_PROFILES_V1);
});

test('บันทึกขัดข้องก่อน publish index ไม่เปลี่ยน key ที่รายการเดิมใช้อยู่ และ retry ได้', () => {
  const c = setup(); save(c, [entry('a')]);
  const original = c.PropertiesService.getScriptProperties;
  let fail = true;
  c.PropertiesService.getScriptProperties = () => {
    const p = original(); const write = p.setProperty;
    p.setProperty = (k, v) => {
      if (fail && k === 'AI_PROFILES_V1') { fail = false; throw new Error('outage'); }
      write(k, v);
    };
    return p;
  };
  const k = key();
  const input = [entry('a', { provider: 'GEMINI', api_key: 'new-private-gemini-key' })];
  assert.equal(c.api_saveAiSettings({ profiles: input }, k).ok, false);
  assert.equal(c.AiProfiles.peek().key, secret);
  save(c, input, k);
  assert.equal(c.AiProfiles.peek().key, 'new-private-gemini-key');
});

test('ปุ่มทดสอบรายตัวเรียกรายการที่เลือกจริง แม้เป็นตัวสำรอง และนับโควตาเฉพาะตัวนั้น', () => {
  const c = setup();
  save(c, [entry('a'), entry('b', { model: 'backup-model', api_key: 'backup-private-test-key' })]);
  const respond = c.__state.fetch;
  c.__state.fetch = (url, options) => {
    assert.equal(JSON.parse(options.payload).model, 'backup-model');
    assert.equal(options.headers.Authorization, 'Bearer backup-private-test-key');
    return respond();
  };
  const out = plain(c.api_testAiSettings('b'));
  assert.equal(out.ok, true, JSON.stringify(out));
  assert.equal(out.data.result.profile_id, 'b');
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 1]);
  assert.equal(c.Database.readAll('Transactions').rows.length, 0);
});

test('ทดสอบตัวที่ปิดใช้ได้ แต่ไม่เปลี่ยน routing ปกติ; เต็มแล้วไม่ส่งต่อไปตัวอื่น', () => {
  const c = setup();
  save(c, [entry('a'), entry('b', { enabled: false, monthly_limit: 1 })]);
  assert.equal(c.api_testAiSettings('b').ok, true);
  const calls = c.__state.fetches;
  assert.equal(c.api_testAiSettings('b').code, 'AI_QUOTA_EXHAUSTED');
  assert.equal(c.__state.fetches, calls);
  assert.equal(parse(c).profile_id, 'a');
});

test('ทดสอบตัวที่ไม่มี/ข้อมูลไม่ครบ/ID ผิด ไม่เรียก AI; เฉพาะเจ้าของเลือกตัวทดสอบได้', () => {
  const c = setup();
  save(c, [entry('a'), entry('b', { provider: 'CHATGPT_OAUTH', api_key: '' })]);
  assert.equal(c.api_testAiSettings('missing').code, 'NOT_FOUND');
  assert.equal(c.api_testAiSettings('b').code, 'AI_NOT_CONFIGURED');
  for (const id of ['', null, {}, '../../a']) assert.equal(c.api_testAiSettings(id).code, 'VALIDATION_AI_SETTINGS');
  assert.throws(() => c.AiSettings.test({ actorId: 'family@example.com' }, 'a'), e => e.code === 'FORBIDDEN');
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 0]);
  assert.equal(c.__state.fetches || 0, 0);
});

test('การทดสอบ legacy และปุ่มรวมเดิมยังทำงาน; error รายตัวนับโควตาโดยไม่ fallback', () => {
  const c = setup();
  c.__props.AI_PROVIDER = 'OPENAI'; c.__props.AI_MODEL = 'test'; c.__props.AI_API_KEY = secret;
  assert.equal(c.api_testAiSettings('legacy').ok, true);
  assert.equal(c.api_testAiSettings().ok, true);
  save(c, [entry('a'), entry('b')]);
  const before = c.__state.fetches;
  c.__state.fetch = () => ({ code: 401, body: {} });
  assert.equal(c.api_testAiSettings('b').code, 'AI_ERROR');
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 1]);
  assert.equal(c.__state.fetches, before + 1);
});

test('แก้บั๊ก legacy: ส่ง HTTP แล้วจำนวนใช้ต้องเพิ่ม ทั้งข้อความ รูป ทดสอบรวม/รายตัว และ provider error', () => {
  const c = setup();
  c.__props.AI_PROVIDER = 'OPENAI'; c.__props.AI_MODEL = 'test'; c.__props.AI_API_KEY = secret;
  parse(c);
  c.AiParser.parseImage({ mime: 'image/png', data: 'AAAA' }, {});
  assert.equal(c.api_testAiSettings().data.settings.profiles[0].used, 3);
  const result = plain(c.api_testAiSettings('legacy'));
  assert.equal(result.data.settings.profiles[0].used, 4);
  assert.equal(JSON.stringify(result).includes(secret), false);
  c.__state.fetch = () => ({ code: 500, body: {} });
  assert.equal(c.api_testAiSettings('legacy').code, 'AI_ERROR');
  assert.equal(read(c).profiles[0].used, 5);
  assert.equal(c.__state.fetches, 5);
  assert.equal(read(c).profiles_enabled, false);
  assert.throws(() => c.AiParser.parse('', {}));
  assert.equal(read(c).profiles[0].used, 5);
});

test('ยอดหลังทดสอบรายตัวส่งกลับในคำตอบเดียวกับผลทดสอบ ไม่ต้องอ่านยอดอีกรอบ', () => {
  const c = setup();
  save(c, [entry('a'), entry('b')]);
  const out = plain(c.api_testAiSettings('b'));
  assert.deepEqual(out.data.settings.profiles.map(r => r.used), [0, 1]);
  assert.equal(out.data.result.profile_id, 'b');
});

test('legacy แสดงและบังคับเพดาน 200 ตรงกัน แล้วเปลี่ยนเดือนรีเซ็ตยอด', () => {
  const c = setup();
  c.__props.AI_PROVIDER = 'OPENAI'; c.__props.AI_MODEL = 'test'; c.__props.AI_API_KEY = secret;
  c.Util.todayIso = () => '2026-11-30';
  c.__props.AI_PROFILE_USAGE_legacy = JSON.stringify({ month: '2026-11', used: 200 });
  assert.throws(() => parse(c), e => e.code === 'AI_QUOTA_EXHAUSTED');
  assert.equal(read(c).profiles[0].used, 200);
  assert.equal(read(c).profiles[0].monthly_limit, 200);
  c.Util.todayIso = () => '2026-12-01';
  assert.equal(read(c).profiles[0].used, 0);
  parse(c);
  assert.equal(read(c).profiles[0].used, 1);
  save(c, read(c).profiles);
  assert.equal(read(c).profiles[0].used, 1);
});

test('ไม่จำกัดใช้ต่อได้เกิน 200 แต่ยังนับและแสดงตัวถัดไปถูกต้อง', () => {
  const c = setup();
  save(c, [entry('a', { monthly_limit: null }), entry('b')]);
  c.__props.AI_PROFILE_USAGE_a = JSON.stringify({ month: read(c).quota_month, used: 250 });
  assert.equal(parse(c).profile_id, 'a');
  const state = read(c);
  assert.equal(state.profiles[0].monthly_limit, null);
  assert.equal(state.profiles[0].used, 251);
  assert.equal(state.profiles[1].used, 0);
  assert.equal(state.next_profile_id, 'a');
  assert.equal(c.api_testAiSettings('a').ok, true);
});

test('ตัวแรกเต็มแล้วใช้ตัวไม่จำกัดต่อ ไม่ข้ามไปตัวที่สามและยัง reset เดือน', () => {
  const c = setup();
  c.Util.todayIso = () => '2026-11-30';
  save(c, [entry('a', { monthly_limit: 1 }), entry('b', { monthly_limit: null }), entry('c')]);
  assert.equal(parse(c).profile_id, 'a');
  c.__props.AI_PROFILE_USAGE_b = JSON.stringify({ month: '2026-11', used: 10000 });
  assert.equal(parse(c).profile_id, 'b');
  assert.deepEqual(read(c).profiles.map(r => r.used), [1, 10001, 0]);
  c.Util.todayIso = () => '2026-12-01';
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 0, 0]);
  assert.equal(parse(c).profile_id, 'a');
});

test('สลับจำกัด/ไม่จำกัดและย้าย legacy ที่เต็มแล้ว ไม่ล้างยอดเดิม', () => {
  const c = setup();
  c.__props.AI_PROVIDER = 'OPENAI'; c.__props.AI_MODEL = 'test'; c.__props.AI_API_KEY = secret;
  c.__props.AI_PROFILE_USAGE_legacy = JSON.stringify({ month: read(c).quota_month, used: 200 });
  assert.equal(c.api_testAiSettings('legacy').code, 'AI_QUOTA_EXHAUSTED');
  save(c, read(c).profiles.map(r => ({ ...r, monthly_limit: null })));
  assert.equal(c.api_testAiSettings('legacy').ok, true);
  assert.equal(read(c).profiles[0].used, 201);
  save(c, read(c).profiles.map(r => ({ ...r, monthly_limit: 200 })));
  assert.equal(c.api_testAiSettings('legacy').code, 'AI_QUOTA_EXHAUSTED');
  assert.equal(read(c).profiles[0].used, 201);
});

test('null คือไม่จำกัดอย่างชัดเจน ค่า 0 ข้อความค่าว่าง/undefined/Infinity ไม่กลายเป็นไม่จำกัด', () => {
  const c = setup();
  for (const value of [0, '', undefined, Infinity]) {
    assert.equal(c.api_saveAiSettings({ profiles: [entry('a', { monthly_limit: value })] }, key()).code, 'VALIDATION_AI_SETTINGS');
  }
  assert.equal(save(c, [entry('a', { monthly_limit: null })]).profiles[0].monthly_limit, null);
});

test('แต่ละรายการ reset คนละวัน เลือก provider ตามโควตาของรอบตัวเอง', () => {
  const c = setup(); c.Util.todayIso = () => '2026-11-30';
  save(c, [entry('a', { reset_day: 15, monthly_limit: 1 }), entry('b', { reset_day: 1, monthly_limit: 1 })]);
  assert.equal(parse(c).profile_id, 'a'); assert.equal(parse(c).profile_id, 'b');
  c.Util.todayIso = () => '2026-12-01';
  assert.deepEqual(read(c).profiles.map(r => r.used), [1, 0]);
  assert.equal(parse(c).profile_id, 'b');
  c.Util.todayIso = () => '2026-12-15';
  assert.deepEqual(read(c).profiles.map(r => r.used), [0, 1]);
  assert.equal(parse(c).profile_id, 'a');
});

test('วันที่ 31 clamp ตามสิ้นเดือนจริง รวมกุมภาพันธ์ leap year และข้ามปี', () => {
  const c = setup(); let today = '2026-12-31'; c.Util.todayIso = () => today;
  save(c, [entry('a', { reset_day: 31 })]);
  for (const [date, start, next] of [
    ['2026-12-31','2026-12-31','2027-01-31'],
    ['2027-01-30','2026-12-31','2027-01-31'],
    ['2027-01-31','2027-01-31','2027-02-28'],
    ['2027-02-27','2027-01-31','2027-02-28'],
    ['2027-02-28','2027-02-28','2027-03-31'],
    ['2027-03-30','2027-02-28','2027-03-31'],
    ['2027-03-31','2027-03-31','2027-04-30'],
    ['2028-02-29','2028-02-29','2028-03-31']
  ]) { today = date; const row = read(c).profiles[0]; assert.equal(row.cycle_start, start); assert.equal(row.next_reset_date, next); }
});

test('reset วันที่กำหนดที่ 00:00 ไทย ไม่ใช่เที่ยงคืน UTC', () => {
  const c = setup();
  vm.runInContext("var NativeDate = Date; var instant = '2026-11-14T16:59:59Z'; Date = class extends NativeDate { constructor(...a) { super(...(a.length ? a : [instant])); } static now() { return NativeDate.parse(instant); } };", c);
  save(c, [entry('a', { reset_day: 15, monthly_limit: 1 })]);
  parse(c); assert.equal(read(c).profiles[0].used, 1);
  assert.equal(read(c).profiles[0].cycle_start, '2026-10-15');
  c.instant = '2026-11-14T17:00:00Z';
  assert.equal(read(c).profiles[0].used, 0);
  assert.equal(read(c).profiles[0].cycle_start, '2026-11-15');
  assert.equal(parse(c).profile_id, 'a');
});

test('เปลี่ยนวันไม่ล้างยอดทันที และ reset ครั้งถัดไปตามวันใหม่', () => {
  const c = setup(); c.Util.todayIso = () => '2026-11-20';
  save(c, [entry('a', { monthly_limit: 1 })]); parse(c);
  save(c, read(c).profiles.map(r => ({ ...r, reset_day: 15 })));
  assert.equal(read(c).profiles[0].used, 1);
  assert.throws(() => parse(c), e => e.code === 'AI_QUOTA_EXHAUSTED');
  c.Util.todayIso = () => '2026-12-01'; assert.equal(read(c).profiles[0].used, 1);
  c.Util.todayIso = () => '2026-12-15'; assert.equal(read(c).profiles[0].used, 0);
});

test('ข้อมูลรุ่นเก่าไม่มี reset_day ยังอ่านยอด YYYY-MM เดิม ไม่ reset เมื่อแก้ข้อมูลอื่น', () => {
  const c = setup(); c.Util.todayIso = () => '2026-11-20';
  save(c, [entry('a')]); parse(c);
  const stored = JSON.parse(c.__props.AI_PROFILES_V1); delete stored[0].reset_day;
  c.__props.AI_PROFILES_V1 = JSON.stringify(stored);
  assert.equal(read(c).profiles[0].reset_day, 1);
  assert.equal(read(c).profiles[0].used, 1);
  save(c, read(c).profiles.map(r => ({ ...r, name: 'ชื่อใหม่' })));
  assert.equal(read(c).profiles[0].used, 1);
});

test('ตรวจวัน reset เป็นจำนวนเต็ม 1–31 เท่านั้น; ไม่ระบุใช้วันที่ 1', () => {
  const c = setup();
  for (const day of [0,32,1.5,'15',null]) assert.equal(c.api_saveAiSettings({profiles:[entry('a',{reset_day:day})]},key()).code,'VALIDATION_AI_SETTINGS');
  assert.equal(save(c,[entry('a')]).profiles[0].reset_day,1);
});

test('save วันใหม่ล้มก่อน/หลัง publish แล้ว retry ไม่ล้างยอดหรือทิ้งรอบเก่าให้นับเป็นศูนย์', () => {
  for (const after of [false,true]) {
    const c = setup(); c.Util.todayIso = () => '2026-11-20';
    save(c,[entry('a')]);parse(c);
    const original=c.PropertiesService.getScriptProperties;let fail=true;
    c.PropertiesService.getScriptProperties=()=>{
      const p=original(),write=p.setProperty;
      p.setProperty=(k,v)=>{if(fail&&k==='AI_PROFILES_V1'){fail=false;if(after)write(k,v);throw new Error('outage');}write(k,v)};return p;
    };
    const requestKey=key(), input=read(c).profiles.map(r=>({...r,reset_day:15}));
    assert.equal(c.api_saveAiSettings({profiles:input},requestKey).ok,false);
    assert.equal(read(c).profiles[0].used,1);
    parse(c); // An intervening call in whichever cycle remains published.
    save(c,input,requestKey);
    assert.equal(read(c).profiles[0].used,2);
    assert.equal(read(c).profiles[0].reset_day,15);
  }
});

test('ไม่จำกัดยัง reset ยอดตามวันของตัวเอง', () => {
  const c=setup();c.Util.todayIso=()=> '2026-11-14';
  save(c,[entry('a',{monthly_limit:null,reset_day:15})]);parse(c);
  assert.equal(read(c).profiles[0].used,1);
  c.Util.todayIso=()=> '2026-11-15';
  assert.equal(read(c).profiles[0].used,0);parse(c);
  assert.equal(read(c).profiles[0].used,1);
});
