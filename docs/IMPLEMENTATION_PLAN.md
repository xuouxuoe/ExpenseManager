# Implementation plan

| Phase / Task | Dependency | Acceptance / Test | Status |
|---|---|---|---|
| P0-T1 Audit + baseline + memory | ไม่มี | ตรวจโมดูลจริง/เอกสาร/branch; npm test baseline | DONE |
| P1-T1 LINE router/builders | P0-T1 | REQ-X-001; unknown postback ไม่เข้า AI; TC-X01 | DONE |
| P2-T1 Templates storage/CRUD/UI | P1-T1 | REQ-A-001..004; TC-A01..04,UI001 | DONE |
| P3-T1 Structured installment | P1-T1 | REQ-B-001..004; TC-B01..03,X02..04 | DONE |
| P4-T1 Budget creation/spending | P1-T1,P3-T1 | REQ-C-001..005; TC-C01..06,X02..04 | DONE |
| P5-T1 Integration/regression | P2-T1,P3-T1,P4-T1 | REQ-X-002..003;337/337 + local browser | DONE |
| P6-T1 Release docs/handover | P5-T1 | REQ-X-004; memory/user guide/release/rollback, scoped diff review | DONE |
| P6-T2 Real LINE/staging acceptance | P6-T1, user authorization/environment | Mobile keyboard + real Sheets race/retry, external delivery | BLOCKED |

ไม่ต้อง migration headers: ใช้ Settings สำหรับ template configuration และ ApiDrafts draft_json สำหรับร่างชนิดใหม่. แผน release/rollback อยู่ USER_GUIDE; local ผ่านไม่ได้แปลว่า LINE client จริงผ่านแล้ว

รวม 8 Tasks: DONE7/8 (87.5% ตามจำนวน Task) งาน local ที่อนุญาตครบแล้ว; P6-T2 BLOCKED เพื่อไม่รายงาน real LINE/Google ผ่านโดยไม่ได้ทดสอบ
