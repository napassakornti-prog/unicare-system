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
  'ยาแก้ปวด / ลดไข้ / คลายกล้ามเนื้อ',
  'ยาแก้แพ้ / ระบบทางเดินหายใจ',
  'ยาระบบทางเดินอาหาร / เกลือแร่',
  'ยาใช้ภายนอก / บรรเทาปวด / ยาดม',
  'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล',
];

export const MEDICINE_UNITS = ['แผง', 'ขวด', 'ซอง', 'ตลับ', 'หลอด', 'ห่อ', 'กล่อง', 'เม็ด', 'แคปซูล', 'แผ่น', 'ชิ้น', 'แอมพูล', 'ชุด', 'ม้วน'];

const MED_EN: Record<number, string> = {
  1: 'Paracetamol 500 mg (10 tabs/blister)',
  2: 'Mefenamic acid 500 mg (10 tabs/blister)',
  3: 'Muscle relaxant (10 tabs/blister)',
  4: 'Antihistamine tablet (10 tabs/blister)',
  5: 'Expectorant / Mucolytic cough syrup',
  6: 'Cough & throat lozenge',
  7: 'Antacid & mucosal protective tablet',
  8: 'Salol et Menthol mixture (Ya That Nam Khao)',
  9: 'Antidiarrheal tablet',
  10: 'Oral Rehydration Salts (ORS 3.3 g)',
  11: 'Electrolyte beverage powder (Sports)',
  12: 'Insect bite relief balm',
  13: 'Analgesic muscle cream 60 g',
  14: 'Liniment oil (Namman Muay)',
  15: 'Pain relief spray',
  16: 'Herbal nasal inhaler 2 ml',
  17: 'Aromatic ammonia spirit',
  18: 'Povidone-iodine wound solution',
  19: 'Normal saline 0.9% (NSS)',
  20: 'Alcohol 70% antiseptic',
  21: 'Cotton balls',
  22: 'Cotton swabs',
  23: 'Elastic adhesive bandage',
  24: 'Transparent medical tape',
  25: 'Sterile gauze pads',
};

const M = (n: number, name: string, category: string, stock: number, min: number, unit: string, expiry: string) => ({
  id: `MED-${String(n).padStart(3, '0')}`,
  name, en: MED_EN[n] || '', category, stock, min, unit,
  lot: `LOT-2569-${String(n).padStart(3, '0')}`,
  expiry,
  status: 'ปกติ',
});

// รายการเวชภัณฑ์ยา ตุลาคม 2569 (จัดหมวดหมู่ตามการใช้งาน)
export const INITIAL_MEDICINES = [
  // 1. ยาแก้ปวด / ลดไข้ / คลายกล้ามเนื้อ
  M(1, 'ยาแก้ปวด ชนิดเม็ด บรรจุ 10 เม็ด', 'ยาแก้ปวด / ลดไข้ / คลายกล้ามเนื้อ', 80, 20, 'แผง', '2027-12-31'),
  M(2, 'ยาแก้ปวดประจำเดือน บรรจุ 10 เม็ด', 'ยาแก้ปวด / ลดไข้ / คลายกล้ามเนื้อ', 20, 5, 'แผง', '2027-11-30'),
  M(3, 'ยาคลายกล้ามเนื้อ บรรจุ 10 เม็ด', 'ยาแก้ปวด / ลดไข้ / คลายกล้ามเนื้อ', 15, 5, 'แผง', '2027-10-31'),

  // 2. ยาแก้แพ้ / ระบบทางเดินหายใจ
  M(4, 'ยาแก้แพ้ชนิดเม็ด บรรจุ 10 เม็ด', 'ยาแก้แพ้ / ระบบทางเดินหายใจ', 50, 15, 'แผง', '2028-03-31'),
  M(5, 'ยาแก้ไอละลายเสมหะ', 'ยาแก้แพ้ / ระบบทางเดินหายใจ', 14, 4, 'ขวด', '2027-10-31'),
  M(6, 'ยาอมแก้ไอ แก้เจ็บคอ', 'ยาแก้แพ้ / ระบบทางเดินหายใจ', 8, 2, 'แผง', '2028-01-31'),

  // 3. ยาระบบทางเดินอาหาร / เกลือแร่
  M(7, 'ยาลดกรดและเคลือบแผลในกระเพาะอาหาร', 'ยาระบบทางเดินอาหาร / เกลือแร่', 30, 10, 'แผง', '2028-02-28'),
  M(8, 'ยาฆ่าเชื้อระบบทางเดินอาหาร (ยาธาตุน้ำขาว)', 'ยาระบบทางเดินอาหาร / เกลือแร่', 15, 5, 'ขวด', '2027-11-30'),
  M(9, 'ยาบรรเทาอาการท้องเสีย (หยุดถ่าย)', 'ยาระบบทางเดินอาหาร / เกลือแร่', 30, 10, 'แผง', '2028-04-30'),
  M(10, 'เครื่องดื่มเกลือแร่ชนิดผง แก้ท้องร่วง ปริมาณ 3.3 กรัม', 'ยาระบบทางเดินอาหาร / เกลือแร่', 8, 2, 'ซอง', '2028-04-30'),
  M(11, 'เครื่องดื่มเกลือแร่ชนิดผง สำหรับผู้สูญเสียเหงื่อจากการออกกำลังกาย', 'ยาระบบทางเดินอาหาร / เกลือแร่', 8, 2, 'ซอง', '2028-04-30'),

  // 4. ยาใช้ภายนอก / บรรเทาปวด / ยาดม
  M(12, 'ยาแก้แมลงสัตว์กัดต่อย', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 40, 10, 'ตลับ', '2028-05-31'),
  M(13, 'ยานวดบรรเทาอาการปวดกล้ามเนื้อ ขนาด 60 กรัม', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 20, 5, 'หลอด', '2028-02-28'),
  M(14, 'น้ำมันมวย', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 15, 5, 'ขวด', '2028-07-31'),
  M(15, 'สเปรย์บรรเทาปวด', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 4, 1, 'ขวด', '2028-03-31'),
  M(16, 'ยาดมชนิดหลอด ปริมาตร 2 มล.', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 60, 15, 'หลอด', '2028-06-30'),
  M(17, 'แอมโมเนียหอม', 'ยาใช้ภายนอก / บรรเทาปวด / ยาดม', 15, 5, 'ขวด', '2028-06-30'),

  // 5. เวชภัณฑ์ / ทำแผลและปฐมพยาบาล
  M(18, 'ยาใส่แผลสด', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 8, 2, 'ขวด', '2028-06-30'),
  M(19, 'น้ำเกลือล้างแผล', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 10, 3, 'ขวด', '2028-01-31'),
  M(20, 'แอลกอฮอล์เช็ดแผล', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 12, 4, 'ขวด', '2028-09-30'),
  M(21, 'สำลีก้อน', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 8, 2, 'ห่อ', '2029-01-31'),
  M(22, 'สำลีก้านไม้', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 10, 3, 'ห่อ', '2029-01-31'),
  M(23, 'พลาสเตอร์ปิดแผลชนิดผ้ายืด', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 9, 3, 'กล่อง', '2029-01-31'),
  M(24, 'เทปใสแต่งแผล', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 15, 5, 'กล่อง', '2029-01-31'),
  M(25, 'ผ้าก๊อซปิดแผล', 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล', 10, 3, 'กล่อง', '2028-08-31'),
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
    meds: ['ยาแก้ปวด ชนิดเม็ด บรรจุ 10 เม็ด'],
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
