#
## Push รายการค้าง — 2026-12-03

Status: DONE (GitHub push). ผู้ใช้สั่ง push รายการค้าง; git push origin main aeba3f6→98759a1 สำเร็จ ตรวจ remote SHA ตรง local. npm test 385/385 PASS; git diff --check ผ่าน. Apps Script ส่ง b8cba06 แล้วตามบันทึก 46/46 จึงไม่ส่งซ้ำ; ไม่ deploy/แก้ DB/config. ISSUE-014 ยังคง TESTING รอผล LINE จริง. รวม commit บันทึกรอบนี้ในการ push ถัดท้าย.
 Handover

## ISSUE-014 (หมวดเงินเดือน) — 2026-12-03

TESTING. แก้ AiService.gs (dropUnmentionedSalary + prompt); npm test 385/385; commit b8cba06. ผู้ใช้สั่ง commit + clasp push: backup Apps Script ก่อน push ตรง aeba3f6 46/46; หลัง push pull แยก 46/46 ตรง b8cba06. ยังไม่ git push GitHub; ไม่สร้าง/อัปเดต deployment; ยังไม่ทดสอบ LINE จริง (รอผู้ใช้). ข้อจำกัด: ถ้าหมวดรายรับไม่มีหมวดทั่วไปชื่อ อื่น/ทั่วไป/เบ็ดเตล็ด (หรือมีมากกว่า 1) ร่างจะถามหมวดแทนการเดา

## clasp push receivables + งบทริป/งบแผน — 2026-12-02

ผู้ใช้สั่ง clasp push: สำรองโค้ด Apps Script ก่อน push (44 ไฟล์ ต่างจาก local เฉพาะ 15 runtime files ของ 753eb64/d0db888, appsscript.json เท่ากัน) แล้ว clasp push HEAD 25e5285 สำเร็จ; isolated pull หลัง push 46/46 ไฟล์เท่ากับ local (เพิ่ม ReceivableService.gs, PageReceivables.html). ไม่สร้าง/อัปเดต deployment. ข้อควรระวัง: LINE gateway ใช้ library development HEAD จึงได้โค้ดใหม่ทันที; ต้องตรวจ DB_TARGET=TEST ก่อนทดสอบลูกหนี้บน /dev และห้ามบันทึกลูกหนี้บน Production ก่อน deploy versioned. ยังไม่ได้ทดสอบบน /dev

## แผนรับคืนลูกหนี้รายงวด (R5) — 2026-12-02

TESTING (local). npm test 384/384 และ preview ผ่าน; ยังไม่ commit/push/clasp push. หลัง clasp push ชีต ReceivableSchedules สร้างเองเมื่อตั้งแผนครั้งแรก. ค่า derived ในชีตงวดอัปเดตเมื่อมี activity กับลูกหนี้ก้อนนั้น (is_overdue ในชีตอาจล้าสมัยจนกว่าจะมี activity; หน้าจอคำนวณสด)

## Git push receivables + งบทริป/งบแผน — 2026-12-02

ผู้ใช้สั่ง push: commit d0db888 (rename label) แล้ว git push origin main แบบ fast-forward b3f143f→d0db888 (รวม 753eb64 ลูกหนี้) ตรวจ remote SHA ตรง local; ไม่มี force push. ยังไม่ clasp push/deploy จึงยังไม่ได้ทดสอบบน Apps Script /dev

## Receivables (ลูกหนี้ / เงินให้ยืม) — 2026-12-02

สถานะ TESTING (local). พัฒนา R1–R3 ตาม docs/receivables-plan.md ที่ผู้ใช้อนุมัติ: npm test 380/380 PASS และ browser preview ผ่าน. ยังไม่ commit/push/clasp push. ขั้นถัดไป: ผู้ใช้ตรวจ diff → อนุญาต commit/push → clasp push แล้วทดสอบบน /dev ด้วย DB_TARGET=TEST (ชีต Debtors/Receivables สร้างเองเมื่อบันทึกครั้งแรก; header Transactions ต่อท้าย 3 คอลัมน์เมื่อเขียนครั้งถัดไป) ห้ามบันทึกลูกหนี้บน Production ก่อน deploy โค้ดใหม่. ยังไม่ทำ R4 (LINE/AI, งวดรับคืน)

## Merge ISSUE-012/013 เข้า main — 2026-12-02

ผู้ใช้สั่ง merge + git push: fetch แล้ว origin/main (94d2274) เป็น ancestor และ main ในเครื่องไม่มี commit แยก → fast-forward main 94d2274→b4ac569 (+commit นี้) แล้ว git push origin main โดยไม่ force. Apps Script /dev = 0150fcc (โค้ดเดียวกัน). branch fix/line-income-from-account-v2 ยังอยู่; fix/line-income-from-account (8c8199d, ฐานเก่า ไม่ได้ push) ยังไม่ลบ รออนุญาต

## ISSUE-013 — 2026-12-02

ผู้ใช้ทดสอบ ISSUE-012 บน /dev ได้ร่างรายรับถูกต้อง แต่การ์ดมีข้อความต้นฉบับซ้ำ (AI ใส่ใน description). แก้ AiService.gs (dropEcho + schema); npm test 369/369; commit 0150fcc บน fix/line-income-from-account-v2; ผู้ใช้สั่ง clasp push: backup ก่อน push ตรง bf0a46f 44/44, หลัง push pull แยก 44/44 ตรง 0150fcc; ยังไม่ git push; ผู้ใช้ยืนยันใน LINE ว่า "ไม่ซ้ำแล้ว" (USER_REPORTED) — ISSUE-012/013 ปิด; ไม่ต้องถามซ้ำ

## ISSUE-012 (LINE รายรับ from_account) — 2026-12-02

ผู้ใช้แจ้ง LINE รายรับที่ระบุ "ออมสิน ... เข้ากรุงไทย" ตอบ "ประเภทนี้ไม่ใช้ from_account_id". แก้ใน ApiDraftService.gs + prompt AiService.gs; npm test 368/368. ผู้ใช้สั่ง commit + clasp push: ทำบน branch fix/line-income-from-account-v2 (ฐาน origin/main 94d2274) — local main เดิมล้าหลัง 30 commits จึงไม่ใช้ commit 8c8199d บน branch fix/line-income-from-account (ล้าสมัย ไม่ได้ push). clasp push แล้ว pull แยก 44/44 ตรงกับ bf0a46f; ยังไม่ git push GitHub. ผู้ใช้ยืนยันใน LINE ว่า "ไม่ซ้ำแล้ว" (USER_REPORTED) — ISSUE-012/013 ปิด; ไม่ต้องถามซ้ำซ้ำ; ไม่ deploy/ไม่แตะ DB_TARGET

## Push 095a897 (AI Help) — 2026-12-02

DONE: push งานค้าง (AI Help) ทั้ง GitHub + Apps Script ตามคำสั่งผู้ใช้; Apps Script HEAD = 095a897 ครบ 44 ไฟล์ (Scripts.html บรรทัดที่ขาดจากรอบ c3907a3 ตรงแล้ว). ไม่ deploy/ไม่แตะ DB_TARGET. รอผู้ใช้ลองปุ่มสอบถาม AI บน /dev

## Push pending changes — 2026-12-02

BLOCKED: ผู้ใช้สั่ง push งานค้างแล้ว; คำสั่งนี้อนุญาต push แทนข้อจำกัดในบันทึกก่อนหน้า. main/origin main ในเครื่องเท่ากันที่ f0ddfe6 แต่ตรวจ remote สดไม่ได้. Build ผ่าน; regression 366/367; diff check ผ่าน. git add สร้าง .git/index.lock ไม่ได้ (Permission denied), fetch เขียน FETCH_HEAD ไม่ได้, ls-remote ล้มเหลว getaddrinfo() thread failed to start. ไม่มี commit/push/deploy รอบนี้. ทำต่อใน session ที่เขียน Git metadata และเชื่อม GitHub ได้: ตรวจ diff/status อีกครั้ง, ตรวจ failure, commit งาน AI Help พร้อมเอกสาร แล้ว push; ถ้าส่ง Apps Script HEAD ให้ตรวจเป้าหมาย/backup remote ก่อนและ pull แยกตรวจหลังส่งตามขั้นตอนเดิม. Browser acceptance ยังไม่ผ่าน ห้ามเปลี่ยนงาน AI Help เป็น DONE.

## One-Click AI Help Assistant — 2026-12-02

IN_PROGRESS; ผู้ใช้สั่ง modal ในเพิ่มเติม คัดลอกคู่มือทั้งฉบับ one click โดยไม่เรียก AI API; build จาก docs/AI-USER-GUIDE.md เป็น static root HTML สำหรับ GAS. งาน dropdown เดิมค้างใน Index/Scripts/Styles/docs CHANGELOG ต้องรักษาไว้. ห้าม commit/push/deploy/DB จริง. ดู DEVELOPMENT-LOG.md.

## Navigation dropdown — 2026-12-02

Status: DONE (local UI). Index.html รวม integrations/line-templates/connect-guide/api-guide ใต้เพิ่มเติม; แถวหลักเลื่อนแนวนอนและ dropdown อยู่นอก overflow. Scripts.html จัด expanded/focus/ArrowDown/Escape/outside click/route active; Styles.html คุม panel และ focus contrast. Preview ผ่านทั้ง 4 ลิงก์/กลับหน้าหลัก/375px/keyboard/close; console error 0. npm test 358/359 (dev-server.test.js ติด localhost EACCES). ไม่แก้ backend/ข้อมูล; ยังไม่ push/deploy หรือทดสอบ /dev. เก็บข้อจำกัดไว้ ไม่ต้องแก้ business code เพื่อหลบ sandbox.

## Push c3907a3 — 2026-12-02

DONE: ผู้ใช้สั่ง push (มุมมองเงินกันไว้แยกบัญชี × แผน). backup remote ต่างเฉพาะ BudgetService/ReportService/PageReports; git push main 3680650→c3907a3 SHA ตรง; clasp push + pull แยก 42/42 ตรงกับ working tree (ไม่ใช่ c3907a3): Index/Scripts/Styles.html ถูกแก้ในเครื่องหลัง backup (เมนู "เพิ่มเติม" ยังไม่ commit, ไม่ใช่งานของ agent) จึงขึ้น Apps Script HEAD ด้วย; ผู้ใช้เลือกคงไว้ 2026-12-02. GitHub ยังไม่มี 3 ไฟล์นี้ — ต้อง commit/push ภายหลัง. ไม่แตะ deployment/DB_TARGET. รอผู้ใช้ลองหน้ารายงาน

## Reserved breakdown (account × plan) — 2026-12-02

ผู้ใช้ขอดูว่าเงินกันไว้อยู่บัญชีไหนให้แผนไหน (ระดับแผน). ReportService.reservedBreakdown → dashboard accounts[].reserved_breakdown [{kind PLAN|BUDGET,id,name,amount,schedules,next_payment_month,cancelled}] ไม่อ่าน Sheet เพิ่ม; Budgets.accountHoldsByBudget (accountHolds คำนวณจากตัวนี้ ผลเท่าเดิม). PageReports การ์ดยอดบัญชี: บัญชีที่มีเงินกันเป็น <details> กางได้, ลิงก์ไปแผนชำระ/งบ (ไม่ deep-link ถึงแผน). มุมมองบัญชีย่อย (SUB) ไม่มี breakdown. ไม่แก้ schema/ข้อมูล. 359/359; ยังไม่ push

## ISSUE-011 closed — 2026-12-01

ผู้ใช้แจ้งแชตจ่ายค่าบัตรใน LINE ใช้งานได้. ไม่ต้องขอทดสอบซ้ำ. ยังไม่มีผล: CASH_ADVANCE/INTEREST/FEE ผ่านแชต, แม่แบบแผนผ่อน, checkbox หน้ารายงาน

## User acceptance bb6c270 — 2026-11-30

ผู้ใช้แจ้ง checkbox หักหนี้/ซ่อนบัตรหน้ารายการใช้งานได้. ไม่ต้องขอทดสอบซ้ำ. ยังไม่มีผลผู้ใช้: แชต CREDIT_PAYMENT/CASH_ADVANCE/INTEREST/FEE, แม่แบบแผนผ่อน, checkbox หน้ารายงาน

## Push bb6c270 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (checkbox หักหนี้/ซ่อนบัตรหน้ารายการ). backup remote ต่างเฉพาะ PageTransactions.html; git push main a5255d0→bb6c270 SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET

## Transactions page deduct-debt checkbox — 2026-11-30

ผู้ใช้ต้องการ checkbox ที่หน้ารายการ: PageTransactions.html แถบยอดมี tx-balances-deduct (pref txBalances.deduct) + tx-balances-cards checkbox (pref txBalances.cards เดิม) + tx-balances-total; คำนวณเป็นสตางค์จาก accountSummary. หน้ารายงานยังมี checkbox ของตัวเอง (pref แยก). commit ในเครื่อง ยังไม่ push

## Push d64536a — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (4e4da1e แชตเบิกเงินสด/ดอกเบี้ย/ค่าธรรมเนียม + d64536a checkbox หักหนี้/ซ่อนบัตรหน้ารายงาน). backup remote ต่างเฉพาะ AiService/ApiDraftService/PageApiGuide/PageReports; git push main b5f542d→d64536a SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET

## Reports deduct-debt checkbox — 2026-11-30

ผู้ใช้ขอ checkbox หักหนี้: PageReports.html accountsCard มี fr-deduct-debt (available − liabilities) และ fr-hide-cards; App.pref reports.deductDebt/reports.hideCards; frontend only. หมายเหตุ: คำขอ "ซ่อนบัตร" ครั้งก่อนผู้ใช้พูดถึงหน้ารายงาน แต่รอบนั้นทำที่แถบยอดหน้ารายการ — รอบนี้เพิ่มที่การ์ดหน้ารายงานด้วย. commit ในเครื่อง ยังไม่ push (รวม 4e4da1e)

## Chat cash advance / interest / fee — 2026-11-30

ApiDrafts.TYPES + CASH_ADVANCE/INTEREST/FEE (DEFAULT_SIDE CASH_ADVANCE=to; INTEREST/FEE ไม่มี default), แปลง INCOME/TRANSFER จากบัตร→CASH_ADVANCE, หมวดใช้ตาม Transactions.RULES; prompt AI อธิบาย. ผู้ใช้ขอไม่ให้ยอดบัตรรวมในรายรับ/สุทธิ/ใช้ได้: ตรวจแล้วโค้ดเดิมไม่รวม (Ledger.ASSET = CASH/BANK/E_WALLET) เทสต์ยืนยัน; เงินที่เบิกจากบัตรเข้าบัญชีสินทรัพย์ยังนับใน "ใช้ได้" ตามจริง — รอผู้ใช้ตัดสินใจว่าจะให้หักหนี้ออกหรือไม่ (ยังไม่ทำ checkbox). 355/355; commit ในเครื่อง ยังไม่ push

## Push 0f32113 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (ISSUE-011 ชำระค่าบัตรผ่านแชต). backup remote ต่างเฉพาะ AiService/ApiDraftService/PageApiGuide; git push main bdc9941→0f32113 SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET. รอผู้ใช้ลอง "จ่ายค่าบัตร" ใน LINE

## ISSUE-011 — 2026-11-30

ชำระค่าบัตรผ่านแชตได้ "ประเภทนี้ไม่ใช้ to_account_id": เพิ่ม CREDIT_PAYMENT ใน ApiDrafts (TYPES/DEFAULT_SIDE/TYPE_LABEL, แปลง EXPENSE/TRANSFER→CREDIT_PAYMENT เมื่อ to เป็นหนี้สิน, ไม่ส่งหมวดเมื่อ rule.category null) + prompt AI + fillGeneralCategory ข้าม. 354/354; commit ในเครื่อง ยังไม่ push. บัญชี 16 ที่ผู้ใช้อ้างอาจยังปิดใช้งาน

## Push 370bd48 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (ป้ายรหัสหน้าบัญชี). backup remote ต่างเฉพาะ PageAccounts.html; git push main a34ca8d→370bd48 SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET

## Master data ID badges — 2026-11-30

ผู้ใช้ขอแสดงเลข ID บัญชีเพื่อใช้ในแชต AI/LINE เมื่อชื่อไม่ผ่าน: PageAccounts.html idBadge() ทุกแท็บ (select-all, title บอกวิธีใช้). frontend only. commit ในเครื่อง ยังไม่ push

## Push 21b28e6 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (ซ่อนบัตรในแถบยอด + docs ba9b514). backup remote ต่างเฉพาะ PageTransactions.html; git push main 0fd9dce→21b28e6 SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET

## Balance strip card toggle — 2026-11-30

ผู้ใช้ขอซ่อนบัตรเครดิต/บัตรกดเงินในแถบยอดแต่ละบัญชี (อยู่หน้ารายการรับ-จ่าย ไม่ใช่หน้ารายงาน). PageTransactions.html: ปุ่ม tx-balances-cards, App.pref('txBalances.cards'), ค่าเริ่มต้นซ่อน, บัญชีที่กรองอยู่แสดงเสมอ. frontend only. commit ในเครื่อง ยังไม่ push

## User acceptance one-time template — 2026-11-30

ผู้ใช้แจ้งแม่แบบรอชำระใช้งานได้ใน LINE. ไม่ต้องขอทดสอบซ้ำ; แม่แบบแผนผ่อน (PLAN) ยังไม่มีผลจากผู้ใช้

## ISSUE-010 closed — 2026-11-30

ผู้ใช้ปิดใช้งาน Accounts รหัส 9 (KTC Visa ซ้ำกับรหัส 4) เองแล้ว ชื่อใช้ได้ใน LINE. ไม่ต้องถามซ้ำ. ข้อสังเกตที่ยังเปิด: ไม่ทราบว่าชื่อ active ซ้ำเกิดได้อย่างไร (โค้ดปกติกัน) — ถ้าพบอีกให้ตรวจการแก้ชีตตรงหรือเส้นทางสร้างบัญชีอื่น

## Push 3fcd6b5 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (ISSUE-010 รอบ 2). backup remote ต่างเฉพาะ LineRichMenu.gs; git push main b30988d→3fcd6b5 SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET. รอผู้ใช้ยืนยัน `บัญชี: KTC Visa` ใน LINE

## ISSUE-010 round 2 — 2026-11-30

ผู้ใช้ได้ "ชื่อบัญชีซ้ำ: KTC Visa" (ตัวเลือกมี KTC Visa 2 ครั้ง). แก้ให้ฟอร์มค้นบัญชีเฉพาะเจ้าของเริ่มต้น/shared และแสดงรหัสเมื่อซ้ำจริง; แม่แบบเติมรหัสเมื่อกำกวม. 353/353; commit ในเครื่อง ยังไม่ push. ถ้ายังซ้ำหลัง push แปลว่าสองบัญชีเป็นของเจ้าของเดียวกัน → ใช้รหัสหรือแก้ชื่อแสดง

## Push 3af1b6d — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง (ISSUE-010). backup remote ต่างเฉพาะ LineRichMenu.gs; git push main 226e219→3af1b6d SHA ตรง; clasp push + pull แยก 42/42 ตรง. ไม่แตะ deployment/DB_TARGET. รอผู้ใช้ยืนยัน `บัญชี: KTC Visa` ใน LINE

## ISSUE-010 — 2026-11-30

ผู้ใช้พิมพ์ `KTC Visa` แล้วไม่พบบัญชี: ชื่อนั้นเป็นชื่อแสดง (Settings) ไม่ใช่ account_name. แก้ LineAccess.resolve ให้รับชื่อแสดง/normalize และ error แสดงตัวเลือก; แม่แบบเติมชื่อแสดง. 351/351 PASS; commit ในเครื่อง ยังไม่ push

## Push 0aeeed3 — 2026-11-30

DONE: ผู้ใช้สั่ง push ทั้งสอง. backup remote ก่อน push ต่างเฉพาะ LineActionService/LineRichMenu/PageLineTemplates ตาม commit. git push origin main 9f9936b→0aeeed3 (รวม a35c124) remote SHA ตรง local (push ใช้เวลานานกว่าปกติแต่สำเร็จ). clasp push HEAD แล้ว pull แยกเทียบ 42/42 ตรง. ไม่แตะ deployment; ไม่ได้ตรวจ DB_TARGET ซ้ำ; รอผู้ใช้ทดสอบ แม่แบบแผนผ่อน/รอชำระ และฟอร์ม รอชำระ ใน LINE จริง

## One-time pending payments — 2026-11-30

ผู้ใช้อนุมัติ: LineRichMenu.gs เพิ่ม ONE_TIME_FORM_HEAD/oneTimeForm_ + dueDate (สิ้นเดือนนี้/สิ้นเดือนหน้า/เดือนหน้า/ISO), ปุ่มในเมนู B และคำสั่ง `รอชำระ`; QuickTemplates รับ ONE_TIME; LineActionService.validate รับ ONE_TIME count 1 + สรุปร่างแยก; PageLineTemplates มีประเภทใหม่. 350/350 PASS. commit รวมกับ plan templates แล้ว แต่ยังไม่ git push/clasp push (รวม a35c124)

## Plan templates — 2026-11-30

ผู้ใช้เลือกแบบ A: QuickTemplates (LineRichMenu.gs) รับ type PLAN, หมวด EXPENSE, installment_count 2–360 หรือ '' ; form() คืนฟอร์ม เพิ่มรายการผ่อน ที่ structured() อ่านอยู่แล้ว; ปุ่ม `ผ่อน: …`. PageLineTemplates.html มีตัวเลือก/ช่องจำนวนงวด. ไม่มี RECURRING/ดอกเบี้ย และไม่มีแบบ B (จ่ายงวด). 349/349 PASS; ยังไม่ commit/push/clasp push; commit a35c124 (docs acceptance) ก็ยังไม่ push

## User acceptance 1edcafb — 2026-11-30

ผู้ใช้แจ้ง "ทดสอบใน LINE แล้ว ใช้งานได้ปกติ" หลัง push 1edcafb. ไม่ต้องขอทดสอบ placeholder/เมนูงบเดือนนี้ซ้ำ; P6-T2 native checklist อื่นยังคงตามเดิม. docs commit นี้ยังไม่ push GitHub

## Push 1edcafb — 2026-11-30

DONE: ผู้ใช้สั่ง push GitHub และ clasp push. backup remote ก่อน push (pull 42 ไฟล์ลงโฟลเดอร์แยก) ต่างจาก local เฉพาะ AiService/LineRichMenu/PageApiGuide ตาม commit. git push origin main 0be4cb5→1edcafb remote SHA ตรง local. clasp push HEAD แล้ว pull แยกเทียบ 42/42 ตรงกัน. ไม่สร้าง/อัปเดต deployment; ไม่ได้ตรวจ DB_TARGET ซ้ำในรอบนี้ (ผู้ใช้ตั้ง TEST ไว้ตามบันทึกก่อนหน้า) และยังไม่ได้ทดสอบบน /dev หรือ LINE จริง

## Rich menu UX — 2026-11-30

ผู้ใช้สั่งทำข้อ 1–2: LineRichMenu.onText ดัก AMOUNT_PLACEHOLDER `[ยอดเงิน]` → result template-amount-missing (ไม่ AI/draft); activeBudgets แสดง MONTHLY เฉพาะเดือนปัจจุบัน + EVENT เดิม. งบ owner ว่างไม่แสดงเป็นการตัดสินใจเดิม (PROJECT_CONTEXT) ไม่ใช่บั๊ก. 348/348 PASS; ยังไม่ commit/push/clasp push รวมงาน review fixes ก่อนหน้า

## Review fixes — 2026-11-30

ผู้ใช้สั่งแก้ผลตรวจ: AiService.gs MAX_TOKENS 4000 + truncated() → AI_OUTPUT_TRUNCATED; LineRichMenu.gs QuickTemplates.read ตรวจ JSON → LINE_TEMPLATES_CORRUPT (ไม่เขียนทับ); PageApiGuide เพิ่มรหัส. ข้อ "ชื่อบัญชีซ้ำข้ามเจ้าของ" ตรวจแล้วเป็นไปไม่ได้ (AccountService ห้ามชื่อ active ซ้ำ) จึงไม่แก้. npm test 347/347. ยังไม่ commit/push/clasp push; รออนุญาตผู้ใช้

## Main merge request — 2026-11-30

DONE18:02: ผู้ใช้สั่งmergeGitHubเข้าmain. fetchแล้วmainเป็นancestorของfeaturebranch ไม่มีremotechangesแยก; fast-forward eb8581b→e1a4e2eและpushorigin/mainสำเร็จ remoteSHAตรงlocal. treeก่อน/หลังตรง b2f91a91cb9dc2a4b0e999f557fb0cac6d4549ea; codeเดิมที่ผ่าน345tests ไม่มีruntimechangeหรือAppsScriptdeployment. ปัจจุบันcheckoutmain/trackingoriginmain; featurebranchยังอยู่. finaldocscommitดูgitlogล่าสุด บันทึกเก่าที่บอกยังไม่mergeเป็นประวัติ ไม่ต้องmergeงานเดิมซ้ำ

## Push request — 2026-11-30

DONE: ผู้ใช้ระบุทั้งAppsScript/GitHub; commit7767f86รวมbaselineAI/Word10ไฟล์และREADMEล่าสุดแล้ว pushorigin/feature/line-rich-menu-enhancement(remoteSHAตรงlocal). clasp pushตอบalreadyuptodateและisolatedpull42/42เท่ากัน. npmtest345PASS. ไม่มีmergemain/forcepush/Productiondeploy. Gitworkingtreeสะอาดหลังfinaldocscommit+push; ข้อความuncommittedbaseline/ไม่มีGitHubpushด้านล่างเป็นประวัติที่ถูกแทนด้วยผลนี้ ไม่ต้องcommitหรือpushซ้ำโดยไม่มีการเปลี่ยนแปลง. exports/clasp/credentialsยังignored; latestcommitดูgitlog

## User acceptance — 2026-11-30 17:55 Asia/Bangkok

ผู้ใช้ตอบ “ตรงแล้ว” หลังคำแนะนำส่งข้อความใหม่ ตรวจร่าง ยืนยันและค้นหาtransactionIDในTEST. ปิดISSUE-008/009ตามรายงานผู้ใช้ (USER_REPORTED) ไม่ต้องถามinput/output/ไฟล์หรือขอทดสอบกรณีนี้ซ้ำ. ไม่มีruntimechangeหรือpushเพิ่มเติมรอบรับผลนี้; ไม่อ้างว่าagentเห็นSheetจริงหรือทดสอบnativeA/B/C/concurrencyครบ. P6-T2รวมยังTESTINGตามchecklistที่เหลือ; ข้อความรอmobileverificationในบันทึกก่อนหน้าเป็นประวัติและถูกแทนด้วยผลนี้

## Current investigation — ISSUE-008

ล่าสุดผู้ใช้ยืนยันว่าได้CONFIRMEDของรายการเก่าทันทีหลังส่งinputใหม่ ไม่ได้กดยืนยัน; ต่อมาแจ้งยืนยันแล้วไม่พบแถว และยืนยันดูTransactionsในTEST/DB_TARGETยังTEST. ไม่ต้องถามinput/output/ไฟล์ซ้ำ. ทำซ้ำในfakeด้วยstaleIDcounterได้; fixcommit4d4cdcf/full345PASS; uploadHEAD42ไฟล์17:51:59/pull42/42ตรงกันแล้ว. ไม่แก้ธุรกรรมหรือcredentials/productiondeployment

Fixที่อยู่ในworkingtree: Database.IdSequence floorMAX(property,SheetPKmax)ภายในlock คงcounterสูงกว่า; journal/auditอ่านเฉพาะPK. ApiDrafts.createตรวจbinding/payloadก่อนappendและreturnเพื่อไม่คืนร่างเก่า. Transaction.insertWithinคืนแถวเดิมได้เฉพาะreplayตรงpayload. confirmedPublicต้องCONFIRMEDและมีTransactions1แถวตรงfinancialfields ก่อนตอบsuccess พร้อมreceiptID/DBtarget. ร่างที่ไม่ตรง/รายการถูกแก้หลังบันทึกให้ตรวจเว็บ ไม่repair/overwrite/recreateเอง. Performancebudgetเพิ่มID-columnread2ครั้งโดยมีเหตุผล ไม่เพิ่มwrites

หลักฐาน: exports/confirm-stale-counter-before.txt(FAILก่อนfix),confirm-save-final-tests.txt(full345PASS),confirm-save-final-line.txt(target14PASS). Backupremote42ไฟล์ exports/confirm-integrity-before,after; ก่อนpushต่างเฉพาะDatabase/ApiDraftService/TransactionService หลังpushequal=true. Next: userส่งข้อความใหม่ ดูPENDING60ก่อนconfirmและค้นหาreceiptIDในTEST; ไม่ใช้cardเก่า. P6-T2 TESTING/nativeacceptanceยังไม่DONE; ไม่ต้องpushpatchเดิมซ้ำหรือเปิดbrowserที่policyเคยหยุดเพื่อยืนยันใหม่ เพราะuserยืนยันTESTแล้วและCLIuploadสำเร็จ

เป้าหมาย: LINE Rich Menu A/B/C + persistent memory; ห้าม deploy/push/แก้ DB จริง/config/credentials

สถานะล่าสุด2026-11-30: Phase0..6-T1 local DONE; P6-T2 TESTING. ผู้ใช้อนุญาตดำเนินการต่อและปรับDB_TARGETเป็นTESTเองแล้ว; agentตรวจUIยืนยันTESTและtest/prodSpreadsheetแยกกัน. PushHEAD42ไฟล์17:14:53,pull42/42ตรงกัน; npm test338/338 (feature18). Branch feature/line-rich-menu-enhancement; runtime a9b0e3a,alias137d7e0; finaldocs commit ดูgitlog. DONE7/8Tasks=87.5% ยังไม่DONErealLINE

ทำแล้ว: A/B/C + CRUD/drafts/recovery/budgetsตามเดิม; เพิ่มaliasรายการที่ใช้ประจำและเพิ่มรายการผ่อนชำระจากOAจริงโดยไม่แก้OAconfig. สร้างremotebackupก่อนpush39main/2gatewayและverifyหลังpush42runtime. ไม่เปลี่ยนpinnedproductiondeployment(ยัง@4),LINEOA,credentialsหรือข้อมูลProduction; ไม่มีGitHubpush. Userเป็นผู้เปลี่ยนDB_TARGET; ห้ามสลับกลับPRODUCTIONเอง

ไฟล์สำคัญ: LineService.gs:onText/onPostback/handleEvent; ChatCommands.gs; ApiDraftService.gs:create/confirmFound/confirmPlan; InstallmentService.gs:PaymentPlanner; BudgetService.gs:Budgets; IntegrationService.gs:ApiClients/IntegrationApi; OperationService.gs:Operation.run

Next action: อ่านmemory/Git แล้วรับผลมือถือ A/B/C/keyboardจากผู้ใช้ (ผู้ใช้เลือกทดสอบมือถือเอง ไม่ต้องพยายามเปิดLINEdesktopซ้ำ). ขณะนี้ถามผลผ่านasyncแล้ว ยังไม่ได้รับคำตอบ. CLIclasp run checkTestDatabaseล้มด้วยNOT_FOUND; browsernativeautomationขัดข้องและยังไม่ได้กดRunตรวจschemaสำเร็จ ห้ามอ้างว่าผ่าน. ถ้าจะรันeditor ให้ยืนยันเลือกcheckTestDatabase ไม่ใช่initializeDatabase/checkDatabase และอย่ารันฟังก์ชันที่เลือกค้างโดยไม่ตรวจ. Commands: npm test; node --test tests/line-rich-menu.test.js; npm run dev

ปัญหาเปิด: ISSUE-001 nativeacceptanceรอผู้ใช้, ISSUE-007automation limitations; ISSUE002..006RESOLVEDสำหรับTESTรอบนี้. Gatewayremoteใช้developmentMode=trueดังนั้นHEADกระทบLINEได้ ต้องตรวจTESTก่อนpushทุกครั้ง. ไม่มีheadermigration. partialconfirmให้retryร่างเดิมห้ามcancel/สร้างซ้ำ; expiredpartialผู้ดูแลตรวจjournal. Wordคู่มือเก่าไม่รวมRichMenuใหม่ ใช้USER_GUIDE.md

Uncommitted baseline10ไฟล์ที่ยังอยู่: AiService.gs, CHANGELOG.md, Code.gs, PageIntegrations.html, README.md, docs/integration-api.md, docs/test-plan.md; untracked AiProfiles.gs, docs/ExpenseManager_System_Guide_TH.docx, tests/ai-profiles.test.js. อย่า reset/ลบ/commitปนโดยไม่ตรวจ นอกนั้นงานLINEใหม่ commitแล้ว. exports/ มีผลtest/QAและสำเนาgit archiveแบบignored; archive ไม่รวม .clasp.json หรือ credentials. ไม่มีงานรอcommitของsessionนี้หลัง finaldocs commit
