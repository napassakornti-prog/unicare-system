import { useCallback, useEffect, useState } from 'react';
import { getSupabase } from './supabase';

export type ReqType = 'bed' | 'medicine' | 'allergy' | 'emergency' | 'mental';

export interface Req {
  id: string;
  type: ReqType;
  status: string; // รอดำเนินการ | อนุมัติ | ปฏิเสธ | รับทราบ | เสร็จสิ้น
  email: string;
  name: string;
  role: string;
  payload: any;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export const REQ_STATUS = {
  PENDING: 'รอดำเนินการ',
  RECEIVED: 'รับเรื่องแล้ว',
  SCHEDULED: 'นัดหมายแล้ว',
  APPROVED: 'อนุมัติ',
  REJECTED: 'ปฏิเสธ',
  ACK: 'รับทราบ',
  DONE: 'เสร็จสิ้น',
};

const toRow = (r: Req) => ({
  id: r.id, type: r.type, status: r.status,
  requester_email: r.email, requester_name: r.name, requester_role: r.role,
  payload: r.payload, admin_note: r.adminNote, created_at: r.createdAt, updated_at: r.updatedAt,
});

const fromRow = (x: any): Req => ({
  id: x.id, type: x.type, status: x.status || REQ_STATUS.PENDING,
  email: x.requester_email || '', name: x.requester_name || '', role: x.requester_role || '',
  payload: x.payload || {}, adminNote: x.admin_note || '',
  createdAt: x.created_at, updatedAt: x.updated_at || x.created_at,
});

export async function listRequests(): Promise<Req[]> {
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb.from('requests').select('*').order('created_at', { ascending: false }).limit(500);
    if (error) {
      console.error('Error fetching requests from Supabase:', error);
      return [];
    }
    return (data || []).map(fromRow);
  } catch (err) {
    console.error('Exception fetching requests from Supabase:', err);
    return [];
  }
}

export async function notifyRequestEmail(event: 'created' | 'status_updated', request: Req): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    const sb = getSupabase();
    const { data } = sb ? await sb.auth.getSession() : { data: { session: null } };
    const token = data?.session?.access_token;
    if (!token) return;
    await fetch('/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ event, request }),
    });
  } catch {}
}

export async function createRequest(input: { type: ReqType; email: string; name: string; role: string; payload: any }): Promise<Req> {
  const sb = getSupabase();
  if (!sb) throw new Error('ยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase');
  const now = new Date().toISOString();
  const req: Req = {
    id: 'REQ-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    type: input.type, status: REQ_STATUS.PENDING,
    email: input.email, name: input.name, role: input.role,
    payload: input.payload, adminNote: '', createdAt: now, updatedAt: now,
  };
  const { error } = await sb.from('requests').insert(toRow(req));
  if (error) {
    console.error('Supabase request insert error:', error);
    throw new Error(error.message || 'ไม่สามารถส่งคำขอขึ้นฐานข้อมูล Supabase ได้');
  }
  notifyRequestEmail('created', req);
  return req;
}

export async function updateRequest(id: string, patch: Partial<Pick<Req, 'status' | 'adminNote' | 'payload'>>): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error('ยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase');
  const updatedAt = new Date().toISOString();
  const row: any = { updated_at: updatedAt };
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.adminNote !== undefined) row.admin_note = patch.adminNote;
  if (patch.payload !== undefined) row.payload = patch.payload;
  const { data, error } = await sb.from('requests').update(row).eq('id', id).select('id');
  if (error) {
    console.error('Supabase request update error:', error);
    throw new Error(error.message || 'ไม่สามารถอัปเดตคำขอใน Supabase ได้');
  }
  if (!data || data.length === 0) {
    throw new Error('ไม่มีสิทธิ์อัปเดตคำขอนี้ (กรุณาตรวจสอบอีเมลในตาราง staff_users บน Supabase)');
  }
}

// โหลดคำขอแบบอัปเดตอัตโนมัติ (Supabase Realtime + Polling สำรอง)
export function useRequests(enabled: boolean, intervalMs = 4000) {
  const [requests, setRequests] = useState<Req[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const list = await listRequests();
    setRequests(list);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();

    // 1. Supabase Realtime Subscription (WebSocket อัปเดตทันทีเมื่อมีการเพิ่ม/แก้ข้อมูล)
    const sb = getSupabase();
    let channel: any = null;
    if (sb) {
      try {
        channel = sb.channel('public:requests-realtime')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => {
            refresh();
          })
          .subscribe();
      } catch (err) {
        console.warn('Realtime subscription error:', err);
      }
    }

    // 2. Polling สำรองเพื่อความมั่นใจ 100%
    const t = setInterval(refresh, intervalMs);

    return () => {
      clearInterval(t);
      if (channel && sb) {
        sb.removeChannel(channel);
      }
    };
  }, [enabled, intervalMs, refresh]);

  return { requests, loaded, refresh };
}
