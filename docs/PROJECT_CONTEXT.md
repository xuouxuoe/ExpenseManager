# Project context — LINE Rich Menu

## Latest main integration — 2026-11-30 18:02

ผู้ใช้สั่งmergeGitHubmainแล้ว. fast-forwardfeatureเข้าmainและpushorigin/mainสำเร็จ eb8581b→e1a4e2e ไม่มีconflict/forcepush/deletion. localcheckoutmainและremoteSHAตรงกัน; currentdocscommitดูgitlogล่าสุด. Runtimeไม่เปลี่ยน ใช้sourceที่ผ่าน345testsและAppsScript42ไฟล์เดิม ไม่มีdeployment/config/Sheetchange. ข้อความด้านล่างที่ระบุยังไม่mergeเป็นประวัติก่อนคำสั่งนี้

## Latest source publishing — 2026-11-30 17:59

ผู้ใช้ระบุpushทั้งAppsScript/GitHub. รวมงานAI/คู่มือที่เคยค้างเข้า7767f86แล้ว pushorigin/feature/line-rich-menu-enhancementและตรวจremoteSHAตรงlocal. AppsScriptalreadyuptodate/pull42ไฟล์เท่ากัน; npmtest345PASS; ไม่มีProductiondeployment/mergemain. baselineuncommittedในบันทึกเก่าเป็นประวัติ ตอนนี้sourceครบในGitแล้วและไม่มีไฟล์ค้างนอกจากignoredcredentials/clasp/exports

## Latest external verification — 2026-11-30

อัปเดตintegrityfix: commit4d4cdcf/full345PASS อัปโหลดHEAD42ไฟล์17:51:59และpull42/42เท่ากันแล้ว(UserยืนยันTESTปัจจุบัน). IdSequencefloorจากSheet, draftbindingและsavedtransactionverificationก่อนack พร้อมreceiptID/DBtarget. ไม่ได้อ่าน/ซ่อมธุรกรรมเดิมหรือmigrateSheetจริง; ผู้ใช้ต้องส่งข้อความใหม่เพื่อทดสอบหลังfix TC-LINE-REALยังรอผล

ผู้ใช้สั่งดำเนินการขั้นถัดไปและปรับDB_TARGETเป็นTESTเองแล้ว; ตรวจUIได้TESTและtest/prodSpreadsheetแยกกัน. Remotegatewayใช้ExpenseManager library developmentMode=true/version0 จึงต้องระวังว่าHEADกระทบLINEได้. สำรองmain39/gateway2ไฟล์ก่อนpush; clasp pushHEAD42ไฟล์17:14:53 และisolatedpull42/42เท่ากับlocal. Main versioneddeploymentยัง@4 ไม่ได้deployProduction/GitHubpushหรือแก้LINEOA/credentials

OAจริงส่งA `รายการที่ใช้ประจำ`, B `เพิ่มรายการผ่อนชำระ`, C `งบ/ทริป`, D `สรุปเดือนนี้`, E `ยอดเงิน`, F `วิธีใช้`. เพิ่มaliasA/BในLineRichMenu.onText แล้ว ไม่แก้OAconfig; Local338/338ผ่าน. ผู้ใช้เลือกทดสอบLINEบนมือถือเอง ยังไม่มีผลacceptance; schema/concurrencyบนGoogleยังไม่ผ่านverification (ISSUE-007). ข้อความauditlocalด้านล่างเป็นประวัติก่อนรอบpushนี้

ตรวจเมื่อ 2026-11-30 เวลา 16:45 Asia/Bangkok; source baseline main `eb8581b` พร้อมงาน AI ที่ยังไม่ commit อยู่ก่อนเริ่ม ห้ามถือว่า commit นี้แทนโค้ดทั้งหมดใน working tree

## ระบบจริงและขอบเขต audit

Runtime: root `.gs` / `.html`, Google Apps Script V8, Sheets, Vanilla JavaScript, Tailwind, Chart.js, Asia/Bangkok/THB. `Code.gs` เป็น entry point; `Index.html` include หน้า; `Database.gs` จัดการ Sheets/cache; `Config.gs` เป็น canonical schema. อ่านข้อกำหนด AGENTS/CLAUDE, README, เอกสารเดิมใน docs และตรวจโมดูลที่เกี่ยวข้องกับงาน LINE; คู่มือ Word เดิมเป็นเอกสารอ้างอิงของงานก่อนหน้า ไม่ใช่สถานะ implementation นี้

ตารางจริง: Accounts, SubAccounts, Owners, Categories, Transactions, PaymentPlans, PaymentSchedules, Reservations, PaymentAllocations, Settings, AuditLogs, OperationJournal, Budgets, BudgetCategories, BudgetReservations, ApiClients, ApiDrafts. Headers อ้าง `docs/database-schema.md` และ `Config.gs` ห้ามเพิ่มตารางผ่อนซ้ำ

## Architecture และ data flow

### LINE enhancement ที่เพิ่มใน working tree

`LineRichMenu.gs`: LineAccess ตรวจ integration/channel/default owner และ master, QuickTemplates จัดการ config, LineRichMenu router/Flex/pagination/structured parser. `LineActionService.gs`: LineActions validate/summary/insertWithin และ api_* ของแม่แบบ. `PageLineTemplates.html` เป็นหน้าเว็บใหม่; Index nav + Code include whitelist. Code API งาน AI เดิมที่ dirty ก่อนงานนี้ไม่ใช่ส่วนของ feature นี้

```mermaid
flowchart TD
  L[LINE Message / Postback] --> W[LineWebhook: key + allowlist + dedupe]
  W --> R[LineRichMenu ก่อน ChatCommands / AI]
  R -->|เปิดเมนู/เลือก| M[Flex + keyboard prefill + copy fallback]
  M -->|ผู้ใช้แก้แล้วส่งเอง| L
  R -->|แบบฟอร์ม B/C| V[LineActions + validation เดิม]
  R -->|ไม่ใช่คำสั่งใหม่| O[ChatCommands เดิม]
  V --> D[ApiDrafts PENDING TTL24h]
  O -->|คำสั่งอ่าน| Q[ApiReads / ข้อความตอบกลับ]
  O -->|ภาษาธรรมชาติ| AI[AiParser เดิม]
  AI --> D
  D -->|ยืนยัน + token| C[recheck + Operation lock / journal]
  C --> P[PaymentPlanner / Budgets / Transactions]
  D -->|ยกเลิก| X[CANCELLED ไม่มี financial write]
```

เลือก Quick Template ไม่ไปถึง D หรือ AI. เลือกงบสร้างเพียง Cache context TTL6h ผูก client/channel/ID; เมื่อส่งแบบฟอร์ม Backend ใช้ binding ไม่ใช้ชื่อหรือ ID จาก client ลอย ๆ และตรวจ owner/status ซ้ำตอน confirm. เมนูงบแสดง MONTHLY ที่ active เฉพาะเดือนปัจจุบันของ owner (แก้ 2026-11-30: ฟอร์มเติมวันที่วันนี้ งบเดือนอื่นจึงใช้ไม่ได้) และ EVENT ที่ active; งบ owner ว่างไม่รวมเพื่อไม่เปิดข้อมูล shared โดยปริยาย

Settings key `line.quick.<client_id>.<sha256(channel_user_id) 32 chars>`; value `{next_id,items:[{template_id,item_name,transaction_type,account_id,category_id,amount,sort_order,is_active}]}`. จำนวนสูงสุด150, JSON40000ตัวอักษร; ID แม่แบบเป็น local config ID ภายใน namespace ไม่ใช่ PK ของตารางธุรกิจ. ไม่ใส่ userId/key/token ใน log

ApiDrafts.draft_json ชนิดใหม่ `{kind:"LINE_ACTION",action:"PLAN|BUDGET|SPEND",client_id,channel_user_id,budget_kind,input}` ใช้ headers เดิม. `ApiDrafts.confirmLine` ใช้ Operation เดียวสำหรับ revalidation, business write, CONFIRMED; PaymentPlanner.createWithin/Budgets.createWithin รับ ctx จาก lock เดิม. source ของรายจ่าย structured = QUICK_ENTRY; natural AI เดิม = AI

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
