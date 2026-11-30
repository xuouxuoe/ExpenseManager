# Decisions

## ADR-001 — reuse existing storage and transaction engine

2026-11-30: ใช้ Settings JSON configuration แยก client/channel สำหรับ Quick Templates; ไม่ใช้ RECURRING เพราะไม่ใช่ scheduled transaction. ทางเลือก QUICK_TEMPLATES Sheet ไม่เลือก เพราะ canonical Settings รองรับ config และไม่ต้องเปลี่ยน schema. ใช้ Operation lock/idempotency ป้องกัน config race; มีขอบเขตขนาด JSON. ApiDrafts เดิมเก็บร่าง, PaymentPlanner/Budgets เดิมเขียนข้อมูลจริงหลัง confirm

## ADR-002 — deterministic router before AI

2026-11-30: menu/postback/structured forms ใช้ rule based; natural language ที่ผู้ใช้ส่งหลังเลือกแม่แบบยังใช้ AiParser เดิม. Postback prefill ส่ง copy fallback ให้ client รุ่นเก่า; ไม่สร้าง draft หรือเรียก AI จากการเลือก

## ADR-003 — local safety and Git baseline

2026-11-30: ใช้ feature/line-rich-menu-enhancement ตามคำขอผู้ใช้ รักษา baseline dirty files ไม่ reset/force push. ไม่มี deployment/migration/credentials/config changes. เอกสารรุ่นใหม่อธิบายเฉพาะสิ่งที่ตรวจได้ local; remote HEAD จาก session ก่อนหน้าไม่ยืนยันว่า production deployed
