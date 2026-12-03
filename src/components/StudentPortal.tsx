import React, { useMemo, useState } from 'react';
import {
  BedDouble, Pill, ShieldAlert, Siren, Clock, CheckCircle2, Plus, Minus,
  AlertTriangle, Send, Trash2, Activity, XCircle, Wifi, RefreshCw, ArrowRight,
  Phone, MapPin, ClipboardList, Building2, HeartHandshake, Copy, Calendar, PhoneCall, Lock,
  Home, ArrowLeft, X, GraduationCap,
} from 'lucide-react';
import { checkDrugAllergy, DRUG_FAMILY_OPTIONS } from '../ai';
import { Req, REQ_STATUS } from '../requests';
import { AuthUser, getRoleLabel } from '../auth';
import { CLINIC_PHONE, EMERGENCY_HOTLINE, MEDICINE_CATEGORIES, SERVICE_TIME_SLOTS, STANDARD_FACULTIES } from '../data';
import CustomSelect from './CustomSelect';

const SEVERITIES = ['รุนแรงมาก (Anaphylaxis Risk)', 'ปานกลาง (มีผื่นลมพิษ)', 'เล็กน้อย (คลื่นไส้ มึนหัว)'];

const TABS = [
  { id: 'bed', label: 'จองเตียงพักฟื้น', icon: BedDouble },
  { id: 'medicine', label: 'ขอยา / เบิกยา', icon: Pill },
  { id: 'mental', label: 'สุขภาวะจิต', icon: HeartHandshake },
  { id: 'allergy', label: 'แจ้งประวัติแพ้ยา', icon: ShieldAlert },
  { id: 'history', label: 'ติดตามคำขอของฉัน', icon: ClipboardList },
];

const typeLabel: Record<string, string> = {
  bed: 'จองเตียงพักฟื้น',
  medicine: 'ขอยา / เบิกยา',
  allergy: 'แจ้งประวัติแพ้ยา',
  emergency: 'เรียกฉุกเฉิน',
  mental: 'บริการสุขภาวะจิต',
};
const typeIcon: Record<string, any> = {
  bed: BedDouble,
  medicine: Pill,
  allergy: ShieldAlert,
  emergency: Siren,
  mental: HeartHandshake,
};

const chip = (s: string) => {
  if (s === REQ_STATUS.APPROVED || s === REQ_STATUS.DONE) return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
  if (s === REQ_STATUS.REJECTED) return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
  if (s === REQ_STATUS.ACK || s === REQ_STATUS.RECEIVED || s === REQ_STATUS.SCHEDULED) return 'bg-sky-500/10 text-sky-600 border-sky-500/20';
  return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
};

// ขั้นตอนของคำขอแต่ละประเภท
const stepsFor = (r: Req): string[] => {
  if (r.type === 'bed') return ['ส่งคำขอ', 'เจ้าหน้าที่พิจารณา', 'จัดเตียงให้แล้ว', 'เสร็จสิ้น'];
  if (r.type === 'medicine') return ['ส่งคำขอ', 'เจ้าหน้าที่ตรวจสอบ', 'อนุมัติ พร้อมรับยา', 'รับยาแล้ว'];
  if (r.type === 'allergy') return ['ส่งข้อมูล', 'รอเจ้าหน้าที่ยืนยัน', 'ยืนยันแล้ว'];
  if (r.type === 'mental') return ['ส่งคำขอ', 'รับเรื่องแล้ว', 'นัดหมายแล้ว', 'เสร็จสิ้น'];
  return ['ส่งสัญญาณ', 'เจ้าหน้าที่รับทราบ', 'ดูแลเสร็จสิ้น'];
};

const currentStep = (r: Req): number => {
  const n = stepsFor(r).length;
  if (r.status === REQ_STATUS.DONE) return n - 1;
  if (r.type === 'allergy') return r.status === REQ_STATUS.APPROVED ? n - 1 : 1;
  if (r.type === 'emergency') return r.status === REQ_STATUS.ACK ? 1 : 0;
  if (r.type === 'mental') {
    if (r.status === REQ_STATUS.SCHEDULED) return 2;
    if (r.status === REQ_STATUS.RECEIVED) return 1;
    return 0;
  }
  if (r.status === REQ_STATUS.APPROVED) return 2;
  return 1;
};

function RequestCard({ r, theme }: { r: Req; theme: any; key?: string }) {
  const p = r.payload || {};
  const Icon = typeIcon[r.type] || Activity;
  const steps = stepsFor(r);
  const cur = currentStep(r);
  const rejected = r.status === REQ_STATUS.REJECTED;
  let detail = '';
  if (r.type === 'bed') {
    const slotText = [p.bookingDate, p.timeSlot].filter(Boolean).join(' • ');
    detail = `${p.symptom || '-'}${slotText ? ` (${slotText})` : ''}${p.bedName ? ` • ${p.bedName}` : p.preferredBedName ? ` • ต้องการ ${p.preferredBedName}` : ''}`;
  }
  if (r.type === 'medicine') {
    const scopeText = p.requestMode === 'department' ? `[เบิกหน่วยงาน: ${p.departmentName || '-'}] ` : '';
    detail = scopeText + (p.items || []).map((i: any) => `${i.name} x${i.qty}`).join(', ');
  }
  if (r.type === 'allergy') detail = `${p.drugName} • ${p.reaction || '-'}`;
  if (r.type === 'emergency') detail = p.message || 'เรียกความช่วยเหลือฉุกเฉิน';
  if (r.type === 'mental') {
    detail = `${p.channel || '-'}${p.phone ? ` (${p.phone})` : ''}${p.bookingDate ? ` • ${p.bookingDate}` : ''}${p.timeSlot ? ` (${p.timeSlot})` : ''}${p.topic ? ` • ${p.topic}` : ''}`;
  }

  return (
    <div className={`p-4 rounded-2xl border ${theme.cardInner}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 shrink-0"><Icon size={16} /></div>
          <div className="min-w-0">
            <p className="text-xs font-bold">{typeLabel[r.type]}</p>
            <p className={`text-[11px] mt-0.5 truncate ${theme.subText}`}>{detail}</p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap ${chip(r.status)}`}>
          {r.type === 'allergy' && r.status === REQ_STATUS.APPROVED ? 'ยืนยันแล้ว' : r.status}
        </span>
      </div>

      {!rejected ? (
        <div className="mt-4 flex items-center">
          {steps.map((s, i) => (
            <React.Fragment key={s}>
              <div className="flex flex-col items-center text-center w-16 shrink-0">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  i < cur ? 'bg-teal-600 text-white' : i === cur ? 'bg-teal-600 text-white ring-4 ring-teal-500/25' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                }`}>
                  {i < cur ? <CheckCircle2 size={14} /> : i + 1}
                </span>
                <span className={`mt-1 text-[9px] leading-tight ${i <= cur ? 'font-bold' : theme.subText}`}>{s}</span>
              </div>
              {i < steps.length - 1 && <div className={`h-0.5 flex-1 -mt-4 ${i < cur ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-700'}`}></div>}
            </React.Fragment>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-rose-600 font-semibold flex items-center gap-1"><XCircle size={13} /> คำขอนี้ไม่ได้รับการอนุมัติ</p>
      )}

      {r.adminNote && <p className="mt-2 text-[11px] text-teal-600">ข้อความจากเจ้าหน้าที่: {r.adminNote}</p>}
      <p className={`mt-2 text-[10px] ${theme.subText}`}>{new Date(r.createdAt).toLocaleString('th-TH')}</p>
    </div>
  );
}

const zoneOf = (name: string) => (name.includes('หญิง') ? 'โซนหญิง' : name.includes('ชาย') ? 'โซนชาย' : name.includes('สำรอง') ? 'เตียงสำรองฉุกเฉิน' : 'ห้องพักฟื้นทั่วไป');

export default function StudentPortal({
  user, theme, beds, medicines, myRequests, bookedBedSlots = [], onCreate, onRefresh, mobileMenuOpen = false, onCloseMobileMenu, addToast,
}: {
  user: AuthUser;
  theme: any;
  beds: any[];
  medicines: any[];
  myRequests: Req[];
  bookedBedSlots?: { bedId: string; bookingDate: string; timeSlot: string }[];
  onCreate: (type: Req['type'], payload: any) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
  mobileMenuOpen?: boolean;
  onCloseMobileMenu?: () => void;
  addToast: Function;
}) {
  const [tab, setTab] = useState('bed');
  const [mobileView, setMobileView] = useState<'home' | 'bed' | 'medicine' | 'mental' | 'allergy' | 'history'>('home');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'bed' | 'medicine' | 'mental' | 'allergy' | 'emergency'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const selectSection = (id: 'home' | 'bed' | 'medicine' | 'mental' | 'allergy' | 'history') => {
    setMobileView(id);
    if (id !== 'home') setTab(id);
    onCloseMobileMenu?.();
  };

  const handleManualRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
      addToast('อัปเดตสถานะล่าสุดแล้ว', 'ดึงข้อมูลสถานะคำขอล่าสุดจากระบบเรียบร้อย', 'info');
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const activeRequests = myRequests.filter(r => r.status !== REQ_STATUS.DONE && r.status !== REQ_STATUS.REJECTED);
  const latestReq = activeRequests[0] || myRequests[0] || null;

  const now = new Date();
  const todayIso = now.toLocaleDateString('en-CA');
  const dayOfWeek = now.getDay();
  const minsOfDay = now.getHours() * 60 + now.getMinutes();
  const isClinicOpen = dayOfWeek >= 1 && dayOfWeek <= 5 && minsOfDay >= 8 * 60 + 30 && minsOfDay <= 16 * 60 + 30;

  const freeBeds = beds.filter(b => b.status === 'available');
  const pendingCount = myRequests.filter(r => r.status === REQ_STATUS.PENDING).length;
  const myAllergyReqs = myRequests.filter(r => r.type === 'allergy' && r.status !== REQ_STATUS.REJECTED);
  const myAllergies = myAllergyReqs.map(r => r.payload?.drugName).filter(Boolean) as string[];
  const activeBed = myRequests.find(r => r.type === 'bed' && r.status === REQ_STATUS.APPROVED);
  const latestEmergency = myRequests.find(r => r.type === 'emergency' && r.status !== REQ_STATUS.DONE && r.status !== REQ_STATUS.REJECTED);
  const occupancy = beds.length ? Math.round(((beds.length - freeBeds.length) / beds.length) * 100) : 0;

  const zones = useMemo(() => {
    const m: Record<string, any[]> = {};
    beds.forEach(b => { (m[zoneOf(b.name)] ||= []).push(b); });
    return m;
  }, [beds]);

  // ฟอร์มจองเตียง
  const [bedSymptom, setBedSymptom] = useState('');
  const [preferredBed, setPreferredBed] = useState('');
  const [bedDate, setBedDate] = useState(todayIso);
  const [bedTimeSlot, setBedTimeSlot] = useState<string>(SERVICE_TIME_SLOTS[0]);
  const [submittingBed, setSubmittingBed] = useState(false);
  const hasOpenBedReq = myRequests.some(r => r.type === 'bed' && (r.status === REQ_STATUS.PENDING || r.status === REQ_STATUS.APPROVED));
  const isSlotDuplicate = Boolean(
    preferredBed &&
    bedDate &&
    bedTimeSlot &&
    bookedBedSlots.some(s => s.bedId === preferredBed && s.bookingDate === bedDate && s.timeSlot === bedTimeSlot)
  );

  // ฟอร์มขอยา / เบิกยาหน่วยงาน
  const [medRequestMode, setMedRequestMode] = useState<'personal' | 'department'>('personal');
  const [medDepartment, setMedDepartment] = useState<string>(STANDARD_FACULTIES[0]);
  const [selectedMedCategory, setSelectedMedCategory] = useState<string>('ทั้งหมด');
  const [selectedMedId, setSelectedMedId] = useState('');
  const [selectedMedQty, setSelectedMedQty] = useState(1);
  const [cart, setCart] = useState<{ id: string; name: string; en: string; unit: string; qty: number }[]>([]);
  const [medSymptom, setMedSymptom] = useState('');
  const [submittingMed, setSubmittingMed] = useState(false);
  const maxMedQty = medRequestMode === 'department' ? 50 : 10;
  const availableMedsByMode = useMemo(() => {
    return medicines.filter(m => medRequestMode === 'department' || m.category !== 'เวชภัณฑ์ / ทำแผลและปฐมพยาบาล');
  }, [medicines, medRequestMode]);
  const availableMedCategories = useMemo(() => {
    const cats = Array.from(new Set<string>(availableMedsByMode.map(m => String(m.category || '')).filter(Boolean)));
    return MEDICINE_CATEGORIES.filter(c => cats.includes(c)).concat(cats.filter(c => !MEDICINE_CATEGORIES.includes(c)));
  }, [availableMedsByMode]);
  const filteredMeds = useMemo(() => {
    if (selectedMedCategory === 'ทั้งหมด') return availableMedsByMode;
    return availableMedsByMode.filter(m => m.category === selectedMedCategory);
  }, [availableMedsByMode, selectedMedCategory]);
  const selectedMedObj = useMemo(() => availableMedsByMode.find(m => m.id === selectedMedId) || null, [availableMedsByMode, selectedMedId]);
  const selectedMedWarn = useMemo(() => {
    if (!selectedMedObj || medRequestMode !== 'personal') return null;
    return checkDrugAllergy(selectedMedObj.name + ' ' + (selectedMedObj.en || ''), myAllergies);
  }, [selectedMedObj, medRequestMode, myAllergies]);

  const addSelectedMedToCart = () => {
    if (!selectedMedObj) return;
    if (selectedMedObj.stock <= 0) {
      addToast('ยาหมดสต็อก', `${selectedMedObj.name} คงเหลือ 0 ${selectedMedObj.unit}`, 'warning');
      return;
    }
    if (selectedMedWarn) {
      addToast('ไม่สามารถขอยานี้ได้', `คุณแจ้งประวัติแพ้ไว้: ${selectedMedWarn.message}`, 'error');
      return;
    }
    const existingQty = cart.find(i => i.id === selectedMedObj.id)?.qty || 0;
    const cap = Math.min(maxMedQty, selectedMedObj.stock || maxMedQty);
    if (existingQty >= cap) {
      addToast('ถึงจำนวนสูงสุดแล้ว', `${selectedMedObj.name} ขอได้สูงสุด ${cap} ${selectedMedObj.unit}`, 'warning');
      return;
    }
    const addQty = Math.min(Math.max(1, selectedMedQty), cap - existingQty);
    setCart(prev => {
      const ex = prev.find(i => i.id === selectedMedObj.id);
      if (ex) {
        return prev.map(i => i.id === selectedMedObj.id ? { ...i, qty: Math.min(i.qty + addQty, cap) } : i);
      }
      return [...prev, { id: selectedMedObj.id, name: selectedMedObj.name, en: selectedMedObj.en || '', unit: selectedMedObj.unit, qty: addQty }];
    });
    setSelectedMedId('');
    setSelectedMedQty(1);
  };

  // ฟอร์มบริการสุขภาวะจิต
  const [mentalChannel, setMentalChannel] = useState<'โทรศัพท์' | 'Walk-in (เข้ารับบริการที่ห้องพยาบาล)'>('โทรศัพท์');
  const [mentalPhone, setMentalPhone] = useState('');
  const [mentalDate, setMentalDate] = useState(todayIso);
  const [mentalTimeSlot, setMentalTimeSlot] = useState<string>(SERVICE_TIME_SLOTS[0]);
  const [mentalTopic, setMentalTopic] = useState('');
  const [submittingMental, setSubmittingMental] = useState(false);
  const mentalPhoneDigits = mentalPhone.replace(/\D/g, '');
  const isMentalPhoneInvalid = mentalChannel === 'โทรศัพท์' && mentalPhoneDigits.length < 9;

  // ฟอร์มแพ้ยา
  const [form, setForm] = useState({ drugName: '', drugFamily: DRUG_FAMILY_OPTIONS[0], reaction: '', severity: SEVERITIES[0] });

  const copyClinicPhone = async () => {
    try {
      await navigator.clipboard.writeText(CLINIC_PHONE);
      addToast('คัดลอกเบอร์โทรแล้ว', `คัดลอกหมายเลข ${CLINIC_PHONE} เรียบร้อย`);
    } catch {
      addToast('เบอร์โทรห้องพยาบาล', CLINIC_PHONE, 'info');
    }
  };

  const [emergencyConfirmOpen, setEmergencyConfirmOpen] = useState(false);

  const sendEmergency = () => {
    setEmergencyConfirmOpen(true);
  };

  const confirmSendEmergency = async () => {
    setEmergencyConfirmOpen(false);
    await onCreate('emergency', {
      message: 'ผู้ป่วยกดปุ่มเรียกฉุกเฉินขณะพักที่เตียง',
      bedId: activeBed?.payload?.bedId || null,
      bedName: activeBed?.payload?.bedName || null,
    });
    addToast('ส่งสัญญาณฉุกเฉินแล้ว', 'เจ้าหน้าที่ได้รับแจ้งแล้ว กรุณารอสักครู่', 'error');
  };

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return myRequests;
    if (historyFilter === 'active') return myRequests.filter(r => r.status !== REQ_STATUS.DONE && r.status !== REQ_STATUS.REJECTED);
    return myRequests.filter(r => r.type === historyFilter);
  }, [myRequests, historyFilter]);

  const inputCls = `w-full min-h-[42px] p-3 rounded-xl border text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 ${theme.inputBg}`;
  const primaryBtn = 'w-full min-h-[44px] py-3 rounded-xl bg-gradient-to-r from-teal-700 to-teal-500 hover:brightness-110 text-white font-bold text-sm shadow-lg shadow-teal-600/25 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 transition-all';

  const BedZoneMapCard = () => (
    <div className={`p-5 rounded-3xl border space-y-4 ${theme.card}`}>
      <div className="flex items-center justify-between gap-2">
        <h4 className={`text-sm font-bold flex items-center gap-2 ${theme.heading}`}>
          <BedDouble size={16} className="text-teal-600 dark:text-teal-400" /> ผังเตียงห้องพยาบาล
        </h4>
        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
          ว่าง {freeBeds.length}/{beds.length}
        </span>
      </div>
      <div className="space-y-3.5">
        {(Object.entries(zones) as [string, any[]][]).map(([zone, list]) => (
          <div key={zone}>
            <p className={`text-[11px] font-bold mb-2 ${theme.subText}`}>{zone}</p>
            <div className="grid grid-cols-2 gap-2">
              {list.map(b => {
                const free = b.status === 'available';
                return (
                  <div key={b.id} className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${free ? 'bg-emerald-500/5 border-emerald-500/30' : 'bg-rose-500/5 border-rose-500/30'}`}>
                    <BedDouble size={16} className={`shrink-0 ${free ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`} />
                    <div className="min-w-0">
                      <p className="font-bold truncate">{b.name.replace(/\s*\(.*\)/, '')}</p>
                      <p className={`text-[10px] font-semibold ${free ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>{free ? 'ว่าง' : 'ไม่ว่าง'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* ===== Mobile Slide-Out Sidebar Drawer (ซ้ายมือ เฉพาะมือถือ < 768px) ===== */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => onCloseMobileMenu?.()}
          />
          <aside className={`relative z-10 w-72 max-w-[82vw] h-full flex flex-col border-r shadow-2xl ${theme.sidebar || theme.card}`}>
            <div className="h-16 px-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-600 to-sky-500 flex items-center justify-center text-white shadow-md">
                  <GraduationCap size={19} />
                </div>
                <div className="leading-tight">
                  <p className={`font-black text-sm ${theme.heading}`}>KSUCare</p>
                  <p className={`text-[10px] ${theme.subText}`}>เมนูบริการห้องพยาบาล</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCloseMobileMenu?.()}
                className={`p-2 rounded-xl hover:bg-slate-500/10 ${theme.subText}`}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-3">
              {user.avatar ? (
                <img src={user.avatar} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {user.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <p className={`text-xs font-bold truncate ${theme.heading}`}>{user.name}</p>
                <p className={`text-[10px] truncate ${theme.subText}`}>{getRoleLabel(user.userType)} • {user.email}</p>
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {[
                { id: 'home' as const, label: 'หน้าแรก (โปรไฟล์ & ฉุกเฉิน)', icon: Home },
                ...TABS.map(t => ({ ...t, id: t.id as 'bed' | 'medicine' | 'mental' | 'allergy' | 'history' })),
              ].map(item => {
                const Icon = item.icon;
                const active = mobileView === item.id;
                const showBadge = item.id === 'history' && (pendingCount > 0 || myRequests.length > 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                      active
                        ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                        : `${theme.subText} hover:bg-teal-500/10 hover:text-teal-600 dark:hover:text-teal-300`
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon size={16} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {showBadge && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        active ? 'bg-white text-teal-700' : pendingCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}>
                        {pendingCount > 0 ? pendingCount : myRequests.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className={`p-3.5 border-t border-slate-200/70 dark:border-slate-800 text-[11px] ${theme.subText}`}>
              เวลาทำการ: 08:30 - 16:30 น. (จ.-ศ.)
            </div>
          </aside>
        </div>
      )}

      {/* ===== ภาพรวมหน้าแรก (แสดงตลอดบน Desktop / บน Mobile แสดงเฉพาะหน้าแรก) ===== */}
      <div className={mobileView === 'home' ? 'space-y-5' : 'hidden md:block space-y-5'}>
      {/* ===== แถวบน: บัตรสุขภาพดิจิทัล (7 cols) + สถานะห้องพยาบาล & ข้อมูลติดต่อ (5 cols) ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 relative overflow-hidden rounded-3xl p-5 sm:p-6 text-white shadow-xl shadow-teal-900/20 bg-gradient-to-br from-teal-900 via-teal-700 to-sky-500 flex flex-col justify-between">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none"></div>
          <div className="absolute -left-10 -bottom-24 w-64 h-64 rounded-full bg-teal-950/20 pointer-events-none"></div>
          <div className="relative flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-teal-100">KSUCARE HEALTH CARD</p>
              <p className="text-[11px] text-teal-100 mt-0.5">มหาวิทยาลัยกาฬสินธุ์</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold shrink-0">
              สิทธิ์: {getRoleLabel(user.userType)}
            </span>
          </div>
          <div className="relative mt-5 flex items-center gap-4">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-white/60 object-cover shrink-0" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center text-2xl font-black shrink-0">{user.name.charAt(0)}</div>
            )}
            <div className="min-w-0">
              <p className="text-lg sm:text-xl font-black leading-tight truncate">{user.name}</p>
              <p className="text-xs text-teal-100 truncate mt-0.5">{user.email}</p>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2.5 sm:gap-3 text-xs">
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white/10 border border-white/15">
              <p className="text-[10px] text-teal-100">สถานะ</p>
              <p className="font-bold mt-0.5 truncate">{activeBed ? `พัก${activeBed.payload?.bedName ? `: ${activeBed.payload.bedName.replace(/\s*\(.*\)/, '')}` : 'ที่เตียง'}` : 'ปกติ'}</p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-2xl bg-white/10 border border-white/15">
              <p className="text-[10px] text-teal-100">คำขอที่รอ</p>
              <p className="font-bold mt-0.5">{pendingCount} รายการ</p>
            </div>
            <div className={`p-2.5 sm:p-3 rounded-2xl border ${myAllergies.length ? 'bg-rose-500/30 border-rose-300/40' : 'bg-white/10 border-white/15'}`}>
              <p className="text-[10px] text-teal-100">แพ้ยา</p>
              <p className="font-bold mt-0.5 truncate">{myAllergies.length ? myAllergies.join(', ') : 'ไม่มีประวัติ'}</p>
            </div>
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-3xl border p-5 sm:p-6 flex flex-col justify-between space-y-4 ${theme.card}`}>
          <div className="flex items-center justify-between gap-2">
            <p className={`text-sm font-bold flex items-center gap-2 ${theme.heading}`}>
              <Building2 size={16} className="text-teal-600 dark:text-teal-400 shrink-0" /> สถานะห้องพยาบาล
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                isClinicOpen
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isClinicOpen ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {isClinicOpen ? 'เปิดทำการ' : 'นอกเวลาทำการ'}
              </span>
              <span className="flex items-center gap-1 text-[10px] font-semibold text-teal-600 dark:text-teal-400">
                <Wifi size={11} /> สด
              </span>
            </div>
          </div>

          <div className={`p-3.5 rounded-2xl border space-y-2 ${theme.cardInner}`}>
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className={`text-[11px] font-semibold ${theme.subText}`}>เตียงว่างพร้อมให้บริการ</p>
                <p className="text-3xl font-black text-teal-600 dark:text-teal-400 leading-tight mt-0.5">
                  {freeBeds.length}<span className={`text-sm font-bold ${theme.subText}`}> / {beds.length} เตียง</span>
                </p>
              </div>
              <span className={`text-[11px] font-mono font-bold ${theme.subText}`}>ใช้งาน {occupancy}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div className={`h-full rounded-full transition-all ${occupancy >= 80 ? 'bg-rose-500' : occupancy >= 50 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${occupancy}%` }}></div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className={`flex items-center gap-1.5 ${theme.subText}`}><Clock size={13} /> เวลาทำการ</span>
              <span className={`font-semibold ${theme.heading}`}>08:30 - 16:30 น. (จ.-ศ.)</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={`flex items-center gap-1.5 ${theme.subText}`}><MapPin size={13} /> สถานที่</span>
              <span className={`font-semibold text-right ${theme.heading}`}>อาคารกิจการนักศึกษา ชั้น 1</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/25 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="p-2 rounded-xl bg-teal-600 text-white shrink-0"><Phone size={15} /></span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-teal-700 dark:text-teal-300">ช่องทางติดต่อห้องพยาบาล</p>
                  <p className={`text-sm font-black font-mono tracking-wide truncate ${theme.heading}`}>{CLINIC_PHONE}</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${CLINIC_PHONE}`}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <PhoneCall size={14} /> โทรออกทันที
              </a>
              <button
                type="button"
                onClick={copyClinicPhone}
                className={`min-h-[40px] px-3 py-2 rounded-xl border border-teal-500/30 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 text-xs font-bold flex items-center justify-center gap-1.5 transition-all`}
              >
                <Copy size={14} /> คัดลอกเบอร์
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===== ช่องทางแจ้งเหตุฉุกเฉิน (KSUCare + สายด่วน 1669) ===== */}
      <div className="p-4 sm:p-5 rounded-3xl border border-rose-500/30 bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-transparent flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-600/25">
            <Siren size={22} />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="font-black text-sm text-rose-600 dark:text-rose-400">
              {activeBed
                ? `คุณกำลังพักที่ ${activeBed.payload?.bedName || 'เตียงพยาบาล'} • ช่องทางแจ้งเหตุฉุกเฉิน`
                : 'ช่องทางแจ้งเหตุฉุกเฉิน'}
            </p>
            <p className={`text-xs leading-relaxed ${theme.subText}`}>
              หากมีเหตุฉุกเฉินร้ายแรง หมดสติ เจ็บหน้าอกรุนแรง หรืออุบัติเหตุหนัก <strong className="text-rose-600 dark:text-rose-400">ให้โทร {EMERGENCY_HOTLINE} ทันที</strong> ไม่ต้องรอการตอบกลับจากระบบ
            </p>
            {latestEmergency && (
              <p className="text-xs font-bold text-sky-600 dark:text-sky-400">
                {latestEmergency.status === REQ_STATUS.ACK ? 'เจ้าหน้าที่ห้องพยาบาลรับทราบแล้ว กำลังไปดูแลคุณ' : 'ส่งสัญญาณแจ้งห้องพยาบาลแล้ว รอเจ้าหน้าที่ตอบรับ...'}
              </p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0 w-full lg:w-auto">
          <button
            type="button"
            onClick={sendEmergency}
            disabled={!!latestEmergency}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-60"
          >
            <Siren size={18} />
            <span>{latestEmergency ? 'แจ้งห้องพยาบาลแล้ว' : 'แจ้งเหตุฉุกเฉินห้องพยาบาล'}</span>
          </button>
          <a
            href={`tel:${EMERGENCY_HOTLINE}`}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 active:scale-95 transition-all"
          >
            <PhoneCall size={18} />
            <span>โทรฉุกเฉิน {EMERGENCY_HOTLINE}</span>
          </a>
        </div>
      </div>

      {/* ===== แถบเช็กสถานะคำขอล่าสุด (Quick Status Check) ===== */}
      {latestReq && (
        <div className={`p-3.5 sm:px-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.card}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
              {React.createElement(typeIcon[latestReq.type] || Activity, { size: 17 })}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs font-bold ${theme.heading}`}>
                  {activeRequests.length > 0 ? 'คำขอที่กำลังดำเนินการล่าสุด:' : 'คำขอล่าสุด:'} {typeLabel[latestReq.type]}
                </span>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${chip(latestReq.status)}`}>
                  {latestReq.type === 'allergy' && latestReq.status === REQ_STATUS.APPROVED ? 'ยืนยันแล้ว' : latestReq.status}
                </span>
              </div>
              <p className={`text-[11px] truncate mt-0.5 ${theme.subText}`}>
                อัปเดตล่าสุด {new Date(latestReq.updatedAt || latestReq.createdAt).toLocaleString('th-TH')}
                {activeRequests.length > 1 ? ` • ยังมีอีก ${activeRequests.length - 1} รายการที่กำลังดำเนินการ` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all hover:border-teal-500/40 ${theme.cardInner}`}
              >
                <RefreshCw size={13} className={refreshing ? 'animate-spin text-teal-600' : ''} />
                <span>อัปเดตสถานะ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setHistoryFilter(activeRequests.length > 0 ? 'active' : 'all');
                selectSection('history');
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <span>เช็กสถานะทั้งหมด</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* ===== ปุ่มลัดเลือกบริการบนหน้าแรก (เฉพาะมือถือ) ===== */}
      <div className="md:hidden grid grid-cols-2 gap-2.5">
        {TABS.filter(t => t.id !== 'history').map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectSection(t.id as any)}
              className={`p-3.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all active:scale-[0.98] ${theme.card}`}
            >
              <span className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
                <Icon size={17} />
              </span>
              <span className={`text-xs font-bold leading-tight ${theme.heading}`}>{t.label}</span>
            </button>
          );
        })}
      </div>
      </div>

      {/* ===== แถบหัวข้อย่อยบนมือถือเมื่อเข้าเมนูบริการ (พร้อมปุ่มกลับหน้าแรก) ===== */}
      {mobileView !== 'home' && (
        <div className={`md:hidden p-3 rounded-2xl border flex items-center justify-between gap-2 ${theme.card}`}>
          <button
            type="button"
            onClick={() => selectSection('home')}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeft size={14} /> หน้าแรก
          </button>
          <span className={`text-xs font-bold truncate ${theme.heading}`}>
            {TABS.find(t => t.id === mobileView)?.label}
          </span>
        </div>
      )}

      {/* ===== แถบเมนูบริการออนไลน์ (แสดงเฉพาะ Desktop >= 768px) ===== */}
      <div className={`hidden md:flex p-1.5 rounded-2xl border gap-1.5 overflow-x-auto ${theme.card}`}>
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          const showBadge = t.id === 'history' && (pendingCount > 0 || myRequests.length > 0);
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 min-w-[140px] min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                active ? 'bg-teal-600 text-white shadow-md shadow-teal-600/25' : `${theme.subText} hover:bg-teal-500/10 hover:text-teal-600 dark:hover:text-teal-300`
              }`}
            >
              <Icon size={15} className="shrink-0" />
              <span>{t.label}</span>
              {showBadge && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  active ? 'bg-white text-teal-700' : pendingCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}>
                  {pendingCount > 0 ? pendingCount : myRequests.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===== เนื้อหาแต่ละแท็บ (บนมือถือซ่อนเมื่ออยู่หน้า home / บนเดสก์ท็อปแสดงตลอด) ===== */}
      <div className={mobileView === 'home' ? 'hidden md:block' : ''}>
      {/* ---------- แท็บ 1: จองเตียงพักฟื้น ---------- */}
      {tab === 'bed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className={`p-5 sm:p-6 rounded-3xl border space-y-4 ${theme.card}`}>
              <div>
                <h3 className={`font-bold text-base ${theme.heading}`}>ขอจองเตียงพักฟื้น</h3>
                <p className={`text-xs mt-1 ${theme.subText}`}>ส่งคำขอไปยังเจ้าหน้าที่ เมื่ออนุมัติแล้วจะแสดงเตียงที่จัดให้และปุ่มเรียกฉุกเฉิน</p>
              </div>
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Calendar size={13} className="text-teal-600" /> วันที่ต้องการจอง *
                    </label>
                    <input
                      type="date"
                      min={todayIso}
                      value={bedDate}
                      onChange={e => setBedDate(e.target.value)}
                      className={`mt-1.5 ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Clock size={13} className="text-teal-600" /> ช่วงเวลาที่เข้ารับบริการ *
                    </label>
                    <CustomSelect
                      value={bedTimeSlot}
                      onChange={setBedTimeSlot}
                      modalTitle="ช่วงเวลาที่เข้ารับบริการ"
                      className={`mt-1.5 ${inputCls}`}
                      options={SERVICE_TIME_SLOTS.map(slot => ({ value: slot, label: slot }))}
                    />
                  </div>
                </div>
                {bedDate && bedDate < todayIso && (
                  <p className="text-xs text-rose-600 font-semibold">ไม่สามารถจองวันที่ผ่านมาแล้วได้ กรุณาเลือกวันปัจจุบันหรือวันล่วงหน้า</p>
                )}
                <div>
                  <label className="text-xs font-semibold">อาการ / เหตุผลที่ต้องการพัก *</label>
                  <textarea value={bedSymptom} onChange={e => setBedSymptom(e.target.value)} rows={3}
                    placeholder="เช่น ปวดศีรษะ เวียนศีรษะ มีไข้" className={`mt-1.5 ${inputCls}`} />
                </div>
                <div>
                  <label className="text-xs font-semibold">เตียงที่ต้องการ (ถ้ามี)</label>
                  <CustomSelect
                    value={preferredBed}
                    onChange={setPreferredBed}
                    modalTitle="เลือกเตียงที่ต้องการ"
                    className={`mt-1.5 ${inputCls}`}
                    options={[
                      { value: '', label: 'ให้เจ้าหน้าที่เลือกให้' },
                      ...freeBeds.map(b => ({ value: b.id, label: b.name, badge: 'ว่าง', badgeTone: 'emerald' as const })),
                    ]}
                  />
                </div>
                {isSlotDuplicate && (
                  <p className="text-xs text-rose-600 font-semibold">เตียงที่เลือกถูกจองในช่วงวันและเวลานี้แล้ว กรุณาเลือกเตียงอื่นหรือช่วงเวลาอื่น</p>
                )}
                {hasOpenBedReq && <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">คุณมีคำขอจองเตียงที่ยังไม่เสร็จสิ้น ไม่สามารถส่งซ้ำได้</p>}
                <button
                  disabled={submittingBed || hasOpenBedReq || !bedSymptom.trim() || !bedDate || bedDate < todayIso || !bedTimeSlot || isSlotDuplicate}
                  onClick={async () => {
                    if (bedDate < todayIso) {
                      addToast('วันที่ไม่ถูกต้อง', 'ไม่อนุญาตให้จองวันที่ผ่านมาแล้ว', 'error');
                      return;
                    }
                    setSubmittingBed(true);
                    try {
                      const pb = beds.find(b => b.id === preferredBed);
                      await onCreate('bed', {
                        symptom: bedSymptom.trim(),
                        bookingDate: bedDate,
                        timeSlot: bedTimeSlot,
                        preferredBedId: pb?.id || null,
                        preferredBedName: pb?.name || null,
                      });
                      setBedSymptom('');
                      setPreferredBed('');
                      setBedDate(todayIso);
                      addToast('ส่งคำขอจองเตียงแล้ว', `ช่วงเวลา ${bedTimeSlot} รอเจ้าหน้าที่พิจารณาอนุมัติ`);
                    } finally {
                      setSubmittingBed(false);
                    }
                  }}
                  className={primaryBtn}
                >
                  <Send size={15} /> {submittingBed ? 'กำลังส่งคำขอ...' : 'ส่งคำขอจองเตียง'}
                </button>
              </div>
            </div>

            {/* 3-Step Service Guide */}
            <div className={`p-5 rounded-3xl border space-y-3 ${theme.card}`}>
              <h4 className={`text-xs font-bold uppercase tracking-wider ${theme.subText}`}>ขั้นตอนการรับบริการพักฟื้น</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { step: '1', title: 'ส่งคำขอจองเตียง', desc: 'ระบุอาการสำคัญและโซนเตียงที่ต้องการ' },
                  { step: '2', title: 'พยาบาลอนุมัติ & จัดเตียง', desc: 'เจ้าหน้าที่ตรวจสอบและกำหนดเตียงให้เรียลไทม์' },
                  { step: '3', title: 'เข้าพักพร้อมปุ่มฉุกเฉิน', desc: 'เข้าพักที่เตียงและเรียกพยาบาลได้ทันทีหากอาการเปลี่ยน' },
                ].map(item => (
                  <div key={item.step} className={`p-3 rounded-2xl border space-y-1 ${theme.cardInner}`}>
                    <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-[11px] font-bold flex items-center justify-center">
                      {item.step}
                    </span>
                    <p className={`font-bold pt-1 ${theme.heading}`}>{item.title}</p>
                    <p className={`text-[11px] leading-snug ${theme.subText}`}>{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <BedZoneMapCard />
            <div className={`p-5 rounded-3xl border ${theme.card}`}>
              <h4 className={`text-sm font-bold mb-3 ${theme.heading}`}>คำขอจองเตียงของฉัน</h4>
              <div className="space-y-3">
                {myRequests.filter(r => r.type === 'bed').length === 0 && <p className={`text-xs text-center py-6 ${theme.subText}`}>ยังไม่มีคำขอจองเตียง</p>}
                {myRequests.filter(r => r.type === 'bed').slice(0, 4).map(r => <RequestCard key={r.id} r={r} theme={theme} />)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- แท็บ 2: ขอยาตามอาการ / เบิกยาหน่วยงาน ---------- */}
      {tab === 'medicine' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
          <div className={`lg:col-span-3 p-5 sm:p-6 rounded-3xl border space-y-4 ${theme.card}`}>
            <div className="space-y-2.5">
              <h3 className={`font-bold text-base ${theme.heading}`}>เลือกประเภทการขอรับยา / เบิกยา</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => { setMedRequestMode('personal'); setCart([]); setSelectedMedCategory('ทั้งหมด'); setSelectedMedId(''); setSelectedMedQty(1); }}
                  className={`p-3 rounded-2xl border text-left text-xs transition-all ${
                    medRequestMode === 'personal'
                      ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20'
                      : `${theme.cardInner} hover:border-teal-500/40`
                  }`}
                >
                  <p className="font-bold">1. ขอรับยาในนามส่วนตัว</p>
                  <p className={`text-[11px] mt-0.5 ${medRequestMode === 'personal' ? 'text-teal-100' : theme.subText}`}>
                    ตรวจประวัติแพ้ยาอัตโนมัติสำหรับผู้ขอรับยาเอง
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => { setMedRequestMode('department'); setCart([]); setSelectedMedCategory('ทั้งหมด'); setSelectedMedId(''); setSelectedMedQty(1); }}
                  className={`p-3 rounded-2xl border text-left text-xs transition-all ${
                    medRequestMode === 'department'
                      ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20'
                      : `${theme.cardInner} hover:border-teal-500/40`
                  }`}
                >
                  <p className="font-bold">2. ขอเบิกยาในนามคณะ/หน่วยงาน</p>
                  <p className={`text-[11px] mt-0.5 ${medRequestMode === 'department' ? 'text-teal-100' : theme.subText}`}>
                    สำหรับชุดปฐมพยาบาล กิจกรรม หรือห้องพยาบาลประจำคณะ
                  </p>
                </button>
              </div>
              {medRequestMode === 'department' && (
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <Building2 size={13} className="text-teal-600" /> เลือกคณะ / หน่วยงาน *
                  </label>
                  <CustomSelect
                    value={medDepartment}
                    onChange={setMedDepartment}
                    modalTitle="เลือกคณะ / หน่วยงาน"
                    className={`mt-1.5 ${inputCls}`}
                    options={STANDARD_FACULTIES.map(fac => ({ value: fac, label: fac }))}
                  />
                </div>
              )}
            </div>

            {/* ส่วนเลือกยาแบบ Dropdown (รองรับทั้ง Desktop และ Mobile) */}
            <div className={`p-4 rounded-2xl border space-y-3.5 ${theme.cardInner}`}>
              <div>
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Pill size={13} className="text-teal-600" /> หมวดหมู่ยา / เวชภัณฑ์
                </label>
                <CustomSelect
                  value={selectedMedCategory}
                  onChange={val => { setSelectedMedCategory(val); setSelectedMedId(''); setSelectedMedQty(1); }}
                  modalTitle="หมวดหมู่ยา / เวชภัณฑ์"
                  className={`mt-1.5 ${inputCls}`}
                  options={[
                    { value: 'ทั้งหมด', label: `ทุกหมวดหมู่ (${availableMedsByMode.length} รายการ)` },
                    ...availableMedCategories.map(cat => ({ value: cat, label: cat })),
                  ]}
                />
              </div>

              <div>
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Pill size={13} className="text-teal-600" /> เลือกยา / เวชภัณฑ์ *
                </label>
                <CustomSelect
                  value={selectedMedId}
                  onChange={val => { setSelectedMedId(val); setSelectedMedQty(1); }}
                  placeholder="-- เลือกยา / เวชภัณฑ์ --"
                  modalTitle="เลือกยา / เวชภัณฑ์"
                  searchable
                  className={`mt-1.5 ${inputCls}`}
                  options={[
                    { value: '', label: '-- เลือกยา / เวชภัณฑ์ --' },
                    ...(selectedMedCategory === 'ทั้งหมด' ? availableMedCategories : [selectedMedCategory]).flatMap(cat =>
                      filteredMeds
                        .filter(m => m.category === cat)
                        .map(m => {
                          const out = m.stock <= 0;
                          const warn = medRequestMode === 'personal' ? checkDrugAllergy(m.name + ' ' + (m.en || ''), myAllergies) : null;
                          return {
                            value: m.id,
                            label: m.name,
                            subLabel: m.en || undefined,
                            group: cat,
                            disabled: out || !!warn,
                            badge: warn ? 'แพ้ยา' : out ? 'หมด' : `คงเหลือ ${m.stock} ${m.unit}`,
                            badgeTone: (warn ? 'rose' : out ? 'slate' : 'emerald') as 'rose' | 'slate' | 'emerald',
                          };
                        })
                    ),
                  ]}
                />
              </div>

              {selectedMedObj && (
                <div className={`p-3 rounded-xl border text-xs space-y-1 ${theme.card}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`font-bold ${theme.heading}`}>{selectedMedObj.name}</p>
                      {selectedMedObj.en && <p className={`text-[11px] ${theme.subText}`}>{selectedMedObj.en}</p>}
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      selectedMedObj.stock > 0 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600'
                    }`}>
                      คงเหลือ {selectedMedObj.stock} {selectedMedObj.unit}
                    </span>
                  </div>
                  <p className={`text-[10px] ${theme.subText}`}>หมวดหมู่: {selectedMedObj.category}</p>
                  {selectedMedWarn && (
                    <p className="text-[11px] text-rose-600 font-bold flex items-center gap-1 pt-1">
                      <AlertTriangle size={12} /> {selectedMedWarn.message}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="sm:w-44">
                  <label className="text-xs font-semibold">จำนวน {selectedMedObj ? `(${selectedMedObj.unit})` : ''}</label>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      disabled={!selectedMedObj || selectedMedQty <= 1}
                      onClick={() => setSelectedMedQty(q => Math.max(1, q - 1))}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center hover:bg-slate-500/10 disabled:opacity-40 ${theme.inputBg}`}
                    >
                      <Minus size={15} />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={selectedMedObj ? Math.min(maxMedQty, selectedMedObj.stock || maxMedQty) : maxMedQty}
                      value={selectedMedQty}
                      onChange={e => {
                        const cap = selectedMedObj ? Math.min(maxMedQty, selectedMedObj.stock || maxMedQty) : maxMedQty;
                        setSelectedMedQty(Math.max(1, Math.min(cap, parseInt(e.target.value, 10) || 1)));
                      }}
                      className={`flex-1 min-w-0 min-h-[44px] px-2 py-2 rounded-xl border text-sm text-center font-bold outline-none focus:border-teal-500 ${theme.inputBg}`}
                    />
                    <button
                      type="button"
                      disabled={!selectedMedObj}
                      onClick={() => {
                        const cap = selectedMedObj ? Math.min(maxMedQty, selectedMedObj.stock || maxMedQty) : maxMedQty;
                        setSelectedMedQty(q => Math.min(cap, q + 1));
                      }}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center hover:bg-slate-500/10 disabled:opacity-40 ${theme.inputBg}`}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!selectedMedObj || selectedMedObj.stock <= 0 || !!selectedMedWarn}
                  onClick={addSelectedMedToCart}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-teal-600/20 disabled:opacity-40 disabled:shadow-none flex items-center justify-center gap-1.5 transition-all"
                >
                  <Plus size={16} /> เพิ่มลงรายการที่ขอ
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-5">
            <div className={`p-5 sm:p-6 rounded-3xl border space-y-3 ${theme.card}`}>
              <div className="flex items-center justify-between gap-2">
                <h4 className={`text-sm font-bold ${theme.heading}`}>รายการที่ขอ ({cart.length})</h4>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  medRequestMode === 'department'
                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                    : 'bg-teal-500/10 text-teal-600 dark:text-teal-400'
                }`}>
                  {medRequestMode === 'department' ? 'เบิกหน่วยงาน' : 'ส่วนตัว'}
                </span>
              </div>
              {medRequestMode === 'department' && (
                <p className={`text-[11px] font-medium ${theme.subText}`}>หน่วยงาน: <strong className={theme.heading}>{medDepartment}</strong></p>
              )}
              {cart.length === 0 && <p className={`text-xs ${theme.subText}`}>ยังไม่ได้เลือกยา</p>}
              {cart.map(i => {
                const medObj = medicines.find(m => m.id === i.id);
                const cap = Math.min(maxMedQty, medObj?.stock ?? maxMedQty);
                return (
                  <div key={i.id} className={`p-3 rounded-2xl border text-xs ${theme.cardInner}`}>
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold">{i.name}</span>
                      <button onClick={() => setCart(cart.filter(c => c.id !== i.id))} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg"><Trash2 size={15} /></button>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={() => setCart(cart.map(c => c.id === i.id ? { ...c, qty: Math.max(1, c.qty - 1) } : c))} className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-slate-500/10"><Minus size={14} /></button>
                      <span className="font-bold w-8 text-center">{i.qty}</span>
                      <button onClick={() => setCart(cart.map(c => c.id === i.id ? { ...c, qty: Math.min(cap, c.qty + 1) } : c))} className="w-9 h-9 rounded-lg border flex items-center justify-center hover:bg-slate-500/10"><Plus size={14} /></button>
                      <span className={theme.subText}>{i.unit}</span>
                    </div>
                  </div>
                );
              })}
              <textarea
                value={medSymptom}
                onChange={e => setMedSymptom(e.target.value)}
                rows={2}
                placeholder={medRequestMode === 'department' ? 'วัตถุประสงค์ / กิจกรรมที่เบิกยา *' : 'อาการที่ต้องการใช้ยา *'}
                className={inputCls}
              />
              <button
                disabled={submittingMed || cart.length === 0 || !medSymptom.trim() || (medRequestMode === 'department' && !medDepartment)}
                onClick={async () => {
                  setSubmittingMed(true);
                  try {
                    await onCreate('medicine', {
                      requestMode: medRequestMode,
                      departmentName: medRequestMode === 'department' ? medDepartment : null,
                      items: cart.map(({ id, name, en, unit, qty }) => ({ id, name, en, unit, qty })),
                      symptom: medSymptom.trim(),
                    });
                    setCart([]);
                    setMedSymptom('');
                    addToast(
                      medRequestMode === 'department' ? 'ส่งคำขอเบิกยาหน่วยงานแล้ว' : 'ส่งคำขอยาแล้ว',
                      'รอเจ้าหน้าที่ตรวจสอบและอนุมัติ'
                    );
                  } finally {
                    setSubmittingMed(false);
                  }
                }}
                className={primaryBtn}
              >
                <Send size={15} /> {submittingMed ? 'กำลังส่งคำขอ...' : medRequestMode === 'department' ? 'ส่งคำขอเบิกยาหน่วยงาน' : 'ส่งคำขอยา'}
              </button>
            </div>
            <div className={`p-5 rounded-3xl border ${theme.card}`}>
              <h4 className={`text-sm font-bold mb-3 ${theme.heading}`}>คำขอยาของฉัน</h4>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {myRequests.filter(r => r.type === 'medicine').length === 0 && <p className={`text-xs text-center py-4 ${theme.subText}`}>ยังไม่มีคำขอ</p>}
                {myRequests.filter(r => r.type === 'medicine').map(r => <RequestCard key={r.id} r={r} theme={theme} />)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- แท็บ 3: บริการด้านสุขภาวะจิต ---------- */}
      {tab === 'mental' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className={`p-5 sm:p-6 rounded-3xl border space-y-4 ${theme.card}`}>
              <div className="flex items-start gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <HeartHandshake size={22} />
                </div>
                <div>
                  <h3 className={`font-bold text-base ${theme.heading}`}>ขอรับบริการด้านสุขภาวะจิต</h3>
                  <p className={`text-xs mt-0.5 ${theme.subText}`}>
                    นัดหมายพูดคุยหรือปรึกษาผู้เชี่ยวชาญ/เจ้าหน้าที่ห้องพยาบาล เลือกได้ทั้งทางโทรศัพท์และ Walk-in
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2.5 text-xs">
                <Lock size={15} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <p className={theme.subText}>
                  <strong className={theme.heading}>การรักษาความลับ:</strong> ข้อมูลคำขอสุขภาวะจิตจะถูกจำกัดสิทธิ์การเข้าถึงเฉพาะเจ้าหน้าที่ห้องพยาบาลที่ได้รับมอบหมายเท่านั้น
                </p>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold">ช่องทางรับบริการ *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1.5">
                    {(['โทรศัพท์', 'Walk-in (เข้ารับบริการที่ห้องพยาบาล)'] as const).map(ch => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setMentalChannel(ch)}
                        className={`p-3 rounded-2xl border text-left text-xs font-bold transition-all ${
                          mentalChannel === ch
                            ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20'
                            : `${theme.cardInner} hover:border-teal-500/40`
                        }`}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>

                {mentalChannel === 'โทรศัพท์' && (
                  <div>
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Phone size={13} className="text-teal-600" /> เบอร์โทรศัพท์สำหรับติดต่อกลับ *
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={mentalPhone}
                      onChange={e => setMentalPhone(e.target.value)}
                      placeholder="เช่น 081-234-5678"
                      className={`mt-1.5 ${inputCls}`}
                    />
                    <p className={`text-[11px] mt-1 ${theme.subText}`}>
                      เจ้าหน้าที่จะโทรติดต่อกลับตามวันและช่วงเวลาที่คุณสะดวก (เห็นเฉพาะเจ้าหน้าที่ที่ได้รับมอบหมาย)
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Calendar size={13} className="text-teal-600" /> วันที่สะดวก *
                    </label>
                    <input
                      type="date"
                      min={todayIso}
                      value={mentalDate}
                      onChange={e => setMentalDate(e.target.value)}
                      className={`mt-1.5 ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Clock size={13} className="text-teal-600" /> ห้วงเวลาที่สะดวก *
                    </label>
                    <CustomSelect
                      value={mentalTimeSlot}
                      onChange={setMentalTimeSlot}
                      modalTitle="ห้วงเวลาที่สะดวก"
                      className={`mt-1.5 ${inputCls}`}
                      options={SERVICE_TIME_SLOTS.map(slot => ({ value: slot, label: slot }))}
                    />
                  </div>
                </div>
                {mentalDate && mentalDate < todayIso && (
                  <p className="text-xs text-rose-600 font-semibold">ไม่สามารถเลือกวันที่ผ่านมาแล้วได้</p>
                )}

                <div>
                  <label className="text-xs font-semibold">
                    หัวข้อหรือรายละเอียดที่ต้องการปรึกษา <span className={`font-normal ${theme.subText}`}>(ไม่บังคับ ไม่จำเป็นต้องเปิดเผยข้อมูลส่วนตัวเกินความจำเป็น)</span>
                  </label>
                  <textarea
                    value={mentalTopic}
                    onChange={e => setMentalTopic(e.target.value)}
                    rows={3}
                    placeholder="เช่น ความเครียดจากการเรียน ปัญหาการนอน หรือระบุเพียง 'ขอปรึกษาเบื้องต้น'"
                    className={`mt-1.5 ${inputCls}`}
                  />
                </div>

                <button
                  disabled={submittingMental || !mentalDate || mentalDate < todayIso || !mentalTimeSlot || isMentalPhoneInvalid}
                  onClick={async () => {
                    if (mentalDate < todayIso) {
                      addToast('วันที่ไม่ถูกต้อง', 'กรุณาเลือกวันปัจจุบันหรือวันล่วงหน้า', 'error');
                      return;
                    }
                    if (isMentalPhoneInvalid) {
                      addToast('กรุณากรอกเบอร์โทรศัพท์', 'กรอกเบอร์โทรศัพท์อย่างน้อย 9–10 หลักเพื่อให้เจ้าหน้าที่ติดต่อกลับ', 'warning');
                      return;
                    }
                    setSubmittingMental(true);
                    try {
                      await onCreate('mental', {
                        channel: mentalChannel,
                        phone: mentalChannel === 'โทรศัพท์' ? mentalPhone.trim() : null,
                        bookingDate: mentalDate,
                        timeSlot: mentalTimeSlot,
                        topic: mentalTopic.trim() || 'ขอรับคำปรึกษาด้านสุขภาวะจิต',
                      });
                      setMentalPhone('');
                      setMentalTopic('');
                      setMentalDate(todayIso);
                      addToast('ส่งคำขอบริการสุขภาวะจิตแล้ว', 'เจ้าหน้าที่จะรับเรื่องและติดต่อ/นัดหมายตามช่วงเวลาที่ระบุ');
                    } finally {
                      setSubmittingMental(false);
                    }
                  }}
                  className={primaryBtn}
                >
                  <Send size={15} /> {submittingMental ? 'กำลังส่งคำขอ...' : 'ส่งคำขอรับบริการสุขภาวะจิต'}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className={`p-5 rounded-3xl border ${theme.card}`}>
              <h4 className={`text-sm font-bold mb-3 ${theme.heading}`}>คำขอรับบริการสุขภาวะจิตของฉัน</h4>
              <div className="space-y-3">
                {myRequests.filter(r => r.type === 'mental').length === 0 && (
                  <p className={`text-xs text-center py-8 ${theme.subText}`}>ยังไม่มีคำขอรับบริการ</p>
                )}
                {myRequests.filter(r => r.type === 'mental').map(r => (
                  <RequestCard key={r.id} r={r} theme={theme} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- แท็บ 3: แจ้งประวัติแพ้ยา ---------- */}
      {tab === 'allergy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className={`p-5 sm:p-6 rounded-3xl border space-y-4 ${theme.card}`}>
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-600"><ShieldAlert size={22} /></div>
              <div>
                <h3 className={`font-bold text-base ${theme.heading}`}>บันทึกประวัติการแพ้ยา</h3>
                <p className={`text-xs mt-0.5 ${theme.subText}`}>เจ้าหน้าที่จะยืนยันข้อมูลก่อนนำไปใช้ตรวจสอบตอนจ่ายยา</p>
              </div>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!form.drugName.trim()) return;
                await onCreate('allergy', { ...form, drugName: form.drugName.trim() });
                setForm({ drugName: '', drugFamily: DRUG_FAMILY_OPTIONS[0], reaction: '', severity: SEVERITIES[0] });
                addToast('บันทึกประวัติแพ้ยาแล้ว', 'รอเจ้าหน้าที่ยืนยันข้อมูล');
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-semibold">ชื่อยาที่แพ้ *</label>
                <input required value={form.drugName} onChange={e => setForm({ ...form, drugName: e.target.value })}
                  placeholder="เช่น อะม็อกซีซิลลิน, ไอบูโพรเฟน" className={`mt-1.5 ${inputCls}`} />
              </div>
              <div>
                <label className="text-xs font-semibold">กลุ่มยา (ถ้าทราบ)</label>
                <CustomSelect
                  value={form.drugFamily}
                  onChange={val => setForm({ ...form, drugFamily: val })}
                  modalTitle="เลือกกลุ่มยา"
                  className={`mt-1.5 ${inputCls}`}
                  options={DRUG_FAMILY_OPTIONS.map(f => ({ value: f, label: f }))}
                />
              </div>
              <div>
                <label className="text-xs font-semibold">อาการที่เกิดเมื่อแพ้</label>
                <input value={form.reaction} onChange={e => setForm({ ...form, reaction: e.target.value })}
                  placeholder="เช่น ผื่นคัน ลมพิษ แน่นหน้าอก" className={`mt-1.5 ${inputCls}`} />
              </div>
              <div>
                <label className="text-xs font-semibold">ระดับความรุนแรง</label>
                <CustomSelect
                  value={form.severity}
                  onChange={val => setForm({ ...form, severity: val })}
                  modalTitle="ระดับความรุนแรง"
                  className={`mt-1.5 ${inputCls}`}
                  options={SEVERITIES.map(s => ({ value: s, label: s }))}
                />
              </div>
              <button className={primaryBtn}><Send size={15} /> บันทึกประวัติแพ้ยา</button>
            </form>
          </div>
          <div className={`p-5 sm:p-6 rounded-3xl border ${theme.card}`}>
            <h4 className={`text-sm font-bold mb-4 ${theme.heading}`}>รายการแพ้ยาของฉัน</h4>
            <div className="space-y-3">
              {myAllergyReqs.length === 0 && <p className={`text-xs text-center py-10 ${theme.subText}`}>ยังไม่มีประวัติการแพ้ยา</p>}
              {myAllergyReqs.map(r => (
                <div key={r.id} className={`p-4 rounded-2xl border text-xs flex justify-between items-start gap-2 ${theme.cardInner}`}>
                  <div>
                    <p className="font-bold text-rose-600 dark:text-rose-400">{r.payload.drugName} <span className={`font-normal ${theme.subText}`}>({r.payload.drugFamily})</span></p>
                    <p className={`mt-1 ${theme.subText}`}>{r.payload.reaction || '-'} • {r.payload.severity}</p>
                  </div>
                  {r.status === REQ_STATUS.APPROVED ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] whitespace-nowrap"><CheckCircle2 size={13} /> ยืนยันแล้ว</span>
                  ) : (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold text-[11px] whitespace-nowrap"><Clock size={13} /> รอยืนยัน</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------- แท็บ 4: ติดตามคำขอของฉัน ---------- */}
      {tab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`lg:col-span-8 p-5 sm:p-6 rounded-3xl border space-y-4 ${theme.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className={`font-bold text-base flex items-center gap-2 ${theme.heading}`}>
                  <Activity size={17} className="text-teal-600 dark:text-teal-400" /> ติดตามสถานะคำขอของฉัน
                </h3>
                <p className={`text-xs mt-0.5 ${theme.subText}`}>แสดงความคืบหน้าทุกขั้นตอนแบบเรียลไทม์ ({myRequests.length} รายการ)</p>
              </div>
              {onRefresh && (
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={refreshing}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all hover:border-teal-500/40 ${theme.cardInner}`}
                >
                  <RefreshCw size={13} className={refreshing ? 'animate-spin text-teal-600' : ''} />
                  <span>อัปเดตสถานะล่าสุด</span>
                </button>
              )}
              <div className="flex flex-wrap gap-1.5 w-full">
                {[
                  { id: 'all' as const, label: 'ทั้งหมด' },
                  { id: 'active' as const, label: `กำลังดำเนินการ (${activeRequests.length})` },
                  { id: 'bed' as const, label: 'จองเตียง' },
                  { id: 'medicine' as const, label: 'ขอยา / เบิกยา' },
                  { id: 'mental' as const, label: 'สุขภาวะจิต' },
                  { id: 'allergy' as const, label: 'แพ้ยา' },
                  { id: 'emergency' as const, label: 'ฉุกเฉิน' },
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setHistoryFilter(f.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      historyFilter === f.id ? 'bg-teal-600 text-white border-teal-600' : `${theme.cardInner} hover:border-teal-500/40`
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 max-h-[36rem] overflow-y-auto custom-scrollbar">
              {filteredHistory.length === 0 ? (
                <div className={`py-12 px-4 rounded-2xl border text-center space-y-2 ${theme.cardInner}`}>
                  <ClipboardList size={32} className={`mx-auto ${theme.subText}`} />
                  <p className={`text-sm font-semibold ${theme.heading}`}>ยังไม่มีรายการคำขอในหมวดนี้</p>
                  <p className={`text-xs ${theme.subText}`}>เลือกแท็บ "จองเตียงพักฟื้น" หรือ "ขอยาตามอาการ" ด้านบนเพื่อส่งคำขอ</p>
                </div>
              ) : (
                filteredHistory.map(r => <RequestCard key={r.id} r={r} theme={theme} />)
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <BedZoneMapCard />
            <div className={`p-5 rounded-3xl border space-y-3 ${theme.card}`}>
              <h4 className={`text-sm font-bold ${theme.heading}`}>คำแนะนำก่อนเข้ารับบริการ</h4>
              <div className="space-y-2 text-xs">
                <div className={`p-3 rounded-2xl border ${theme.cardInner}`}>
                  <p className={`font-bold ${theme.heading}`}>1. ตรวจสอบข้อมูลแพ้ยาเสมอ</p>
                  <p className={`text-[11px] mt-0.5 ${theme.subText}`}>ระบบจะบล็อกการขอยาที่ตรงหรือข้ามกลุ่มกับประวัติแพ้ยาอัตโนมัติ</p>
                </div>
                <div className={`p-3 rounded-2xl border ${theme.cardInner}`}>
                  <p className={`font-bold ${theme.heading}`}>2. ติดตามสถานะก่อนเดินมาห้องพยาบาล</p>
                  <p className={`text-[11px] mt-0.5 ${theme.subText}`}>เมื่อพยาบาลอนุมัติแล้ว สถานะจะเปลี่ยนเป็น "จัดเตียงให้แล้ว" หรือ "พร้อมรับยา"</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Custom Emergency Confirm Modal */}
      {emergencyConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className={`w-full max-w-sm rounded-3xl border p-6 space-y-4 shadow-2xl ${theme.modalBg || theme.card}`}>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-600 shrink-0">
                <Siren size={24} />
              </div>
              <div>
                <h4 className={`font-bold text-base ${theme.heading}`}>ยืนยันแจ้งเหตุฉุกเฉิน</h4>
                <p className={`text-xs mt-0.5 ${theme.subText}`}>ส่งสัญญาณเรียกเจ้าหน้าที่ห้องพยาบาลมาดูแลทันที</p>
              </div>
            </div>
            <p className={`text-xs leading-relaxed ${theme.subText}`}>
              ระบบจะส่งเสียงแจ้งเตือนและอีเมลด่วนไปยังเจ้าหน้าที่ห้องพยาบาลทันที หากมีอาการรุนแรงหรือหมดสติกรุณาโทร <strong>{EMERGENCY_HOTLINE}</strong>
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEmergencyConfirmOpen(false)}
                className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-bold ${theme.cardInner}`}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={confirmSendEmergency}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md"
              >
                ยืนยันเรียกทันที
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
