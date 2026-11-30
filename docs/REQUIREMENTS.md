# Requirements — LINE enhancement

ทุกข้อเป็น local implementation acceptance; physical LINE/Apps Script staging แยกออกจาก automated acceptance

| ID | ความต้องการ / Acceptance criteria |
|---|---|
| REQ-A-001 | รายการประจำแสดงเฉพาะแม่แบบจริงของ client/user; ไม่มี AI และไม่มี demo records |
| REQ-A-002 | CRUD ชื่อ/type/account/category/optional amount/order/active; ป้องกัน foreign owner และ invalid master |
| REQ-A-003 | เลือกแบบ Postback + openKeyboard/fillInText ≤300; ยังไม่ส่ง/ไม่สร้าง draft/transaction; มี copy fallback |
| REQ-A-004 | แบ่งหน้า; disabled/deleted ไม่ให้เลือก; ข้อความที่ส่งเองใช้ AI/draft เดิม |
| REQ-B-001 | เพิ่มรายการผ่อน เปิดแบบฟอร์ม; structured input ถูก router จับก่อน AI แม้ข้อมูลผิด |
| REQ-B-002 | ต้องกรอก name/total/count/start/account/category; ตรวจ masters และ owner จริง; ห้ามเดาข้อมูล |
| REQ-B-003 | preview ใช้ PaymentPlanner เดิม: satang/last installment/calendar/year/month-end; ยังไม่สร้างแผนจริง |
| REQ-B-004 | confirm/cancel/expired/duplicate และ webhook retry ใช้ durable idempotency; สร้างแผนครั้งเดียว |
| REQ-C-001 | งบ/ทริป แสดง create/spend และเลือก budget/trip โดยไม่ใช้ AI |
| REQ-C-002 | create structured budget/trip ตรวจครบ → preview → confirm เท่านั้น; ใช้ Budgets/ApiDrafts เดิม |
| REQ-C-003 | แสดงเฉพาะงบ active ของ owner พร้อม total/spent/remaining/status; pagination |
| REQ-C-004 | spending ต้องมี context ผูก client/channel/Budget ID ตรวจซ้ำเมื่อยืนยัน; รายการเชื่อมงบครั้งเดียว |
| REQ-C-005 | คงเหลือคำนวณเฉพาะรายการสำเร็จและ reversal; เตือนเกินงบก่อนยืนยัน ไม่มีการเปลี่ยนยอดเอง |
| REQ-X-001 | แยก postback/message; menu/read/structured/confirm/cancel ไม่เรียก AI หรือเพิ่ม usage |
| REQ-X-002 | ตรวจ channel/actor/owner/master/status/token/expiry; lock/idempotency และไม่ log secrets/ข้อความ |
| REQ-X-003 | regression คำสั่งเดิม/RECURRING/accounts/dashboard/AIquota; ไม่ deploy/push/เขียน DB จริง |
| REQ-X-004 | memory/user guide/migration/release/rollback ตรงกับโค้ดและผลทดสอบจริง |
