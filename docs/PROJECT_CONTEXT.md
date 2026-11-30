# Project context — LINE Rich Menu

ตรวจเมื่อ 2026-11-30 เวลา 16:45 Asia/Bangkok; source baseline main `eb8581b` พร้อมงาน AI ที่ยังไม่ commit อยู่ก่อนเริ่ม ห้ามถือว่า commit นี้แทนโค้ดทั้งหมดใน working tree

## ระบบจริงและขอบเขต audit

Runtime: root `.gs` / `.html`, Google Apps Script V8, Sheets, Vanilla JavaScript, Tailwind, Chart.js, Asia/Bangkok/THB. `Code.gs` เป็น entry point; `Index.html` include หน้า; `Database.gs` จัดการ Sheets/cache; `Config.gs` เป็น canonical schema. อ่านข้อกำหนด AGENTS/CLAUDE, README, เอกสารเดิมใน docs และตรวจโมดูลที่เกี่ยวข้องกับงาน LINE; คู่มือ Word เดิมเป็นเอกสารอ้างอิงของงานก่อนหน้า ไม่ใช่สถานะ implementation นี้

ตารางจริง: Accounts, SubAccounts, Owners, Categories, Transactions, PaymentPlans, PaymentSchedules, Reservations, PaymentAllocations, Settings, AuditLogs, OperationJournal, Budgets, BudgetCategories, BudgetReservations, ApiClients, ApiDrafts. Headers อ้าง `docs/database-schema.md` และ `Config.gs` ห้ามเพิ่มตารางผ่อนซ้ำ

## Architecture และ data flow

Web browser → google.script.run → `Code.gs:handleApi_` → Auth → service → Operation.run/LockService → Database → Sheets. API ภายนอก: gateway → `doPost` → `IntegrationApi`/`LineWebhook`/Telegram. GitHub เป็น source of truth สำหรับ source; working tree ยังมีงานไม่ commit ต้องตรวจ diff ก่อนทุกครั้ง

LINE: webhook URL key → `IntegrationService.gs:ApiClients.authenticate` → WRITE guard/actor allowlist → `LineService.gs:handleEvent` → LINE channel allowlist + personal chat + event dedupe → message/postback แยกกัน → command router → AI เฉพาะภาษาธรรมชาติ → draft → Flex preview → confirm/cancel postback

AI: `AiService.gs:AiParser` อ่าน masters/prompt/schema → `AiProfiles.gs` เลือก provider ตามลำดับ/โควตา/reset ต่อ profile → normalize → Backend ตรวจข้อมูลอีกครั้ง. Script Properties เก็บ provider/secret/usage; ไม่ใช่ Settings Sheet. เมนู/แบบฟอร์ม structured ต้องไม่เข้า AI

Draft: `ApiDraftService.gs:ApiDrafts.create` resolve ชื่อ → ID, validate → OperationJournal → ApiDrafts(PENDING, token hash, TTL 24h). confirm ตรวจ client/channel/token/status/expiry → validate master ใหม่ → Transactions หรือ PaymentPlanner → CONFIRMED. cancel ไม่สร้างธุรกรรม. หน้าเว็บรอยืนยันใช้ ApiDrafts เช่นกัน

PaymentPlanner ใน `InstallmentService.gs` มี preview/create, สตางค์, เดือนข้ามปี, clamp due day, INSTALLMENT/ONE_TIME/RECURRING; ใช้ต่อโดยไม่สร้างระบบใหม่. `BudgetService.gs:Budgets` มี MONTHLY ตามหมวด/เดือน และ EVENT ตาม Budget ID/ช่วงวันที่; EVENT spending ไม่รวมใน MONTHLY เดิม. `ProjectionService.gs` เติมชื่อจาก ID

## ฟังก์ชันที่ต้องรักษาและนำกลับใช้

ChatCommands: สรุป/ยอดเงิน/ล่าสุด/งบ/หนี้/วิธีใช้, Telegram และ LINE. ApiDrafts confirm/cancel, idempotency, PaymentPlanner preview/create, Transactions.validate/insertWithin, Budgets.save/saveEvent/list/listEvents, Projection, Ledger, Dashboard/report และ AI profiles ต้อง regression. ไม่พบคำสั่ง Undo แชตเฉพาะใน router ที่ตรวจ; ธุรกรรมเดิมมี reversal ห้ามเพิ่มคำอ้างว่ามี Undo แชตแล้ว

## ข้อจำกัด

Apps Script doPost อ่าน X-Line-Signature ไม่ได้; ระบบเดิมใช้ key + allowlist ไม่ควรอ้างว่าตรวจ signature แล้ว. Cache webhook dedupe 6h เป็น best effort; การเขียนจริงใช้ durable OperationJournal/idempotency. Owner ของ integration ใช้ default_owner_id; new LINE flows ต้องตรวจเจ้าของบัญชี/งบทุกครั้ง ไม่เผยข้อมูลเจ้าของอื่น

การตรวจครั้งนี้ทำใน local fake Apps Script เท่านั้น ไม่ได้ตรวจข้อมูลจริง/Production deployment หรือ LINE client จริง และไม่ได้ pull ทับ repo. งานก่อนหน้าเคย push HEAD แต่ไม่ใช่หลักฐานว่า production deployment ใช้โค้ดนี้

## เอกสาร LINE ทางการ ตรวจ 2026-11-30

- [Postback action](https://developers.line.biz/en/reference/messaging-api/nojs/#postback-action): data/fillInText ไม่เกิน 300 ตัวอักษร; openKeyboard/fillInText iOS/Android 12.6.0+; newline ได้
- [Quick reply](https://developers.line.biz/en/docs/messaging-api/using-quick-reply/): สูงสุด 13 ปุ่ม รองรับมือถือ
- [Flex messages](https://developers.line.biz/en/docs/messaging-api/using-flex-messages/): ใช้ bubble/page ปุ่มแทน HTML dropdown; ต้องมี copy-text fallback สำหรับ client ที่ไม่เติมช่องพิมพ์
