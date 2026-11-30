# คู่มือ LINE Rich Menu

สถานะปัจจุบันของงานพัฒนา ดู PROGRESS.md; ยังไม่ได้ deploy หรือเปลี่ยน LINE OA จริง

## ตั้งค่า Rich Menu ด้วยตัวเองภายหลัง release

ใน LINE OA Manager เลือก Message Action: A `รายการประจำ`, B `เพิ่มรายการผ่อน`, C `งบ/ทริป`; D `สรุป`, E `ยอดเงิน`, F `หนี้` ใช้คำสั่งเดิม. กำหนด LINE userId ที่อนุญาตและเจ้าของเริ่มต้นในหน้าเชื่อมต่อภายนอกก่อนใช้ฟังก์ชันใหม่

กดปุ่มแม่แบบแล้วแก้ข้อความในช่องพิมพ์ จากนั้นกดส่งเอง ระบบแสดงร่างให้ตรวจ กดยืนยันจึงบันทึก กดยกเลิกไม่บันทึก. หาก LINE ไม่เติมข้อความให้คัดลอกข้อความที่บอตตอบกลับ; openKeyboard/fillInText ต้อง LINE iOS/Android 12.6.0+ ไม่มี HTML dropdown ในแชต

## Release / migration / rollback

ไม่เพิ่มหรือย้าย header Sheets; configuration ใหม่ใช้ Settings เดิม. สำรอง source และทดสอบกับ local ก่อน ให้เจ้าของอนุญาต staging push/config อย่างชัดเจน แล้วทดสอบบัญชีทดสอบบน LINE จริงก่อน production. ห้ามใช้ initializeDatabase กับ production เพื่อทดสอบ

Rollback source ต้องใช้ commit ที่เลือกโดยเจ้าของและเก็บข้อมูลธุรกิจที่ยืนยันไปแล้ว; ห้ามลบธุรกรรม/แผน/งบหรือ reset ฐานข้อมูล. ปิด Rich Menu หรือกลับข้อความคำสั่งได้เมื่อเจ้าของอนุญาต config; Settings ใหม่ปล่อยไว้ได้ ไม่กระทบข้อมูลทางการเงินเดิม
