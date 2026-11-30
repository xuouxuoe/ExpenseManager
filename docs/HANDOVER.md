# Handover

เป้าหมาย: LINE Rich Menu A/B/C + persistent memory; ห้าม deploy/push/แก้ DB จริง/config/credentials

สถานะ: Phase0..6-T1 local DONE; Current Task P6-T2 BLOCKED (real LINE/staging ยังไม่ได้อนุญาต push/config/DB). DONE7/8 Tasks=87.5%; local337/337 (feature17), isolated git archive308/308, browserCRUD desktop/mobile+approvals dialog ผ่าน. อ่าน PROGRESS, REQUIREMENTS, IMPLEMENTATION_PLAN, ISSUES, DECISIONS ก่อนทำงานต่อ. Branch feature/line-rich-menu-enhancement; baseline eb8581b; audit648b0c9; runtime a9b0e3a; finaldocs commit ดู git log ล่าสุด

ทำแล้ว: deterministic A/B/C + Settings scoped template CRUD/UI, rule-based forms, ApiDrafts LINE_ACTION, atomic confirm/recovery, monthly/event integration, official refs, user guide/release checklist. อย่าพัฒนาระบบผ่อน/Sheet ซ้ำ อย่าใช้ RECURRING เป็น template อย่าใช้ HTML dropdown ในแชต. ไม่มี push/deploy/DB/config/credentials จริง

ไฟล์สำคัญ: LineService.gs:onText/onPostback/handleEvent; ChatCommands.gs; ApiDraftService.gs:create/confirmFound/confirmPlan; InstallmentService.gs:PaymentPlanner; BudgetService.gs:Budgets; IntegrationService.gs:ApiClients/IntegrationApi; OperationService.gs:Operation.run

Next action: อ่าน memory+git status; เมื่องานรอบถัดไปมีคำสั่งอนุญาต staging ค่อยทำ USER_GUIDE release checklist/TC-LINE-REAL แล้วอัปเดตเอกสารตามผลจริง. ห้าม deploy production หรือ push โดยอนุมาน. Commands: npm test; node --test tests/line-rich-menu.test.js; npm run dev (local only). Node failure injection ไม่ใช่ Google concurrency guarantee; ไม่ต้องพัฒนา A/B/C ซ้ำ

ปัญหาเปิด: ISSUE-001 physical LINE/staging NOT_RUN; ISSUE002..004 RESOLVED. schema/header migration ไม่จำเป็น. ถ้าเริ่มconfirmแล้วเกิดpartialwrite ต้อง retryร่างเดิม ห้ามcancel/สร้างซ้ำ; expiredpartialต้องผู้ดูแลตรวจjournal. ใหม่: LineRichMenu.gs/LineActionService.gs/PageLineTemplates.html/tests/line-rich-menu.test.js; core filesและdocsตามPROGRESS. Code.gs commitเฉพาะ include whitelist ไม่รวม api_testAiSettings งานเดิม. Wordคู่มือเก่าไม่รวม Rich Menu ใหม่นี้ ใช้ USER_GUIDE.md สำหรับ feature ล่าสุด

Uncommitted baseline10ไฟล์ที่ยังอยู่: AiService.gs, CHANGELOG.md, Code.gs, PageIntegrations.html, README.md, docs/integration-api.md, docs/test-plan.md; untracked AiProfiles.gs, docs/ExpenseManager_System_Guide_TH.docx, tests/ai-profiles.test.js. อย่า reset/ลบ/commitปนโดยไม่ตรวจ นอกนั้นงานLINEใหม่ commitแล้ว. exports/ มีผลtest/QAและสำเนาgit archiveแบบignored; archive ไม่รวม .clasp.json หรือ credentials. ไม่มีงานรอcommitของsessionนี้หลัง finaldocs commit
