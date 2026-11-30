/** Ordered AI configurations and monthly attempt quotas (Asia/Bangkok).
 * Secrets and counters stay in Script Properties; no business schema changes.
 * Reserve one slot under a short lock BEFORE the remote call. Failed calls count.
 * Never hold this lock over UrlFetchApp or ChatGPT token refresh.
 */
var AiProfiles = (function () {
  var INDEX = 'AI_PROFILES_V1';
  var KEY_PREFIX = 'AI_PROFILE_KEY_';
  var USAGE_PREFIX = 'AI_PROFILE_USAGE_';
  var ID_RE = /^[A-Za-z0-9_-]{1,48}$/;
  var MODEL_RE = /^[A-Za-z0-9._:\/@+-]{1,100}$/;
  var BASE_RE = /^https:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[A-Za-z0-9._~\/-]*)?$/;
  function props() { return PropertiesService.getScriptProperties(); }
  function month() { return Util.todayIso().slice(0, 7); }
  function cycle(row, today) {
    var day = row.reset_day || 1;
    var ym = Number(today.slice(0, 7).replace('-', ''));
    var start = Validation.dueDateOf(ym, day);
    if (today < start) {
      ym = Validation.addMonths(ym, -1);
      start = Validation.dueDateOf(ym, day);
    }
    return { key: day === 1 ? start.slice(0, 7) : start, start: start,
      next: Validation.dueDateOf(Validation.addMonths(ym, 1), day) };
  }
  function enabled() { return props().getProperty(INDEX) !== null; }
  function rows() {
    var raw = props().getProperty(INDEX);
    if (raw === null) return [];
    try {
      var out = JSON.parse(raw);
      if (!Array.isArray(out)) throw new Error();
      return out;
    } catch (e) { throw Util.AppError('AI_NOT_CONFIGURED', 'ข้อมูลรายการ AI ไม่ถูกต้อง กรุณาติดต่อเจ้าของระบบ'); }
  }
  function usage(id, period) {
    var raw = props().getProperty(USAGE_PREFIX + id);
    if (!raw) return 0;
    try {
      var u = JSON.parse(raw);
      var used = u.month === period ? u.used : (u.carried && u.carried.period === period ? u.carried.used : 0);
      if (!Number.isInteger(used) || used < 0) throw new Error();
      return used;
    } catch (e) { throw Util.AppError('AI_NOT_CONFIGURED', 'ข้อมูลโควตา AI ไม่ถูกต้อง กรุณาติดต่อเจ้าของระบบ'); }
  }
  function secret(row) {
    return props().getProperty(KEY_PREFIX + (row.key_ref || row.id)) || (row.id === 'legacy' ? props().getProperty('AI_API_KEY') || '' : '');
  }
  function ready(row) {
    return !!row.model && (row.provider === 'CHATGPT_OAUTH' ? ChatGptAuth.isConnected() : !!secret(row));
  }
  function publicRow(row, today) {
    var key = row.provider === 'CHATGPT_OAUTH' ? '' : secret(row);
    var period = cycle(row, today);
    var out = Object.assign({}, row, { reset_day: row.reset_day || 1, cycle_start: period.start, next_reset_date: period.next,
      used: usage(row.id, period.key), has_key: !!key, key_hint: key ? key.slice(-4) : '', configured: ready(row) });
    delete out.key_ref;
    return out;
  }
  function view() {
    var period = month();
    var today = Util.todayIso();
    if (enabled()) return { profiles: rows().map(function (r) { return publicRow(r, today); }), quota_month: period, profiles_enabled: true };
    var p = props(), model = p.getProperty('AI_MODEL') || '';
    var legacy = model ? [{ id: 'legacy', name: 'AI เดิม', provider: p.getProperty('AI_PROVIDER') || 'OPENAI', model: model,
      base_url: p.getProperty('AI_BASE_URL') || '', monthly_limit: 200, enabled: true }] : [];
    return { profiles: legacy.map(function (r) { return publicRow(r, today); }), quota_month: period, profiles_enabled: false };
  }
  function select(reserve, profileId) {
    var targeted = profileId !== undefined;
    if (targeted && (typeof profileId !== 'string' || !ID_RE.test(profileId))) throw invalid('รหัสรายการ AI ไม่ถูกต้อง');
    if (!enabled()) {
      if (targeted && profileId !== 'legacy') throw Util.AppError('NOT_FOUND', 'ไม่พบรายการ AI ที่ต้องการทดสอบ');
      var legacy = AiParser.config();
      var legacyPeriod = month();
      var legacyUsed = usage('legacy', legacyPeriod);
      if (legacyUsed >= 200) throw Util.AppError('AI_QUOTA_EXHAUSTED', 'AI เดิมใช้ครบ 200 ครั้งในเดือนนี้แล้ว แก้ไขรายการเพื่อปรับเพดานหรือเลือกไม่จำกัด');
      if (reserve) {
        props().setProperty(USAGE_PREFIX + 'legacy', JSON.stringify({ month: legacyPeriod, used: legacyUsed + 1 }));
      }
      return legacy;
    }
    var today = Util.todayIso();
    var all = rows();
    if (targeted && !all.some(function (r) { return r.id === profileId; })) throw Util.AppError('NOT_FOUND', 'ไม่พบรายการ AI ที่ต้องการทดสอบ');
    // Owner tests may target disabled profiles, without changing production routing.
    var candidates = all.filter(function (r) { return (targeted ? r.id === profileId : r.enabled) && ready(r); });
    if (!candidates.length) throw Util.AppError('AI_NOT_CONFIGURED', 'ไม่มีรายการ AI ที่เปิดใช้และตั้งค่าครบ');
    for (var i = 0; i < candidates.length; i++) {
      var row = candidates[i], period = cycle(row, today), used = usage(row.id, period.key);
      if (row.monthly_limit !== null && used >= row.monthly_limit) continue;
      if (reserve) props().setProperty(USAGE_PREFIX + row.id, JSON.stringify({ month: period.key, used: used + 1 }));
      return { provider: row.provider, model: row.model, key: secret(row), base: row.base_url,
        profile_id: row.id, profile_name: row.name, quota_month: month() };
    }
    throw Util.AppError('AI_QUOTA_EXHAUSTED', targeted ? 'รายการ AI ที่เลือกใช้โควตาประจำเดือนเต็มแล้ว' : 'รายการ AI ทุกตัวใช้โควตาประจำเดือนเต็มแล้ว กรุณารอเดือนใหม่หรือให้เจ้าของระบบปรับรายการ');
  }
  function reserve(profileId) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(Config.LOCK_TIMEOUT_MS)) throw Util.AppError('BUSY', 'ระบบกำลังจัดสรรโควตา AI กรุณาลองใหม่');
    try { return select(true, profileId); } finally { lock.releaseLock(); }
  }
  function invalid(message) { return Util.AppError('VALIDATION_AI_SETTINGS', message); }
  function save(input, request) {
    Auth.requireOwnerActor(request.actor);
    var list = input.profiles;
    if (!Array.isArray(list) || list.length > 10) throw invalid('กำหนดรายการ AI ได้ไม่เกิน 10 รายการ');
    // Ids for new entries are stable when a save is retried with the same key.
    var normalized = [], keys = {}, seen = {};
    list.forEach(function (src, i) {
      if (!src || typeof src !== 'object') throw invalid('ข้อมูลรายการ AI ไม่ถูกต้อง');
      var id = src.id || Util.deterministicUuid('ai-profile', request.actor.actorId + ':' + request.idempotencyKey + ':' + i);
      if (typeof id !== 'string' || !ID_RE.test(id) || seen[id]) throw invalid('รหัสรายการ AI ไม่ถูกต้องหรือซ้ำ');
      seen[id] = true;
      var provider = Validation.requireEnum(String(src.provider || '').toUpperCase(), Config.ENUMS.AI_PROVIDER, 'provider');
      var name = Validation.requireText(src.name, 'name', { required: true, max: 60 });
      var model = String(src.model || '').trim();
      if (!MODEL_RE.test(model)) throw invalid('ชื่อโมเดลไม่ถูกต้อง');
      var base = provider === 'OPENAI_COMPATIBLE' ? String(src.base_url || '').trim().replace(/\/+$/, '') : '';
      if (provider === 'OPENAI_COMPATIBLE' && (!BASE_RE.test(base) || base.length > 200)) throw invalid('Base URL ต้องเป็น https://… และไม่เกิน 200 ตัวอักษร');
      var limit = src.monthly_limit;
      if (limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > 1000000)) throw invalid('โควตารายเดือนต้องเป็นจำนวนเต็ม 1–1,000,000 ครั้ง หรือ null สำหรับไม่จำกัด');
      var resetDay = src.reset_day === undefined ? 1 : src.reset_day;
      if (!Number.isInteger(resetDay) || resetDay < 1 || resetDay > 31) throw invalid('วันรีเซ็ตต้องเป็นจำนวนเต็ม 1–31');
      if (typeof src.enabled !== 'boolean') throw invalid('สถานะเปิดใช้งานไม่ถูกต้อง');
      var key = provider === 'CHATGPT_OAUTH' ? '' : String(src.api_key || '').trim();
      if (key && !/^[\x21-\x7E]{8,500}$/.test(key)) throw invalid('API key ไม่ถูกต้อง');
      keys[id] = key;
      normalized.push({ id: id, name: name, provider: provider, model: model, base_url: base, monthly_limit: limit, reset_day: resetDay, enabled: src.enabled });
    });
    var payload = normalized.map(function (r) { return Object.assign({}, r, { key_hash: keys[r.id] ? Util.sha256Hex(keys[r.id]) : 'KEEP' }); });
    Operation.run({ operationType: 'UPDATE_AI_PROFILES', idempotencyKey: request.idempotencyKey, payload: payload, actor: request.actor }, function () {
      // Resolve kept secrets inside the operation lock, never from a stale client snapshot.
      var old = enabled() ? rows() : view().profiles;
      var writes = {};
      var today = Util.todayIso();
      normalized.forEach(function (r) {
        var previous = old.filter(function (v) { return v.id === r.id; })[0];
        var key = keys[r.id];
        if (r.provider !== 'CHATGPT_OAUTH' && !key) {
          if (!previous || previous.provider !== r.provider || !secret(previous)) throw invalid('กรุณากรอก API key ของรายการ ' + r.name);
          key = secret(previous);
        }
        if (r.provider !== 'CHATGPT_OAUTH') {
          r.key_ref = r.id + '_' + Util.sha256Hex(request.idempotencyKey).slice(0, 12);
          writes[KEY_PREFIX + r.key_ref] = key;
        }
        if (previous && (previous.reset_day || 1) !== r.reset_day) {
          var before = cycle(previous, today), after = cycle(r, today);
          if (before.key !== after.key) {
            var used = usage(r.id, before.key);
            // Keep both periods readable if execution fails before publishing the new index.
            writes[USAGE_PREFIX + r.id] = JSON.stringify({ month: before.key, used: used,
              carried: { period: after.key, used: used } });
          }
        }
      });
      // Validate every item before writing any property; index is published last.
      Object.keys(writes).forEach(function (k) { props().setProperty(k, writes[k]); });
      props().setProperty(INDEX, JSON.stringify(normalized));
      old.forEach(function (r) {
        if (r.key_ref && !normalized.some(function (v) { return v.key_ref === r.key_ref; })) props().deleteProperty(KEY_PREFIX + r.key_ref);
      });
      return { saved: true };
    });
    return view();
  }
  return { enabled: enabled, view: view, save: save, reserve: reserve, peek: function () { return select(false); } };
})();
