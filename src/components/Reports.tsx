import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Printer, Sparkles, Users, Siren, Building2, Pill, Calendar, Loader2 } from 'lucide-react';
import { computeStats, answerQuestion, getStockStatus } from '../ai';

type ReportPeriod = 'week' | 'month' | 'quarter' | 'year' | 'all';

const PERIOD_OPTIONS: { id: ReportPeriod; label: string }[] = [
  { id: 'week', label: 'รายสัปดาห์' },
  { id: 'month', label: 'รายเดือน' },
  { id: 'quarter', label: 'รายสามเดือน' },
  { id: 'year', label: 'รายปี' },
  { id: 'all', label: 'ทั้งหมด' },
];

function getPeriodRange(period: ReportPeriod, now = new Date()): { start: Date; end: Date; description: string } | null {
  if (period === 'all') return null;
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  if (period === 'week') {
    // สัปดาห์เริ่มวันจันทร์ (Monday = 1, Sunday = 0 -> 6)
    const dayOffset = (now.getDay() + 6) % 7;
    const start = new Date(y, m, d - dayOffset, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
    return {
      start,
      end,
      description: `${start.toLocaleDateString('th-TH')} – ${end.toLocaleDateString('th-TH')}`,
    };
  }

  if (period === 'month') {
    const start = new Date(y, m, 1, 0, 0, 0, 0);
    const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
    return {
      start,
      end,
      description: start.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' }),
    };
  }

  if (period === 'quarter') {
    const qIndex = Math.floor(m / 3); // 0..3
    const qStartMonth = qIndex * 3;
    const start = new Date(y, qStartMonth, 1, 0, 0, 0, 0);
    const end = new Date(y, qStartMonth + 3, 0, 23, 59, 59, 999);
    return {
      start,
      end,
      description: `ไตรมาส ${qIndex + 1}/${y + 543} (${start.toLocaleDateString('th-TH', { month: 'short' })}–${end.toLocaleDateString('th-TH', { month: 'short' })})`,
    };
  }

  const start = new Date(y, 0, 1, 0, 0, 0, 0);
  const end = new Date(y, 11, 31, 23, 59, 59, 999);
  return {
    start,
    end,
    description: `ปี ${y + 543}`,
  };
}

function getVisitDate(v: any): Date | null {
  const raw = v?.createdAt || v?.created_at || v?.date;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function BarList({ title, rows, color, theme }: { title: string; rows: [string, number][]; color: string; theme: any }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (
    <div className={`p-5 rounded-2xl border ${theme.card}`}>
      <h4 className={`font-bold text-sm mb-4 ${theme.heading}`}>{title}</h4>
      {rows.length === 0 && <p className={`text-xs ${theme.subText}`}>ยังไม่มีข้อมูล</p>}
      <div className="space-y-2.5">
        {rows.map(([label, value]) => (
          <div key={label} className="text-xs">
            <div className="flex justify-between mb-1">
              <span className="font-medium truncate pr-2">{label}</span>
              <span className="font-mono font-bold">{value}</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${(value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HourChart({ rows, theme }: { rows: [string, number][]; theme: any }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (
    <div className={`p-5 rounded-2xl border ${theme.card}`}>
      <h4 className={`font-bold text-sm mb-4 ${theme.heading}`}>ช่วงเวลาที่มีผู้ใช้บริการ</h4>
      <div className="flex items-end gap-3 h-40">
        {rows.map(([hour, v]) => (
          <div key={hour} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
            <span className="text-[10px] font-bold">{v}</span>
            <div className="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-sky-400" style={{ height: `${(v / max) * 100}%` }} />
            <span className={`text-[10px] font-mono ${theme.subText}`}>{hour}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Reports({ data, theme, addToast }: { data: any; theme: any; addToast: Function }) {
  const { visits = [], students = [], medicines = [], beds = [], requests = [] } = data;
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [exporting, setExporting] = useState(false);

  const range = useMemo(() => getPeriodRange(period), [period]);
  const periodLabel = PERIOD_OPTIONS.find(p => p.id === period)?.label || 'ทั้งหมด';
  const legacyCount = useMemo(() => visits.filter((v: any) => !getVisitDate(v)).length, [visits]);

  const filteredVisits = useMemo(() => {
    if (!range) return visits;
    return visits.filter((v: any) => {
      const dt = getVisitDate(v);
      if (!dt) return false;
      return dt >= range.start && dt <= range.end;
    });
  }, [visits, range]);

  const filteredRequests = useMemo(() => {
    if (!range) return requests;
    return requests.filter((r: any) => {
      const dt = r?.createdAt ? new Date(r.createdAt) : null;
      if (!dt || Number.isNaN(dt.getTime())) return false;
      return dt >= range.start && dt <= range.end;
    });
  }, [requests, range]);

  const requestSummary = useMemo(() => [
    { label: 'จองเตียงพักฟื้น', count: filteredRequests.filter((r: any) => r.type === 'bed').length, cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
    { label: 'ขอยา / เบิกยา', count: filteredRequests.filter((r: any) => r.type === 'medicine').length, cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
    { label: 'สุขภาวะจิต (ยอดรวม)', count: filteredRequests.filter((r: any) => r.type === 'mental').length, cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
    { label: 'แจ้งประวัติแพ้ยา', count: filteredRequests.filter((r: any) => r.type === 'allergy').length, cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    { label: 'เรียกฉุกเฉิน (SOS)', count: filteredRequests.filter((r: any) => r.type === 'emergency').length, cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  ], [filteredRequests]);

  const stats = useMemo(() => computeStats(filteredVisits, students), [filteredVisits, students]);
  const triageColor: Record<string, string> = { 'ฉุกเฉิน': 'bg-rose-500', 'ด่วน': 'bg-amber-500', 'ปกติ': 'bg-emerald-500' };

  const exportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const mod: any = await import('exceljs');
      const ExcelJS = mod?.Workbook ? mod : mod?.default;
      const wb = new ExcelJS.Workbook();
      wb.creator = 'KSUCare System';
      wb.created = new Date();

      const KSU_BLUE = 'FF1F68B5';
      const KSU_LIGHT = 'FFEEF6FD';
      const ZEBRA = 'FFF8FAFC';
      const BORDER_COLOR = 'FFCBD5E1';
      const thinBorder: any = {
        top: { style: 'thin', color: { argb: BORDER_COLOR } },
        left: { style: 'thin', color: { argb: BORDER_COLOR } },
        bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
        right: { style: 'thin', color: { argb: BORDER_COLOR } },
      };

      const styleTitle = (ws: any, cols: number, title: string, subtitle: string) => {
        ws.mergeCells(1, 1, 1, cols);
        ws.mergeCells(2, 1, 2, cols);
        const r1 = ws.getCell(1, 1);
        r1.value = title;
        r1.font = { name: 'Tahoma', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
        r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: KSU_BLUE } };
        r1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        ws.getRow(1).height = 28;

        const r2 = ws.getCell(2, 1);
        r2.value = subtitle;
        r2.font = { name: 'Tahoma', size: 10, italic: true, color: { argb: 'FF334155' } };
        r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: KSU_LIGHT } };
        r2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        ws.getRow(2).height = 20;
      };

      const styleTableHeader = (row: any) => {
        row.height = 24;
        row.eachCell((cell: any) => {
          cell.font = { name: 'Tahoma', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A5493' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
          cell.border = thinBorder;
        });
      };

      const autoFit = (ws: any, minW = 12, maxW = 46) => {
        ws.columns.forEach((col: any) => {
          let max = minW;
          col.eachCell({ includeEmpty: false }, (cell: any) => {
            if (cell.row <= 2) return;
            const val = String(cell.value ?? '');
            const lines = val.split('\n');
            for (const ln of lines) {
              const len = ln.length + 4;
              if (len > max) max = len;
            }
          });
          col.width = Math.min(maxW, max);
        });
      };

      const rangeText = `${periodLabel}${range ? ` (${range.description})` : ''}`;
      const exportedAt = new Date().toLocaleString('th-TH');

      // ================= SHEET 1: สรุปภาพรวม =================
      const wsSum = wb.addWorksheet('สรุปภาพรวม');
      styleTitle(
        wsSum,
        3,
        'รายงานสรุปสถิติห้องพยาบาล มหาวิทยาลัยกาฬสินธุ์ (KSUCare)',
        `ช่วงเวลา: ${rangeText} • ส่งออกเมื่อ ${exportedAt} • ไม่ระบุข้อมูลส่วนบุคคล (PDPA)`
      );

      const addSummarySection = (heading: string, rows: [string, string | number, string][]) => {
        wsSum.addRow([]);
        const secRow = wsSum.addRow([heading, 'จำนวน', 'หน่วย / หมายเหตุ']);
        styleTableHeader(secRow);
        rows.forEach((r, idx) => {
          const row = wsSum.addRow(r);
          row.height = 20;
          row.eachCell((cell: any, colNum: number) => {
            cell.font = { name: 'Tahoma', size: 10, bold: colNum === 2 };
            cell.border = thinBorder;
            if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
            cell.alignment = { vertical: 'middle', horizontal: colNum === 2 ? 'right' : 'left' };
          });
        });
      };

      addSummarySection('1. ตัวชี้วัดหลัก (KPI)', [
        ['ผู้รับบริการทั้งหมด', stats.total, 'ครั้ง'],
        ['กรณีฉุกเฉิน (Triage: ฉุกเฉิน)', filteredVisits.filter((v: any) => v.triage === 'ฉุกเฉิน').length, 'ราย'],
        ['ส่งต่อโรงพยาบาล', filteredVisits.filter((v: any) => String(v.status || '').includes('ส่งตัว')).length, 'ราย'],
        ['จำนวนรายการยาที่จ่าย', filteredVisits.reduce((s: number, v: any) => s + (v.meds?.length || 0), 0), 'รายการ'],
      ]);

      addSummarySection(
        '2. สรุปคำขอออนไลน์แยกตามบริการ',
        requestSummary.map(item => [item.label, item.count, 'ครั้ง'])
      );

      addSummarySection(
        '3. ผู้ใช้บริการแยกตามประเภท',
        ((stats as any).roleCounts || []).map(([k, v]: [string, number]) => [k, v, 'ครั้ง'])
      );

      addSummarySection(
        '4. ผู้ใช้บริการแยกตามคณะ / หน่วยงาน',
        (stats.facultyCounts || []).map(([k, v]: [string, number]) => [k || '-', v, 'ครั้ง'])
      );

      addSummarySection(
        '5. กลุ่มอาการที่พบบ่อย',
        (stats.symptomCounts || []).map(([k, v]: [string, number]) => [k, v, 'ครั้ง'])
      );

      autoFit(wsSum, 16, 52);

      // ================= SHEET 2: ประวัติการรับบริการ =================
      const wsVisits = wb.addWorksheet('ประวัติการรับบริการ', {
        views: [{ state: 'frozen', ySplit: 3 }],
      });
      const visitHeaders = [
        'รหัสการรับบริการ', 'วันที่บันทึก', 'เวลา', 'ช่องทางรับบริการ', 'ประเภทผู้รับบริการ',
        'คณะ / หน่วยงาน', 'สาขาวิชา / ฝ่ายงาน', 'อาการสำคัญ', 'ระดับความเร่งด่วน',
        'การวินิจฉัย', 'ยาที่จ่าย', 'เตียงพักฟื้น', 'สถานะ',
      ];
      styleTitle(
        wsVisits,
        visitHeaders.length,
        'ประวัติการเข้ารับบริการห้องพยาบาล (ไม่ระบุตัวตนตามนโยบาย PDPA)',
        `ช่วงเวลา: ${rangeText} • จำนวน ${filteredVisits.length} รายการ`
      );
      const vHeadRow = wsVisits.addRow(visitHeaders);
      styleTableHeader(vHeadRow);

      filteredVisits.forEach((v: any, idx: number) => {
        const dt = getVisitDate(v);
        const bedName = v.bedId ? (beds.find((b: any) => b.id === v.bedId)?.name || v.bedId) : '-';
        const channel = v.requestId ? 'คำขอออนไลน์' : 'Walk-in (ห้องพยาบาล)';
        const row = wsVisits.addRow([
          v.id || '-',
          dt ? dt.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-',
          v.time || '-',
          channel,
          v.patientRole || 'นักศึกษา',
          v.faculty || '-',
          v.department || '-',
          v.symptom || '-',
          v.triage || 'ปกติ',
          v.diagnosis || '-',
          (v.meds || []).join(', ') || '-',
          bedName,
          v.status || '-',
        ]);
        row.height = 21;
        row.eachCell((cell: any, colNum: number) => {
          const isTriage = colNum === 9;
          const triageColor =
            v.triage === 'ฉุกเฉิน' ? 'FFDC2626' : v.triage === 'ด่วน' ? 'FFD97706' : 'FF059669';
          cell.font = {
            name: 'Tahoma',
            size: 10,
            bold: isTriage,
            color: isTriage ? { argb: triageColor } : { argb: 'FF0F172A' },
          };
          cell.border = thinBorder;
          if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
          cell.alignment = {
            vertical: 'middle',
            horizontal: colNum === 2 || colNum === 3 || colNum === 9 ? 'center' : 'left',
            wrapText: true,
          };
        });
      });
      autoFit(wsVisits, 14, 42);

      // ================= SHEET 3: สต็อกยาและเวชภัณฑ์ =================
      const wsMeds = wb.addWorksheet('สต็อกยาและเวชภัณฑ์', {
        views: [{ state: 'frozen', ySplit: 3 }],
      });
      const medHeaders = [
        'รหัสยา', 'ชื่อยา / เวชภัณฑ์', 'ชื่อภาษาอังกฤษ', 'หมวดหมู่',
        'คงเหลือ', 'จุดสั่งซื้อขั้นต่ำ', 'หน่วย', 'สถานะสต็อก', 'Lot ผลิต', 'วันหมดอายุ',
      ];
      styleTitle(
        wsMeds,
        medHeaders.length,
        'รายงานคลังยาและเวชภัณฑ์ห้องพยาบาล มหาวิทยาลัยกาฬสินธุ์',
        `ข้อมูล ณ วันที่ ${exportedAt} • ทั้งหมด ${medicines.length} รายการ`
      );
      const mHeadRow = wsMeds.addRow(medHeaders);
      styleTableHeader(mHeadRow);

      medicines.forEach((m: any, idx: number) => {
        const stockSt = m.stock <= 0 ? 'หมดสต็อก' : getStockStatus(m);
        const row = wsMeds.addRow([
          m.id, m.name, m.en || '-', m.category || '-',
          m.stock, m.min, m.unit || '-', stockSt, m.lot || '-', m.expiry || '-',
        ]);
        row.height = 20;
        row.eachCell((cell: any, colNum: number) => {
          const isSt = colNum === 8;
          const stColor =
            stockSt === 'หมดสต็อก' || stockSt === 'วิกฤต' ? 'FFDC2626' : stockSt === 'เหลือน้อย' ? 'FFD97706' : 'FF059669';
          cell.font = {
            name: 'Tahoma',
            size: 10,
            bold: isSt || colNum === 5,
            color: isSt ? { argb: stColor } : { argb: 'FF0F172A' },
          };
          cell.border = thinBorder;
          if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
          cell.alignment = {
            vertical: 'middle',
            horizontal: colNum === 5 || colNum === 6 ? 'right' : colNum === 1 || colNum === 7 || colNum === 8 || colNum === 10 ? 'center' : 'left',
          };
        });
      });
      autoFit(wsMeds, 12, 42);

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ksucare-report-${period}-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('ส่งออก Excel สำเร็จ', `ดาวน์โหลดไฟล์ .xlsx 3 ชีต (${filteredVisits.length} รายการ, ช่วง${periodLabel}) เรียบร้อย`);
    } catch (err: any) {
      console.error('Excel export error:', err);
      addToast('ส่งออก Excel ไม่สำเร็จ', err?.message || 'เกิดข้อผิดพลาดในการสร้างไฟล์ .xlsx', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5">
      {/* หัวรายงานสำหรับหน้าพิมพ์ / PDF */}
      <div className="hidden print:block pb-3 border-b-2 border-slate-300">
        <h2 className="text-lg font-black text-slate-900">รายงานสถิติการให้บริการห้องพยาบาล มหาวิทยาลัยกาฬสินธุ์ (KSUCare)</h2>
        <p className="text-xs text-slate-600 mt-0.5">
          ช่วงเวลา: {periodLabel}{range ? ` (${range.description})` : ''} • พิมพ์เมื่อ {new Date().toLocaleString('th-TH')}
        </p>
      </div>

      <div className={`p-4 sm:p-6 rounded-2xl border ${theme.card} space-y-4 no-print`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 sm:p-3 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0"><BarChart3 size={22} /></div>
            <div>
              <h3 className={`font-bold text-base sm:text-lg ${theme.heading}`}>รายงาน & สถิติห้องพยาบาล</h3>
              <p className={`text-xs ${theme.subText}`}>
                {range ? `ช่วงเวลา: ${range.description} (${filteredVisits.length} รายการ)` : `ข้อมูลทั้งหมด (${filteredVisits.length} รายการ)`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportExcel}
              disabled={exporting}
              className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 shadow-md flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              <span>{exporting ? 'กำลังสร้างไฟล์ Excel...' : 'ส่งออก Excel (.xlsx)'}</span>
            </button>
            <button onClick={() => window.print()} className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl border border-teal-500/30 text-teal-700 dark:text-teal-300 font-bold text-xs hover:bg-teal-500/10 flex items-center justify-center gap-1.5">
              <Printer size={14} /> พิมพ์ / PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-semibold flex items-center gap-1.5 ${theme.subText}`}>
              <Calendar size={14} className="text-teal-600" /> ช่วงเวลารายงาน:
            </span>
            {PERIOD_OPTIONS.map(opt => (
              <button
                key={opt.id}
                onClick={() => setPeriod(opt.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  period === opt.id
                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                    : `${theme.cardInner} hover:border-teal-500/40`
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {legacyCount > 0 && period !== 'all' && (
            <p className={`text-[11px] ${theme.subText}`}>
              * มีข้อมูลเดิม {legacyCount} รายการที่ไม่มีวันที่บันทึก (เลือก "ทั้งหมด" เพื่อดูรวม)
            </p>
          )}
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'ผู้รับบริการทั้งหมด', value: stats.total, unit: 'ครั้ง', icon: Users, valCls: theme.heading, bgCls: 'bg-teal-500/10 text-teal-600 dark:text-teal-400' },
          { label: 'กรณีฉุกเฉิน', value: filteredVisits.filter((v: any) => v.triage === 'ฉุกเฉิน').length, unit: 'ราย', icon: Siren, valCls: 'text-rose-600 dark:text-rose-400', bgCls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
          { label: 'ส่งต่อโรงพยาบาล', value: filteredVisits.filter((v: any) => String(v.status || '').includes('ส่งตัว')).length, unit: 'ราย', icon: Building2, valCls: 'text-amber-600 dark:text-amber-400', bgCls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
          { label: 'จำนวนการจ่ายยา', value: filteredVisits.reduce((s: number, v: any) => s + (v.meds?.length || 0), 0), unit: 'รายการ', icon: Pill, valCls: 'text-sky-600 dark:text-sky-400', bgCls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`p-4 rounded-2xl border ${theme.card}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className={`text-[11px] font-semibold ${theme.subText}`}>{k.label}</p>
                  <p className={`text-2xl font-black mt-1 ${k.valCls}`}>
                    {k.value} <span className={`text-xs font-normal ${theme.subText}`}>{k.unit}</span>
                  </p>
                </div>
                <div className={`p-2 rounded-xl shrink-0 ${k.bgCls}`}>
                  <Icon size={18} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Summary */}
      <div className="p-5 rounded-2xl bg-teal-500/10 border border-teal-500/30">
        <p className="text-xs font-bold text-teal-700 dark:text-teal-300 flex items-center gap-2 mb-2">
          <Sparkles size={14} /> AI สรุปภาพรวมอัตโนมัติ ({periodLabel}{range ? `: ${range.description}` : ''})
        </p>
        <p className="text-xs whitespace-pre-line leading-relaxed">
          {answerQuestion('สรุปสถิติวันนี้', { ...data, visits: filteredVisits }).replace(
            '📊 สรุปภาพรวมวันนี้:',
            `📊 สรุปภาพรวมช่วง${periodLabel}${range ? ` (${range.description})` : ''}:`
          )}
        </p>
      </div>

      {/* สรุปยอดคำขอออนไลน์แยกตามประเภท */}
      <div className={`p-5 rounded-2xl border ${theme.card} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <h4 className={`font-bold text-sm ${theme.heading}`}>สรุปคำขอออนไลน์แยกตามบริการ</h4>
          <span className={`text-xs font-mono font-bold ${theme.subText}`}>รวม {filteredRequests.length} คำขอ</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {requestSummary.map(item => (
            <div key={item.label} className={`p-3 rounded-xl border ${theme.cardInner}`}>
              <p className={`text-[11px] font-semibold truncate ${theme.subText}`}>{item.label}</p>
              <p className={`text-xl font-black mt-1 inline-block px-2 py-0.5 rounded-lg ${item.cls}`}>
                {item.count} <span className="text-[11px] font-semibold">ครั้ง</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <BarList title="กลุ่มอาการที่พบบ่อย (จากรายการอาการมาตรฐาน)" rows={stats.symptomCounts.slice(0, 8) as any} color="bg-teal-500" theme={theme} />
        <BarList title="ผู้ใช้บริการแยกตามคณะ" rows={stats.facultyCounts as any} color="bg-indigo-500" theme={theme} />
        <BarList title="ผู้ใช้บริการแยกตามประเภท" rows={(stats as any).roleCounts as any} color="bg-sky-500" theme={theme} />
        <HourChart rows={stats.hourCounts as any} theme={theme} />
        <div className={`p-5 rounded-2xl border ${theme.card}`}>
          <h4 className={`font-bold text-sm mb-4 ${theme.heading}`}>ระดับความเร่งด่วน (Triage)</h4>
          <div className="flex h-6 rounded-full overflow-hidden mb-4">
            {stats.triageCounts.map(([k, v]) => (
              <div key={k} className={triageColor[k] || 'bg-slate-400'} style={{ width: `${(v / Math.max(1, stats.total)) * 100}%` }} title={`${k}: ${v}`} />
            ))}
          </div>
          <div className="space-y-1.5 text-xs">
            {stats.triageCounts.map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="flex items-center gap-2"><span className={`w-3 h-3 rounded ${triageColor[k] || 'bg-slate-400'}`} />{k}</span>
                <span className="font-mono font-bold">{v} ({Math.round((v / Math.max(1, stats.total)) * 100)}%)</span>
              </div>
            ))}
          </div>
        </div>
        <BarList title="ยาที่จ่ายบ่อย" rows={stats.medCounts.slice(0, 6) as any} color="bg-amber-500" theme={theme} />
        <BarList title="สารที่นักศึกษาแพ้ (ข้อมูลรวม)" rows={stats.allergenCounts.slice(0, 6) as any} color="bg-rose-500" theme={theme} />
      </div>
    </div>
  );
}
