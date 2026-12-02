# ลูกหนี้ / เงินให้ยืม (Receivables Management) — แผน

สถานะ: **อนุมัติ 2026-12-02** (แบบ ก., ตัดหนี้สูญรับรู้เป็นรายจ่าย, ลูกหนี้แสดงแยกบน Dashboard, ขอบเขต R1–R3) · R1–R3 พัฒนาแล้ว TESTING (local) · ยังไม่ push/deploy · R4 (LINE/AI, งวดรับคืน) ยังไม่เริ่ม

## 1. ความต้องการ (ผู้ใช้ 2026-12-02)

เพิ่มโมดูลเฉพาะสำหรับ **การให้ผู้อื่นยืมเงิน การรับเงินคืน และติดตามยอดค้าง** โดยไม่กระทบระบบรายรับรายจ่ายเดิม

ปัจจุบัน business-rules §3.3 รองรับเฉพาะ "เรายืมเงินคนอื่น" (บัญชี LOAN = หนี้สิน) และระบุว่าการให้ผู้อื่นยืม **ไม่อยู่ในขอบเขต ต้องขออนุมัติ schema ก่อน**

## 2. หลักการทางบัญชี

| เหตุการณ์ | ผลต่อเงินในบัญชี | รายรับ/รายจ่าย | ยอดลูกหนี้ |
|---|---|---|---|
| ให้ยืม (LEND) | ลดบัญชีสินทรัพย์ที่จ่ายออก | **ไม่ใช่รายจ่าย** | เพิ่ม |
| รับเงินคืนเงินต้น (COLLECT) | เพิ่มบัญชีสินทรัพย์ที่รับเข้า | **ไม่ใช่รายรับ** | ลด |
| ดอกเบี้ยรับ (ถ้ามี) | เพิ่มบัญชีสินทรัพย์ | INCOME เดิม (หมวด "ดอกเบี้ยรับ") พร้อมผูก receivable_id | ไม่เปลี่ยน |
| ตัดหนี้สูญ / ยกหนี้ (WRITE_OFF) | ไม่มีเงินเคลื่อนไหว | ดูคำถามข้อ 7.2 | ลดจนเป็น 0 |
| ยกเลิกรายการที่บันทึกผิด | กลับรายการ (reversal_of) ตามกลไกเดิม | ตามรายการต้นฉบับ | คำนวณใหม่ |

- ยอดลูกหนี้คงค้าง = Σ LEND − Σ COLLECT − Σ WRITE_OFF ของรายการที่มีผลจริง (ไม่นับรายการที่ถูกกลับรายการ) — **คำนวณจาก Transactions** เหมือนยอดบัญชี
- ลูกหนี้เป็นสินทรัพย์ แต่ **ไม่นับใน "เงินที่ใช้ได้จริง"** และแสดงแยกบน Dashboard
- กระแสเงินสด (cashFlow) ลดเมื่อให้ยืมและเพิ่มเมื่อรับคืน เพราะเงินออก/เข้าบัญชีจริง แต่ยอดรายรับ/รายจ่าย/งบใช้จ่าย/Pivot รายรับรายจ่ายเดิม **ไม่เปลี่ยน**
- รับคืนเกินยอดค้างถูกปฏิเสธ (ส่วนเกินให้บันทึกเป็น INCOME ดอกเบี้ยรับแยก)

## 3. ทางเลือกการออกแบบ

| | ก. ตารางเฉพาะ + ประเภทธุรกรรมใหม่ (**แนะนำ**) | ข. ประเภทบัญชี RECEIVABLE (เลียนแบบ LOAN) |
|---|---|---|
| โครงสร้าง | ชีต Debtors + Receivables, Transactions ต่อท้าย 3 คอลัมน์, transaction_type ใหม่ LEND / COLLECT / WRITE_OFF | เพิ่ม enum `RECEIVABLE` ใน Accounts หนึ่งบัญชีต่อลูกหนี้; ให้ยืม = TRANSFER |
| ติดตามหลายก้อนต่อคน / วันครบกำหนด / ค้างเกินกำหนด | ได้ | ไม่ได้ (ยอดรวมต่อคนเท่านั้น) |
| ปนกับรายการบัญชีเงินจริง | ไม่ปน | ลูกหนี้ไปโผล่ในตัวเลือกบัญชีทุกฟอร์ม |
| ขนาดงาน | ปานกลาง | เล็ก |

ข้อเสนอนี้ใช้ทางเลือก **ก.** เพราะผู้ใช้ต้องการโมดูลเฉพาะและติดตามยอดค้าง

## 4. Schema ที่เสนอ (ชีตใหม่ + ต่อท้าย header เดิม ไม่ย้าย/ลบคอลัมน์เดิม)

```text
Debtors: debtor_id, debtor_name, is_active, note, created_at, updated_at
Receivables: receivable_id, lend_date, debtor_id, debtor_name, owner_id, owner_name, item_name, description, due_date, amount_lent, amount_collected, amount_written_off, outstanding_amount, receivable_status, is_overdue, settled_date, note, created_at, updated_at
Transactions: ... (เดิม 27 คอลัมน์), receivable_id, debtor_id, debtor_name
```

| Table | Column | Type | Kind | คำอธิบาย |
|---|---|---|---|---|
| Debtors | debtor_id | ID | PK | running number |
| Debtors | debtor_name | Text ≤100 | INPUT | ชื่อผู้ยืม (ไม่เก็บเลขบัตรประชาชน/เบอร์/เลขบัญชี) |
| Receivables | lend_date | Date | INPUT | วันที่ให้ยืมครั้งแรก |
| Receivables | debtor_id / debtor_name | ID / Text | FK / PROJ | ผู้ยืม |
| Receivables | owner_id / owner_name | ID / Text | FK / PROJ | เจ้าของเงินในครอบครัว |
| Receivables | item_name, description | Text | INPUT | เช่น "ยืมค่าเทอม" |
| Receivables | due_date | Date | INPUT | วันนัดคืน (ว่างได้ ไม่สร้างวันที่เทียม) |
| Receivables | amount_lent / amount_collected / amount_written_off / outstanding_amount | Money | DERIVED | คำนวณใหม่ทุกครั้งที่มี activity |
| Receivables | receivable_status | Enum | DERIVED | `OPEN`, `PARTIAL`, `SETTLED`, `WRITTEN_OFF` |
| Receivables | is_overdue | Bool | DERIVED | ยังค้างและเลย due_date (คำนวณสดตอนอ่านด้วย) |
| Receivables | settled_date | Date | DERIVED | วันที่ยอดค้างเป็น 0 |
| Transactions | receivable_id | ID | INPUT | FK → Receivables; บังคับสำหรับ LEND/COLLECT/WRITE_OFF, ว่างได้สำหรับ INCOME ดอกเบี้ยรับ, ห้ามใช้กับประเภทอื่น |
| Transactions | debtor_id / debtor_name | ID / Text | PROJ | คัดลอกจาก Receivables เพื่อ Pivot ไม่ต้อง join |

กฎประเภทธุรกรรมใหม่ (ต่อ business-rules §3.2):

| transaction_type | from | to | category | หมายเหตุ |
|---|---|---|---|---|
| LEND | สินทรัพย์ | ว่าง | ว่าง | ให้ยืมเพิ่มในก้อนเดิมได้ |
| COLLECT | ว่าง | สินทรัพย์ | ว่าง | ≤ ยอดค้าง ณ ขณะบันทึก |
| WRITE_OFF | ว่าง | ว่าง | ตามข้อ 7.2 | ต้องมี note, ≤ ยอดค้าง |

- การสร้างลูกหนี้ = เขียน Receivables + LEND แรกใน Operation เดียว (idempotency_key, LockService, OperationJournal ตามเดิม)
- เพิ่ม `Debtors`, `Receivables` ใน AUTO_CREATE_SHEETS (สร้างเมื่อเขียนครั้งแรก); header Transactions ใหม่เติมด้วยกลไก LEGACY_HEADERS เดิม — แถวเดิมอ่านค่าว่าง **ไม่ต้อง migration**
- เปลี่ยนชื่อลูกหนี้ → refresh debtor_name ใน Receivables/Transactions ผ่าน ProjectionService (NAME_PROJECTIONS)
- กลับรายการ LEND ได้เฉพาะเมื่อไม่ทำให้ยอดค้างติดลบ (ต้องกลับ COLLECT ที่เกี่ยวข้องก่อน)

## 5. ขอบเขตงาน

| ระยะ | งาน |
|---|---|
| R1 | Backend: Config/Ledger/Transactions rules, ReceivableService.gs (สร้าง/รับคืน/ตัดหนี้/ยกเลิก/แก้ข้อมูล, คำนวณยอด), Debtors master + projection; unit tests |
| R2 | หน้า `ลูกหนี้` (PageReceivables.html ใต้เมนู "เพิ่มเติม"): รายการลูกหนี้ กรองสถานะ/ผู้ยืม/ค้างเกินกำหนด, ฟอร์มให้ยืม/รับคืน, ประวัติต่อก้อน; Dashboard การ์ด "ลูกหนี้คงค้าง" แยกจากเงินใช้ได้จริง; ฟอร์มรายการเดิมซ่อน LEND/COLLECT/WRITE_OFF (บันทึกได้จากหน้าลูกหนี้เท่านั้น) |
| R3 | รายงาน/Export CSV ลูกหนี้ตามผู้ยืม และอายุหนี้ (aging: ยังไม่ถึงกำหนด, 1–30, 31–90, >90 วัน); อัปเดต AI-USER-GUIDE + build:help |
| R4 (ภายหลัง แยกอนุมัติ) | LINE / Integration API / AI เช่น "ให้สมชายยืม 500" ; แผนรับคืนเป็นงวด |

## 6. การทดสอบ (ตาม AGENTS §16)

- ให้ยืม 1,000 จากธนาคาร → เงินธนาคาร −1,000, รายรับ/รายจ่ายเดือนนั้นไม่เปลี่ยน, ยอดลูกหนี้ 1,000, เงินใช้ได้จริงลด 1,000
- รับคืนบางส่วน 300 แล้ว 700 → PARTIAL → SETTLED, settled_date ถูกต้อง; รับคืนเกินยอดถูกปฏิเสธ
- ให้ยืมเพิ่มในก้อนเดิม, หลายก้อนต่อผู้ยืม, หลายผู้ยืม
- เลย due_date → is_overdue; ไม่มี due_date → ไม่ overdue
- กลับรายการ COLLECT → ยอดค้างกลับมา; กลับ LEND ที่ทำให้ติดลบถูกปฏิเสธ
- ตัดหนี้สูญ → WRITTEN_OFF และผลต่อรายจ่ายตามข้อ 7.2
- retry ด้วย idempotency key เดิมไม่สร้างซ้ำ; key เดิม payload ต่างถูกปฏิเสธ; ล้มเหลวกลางทางกู้คืนได้
- เปลี่ยนชื่อผู้ยืม → ชื่อในทุกตารางตรงกัน ID ไม่เปลี่ยน
- งบใช้จ่าย/Pivot รายรับรายจ่าย/รายงานเดิมผลไม่เปลี่ยน (regression `npm test` ทั้งชุด), งบจำนวนการเรียก Sheets ใน performance.test
- Browser preview (`npm run dev`) desktop + mobile, XSS ผ่านชื่อผู้ยืม, ไม่มี HTML id ซ้ำ

## 7. คำถามที่ต้องตัดสินใจก่อนเริ่ม

1. อนุมัติทางเลือก ก. และ schema ข้อ 4 หรือไม่
2. ตัดหนี้สูญ/ยกหนี้: (ก) รับรู้เป็นรายจ่ายหมวด "หนี้สูญ" (ข) ไม่รับรู้เป็นรายจ่าย แค่ปิดยอด
3. ลูกหนี้คงค้างนับรวมใน "สินทรัพย์รวม" บน Dashboard หรือแสดงแยกอย่างเดียว
4. ขอบเขตรอบแรก R1–R3 (LINE/AI และงวดรับคืนเป็นรอบถัดไป)

## 8. ผลกระทบ / ความเสี่ยง

- ไม่แก้ข้อมูลเดิม; ชีตใหม่สร้างเมื่อใช้ครั้งแรก; คอลัมน์ Transactions ต่อท้าย
- Ledger.effectsOf เพิ่ม case ใหม่ — โค้ดที่ switch ตามประเภท (รายงาน, AiService, ApiDraftService, LINE) ต้องตรวจว่าไม่ throw/ไม่นับผิดเมื่อพบประเภทใหม่
- Apps Script โค้ดรุ่นเก่า (ก่อน deploy) ที่อ่าน Transactions ซึ่งมี LEND จะ throw `ประเภทธุรกรรมไม่ถูกต้อง` → ห้ามบันทึกลูกหนี้บน Production ก่อน deploy โค้ดใหม่ครบ
- ค่า derived ใน Receivables อัปเดตเมื่อมี activity (เหมือน PaymentSchedules); หน้าจอคำนวณสดจาก Transactions เป็นหลัก

## 9. ผลการพัฒนา R1–R3 (2026-12-02)

- เพิ่มสถานะ `CANCELLED` (LEND ทั้งหมดถูกกลับรายการ) นอกจาก 4 สถานะที่เสนอ เพื่อไม่แสดงก้อนที่บันทึกผิดเป็น "รับคืนครบ"
- ดอกเบี้ยรับบันทึกเป็น INCOME ที่มี receivable_id ผ่านหน้าลูกหนี้ (ปุ่ม "ดอกเบี้ยรับ")
- หน้าลูกหนี้อยู่ในเมนูหลัก "ลูกหนี้" ถัดจาก "แผนชำระ" (ย้ายจาก "เพิ่มเติม" ตามคำขอผู้ใช้ 2026-12-02); ธุรกรรมลูกหนี้แสดง/กรองได้ในหน้ารายการ แต่ไม่อยู่ในฟอร์มบันทึกและแก้ไขไม่ได้ (กลับรายการได้)
- Dashboard: `api_dashboard.receivables` คำนวณจาก Transactions ที่อ่านแล้ว จึงไม่เพิ่มการเรียก Sheets
- CSV ลูกหนี้สร้างฝั่ง client ตามตัวกรองที่แสดง (ป้องกัน formula injection)
- ยังไม่ได้ทดสอบ: Apps Script จริง (/dev), Pivot บน Google Sheets จริง, การเขียนพร้อมกันจริง, ดาวน์โหลด CSV ใน iframe ของ Apps Script
