#
## GitHub push รายการค้าง — 2026-12-03

ตรวจ regression npm test 385/385 PASS; git diff --check ผ่าน. Push b8cba06 + 98759a1 ขึ้น origin/main แล้วและ remote SHA ตรง local. Apps Script ส่งแล้วตามบันทึกเดิม ไม่ส่งซ้ำ; LINE จริงยัง NOT_RUN ในรอบนี้. หลักฐาน local: exports/push-pending-20261203-tests.txt (ignored).
 Test report

## Receivable schedules (R5) — 2026-12-02

- tests/receivables.test.js +4 (15/15 PASS): แบ่ง 3 งวดข้ามปี/สิ้นเดือน/เศษงวดสุดท้าย, ทุก 2 เดือน, ตัดยอดงวดเก่าก่อน + collected_date + กลับรายการ + ตัดหนี้สูญ, เกินกำหนดตามงวด, ปรับแผนจากยอดค้าง (งวดครบคงไว้/บางส่วนลดยอด/ค้างยกเลิก), ยอดนอกแผน, ผลรวมงวดไม่ตรงถูกปฏิเสธ, ยกเลิกแผน, idempotency, เปลี่ยนชื่อรายการ/ผู้ยืมไปทุกงวด, Dashboard ต้องได้รับเดือนนี้, แผนไม่ถูกต้องไม่ทิ้งแถว
- npm test 384/384 PASS (performance budget เดิม: Dashboard ไม่อ่านชีตงวดเมื่อไม่มีลูกหนี้ค้าง)
- Browser preview: ตารางงวดตัวอย่างในหน้าต่างให้ยืม, การ์ดงวดถัดไป, รับคืนเติมยอดงวดอัตโนมัติ (333.33), รับ 500 แล้วตารางงวดในประวัติถูกต้อง, ปรับแผน 2 งวด, mobile ไม่มี horizontal scroll, ไม่มี console error
- ยังไม่ได้ทดสอบ: Apps Script /dev จริง

## clasp push verification — 2026-12-02

ก่อน push: remote 44 ไฟล์ ต่างเฉพาะไฟล์ที่แก้ใน 753eb64/d0db888. หลัง push: isolated clasp pull 46/46 เท่ากับ local (normalize CRLF). npm test 380/380 จาก commit d0db888. ยังไม่ได้ทดสอบการใช้งานบน /dev

## Receivables R1–R3 — 2026-12-02

- `node --test tests/receivables.test.js` 11/11 PASS: ให้ยืม/รับคืนบางส่วน/ครบ/เกินยอด, ให้ยืมเพิ่ม, ดอกเบี้ยรับ, ตัดหนี้สูญ (ต้องมี note/หมวดรายจ่าย), overdue/aging/by_debtor, กลับรายการ (กลับ LEND ที่ติดลบถูกปฏิเสธ, CANCELLED), ฟอร์มทั่วไปบันทึก/แก้ไขไม่ได้, ไม่ทิ้งแถวเมื่อ validation ล้ม, idempotency + key เดิม payload ต่าง, ล้มเหลวกลางทางแล้ว retry, เปลี่ยนชื่อผู้ยืม refresh projection, Dashboard แยกจากสินทรัพย์
- `npm test` 380/380 PASS (รวม schema 19 ชีต, AI help freshness, performance budget ไม่ต้องปรับ)
- Browser preview (`npm run dev`): ให้ยืม 1,000 (เกินกำหนด 12 วัน), รับคืน 300 → คงค้าง 700, ประวัติ, กลับ LEND ถูกปฏิเสธพร้อมข้อความ, กลับรายการรับคืน → 1,000, การ์ด "ลูกหนี้คงค้าง" ในภาพรวม, ฟอร์มรายการไม่มี LEND แต่ตัวกรองมี, badge ลูกหนี้, mobile 375px ไม่มี horizontal scroll, ไม่มี console error
- ยังไม่ได้ทดสอบ: Apps Script /dev จริง, Google Sheets Pivot จริง, การเขียนพร้อมกันจริง, ดาวน์โหลด CSV ใน iframe ของ Apps Script

## ISSUE-014 — 2026-12-03

test ใหม่ใน tests/ai-parser.test.js FAIL ก่อนแก้ (pass 10/fail 1), หลังแก้ 11/11; npm test 385/385 PASS. clasp push b8cba06: backup ก่อน push ตรง aeba3f6 46/46, pull แยกหลัง push 46/46 ตรง commit. NOT_RUN: AI provider จริง / LINE จริงบน /dev

## ISSUE-012 user check / ISSUE-013 — 2026-12-02

ผู้ใช้ส่งข้อความเดิมบน /dev: ร่างได้ รายรับ 159.00 เข้ากรุงไทย หมวด/เจ้าของครบ ไม่มีบัญชีต้นทาง → ISSUE-012 PASS (USER_REPORTED, ยังไม่กดยืนยันตามข้อมูลที่ได้รับ). พบบรรทัดข้อความต้นฉบับซ้ำ (ISSUE-013): test ใหม่ FAIL ก่อนแก้, npm test 369/369 หลังแก้. clasp push แล้ว pull แยก 44/44 ตรงกับ 0150fcc. ผู้ใช้ส่งข้อความเดิมใน LINE แล้วแจ้ง "ไม่ซ้ำแล้ว" → ISSUE-013 PASS (USER_REPORTED; agent ไม่ได้เห็นการ์ดหรือ Sheet เอง)

## ISSUE-012 — 2026-12-02

ก่อนแก้: test ใหม่ใน tests/ai-parser.test.js FAIL ด้วย "ประเภทนี้ไม่ใช้ from_account_id". หลังแก้: npm test 368/368 PASS. Backup Apps Script ก่อน push ตรงกับ origin/main 44/44 (ไม่มีงานอื่นถูกทับ). NOT_RUN: AI provider จริง / LINE จริงบน /dev (รอผู้ใช้)

## Push 095a897 (AI Help) — 2026-12-02

npm test 367/367 บน worktree แยกของ commit 095a897 (EACCES รอบก่อนเป็นข้อจำกัด sandbox ของ session นั้น). Preview: เมนูเพิ่มเติม → สอบถาม AI เปิด dialog, กดคัดลอก → "คัดลอกสำเร็จแล้ว", console error 0, ไม่มี id ซ้ำ. Backup remote ต่างเฉพาะ Code/Index/Scripts + AiHelp/AiHelpContent ใหม่; หลัง push pull แยก 44/44 = commit. NOT_RUN: /dev จริง, เปิดลิงก์ ChatGPT/Gemini/Claude

## Pending AI Help push — 2026-12-02

npm run build PASS; pretest freshness PASS (22380 characters); npm test 366 PASS/1 FAIL จาก 367 (ยังไม่ตรวจรายละเอียด failure รอบนี้); AI Help tests ทั้ง 8 PASS; git diff --check PASS. ไม่ได้ทดสอบ browser/Apps Script จริง. Push BLOCKED: เขียน .git/index.lock และ FETCH_HEAD ไม่ได้; remote lookup ล้มเหลว getaddrinfo() thread failed to start. ไม่ commit/push/deploy.

## Navigation dropdown — 2026-12-02

Local preview: เปิด/ปิดเพิ่มเติม เลือกครบ integrations/line-templates/connect-guide/api-guide แล้ว panel ปิด; ปุ่มเพิ่มเติม active เมื่ออยู่ในกลุ่มและล้างเมื่อกลับ transactions. ArrowDown โฟกัสลิงก์แรก; Escape ปิดและคืนโฟกัส; คลิกภายนอกปิด. ตรวจภาพที่ 375×812: ปุ่มเพิ่มเติมอยู่ขวา เมนูหลักเลื่อนได้ panel แสดงครบไม่ถูกตัด; console error 0. npm test: 358 PASS/1 FAIL จาก tests/dev-server.test.js (Preview request failed: EACCES จาก local HTTP ใน environment); ไม่ใช่การทดสอบ UI dropdown ล้มเหลว. npm run dev พบพอร์ต 5178 ถูกใช้อยู่ จึงใช้ preview เดิมซึ่งโหลด source ปัจจุบัน. NOT_RUN: Apps Script /dev และอุปกรณ์มือถือจริง. ไม่ push/deploy/แก้ข้อมูล.

## Push verification c3907a3 — 2026-12-02

git ls-remote main = c3907a3 ตรง local; clasp push + pull แยก 42/42 ตรงกับ working tree แต่ Index/Scripts/Styles.html บน Apps Script ≠ c3907a3 (การแก้ที่ยังไม่ commit ติดไป; ผู้ใช้ให้คงไว้); npm test 359/359 ก่อน push. NOT_RUN: /dev จริง

## Reserved breakdown (account × plan) — 2026-12-02

`npm test` 359/359 (ใหม่ tests/reserved-breakdown.test.js 4 กรณี: รวมหลายงวด/แยกบัญชี/สตางค์, ปลดเงิน+ชำระด้วยเงินกัน+REVERSE_PAY คืนเงินกัน, ยกเลิกแผนหายจากรายการ, งบทริป BUDGET + accountHolds เท่าเดิม; ผลรวมรายการ = reserved ทุกกรณี). Preview (ข้อมูลจำลอง): SCB กันไว้ 800 → กางเห็น "โทรศัพท์ใหม่ 1 งวด · ชำระ ก.พ. 70 800.00"; 375px ไม่ล้น; summary โฟกัส/กดเปิดปิดได้; ลิงก์ไป #installments (plannerTab=plans) target _self; ไม่มี console error. NOT_RUN: /dev, ป้าย "แผนยกเลิกแล้ว" (ยกเลิกแผนปลดเงินอัตโนมัติ จึงสร้างกรณีนี้ผ่าน API ไม่ได้)

## User-reported LINE card payment acceptance — 2026-12-01

ผู้ใช้แจ้ง "ทดสอบแชตจ่ายค่าบัตรใน LINE แล้ว ใช้งานได้" (ISSUE-011; USER_REPORTED; agent ไม่เห็นหน้าจอ/Sheet). ยังไม่มีรายงานผู้ใช้: เบิกเงินสด/ดอกเบี้ย/ค่าธรรมเนียมผ่านแชต, แม่แบบแผนผ่อน, checkbox หน้ารายงาน

## User-reported transactions-page checkbox acceptance — 2026-11-30

ผู้ใช้แจ้ง "ทดสอบในหน้ารายการแล้ว ใช้งานได้" หลัง push bb6c270 (USER_REPORTED; agent ไม่เห็นหน้าจอ). ยังไม่มีรายงานจากผู้ใช้สำหรับแชตเบิกเงินสด/ดอกเบี้ย/ชำระค่าบัตร และ checkbox หน้ารายงาน

## Push verification bb6c270 — 2026-11-30

git ls-remote main = bb6c270 ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 355/355 ของ commit เดียวกัน. NOT_RUN: /dev จริง

## Transactions page deduct-debt checkbox — 2026-11-30

Preview (ข้อมูลจำลอง): ค่าเริ่มต้น ซ่อนบัตร ติ๊ก, หักหนี้ ไม่ติ๊ก, "ใช้ได้รวม 40,103.00 ฿ · หนี้บัตร/สินเชื่อ 1,250.75 ฿"; ติ๊กหักหนี้ → 38,852.25 (ตรงกับการ์ดหน้ารายงาน); เลิกติ๊กซ่อนบัตร → 💳 แสดง; ค่าจำไว้; 375px ไม่ล้น. `npm test` 355/355. NOT_RUN: /dev

## Push verification d64536a — 2026-11-30

git ls-remote main = d64536a ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 355/355 ของ commit เดียวกัน. NOT_RUN: AI/LINE/หน้าเว็บ /dev จริง

## Reports deduct-debt / hide-cards checkboxes — 2026-11-30

Preview (ข้อมูลจำลอง): ค่าเริ่มต้นปิดทั้งคู่ ใช้ได้จริง 40,103.00; ติ๊กหักหนี้ → "ใช้ได้จริง (หักหนี้แล้ว)" 38,852.25 (= 40,103.00 − 1,250.75); ติ๊กซ่อนบัตร → รายการไม่มี KBank Credit; รีโหลดแล้วค่าคงอยู่; ไม่มี console error ไม่ล้นแนวนอน. `npm test` 355/355. NOT_RUN: /dev

## Chat cash advance / interest / fee — 2026-11-30

`npm test` 355 PASS/0 FAIL. ใหม่: AI ตอบ INCOME จากบัตรกดเงินสดเข้า KBank → ร่าง เบิกเงินสดจากบัตร/รับเงินกู้ ไม่มีหมวด → CASH_ADVANCE; INTEREST ไม่มี from → แจ้งให้ระบุบัตรที่ถูกคิด, มี from → ร่าง ดอกเบี้ย พร้อมหมวด; FEE เช่นกัน. ผลรวม: รายรับไม่เปลี่ยน รายจ่าย/สุทธิเปลี่ยน 150 (ดอกเบี้ย+ค่าธรรมเนียม); "ใช้ได้" เพิ่มเฉพาะเงินสด 5000 ที่เข้า KBank; บัตรมีหนี้ 5150 และไม่มีค่า available. NOT_RUN: AI/LINE จริง

## Push verification 0f32113 — 2026-11-30

git ls-remote main = 0f32113 ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 354/354 ของ commit เดียวกัน. NOT_RUN: AI/LINE จริง

## ISSUE-011 card payment via chat — 2026-11-30

`npm test` 354 PASS/0 FAIL. ใหม่: AI ตอบ EXPENSE+to บัตรกดเงินสด+หมวด → ร่าง ชำระค่าบัตร/หนี้ จาก KBank → TTB Cash ไม่มีหมวด; ยืนยัน → Transactions CREDIT_PAYMENT 3295 category ว่าง; AI ตอบ CREDIT_PAYMENT ตรง ๆ ได้ร่างเดียวกัน; EXPENSE ที่ปลายทางเป็นบัญชีสินทรัพย์ยังถูกปฏิเสธ; schema AI มี CREDIT_PAYMENT. NOT_RUN: AI จริง/LINE จริง

## Push verification 370bd48 — 2026-11-30

git ls-remote main = 370bd48 ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 353/353 ของ commit เดียวกัน. NOT_RUN: /dev จริง

## Master data ID badges — 2026-11-30

Preview (ข้อมูลจำลอง): หน้าบัญชีและข้อมูลหลัก แท็บบัญชี/บัตรและหมวดหมู่แสดง `รหัส N` ตรงกับ ID; ไม่มี console error. `npm test` 353/353. NOT_RUN: /dev

## Push verification 21b28e6 — 2026-11-30

git ls-remote main = 21b28e6 ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 353/353 ของ commit เดียวกัน. NOT_RUN: หน้าเว็บ /dev จริง

## Transactions balance strip card toggle — 2026-11-30

Preview (ข้อมูลจำลอง): ค่าเริ่มต้นซ่อน 💳 ปุ่ม "แสดงบัตร (1)" กดแล้วแสดง/ซ่อนสลับได้และจำค่า; กรองบัญชีบัตรแล้วบัตรนั้นยังแสดง; 375px ไม่ล้นแนวนอน. `npm test` 353/353 (ไม่มี unit test UI นี้เพิ่ม). NOT_RUN: Apps Script /dev

## User-reported one-time template acceptance — 2026-11-30

ผู้ใช้แจ้ง "ทดสอบแม่แบบรอชำระใน LINE แล้ว ใช้งานได้" (USER_REPORTED; agent ไม่เห็นหน้าจอ/Sheet). ยังไม่มีรายงานจากผู้ใช้สำหรับแม่แบบแผนผ่อน (PLAN) ใน LINE จริง

## User-reported ISSUE-010 acceptance — 2026-11-30

ผู้ใช้แจ้ง: `บัญชี: 4` ใช้ได้; หลังปิดใช้งานบัญชีรหัส 9 (ชื่อซ้ำ) เอง `บัญชี: KTC Visa` ใช้ได้ (USER_REPORTED; agent ไม่เห็นหน้าจอ/Sheet หลังแก้)

## Push verification 3fcd6b5 — 2026-11-30

git ls-remote main = 3fcd6b5 ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 353/353 ของ commit เดียวกัน. NOT_RUN: LINE จริง

## ISSUE-010 round 2 — 2026-11-30

`npm test` 353 PASS/0 FAIL. ใหม่ TC-ACCOUNT-DUP-DISPLAY: ชื่อแสดงซ้ำกับบัญชีเจ้าของอื่น → เลือกบัญชีของตัวเอง; บัญชีเจ้าของอื่นไม่อยู่ในตัวเลือกและใช้รหัสก็ไม่ได้; ซ้ำในเจ้าของเดียวกัน → แสดง (รหัส N) และใช้รหัสได้. TC-TEMPLATE-DUP-DISPLAY: แม่แบบเติมรหัสเมื่อชื่อกำกวมและส่งได้. NOT_RUN: LINE จริง

## Push verification 3af1b6d — 2026-11-30

git ls-remote main = 3af1b6d ตรง local; clasp push + pull แยก 42/42 ไม่มีต่าง; ใช้ผล npm test 351/351 ของ commit เดียวกัน. NOT_RUN: LINE จริง

## ISSUE-010 fix — 2026-11-30

`npm test` 351 PASS/0 FAIL. ใหม่ TC-ACCOUNT-DISPLAY-NAME: ชื่อแสดง `KTC Visa`, `ktc   visa`, ชื่อจริง และรหัส สร้างร่างได้ทั้งฟอร์มรอชำระและผ่อน; ชื่อที่ไม่มีได้ข้อความ ไม่พบบัญชี พร้อมรายการให้เลือก; แม่แบบเติมชื่อแสดง; ไม่เรียก AI. NOT_RUN: LINE จริงหลังแก้

## Push verification 0aeeed3 — 2026-11-30

git ls-remote main = 0aeeed3 ตรง local. clasp push + pull แยกเทียบ 42/42 ไม่มีต่าง. ใช้ผล npm test 350/350 ของ commit เดียวกัน. NOT_RUN: LINE จริง

## One-time pending payments — 2026-11-30

`npm test` 350 PASS/0 FAIL. ใหม่ TC-ONETIME: ปุ่มจากเมนู B/คำสั่ง รอชำระ/postback เติมฟอร์ม; สิ้นเดือนนี้/สิ้นเดือน หน้า/เดือนหน้า/วันที่ → ครบกำหนดถูกต้องในร่าง; ครบกำหนดผิด/ว่าง/ยอดผิด/หมวดรายรับ ถูกปฏิเสธไม่มีร่าง; ยืนยัน → ONE_TIME 1 แผน 1 งวด 8500 เดือนเก็บ=เดือนชำระ ไม่มี Transactions; แม่แบบ ONE_TIME (ปฏิเสธหมวดรายรับ) ปุ่ม `รอชำระ: …` เติมฟอร์ม; ไม่เรียก AI. Preview: ประเภทรอชำระซ่อนช่องงวด แสดงคำอธิบาย หมวดรายจ่าย บันทึก/แก้ไขได้. NOT_RUN: LINE จริง

## Plan templates — 2026-11-30

`npm test` 349 PASS/0 FAIL. ใหม่ TC-PLAN-TEMPLATE: หมวด INCOME/งวด 1,361,2.5 ถูกปฏิเสธ; ปุ่ม `ผ่อน: …` เติมฟอร์มครบ; ส่งโดยไม่มีวันที่ถูกปฏิเสธโดยไม่ใช้ AI; เติมวันที่ → ร่าง → ยืนยัน → PaymentPlans 1 แผน 3 งวด total 1200 ไม่มี Transactions; แม่แบบเดิมไม่มี installment_count ยังใช้ได้. Browser preview (ข้อมูลจำลอง): เลือกแผนผ่อนแสดงช่องจำนวนงวด/คำอธิบาย หมวดเฉพาะรายจ่าย บันทึก/แก้ไขคงค่าได้ จอ 375px ไม่ล้นแนวนอน. NOT_RUN: LINE จริง

## User-reported LINE acceptance 1edcafb — 2026-11-30

ผู้ใช้แจ้งว่าทดสอบใน LINE แล้ว "ใช้งานได้ปกติ" หลัง push 1edcafb (USER_REPORTED; agent ไม่ได้เห็นหน้าจอหรือ Sheet เอง ไม่ทราบรายละเอียดกรณีที่ลองครบหรือไม่). กรณีที่แนะนำ: [ยอดเงิน] ไม่แก้ → เตือนโดยไม่สร้างร่าง, เมนูงบแสดงงบรายเดือนเฉพาะเดือนนี้. ยังไม่ทดสอบ: AI reasoning model จริง/คำตอบถูกตัด, ค่าแม่แบบเสีย (ทดสอบได้เฉพาะ local)

## Push verification 1edcafb — 2026-11-30

git ls-remote main = 1edcafb ตรง local. clasp push แล้ว clasp pull ลงโฟลเดอร์แยก เทียบ 42/42 ไฟล์ไม่มีต่าง (ไม่นับ CRLF). ใช้ผล npm test 348/348 ของ commit เดียวกัน. NOT_RUN: /dev, LINE native, AI provider จริง

## Rich menu UX fixes — 2026-11-30

`npm test` 348 PASS/0 FAIL. ใหม่ TC-FIX-PLACEHOLDER: ส่งแม่แบบที่ยังมี [ยอดเงิน] → ตอบ template-amount-missing ไม่เรียก AI ไม่มี ApiDrafts/Transactions. TC-C06 ปรับ: งบรายเดือนเดือนนี้แสดง เดือนก่อนไม่แสดง. NOT_RUN: LINE native บนมือถือ

## Review fixes — 2026-11-30

`npm test` 347 PASS/0 FAIL รวมใหม่: (1) ai-parser — คำตอบถูกตัดทั้ง OPENAI/OPENAI_COMPATIBLE/ANTHROPIC/GEMINI → AI_OUTPUT_TRUNCATED และเพดาน ≥4000, คำตอบ stop ปกติยังผ่าน; (2) TC-FIX-TEMPLATE-CORRUPT — Settings เสีย → error ชัดเจนทั้งเมนู LINE และการบันทึกเว็บ ค่าเดิมไม่ถูกเขียนทับ ไม่มีธุรกรรม. NOT_RUN: เรียก AI provider จริงด้วยโมเดล reasoning, LINE native

## Main integration verification — 2026-11-30 18:02

ตรวจgitfetch: origin/mainไม่มีcommitแยกและfeatureมี10commitsเหนือmainก่อนmergeintentdocs. Fast-forward eb8581b→e1a4e2e; before/aftertreeตรงกัน b2f91a91cb9dc2a4b0e999f557fb0cac6d4549ea. gitpushoriginmainสำเร็จและgitls-remoteSHAตรงlocalHEAD. PASS integration/sourceverification. ไม่มีcodechange จึงใช้ผลnpmtest345PASSเดิม ไม่อ้างว่ารันทดสอบใหม่; ไม่ได้deployAppsScriptหรือเปลี่ยนข้อมูลGoogle

## Pre-push verification — 2026-11-30

ผู้ใช้ขอทั้งAppsScript/GitHub. `npm test`345PASS/0FAIL (exports/push-latest-tests.txt); runtimeไม่มีการเปลี่ยนจากpatchที่userยืนยันแล้ว. README/docsแก้เพื่อสถานะและpushhandover; ไม่ทดสอบซ้ำเพียงเพราะแก้prose. Credentialpatternscan111ไฟล์รวมWordXMLไม่พบรายการตรงpattern (ไม่ใช่การรับรองsecurityauditทั้งหมด). baselineAI/คู่มือcommitแล้วใน7767f86; GitHubremotefeaturebranchSHAตรงlocal. clasp pushalreadyuptodateและisolatedpull42/42equal=true ไม่มีchanged/missing/extra (exports/push-both-final-verify). PASS sourceverification; ไม่แทนnativeacceptanceส่วนที่เหลือ

## User-reported acceptance — 2026-11-30 17:55

TC-USER-CONFIRM-SHEET / ISSUE-008/009 / REQ-X-002,003: หลังfix4d4cdcfและคำแนะนำส่งข้อความใหม่→ตรวจร่าง→ยืนยัน→ค้นหาtransactionIDในTEST ผู้ใช้ตอบ “ตรงแล้ว”. Result: PASS (USER_REPORTED). ไม่ได้อ่านแถวSheetหรือส่งfinancialwriteเพิ่มโดยagent; ไม่ขยายผลเป็นPASSสำหรับA/B/Cทุกเส้นทาง/realconcurrency/redelivery/quota/schema. บันทึกก่อนหน้าที่รอผลกรณีนี้ถูกแทนด้วยคำยืนยันนี้ ไม่ได้รันทดสอบcodeซ้ำเพราะเปลี่ยนเฉพาะเอกสาร

## Draft identity check — ISSUE-008

TC-ID-STALE-DRAFT: fixtureเก่า62CONFIRMED + countersApiDrafts/TransactionsตามหลังSheet + ข้อความใหม่60CASH. ก่อนแก้ draftcount1แทน2 (FAILจากtestจริง); หลังแก้ได้PENDINGใหม่ตรง60/CASH,ยังไม่writeก่อนconfirm,confirmแล้วมีแถว60จริง,confirmซ้ำไม่เพิ่ม. PASS targetedline14/14. Fixtureใช้ข้อมูลจำลอง ไม่เก็บชื่อบุคคลหรือเลขบัญชีที่ผู้ใช้ส่ง

TC-ID-ALLOCATOR: floorทุกPKตัวอย่างOwners/Transactions/ApiDrafts/OperationJournal/AuditLogsและcounterที่จองไปสูงกว่าSheet. PASS. TC-ID-OCCUPIED: บังคับallocatorคืนIDเดิมต้องVALIDATION_DRAFT_CONFLICTไม่คืนร่างเก่า. PASS

## Saved transaction existence check — ISSUE-009

HEADfix4d4cdcf push17:51:59จำนวน42ไฟล์; isolatedpullที่exports/confirm-integrity-afterเทียบsemanticmanifest/normalizedtext:equal=true,changed/missing/extra=[] (PASS sourceverification). ผู้ใช้ยืนยันก่อนpushว่าDB_TARGETยังTESTและดูTEST Transactions. ไม่มีagentเขียนธุรกรรมจริงเพื่อพิสูจน์; mobileend-to-endหลังpatchยังรอผล ห้ามเปลี่ยนผลrealacceptanceเป็นPASSจากsourceupload

TC-SAVE-STALE-COUNTER: transactioncounter0แต่มีแถวเก่าอยู่ ยืนยันdraftใหม่ต้องappendแถวใหม่ก่อนคืนsuccess. PASS. TC-SAVE-MISSING: CONFIRMEDdraftแต่Transactionsหายจากsimulatedrestoreต้องVALIDATION_COMMIT_INTEGRITYและไม่recreate. PASS. TC-SAVE-MISMATCH: แถวจริงไม่ตรงร่างเดิมต้องหยุดsuccessและไม่overwrite. PASS. ReceiptมีtransactionIDและTESTให้ค้นหาได้

Full `npm test`345PASS/0FAIL (exports/confirm-save-final-tests.txt); ทดสอบLINEเฉพาะหลังเพิ่มend-to-endassertions14PASS. Reliability/retry/ownership/AIquota/regressionเดิมผ่าน. Performance3casesเคยเกินbudget2readsระหว่างพัฒนา แก้budgetแบบมีเหตุผลสำหรับPKcolumnscanของjournal/audit2ครั้ง; boundedwritecount/TextFinderและbusinesscacheยังคงตรวจเหมือนเดิม. ไม่ใช่การทดสอบการบันทึกบนGoogleจริง

## Confirmation mismatch investigation — ISSUE-008

TC-CONFIRM-PRESERVE / REQ-X-003: controlled AI response with synthetic cashaccount/amount60/categoryFOOD → LINE preview → ApiDrafts JSON → confirmed transaction; expectedทุกค่าตรงresponseและไม่ถูกBANKdefaultทับ. ActualPASS; node --test tests/line-webhook.test.js12/12. Evidence exports/confirm-mismatch-diagnostic-tests.txt (ignored). Stubไม่ได้ทดสอบrealAI extraction และยังไม่มีConfirmoutputจากรายงานผู้ใช้ จึงยังไม่reproduceหรือresolveISSUE-008. ไม่มีruntimechangeหรือremoteuploadรอบนี้

## Staging preparation — 2026-11-30

ผู้ใช้สั่งดำเนินการขั้นถัดไปและแจ้งปรับTESTเอง; ไม่ได้อนุญาตproductiondeployment. Localก่อนpush338/338PASS (เพิ่มTC-LINE-ALIASES1กรณี; featureรวม18) หลักฐานexports/line-staging-before-push-tests.txt

| TC | Requirement | Expected / วิธี | Actual | Status |
|---|---|---|---|---|
| TC-LINE-ALIASES | REQ-A-001,REQ-B-001,REQ-X-001 | คำตามOAจริงเปิดเมนู/แบบฟอร์มก่อนAI | ชื่อยาวA/Bและstructuredheaderผ่าน ไม่มีAI/financialwriteก่อนconfirm | PASS (Node) |
| TC-STAGE-TARGET | REQ-X-002,003 | DB_TARGET=TEST และtest/prod IDsต่างกัน | อ่านUIหลังผู้ใช้ปรับ:TEST,IDsแยก; ไม่เก็บค่าหรือcredentialsในlog/docs | PASS (read-only UI) |
| TC-STAGE-BACKUP | REQ-X-003 | สำรองremoteก่อนpushแยกจากrepo | main39/gateway2ไฟล์ในexports/line-staging-*-before | PASS |
| TC-STAGE-UPLOAD | REQ-X-003 | clasp pushHEAD + isolatedpullเทียบครบ | push42ไฟล์17:14:53,pull42; compare equal=true,changed/missing/extra=[] | PASS |
| TC-STAGE-DEPLOY | REQ-X-003 | ไม่เปลี่ยนversionedproductiondeployment | mainก่อน/หลังยังHEAD+@4 ไม่มีdeployหรือLINEconfigwrite | PASS |
| TC-STAGE-SCHEMA | REQ-X-002 | checkTestDatabaseบนGoogleจริง | CLIstorageNOT_FOUND; browserไม่ได้Runสำเร็จ | BLOCKED (ISSUE-007; ไม่ใช่schemaFAIL) |
| TC-LINE-REAL | REQ-A-003,REQ-B-004,REQ-C-004 | มือถือmenu/keyboard/draft/confirm/cancel/duplicate/quota | ผู้ใช้เลือกทดสอบมือถือเอง ยังรอผล | NOT_RUN โดยagent; pending user report |

เอกสารผลlocalด้านล่างเป็นhistoricalresultsก่อนpush. ห้ามนับupload42ไฟล์เป็นผ่านnativeLINEหรือGoogleconcurrency. Productiondata/LINEOA/credentialsไม่ได้ถูกagentเปลี่ยน; DB_TARGETเปลี่ยนโดยผู้ใช้เอง

| TC | Requirement | วิธี / Expected | Actual | Status / Evidence |
|---|---|---|---|---|
| TC-BASE-001 | REQ-X-003 | npm test; เดิมทั้งหมดผ่าน | 320 tests, 320 pass, 0 fail | PASS; exports/rich-menu-baseline-tests.txt (local ignored) |
| TC-LINE-REAL | REQ-A-003,REQ-X-002 | LINE iOS/Android keyboard + real Apps Script/Sheets | ยังไม่ได้รัน | NOT_RUN; ISSUE-001 |

## Phase 1–5 local results (2026-11-30)

คำสั่ง `npm test`: 337 tests PASS, 0 FAIL (baseline320 + feature17). หลักฐาน local ignored: exports/rich-menu-all-tests.txt. Test cases อยู่ใน tests/line-rich-menu.test.js; สร้างข้อมูลจำลองใหม่ทุก case ไม่ใช่ข้อมูลผู้ใช้จริง

| TC | Requirement | วิธี / Expected result | Actual result | Status |
|---|---|---|---|---|
| TC-A01 | REQ-A-001,002 | CRUD/order/optional amount/active/delete ต้องเปลี่ยน Settings เท่านั้น | ถูก scope และไม่มี draft/finance/AI | PASS |
| TC-A02 | REQ-A-003,004 | page6 + next, postback prefill≤300 + fallback, stale reject | ปุ่ม/ข้อความตรง ไม่มี draft/AI | PASS |
| TC-A03 | REQ-A-002,REQ-X-002 | foreign account/type/category/amount/order/actor | ปฏิเสธทั้งหมด; รายรับถูกต้องผ่าน | PASS |
| TC-A04 | REQ-A-004 | ผู้ใช้ส่งข้อความแม่แบบเอง → parse → draft → confirm | เรียก parser stub ครั้งเดียวเมื่อส่ง, ยืนยันจึงมี1transaction | PASS |
| TC-B01 | REQ-B-001,003,004 | 100/3, Dec31 → Jan31 → Feb28; confirmซ้ำ | 33.33/33.33/33.34, 1plan/3UNPAID, ไม่มี transactionซื้อ | PASS |
| TC-B02 | REQ-B-002,REQ-X-001 | missing/invalid fields/number/date/duplicate label/foreign | rejectก่อนAI ไม่มี draft/plan | PASS |
| TC-B03 | REQ-B-004,REQ-X-002 | cancel/expired/foreign postback/redelivery/masterclosed | ไม่มีแผน; duplicate eventข้าม | PASS |
| TC-C01 | REQ-C-001,002 | trip/monthly create confirm/cancel/confirmซ้ำ | ก่อนconfirmไม่มีbudget, หลังconfirmอย่างละ1; cancelไม่สร้าง | PASS |
| TC-C02 | REQ-C-004,005 | user-bound context;65/งบ50; confirmซ้ำ; reversal | previewเหลือ50, warning15, หลังconfirmเหลือ-15/1tx, reverseกลับ50 | PASS |
| TC-C03 | REQ-C-003,004 | foreign hidden/name-token tamper/inactive beforeconfirm | ไม่เผยPRIVATE, reject; ไม่มีtransaction | PASS |
| TC-C04 | REQ-C-004,005 | monthly ID/date/category link | spent65/remaining35 ครั้งเดียว; dateผิดreject | PASS |
| TC-C05 | REQ-C-002,004 | expired context/type/amount/name/dates invalid | ไม่มีร่างหรือAI | PASS |
| TC-C06 | REQ-C-003,005 | monthlyเฉพาะเดือนนี้(เดือนก่อนไม่แสดง)/pagination/card/duplicate | แสดงถูกต้อง, nextpage, CREDIT_PURCHASE1tx, warningและcancelไม่เพิ่มtx | PASS |
| TC-X01 | REQ-X-001,003 | menus/reads/unknown postback/ข้อความยืนยันยกเลิก | ไม่มีAI/usage; readsเดิมตอบได้; ไม่มีuserIdในlogs | PASS |
| TC-X02 | REQ-X-002 | inject lost replyหลังเขียน Plans/Schedules/Budgets/Transactions/ApiDrafts | retryใช้IDเดิมครบ ไม่ซ้ำ; cancelไม่ทิ้งpartialwrites | PASS |
| TC-X03 | REQ-X-002,003 | web+chat confirmซ้ำ; ปิดmasterแล้วอ่านร่าง | 1plan, approvalsยังอ่านได้ | PASS |
| TC-X04 | REQ-X-002 | Google actorอื่นในallowlistconfirm/cancelLINEdraft | ถูกปฏิเสธทั้งคู่; ownercancelได้ | PASS |
| TC-UI-001 | REQ-A-002,REQ-X-004 | local Chrome1280×1000/390×844, actual fake backend CRUD | create/edit/disable/deleteสำเร็จ; noJSerror/nohorizontaloverflow; ตรวจภาพจริงแล้ว | PASS |
| TC-UI-002 | REQ-X-003 | browser approvals confirm dialog (stub draft endpoints) | dialogเปิดและกดยืนยันส่งคำขอได้ ไม่มีhelpererror | PASS |

Browser evidence: exports/rich-menu-ui-qa.cjs, rich-menu-desktop.png, rich-menu-mobile.png; ไฟล์ ignored ไม่รวมใน release. TC-UI-002 ทดสอบ interaction เท่านั้น backend จริงจำลองใน Node ตรวจด้วย TC-X03/X04; ไม่ใช่หลักฐาน real LINE/Google

Regression ครอบคลุมชุดเดิม320กรณี รวม ChatCommands, LINE/Telegram, AI profiles/quota, draft/token, budgets, payment plans/RECURRING, accounts, dashboard/reports, schema, performance, reliability และ HTML syntax/includes. รอบกลางเคย FAIL2กรณี แก้โดยคง legacy monthly API contract และเติม error guide (ISSUE-003); ไม่ลด assertion เดิม

Real Google lock/concurrent executions, LINE native keyboard/rendering/old-client fallback, real redelivery และ production delivery: NOT_RUN. Node fault injections ใช้ single-process fake ไม่ใช่ Google atomic transaction guarantee. ไม่มี production configuration, credentials, Sheet หรือ deployment ถูกเปลี่ยน

## Committed source verification

TC-COMMIT-001 / REQ-X-003: git archive a9b0e3a ลง exports/rich-menu-commit-review แล้ว npm test →308PASS/0FAIL (exports/rich-menu-committed-tests.txt). สำเนานี้ไม่รวม10ไฟล์baselineที่dirty/untrackedอยู่ก่อนเริ่มงาน; 29 tests AI profilesเดิมจึงไม่อยู่ในarchive. ยืนยันว่า feature commitทำงานได้เองโดยไม่พึ่งงานAIที่ยังไม่commit. หลังแก้เฉพาะlabelPageTransactions รัน `node --test tests/html.test.js tests/line-rich-menu.test.js` →21PASS/0FAIL. สถานะPASSเป็นผลที่รันจริง ไม่รวมexternalcheck

สภาพแวดล้อม: Node tests/gas-shim.js, fake Spreadsheet/Cache/UrlFetch. ไม่ใช้ฐานข้อมูลหรือ provider จริง. Race condition บน Google/real LINE layout ต้องตรวจเพิ่มใน staging; ไม่ถือว่าผ่านจาก mock
