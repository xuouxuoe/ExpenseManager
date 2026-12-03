# Development log

## 2026-12-03 — ISSUE-014 หมวดเงินเดือน (LINE/AI)

- Status: TESTING (local)
- งานเสร็จ: AiService.gs เพิ่ม dropUnmentionedSalary + กฎใน prompt; คู่มือ AI + build:help
- ไฟล์: AiService.gs, tests/ai-parser.test.js, docs/AI-USER-GUIDE.md, AiHelpContent.html (generated), docs/ISSUES/PROGRESS/HANDOVER/CHANGELOG/TEST_REPORT
- ผลทดสอบ: test ใหม่ FAIL ก่อนแก้, npm test 385/385 หลังแก้
- clasp push b8cba06 แล้ว (pull แยก 46/46 ตรง)
- คงเหลือ: git push (รออนุญาต), ผู้ใช้ทดสอบ LINE จริงบน /dev

## 2026-12-02 — แผนรับคืนลูกหนี้รายงวด (R5)

- Status: TESTING (local)
- เสนอ docs/receivables-plan.md §10 → ผู้ใช้อนุมัติแบบ ก., เงินต้นอย่างเดียว, รายเดือนทุก N เดือน
- ปัญหา/วิธีแก้: ลำดับตัดยอดด้วย created_at ผิดเมื่องวดสร้างในวินาทีเดียวกัน → ใช้ running ID; ก้อนที่ยกเลิกแผนยังนับว่ามีแผน → นิยาม hasPlan ใหม่; Dashboard อ่านชีตเพิ่มทำ test 10,000 รายการเกินงบ → โหลดชีตงวดเมื่อมีลูกหนี้ค้างเท่านั้น; ตัวกรอกแผนบนมือถือแคบ → grid 2 คอลัมน์
- ผลทดสอบ: npm test 384/384; browser preview desktop/mobile ผ่าน
- คงเหลือ: commit/push/clasp push (รออนุญาต), ทดสอบ /dev

## 2026-12-02 — Receivables (ลูกหนี้ / เงินให้ยืม)

- Status: TESTING (local)
- เสนอแผน docs/receivables-plan.md → ผู้ใช้อนุมัติแบบ ก., หนี้สูญเป็นรายจ่าย, Dashboard แยก, R1–R3
- งานเสร็จ: Backend (ReceivableService.gs, Ledger/Transactions rules, projection debtors, API ใน Code.gs), หน้า PageReceivables.html, การ์ด Dashboard, badge/ตัวกรองในหน้ารายการ, คู่มือ AI + build:help, เอกสาร schema/rules
- ปัญหา/วิธีแก้: create ลูกหนี้เดิมเขียน Debtors/Receivables ก่อนตรวจบัญชี → เพิ่ม Transactions.check ตรวจก่อนเขียน; test aging ใช้ due_date ก่อน lend_date → แก้ fixture
- ผลทดสอบ: npm test 380/380 PASS; browser preview desktop/mobile ผ่าน
- คงเหลือ: commit/push/clasp push (รออนุญาต), ทดสอบ /dev ด้วย DB_TARGET=TEST, R4 LINE/AI และงวดรับคืน
- ถัดไป: ผู้ใช้ตรวจและอนุญาต commit/push

## 2026-12-02 — Push request

- Status: DONE (push 095a897 GitHub + Apps Script 44/44); งาน AI Help ยัง TESTING จนผู้ใช้ทดสอบบน /dev
- ผู้ใช้อนุญาต push งานค้างแล้ว แทนข้อห้าม push ของรอบพัฒนาเดิม.
- Build/freshness PASS; AI Help tests 8/8 PASS; full tests 366/367; git diff --check PASS.
- git add สร้าง .git/index.lock ไม่ได้ (Permission denied); fetch เขียน FETCH_HEAD ไม่ได้; ls-remote ล้มเหลว getaddrinfo() thread failed to start.
- ยังไม่มี commit/push/deploy รอบนี้. ต้องทำต่อใน session ที่เขียน Git metadata และเชื่อม GitHub ได้; browser acceptance ยังรอ.

## 2026-12-02 — One-Click AI Help Assistant

- Status: TESTING
- ตรวจ Git: มีงาน dropdown เดิมค้างใน Index.html, Scripts.html, Styles.html, docs/CHANGELOG.md; รักษาการแก้ไขเดิม ไม่ commit/push/deploy
- แผน: ตรวจหน้าจอ/คู่มือ → เขียน docs/AI-USER-GUIDE.md จาก source จริง → build static content สำหรับ GAS → เพิ่ม modal และเมนู → ทดสอบ clipboard/fallback/ลิงก์/desktop/mobile/security/build/regression → อัปเดตเอกสาร
- งานเสร็จ: ตรวจ stack, include whitelist, .claspignore, preview port 5178 และ memory docs; ทบทวนคู่มือ LINE เดิมและหน้าระบบ
- ไฟล์ที่เกี่ยวข้อง: AGENTS.md, docs/AI-USER-GUIDE.md, Index.html, Scripts.html, Code.gs, AiHelp.html, AiHelpContent.html, tools/build-ai-help.js, package.json, tests/ai-help.test.js และ memory docs
- ปัญหาที่ทราบ: Markdown ใน docs ไม่ใช่ GAS runtime; build static JSON ใน root HTML และตรวจ freshness แทน fetch ไฟล์; full tests รอบก่อนมี dev-server localhost EACCES
- งานพัฒนาเสร็จ: modal + เมนู, Clipboard API/fallback ที่ตรวจผล, ลิงก์ AI ไม่มี query/prompt, คู่มือ public จาก source, builder และ freshness check, กฎ AGENTS/README, tests ด้านเนื้อหา/การคัดลอก/ความปลอดภัย/การประกอบ GAS
- ผลทดสอบ: เริ่ม targeted tests/build; ยังไม่สรุปผล
- งานคงเหลือ/ขั้นตอนถัดไป: ตรวจ browser clipboard/desktop/mobile/เปิดลิงก์, full regression, แก้จากผลจริงและอัปเดต memory; ไม่ deploy
