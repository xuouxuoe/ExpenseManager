'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { renderHelpContent } = require('../tools/build-ai-help');
const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8').replace(/\r\n/g, '\n');
const guide = read('docs/AI-USER-GUIDE.md');
const ui = read('AiHelp.html');

function harness({ clipboard, fallback = true, content = JSON.stringify(guide) } = {}) {
  const nodes = {};
  const stats = { fallback: 0, copied: null, removed: 0, writes: 0 };
  function element(id) {
    return nodes[id] = {
      textContent: '', className: '', style: {}, attrs: {}, handlers: {}, open: false,
      addEventListener(name, fn) { this.handlers[name] = fn; },
      setAttribute(name, value) { this.attrs[name] = value; },
      removeAttribute(name) { delete this.attrs[name]; },
      focus() { doc.activeElement = this; },
      appendChild(child) { child.parent = this; },
      select() { stats.copied = this.value; },
      setSelectionRange(start, end) { assert.equal(start, 0); assert.equal(end, guide.length); },
      remove() { stats.removed++; },
      showModal() { this.open = true; nodes['ai-help-copy'].focus(); },
      close() { this.open = false; this.handlers.close(); }
    };
  }
  const doc = {
    activeElement: null,
    getElementById(id) { return nodes[id] || element(id); },
    createElement(tag) { assert.equal(tag, 'textarea'); return element('temporary'); },
    execCommand(cmd) { assert.equal(cmd, 'copy'); stats.fallback++; return fallback; }
  };
  doc.getElementById('ai-help-content').textContent = content;
  const context = vm.createContext({ document: doc, navigator: { clipboard } });
  const script = /<script>([\s\S]*?)<\/script>/.exec(ui)[1];
  vm.runInContext(script, context);
  nodes['ai-help-copy'].focus();
  return { nodes, stats, click: (id) => nodes[id].handlers.click(), doc };
}

test('public guide is packaged verbatim into inert GAS HTML; generated content cannot be stale', () => {
  assert.equal(read('AiHelpContent.html'), renderHelpContent(guide));
  const embedded = JSON.parse(/<script[^>]*>([\s\S]*?)<\/script>/.exec(read('AiHelpContent.html'))[1]);
  assert.equal(embedded, guide);
  assert.ok(guide.length > 1000 && guide.length < 50000, 'Review prompt length before expanding the guide');
  const payload = '</script><script>alert(1)</script>&\u2028\u2029';
  const output = renderHelpContent(payload);
  assert.equal((output.match(/<script/g) || []).length, 1);
  assert.equal(JSON.parse(/<script[^>]*>([\s\S]*?)<\/script>/.exec(output)[1]), payload);
});

test('GAS allowlist assembles the public modal/content with no development document includes', () => {
  const ctx = vm.createContext({ HtmlService: { createHtmlOutputFromFile(name) {
    return { getContent: () => read(name + '.html') };
  } } });
  vm.runInContext(read('Code.gs'), ctx);
  const index = read('Index.html');
  const assembled = index.replace(/<\?!=\s*include\('(\w+)'\);?\s*\?>/g, (_, name) => ctx.include(name));
  assert.ok(!assembled.includes('<?!='));
  assert.equal((assembled.match(/id="ai-help-content"/g) || []).length, 1);
  assert.equal((assembled.match(/id="ai-help-dialog"/g) || []).length, 1);
  assert.throws(() => ctx.include('AGENTS'));
  assert.throws(() => ctx.include('DEVELOPMENT-LOG'));
  const ignore = read('.claspignore');
  assert.ok(ignore.includes('**/**') && ignore.includes('!*.html'));
  assert.ok(!ignore.includes('!docs') && !ignore.includes('!*.md'));
});

test('guide covers every nav page, transaction type, plan action and safety behavior from the current UI', () => {
  const index = read('Index.html');
  for (const m of index.matchAll(/data-nav="[^"]+">([^<]+)<\/a>/g)) assert.ok(guide.includes(m[1]), m[1]);
  for (const m of read('PageTransactions.html').matchAll(/label: '([^']+)', from:/g)) assert.ok(guide.includes(m[1]), m[1]);
  const actions = /<select name="action"[\s\S]*?<\/select>/.exec(read('PageInstallments.html'))[0];
  for (const m of actions.matchAll(/<option[^>]*>([^<]+)<\/option>/g)) assert.ok(guide.includes(m[1]), m[1]);
  for (const required of ['ไม่พบข้อมูลในคู่มือ', 'ห้ามขอรหัสผ่าน', 'พร้อมแนะนำการใช้งาน', 'คัดลอกคำสั่งสำหรับ AI',
    'บัญชีย่อย', 'รายปี', 'กันเงิน', 'งบทริป', 'รอยืนยัน', 'แม่แบบ LINE', 'Telegram', 'โควตา']) {
    assert.ok(guide.includes(required), required);
  }
});

test('public prompt has no config/private docs, personal identifiers or credential-shaped values; help has no API/data access', () => {
  assert.doesNotMatch(guide, /AGENTS\.md|DEVELOPMENT-LOG|[A-Z]:\\|SPREADSHEET_ID|ALLOWED_EMAILS|API_DRAFT_SECRET|process\.env/);
  assert.doesNotMatch(guide, /\bsk-[A-Za-z0-9_-]{12,}|emk_[A-Za-z0-9_-]{20,}|\bU[0-9a-f]{32}\b|\b\d{13,16}\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  assert.doesNotMatch(ui, /App\.call\(|google\.script|fetch\(|XMLHttpRequest|localStorage|indexedDB|innerHTML|window\.open/);
  const links = [...ui.matchAll(/<a href="([^"]+)"([^>]+)>/g)];
  assert.deepEqual(links.map((m) => m[1]), ['https://chatgpt.com/', 'https://gemini.google.com/', 'https://claude.ai/']);
  links.forEach((m) => {
    assert.ok(m[2].includes('target="_blank"') && m[2].includes('rel="noopener noreferrer"'));
    assert.ok(!new URL(m[1]).search);
  });
});

test('modern clipboard copies the entire guide and waits for success; repeated clicks do not duplicate a pending copy', async () => {
  let resolve;
  let writes = 0;
  const h = harness({ clipboard: { writeText(text) {
    assert.equal(text, guide); writes++;
    return new Promise((done) => { resolve = done; });
  } } });
  h.click('nav-ai-help');
  assert.ok(h.nodes['ai-help-dialog'].open);
  const pending = h.click('ai-help-copy');
  assert.equal(h.nodes['ai-help-status'].textContent, '');
  assert.equal(h.nodes['ai-help-copy'].attrs['aria-busy'], 'true');
  await h.click('ai-help-copy');
  assert.equal(writes, 1);
  resolve(); await pending;
  assert.match(h.nodes['ai-help-status'].textContent, /^คัดลอกสำเร็จแล้ว/);
  assert.equal(h.stats.fallback, 0);
  assert.equal(h.nodes['ai-help-copy'].attrs['aria-busy'], undefined);
  h.click('ai-help-done');
  assert.equal(h.nodes['ai-help-dialog'].open, false);
  assert.equal(h.doc.activeElement, h.nodes['nav-more-toggle']);
});

test('clipboard absent or denied uses full-text fallback inside the modal and cleans up temporary content', async () => {
  for (const clipboard of [undefined, { writeText: async () => { throw new Error('NotAllowed'); } }]) {
    const h = harness({ clipboard });
    h.click('nav-ai-help');
    await h.click('ai-help-copy');
    assert.equal(h.stats.fallback, 1);
    assert.equal(h.stats.copied, guide);
    assert.equal(h.stats.removed, 1);
    assert.equal(h.nodes.temporary.parent, h.nodes['ai-help-dialog']);
    assert.equal(h.doc.activeElement, h.nodes['ai-help-copy']);
    assert.match(h.nodes['ai-help-status'].textContent, /^คัดลอกสำเร็จแล้ว/);
  }
});

test('both copy methods fail: never claim success; retry can subsequently succeed', async () => {
  const h = harness({ fallback: false });
  await h.click('ai-help-copy');
  assert.match(h.nodes['ai-help-status'].textContent, /^ยังคัดลอกไม่สำเร็จ/);
  assert.equal(h.stats.removed, 1);
  h.doc.execCommand = () => true;
  await h.click('ai-help-copy');
  assert.match(h.nodes['ai-help-status'].textContent, /^คัดลอกสำเร็จแล้ว/);
});

test('missing/corrupt guide never copies other page data or claims success', async () => {
  for (const content of ['invalid JSON', '""', '{}']) {
    let called = false;
    const h = harness({ content, clipboard: { writeText: () => { called = true; } } });
    await h.click('ai-help-copy');
    assert.equal(called, false);
    assert.equal(h.stats.fallback, 0);
    assert.match(h.nodes['ai-help-status'].textContent, /^ยังคัดลอกไม่สำเร็จ/);
  }
});
