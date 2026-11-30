# Implementation plan

| Phase / Task | Dependency | Acceptance / Test | Status |
|---|---|---|---|
| P0-T1 Audit + baseline + memory | ไม่มี | ตรวจโมดูลจริง/เอกสาร/branch; npm test baseline | DONE |
| P1-T1 LINE router/builders | P0-T1 | REQ-X-001; unknown postback ไม่เข้า AI | TODO |
| P2-T1 Templates storage/CRUD/UI | P1-T1 | REQ-A-001..004; scoped CRUD/pagination/fallback | TODO |
| P3-T1 Structured installment | P1-T1 | REQ-B-001..004; rounding/yearend/monthend/confirm/retry | TODO |
| P4-T1 Budget creation/spending | P1-T1,P3-T1 | REQ-C-001..005; owner/context/overspend/cancel | TODO |
| P5-T1 Integration/regression | P2-T1,P3-T1,P4-T1 | REQ-X-002..003; all local tests, invalid/duplicate/foreign cases | TODO |
| P6-T1 Release docs/handover | P5-T1 | REQ-X-004; docs/API/UI review, diff clean of secrets | TODO |
| P6-T2 Real LINE/staging acceptance | P6-T1, user authorization/environment | Mobile keyboard + real Sheets race/retry, external delivery | BLOCKED |

ไม่ต้อง migration headers: ใช้ Settings สำหรับ template configuration และ ApiDrafts draft_json สำหรับร่างชนิดใหม่. แผน release/rollback อยู่ USER_GUIDE; local ผ่านไม่ได้แปลว่า LINE client จริงผ่านแล้ว
