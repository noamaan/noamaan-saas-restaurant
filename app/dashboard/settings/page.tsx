'use client';
import { deepClone, downloadFile, buildTenantBackup } from '@/lib/utils';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { syncTenant } from '@/lib/supabase';
import { Download, FileSpreadsheet, Send } from 'lucide-react';

const APPS_SCRIPT = `// RasoiCloud -> Google Sheets bridge. Paste in your Sheet: Extensions > Apps Script, replace all, Deploy > Web app (Execute as: Me, Access: Anyone).
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  function sheet(name, headers) { var s = ss.getSheetByName(name); if (!s) { s = ss.insertSheet(name); s.appendRow(headers); } return s; }
  if (data.type === 'day_closing') {
    var c = data.closing;
    sheet('DayClosing', ['Date','Total Sales','Cash','UPI','Card','Khata','Expenses','Opening','Expected','Actual','Shortage','Closed By']).appendRow([c.date, c.total_sales, c.cash_sales, c.upi_sales, c.card_sales, c.credit_sales, c.expenses, c.opening_cash, c.expected_cash, c.actual_cash, c.shortage, c.closing_by]);
  }
  if (data.type === 'backup' && data.backup) {
    var b = data.backup;
    var os = sheet('Orders', ['Order','Date','Type','Customer','Phone','Total','GST','Payment','Status']);
    (b.orders || []).forEach(function(o){ os.appendRow([o.order_no, o.created_at, o.order_type, o.customer_name, o.customer_phone, o.total, o.gst_amount, o.payment_method, o.status]); });
    var ks = sheet('Khata', ['Date','Customer','Phone','Type','Amount','Order','Note']);
    (b.khata || []).forEach(function(t){ ks.appendRow([t.created_at, t.customer_name, t.phone, t.type, t.amount, t.order_no, t.note]); });
  }
  return ContentService.createTextOutput('OK');
}`;

export default function Settings() {
  const { db, tenant, update } = useStore();
  const [f, setF] = useState({ name: '', city: '', phone: '', gstin: '', upi_id: '', same_state_gst: true, fssai_no: '', address: '', discount_limit_pct: '20', sheets_webhook_url: '' });
  const [logo, setLogo] = useState('');
  const [msg, setMsg] = useState('');
  if (!tenant) return null;
  useEffect(() => { if (tenant) { setF({ name: tenant.name, city: tenant.city, phone: tenant.phone, gstin: tenant.gstin, upi_id: tenant.upi_id, same_state_gst: tenant.same_state_gst !== false, fssai_no: tenant.fssai_no || '', address: tenant.address || '', discount_limit_pct: String(tenant.discount_limit_pct ?? 20), sheets_webhook_url: tenant.sheets_webhook_url || '' }); setLogo(tenant.logo_url || ''); } }, [tenant?.id]); // eslint-disable-line
  const save = () => {
    const patch = { ...f, discount_limit_pct: Number(f.discount_limit_pct) || 20, logo_url: logo };
    update(prev => { const d = deepClone(prev); const t = d.tenants.find(x => x.id === tenant.id); if (t) Object.assign(t, patch); return d; }, 'settings_updated');
    syncTenant({ ...tenant, ...patch });
    setMsg('Saved ✓ Changes apply instantly to bills & receipts.');
  };
  const onLogo = (e: any) => { const file = e.target.files?.[0]; if (!file) return; const r = new FileReader(); r.onload = () => setLogo(String(r.result)); r.readAsDataURL(file); };
  const downloadBackup = () => { downloadFile(`rasoicloud-backup-${tenant.slug}.json`, JSON.stringify(buildTenantBackup(db, tenant.id), null, 2), 'application/json'); setMsg('✅ Backup downloaded. Keep it safe — it contains your full business data.'); };
  const sendToSheets = async (type: string) => {
    const url = (tenant.sheets_webhook_url || f.sheets_webhook_url || '').trim();
    if (!url) { setMsg('Paste your Google Apps Script Web App URL first (see steps below), then tap Send.'); return; }
    try {
      const payload = type === 'backup' ? { type: 'backup', exported_at: new Date().toISOString(), tenant: tenant.name, backup: buildTenantBackup(db, tenant.id) } : { type: 'backup', exported_at: new Date().toISOString(), tenant: tenant.name, backup: buildTenantBackup(db, tenant.id) };
      await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(payload) });
      setMsg('✅ Backup sent to Google Sheets (Orders + Khata sheets updated). If rows do not appear, check the Apps Script deployment access is “Anyone”.');
    } catch { setMsg('❌ Could not reach the Sheets webhook. Check the URL in the box below.'); }
  };
  return (
    <div className="mx-auto max-w-2xl"><h1 className="text-2xl font-black">Business Settings</h1>
      <div className="card mt-4 grid gap-3 shadow-soft sm:grid-cols-2">
        <label className="text-sm font-bold">Business name<input className="input mt-1" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
        <label className="text-sm font-bold">City<input className="input mt-1" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>
        <label className="text-sm font-bold">Phone / WhatsApp (owner)<input className="input mt-1" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
        <label className="text-sm font-bold">GSTIN<input className="input mt-1" value={f.gstin} onChange={e => setF({ ...f, gstin: e.target.value })} placeholder="27AAKCS1234F1Z5" /></label>
        <label className="text-sm font-bold">FSSAI No. (shown on bills)<input className="input mt-1" value={f.fssai_no} onChange={e => setF({ ...f, fssai_no: e.target.value })} placeholder="11523998000123" /></label>
        <label className="text-sm font-bold">Discount limit % (above this needs manager PIN)<input className="input mt-1" type="number" min={0} max={100} value={f.discount_limit_pct} onChange={e => setF({ ...f, discount_limit_pct: e.target.value })} /></label>
        <label className="text-sm font-bold sm:col-span-2">Shop address (shown on bills)<input className="input mt-1" value={f.address} onChange={e => setF({ ...f, address: e.target.value })} placeholder="Shop no, street, area, city — pincode" /></label>
        <label className="text-sm font-bold sm:col-span-2">UPI ID (for QR payments on bills)<input className="input mt-1" value={f.upi_id} onChange={e => setF({ ...f, upi_id: e.target.value })} /></label>
        <div className="sm:col-span-2">
          <p className="text-sm font-bold">Shop logo (shown on bills & receipts)</p>
          <div className="mt-1 flex items-center gap-3">{logo && <img src={logo} alt="logo" className="h-14 w-14 rounded-xl border object-cover" />}<input type="file" accept="image/*" onChange={onLogo} className="text-sm" />{logo && <button onClick={() => setLogo('')} className="text-sm font-bold text-red-600">Remove</button>}</div>
          <p className="mt-1 text-xs text-slate-400">Tip: a square logo under 200 KB prints best on thermal receipts.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-bold sm:col-span-2"><input type="checkbox" checked={f.same_state_gst} onChange={e => setF({ ...f, same_state_gst: e.target.checked })} /> Bills within my state (CGST + SGST) — uncheck for IGST</label>
        {msg && <p className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700 sm:col-span-2">{msg}</p>}
        <button onClick={save} className="btn-primary sm:col-span-2">Save Settings</button>
      </div>

      <div className="card mt-4 shadow-soft">
        <h3 className="flex items-center gap-2 font-black"><Download size={18} className="text-brand" /> Backup & Google Sheets</h3>
        <p className="mt-1 text-sm text-slate-500">Download a full backup (orders, khata, closings, inventory, customers) anytime. Or auto-send it to Google Sheets via a free Apps Script webhook — set it once, and every Day Closing also backs up automatically.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={downloadBackup} className="btn-primary !py-2"><Download size={15} /> Download Backup (JSON)</button>
          <button onClick={() => sendToSheets('backup')} className="btn-ghost !py-2"><FileSpreadsheet size={15} /> Send Backup to Google Sheets</button>
        </div>
        <label className="mt-3 block text-sm font-bold">Google Sheets Webhook URL (Apps Script)<input className="input mt-1" value={f.sheets_webhook_url} onChange={e => setF({ ...f, sheets_webhook_url: e.target.value })} placeholder="https://script.google.com/macros/s/…/exec" /></label>
        <p className="mt-1 text-xs text-slate-400">Remember to tap <b>Save Settings</b> after pasting the URL. Sheets auto-backup on Day Closing uses the saved URL.</p>
        <details className="mt-3 rounded-xl bg-cream p-3 text-sm">
          <summary className="cursor-pointer font-bold text-brand">Setup in 2 minutes (one-time)</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-600">
            <li>Create a Google Sheet named e.g. “RasoiCloud Backup”.</li>
            <li>Extensions → Apps Script → delete existing code → paste the script below → Save.</li>
            <li>Deploy → New deployment → Web app → Execute as: <b>Me</b>, Access: <b>Anyone</b> → Deploy → copy the Web App URL.</li>
            <li>Paste the URL above, Save Settings, then tap “Send Backup to Google Sheets”. Orders + Khata tabs are created automatically.</li>
          </ol>
          <pre className="mt-2 max-h-56 overflow-auto whitespace-pre rounded-lg bg-ink p-3 text-[11px] text-white">{APPS_SCRIPT}</pre>
          <button onClick={() => { try { navigator.clipboard.writeText(APPS_SCRIPT); setMsg('Apps Script copied ✓ Paste it into Extensions → Apps Script.'); } catch {} }} className="btn-ghost mt-2 !py-1.5 !text-xs"><Send size={12} /> Copy Apps Script</button>
        </details>
      </div>

      <div className="card mt-4"><h3 className="font-black">Public digital menu</h3><p className="mt-1 text-sm text-slate-500">Share this link / QR on tables:</p><Link href={`/menu/${tenant.slug}`} className="font-bold text-brand break-all">/menu/{tenant.slug}</Link>
        <h3 className="mt-4 font-black">Install app</h3><p className="text-sm text-slate-500">Android/Desktop: Install button (bottom-right) · iPhone: Safari → Share → Add to Home Screen.</p>
        <h3 className="mt-4 font-black">Thermal / Bluetooth printer</h3><p className="text-sm text-slate-500">On the bill screen use <b>Bluetooth Print</b> (Chrome on Android/Windows) or <b>Print</b> for any USB/Wi-Fi printer via the browser dialog. Receipts now include your logo, address, FSSAI & GSTIN.</p></div>
    </div>
  );
}
