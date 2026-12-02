# Decisions

2026-11-30 (ผู้ใช้อนุมัติ): เพิ่มฟอร์ม `เพิ่มรายการรอชำระ` และแม่แบบ ONE_TIME; คำสั้นครบกำหนดคำนวณจากวันนี้ (Asia/Bangkok) ด้วย dueDateOf; `เดือนหน้า` = วันเดียวกับวันนี้ของเดือนหน้า; ไม่แก้ LINE OA config (เข้าผ่านเมนู B หรือพิมพ์ รอชำระ)

2026-11-30 (ผู้ใช้เลือกแบบ A): แม่แบบรายการประจำรองรับ PLAN โดยเติมฟอร์ม `เพิ่มรายการผ่อน` เดิม (INSTALLMENT ≥2 งวด ไม่มีดอกเบี้ย) ไม่รวม RECURRING และไม่ทำแม่แบบ "จ่ายงวด" (แบบ B)

2026-11-30 (ผู้ใช้สั่ง): ข้อความที่ยังมี `[ยอดเงิน]` ตอบเตือนทันทีโดยไม่เรียก AI; เมนูใช้เงินจากงบแสดงงบรายเดือนเฉพาะเดือนปัจจุบัน (เดิมทุกเดือนที่ active) เพราะฟอร์มเติมวันที่วันนี้ ทริปคงเดิม

## ADR-009 — Receivable repayment schedules

2026-12-02 (ผู้ใช้อนุมัติ): แผนรับคืนรายงวดใช้ชีต ReceivableSchedules แยกจากแผนชำระ (PaymentPlans เป็นเงินที่เราต้องจ่ายและมีกันเงิน), เงินต้นเท่านั้น (ดอกเบี้ยบันทึกแยก), รายเดือนทุก N เดือน; ตัดยอดรับคืนเข้างวดแบบงวดเก่าก่อนโดยคำนวณจาก Transactions จึงไม่มีตาราง allocation และกลับรายการแล้วงวดคำนวณใหม่เอง

## ADR-008 — Receivables module (ลูกหนี้ / เงินให้ยืม)

2026-12-02 (ผู้ใช้อนุมัติ): ใช้ชีตเฉพาะ Debtors + Receivables และประเภทธุรกรรม LEND/COLLECT/WRITE_OFF ที่มี receivable_id (แบบ ก.) แทนบัญชีประเภท RECEIVABLE เพื่อติดตามหลายก้อนต่อผู้ยืม วันนัดคืน และค้างเกินกำหนด; ตัดหนี้สูญรับรู้เป็นรายจ่ายหมวดที่ผู้ใช้เลือก; ลูกหนี้คงค้างแสดงแยก ไม่รวมสินทรัพย์/เงินใช้ได้จริง; ขอบเขต R1–R3 บนเว็บ (LINE/AI และงวดรับคืนเป็นรอบถัดไป). Production ต้อง deploy โค้ดใหม่ก่อนบันทึกลูกหนี้ เพราะโค้ดเก่าไม่รู้จักประเภทใหม่

## ADR-007 — ID allocation and confirmation integrity

2026-11-30: counter Script Properties เป็นhigh-water mark แต่ไม่เป็นหลักฐานว่าIDยังว่างหลังcopy/restore. IdSequenceอ่านMAX(counter,Sheet max ID)ครั้งเดียวต่อตารางหลังได้lock; คงcounterที่สูงกว่าเพื่อไม่ใช้เลขที่เคยจองซ้ำ. Business tablesใช้executioncache; OperationJournal/AuditLogsอ่านเฉพาะคอลัมน์PKไม่ดึงpayloadใหญ่. ยอมเพิ่มboundedIDcolumnreads2ครั้งในการเขียนทั่วไป โดยคงwritecount/TextFinder/replay budgetsเดิม (performancetestsปรับพร้อมเหตุผล)

ApiDrafts.create/Transactions.insertWithinไม่ถือว่าIDที่มีอยู่แปลว่าคำขอใหม่สำเร็จ. เฉพาะreplayที่ข้อมูลตรงกันจึงคืนผลได้; ก่อนตอบconfirmationต้องมีTransactionsอ้างอิงเพียงแถวเดียวตรงbusinessfieldsของdraft. Missing/mismatchedหรือรายการที่ถูกแก้หลังบันทึก:แจ้งให้ตรวจสอบ ไม่repair/recreate/overwriteอัตโนมัติ. ReceiptระบุtransactionIDและTEST/PRODUCTIONเพื่อค้นหาไฟล์ถูกต้อง. ไม่เพิ่มschemaหรือเปลี่ยนcredentials

## ADR-006 — staging on shared HEAD after explicit TEST switch

2026-11-30: ผู้ใช้สั่งขั้นถัดไปและยืนยันปรับ TEST แล้ว ตรวจUIได้ DB_TARGET=TEST และ test/prod Spreadsheet IDs ต่างกัน. Gateway remoteอ่าน development HEAD จึงสำรองก่อนpushและไม่เปลี่ยน versioned deployment/config LINE/credentials. ไม่สร้าง staging project ใหม่เพราะผู้ใช้เลือกสลับ TEST ของระบบเดิมแล้ว. เพิ่ม alias ตรงกับ Message Actions จริงเพื่อคง OA config เดิม

## ADR-004 — monthly vs trip semantics

2026-11-30: ประเภท งบประมาณ ใช้ MONTHLY เดิม (วันที่ 1 ถึงสิ้นเดือน และต้องระบุหมวด); ทริป/โครงการใช้ EVENT เดิม (ไม่เกิน 366 วัน). รายเดือนเดิมยังนับรายการอัตโนมัติตามหมวดเมื่อ budget_id ว่าง; รายการ LINE ที่เลือกงบรายเดือนมี budget_id ชัดเจนจึงนับเฉพาะงบที่เลือก ไม่ซ้ำในงบอื่น. EVENT ยังไม่รวมใน MONTHLY. ไม่มี schema/header change. Monthly spending ต้องตรงเดือน/หมวด ตรวจทั้งตอนสร้างและยืนยัน

## ADR-005 — scoped context and atomic confirmation

2026-11-30: template config แยก client/channel; บัญชีต้อง shared หรือ owner ตรง default_owner_id, งบต้องเป็นของ default owner เท่านั้น. ผู้ใช้ LINE หลายคนที่อยู่ใน client เดียวกันแชร์เจ้าของเริ่มต้นโดยตั้งใจ แต่แม่แบบ/บริบท/ร่างแยก channel. งบ shared owner ว่างไม่แสดงในเมนูใหม่. บริบทเลือกงบเป็น token สุ่มใน Cache TTL 6h ผูก client/user/ID; เมื่อเป็น draft แล้วใช้ ID ที่ validated ใน ApiDrafts (TTL24h) ไม่พึ่ง cache ตอน confirm

ร่างชนิด LINE_ACTION ใช้ Operation เดียวกับ business write และปิด draft ภายใน lock. ถ้าเริ่ม confirm แล้วล้มเหลวกลางทาง ห้าม cancel เพื่อไม่ทิ้งธุรกรรมที่เขียนบางส่วน; ให้ retry confirm ID เดิม. หลังร่างหมดอายุแต่มี partial writes ต้องให้ผู้ดูแลตรวจ journal/recovery ในสภาพแวดล้อมที่อนุญาต ห้ามลบข้อมูลเอง. หน้าเว็บยืนยันร่าง LINE ใหม่ได้เฉพาะ Google actor เจ้าของ integration; ร่างเก่าใช้ policy เดิม

## ADR-001 — reuse existing storage and transaction engine

2026-11-30: ใช้ Settings JSON configuration แยก client/channel สำหรับ Quick Templates; ไม่ใช้ RECURRING เพราะไม่ใช่ scheduled transaction. ทางเลือก QUICK_TEMPLATES Sheet ไม่เลือก เพราะ canonical Settings รองรับ config และไม่ต้องเปลี่ยน schema. ใช้ Operation lock/idempotency ป้องกัน config race; มีขอบเขตขนาด JSON. ApiDrafts เดิมเก็บร่าง, PaymentPlanner/Budgets เดิมเขียนข้อมูลจริงหลัง confirm

## ADR-002 — deterministic router before AI

2026-11-30: menu/postback/structured forms ใช้ rule based; natural language ที่ผู้ใช้ส่งหลังเลือกแม่แบบยังใช้ AiParser เดิม. Postback prefill ส่ง copy fallback ให้ client รุ่นเก่า; ไม่สร้าง draft หรือเรียก AI จากการเลือก

## ADR-003 — local safety and Git baseline

2026-11-30: ใช้ feature/line-rich-menu-enhancement ตามคำขอผู้ใช้ รักษา baseline dirty files ไม่ reset/force push. ไม่มี deployment/migration/credentials/config changes. เอกสารรุ่นใหม่อธิบายเฉพาะสิ่งที่ตรวจได้ local; remote HEAD จาก session ก่อนหน้าไม่ยืนยันว่า production deployed
