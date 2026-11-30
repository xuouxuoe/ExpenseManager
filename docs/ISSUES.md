# Issues

## ISSUE-001 — external acceptance unavailable

- พบ: 2026-11-30; Phase 6 / P6-T2; Status: DEFERRED
- รายละเอียด/ผลกระทบ: ไม่สามารถยืนยัน native LINE keyboard/Google Sheets concurrency ด้วย Node fake; ห้ามอ้างว่า production พร้อมใช้
- Error: ไม่มี runtime error; เป็น environment/authorization constraint
- Reproduce: local tests ใช้ tests/gas-shim.js ไม่มี LINE client หรือ Google network
- Root cause: ขอบเขตงานห้าม push/deploy/config/DB จริง
- ทดลอง/ผล: baseline local 320 tests ผ่าน; ไม่ได้ทดสอบ external
- ทางเลือกที่ใช้: บันทึก NOT_RUN พร้อม checklist สำหรับผู้ใช้ทดสอบ staging หลังอนุญาต
- ไฟล์: docs/TEST_REPORT.md, USER_GUIDE.md, HANDOVER.md
- ป้องกันซ้ำ: แยก local acceptance กับ external acceptance ทุกครั้ง
