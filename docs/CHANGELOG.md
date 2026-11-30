# LINE enhancement changelog

## 2026-11-30 — Phase 1–5 / P1-T1..P5-T1

- LineRichMenu.gs: LineAccess, QuickTemplates Settings CRUD, LineRichMenu router/Flex/pages/prefill/context/structured forms; no AI สำหรับ menu/postback/forms/ข้อความยืนยันยกเลิกเปล่า
- LineActionService.gs: scoped LINE_ACTION validation/public preview/writeWithin + template web APIs; source QUICK_ENTRY สำหรับ structured expenses
- LineService.gs:onText/onPostback ต่อ router ก่อนAI; ApiDraftService.gs:create/toPublic/confirmLine/cancelFound/webRow รองรับ action และ lock/recovery/ownership
- InstallmentService.gs: extract PaymentPlanner.createWithin โดยใช้ logicเดิม; BudgetService.gs: previewCreate/createWithin และ explicit monthly spend; TransactionService.gs: internal allowMonthlyBudget + month/category checks คงAPIเดิม
- PageLineTemplates.html + Index/Code whitelist: หน้าCRUD; PageApprovals: kindBUDGET และแก้ App.confirm helper; PageApiGuide: DRAFT_RECOVERY_REQUIRED
- tests/line-rich-menu.test.js:17 cases; full337PASS; local Chrome CRUD desktop/mobilePASS; real LINE/GoogleNOT_RUN
- docs/business-rules.md/database-schema.md: อธิบาย monthly linkใหม่ ไม่มีheadermigration; memory + userguide + release/rollback updates

## 2026-11-30 — Phase 0 / P0-T1

- เพิ่ม project memory docs และข้อกำหนดรับช่วงใน AGENTS.md
- ตรวจ LineWebhook, ChatCommands, ApiDrafts, PaymentPlanner, Budgets, IntegrationApi, Database, AI profiles, schema และเอกสารเดิมที่เกี่ยวข้อง
- Baseline local tests: 320 PASS; ยังไม่แก้ runtime ใน Task นี้
