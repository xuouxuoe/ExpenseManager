# Progress — authoritative current status

Updated: 2026-11-30T17:24:00+07:00

- Current Phase: 6
- Current Task: P6-T2 (external acceptance)
- Task Status: IN_PROGRESS
- Current Issue: ISSUE-008/009; reproducedและแก้localแล้ว full345PASS รออัปโหลดแพตช์และผู้ใช้ทดสอบข้อความใหม่
- เสร็จ: P0..P6-T1 งาน local ทั้งหมด; npm test337/337; feature17; browser CRUD desktop/mobile และ approvals dialog smoke; isolated committed source308/308
- กำลังทำ: เตรียมuploadแก้IDfloor/draftbinding/transactionintegrity; ผู้ใช้ยืนยันล่าสุดว่าดูTransactionsในTESTและยังตั้งTESTอยู่. ไม่ใช้browserautomationที่ถูกหยุดในรอบก่อน
- ยังไม่ผ่าน: native LINE acceptance/confirm-cancel/redelivery/real concurrency/real quota; schemaบนGoogleยังไม่มีผลสำเร็จจากเครื่องมือ ห้ามรายงานPASS
- ติดปัญหา: clasp run checkTestDatabase คืนstorage NOT_FOUND; browser automationขัดข้อง (ISSUE-007) ไม่ใช่หลักฐานว่าschemaผิด
- Authorization ล่าสุด: ผู้ใช้สั่งดำเนินการต่อและแจ้งปรับ TEST เองแล้ว; UIอ่านยืนยัน DB_TARGET=TEST และTEST_SPREADSHEET_IDต่างจากSPREADSHEET_ID ไม่เปลี่ยนค่าให้ผู้ใช้
- Branch: feature/line-rich-menu-enhancement
- Commit baseline: eb8581b; feature/runtime a9b0e3a; alias137d7e0; final memory commit ดู git log ล่าสุด (ไม่ฝังhashตัวเอง)
- ไฟล์ใหม่/แก้ในงานนี้ commitแล้ว: LineRichMenu.gs, LineActionService.gs, PageLineTemplates.html, tests/line-rich-menu.test.js; LineService, ApiDraftService, InstallmentService, BudgetService, TransactionService, Index, Code(include whitelistเท่านั้น), PageApiGuide, PageApprovals, PageTransactions; memory docs + business-rules/database-schema
- Next: uploadHEADภายใต้TESTauthorizationเดิมหลังbackupและtests; pullเทียบ; ให้ส่งข้อความใหม่เพื่อใช้requestIDใหม่ ไม่ใช้cardเก่าที่เคยผิด. ถ้าได้COMMIT_INTEGRITYห้ามสร้างแทนหรือแก้ประวัติอัตโนมัติ
- Progress: DONE7/8 Tasks =87.5%; local scopeครบ; ไม่ใช่ production readiness100%
- ทดสอบล่าสุด: ก่อนpush npm test338PASS/0FAIL (feature18 รวมaliasจากOAจริง); pullหลังpush42/42เท่ากัน; pinnedmain deploymentยัง@4เหมือนก่อนpush ไม่มีGitHubpush/productiondeploy
- Diagnosticล่าสุด: full345PASS/0FAIL; stale draft counterก่อนแก้คืนCONFIRMED62สำหรับinput60 ทำซ้ำFAILได้; หลังแก้CASH60สร้างPENDINGใหม่→confirmเขียนแถวจริง→confirmซ้ำไม่เพิ่มแถว ผ่านtargeted14/14; missing/mismatchedtransactionไม่คืนsuccess
- Backup ignored: exports/line-staging-main-before(39ไฟล์), line-staging-gateway-before(2ไฟล์), line-staging-main-after(42ไฟล์); ไม่มีcredentialsในtracked docs
- Git Status หลังจบ: เหลือ dirty/untracked10ไฟล์ของbaselineตามรายการด้านล่างเท่านั้น งาน LINEนี้ไม่มีไฟล์ค้างนอกcommit; exportsเป็นignored QA artifacts

## Baseline dirty files ก่อนเริ่ม (ไม่ใช่งาน session นี้)

AiService.gs, AiProfiles.gs, CHANGELOG.md, Code.gs, PageIntegrations.html, README.md, docs/integration-api.md, docs/test-plan.md, docs/ExpenseManager_System_Guide_TH.docx, tests/ai-profiles.test.js
