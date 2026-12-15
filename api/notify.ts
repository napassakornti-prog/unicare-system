import nodemailer from 'nodemailer';

const TYPE_LABELS: Record<string, string> = {
  bed: 'จองเตียงพักฟื้น',
  medicine: 'ขอยา / เบิกยา',
  mental: 'บริการสุขภาวะจิต',
  allergy: 'แจ้งประวัติแพ้ยา',
  emergency: 'เรียกฉุกเฉิน (SOS)',
};

const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function summarizePayload(req: any, includeSensitive = false): string {
  const p = req?.payload || {};
  switch (req?.type) {
    case 'bed': {
      const slot = [p.bookingDate, p.timeSlot].filter(Boolean).map(esc).join(' • ');
      const bed = p.bedName ? `เตียงที่จัดให้: ${esc(p.bedName)}` : p.preferredBedName ? `เตียงที่ต้องการ: ${esc(p.preferredBedName)}` : '';
      return [
        p.symptom ? `อาการ: ${esc(p.symptom)}` : '',
        slot ? `วัน/เวลา: ${slot}` : '',
        bed,
      ].filter(Boolean).join('<br/>');
    }
    case 'medicine': {
      const mode = p.requestMode === 'department' ? `เบิกในนามหน่วยงาน: ${p.departmentName || '-'}` : 'ขอรับยาในนามส่วนตัว';
      const items = (p.items || []).map((i: any) => `• ${esc(i.name)} x${esc(i.qty)} ${esc(i.unit || '')}`).join('<br/>');
      return [
        esc(mode),
        p.symptom ? `${p.requestMode === 'department' ? 'วัตถุประสงค์' : 'อาการ'}: ${esc(p.symptom)}` : '',
        items,
      ].filter(Boolean).join('<br/>');
    }
    case 'mental': {
      const slot = [p.bookingDate, p.timeSlot].filter(Boolean).join(' • ');
      // ปกป้องความลับผู้ขอ: ไม่ส่งหัวข้อ/รายละเอียดส่วนตัวในอีเมล
      return [
        p.channel ? `ช่องทาง: ${esc(p.channel)}` : '',
        slot ? `วันที่สะดวก: ${esc(slot)}` : '',
        includeSensitive ? 'กรุณาเข้าสู่ระบบผู้ดูแลเพื่อดูรายละเอียด (ข้อมูลจำกัดสิทธิ์)' : '',
      ].filter(Boolean).join('<br/>');
    }
    case 'allergy':
      return `ยาที่แพ้: ${esc(p.drugName || '-')} (${esc(p.drugFamily || '-')})<br/>อาการ: ${esc(p.reaction || '-')} • ระดับ: ${esc(p.severity || '-')}`;
    case 'emergency':
      return `${esc(p.message || 'ผู้ป่วยกดปุ่มเรียกฉุกเฉิน')}${p.bedName ? `<br/>เตียง: ${esc(p.bedName)}` : ''}`;
    default:
      return '-';
  }
}

function wrapEmail(title: string, subtitle: string, bodyHtml: string, ctaUrl: string, ctaLabel: string, accent = '#0f766e'): string {
  return `
  <div style="font-family:'Segoe UI',Tahoma,Arial,sans-serif;background:#f1f5f9;padding:24px 12px;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:${accent};color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:1.5px;opacity:0.9;font-weight:700;">KSUCARE • มหาวิทยาลัยกาฬสินธุ์</div>
        <h2 style="margin:6px 0 2px;font-size:18px;line-height:1.3;">${title}</h2>
        <div style="font-size:12px;opacity:0.9;">${subtitle}</div>
      </div>
      <div style="padding:22px 24px;font-size:14px;line-height:1.6;">
        ${bodyHtml}
        <div style="margin-top:22px;">
          <a href="${ctaUrl}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:11px 20px;border-radius:10px;">
            ${ctaLabel}
          </a>
        </div>
      </div>
      <div style="background:#f8fafc;padding:12px 24px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;">
        อีเมลฉบับนี้ส่งอัตโนมัติจากระบบ KSUCare ระบบบริหารจัดการห้องพยาบาล มหาวิทยาลัยกาฬสินธุ์
      </div>
    </div>
  </div>`;
}

const CORE_ADMIN_EMAILS = ['napassakorn.ti@ksu.ac.th', 'napssakorn.ti@ksu.ac.th'];

async function verifyCaller(authHeader: string | undefined): Promise<{ email: string; token: string } | null> {
  const token = String(authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://sjdnvqosivwyxhsqbftd.supabase.co').replace(/\/+$/, '');
  const supabaseKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_8Zs82KhXLJP7IjMbSDhl6w_uIicmNFD').trim();

  try {
    const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return null;
    const user: any = await resp.json();
    const email = String(user?.email || '').trim().toLowerCase();
    if (!email || !email.endsWith('@ksu.ac.th')) return null;
    return { email, token };
  } catch {
    return null;
  }
}

async function isStaffUser(email: string, token: string): Promise<boolean> {
  const e = email.toLowerCase();
  const envAdmins = String(process.env.VITE_ADMIN_EMAILS || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
  if (CORE_ADMIN_EMAILS.includes(e) || envAdmins.includes(e)) return true;

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://sjdnvqosivwyxhsqbftd.supabase.co').replace(/\/+$/, '');
  const supabaseKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_8Zs82KhXLJP7IjMbSDhl6w_uIicmNFD').trim();

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/staff_users?email=eq.${encodeURIComponent(e)}&select=email`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return false;
    const rows: any = await resp.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const caller = await verifyCaller(req.headers?.authorization);
  if (!caller) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: valid KSUCare session required' });
  }

  const gmailUser = (process.env.GMAIL_USER || 'todtak9@gmail.com').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const adminRecipients = (process.env.ADMIN_NOTIFY_EMAIL || gmailUser)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  if (!gmailPass) {
    return res.status(200).json({ ok: false, skipped: true, reason: 'GMAIL_APP_PASSWORD is not configured' });
  }

  const { event, request } = req.body || {};
  if (!request || !request.id || !request.type) {
    return res.status(400).json({ ok: false, error: 'Invalid request payload' });
  }

  const reqEmail = String(request.email || '').trim().toLowerCase();
  if (event === 'created') {
    if (reqEmail !== caller.email) {
      return res.status(403).json({ ok: false, error: 'Forbidden: cannot create notification for another user' });
    }
  } else if (event === 'status_updated') {
    const staffOk = await isStaffUser(caller.email, caller.token);
    if (!staffOk) {
      return res.status(403).json({ ok: false, error: 'Forbidden: staff permission required' });
    }
  } else {
    return res.status(400).json({ ok: false, error: 'Invalid event type' });
  }

  const appUrl = (process.env.PUBLIC_APP_URL || 'https://unicare-system.vercel.app').replace(/\/+$/, '');
  const typeLabel = TYPE_LABELS[request.type] || request.type;
  const isEmergency = request.type === 'emergency';

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPass },
    });

    const jobs: Promise<any>[] = [];

    if (event === 'created') {
      const adminSummary = summarizePayload(request, true);
      const userSummary = summarizePayload(request, false);

      // 1) แจ้งเตือนฝั่งเจ้าหน้าที่ / แอดมิน
      if (adminRecipients.length > 0) {
        jobs.push(
          transporter.sendMail({
            from: `KSUCare Notification <${gmailUser}>`,
            to: adminRecipients.join(','),
            subject: `[KSUCare] ${isEmergency ? '🚨 ฉุกเฉิน! ' : ''}คำขอใหม่: ${typeLabel} (${request.name})`,
            html: wrapEmail(
              `${isEmergency ? '🚨 แจ้งเหตุฉุกเฉิน: ' : 'มีคำขอใหม่: '}${esc(typeLabel)}`,
              `รหัสอ้างอิง ${esc(request.id)}`,
              `
                <p style="margin:0 0 12px;"><strong>ผู้ส่งคำขอ:</strong> ${esc(request.name)} (${esc(request.role || '-')})<br/>
                <strong>อีเมล:</strong> ${esc(request.email)}</p>
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;">
                  ${adminSummary || '-'}
                </div>
              `,
              `${appUrl}/admin`,
              'เปิดหน้าจัดการคำขอออนไลน์',
              isEmergency ? '#dc2626' : '#0f766e'
            ),
          })
        );
      }

      // 2) ส่งอีเมลยืนยันกลับฝั่งผู้ขอ
      if (request.email) {
        jobs.push(
          transporter.sendMail({
            from: `KSUCare ห้องพยาบาล ม.กาฬสินธุ์ <${gmailUser}>`,
            to: request.email,
            subject: `[KSUCare] ระบบได้รับคำขอ "${typeLabel}" ของคุณแล้ว (${request.id})`,
            html: wrapEmail(
              `ได้รับคำขอ${esc(typeLabel)}แล้ว`,
              `รหัสคำขอ: ${esc(request.id)} • สถานะ: ${esc(request.status || 'รอดำเนินการ')}`,
              `
                <p style="margin:0 0 12px;">สวัสดีคุณ <strong>${esc(request.name)}</strong></p>
                <p style="margin:0 0 12px;">ระบบ KSUCare ได้รับคำขอของคุณเรียบร้อยแล้ว เจ้าหน้าที่ห้องพยาบาลจะตรวจสอบและดำเนินการโดยเร็วที่สุด</p>
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;">
                  ${userSummary || '-'}
                </div>
              `,
              `${appUrl}/portal`,
              'ติดตามสถานะคำขอของฉัน',
              '#0f766e'
            ),
          })
        );
      }
    } else if (event === 'status_updated' && request.email) {
      const statusText = String(request.status || '');
      const accent =
        statusText === 'ปฏิเสธ' ? '#dc2626'
        : statusText === 'อนุมัติ' || statusText === 'เสร็จสิ้น' ? '#059669'
        : '#0284c7';
      const userSummary = summarizePayload(request, false);

      jobs.push(
        transporter.sendMail({
          from: `KSUCare ห้องพยาบาล ม.กาฬสินธุ์ <${gmailUser}>`,
          to: request.email,
          subject: `[KSUCare] อัปเดตสถานะคำขอ${typeLabel}: ${statusText} (${request.id})`,
          html: wrapEmail(
            `อัปเดตสถานะ: ${esc(statusText)}`,
            `${esc(typeLabel)} • รหัส ${esc(request.id)}`,
            `
              <p style="margin:0 0 12px;">สวัสดีคุณ <strong>${esc(request.name)}</strong></p>
              <p style="margin:0 0 12px;">คำขอ <strong>${esc(typeLabel)}</strong> ของคุณถูกอัปเดตสถานะเป็น: <strong style="color:${accent};">${esc(statusText)}</strong></p>
              ${request.adminNote ? `<p style="margin:0 0 12px;padding:10px 12px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;color:#115e59;"><strong>ข้อความจากเจ้าหน้าที่:</strong> ${esc(request.adminNote)}</p>` : ''}
              <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;">
                ${userSummary || '-'}
              </div>
            `,
            `${appUrl}/portal`,
            'ดูรายละเอียดใน KSUCare',
            accent
          ),
        })
      );
    }

    await Promise.all(jobs);
    return res.status(200).json({ ok: true, sent: jobs.length });
  } catch (err: any) {
    console.error('Gmail notify error:', err?.message || err);
    return res.status(500).json({ ok: false, error: err?.message || 'Failed to send email' });
  }
}
