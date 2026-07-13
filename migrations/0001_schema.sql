-- Migration 0001: Initial Tasks Schema and Seed Data

CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    desc TEXT,
    assignee TEXT NOT NULL,
    createdDate TEXT NOT NULL,
    deadline TEXT NOT NULL,
    status TEXT NOT NULL
);

-- Seed initial tasks if they don't exist
INSERT OR IGNORE INTO tasks (id, title, desc, assignee, createdDate, deadline, status) VALUES 
('task-1', 'ออกแบบ UX/UI หน้าแรกของระบบสำหรับลูกค้า', 'ร่างแบบ Wireframe และกำหนดสีของธีมสว่าง (Light Glassmorphism) ให้ทีมพัฒนาตรวจสอบความถูกต้อง', 'somchai', '2026-07-10', '2026-07-18', 'todo'),
('task-2', 'พัฒนาหน้าจอแก้ไขโปรไฟล์และเชื่อมต่อ API', 'เขียนโค้ด React ส่วนการแก้ไขรูปภาพโปรไฟล์ รายละเอียดติดต่อ และประวัติการทำงานของพนักงาน', 'somchai', '2026-07-11', '2026-07-14', 'inprogress'),
('task-3', 'เขียนเอกสารคู่มือการจัดซื้อสินค้าสำหรับพนักงานใหม่', 'ทำสรุปขั้นตอนการขอซื้อและเบิกจ่ายเงินทุน รวมถึงการประสานงานกับแผนกบัญชีและการเงิน', 'somsri', '2026-07-09', '2026-07-13', 'review'),
('task-4', 'แก้ไขบั๊กการดึงสถิติ Dashboard ย้อนหลัง', 'พบปัญหาเมื่อผู้ใช้เลือกช่วงเวลานานกว่า 3 เดือน ข้อมูลจะแสดงผลเพี้ยน แก้ไขใน SQL query และแคชข้อมูล', 'wichai', '2026-07-08', '2026-07-12', 'done'),
('task-5', 'จัดทำแผนการตลาดออนไลน์สำหรับไตรมาส 3', 'คิดกลยุทธ์การยิงโฆษณาในสื่อสังคมออนไลน์ ตั้งงบประมาณ และกำหนดกลุ่มเป้าหมายเชิงลึก', 'somsri', '2026-07-13', '2026-07-20', 'todo'),
('task-6', 'เตรียมสไลด์นำเสนอเป้าหมายรายสัปดาห์ต่อผู้บริหาร', 'รวบรวมรายงานความก้าวหน้าโครงการจากพนักงานทุกคน สรุปปัญหาอุปสรรคและแผนการแก้ไขด่วน', 'wichai', '2026-07-12', '2026-07-11', 'todo');
