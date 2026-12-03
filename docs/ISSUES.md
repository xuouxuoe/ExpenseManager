# Issues

## ISSUE-014 — AI จัดรายรับที่ไม่ใช่เงินเดือนเข้าหมวด "เงินเดือน"

- พบ: 2026-12-03 (ผู้ใช้แจ้ง: รายละเอียดไม่ใช่เงินเดือนไม่ต้องจัดไปหมวดเงินเดือน); Status: TESTING (commit b8cba06 + clasp push Apps Script HEAD 2026-12-03; ยังไม่ git push; รอผู้ใช้ทดสอบ LINE)
- สาเหตุ: prompt ให้ AI เลือก "หมวดที่ใกล้ที่สุด" ของประเภท INCOME; เมื่อหมวดรายรับมีน้อย AI มักเลือก "เงินเดือน" ให้รายรับทุกแบบ
- แก้: AiParser.dropUnmentionedSalary — ถ้า AI เลือกหมวดที่ชื่อมี เงินเดือน/salary แต่ข้อความผู้ใช้ ชื่อรายการ รายละเอียด หมายเหตุ ไม่มีคำนั้น ให้ล้างหมวด แล้ว fillGeneralCategory เลือกหมวดทั่วไป (อื่น/ทั่วไป/เบ็ดเตล็ด) ถ้ามีหมวดเดียว; ไม่มี → ร่างถามหมวดพร้อมตัวเลือก. เพิ่มกฎใน prompt. ใช้ทั้งข้อความและรูปสลิป
- ทดสอบ: tests/ai-parser.test.js (ก่อนแก้ FAIL, หลังแก้ PASS); npm test 385/385
- ไฟล์: AiService.gs, tests/ai-parser.test.js, docs/AI-USER-GUIDE.md

## ISSUE-013 — สรุปร่าง LINE แสดงข้อความต้นฉบับซ้ำ

- พบ: 2026-12-02 (ผู้ใช้ทดสอบ ISSUE-012 แล้วแจ้ง "มีการส่งข้อความซ้ำ"); Status: RESOLVED (ผู้ใช้ยืนยันใน LINE 2026-12-02 "ไม่ซ้ำแล้ว" USER_REPORTED)
- รายละเอียด: ร่างรายรับถูกต้อง (159 บาท เข้ากรุงไทย ไม่มีบัญชีต้นทาง) แต่บรรทัดท้ายการ์ดเป็นข้อความที่ผู้ใช้พิมพ์ทั้งประโยค
- สาเหตุ: AI ใส่ข้อความต้นฉบับทั้งหมดใน description; summaryText แสดง description และถ้ายืนยันจะถูกบันทึกลง Transactions.description
- แก้: AiParser.normalize ตัด description/note ที่ (หลังตัดช่องว่าง/เครื่องหมาย) ตรงกับข้อความผู้ใช้หรือ item_name ทั้งรายการและแผน; schema อธิบาย description/note ให้ AI ไม่คัดลอกข้อความ
- ทดสอบ: tests/ai-parser.test.js (ก่อนแก้ FAIL, หลังแก้ PASS); npm test 369/369
- ไฟล์: AiService.gs, tests/ai-parser.test.js

## ISSUE-012 — LINE รายรับถูกปฏิเสธ "ประเภทนี้ไม่ใช้ from_account_id"

- พบ: 2026-12-02 (ผู้ใช้รายงาน: รายรับค่าข้าว/ค่าหัก ณ ที่จ่าย ระบุ "ออมสิน" ยอด 159 บาท เข้ากรุงไทย); Status: RESOLVED (ผู้ใช้ทดสอบบน /dev ได้ร่างรายรับถูกต้อง 2026-12-02 USER_REPORTED)
- สาเหตุ: AI ตีความธนาคารของผู้จ่าย (ออมสิน) เป็น from_account ของ INCOME; ApiDrafts.toTransactionInput ส่งต่อ → Transactions.validate ปฏิเสธ เพราะ INCOME ไม่ใช้บัญชีต้นทาง
- แก้: ApiDrafts.toTransactionInput ตัด from_account เมื่อประเภท (หลังแปลง CASH_ADVANCE แล้ว) ไม่ใช้บัญชีต้นทาง (INCOME/REFUND); เพิ่มกฎใน prompt AI ว่า INCOME ต้อง from_account=null. ฝั่ง to ของรายจ่ายยังปฏิเสธตามเดิม (test ISSUE-011 ตั้งใจไว้ เพราะอาจเป็นการโอน). INCOME ที่ from เป็นบัตร/สินเชื่อยังแปลงเป็น CASH_ADVANCE
- ผลข้างเคียง: Integration API draft.create ที่ส่ง INCOME + from_account บัญชีสินทรัพย์ จะไม่ถูกปฏิเสธอีก (ตัดทิ้งเหมือนหมวดของ ISSUE-011)
- ทดสอบ: tests/ai-parser.test.js (ก่อนแก้ FAIL, หลังแก้ PASS); npm test 368/368
- ไฟล์: ApiDraftService.gs, AiService.gs, tests/ai-parser.test.js

## ISSUE-011 — card payment via chat rejected ("ประเภทนี้ไม่ใช้ to_account_id")

- พบ: 2026-11-30 (ผู้ใช้รายงาน: "จ่ายค่าบัตร TTB Cash ด้วยบัญชีรหัส 16 ยอด 3295 บาท หมวดจ่ายค่าบัตร"); Status: RESOLVED (ผู้ใช้ยืนยันใน LINE 2026-12-01 USER_REPORTED)
- สาเหตุ: ร่างจากแชตรองรับเฉพาะ INCOME/EXPENSE/TRANSFER/CREDIT_PURCHASE; AI จึงให้ EXPENSE + to_account (บัตร) ซึ่ง EXPENSE ไม่ใช้บัญชีปลายทาง
- แก้: ApiDrafts.TYPES เพิ่ม CREDIT_PAYMENT (ป้าย ชำระค่าบัตร/หนี้); EXPENSE/TRANSFER ที่ปลายทางเป็น CREDIT_CARD/CASH_CARD/LOAN แปลงเป็น CREDIT_PAYMENT ในร่าง; ประเภทที่ไม่ใช้หมวดไม่ส่งหมวดต่อ; prompt AI อธิบาย CREDIT_PAYMENT. ตาม §7.3 ชำระค่าบัตรไม่รับรู้รายจ่ายซ้ำ จึงไม่ใช้หมวด "จ่ายค่าบัตร"
- หมายเหตุ: จากข้อมูลที่ผู้ใช้ส่งก่อนหน้า บัญชีรหัส 16 (ออมสิน เงินเก็บ) is_active=FALSE — ถ้ายังปิดอยู่จะได้ "ไม่พบบัญชี"
- ทดสอบ: line-webhook "จ่ายค่าบัตร…"; npm test 354/354

## ISSUE-010 — LINE form rejects account display name

- พบ: 2026-11-30 (ผู้ใช้รายงานหลัง push 0aeeed3); Status: RESOLVED (ผู้ใช้ยืนยัน 2026-11-30 USER_REPORTED)
- อาการ: ฟอร์ม LINE กรอก `บัญชี: KTC Visa` แล้วได้ "ไม่พบหรือชื่อซ้ำ: account_name"
- สาเหตุ: หน้าเว็บ/AI แสดง "ชื่อแสดง" ของบัญชี (Settings `account.display_name.<id>`) แต่ LineAccess.resolve เทียบเฉพาะ Accounts.account_name และไม่ normalize ช่องว่างซ้อน
- แก้: resolve รับรหัส ชื่อจริง หรือชื่อแสดง (normalize แบบ MasterData); error บอกชื่อบัญชี/หมวดที่เลือกได้; แม่แบบเติมชื่อแสดง. ไม่แก้ข้อมูล
- ทดสอบ: TC-ACCOUNT-DISPLAY-NAME; npm test 351/351
- รอบ 2 (หลัง push 3af1b6d): ผู้ใช้ได้ "ชื่อบัญชีซ้ำ: KTC Visa" และรายการตัวเลือกมี KTC Visa 2 ครั้ง — ชื่อแสดงไม่บังคับไม่ซ้ำ และ resolve ค้นทุกบัญชีรวมของเจ้าของอื่น. แก้: ฟอร์มค้นเฉพาะบัญชีของเจ้าของเริ่มต้น/shared (ownAccount) ตัวเลือกไม่แสดงบัญชีเจ้าของอื่น; ชื่อซ้ำจริงแสดง `ชื่อ (รหัส N)` ให้ใช้รหัส; แม่แบบเติมรหัสเมื่อชื่อแสดงกำกวม. ยังไม่ทราบว่า KTC Visa อีกบัญชีเป็นของเจ้าของใด (agent ไม่เห็นข้อมูลจริง) — ถ้าเป็นของเจ้าของเดียวกัน ผู้ใช้ต้องใช้รหัสหรือแก้ชื่อแสดงในหน้าเว็บ. TC-ACCOUNT-DUP-DISPLAY, TC-TEMPLATE-DUP-DISPLAY; 353/353
- ปิดงาน: ข้อมูลจริง (TEST) มี Accounts รหัส 4 และ 9 account_name "KTC Visa" ซ้ำ ทั้งคู่ active ไม่มี owner (shared) — ระบบปกติห้ามชื่อ active ซ้ำ ไม่ทราบที่มาของรหัส 9 จากโค้ด (updated_at=created_at ทั้งคู่). ผู้ใช้ปิดใช้งานรหัส 9 เองในหน้าเว็บ แล้วแจ้งว่า `บัญชี: KTC Visa` ใช้ได้ และ `บัญชี: 4` ใช้ได้ก่อนหน้านั้น. agent ไม่ได้แก้ข้อมูล

## ISSUE-009 — saved acknowledgement without matching transaction

User acceptance2026-11-30 17:55: ผู้ใช้แจ้งหลังpatchว่า “ตรงแล้ว”; ปิดกรณีนี้ตามผลผู้ใช้ (USER_REPORTED) ไม่ใช่การตรวจSheetโดยagent

- พบ: 2026-11-30; Phase6/P6-T2; Status: RESOLVED (ผู้ใช้ยืนยันหลังpatchแล้ว)
- รายละเอียด: ผู้ใช้แจ้งLINEตอบบันทึกแต่หาแถวใหม่ไม่พบ และยืนยันว่าดูTransactionsในTEST/DB_TARGETยังTEST
- Error: false success acknowledgement; ไม่มีexceptionจากโค้ดเดิม
- Reproduce: fixturecounterTransactionsล้าหลังทำให้insertWithinคืนแถวเก่าโดยไม่append; หรือrestoreทำให้CONFIRMEDdraftยังอยู่แต่Transactionsที่อ้างหาย
- Root causeที่ตรวจพบ: earlyreturn existing transaction/CONFIRMEDdraftไม่ตรวจว่าเป็นข้อมูลเดิมของคำขอและมีแถวจริงตรงกับdraft; อาการเชื่อมกับISSUE-008 แต่ยังไม่ได้อ่านข้อมูลSheetจริงเพื่อยืนยันcounterผู้ใช้
- วิธีแก้: floorIDจากSheet, ตรวจIDoccupiedกับpayloadเฉพาะin-flight replay; confirmedPublicตรวจstatus/จำนวนแถว/ยอด/ประเภท/วันที่/IDs/item/budgetก่อนตอบsuccess; แจ้งtransactionIDและDBtarget
- ผล: full345PASS; ไม่มีการลบ/แก้/เติมธุรกรรมเก่าอัตโนมัติ หากรายการถูกแก้หลังบันทึกและไม่ตรงร่างเก่า ให้ตรวจหน้าเว็บแทนการคืนsuccessเดิม
- ไฟล์: Database.gs,TransactionService.gs,ApiDraftService.gs และtestsที่เกี่ยวข้อง
- ป้องกัน: missing/mismatched referenceต้องหยุดsuccess ไม่สร้างทดแทนโดยอัตโนมัติ; realTESTacceptanceรอผู้ใช้

## ISSUE-008 — confirmation differs from submitted message (user report)

User acceptance2026-11-30 17:55: ผู้ใช้แจ้งหลังpatchว่า “ตรงแล้ว”; ไม่ได้รับรายละเอียดtestแยกทุกfield จึงรับรองเฉพาะกรณีที่ผู้ใช้ทดสอบ ไม่สรุปว่าnativeacceptanceทั้งหมดผ่าน

- พบ: 2026-11-30; Phase6/P6-T2; Status: RESOLVED (reproduced locally; ผู้ใช้ยืนยันหลังpatchแล้ว)
- รายละเอียด/ผลกระทบ: ผู้ใช้ทดสอบมือถือแจ้งConfirmไม่ตรงกับข้อความ; ข้อความเป็นnatural languageที่มีชื่อรายการ ยอด บัญชี และหมวดระบุชัดเจน (ไม่บันทึกข้อความส่วนบุคคลลงเอกสาร)
- Error: ผู้ใช้ยืนยันว่าได้ข้อความบันทึกแล้วของรายการอื่นทันทีหลังส่ง ไม่ได้กดยืนยันก่อน
- Reproduce: สร้างและconfirmfixtureเก่า62 จากนั้นลดID_SEQของApiDraftsเป็น0และส่งfixtureใหม่60; ก่อนแก้ได้ร่างเก่าCONFIRMEDกลับมา (testFAIL1!==2); ไม่ใช้ชื่อบุคคล/เลขบัญชีจริงในfixture
- Root causeที่ตรวจพบในโค้ด: IdSequenceเชื่อcounterที่เป็นตัวเลขแม้ต่ำกว่าSheet; appendRowsIfAbsentข้ามIDเดิมและcreateคืนร่างนั้นโดยไม่เทียบpayload. ยังไม่ได้อ่านcounterจริงผู้ใช้ จึงไม่สรุปว่ามีการrestoreเกิดขึ้นจริง
- ทดลอง/ผล: ตรวจAiParser.normalize/parse, ApiDrafts.toTransactionInput/summary, LINE draftFromParsed; เพิ่มcontrolledtestด้วยข้อมูลจำลองยอด60บัญชีCASHที่ต่างจากdefaultBANK พบว่าเมื่อAIคืนID/amountถูกต้อง preview/draft/confirmเก็บค่าเดิมครบ (tests/line-webhook.test.js 12/12PASS) ไม่ใช่หลักฐานว่าAIจริงอ่านถูก; ยังไม่มีผลreproductionจากoutputจริง
- วิธีแก้ที่เลือก: MAX(counter,Sheet max ID)ภายในlockและใช้cachedbusinessdata/PKcolumnของjournal-audit; guardก่อนappendและก่อนreturncreateต้องตรงclient/channel/actor/payload; ไม่แก้ธุรกรรมหรือcredentials/Production
- ไฟล์: AiService.gs,ApiDraftService.gs,LineService.gs,LineRichMenu.gs (กำลังตรวจ)
- ป้องกัน: เพิ่มregressionจากตัวอย่างที่ทำซ้ำได้ก่อนรายงานRESOLVED

## ISSUE-007 — external automation cannot complete schema check

- พบ: 2026-11-30; Phase6/P6-T2; Status: DEFERRED
- รายละเอียด/ผลกระทบ: remote code uploadสำเร็จแต่ยังไม่ยืนยันschema/LINEเต็มวงจรผ่านเครื่องมือ
- Error: clasp run checkTestDatabase → storage NOT_FOUND; native LINE minimized/launchไม่แสดงtargetablewindow; browser automation input_required timeoutและsessionreset
- Reproduce: เรียกclasp runดังกล่าว/เปิดnativeLINEผ่านCUA; ไม่จำเป็นต้องยิงธุรกรรม
- Root cause: ยังไม่ยืนยัน เป็นข้อจำกัดช่องทางexecution/automation ไม่ใช่หลักฐานappschema defect
- ทดลอง/ผล: CLIอ่านdeployments/pull/pushใช้ได้; editorเปิดCode.gsได้แต่ยังไม่ได้RuncheckTestDatabaseสำเร็จ; ไม่รันinitializeหรือเปลี่ยนOAuthpermissions
- วิธีแก้ที่เลือก: ผู้ใช้ทดสอบLINEบนมือถือเอง; schemaให้ตรวจcheckTestDatabaseจากeditorหลังยืนยันชื่อฟังก์ชัน; nativeacceptanceคงNOT_RUNจนมีผล
- ไฟล์: docs/TEST_REPORT.md,PROGRESS.md,HANDOVER.md
- ป้องกัน: ไม่รายงานPASSจากuploadหรือUIattempt; อย่าลองlaunchLINEซ้ำโดยไม่เปลี่ยนเงื่อนไข

## ISSUE-005 — actual rich menu command labels differ

- พบ: 2026-11-30; Phase6/P6-T2; Status: RESOLVED
- รายละเอียด/ผลกระทบ: OA จริงส่ง รายการที่ใช้ประจำ / เพิ่มรายการผ่อนชำระ แต่ router เดิมจับเฉพาะ รายการประจำ / เพิ่มรายการผ่อน จึงอาจหลุดไป AI
- Error: ไม่พบ runtime error; route mismatch จาก UI inspection แบบอ่านอย่างเดียว
- Reproduce: OA Manager แสดง Message Action ตามชื่อยาว แล้วส่งเข้า router รุ่นก่อนแก้
- Root cause: local acceptance ใช้คำสั่งตาม requirement แต่ไม่รวม label ที่ตั้งไว้ใน OA จริง
- ทดลอง/ผล/วิธีแก้: เพิ่ม exact aliases และ structured header alias ใน LineRichMenu.onText ไม่เปลี่ยน OA config; TC-LINE-ALIASES ตรวจไม่เรียกAI/ไม่สร้างdraftตอนเปิดเมนู
- ไฟล์: LineRichMenu.gs, tests/line-rich-menu.test.js
- ป้องกัน: เก็บ acceptance cases จาก configuration ที่ตรวจพบจริงด้วย

## ISSUE-006 — shared HEAD used by LINE while DB_TARGET was PRODUCTION

- พบ: 2026-11-30; Phase6/P6-T2; Status: RESOLVED (สำหรับการทดสอบรอบนี้)
- รายละเอียด: gateway remote manifest ใช้ ExpenseManager library developmentMode=true และ main DB_TARGET เดิม PRODUCTION; push HEAD อาจเปลี่ยน LINE ที่ใช้อยู่แม้ไม่ deploy
- Error: ไม่มี; เป็น configuration coupling
- Reproduce: อ่าน manifest จาก isolated clasp pull และ UI Script Properties (ไม่บันทึก IDs/credentials)
- ผลกระทบ: ไม่สามารถถือว่า push HEAD เป็น isolated staging ได้โดยอัตโนมัติ
- Root cause: gateway ใช้ library development head และแชร์ Script Properties
- ทดลอง/ผล: สำรอง remote main39/gateway2ไฟล์ก่อนเขียน; ผู้ใช้แจ้งปรับ TEST แล้ว; UIตรวจยืนยัน TEST และ TEST_SPREADSHEET_ID แยกจาก SPREADSHEET_ID
- วิธีแก้: ผู้ใช้ปรับโหมดเองและสั่งดำเนินการต่อ จึงทดสอบ HEAD กับ TEST เท่านั้น ไม่เปลี่ยน production deployment/LINE OA/credentials
- ไฟล์: exports/line-staging-main-before, exports/line-staging-gateway-before (ignored); docs/PROGRESS.md
- ป้องกัน: ตรวจ target/IDs/dependency ก่อน push ทุกครั้ง; production release ต้องอนุญาตแยก

## ISSUE-004 — confirmation helper mismatch found by browser QA

- พบ: 2026-11-30; Phase2/P2-T1 และ Phase5/P5-T1; Status: RESOLVED
- รายละเอียด/ผลกระทบ: ปุ่มลบแม่แบบไม่เปิด dialog; พบหน้า approvals เดิมใช้ชื่อ helper ผิดเหมือนกัน
- Error: App.confirmAction is not a function
- Reproduce: local Chrome → แม่แบบ LINE → เพิ่ม → กดลบ
- Root cause: Scripts.html export helper เป็น App.confirm แต่ caller ใช้ชื่อภายใน confirmAction
- ทดลอง/ผล/วิธีแก้: เปลี่ยนทั้ง caller ใหม่และ approvals ที่เกี่ยวข้องให้ใช้ App.confirm; rerun browser CRUD และ approvals smoke; ผลสุดท้ายใน TEST_REPORT
- ไฟล์: PageLineTemplates.html, PageApprovals.html, Scripts.html (อ่านอย่างเดียว)
- ป้องกัน: ตรวจ public interface จริงและทดสอบ click path ใน browser นอกเหนือจาก Node syntax tests

## ISSUE-003 — preserve legacy budget API contract

- พบ: 2026-11-30; Phase5/P5-T1; Status: RESOLVED
- รายละเอียด/ผลกระทบ: full regression รอบแรก 329/331; เดิม API ธุรกรรมทั่วไปปฏิเสธ MONTHLY budget ID และ API guide ขาด error ใหม่
- Error: expected VALIDATION_FK_NOT_FOUND; guide ไม่มี DRAFT_RECOVERY_REQUIRED
- Reproduce: npm test รุ่นก่อนแก้
- Root cause: เปิด monthly ID ใน validator ทั่วไปกว้างกว่าขอบเขต new LINE flow; ยังไม่เติม error guide
- ทดลอง/ผล: จำกัดให้ backend LineActions ส่ง allowMonthlyBudget ภายในเท่านั้น; client JSON ไม่สามารถเปิด flag นี้เอง. การแก้รายการเดิมที่มี monthly link ยังตรวจเดือน/หมวด; เติมคำอธิบาย error ใน PageApiGuide
- วิธีแก้ที่เลือก: คง legacy contract และเพิ่ม internal option; ผล final regression ดู TEST_REPORT
- ไฟล์: TransactionService.gs, LineActionService.gs, PageApiGuide.html
- ป้องกัน: regression API เดิมต้องผ่านโดยไม่ลด expectation เดิม

## ISSUE-002 — test fixture date window

- พบ: 2026-11-30; Phase5/P5-T1; Status: RESOLVED
- รายละเอียด: TC-C01..03 ใช้วันที่สิ้นสุดคงที่ 2027-12-31 ทำให้ fixture ขัดกับกฎเดิมช่วงทริปไม่เกิน 366 วัน
- Error: VALIDATION_BUDGET: ช่วงวันที่ของงบทริปต้องไม่เกิน 366 วัน
- Reproduce: node --test tests/line-rich-menu.test.js รุ่นก่อนแก้ fixture
- ผลกระทบ: 3 tests ไม่ผ่าน ยังไม่ใช่หลักฐาน defect ของ business rule
- Root cause: fixture ผูกกับปีคงที่
- ทดลอง/ผล/วิธีแก้: ใช้ start=end=today ใน isolated fake DB; รันทดสอบใหม่และบันทึกผลใน TEST_REPORT
- ไฟล์: tests/line-rich-menu.test.js
- ป้องกัน: fixture ช่วงวันที่ใช้วันนี้สัมพัทธ์และคง production validation เดิม

## ISSUE-001 — external acceptance unavailable

- พบ: 2026-11-30; Phase 6 / P6-T2; Status: DEFERRED
- รายละเอียด/ผลกระทบ: ไม่สามารถยืนยัน native LINE keyboard/Google Sheets concurrency ด้วย Node fake; ห้ามอ้างว่า production พร้อมใช้
- Error: ไม่มี runtime error; เป็น environment/authorization constraint
- Reproduce: local tests ใช้ tests/gas-shim.js ไม่มี LINE client หรือ Google network
- Root cause: ขอบเขตงานห้าม push/deploy/config/DB จริง
- Update2026-11-30: ผู้ใช้อนุญาตต่อและสลับTESTแล้ว push42ไฟล์สำเร็จ; authorizationไม่ใช่blockerปัจจุบัน แต่mobile/Googleacceptanceยังรอผลจริง
- ทดลอง/ผล: baseline local 320 tests ผ่าน; ไม่ได้ทดสอบ external
- ทางเลือกที่ใช้: บันทึก NOT_RUN พร้อม checklist สำหรับผู้ใช้ทดสอบ staging หลังอนุญาต
- ไฟล์: docs/TEST_REPORT.md, USER_GUIDE.md, HANDOVER.md
- ป้องกันซ้ำ: แยก local acceptance กับ external acceptance ทุกครั้ง
