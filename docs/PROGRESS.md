# Progress — authoritative current status

Updated: 2026-11-30T17:04:00+07:00

- Current Phase: 6
- Current Task: P6-T2 (external acceptance)
- Task Status: BLOCKED
- เสร็จ: P0..P6-T1 งาน local ทั้งหมด; npm test337/337; feature17; browser CRUD desktop/mobile และ approvals dialog smoke; isolated committed source308/308
- กำลังทำ: ไม่มีงาน local ค้าง
- ยังไม่เริ่ม: P6-T2 real LINE/staging; ไม่มีการข้ามข้อห้าม push/deploy/config/DB จริง
- ติดปัญหา: real LINE/staging acceptance ไม่มี authorization ให้ push/config/DB จริง
- Branch: feature/line-rich-menu-enhancement
- Commit baseline: eb8581b; audit/memory648b0c9; feature/runtime a9b0e3a; final memory commit ดู git log ล่าสุด (ไม่ฝัง hash ของไฟล์ตัวเอง)
- ไฟล์ใหม่/แก้ในงานนี้ commitแล้ว: LineRichMenu.gs, LineActionService.gs, PageLineTemplates.html, tests/line-rich-menu.test.js; LineService, ApiDraftService, InstallmentService, BudgetService, TransactionService, Index, Code(include whitelistเท่านั้น), PageApiGuide, PageApprovals, PageTransactions; memory docs + business-rules/database-schema
- Next: เมื่อเจ้าของสั่งอนุญาต staging push/config/TEST DB อย่างชัดเจน จึงทำ checklist USER_GUIDE และบันทึก TC-LINE-REAL; ก่อนนั้นอ่าน memory/Git และไม่พัฒนาซ้ำ
- Progress: DONE7/8 Tasks =87.5%; local scopeครบ; ไม่ใช่ production readiness100%
- ทดสอบล่าสุด: npm test337PASS/0FAIL; sourceจากgit archive a9b0e3a แยกโฟลเดอร์308PASS/0FAIL (29 tests งาน AI เดิมยังไม่ commit จึงไม่อยู่ใน archive); หลังแก้ labelในPageTransactions รัน HTML+feature21PASS
- Git Status หลังจบ: เหลือ dirty/untracked10ไฟล์ของbaselineตามรายการด้านล่างเท่านั้น งาน LINEนี้ไม่มีไฟล์ค้างนอกcommit; exportsเป็นignored QA artifacts

## Baseline dirty files ก่อนเริ่ม (ไม่ใช่งาน session นี้)

AiService.gs, AiProfiles.gs, CHANGELOG.md, Code.gs, PageIntegrations.html, README.md, docs/integration-api.md, docs/test-plan.md, docs/ExpenseManager_System_Guide_TH.docx, tests/ai-profiles.test.js
