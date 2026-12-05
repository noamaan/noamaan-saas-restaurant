'use client';
import { deepClone } from '@/lib/utils';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
export default function Settings() {
  const { db, tenant, update } = useStore();
  const [f, setF] = useState({ name: '', city: '', phone: '', gstin: '', upi_id: '', same_state_gst: true });
  const [msg, setMsg] = useState('');
  if (!tenant) return null;
  useEffect(() => { if (tenant) setF({ name: tenant.name, city: tenant.city, phone: tenant.phone, gstin: tenant.gstin, upi_id: tenant.upi_id, same_state_gst: tenant.same_state_gst !== false }); }, [tenant?.id]); // eslint-disable-line
  const save = () => { update(prev => { const d = deepClone(prev); const t = d.tenants.find(x => x.id === tenant.id); if (t) Object.assign(t, f); return d; }, 'settings_updated'); setMsg('Saved ✓ Changes apply instantly to bills & receipts.'); };
  return (
    <div className="mx-auto max-w-2xl"><h1 className="text-2xl font-black">Business Settings</h1>
      <div className="card mt-4 grid gap-3 shadow-soft sm:grid-cols-2">
        <label className="text-sm font-bold">Business name<input className="input mt-1" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-sm font-bold">City<input className="input mt-1" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>
        <label className="text-sm font-bold">Phone / WhatsApp<input className="input mt-1" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
        <label className="text-sm font-bold">GSTIN<input className="input mt-1" value={f.gstin} onChange={e => setF({ ...f, gstin: e.target.value })} placeholder="27AAKCS1234F1Z5" /></label>
        <label className="text-sm font-bold sm:col-span-2">UPI ID (for QR payments on bills)<input className="input mt-1" value={f.upi_id} onChange={e => setF({ ...f, upi_id: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2"><input type="checkbox" checked={f.same_state_gst} onChange={e => setF({ ...f, same_state_gst: e.target.checked })} /> Bills within my state (CGST + SGST) — uncheck for IGST</label>
        {msg && <p className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700 sm:col-span-2">{msg}</p>}
        <button onClick={save} className="btn-primary sm:col-span-2">Save Settings</button>
      </div>
      <div className="card mt-4"><h3 className="font-black">Public digital menu</h3><p className="mt-1 text-sm text-slate-500">Share this link / QR on tables:</p><Link href={`/menu/${tenant.slug}`} className="font-bold text-brand break-all">/menu/{tenant.slug}</Link>
        <h3 className="mt-4 font-black">Install app</h3><p className="text-sm text-slate-500">Android/Desktop: Install button (bottom-right) · iPhone: Safari → Share → Add to Home Screen.</p></div>
    </div>
  );
}
