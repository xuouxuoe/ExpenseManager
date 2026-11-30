/** Deterministic LINE menus. No UrlFetch or AI call in this module. */
var LineAccess = (function () {
  function fail(message) { throw Util.AppError('VALIDATION_LINE', message); }
  function scope(call) {
    var client = ApiClients.list().filter(function (c) { return c.client_id === String(call.client.client_id); })[0];
    if (!client || !client.is_active || client.actor_id !== call.actor.actorId || client.scopes.indexOf('WRITE') < 0 ||
      client.allowed_channel_user_ids.indexOf(call.channelUserId) < 0) fail('ไม่มีสิทธิ์ใช้เมนูของการเชื่อมต่อนี้');
    var allowed = String(PropertiesService.getScriptProperties().getProperty(Config.PROPERTY_KEYS.ALLOWED_EMAILS) || '').toLowerCase().split(',').map(function (s) { return s.trim(); });
    if (allowed.indexOf(String(client.actor_id).toLowerCase()) < 0) fail('ผู้ดูแลการเชื่อมต่อไม่มีสิทธิ์แล้ว');
    var owner = Database.readAll('Owners').rows.filter(function (o) { return o.owner_id === client.default_owner_id && o.is_active === true; })[0];
    if (!owner) fail('กรุณาตั้งเจ้าของเริ่มต้นที่เปิดใช้งานในหน้าเชื่อมต่อภายนอก');
    return { client: client, owner: owner };
  }
  function account(id, s) {
    var row = Database.readAll('Accounts').rows.filter(function (a) { return a.account_id === String(id) && a.is_active === true; })[0];
    if (!row || (row.owner_id && row.owner_id !== s.owner.owner_id)) fail('บัญชีไม่เปิดใช้งานหรือเป็นของเจ้าของอื่น');
    return row;
  }
  var LABELS = { account_name: 'บัญชี', category_name: 'หมวดหมู่' };
  /** เทียบชื่อแบบเดียวกับ MasterData: ตัดช่องว่างหัวท้าย ช่องว่างซ้อนเหลือหนึ่ง ไม่สนตัวพิมพ์ */
  function norm(v) { return String(v === undefined || v === null ? '' : v).trim().replace(/\s+/g, ' ').toLowerCase(); }
  /** ชื่อที่ผู้ใช้เห็นในหน้าเว็บ: บัญชีใช้ชื่อแสดง (Settings) ถ้ามี */
  function label(row, sheet, nameField, names) {
    return sheet === 'Accounts' ? ((names || MasterData.displayNames())[row.account_id] || row[nameField]) : row[nameField];
  }
  function resolve(value, sheet, idField, nameField, predicate) {
    var v = norm(value), what = LABELS[nameField] || nameField;
    if (!v) fail('กรุณากรอก ' + what);
    var rows = Database.readAll(sheet).rows.filter(function (r) { return r.is_active === true && (!predicate || predicate(r)); });
    var ids = rows.filter(function (r) { return String(r[idField]) === v; });
    var names = sheet === 'Accounts' ? MasterData.displayNames() : null;
    // ชื่อจริงหรือชื่อแสดงของบัญชีก็ได้ (หน้าเว็บแสดงชื่อแสดง)
    var found = ids.length ? ids : rows.filter(function (r) { return norm(r[nameField]) === v || norm(label(r, sheet, nameField, names)) === v; });
    if (found.length === 1) return found[0];
    // ชื่อแสดงไม่บังคับไม่ซ้ำ: ชื่อที่ซ้ำกันให้แสดงรหัสต่อท้ายเพื่อให้ผู้ใช้เลือกด้วยรหัสได้
    var count = {};
    rows.forEach(function (r) { var n = norm(label(r, sheet, nameField, names)); count[n] = (count[n] || 0) + 1; });
    var options = rows.map(function (r) {
      var n = label(r, sheet, nameField, names);
      return n && count[norm(n)] > 1 ? n + ' (รหัส ' + r[idField] + ')' : n;
    }).filter(function (n) { return n; }).slice(0, 15);
    fail((found.length ? 'ชื่อ' + what + 'ซ้ำ: "' : 'ไม่พบ' + what + ' "') + String(value).trim().slice(0, 60) + '"' +
      (options.length ? '\nเลือกจาก: ' + options.join(', ') : '') + '\nหรือใช้รหัสจากหน้าเว็บ');
  }
  /** บัญชีจากชื่อ/ชื่อแสดง/รหัส เฉพาะบัญชีที่เจ้าของเริ่มต้นใช้ได้ (ของตัวเองหรือ shared) — ชื่อซ้ำกับบัญชีของเจ้าของอื่นไม่ถือว่าซ้ำ */
  function ownAccount(value, s) {
    var row = resolve(value, 'Accounts', 'account_id', 'account_name', function (a) { return !a.owner_id || a.owner_id === s.owner.owner_id; });
    return account(row.account_id, s);
  }
  function budget(id, s) {
    var b = Database.readAll('Budgets').rows.filter(function (r) { return r.budget_id === String(id) && r.is_active === true && r.owner_id === s.owner.owner_id; })[0];
    if (!b) fail('งบถูกปิด ไม่พบ หรือเป็นของเจ้าของอื่น');
    return b;
  }
  return { scope: scope, account: account, ownAccount: ownAccount, resolve: resolve, budget: budget, fail: fail, label: label };
})();

var AMOUNT_PLACEHOLDER = '[ยอดเงิน]';
/** ฟอร์มรายการรอชำระครั้งเดียว (แผน ONE_TIME) — ระบบอ่านเองไม่ใช้ AI */
var ONE_TIME_FORM_HEAD = 'เพิ่มรายการรอชำระ';
function oneTimeForm_(f) {
  var v = f || {};
  var line = function (label, value) { return '\n' + label + ':' + (value === undefined || value === '' ? '' : ' ' + value); };
  return ONE_TIME_FORM_HEAD + line('ชื่อรายการ', v.item_name) + line('ยอดเงิน', v.amount) + line('ครบกำหนด', v.due) +
    line('บัญชี', v.account) + line('หมวดหมู่', v.category) + line('หมายเหตุ', '');
}

var QuickTemplates = (function () {
  function key(call) { return 'line.quick.' + call.client.client_id + '.' + Util.sha256Hex(call.channelUserId).slice(0, 32); }
  function read(call) {
    var hit = Database.findRowsByValue('Settings', 'setting_key', key(call))[0];
    if (!hit) return { next_id: 1, items: [] };
    var state;
    try { state = JSON.parse(hit.row.setting_value); } catch (e) { state = null; }
    if (!state || typeof state !== 'object' || !Array.isArray(state.items) || !Number.isInteger(state.next_id) || state.next_id < 1) {
      // ไม่ล้างหรือเขียนทับค่าเดิมเอง เพื่อให้เจ้าของตรวจ/กู้ค่าใน Settings ได้
      throw Util.AppError('LINE_TEMPLATES_CORRUPT', 'ข้อมูลแม่แบบ LINE ใน Settings เสีย กรุณาให้ผู้ดูแลตรวจค่า setting_value ของแถว description = LINE quick templates');
    }
    return state;
  }
  /** หมวดของแม่แบบ: PLAN (แผนผ่อน) ใช้หมวดรายจ่าย */
  function categoryType(type) { return type === 'PLAN' || type === 'ONE_TIME' ? 'EXPENSE' : type; }
  function form(item, call) {
    var s = LineAccess.scope(call), a = LineAccess.account(item.account_id, s);
    var cat = LineAccess.resolve(item.category_id, 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === categoryType(item.transaction_type); });
    var out, accName = LineAccess.label(a, 'Accounts', 'account_name');
    // ชื่อแสดงซ้ำกับบัญชีอื่นของเจ้าของเดียวกัน: เติมรหัสแทน เพื่อให้ส่งฟอร์มได้ทันที
    try { if (LineAccess.ownAccount(accName, s).account_id !== a.account_id) accName = a.account_id; } catch (e) { accName = a.account_id; }
    if (item.transaction_type === 'PLAN') {
      // เติมฟอร์ม "เพิ่มรายการผ่อน" ที่ระบบอ่านเอง (ไม่เรียก AI); ช่องที่ว่างผู้ใช้กรอกก่อนส่ง
      out = 'เพิ่มรายการผ่อน\nชื่อรายการ: ' + item.item_name + '\nยอดรวมที่ต้องชำระ:' + (item.amount === '' ? '' : ' ' + item.amount) +
        '\nจำนวนงวด:' + (item.installment_count ? ' ' + item.installment_count : '') + '\nวันที่เริ่มชำระ:\nบัญชี: ' + accName +
        '\nหมวดหมู่: ' + cat.category_name + '\nหมายเหตุ:';
    } else if (item.transaction_type === 'ONE_TIME') {
      out = oneTimeForm_({ item_name: item.item_name, amount: item.amount, account: accName, category: cat.category_name });
    } else {
      out = (item.transaction_type === 'INCOME' ? 'รายรับ ' : '') + item.item_name + ' ' + (item.amount === '' ? AMOUNT_PLACEHOLDER : item.amount) +
        (item.transaction_type === 'INCOME' ? ' เข้าบัญชี ' : ' จ่ายด้วย ') + accName + ' หมวด' + cat.category_name;
    }
    if (out.length > 300) LineAccess.fail('ข้อความแม่แบบยาวเกิน 300 ตัวอักษร กรุณาย่อชื่อรายการ');
    return out;
  }
  function list(call, activeOnly) {
    LineAccess.scope(call);
    return read(call).items.filter(function (i) { return !activeOnly || i.is_active; }).sort(function (a, b) { return a.sort_order - b.sort_order || Number(a.template_id) - Number(b.template_id); });
  }
  function save(input, call, remove) {
    var s = LineAccess.scope(call);
    return Operation.run({ operationType: 'LINE_TEMPLATE_SAVE', actor: call.actor, idempotencyKey: call.requestId,
      payload: { client_id: call.client.client_id, channel: Util.sha256Hex(call.channelUserId), input: input, remove: !!remove } }, function (ctx) {
      s = LineAccess.scope(call);
      var state = read(call), id = String(input.template_id || ''), at = state.items.findIndex(function (i) { return i.template_id === id; });
      if (id && at < 0 && !ctx.recoveryData) LineAccess.fail('ไม่พบแม่แบบนี้');
      var next = ctx.recoveryData;
      if (!next) {
        if (remove) { if (at < 0) LineAccess.fail('ไม่พบแม่แบบ'); state.items.splice(at, 1); }
        else {
          var type = Validation.requireEnum(input.transaction_type, ['INCOME', 'EXPENSE', 'PLAN', 'ONE_TIME'], 'transaction_type');
          var a = LineAccess.account(input.account_id, s);
          if (type === 'INCOME' && !Ledger.isAsset(a.account_type)) LineAccess.fail('รายรับต้องเข้าบัญชีสินทรัพย์');
          if (a.account_type === 'LOAN') LineAccess.fail('แม่แบบนี้ไม่รองรับบัญชีสินเชื่อ');
          LineAccess.resolve(input.category_id, 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === categoryType(type); });
          var count = '';
          if (type === 'PLAN' && !Validation.isBlank(input.installment_count)) {
            count = Number(input.installment_count);
            if (!Number.isInteger(count) || count < 2 || count > 360) LineAccess.fail('จำนวนงวดผ่อนต้องเป็นจำนวนเต็ม 2–360 งวด หรือเว้นว่าง');
          }
          var item = { template_id: id || String(state.next_id++), item_name: Validation.requireText(input.item_name, 'item_name', { required: true, max: 80 }),
            transaction_type: type, account_id: a.account_id, category_id: String(input.category_id),
            amount: Validation.isBlank(input.amount) ? '' : Validation.fromSatang(Validation.toSatang(input.amount, 'amount')),
            sort_order: Number(input.sort_order || 0), is_active: input.is_active === undefined ? true : Validation.requireBoolean(input.is_active, 'is_active') };
          if (type === 'PLAN') item.installment_count = count;
          if (!Number.isSafeInteger(item.sort_order) || Math.abs(item.sort_order) > 999999) LineAccess.fail('ลำดับต้องเป็นจำนวนเต็มไม่เกิน 999999');
          form(item, call);
          if (at < 0) state.items.push(item); else state.items[at] = item;
        }
        if (state.items.length > 150 || JSON.stringify(state).length > 40000) LineAccess.fail('แม่แบบเกินขนาดที่รองรับ (สูงสุด 150 รายการ/40000 ตัวอักษร)');
        ctx.checkpoint(state); next = state;
      }
      var row = { setting_key: key(call), setting_value: JSON.stringify(next), description: 'LINE quick templates', updated_at: ctx.now };
      var hit = Database.findRowsByValue('Settings', 'setting_key', row.setting_key)[0];
      if (hit) Database.writeRowAt('Settings', hit.rowNumber, row); else Database.appendRows('Settings', [row]);
      return { saved: true };
    }).result;
  }
  return { list: list, save: save, form: form };
})();

var LineRichMenu = (function () {
  var SIZE = 6;
  var PLAN_FORM = 'เพิ่มรายการผ่อน\nชื่อรายการ:\nยอดรวมที่ต้องชำระ:\nจำนวนงวด:\nวันที่เริ่มชำระ:\nบัญชี:\nหมวดหมู่:\nหมายเหตุ:';
  function text(t) { return { type: 'text', text: String(t).slice(0, 4900) }; }
  function action(label, data, fill) {
    var a = { type: 'postback', label: String(label).slice(0, 40), data: 'rm=1&' + data };
    if (fill !== undefined) {
      if (fill.length > 300) LineAccess.fail('ข้อความแม่แบบยาวเกิน 300 ตัวอักษร');
      a.inputOption = 'openKeyboard'; a.fillInText = fill;
    }
    return { type: 'button', height: 'sm', action: a };
  }
  function flex(title, parts) { return { type: 'flex', altText: title.slice(0, 400), contents: { type: 'bubble', body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: [{ type: 'text', text: title, wrap: true, weight: 'bold' }].concat(parts) } } }; }
  function result(message, name) { return { result: name || 'rich-menu', messages: [message] }; }
  function page(raw) {
    var n = Number(raw || 0);
    if (!Number.isInteger(n) || n < 0 || n > 10000) LineAccess.fail('เลขหน้าไม่ถูกต้อง');
    return n;
  }
  function pages(parts, n, count, command) {
    if (n > 0) parts.push(action('ก่อนหน้า', 'a=' + command + '&p=' + (n - 1)));
    if ((n + 1) * SIZE < count) parts.push(action('ถัดไป', 'a=' + command + '&p=' + (n + 1)));
  }
  function templates(call, n) {
    var items = QuickTemplates.list(call, true), parts = [];
    items.slice(n * SIZE, (n + 1) * SIZE).forEach(function (i) {
      try { parts.push(action(({ PLAN: 'ผ่อน: ', ONE_TIME: 'รอชำระ: ' }[i.transaction_type] || '') + i.item_name, 'a=template&id=' + i.template_id, QuickTemplates.form(i, call))); }
      catch (e) { parts.push({ type: 'text', text: i.item_name + ': กรุณาแก้บัญชี/หมวด/แม่แบบในเว็บ', wrap: true, size: 'sm' }); }
    });
    if (!items.length) parts.push({ type: 'text', text: 'ยังไม่มีแม่แบบ เปิดหน้าเว็บ → แม่แบบ LINE เพื่อเพิ่มรายการของคุณ', wrap: true });
    pages(parts, n, items.length, 'templates');
    return result(flex('รายการที่ใช้ประจำ · หน้า ' + (n + 1), parts));
  }
  function budgetForm(type) { return 'สร้างงบ/ทริป\nประเภท: ' + type + '\nชื่อ:\nงบประมาณ:\nวันที่เริ่มต้น:\nวันที่สิ้นสุด:\n' + (type === 'งบประมาณ' ? 'หมวดหมู่:\n' : '') + 'หมายเหตุ:'; }
  function menu() { return result(flex('งบ/ทริป', [action('สร้างงบ/ทริปใหม่', 'a=create'), action('บันทึกใช้เงินจากงบ/ทริป', 'a=budgets')])); }
  function createMenu() { return result(flex('เลือกประเภท', [action('งบประมาณรายเดือน', 'a=budget-form', budgetForm('งบประมาณ')), action('ทริป / โครงการ', 'a=trip-form', budgetForm('ทริป'))])); }
  function activeBudgets(call) {
    var s = LineAccess.scope(call);
    // งบรายเดือนแสดงเฉพาะเดือนนี้: ฟอร์มเติมวันที่วันนี้ และงบรายเดือนรับเฉพาะวันที่ในเดือนของงบ
    // (งบเดือนอื่นยังบันทึกได้จากหน้าเว็บหรือพิมพ์ข้อความ; ทริปไม่จำกัดวันที่จึงแสดงทุกช่วงเหมือนเดิม)
    var monthly = Budgets.list(Number(Util.todayIso().slice(0, 7).replace('-', ''))).map(function (b) { return Object.assign({}, b, { budget_kind: 'MONTHLY', phase: b.phase || String(b.budget_month) }); });
    return monthly.concat(Budgets.listEvents()).filter(function (b) { return b.owner_id === s.owner.owner_id; });
  }
  function context(b, call) {
    var token = Utilities.getUuid().replace(/-/g, '');
    CacheService.getScriptCache().put('line-budget:' + token, JSON.stringify({ budget_id: b.budget_id, client_id: call.client.client_id, user: call.channelUserId, expires: Date.now() + 21600000 }), 21600);
    return token;
  }
  function getContext(token, call) {
    if (!/^[a-f0-9]{32}$/.test(String(token || ''))) LineAccess.fail('กรุณาเลือกงบจากเมนู งบ/ทริป ใหม่');
    var raw = CacheService.getScriptCache().get('line-budget:' + token), c = raw && JSON.parse(raw);
    if (!c || c.client_id !== call.client.client_id || c.user !== call.channelUserId || c.expires < Date.now()) LineAccess.fail('บริบทงบหมดอายุหรือไม่ใช่ของคุณ กรุณาเลือกงบใหม่');
    return c;
  }
  function spendForm(b, token) {
    return 'บันทึกใช้เงินจากงบ/ทริป\nชื่องบ/ทริป: ' + b.budget_name.slice(0, 65) + '\nบริบทงบ: ' + token + '\nวันที่: ' + Util.todayIso() + '\nรายการ:\nยอดเงิน:\nบัญชี:\nหมวดหมู่:';
  }
  function budgets(call, n) {
    var list = activeBudgets(call), parts = [];
    list.slice(n * SIZE, (n + 1) * SIZE).forEach(function (b) {
      var token = context(b, call);
      parts.push({ type: 'text', text: b.budget_name + '\nงบ ' + b.amount + ' · ใช้ ' + b.spent + ' · เหลือ ' + b.remaining + ' บาท · ' + b.phase, wrap: true, size: 'sm' });
      parts.push(action('ใช้เงิน: ' + b.budget_name, 'a=spend&ctx=' + token, spendForm(b, token)));
    });
    if (!list.length) parts.push({ type: 'text', text: 'ไม่มีงบที่เปิดใช้งานของเจ้าของเริ่มต้น', wrap: true });
    pages(parts, n, list.length, 'budgets');
    return result(flex('เลือกงบ/ทริป · หน้า ' + (n + 1), parts));
  }
  function fields(body, labels) {
    var rows = body.replace(/\r/g, '').split('\n').slice(1), out = {};
    rows.forEach(function (line) {
      if (!line.trim()) return;
      var i = line.indexOf(':');
      if (i < 1) LineAccess.fail('แต่ละช่องต้องใช้ ชื่อช่อง: ค่า');
      var k = line.slice(0, i).trim();
      if (labels.indexOf(k) < 0 || Object.prototype.hasOwnProperty.call(out, k)) LineAccess.fail('ชื่อช่องไม่รองรับหรือซ้ำ: ' + k);
      out[k] = line.slice(i + 1).trim();
    });
    return out;
  }
  function required(f, name) { if (!f[name]) LineAccess.fail('กรุณากรอก ' + name); return f[name]; }
  function amount(v) {
    var value = String(v || '').trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)) LineAccess.fail('ยอดเงินต้องเป็นตัวเลขบาท ทศนิยมไม่เกิน 2 ตำแหน่ง');
    return Validation.fromSatang(Validation.toSatang(Number(value.replace(/,/g, '')), 'amount'));
  }
  /** ครบกำหนด: วันที่ YYYY-MM-DD หรือคำสั้น สิ้นเดือน(นี้) / สิ้นเดือนหน้า / เดือนหน้า (วันเดียวกับวันนี้; เกินสิ้นเดือนใช้วันสุดท้าย) */
  function dueDate(value) {
    var v = String(value || '').replace(/\s+/g, ''), today = Util.todayIso(), ym = Number(today.slice(0, 7).replace('-', ''));
    if (v === 'สิ้นเดือน' || v === 'สิ้นเดือนนี้') return Validation.dueDateOf(ym, 31);
    if (v === 'สิ้นเดือนหน้า') return Validation.dueDateOf(Validation.addMonths(ym, 1), 31);
    if (v === 'เดือนหน้า') return Validation.dueDateOf(Validation.addMonths(ym, 1), Number(today.slice(8)));
    return Validation.requireDate(value, 'due_date');
  }
  function structured(body, call, kind) {
    var s = LineAccess.scope(call), f, data, account, cat;
    if (kind === 'เพิ่มรายการผ่อน') {
      f = fields(body, ['ชื่อรายการ', 'ยอดรวมที่ต้องชำระ', 'จำนวนงวด', 'วันที่เริ่มชำระ', 'บัญชี', 'หมวดหมู่', 'หมายเหตุ']);
      var date = Validation.requireDate(required(f, 'วันที่เริ่มชำระ'), 'first_payment_date');
      var count = required(f, 'จำนวนงวด');
      if (!/^\d+$/.test(count) || Number(count) < 2) LineAccess.fail('จำนวนงวดผ่อนต้องเป็นจำนวนเต็มตั้งแต่ 2 งวด');
      account = LineAccess.ownAccount(required(f, 'บัญชี'), s);
      cat = LineAccess.resolve(required(f, 'หมวดหมู่'), 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === 'EXPENSE'; });
      data = { action: 'PLAN', input: { plan_type: 'INSTALLMENT', item_name: required(f, 'ชื่อรายการ'), principal_amount: amount(required(f, 'ยอดรวมที่ต้องชำระ')),
        interest_amount: 0, fee_amount: 0, installment_count: Number(count), purchase_date: Util.todayIso(), first_payment_month: Number(date.slice(0, 7).replace('-', '')),
        first_saving_month: Number(date.slice(0, 7).replace('-', '')), due_day: Number(date.slice(8)), account_id: account.account_id, category_id: cat.category_id,
        owner_id: s.owner.owner_id, note: f['หมายเหตุ'] || '' } };
    } else if (kind === ONE_TIME_FORM_HEAD) {
      f = fields(body, ['ชื่อรายการ', 'ยอดเงิน', 'ครบกำหนด', 'บัญชี', 'หมวดหมู่', 'หมายเหตุ']);
      var due = dueDate(required(f, 'ครบกำหนด')), dueYm = Number(due.slice(0, 7).replace('-', ''));
      account = LineAccess.ownAccount(required(f, 'บัญชี'), s);
      cat = LineAccess.resolve(required(f, 'หมวดหมู่'), 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === 'EXPENSE'; });
      data = { action: 'PLAN', input: { plan_type: 'ONE_TIME', item_name: required(f, 'ชื่อรายการ'), principal_amount: amount(required(f, 'ยอดเงิน')),
        interest_amount: 0, fee_amount: 0, installment_count: 1, purchase_date: Util.todayIso(), first_payment_month: dueYm, first_saving_month: dueYm,
        due_day: Number(due.slice(8)), account_id: account.account_id, category_id: cat.category_id, owner_id: s.owner.owner_id, note: f['หมายเหตุ'] || '' } };
    } else if (kind === 'สร้างงบ/ทริป') {
      f = fields(body, ['ประเภท', 'ชื่อ', 'งบประมาณ', 'วันที่เริ่มต้น', 'วันที่สิ้นสุด', 'หมวดหมู่', 'หมายเหตุ']);
      var type = required(f, 'ประเภท');
      if (['งบประมาณ', 'ทริป'].indexOf(type) < 0) LineAccess.fail('ประเภทต้องเป็น งบประมาณ หรือ ทริป');
      var start = Validation.requireDate(required(f, 'วันที่เริ่มต้น'), 'start_date'), end = Validation.requireDate(required(f, 'วันที่สิ้นสุด'), 'end_date');
      data = { action: 'BUDGET', budget_kind: type === 'ทริป' ? 'EVENT' : 'MONTHLY', input: { budget_name: required(f, 'ชื่อ'), amount: amount(required(f, 'งบประมาณ')),
        owner_id: s.owner.owner_id, start_date: start, end_date: end, note: f['หมายเหตุ'] || '' } };
      if (type === 'งบประมาณ') {
        var ym = Number(start.slice(0, 7).replace('-', ''));
        if (start.slice(8) !== '01' || end !== Validation.dueDateOf(ym, 31)) LineAccess.fail('งบรายเดือนต้องเริ่มวันที่ 1 และสิ้นสุดวันสุดท้ายของเดือนเดียวกัน; ช่วงอื่นเลือก ทริป');
        data.input.budget_month = ym;
        data.input.category_ids = required(f, 'หมวดหมู่').split(',').map(function (v) { return LineAccess.resolve(v.trim(), 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === 'EXPENSE'; }).category_id; });
      }
    } else {
      f = fields(body, ['ชื่องบ/ทริป', 'บริบทงบ', 'วันที่', 'รายการ', 'ยอดเงิน', 'บัญชี', 'หมวดหมู่']);
      var binding = getContext(required(f, 'บริบทงบ'), call), b = LineAccess.budget(binding.budget_id, s);
      if (required(f, 'ชื่องบ/ทริป') !== b.budget_name.slice(0, 65)) LineAccess.fail('ชื่องบไม่ตรงกับงบที่เลือก กรุณาเลือกจากเมนูใหม่');
      account = LineAccess.ownAccount(required(f, 'บัญชี'), s);
      cat = LineAccess.resolve(required(f, 'หมวดหมู่'), 'Categories', 'category_id', 'category_name', function (c) { return c.category_type === 'EXPENSE'; });
      data = { action: 'SPEND', input: { item_name: required(f, 'รายการ'), amount: amount(required(f, 'ยอดเงิน')), transaction_date: Validation.requireDate(required(f, 'วันที่'), 'transaction_date'),
        transaction_type: Ledger.isLiability(account.account_type) ? 'CREDIT_PURCHASE' : 'EXPENSE', from_account_id: account.account_id,
        category_id: cat.category_id, owner_id: s.owner.owner_id, budget_id: b.budget_id } };
    }
    data.kind = 'LINE_ACTION'; data.client_id = call.client.client_id; data.channel_user_id = call.channelUserId;
    return { result: 'draft', draft: ApiDrafts.create(data, call) };
  }
  function onText(body, call) {
    // Accept labels already used by the user's LINE OA without changing its configuration.
    if (body === 'รายการที่ใช้ประจำ') body = 'รายการประจำ';
    if (/^เพิ่มรายการผ่อนชำระ(?:\r?\n|$)/.test(body)) body = body.replace(/^เพิ่มรายการผ่อนชำระ/, 'เพิ่มรายการผ่อน');
    // แม่แบบที่ไม่มียอดเติม [ยอดเงิน] ไว้: ส่งโดยไม่แก้ไม่ต้องเรียก AI (ไม่เสียโควตาและไม่สร้างร่าง)
    if (body.indexOf(AMOUNT_PLACEHOLDER) >= 0) return result(text('กรุณาแทน ' + AMOUNT_PLACEHOLDER + ' ด้วยยอดเงินจริง เช่น 65 แล้วส่งใหม่ ข้อความนี้ยังไม่ถูกบันทึก'), 'template-amount-missing');
    if (body === 'ยืนยัน' || body === 'ยกเลิก') return result(text('กรุณากดปุ่ม ' + body + ' ในร่างที่ต้องการ เพื่อระบุรายการให้ถูกต้อง ข้อความนี้ยังไม่เปลี่ยนข้อมูล'), 'draft-help');
    if (body === 'รายการประจำ') return templates(call, 0);
    if (body === 'เพิ่มรายการผ่อน') { LineAccess.scope(call); return result(flex('เพิ่มแผนผ่อน / รอชำระ', [action('กรอกแผนผ่อน', 'a=plan-form', PLAN_FORM), action('กรอกรายการรอชำระ (ไม่ผ่อน)', 'a=onetime-form', oneTimeForm_())])); }
    if (body === ONE_TIME_FORM_HEAD || body === 'รอชำระ') { LineAccess.scope(call); return result(flex('เพิ่มรายการรอชำระ (ไม่ผ่อน)', [action('กรอกรายการรอชำระ', 'a=onetime-form', oneTimeForm_())])); }
    if (body === 'งบ/ทริป') { LineAccess.scope(call); return menu(); }
    var head = body.replace(/\r/g, '').split('\n')[0].trim();
    if (['เพิ่มรายการผ่อน', ONE_TIME_FORM_HEAD, 'สร้างงบ/ทริป', 'บันทึกใช้เงินจากงบ/ทริป'].indexOf(head) >= 0) return structured(body, call, head);
    return null;
  }
  function onPostback(p, call) {
    LineAccess.scope(call);
    if (p.a === 'templates') return templates(call, page(p.p));
    if (p.a === 'budgets') return budgets(call, page(p.p));
    if (p.a === 'create') return createMenu();
    var fill;
    if (p.a === 'template') {
      var item = QuickTemplates.list(call, true).filter(function (i) { return i.template_id === p.id; })[0];
      if (!item) LineAccess.fail('แม่แบบถูกลบหรือปิดแล้ว กรุณาเปิดเมนูใหม่');
      fill = QuickTemplates.form(item, call);
    } else if (p.a === 'plan-form') fill = PLAN_FORM;
    else if (p.a === 'onetime-form') fill = oneTimeForm_();
    else if (p.a === 'budget-form') fill = budgetForm('งบประมาณ');
    else if (p.a === 'trip-form') fill = budgetForm('ทริป');
    else if (p.a === 'spend') { var c = getContext(p.ctx, call); fill = spendForm(LineAccess.budget(c.budget_id, LineAccess.scope(call)), p.ctx); }
    else return null;
    return { result: 'prefill', messages: [text('แก้ข้อความในช่องพิมพ์แล้วกดส่งเอง หากช่องไม่ถูกเติม ให้คัดลอกข้อความถัดไป'), text(fill)] };
  }
  return { onText: onText, onPostback: onPostback, activeBudgets: activeBudgets, structured: structured };
})();
