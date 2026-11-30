# Handover

เป้าหมาย: LINE Rich Menu A/B/C + persistent memory; ห้าม deploy/push/แก้ DB จริง/config/credentials

สถานะ: Phase0 audit DONE; Phase1 P1-T1 IN_PROGRESS. อ่าน PROGRESS, REQUIREMENTS, IMPLEMENTATION_PLAN, ISSUES, DECISIONS ก่อนทำงานต่อ. Branch feature/line-rich-menu-enhancement; baseline commit eb8581b; baseline dirty งาน AI ต้องรักษา (ดู PROGRESS)

ทำแล้ว: ตรวจ actual handlers/schema/reusable draft/plans/budgets; LINE official refs; npm test320/320. เอกสารใหม่ยังไม่ได้ commit. อย่าพัฒนาระบบผ่อน/Sheet ซ้ำ อย่าใช้ RECURRING เป็น template อย่าใช้ HTML dropdown ในแชต

ไฟล์สำคัญ: LineService.gs:onText/onPostback/handleEvent; ChatCommands.gs; ApiDraftService.gs:create/confirmFound/confirmPlan; InstallmentService.gs:PaymentPlanner; BudgetService.gs:Budgets; IntegrationService.gs:ApiClients/IntegrationApi; OperationService.gs:Operation.run

Next action: implement router/builders + Settings template CRUD, structured B/C using ApiDrafts then add tests. อ่าน PROGRESS/HANDOVER และ git status ก่อนเริ่มแต่ละ task. Commands: npm test; node --test tests/line-webhook.test.js; npm run dev (local only)

ปัญหาเปิด: ISSUE-001 physical LINE/staging NOT_RUN; schema/header migration ไม่จำเป็นตาม ADR-001. Uncommitted: memory docs/AGENTS + baseline dirty list. ต้องอัปเดตเอกสารตามผลจริงก่อนจบ session
