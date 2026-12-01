export const USER_ROLES = ['นักศึกษา', 'อาจารย์', 'เจ้าหน้าที่', 'บุคลากร'] as const;

export const CLINIC_PHONE = '0864584367';
export const EMERGENCY_HOTLINE = '1669';

export const SERVICE_TIME_SLOTS = [
  'ช่วงเช้า 08:30–12:00 น.',
  'ช่วงบ่าย 13:00–16:30 น.',
] as const;

export const STANDARD_FACULTIES = [
  'คณะวิศวกรรมศาสตร์และเทคโนโลยีอุตสาหกรรม',
  'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
  'คณะเทคโนโลยีการเกษตร',
  'คณะบริหารศาสตร์',
  'คณะศิลปศาสตร์',
  'สำนักงานอธิการบดี / หน่วยงานกลาง',
  'อื่นๆ'
];

export const INITIAL_STUDENTS: any[] = [];

export const INITIAL_VISITS: any[] = [];

export const INITIAL_BEDS = [
  { id: 'BED-01', name: 'เตียง 1 (โซนชาย)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-02', name: 'เตียง 2 (โซนชาย)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-03', name: 'เตียง 3 (โซนหญิง)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-04', name: 'เตียง 4 (โซนหญิง)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-05', name: 'เตียง 5 (สำรองฉุกเฉิน)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-06', name: 'เตียง 6 (สำรองฉุกเฉิน)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null }
];

export const MEDICINE_CATEGORIES = [
  'ยาแก้ปวด/ลดไข้',
  'ยาระบบทางเดินอาหาร',
  'ยาแก้แพ้/ยาระบบทางเดินหายใจ',
  'ยาฆ่าเชื้อ',
  'ยาภายนอก/ยาทา',
  'ยาหยอดตา/ยาหยอดหู',
  'ยาสามัญประจำบ้านแผนโบราณ',
  'ยาฉุกเฉิน',
  'เวชภัณฑ์/อุปกรณ์',
  'วิตามิน/เกลือแร่',
];

export const MEDICINE_UNITS = ['เม็ด', 'แคปซูล', 'ขวด', 'หลอด', 'ซอง', 'กล่อง', 'แผ่น', 'ชิ้น', 'ห่อ', 'แอมพูล', 'ชุด', 'ม้วน'];

const MED_EN: Record<number, string> = {
  1: 'Paracetamol 500 mg', 2: 'Paracetamol syrup 120 mg/5 ml', 3: 'Ibuprofen 400 mg', 4: 'Mefenamic acid 500 mg', 5: 'Diclofenac 25 mg',
  6: 'Aluminium-Magnesium antacid suspension', 7: 'Carminative mixture (red)', 8: 'Antacid tablet (Simethicone-Aluminium)', 9: 'Simethicone 80 mg', 10: 'Omeprazole 20 mg',
  11: 'Oral Rehydration Salts (ORS)', 12: 'Activated charcoal', 13: 'Dimenhydrinate 50 mg', 14: 'Senna capsule',
  15: 'Chlorpheniramine (CPM) 4 mg', 16: 'Loratadine 10 mg', 17: 'Cetirizine 10 mg', 18: 'Brown mixture (cough syrup)', 19: 'Bromhexine 8 mg', 20: 'Pseudoephedrine 60 mg', 21: 'Throat lozenge',
  22: 'Amoxicillin 500 mg', 23: 'Azithromycin 250 mg',
  24: 'Povidone-iodine (Betadine) 30 ml', 25: 'Alcohol 70% 450 ml', 26: 'Medicated oil (Balm)', 27: 'Calamine lotion', 28: 'Diclofenac gel', 29: 'Hydrocortisone cream 1%',
  30: 'Artificial tears', 31: 'Isosorbide dinitrate 5 mg (sublingual)', 32: 'Salbutamol inhaler', 33: 'Normal saline 0.9% 500 ml (wound irrigation)',
  34: 'Sterile gauze', 35: 'Adhesive bandage', 36: 'Cotton balls', 37: 'Elastic bandage', 38: 'Surgical mask', 39: 'Medical examination gloves', 40: 'Cooling gel pad', 41: 'Vitamin C 500 mg',
};

const M = (n: number, name: string, category: string, stock: number, min: number, unit: string, expiry: string) => ({
  id: `MED-${String(n).padStart(3, '0')}`,
  name, en: MED_EN[n] || '', category, stock, min, unit,
  lot: `LOT-2026-${String(n).padStart(3, '0')}`,
  expiry,
  status: 'ปกติ',
});

export const INITIAL_MEDICINES = [
  // ยาแก้ปวด/ลดไข้
  M(1, 'พาราเซตามอล 500 มก.', 'ยาแก้ปวด/ลดไข้', 500, 100, 'เม็ด', '2027-12-15'),
  M(2, 'พาราเซตามอลน้ำเชื่อม 120 มก./5 มล.', 'ยาแก้ปวด/ลดไข้', 30, 10, 'ขวด', '2027-09-30'),
  M(3, 'ไอบูโพรเฟน 400 มก.', 'ยาแก้ปวด/ลดไข้', 200, 50, 'เม็ด', '2027-10-10'),
  M(4, 'กรดเมเฟนามิก 500 มก.', 'ยาแก้ปวด/ลดไข้', 200, 50, 'แคปซูล', '2027-11-20'),
  M(5, 'ไดโคลฟีแนค 25 มก.', 'ยาแก้ปวด/ลดไข้', 100, 30, 'เม็ด', '2028-01-15'),
  // ยาระบบทางเดินอาหาร
  M(6, 'ยาธาตุน้ำขาว (ยาลดกรด อะลูมิเนียม-แมกนีเซียม)', 'ยาระบบทางเดินอาหาร', 120, 40, 'ขวด', '2027-11-12'),
  M(7, 'ยาธาตุน้ำแดง', 'ยาระบบทางเดินอาหาร', 60, 20, 'ขวด', '2027-12-01'),
  M(8, 'ยาเม็ดลดกรด (ไซเมทิโคน-อะลูมิเนียม)', 'ยาระบบทางเดินอาหาร', 300, 100, 'เม็ด', '2028-02-10'),
  M(9, 'ยาขับลมแก้ท้องอืด (ไซเมทิโคน 80 มก.)', 'ยาระบบทางเดินอาหาร', 200, 60, 'เม็ด', '2028-03-05'),
  M(10, 'โอเมพราโซล 20 มก.', 'ยาระบบทางเดินอาหาร', 150, 40, 'แคปซูล', '2027-10-25'),
  M(11, 'เกลือแร่ผงละลายน้ำ (ORS)', 'วิตามิน/เกลือแร่', 150, 50, 'ซอง', '2028-04-01'),
  M(12, 'ยาแก้ท้องเสีย (ผงถ่านแอกทิเวเตด)', 'ยาระบบทางเดินอาหาร', 150, 50, 'เม็ด', '2028-05-15'),
  M(13, 'ยาแก้คลื่นไส้อาเจียน (ไดเมนไฮดริเนต 50 มก.)', 'ยาระบบทางเดินอาหาร', 100, 30, 'เม็ด', '2027-12-20'),
  M(14, 'ยาระบายมะขามแขก', 'ยาสามัญประจำบ้านแผนโบราณ', 100, 30, 'แคปซูล', '2027-08-18'),
  // ยาแก้แพ้/ระบบทางเดินหายใจ
  M(15, 'คลอร์เฟนิรามีน (ซีพีเอ็ม) 4 มก.', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 300, 100, 'เม็ด', '2028-05-05'),
  M(16, 'ลอราทาดีน 10 มก.', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 150, 50, 'เม็ด', '2028-02-28'),
  M(17, 'เซทิริซีน 10 มก.', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 150, 50, 'เม็ด', '2028-03-30'),
  M(18, 'ยาแก้ไอน้ำดำ', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 40, 15, 'ขวด', '2027-10-05'),
  M(19, 'ยาละลายเสมหะ (บรอมเฮกซีน 8 มก.)', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 150, 50, 'เม็ด', '2027-11-30'),
  M(20, 'ยาแก้คัดจมูก (เซโดอีเฟดรีน 60 มก.)', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 100, 30, 'เม็ด', '2027-09-15'),
  M(21, 'ยาอมแก้เจ็บคอ', 'ยาแก้แพ้/ยาระบบทางเดินหายใจ', 200, 60, 'เม็ด', '2028-01-20'),
  // ยาฆ่าเชื้อ
  M(22, 'อะม็อกซีซิลลิน 500 มก.', 'ยาฆ่าเชื้อ', 200, 50, 'แคปซูล', '2027-08-20'),
  M(23, 'อะซิโธรมัยซิน 250 มก.', 'ยาฆ่าเชื้อ', 60, 20, 'เม็ด', '2027-12-10'),
  // ยาภายนอก/ยาทา
  M(24, 'เบตาดีน (โพวิโดน-ไอโอดีน) 30 มล.', 'ยาภายนอก/ยาทา', 50, 20, 'ขวด', '2028-06-18'),
  M(25, 'แอลกอฮอล์ 70% 450 มล.', 'ยาภายนอก/ยาทา', 50, 20, 'ขวด', '2028-09-30'),
  M(26, 'ยาหม่องน้ำ', 'ยาภายนอก/ยาทา', 40, 15, 'ขวด', '2028-07-01'),
  M(27, 'ครีมทาแก้ผื่นคัน (คาลาไมน์โลชั่น)', 'ยาภายนอก/ยาทา', 40, 15, 'ขวด', '2028-04-20'),
  M(28, 'ยาทาแก้ปวดกล้ามเนื้อ (ไดโคลฟีแนคเจล)', 'ยาภายนอก/ยาทา', 40, 15, 'หลอด', '2028-02-14'),
  M(29, 'ยาทาแก้แมลงสัตว์กัดต่อย (ไฮโดรคอร์ติโซนครีม 1%)', 'ยาภายนอก/ยาทา', 30, 10, 'หลอด', '2028-03-12'),
  // ยาหยอด
  M(30, 'น้ำตาเทียม', 'ยาหยอดตา/ยาหยอดหู', 40, 15, 'ขวด', '2027-10-18'),
  // ยาฉุกเฉิน
  M(31, 'ยาอมใต้ลิ้น (ไอโซซอร์ไบด์ไดไนเตรต 5 มก.)', 'ยาฉุกเฉิน', 30, 10, 'เม็ด', '2027-09-09'),
  M(32, 'ยาพ่นขยายหลอดลม (ซัลบูทามอล)', 'ยาฉุกเฉิน', 10, 4, 'ขวด', '2027-12-30'),
  M(33, 'น้ำเกลือล้างแผล (นอร์มอลซาไลน์ 0.9%) 500 มล.', 'เวชภัณฑ์/อุปกรณ์', 100, 30, 'ขวด', '2028-01-01'),
  // เวชภัณฑ์
  M(34, 'ผ้าก๊อซปลอดเชื้อ', 'เวชภัณฑ์/อุปกรณ์', 200, 60, 'ชิ้น', '2028-08-01'),
  M(35, 'พลาสเตอร์ปิดแผล', 'เวชภัณฑ์/อุปกรณ์', 300, 100, 'แผ่น', '2029-01-01'),
  M(36, 'สำลีก้อน', 'เวชภัณฑ์/อุปกรณ์', 30, 10, 'ห่อ', '2029-01-01'),
  M(37, 'ผ้ายืดพันเคล็ด', 'เวชภัณฑ์/อุปกรณ์', 40, 15, 'ม้วน', '2029-01-01'),
  M(38, 'หน้ากากอนามัย', 'เวชภัณฑ์/อุปกรณ์', 500, 150, 'ชิ้น', '2028-12-01'),
  M(39, 'ถุงมือยางทางการแพทย์', 'เวชภัณฑ์/อุปกรณ์', 20, 8, 'กล่อง', '2028-10-01'),
  M(40, 'แผ่นเจลลดไข้', 'เวชภัณฑ์/อุปกรณ์', 60, 20, 'แผ่น', '2028-06-01'),
  // วิตามิน
  M(41, 'วิตามินซี 500 มก.', 'วิตามิน/เกลือแร่', 200, 60, 'เม็ด', '2028-03-01'),
];

export const STANDARD_SYMPTOMS = [
  'มีไข้สูง (Fever > 38°C)',
  'ปวดศีรษะ / ไมเกรน (Headache / Migraine)',
  'เจ็บคอ / ไอ / มีน้ำมูก (Sore throat / Cough / Cold)',
  'ปวดท้องเกร็ง / กรดไหลย้อน (Abdominal pain / GERD)',
  'คลื่นไส้ / อาเจียน (Nausea / Vomiting)',
  'ท้องเสีย / ถ่ายเหลว (Diarrhea)',
  'ผื่นคัน / ลมพิษ / ภูมิแพ้ (Rash / Urticaria / Allergy)',
  'แผลถลอก / อุบัติเหตุ (Wound / Abrasion / Injury)',
  'ปวดกล้ามเนื้อ / ออฟฟิศซินโดรม (Myalgia / Office syndrome)',
  'เวียนศีรษะ / หน้ามืด / เป็นลม (Dizziness / Fainting)',
  'แน่นหน้าอก / หอบหืดเฉียบพลัน (Chest tightness / Asthma)'
];

// ชุดข้อมูลสำหรับทดสอบการสาธิตระบบ (Demo Data)
export const DEMO_STUDENTS = [
  { 
    id: '66010012', 
    role: 'นักศึกษา',
    name: 'นายธนกฤต วิทยานุสรณ์', 
    firstName: 'ธนกฤต',
    lastName: 'วิทยานุสรณ์',
    faculty: 'คณะวิศวกรรมศาสตร์และเทคโนโลยีอุตสาหกรรม', 
    department: 'วิศวกรรมคอมพิวเตอร์',
    year: 'ชั้นปีที่ 2', 
    blood: 'AB', 
    phone: '081-234-5678', 
    allergies: ['Penicillin', 'Aspirin'], 
    allergyReaction: 'ผื่นคัน ปากบวม แน่นหน้าอก',
    severeAllergies: true,
    emergencyContact: 'มารดา (089-111-2222)',
    visitsCount: 1
  },
  { 
    id: 'T-1002', 
    role: 'อาจารย์',
    name: 'ผศ.ดร.สมชาย เจริญสุข', 
    firstName: 'สมชาย',
    lastName: 'เจริญสุข',
    faculty: 'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ', 
    department: 'วิทยาศาสตร์สุขภาพ',
    blood: 'O', 
    phone: '082-987-6543', 
    allergies: ['Sulfa'], 
    allergyReaction: 'ลมพิษเฉียบพลัน คลื่นไส้',
    severeAllergies: false,
    emergencyContact: 'ภรรยา (088-333-4444)',
    visitsCount: 1
  },
  { 
    id: 'STF-501', 
    role: 'เจ้าหน้าที่',
    name: 'นางปราณี วงศ์สว่าง', 
    firstName: 'ปราณี',
    lastName: 'วงศ์สว่าง',
    faculty: 'สำนักงานอธิการบดี / หน่วยงานกลาง', 
    department: 'กองบริการการศึกษา',
    blood: 'B', 
    phone: '086-555-7788', 
    allergies: [], 
    allergyReaction: '',
    severeAllergies: false,
    emergencyContact: 'สามี (087-999-0000)',
    visitsCount: 1
  }
];

export const DEMO_VISITS = [
  { 
    id: 'VST-1001', 
    time: '09:30 น.', 
    patientId: '66010012', 
    studentId: '66010012', 
    studentName: 'นายธนกฤต วิทยานุสรณ์', 
    patientRole: 'นักศึกษา',
    faculty: 'คณะวิศวกรรมศาสตร์และเทคโนโลยีอุตสาหกรรม', 
    department: 'วิศวกรรมคอมพิวเตอร์',
    symptom: 'มีไข้สูง, ปวดศีรษะ', 
    triage: 'ด่วน', 
    status: 'นอนพักเตียง', 
    diagnosis: 'Acute URI / Fever', 
    meds: ['พาราเซตามอล 500 มก.'],
    bedId: 'BED-01',
    allergies: ['Penicillin', 'Aspirin'],
    allergyReaction: 'ผื่นคัน แน่นหน้าอก'
  }
];

export const DEMO_BEDS = [
  { id: 'BED-01', name: 'เตียง 1 (โซนชาย)', status: 'occupied', studentId: '66010012', studentName: 'นายธนกฤต วิทยานุสรณ์', symptom: 'มีไข้สูง, ปวดศีรษะ', timeIn: '09:30 น.' },
  { id: 'BED-02', name: 'เตียง 2 (โซนชาย)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-03', name: 'เตียง 3 (โซนหญิง)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-04', name: 'เตียง 4 (โซนหญิง)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-05', name: 'เตียง 5 (สำรองฉุกเฉิน)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null },
  { id: 'BED-06', name: 'เตียง 6 (สำรองฉุกเฉิน)', status: 'available', studentId: null, studentName: null, symptom: null, timeIn: null }
];
