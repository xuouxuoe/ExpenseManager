# Handover

เป้าหมาย: LINE Rich Menu A/B/C + persistent memory; ห้าม deploy/push/แก้ DB จริง/config/credentials

สถานะ: Phase0..5 local DONE; Phase6 P6-T1 release documentation IN_PROGRESS. npm test337/337 (feature17) และ local browser CRUD/mobile+desktop/approvals dialog ผ่าน. อ่าน PROGRESS, REQUIREMENTS, IMPLEMENTATION_PLAN, ISSUES, DECISIONS ก่อนทำงานต่อ. Branch feature/line-rich-menu-enhancement; baseline commit eb8581b; audit commit648b0c9; baseline dirty งาน AI ต้องรักษา (ดู PROGRESS)

ทำแล้ว: deterministic A/B/C + Settings scoped template CRUD/UI, rule-based forms, ApiDrafts LINE_ACTION, atomic confirm/recovery, monthly/event integration, official refs, user guide/release checklist. อย่าพัฒนาระบบผ่อน/Sheet ซ้ำ อย่าใช้ RECURRING เป็น template อย่าใช้ HTML dropdown ในแชต. ไม่มี push/deploy/DB/config/credentials จริง

ไฟล์สำคัญ: LineService.gs:onText/onPostback/handleEvent; ChatCommands.gs; ApiDraftService.gs:create/confirmFound/confirmPlan; InstallmentService.gs:PaymentPlanner; BudgetService.gs:Budgets; IntegrationService.gs:ApiClients/IntegrationApi; OperationService.gs:Operation.run

Next action: ตรวจ scoped Git diff/commit แล้ว final docs; จากนั้นรอ authorization สำหรับ staging acceptance ตาม USER_GUIDE ห้าม push โดยอนุมาน. Commands: npm test; node --test tests/line-rich-menu.test.js; npm run dev (local only). TC-LINE-REAL ยัง NOT_RUN; Node failure injection ไม่ใช่ Google concurrency guarantee

ปัญหาเปิด: ISSUE-001 physical LINE/staging NOT_RUN; ISSUE002..004 RESOLVED. schema/header migration ไม่จำเป็น. ถ้าเริ่มconfirmแล้วเกิดpartialwrite ต้อง retryร่างเดิม ห้ามcancel/สร้างซ้ำ; expiredpartialต้องผู้ดูแลตรวจjournal. ใหม่: LineRichMenu.gs/LineActionService.gs/PageLineTemplates.html/tests/line-rich-menu.test.js; core filesและdocsตามPROGRESS. Code.gs stageเฉพาะ include whitelist ไม่รวม api_testAiSettings งานเดิม. Wordคู่มือเก่าไม่รวม Rich Menu ใหม่นี้ ใช้ USER_GUIDE.md สำหรับ feature ล่าสุด
