#
## Push รายการค้าง — 2026-12-03

Status: DONE (GitHub push). ผู้ใช้สั่ง push รายการค้าง; git push origin main aeba3f6→98759a1 สำเร็จ ตรวจ remote SHA ตรง local. npm test 385/385 PASS; git diff --check ผ่าน. Apps Script ส่ง b8cba06 แล้วตามบันทึก 46/46 จึงไม่ส่งซ้ำ; ไม่ deploy/แก้ DB/config. ISSUE-014 ยังคง TESTING รอผล LINE จริง. รวม commit บันทึกรอบนี้ในการ push ถัดท้าย.
 Progress — authoritative current status

## แผนรับคืนลูกหนี้รายงวด (R5) — 2026-12-02

Status: TESTING (push ทั้งสองแล้ว: git 79dd9fc→200a65c; clasp ก่อน push ต่างเฉพาะ 7 runtime files ของ 200a65c, หลัง push pull 46/46 เท่ากับ local; ไม่แตะ deployment; ยังไม่ทดสอบ /dev). ผู้ใช้อนุมัติแบบ ก. (ชีต ReceivableSchedules), เงินต้นอย่างเดียว, รายเดือนทุก N เดือน. ไฟล์: Config.gs, ReceivableService.gs (buildPlan/setPlan/cancelPlan/scheduleState, view/list/history/dashboard), ProjectionService.gs, Code.gs (api_setReceivablePlan, api_cancelReceivablePlan), PageReceivables.html (แบ่งงวดตอนให้ยืม, หน้าต่างแผนรับคืน, งวดถัดไป/งวดค้าง/นอกแผนบนการ์ด, ตารางงวดในประวัติ, CSV), PageReports.html, AGENTS.md §7/§7.1, docs/database-schema.md §4.14, business-rules §3.6, AI-USER-GUIDE + build:help, tests/receivables.test.js (+4), tests/database.test.js (20 ชีต). npm test 384/384; preview: ให้ยืม 1,000 แบ่ง 3 งวด, รับคืน 500 → งวด 1 ครบ งวด 2 บางส่วน, ปรับแผน 2 งวดจากยอดค้าง 500, ประวัติแสดงตารางงวด, mobile 375px ไม่มี horizontal scroll, ไม่มี console error

## ย้ายเมนูลูกหนี้ — 2026-12-02

Status: DONE (push ทั้งสอง: git 9aeca6b→75f666d; clasp ก่อน push ต่างเฉพาะ Index.html/AiHelpContent.html, หลัง push pull 46/46 เท่ากับ local; ไม่แตะ deployment). ผู้ใช้สั่งย้ายเมนูลูกหนี้ไว้ข้างแผนชำระ: Index.html เมนูหลัก "ลูกหนี้" ถัดจาก "แผนชำระ" (เอาออกจาก "เพิ่มเติม"), AI-USER-GUIDE + build:help. npm test 380/380; preview desktop ลำดับเมนูถูกและ active ถูก, mobile ไม่มี horizontal scroll

## clasp push receivables + งบทริป/งบแผน — 2026-12-02

ผู้ใช้สั่ง clasp push: สำรองโค้ด Apps Script ก่อน push (44 ไฟล์ ต่างจาก local เฉพาะ 15 runtime files ของ 753eb64/d0db888, appsscript.json เท่ากัน) แล้ว clasp push HEAD 25e5285 สำเร็จ; isolated pull หลัง push 46/46 ไฟล์เท่ากับ local (เพิ่ม ReceivableService.gs, PageReceivables.html). ไม่สร้าง/อัปเดต deployment. ข้อควรระวัง: LINE gateway ใช้ library development HEAD จึงได้โค้ดใหม่ทันที; ต้องตรวจ DB_TARGET=TEST ก่อนทดสอบลูกหนี้บน /dev และห้ามบันทึกลูกหนี้บน Production ก่อน deploy versioned. ยังไม่ได้ทดสอบบน /dev

## Git push receivables + งบทริป/งบแผน — 2026-12-02

ผู้ใช้สั่ง push: commit d0db888 (rename label) แล้ว git push origin main แบบ fast-forward b3f143f→d0db888 (รวม 753eb64 ลูกหนี้) ตรวจ remote SHA ตรง local; ไม่มี force push. ยังไม่ clasp push/deploy จึงยังไม่ได้ทดสอบบน Apps Script /dev

## Rename label งบทริป → งบทริป/งบแผน — 2026-12-02

Status: DONE (local). ผู้ใช้สั่งแก้ข้อความ: หน้าเว็บ (งบใช้จ่าย, รายการ, รายงาน, คู่มือ API), ข้อความ error ของงบ, LINE help และ AI-USER-GUIDE + build:help; ไม่เปลี่ยนชื่อในโค้ด/comment/schema (budget_kind = EVENT เดิม). npm test 380/380; preview หน้า งบใช้จ่าย แสดงข้อความใหม่. ยังไม่ commit/push

## Receivables (ลูกหนี้ / เงินให้ยืม) R1–R3 — 2026-12-02

Status: TESTING (local ผ่าน; ยังไม่ commit/push/clasp push และยังไม่ทดสอบบน Apps Script /dev). ผู้ใช้อนุมัติแบบ ก. (ชีต Debtors + Receivables, Transactions ต่อท้าย receivable_id/debtor_id/debtor_name, ประเภท LEND/COLLECT/WRITE_OFF), ตัดหนี้สูญรับรู้เป็นรายจ่าย, Dashboard แสดงลูกหนี้แยก, ขอบเขต R1–R3 บนเว็บ. npm test 380/380 PASS; browser preview desktop/mobile ผ่าน (ให้ยืม, รับคืน, ประวัติ, กลับรายการ, การ์ด Dashboard, ฟอร์มรายการไม่มีประเภทลูกหนี้, ไม่มี console error, ไม่มี horizontal scroll). ไฟล์: Config.gs, TransactionService.gs, ProjectionService.gs, ReceivableService.gs (ใหม่), Code.gs, Index.html, PageReceivables.html (ใหม่), PageTransactions.html, PageReports.html, docs/AI-USER-GUIDE.md + AiHelpContent.html (generated), AGENTS.md §7/§7.1/§7.3, docs/database-schema.md, docs/business-rules.md, docs/receivables-plan.md, tests/receivables.test.js (ใหม่), tests/database.test.js

## Merge ISSUE-012/013 เข้า main — 2026-12-02

ผู้ใช้สั่ง merge + git push: fetch แล้ว origin/main (94d2274) เป็น ancestor และ main ในเครื่องไม่มี commit แยก → fast-forward main 94d2274→b4ac569 (+commit นี้) แล้ว git push origin main โดยไม่ force. Apps Script /dev = 0150fcc (โค้ดเดียวกัน). branch fix/line-income-from-account-v2 ยังอยู่; fix/line-income-from-account (8c8199d, ฐานเก่า ไม่ได้ push) ยังไม่ลบ รออนุญาต

## ISSUE-013 — 2026-12-02

ผู้ใช้ทดสอบ ISSUE-012 บน /dev ได้ร่างรายรับถูกต้อง แต่การ์ดมีข้อความต้นฉบับซ้ำ (AI ใส่ใน description). แก้ AiService.gs (dropEcho + schema); npm test 369/369; commit 0150fcc บน fix/line-income-from-account-v2; ผู้ใช้สั่ง clasp push: backup ก่อน push ตรง bf0a46f 44/44, หลัง push pull แยก 44/44 ตรง 0150fcc; ยังไม่ git push; ผู้ใช้ยืนยันใน LINE ว่า "ไม่ซ้ำแล้ว" (USER_REPORTED) — ISSUE-012/013 ปิด; ไม่ต้องถามซ้ำ

## ISSUE-012 (LINE รายรับ from_account) — 2026-12-02

ผู้ใช้แจ้ง LINE รายรับที่ระบุ "ออมสิน ... เข้ากรุงไทย" ตอบ "ประเภทนี้ไม่ใช้ from_account_id". แก้ใน ApiDraftService.gs + prompt AiService.gs; npm test 368/368. ผู้ใช้สั่ง commit + clasp push: ทำบน branch fix/line-income-from-account-v2 (ฐาน origin/main 94d2274) — local main เดิมล้าหลัง 30 commits จึงไม่ใช้ commit 8c8199d บน branch fix/line-income-from-account (ล้าสมัย ไม่ได้ push). clasp push แล้ว pull แยก 44/44 ตรงกับ bf0a46f; ยังไม่ git push GitHub. ผู้ใช้ยืนยันใน LINE ว่า "ไม่ซ้ำแล้ว" (USER_REPORTED) — ISSUE-012/013 ปิด; ไม่ต้องถามซ้ำซ้ำ; ไม่ deploy/ไม่แตะ DB_TARGET

## Push 095a897 (AI Help) — 2026-12-02

Status: DONE (push). ผู้ใช้สั่ง push งานค้างทั้ง GitHub + Apps Script; รายการ "Push pending changes — BLOCKED" ด้านล่างถูกแทนที่แล้ว. commit 095a897 (AI Help ทั้งชุด); git push main f0ddfe6→095a897 SHA ตรง; clasp push + pull แยก 44/44 ตรงกับ commit. ไม่แตะ deployment/DB_TARGET. AI Help: browser smoke ผ่าน (เปิด modal, คัดลอกสำเร็จ, ไม่มี console error/id ซ้ำ) แต่ยังไม่ได้ทดสอบบน /dev และยังไม่มีผลผู้ใช้

## Push pending changes — 2026-12-02

Status: BLOCKED. ผู้ใช้อนุญาต push งานค้างแล้ว (แทนข้อห้าม push ของงานก่อนหน้า). ตรวจ main/origin main ในเครื่องเท่ากัน; งาน AI Help ยังไม่ commit. npm run build ผ่าน; npm test 366 PASS/1 FAIL จาก 367; git diff --check ผ่าน. git add ถูกปฏิเสธสิทธิ์สร้าง .git/index.lock; git fetch ถูกปฏิเสธเขียน FETCH_HEAD; git ls-remote ล้มเหลว getaddrinfo() thread failed to start. ยังไม่ commit/push GitHub หรือ Apps Script; ไม่ deploy. งาน AI Help คง TESTING และยังรอ browser acceptance.

## One-Click AI Help Assistant — 2026-12-02

Status: TESTING. เขียนคู่มือจาก source และเพิ่ม modal สอบถาม AI + static prompt จาก docs/AI-USER-GUIDE.md พร้อม build/freshness/security/clipboard tests แล้ว; รอผล local browser/full regression. no AI API/no real data/no commit/push/deploy. รายละเอียด: DEVELOPMENT-LOG.md.

## Navigation dropdown — 2026-12-02

Status: DONE (local UI). รวม 4 หน้าใต้ปุ่มเพิ่มเติมใน Index/Scripts/Styles. Browser preview ผ่าน: เปิด/ปิด เลือกทุกหน้า active state กลับเมนูหลัก คลิกภายนอก ArrowDown/Escape และ 375px ไม่มีเมนูถูกตัด; console error 0. npm test 358/359; dev-server reload test ติด Preview request failed: EACCES (environment). ไม่แก้ backend/ข้อมูล; ยังไม่ push/deploy หรือทดสอบ /dev.

Updated: 2026-12-02T11:00:00+07:00

- Current Phase: 6
- Current Task: P6-T2 (external acceptance)
- Task Status: TESTING
- ISSUE-014 หมวดเงินเดือน 2026-12-03: TESTING; commit b8cba06 + clasp push (pull แยก 46/46 ตรง); git push แล้ว 2026-12-03; รอผู้ใช้ทดสอบ LINE
- Reserved breakdown (บัญชี × แผน) 2026-12-02: DONE; push c3907a3 GitHub + Apps Script HEAD (HEAD มี Index/Scripts/Styles.html ที่ยังไม่ commit ติดไป ผู้ใช้ให้คงไว้); รอผู้ใช้ยืนยัน
- แม่แบบรอชำระ (ONE_TIME) ใน LINE จริง: ผู้ใช้แจ้งใช้งานได้ 2026-11-30 (USER_REPORTED); แม่แบบแผนผ่อนยังไม่มีรายงาน
- ISSUE-010 CLOSED 2026-11-30: ผู้ใช้ปิดบัญชีรหัส 9 ที่ชื่อซ้ำ แล้ว `บัญชี: KTC Visa` ใช้ได้ (USER_REPORTED)
- Push 3fcd6b5 2026-11-30: DONE GitHub + Apps Script HEAD (42/42); ISSUE-010 รอบ 2 รอผู้ใช้ยืนยัน
- ISSUE-010 รอบ 2 (ชื่อแสดงซ้ำ) 2026-11-30: RESOLVED local 353/353; commit ในเครื่อง รอ push/ผู้ใช้ยืนยัน
- Push 3af1b6d 2026-11-30: DONE GitHub + Apps Script HEAD (42/42); ISSUE-010 รอผู้ใช้ยืนยันใน LINE
- ISSUE-010 (ชื่อแสดงบัญชีในฟอร์ม LINE) 2026-11-30: RESOLVED local 351/351; รอ push และผู้ใช้ยืนยัน
- Push 0aeeed3 2026-11-30: DONE GitHub main (SHA ตรง) + Apps Script HEAD (pull 42/42 ตรง); รอทดสอบ LINE จริง
- One-time pending payments 2026-11-30: DONE local (ฟอร์ม+แม่แบบ ONE_TIME); npm test 350/350 + preview; commit รวมกับ plan templates; ยังไม่ push/LINE จริง
- Plan templates 2026-11-30: DONE local (แบบ A); npm test 349/349 + preview; ยังไม่ commit/push/LINE จริง
- LINE acceptance หลัง 1edcafb: ผู้ใช้แจ้งใช้งานได้ปกติ (USER_REPORTED 2026-11-30)
- Push 1edcafb 2026-11-30: DONE GitHub main (SHA ตรง) + Apps Script HEAD (pull 42/42 ตรง); ยังไม่ทดสอบ /dev/LINE จริง
- Rich menu UX 2026-11-30: DONE local ([ยอดเงิน] ไม่เรียก AI + งบรายเดือนเฉพาะเดือนนี้); npm test 348/348; ยังไม่ commit/push
- Review fixes 2026-11-30: DONE local (AI token budget/truncation + corrupt LINE templates); npm test 347/347; ยังไม่ push Apps Script/GitHub
- Merge task: DONE; ผู้ใช้สั่งรวมfeature/line-rich-menu-enhancementเข้าGitHubmain. fast-forward eb8581b→e1a4e2eและpushorigin/mainสำเร็จ remoteSHAตรงlocal; treeก่อน/หลังmergeเหมือนกัน b2f91a91cb9dc2a4b0e999f557fb0cac6d4549ea. ไม่แก้AppsScript/Productiondeployment
- Push task: DONE; ผู้ใช้ระบุทั้งAppsScript/GitHub. รวมbaselineAI/Word10ไฟล์ในcommit7767f86แล้วและpushorigin/feature/line-rich-menu-enhancement; remoteSHAตรงlocal. AppsScriptalreadyuptodateและisolatedpull42/42ตรงกัน ไม่มีmergemain/Productiondeploy
- Current Issue: ISSUE-008/009 CLOSED หลังผู้ใช้แจ้งผลทดสอบหลังpatchว่า “ตรงแล้ว” (USER_REPORTED); fix4d4cdcf/pushHEAD42ไฟล์17:51:59/pull42ตรงกัน
- เสร็จ: P0..P6-T1 งาน local ทั้งหมด; npm test337/337; feature17; browser CRUD desktop/mobile และ approvals dialog smoke; isolated committed source308/308
- กำลังทำ: บันทึกuseracceptanceของกรณีConfirm/Sheet; กรณีนี้ผ่านตามรายงานผู้ใช้ ไม่ได้ทดสอบfinancialwriteเพิ่มโดยagent
- ยังไม่ผ่าน: native LINE acceptance/confirm-cancel/redelivery/real concurrency/real quota; schemaบนGoogleยังไม่มีผลสำเร็จจากเครื่องมือ ห้ามรายงานPASS
- ติดปัญหา: clasp run checkTestDatabase คืนstorage NOT_FOUND; browser automationขัดข้อง (ISSUE-007) ไม่ใช่หลักฐานว่าschemaผิด
- Authorization ล่าสุด: ผู้ใช้สั่งดำเนินการต่อและแจ้งปรับ TEST เองแล้ว; UIอ่านยืนยัน DB_TARGET=TEST และTEST_SPREADSHEET_IDต่างจากSPREADSHEET_ID ไม่เปลี่ยนค่าให้ผู้ใช้
- Branch ปัจจุบัน: main (tracking origin/main); feature/line-rich-menu-enhancementยังเก็บไว้ ไม่ลบbranch
- Commit baseline: eb8581b; featurea9b0e3a; alias137d7e0; integrityfix4d4cdcf; final memory commitดูgitlogล่าสุด
- ไฟล์ใหม่/แก้ในงานนี้ commitแล้ว: LineRichMenu.gs, LineActionService.gs, PageLineTemplates.html, tests/line-rich-menu.test.js; LineService, ApiDraftService, InstallmentService, BudgetService, TransactionService, Index, Code(include whitelistเท่านั้น), PageApiGuide, PageApprovals, PageTransactions; memory docs + business-rules/database-schema
- Next: ไม่ต้องขอให้ทดสอบISSUE-008/009ซ้ำโดยไม่มีอาการใหม่; P6-T2ยังเหลือacceptanceของA/B/Cทั้งหมด/realconcurrency/redelivery/quota/schemaตามchecklist. ไม่ถือว่าคำยืนยันกรณีนี้แปลว่าproductionreleaseผ่านทั้งหมด
- Progress: DONE7/8 Tasks =87.5%; local scopeครบ; ไม่ใช่ production readiness100%
- ทดสอบล่าสุด: npm test345PASS/0FAIL (exports/push-latest-tests.txt); AppsScriptpull42/42เท่ากัน (exports/push-both-final-verify); GitHubfeaturebranchตรงlocalHEADหลังpush. ไม่มีProductiondeploy
- Diagnosticล่าสุด: full345PASS/0FAIL; stale draft counterก่อนแก้คืนCONFIRMED62สำหรับinput60 ทำซ้ำFAILได้; หลังแก้CASH60สร้างPENDINGใหม่→confirmเขียนแถวจริง→confirmซ้ำไม่เพิ่มแถว ผ่านtargeted14/14; missing/mismatchedtransactionไม่คืนsuccess
- Backup ignored: exports/line-staging-main-before(39ไฟล์), line-staging-gateway-before(2ไฟล์), line-staging-main-after(42ไฟล์); ไม่มีcredentialsในtracked docs
- Fixbackup/verification ignored: exports/confirm-integrity-before/after42ไฟล์; diffก่อนpushมีเฉพาะDatabase.gs,ApiDraftService.gs,TransactionService.gs; หลังpushequal=true ไม่มีmissing/extra/changed. ไม่มีGoogleSheettransactionwriteหรือmigrationโดยagent
- Git Status หลังจบpush: tracked/untrackedที่ไม่ignoredไม่มีค้าง; baseline10ไฟล์ด้านล่างcommitรวมแล้วใน7767f86ตามคำขอผู้ใช้. exports/credentials/clasp configยังignored. finalmemorycommitดูgitlogล่าสุด

## Historical baseline dirty files (commitแล้วใน7767f86)

AiService.gs, AiProfiles.gs, CHANGELOG.md, Code.gs, PageIntegrations.html, README.md, docs/integration-api.md, docs/test-plan.md, docs/ExpenseManager_System_Guide_TH.docx, tests/ai-profiles.test.js
