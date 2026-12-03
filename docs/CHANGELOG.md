#
## GitHub push รายการค้าง — 2026-12-03

ตรวจ regression npm test 385/385 PASS; git diff --check ผ่าน. Push b8cba06 + 98759a1 ขึ้น origin/main แล้วและ remote SHA ตรง local. Apps Script ส่งแล้วตามบันทึกเดิม ไม่ส่งซ้ำ; LINE จริงยัง NOT_RUN ในรอบนี้. หลักฐาน local: exports/push-pending-20261203-tests.txt (ignored).
 LINE enhancement changelog

## 2026-12-03 — ISSUE-014 หมวดเงินเดือน

- AI ใช้หมวด "เงินเดือน" เฉพาะเมื่อข้อความ/ชื่อรายการระบุเงินเดือน รายรับอื่นไปหมวดทั่วไป; npm test 385/385; commit b8cba06 + clasp push (ยังไม่ git push)

## 2026-12-02 — Receivables (ลูกหนี้ / เงินให้ยืม) R1–R3

- เพิ่มโมดูลลูกหนี้: ชีต Debtors/Receivables, ประเภท LEND/COLLECT/WRITE_OFF, หน้า "ลูกหนี้ / เงินให้ยืม", การ์ดลูกหนี้คงค้างใน Dashboard, อายุหนี้, CSV; npm test 380/380; ยังไม่ push/deploy

## 2026-12-02 — แผนรับคืนลูกหนี้รายงวด (R5)

- ชีต ReceivableSchedules, แบ่งงวดตอนให้ยืม/ปรับแผนจากยอดค้าง, ตัดยอดรับคืนแบบงวดเก่าก่อน, งวดถัดไป/งวดค้างบนการ์ดและ Dashboard; npm test 384/384; ยังไม่ push

## Merge ISSUE-012/013 เข้า main — 2026-12-02

ผู้ใช้สั่ง merge + git push: fetch แล้ว origin/main (94d2274) เป็น ancestor และ main ในเครื่องไม่มี commit แยก → fast-forward main 94d2274→b4ac569 (+commit นี้) แล้ว git push origin main โดยไม่ force. Apps Script /dev = 0150fcc (โค้ดเดียวกัน). branch fix/line-income-from-account-v2 ยังอยู่; fix/line-income-from-account (8c8199d, ฐานเก่า ไม่ได้ push) ยังไม่ลบ รออนุญาต

## 2026-12-02 — AI description echo (ISSUE-013)

- ตัด description/note ที่ AI คัดลอกจากข้อความผู้ใช้/ชื่อรายการ; npm test 369/369; clasp push /dev แล้ว pull แยก 44/44 ตรงกับ 0150fcc

## 2026-12-02 — fix LINE INCOME from_account (ISSUE-012)

- ร่างจากแชต/API ตัดบัญชีต้นทางของรายรับที่ AI ใส่มา (ธนาคารของผู้จ่าย) แทนการปฏิเสธ; prompt AI ระบุกฎ; npm test 368/368; clasp push (/dev) ตามคำสั่งผู้ใช้ และ pull แยก 44/44 ตรงกับ commit bf0a46f; ยังไม่ git push; ไม่ deploy

## 2026-12-02 — AI Help / pending push verification

- เตรียมเมนูสอบถาม AI และ public guide แบบคัดลอกทั้งฉบับ, generated runtime HTML และ tests; build/freshness ผ่าน, regression 366/367. Browser acceptance ยังรอ. ผู้ใช้อนุญาต push แล้ว แต่ติดสิทธิ์ Git metadata และ remote connectivity; ยังไม่ commit/push/deploy.

## 2026-12-02 — navigation dropdown

- รวมเชื่อมต่อภายนอก แม่แบบ LINE คู่มือเชื่อมต่อ และคู่มือ API ใต้ปุ่มเพิ่มเติม; active state, keyboard, outside click และ panel ไม่ถูกตัดบนจอเล็ก. แก้ Index/Scripts/Styles เท่านั้นใน runtime; local only. Preview ผ่าน; full tests 358/359 (dev-server reload ติด EACCES).

## 2026-12-02 — reserved breakdown by account × plan

- ReportService.reservedBreakdown + Budgets.accountHoldsByBudget; หน้ารายงานกางดูเงินกันไว้รายแผน/งบทริปต่อบัญชี; 359/359 PASS; local only

## 2026-11-30 — ISSUE-010 round 2

- LineAccess.ownAccount (owner/shared scope) ใช้ในฟอร์มผ่อน/รอชำระ/ใช้เงินงบ; options แสดง (รหัส N) เมื่อชื่อซ้ำ; template form fallback เป็นรหัส; 353/353 PASS

## 2026-11-30 — ISSUE-010 account display names in LINE forms

- LineAccess.resolve รับ display name + normalize + error พร้อมตัวเลือก; template form ใช้ display name; 351/351 PASS

## 2026-11-30 — one-time pending payments

- oneTimeForm_/dueDate shortcuts ใน LineRichMenu; LineActions.validate รับ ONE_TIME 1 งวด; toPublic สรุปแบบรอชำระ; หน้าแม่แบบเพิ่มประเภท; 350/350 PASS; local only

## 2026-11-30 — plan templates

- QuickTemplates รองรับ transaction_type PLAN + installment_count; form() เติม PLAN_FORM; หน้าเว็บมีตัวเลือก/ช่องงวด; 349/349 PASS; local only

## 2026-11-30 — rich menu UX (placeholder / current-month budgets)

- [ยอดเงิน] ที่ยังไม่แก้ตอบเตือนโดยไม่เรียก AI; activeBudgets ใช้ Budgets.list(เดือนนี้) + listEvents; TC-C06 ปรับตามพฤติกรรมใหม่; 348/348 PASS; local only

## 2026-11-30 — review fixes (AI token budget / corrupt templates)

- ตรวจโค้ด AI หลายตัว + LINE Rich Menu; แก้ 2 จุด: MAX_TOKENS 600→4000 พร้อม AI_OUTPUT_TRUNCATED และ LINE_TEMPLATES_CORRUPT สำหรับ Settings ที่เสีย
- ข้อสงสัยเรื่องชื่อบัญชีซ้ำข้ามเจ้าของเป็น false positive: MasterData ห้ามชื่อบัญชี active ซ้ำทั้งระบบแล้ว จึงไม่แก้
- npm test 347/347 PASS; local only ไม่ push/deploy

## 2026-11-30 18:02 — merge GitHub main

- ผู้ใช้สั่งmergefeatureเข้าmain; fetchและตรวจว่าไม่มีcommitแยก จึงfast-forward eb8581b→e1a4e2eและpushorigin/main โดยไม่force/ไม่ลบbranch
- remoteSHAตรงlocal; treeก่อน/หลังmergeตรงกัน ใช้ผล345testsของcodeเดียวกัน ไม่รันทดสอบเพราะแก้เฉพาะmergehandoverdocs
- checkoutmainแล้ว; ไม่แก้AppsScript/Deployment/Sheet/config/credentials

## 2026-11-30 — push both destinations

- DONE17:59: commit7767f86และpushGitHubfeaturebranchสำเร็จ(remoteSHAตรงlocal); AppsScriptalreadyuptodateและpull42/42ตรงกัน; workingtreeสะอาดเมื่อจบfinaldocscommit ไม่มีProductiondeploy/mergemain

- ผู้ใช้ระบุAppsScriptและGitHub; รวมงานAI profiles/usage/reset/testbuttonsกับคู่มือWordที่ค้างอยู่เดิมเข้าGit เพื่อให้sourceครบตรงกับruntimeที่ทดสอบ345กรณี
- READMEปรับสถานะ345tests/useracceptanceและlinkคู่มือLINE/ProjectMemory; .claspignoreคงruntime42ไฟล์ ไม่ส่งdocs/tests/credentialsขึ้นAppsScript
- ตรวจไฟล์111รายการรวมXMLในWordไม่พบcredentialpatternsที่สแกน; credentials/configส่วนบุคคลและexportsยังignored

## 2026-11-30 17:55 — user acceptance for ISSUE-008/009

- ผู้ใช้แจ้ง “ตรงแล้ว” หลังfixและการส่งข้อความใหม่; บันทึกPASS(USER_REPORTED)และปิดปัญหาConfirm/Sheetกรณีนี้
- อัปเดตPROGRESS/HANDOVER/ISSUES/TEST_REPORT; ไม่แก้runtime/Sheetหรือpush/deployเพิ่มเติม; P6-T2ส่วนอื่นยังTESTING

## 2026-11-30 — ISSUE-008/009 local fixes

- Fixcommit4d4cdcf pushHEAD42ไฟล์17:51:59และpullกลับ42/42ตรงกัน หลังuserยืนยันTESTปัจจุบัน; ไม่มีproductiondeploy/GitHubpush/Sheetmigrationหรือtransactionrepair

- Database.gs:maxNumericId/IdSequence.next ตรวจfloorจากSheetป้องกันรหัสร่าง/ธุรกรรม/journal/auditซ้ำเมื่อpropertiesตามหลังข้อมูล
- ApiDraftService.gs:sameDraftInput/create/confirmedPublic ตรวจbindingและแถวจริงตรงpayloadก่อนตอบsuccess; receiptเพิ่มIDและDBtarget
- TransactionService.gs:insertWithin ปฏิเสธIDoccupiedที่ไม่ใช่replayตรงคำขอ แทนคืนแถวเก่าโดยไม่เขียน
- เพิ่มregressionในdatabase/line-webhook/api-drafts; ปรับperformancebudgetsสำหรับPKread2ครั้งพร้อมเหตุผล; full345PASS/targeted14PASS
- ไม่แก้ธุรกรรมเก่าหรือเติมข้อมูลที่ไม่พบอัตโนมัติ; userยืนยันTESTล่าสุดและเตรียมuploadตามauthorizationเดิม

## 2026-11-30 — Phase6 / ISSUE-008 investigation

- รับรายงานConfirmไม่ตรง; ตรวจAiService/ApiDraftService/LineService; ยังรอoutputConfirmจริง ไม่แก้runtimeหรือข้อมูลการเงินจากการคาดเดา
- tests/line-webhook.test.js เพิ่มcontrolledfixtureยืนยันamount/account/category/itemคงเดิมจากAIresponseถึงpreview/draft/commit; targeted12PASS; testไม่แทนrealAI extraction
- อัปเดตISSUES/PROGRESS/HANDOVER/TEST_REPORT เพื่อรับช่วงต่อ; ไม่push/deployในรอบinvestigationนี้

## 2026-11-30 — Phase6 / P6-T2 staging preparation

- อ่านremotebackupmain39/gateway2ไฟล์; พบgatewaydevelopmentHEAD+DBPRODUCTION จึงตรวจtargetก่อนเขียน ผู้ใช้สลับTESTเองและอนุญาตต่อ; UIยืนยันtest/prodไฟล์แยก
- LineRichMenu.onText เพิ่มaliasจากRichMenuจริงAรายการที่ใช้ประจำ/Bเพิ่มรายการผ่อนชำระ + structuredheader; TC-LINE-ALIASES; commit137d7e0
- npm test338PASS; clasp pushHEAD42ไฟล์17:14:53, isolatedpull42/42ตรงกัน; ไม่มีGitHubpush/productiondeploy/LINEOAchange/credentialschange
- P6-T2 TESTING รอผลมือถือจากผู้ใช้; checkTestDatabaseยังไม่สำเร็จผ่านautomation (ISSUE-007) บันทึกBLOCKED/NOT_RUNตามจริง

## 2026-11-30 — Phase 6 / P6-T1

- คู่มือภาษาไทย A/B/C พร้อมตัวอย่าง/จุดดูcode/ตั้งRichMenuด้วยตนเอง/ข้อจำกัด/release-migration-rollback checklist
- อัปเดต Project Memoryครบ10ไฟล์ + AGENTS หลังทดสอบจริง; P6-T2 real LINE/Google ยังคงBLOCKED/NOT_RUN
- Runtime commit a9b0e3a แยกจาก baselineงานAI; ตรวจ git archive sourceแยก308/308PASS เทียบworkingtree337/337PASS; 29 testsต่างกันเพราะงานAIเดิมไม่commit
- PageTransactions: labelงบทั่วไปและคงmonthly IDเดิมในdropdownโดยไม่ติดป้ายปิดแล้วผิด; HTML+feature21PASS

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
