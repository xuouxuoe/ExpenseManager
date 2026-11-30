# Test report

| TC | Requirement | วิธี / Expected | Actual | Status / Evidence |
|---|---|---|---|---|
| TC-BASE-001 | REQ-X-003 | npm test; เดิมทั้งหมดผ่าน | 320 tests, 320 pass, 0 fail | PASS; exports/rich-menu-baseline-tests.txt (local ignored) |
| TC-LINE-REAL | REQ-A-003,REQ-X-002 | LINE iOS/Android keyboard + real Apps Script/Sheets | ยังไม่ได้รัน | NOT_RUN; ISSUE-001 |

สภาพแวดล้อม: Node tests/gas-shim.js, fake Spreadsheet/Cache/UrlFetch. ไม่ใช้ฐานข้อมูลหรือ provider จริง. Race condition บน Google/real LINE layout ต้องตรวจเพิ่มใน staging; ไม่ถือว่าผ่านจาก mock
