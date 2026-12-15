import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ค่าเริ่มต้นสำหรับ Production บนคลาวด์ มหาวิทยาลัยกาฬสินธุ์
export const DEFAULT_SUPABASE_URL = 'https://sjdnvqosivwyxhsqbftd.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_8Zs82KhXLJP7IjMbSDhl6w_uIicmNFD';

export function getSupabaseConfig(): { url: string; key: string } {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';
  return {
    url: (envUrl || DEFAULT_SUPABASE_URL).trim(),
    key: (envKey || DEFAULT_SUPABASE_ANON_KEY).trim(),
  };
}

let cachedClient: SupabaseClient | null = null;
let lastUrl = '';
let lastKey = '';

export function getSupabase(): SupabaseClient | null {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) return null;
  if (cachedClient && lastUrl === url && lastKey === key) {
    return cachedClient;
  }
  try {
    cachedClient = createClient(url, key);
    lastUrl = url;
    lastKey = key;
    return cachedClient;
  } catch (err) {
    console.error('Failed to create Supabase client:', err);
    return null;
  }
}

export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { success: false, message: 'ยังไม่ได้ระบุ Supabase Project URL หรือ Anon Key' };
  }
  try {
    // ตรวจสอบความสมบูรณ์ของตารางสำคัญทั้งหมดในระบบ (medicines, beds, students, visits, requests)
    const requiredTables = ['medicines', 'beds', 'students', 'visits', 'requests'];
    const missing: string[] = [];
    for (const t of requiredTables) {
      const { error } = await supabase.from(t).select('id').limit(1);
      if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
        missing.push(t);
      }
    }
    if (missing.length > 0) {
      return { 
        success: false, 
        message: `เชื่อมต่อ Supabase ได้แล้ว แต่ยังไม่ได้สร้างตาราง: ${missing.join(', ')} (กรุณานำ SQL Script ไปรันใน SQL Editor)` 
      };
    }
    return { success: true, message: 'เชื่อมต่อฐานข้อมูลคลาวด์ Supabase และตรวจพบทุกตารางสมบูรณ์แล้ว' };
  } catch (err: any) {
    return { success: false, message: `เชื่อมต่อไม่สำเร็จ: ${err?.message || 'Network Error'}` };
  }
}

// อัปโหลดข้อมูลจาก Local ขึ้น Supabase Cloud
export async function syncLocalToSupabase(data: {
  students: any[];
  medicines: any[];
  visits: any[];
  beds: any[];
}): Promise<{ success: boolean; message: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { success: false, message: 'กรุณาตั้งค่า Supabase URL และ Anon Key ก่อนซิงค์' };
  }
  try {
    if (data.medicines && data.medicines.length > 0) {
      const { error } = await supabase.from('medicines').upsert(data.medicines.map(m => ({
        id: m.id,
        name: m.name,
        category: m.category,
        stock: m.stock,
        min: m.min,
        unit: m.unit,
        lot: m.lot,
        expiry: m.expiry,
        status: m.status
      })));
      if (error) throw error;
    }

    if (data.beds && data.beds.length > 0) {
      const { error } = await supabase.from('beds').upsert(data.beds.map(b => ({
        id: b.id,
        name: b.name,
        status: b.status,
        student_id: b.studentId,
        student_name: b.studentName,
        symptom: b.symptom,
        time_in: b.timeIn
      })));
      if (error) throw error;
    }

    if (data.students && data.students.length > 0) {
      const { error } = await supabase.from('students').upsert(data.students.map(s => ({
        id: s.id,
        role: s.role || 'นักศึกษา',
        name: s.name,
        first_name: s.firstName || '',
        last_name: s.lastName || '',
        faculty: s.faculty || '',
        department: s.department || '',
        year: s.year || '',
        blood: s.blood || '',
        phone: s.phone || '',
        allergies: s.allergies || [],
        allergy_reaction: s.allergyReaction || '',
        severe_allergies: !!s.severeAllergies,
        visits_count: s.visitsCount || 0
      })));
      if (error) throw error;
    }

    if (data.visits && data.visits.length > 0) {
      const { error } = await supabase.from('visits').upsert(data.visits.map(v => ({
        id: v.id,
        time: v.time,
        patient_id: v.patientId || v.studentId,
        student_id: v.studentId,
        student_name: v.studentName,
        patient_role: v.patientRole || 'นักศึกษา',
        faculty: v.faculty,
        department: v.department,
        symptom: v.symptom,
        triage: v.triage,
        status: v.status,
        diagnosis: v.diagnosis,
        meds: v.meds || [],
        bed_id: v.bedId,
        allergies: v.allergies || [],
        allergy_reaction: v.allergyReaction || '',
        ...(v.createdAt ? { created_at: v.createdAt } : {}),
      })));
      if (error) throw error;
    }

    return { success: true, message: 'ซิงค์ข้อมูลขึ้น Supabase Cloud สำเร็จเรียบร้อยแล้ว' };
  } catch (err: any) {
    return { success: false, message: `เกิดข้อผิดพลาดในการซิงค์: ${err?.message || 'Database error'}` };
  }
}

// SQL Script สำหรับสร้างตารางบน Supabase SQL Editor
export const SUPABASE_SCHEMA_SQL = `-- ========================================================
-- UniCare Intelligent Infirmary System: Supabase SQL Schema
-- มหาวิทยาลัยกาฬสินธุ์ (Kalasin University)
-- ========================================================

-- 1. ตารางทะเบียนผู้รับบริการ (นักศึกษา, อาจารย์, เจ้าหน้าที่, บุคลากร)
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  role TEXT DEFAULT 'นักศึกษา',
  name TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  faculty TEXT,
  department TEXT,
  year TEXT,
  blood TEXT,
  phone TEXT,
  allergies JSONB DEFAULT '[]'::jsonb,
  allergy_reaction TEXT,
  severe_allergies BOOLEAN DEFAULT FALSE,
  emergency_contact TEXT,
  visits_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ตารางคลังยาและเวชภัณฑ์
CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  stock INTEGER DEFAULT 0,
  min INTEGER DEFAULT 0,
  unit TEXT,
  lot TEXT,
  expiry TEXT,
  status TEXT DEFAULT 'ปกติ',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ตารางประวัติการเข้ารับบริการและการจ่ายยา
CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  time TEXT,
  patient_id TEXT,
  student_id TEXT,
  student_name TEXT,
  patient_role TEXT,
  faculty TEXT,
  department TEXT,
  symptom TEXT,
  triage TEXT,
  status TEXT,
  diagnosis TEXT,
  meds JSONB DEFAULT '[]'::jsonb,
  bed_id TEXT,
  allergies JSONB DEFAULT '[]'::jsonb,
  allergy_reaction TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ตารางผังเตียงพักฟื้น
CREATE TABLE IF NOT EXISTS beds (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'available',
  student_id TEXT,
  student_name TEXT,
  symptom TEXT,
  time_in TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. เพิ่มคอลัมน์ชื่อภาษาอังกฤษของยา และคอลัมน์เสริมสำหรับซิงค์เวชระเบียน
ALTER TABLE medicines ADD COLUMN IF NOT EXISTS en TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS allergy_details JSONB DEFAULT '[]'::jsonb;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS request_id TEXT;

-- 6. ตารางคำขอจากนักศึกษา/บุคลากร (จองเตียง, ขอยา, แจ้งแพ้ยา, เรียกฉุกเฉิน)
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT DEFAULT 'รอดำเนินการ',
  requester_email TEXT,
  requester_name TEXT,
  requester_role TEXT,
  payload JSONB DEFAULT '{}'::jsonb,
  admin_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ตารางรายชื่อเจ้าหน้าที่ / ผู้ดูแลระบบ (ใช้ตรวจสิทธิ์ร่วมกับ RLS)
CREATE TABLE IF NOT EXISTS staff_users (
  email TEXT PRIMARY KEY,
  added_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO staff_users (email) VALUES
  ('napassakorn.ti@ksu.ac.th'),
  ('napssakorn.ti@ksu.ac.th')
ON CONFLICT (email) DO NOTHING;

-- ฟังก์ชันตรวจสิทธิ์เจ้าหน้าที่จาก JWT Email
CREATE OR REPLACE FUNCTION public.is_ksucare_staff()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_users
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- เปิด Row Level Security (RLS) และบังคับสิทธิ์ตามบทบาทจริง
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

-- ลบ Policy แบบเปิดสาธารณะเดิมออก (ถ้ามี)
DROP POLICY IF EXISTS "Allow public access students" ON students;
DROP POLICY IF EXISTS "Allow public access medicines" ON medicines;
DROP POLICY IF EXISTS "Allow public access visits" ON visits;
DROP POLICY IF EXISTS "Allow public access beds" ON beds;
DROP POLICY IF EXISTS "Allow public access requests" ON requests;

-- 1) staff_users: ผู้ใช้เช็กสิทธิ์ตัวเองได้, เจ้าหน้าที่จัดการทั้งหมดได้
DROP POLICY IF EXISTS "staff_users_select" ON staff_users;
CREATE POLICY "staff_users_select" ON staff_users FOR SELECT
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) OR public.is_ksucare_staff());
DROP POLICY IF EXISTS "staff_users_write" ON staff_users;
CREATE POLICY "staff_users_write" ON staff_users FOR ALL
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());

-- 2) students & visits: เฉพาะเจ้าหน้าที่เท่านั้น (ข้อมูลเวชระเบียน/แพ้ยา)
DROP POLICY IF EXISTS "students_staff_only" ON students;
CREATE POLICY "students_staff_only" ON students FOR ALL
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());

DROP POLICY IF EXISTS "visits_staff_only" ON visits;
CREATE POLICY "visits_staff_only" ON visits FOR ALL
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());

-- 3) beds & medicines: ผู้ที่ล็อกอิน @ksu.ac.th อ่านได้, เจ้าหน้าที่เท่านั้นที่แก้ไขได้
DROP POLICY IF EXISTS "beds_auth_read" ON beds;
CREATE POLICY "beds_auth_read" ON beds FOR SELECT
  USING (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "beds_staff_write" ON beds;
CREATE POLICY "beds_staff_write" ON beds FOR ALL
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());

DROP POLICY IF EXISTS "medicines_auth_read" ON medicines;
CREATE POLICY "medicines_auth_read" ON medicines FOR SELECT
  USING (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "medicines_staff_write" ON medicines;
CREATE POLICY "medicines_staff_write" ON medicines FOR ALL
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());

-- 4) requests: ผู้ใช้อ่าน/ส่งเฉพาะของตนเอง, เจ้าหน้าที่จัดการทั้งหมด
DROP POLICY IF EXISTS "requests_select" ON requests;
CREATE POLICY "requests_select" ON requests FOR SELECT
  USING (public.is_ksucare_staff() OR lower(requester_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
DROP POLICY IF EXISTS "requests_insert" ON requests;
CREATE POLICY "requests_insert" ON requests FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND lower(requester_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
DROP POLICY IF EXISTS "requests_staff_update" ON requests;
CREATE POLICY "requests_staff_update" ON requests FOR UPDATE
  USING (public.is_ksucare_staff()) WITH CHECK (public.is_ksucare_staff());
DROP POLICY IF EXISTS "requests_staff_delete" ON requests;
CREATE POLICY "requests_staff_delete" ON requests FOR DELETE
  USING (public.is_ksucare_staff());
`;

// ---------- ซิงค์เตียง/ยาอัตโนมัติ (ให้พอร์ทัลผู้ใช้อ่านข้ามเครื่องได้) ----------
export async function pushBeds(beds: any[]): Promise<boolean> {
  const sb = getSupabase();
  if (!sb || beds.length === 0) return false;
  try {
    const { error } = await sb.from('beds').upsert(beds.map(b => ({
      id: b.id, name: b.name, status: b.status, student_id: b.studentId || null,
      student_name: b.studentName || null, symptom: b.symptom || null, time_in: b.timeIn || null,
    })));
    if (error) return false;
    const ids = beds.map(b => String(b.id).replace(/[^a-zA-Z0-9_-]/g, '')).filter(Boolean);
    if (ids.length > 0) {
      await sb.from('beds').delete().not('id', 'in', `(${ids.join(',')})`);
    }
    return true;
  } catch { return false; }
}

export async function pushMedicines(meds: any[]): Promise<boolean> {
  const sb = getSupabase();
  if (!sb || meds.length === 0) return false;
  const rows = (withEn: boolean) => meds.map(m => ({
    id: m.id, name: m.name, category: m.category, stock: m.stock, min: m.min, unit: m.unit,
    lot: m.lot, expiry: m.expiry, status: m.status, ...(withEn ? { en: m.en || '' } : {}),
  }));
  try {
    let { error } = await sb.from('medicines').upsert(rows(true));
    if (error) ({ error } = await sb.from('medicines').upsert(rows(false)));
    if (error) return false;
    const ids = meds.map(m => String(m.id).replace(/[^a-zA-Z0-9_-]/g, '')).filter(Boolean);
    if (ids.length > 0) {
      await sb.from('medicines').delete().not('id', 'in', `(${ids.join(',')})`);
    }
    return true;
  } catch { return false; }
}

export async function fetchBeds(): Promise<any[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('beds').select('*').order('id');
    if (error || !data) return null;
    return data.map((b: any) => ({ id: b.id, name: b.name, status: b.status, studentId: b.student_id, studentName: b.student_name, symptom: b.symptom, timeIn: b.time_in }));
  } catch { return null; }
}

export async function fetchMedicines(): Promise<any[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('medicines').select('*').order('id');
    if (error || !data) return null;
    return data.map((m: any) => ({ id: m.id, name: m.name, en: m.en || '', category: m.category, stock: m.stock, min: m.min, unit: m.unit, lot: m.lot, expiry: m.expiry, status: m.status }));
  } catch { return null; }
}

// ---------- ซิงค์เวชระเบียน (visits) และทะเบียนผู้ป่วย (students) ข้ามเครื่อง ----------
export async function fetchStudents(): Promise<any[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('students').select('*').order('created_at', { ascending: false }).limit(1000);
    if (error || !data) return null;
    return data.map((s: any) => ({
      id: s.id,
      role: s.role || 'นักศึกษา',
      name: s.name || '',
      firstName: s.first_name || '',
      lastName: s.last_name || '',
      faculty: s.faculty || '',
      department: s.department || '',
      year: s.year || undefined,
      blood: s.blood || 'ไม่ระบุ',
      phone: s.phone || '',
      allergies: Array.isArray(s.allergies) ? s.allergies : [],
      allergyReaction: s.allergy_reaction || '',
      severeAllergies: !!s.severe_allergies,
      emergencyContact: s.emergency_contact || '',
      visitsCount: s.visits_count || 0,
      allergyDetails: Array.isArray(s.allergy_details) ? s.allergy_details : [],
    }));
  } catch { return null; }
}

export async function pushStudents(students: any[]): Promise<boolean> {
  const sb = getSupabase();
  if (!sb || students.length === 0) return false;
  const rows = (withExtras: boolean) => students.map(s => ({
    id: s.id,
    role: s.role || 'นักศึกษา',
    name: s.name || '',
    first_name: s.firstName || '',
    last_name: s.lastName || '',
    faculty: s.faculty || '',
    department: s.department || '',
    year: s.year || '',
    blood: s.blood || 'ไม่ระบุ',
    phone: s.phone || '',
    allergies: s.allergies || [],
    allergy_reaction: s.allergyReaction || '',
    severe_allergies: !!s.severeAllergies,
    emergency_contact: s.emergencyContact || '',
    visits_count: s.visitsCount || 0,
    ...(withExtras ? { allergy_details: s.allergyDetails || [] } : {}),
  }));
  try {
    let { error } = await sb.from('students').upsert(rows(true));
    if (error) ({ error } = await sb.from('students').upsert(rows(false)));
    return !error;
  } catch { return false; }
}

export const sortVisitsDesc = (a: any, b: any) => {
  const na = parseInt(String(a?.id || '').replace(/\D/g, ''), 10) || 0;
  const nb = parseInt(String(b?.id || '').replace(/\D/g, ''), 10) || 0;
  if (nb !== na) return nb - na;
  return String(b?.createdAt || '').localeCompare(String(a?.createdAt || ''));
};

export async function fetchVisits(): Promise<any[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('visits').select('*').order('created_at', { ascending: false }).limit(1000);
    if (error || !data) return null;
    return data.map((v: any) => ({
      id: v.id,
      requestId: v.request_id || undefined,
      time: v.time || '',
      createdAt: v.created_at || undefined,
      patientId: v.patient_id || v.student_id || '',
      studentId: v.student_id || v.patient_id || '',
      studentName: v.student_name || '',
      patientRole: v.patient_role || 'นักศึกษา',
      faculty: v.faculty || '',
      department: v.department || '',
      symptom: v.symptom || '',
      triage: v.triage || 'ปกติ',
      status: v.status || 'รักษาแล้ว',
      diagnosis: v.diagnosis || '-',
      meds: Array.isArray(v.meds) ? v.meds : [],
      bedId: v.bed_id || null,
      allergies: Array.isArray(v.allergies) ? v.allergies : [],
      allergyReaction: v.allergy_reaction || '',
    })).sort(sortVisitsDesc);
  } catch { return null; }
}

export async function pushVisits(visits: any[]): Promise<boolean> {
  const sb = getSupabase();
  if (!sb || visits.length === 0) return false;
  const rows = (withExtras: boolean) => visits.map(v => ({
    id: v.id,
    time: v.time || '',
    patient_id: v.patientId || v.studentId || '',
    student_id: v.studentId || v.patientId || '',
    student_name: v.studentName || '',
    patient_role: v.patientRole || 'นักศึกษา',
    faculty: v.faculty || '',
    department: v.department || '',
    symptom: v.symptom || '',
    triage: v.triage || 'ปกติ',
    status: v.status || 'รักษาแล้ว',
    diagnosis: v.diagnosis || '-',
    meds: v.meds || [],
    bed_id: v.bedId || null,
    allergies: v.allergies || [],
    allergy_reaction: v.allergyReaction || '',
    ...(v.createdAt ? { created_at: v.createdAt } : {}),
    ...(withExtras && v.requestId ? { request_id: v.requestId } : {}),
  }));
  try {
    let { error } = await sb.from('visits').upsert(rows(true));
    if (error) ({ error } = await sb.from('visits').upsert(rows(false)));
    return !error;
  } catch { return false; }
}

export async function clearRemoteVisitsAndStudents(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from('visits').delete().neq('id', '');
    await sb.from('students').delete().neq('id', '');
  } catch {}
}

export async function fetchStaffEmails(): Promise<string[]> {
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb.from('staff_users').select('email').order('created_at', { ascending: true });
    if (error || !data) return [];
    return data.map((r: any) => String(r.email || '').trim().toLowerCase()).filter(Boolean);
  } catch { return []; }
}

export async function addRemoteStaffEmail(email: string, addedBy?: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  try {
    const { error } = await sb.from('staff_users').upsert({ email: email.trim().toLowerCase(), added_by: addedBy || null });
    return !error;
  } catch { return false; }
}

export async function removeRemoteStaffEmail(email: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  try {
    const { error } = await sb.from('staff_users').delete().eq('email', email.trim().toLowerCase());
    return !error;
  } catch { return false; }
}