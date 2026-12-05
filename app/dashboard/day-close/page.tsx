'use client';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, inr2, uid, deepClone, todayStr, fmtDate } from '@/lib/utils';
import { waSend, waTemplates } from '@/lib/whatsapp';
import { syncDayClosing } from '@/lib/supabase';
import type { DayClosing } from '@/lib/types';
import { CalendarCheck2, Send, FileSpreadsheet } from 'lucide-react';

export default function DayClose() {
  const { db, tenant, session, update } = useStore();
  const [date, setDate] = useState(todayStr());
  const [opening, setOpening] = useState('');
  const [actual, setActual] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = useMemo(() => tenant ? db.orders.filter(o => o.tenant_id === tenant.id && o.status !== 'cancelled' && o.created_at.slice(0, 10) === date) : [], [db.orders, tenant, date]);
  const expenses = useMemo(() => tenant ? db.expenses.filter(e => e.tenant_id === tenant.id && e.created_at.slice(0, 10) === date).reduce((a, e) => a + e.amount, 0) : 0, [db.expenses, tenant, date]);
  const sum = (m: string) => mine.filter(o => o.payment_method === m).reduce((a, o) => a + o.total, 0);
  const cashSales = sum('cash'), upiSales = sum('upi'), cardSales = sum('card'), creditSales = sum('credit');
  const totalSales = mine.reduce((a, o) => a + o.total, 0);
  const openingNum = Number(opening) || 0;
  const expected = Math.round((openingNum + cashSales - expenses) * 100) / 100;
  const actualNum = actual === '' ? null : Number(actual);
  const shortage = actualNum === null ? 0 : Math.round((expected - actualNum) * 100) / 100;
  const byCashier = useMemo(() => { const m: Record<string, { count: number; total: number }> = {}; mine.forEach(o => { const k = o.created_by || 'Counter / Online'; m[k] = m[k] || { count: 0, total: 0 }; m[k].count++; m[k].total += o.total; }); return Object.entries(m).sort((a, b) => b[1].total - a[1].total); }, [mine]);
  const history = (db.day_closings || []).filter(c => tenant && c.tenant_id === tenant.id).slice().reverse();
  useEffect(() => {
    if (!tenant) return;
    const last = (db.day_closings || []).filter(c => c.tenant_id === tenant.id).slice().sort((a, b) => b.date.localeCompare(a.date))[0];
    if (last) setOpening(String(last.actual_cash));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id]);
  if (!tenant) return null;
  const closeDay = async () => {
    if (actualNum === null || Number.isNaN(actualNum)) { setMsg('Please enter the actual cash counted in the drawer.'); return; }
    setBusy(true);
    const closing: DayClosing = { id: uid(), tenant_id: tenant.id, date, opening_cash: openingNum, expected_cash: expected, actual_cash: actualNum, shortage, total_sales: Math.round(totalSales * 100) / 100, cash_sales: cashSales, upi_sales: upiSales, card_sales: cardSales, credit_sales: creditSales, expenses, closing_by: session?.email || session?.name || 'owner', note, created_at: new Date().toISOString() };
    update(prev => { const d = deepClone(prev); (d.day_closings = d.day_closings || []).push(closing); return d; }, `day_closed ${date} sales ${inr(totalSales)} shortage ${inr2(shortage)}`);
    const sbOk = await syncDayClosing(closing);
    let waDetail = 'No owner phone set in Settings — summary not sent.';
    if (tenant.phone) { const r = await waSend(tenant.phone, waTemplates.daySummary(tenant.name, closing)); waDetail = r.detail; }
    let sheetsDetail = '';
    if (tenant.sheets_webhook_url) {
      try { const res = await fetch(tenant.sheets_webhook_url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'day_closing', exported_at: new Date().toISOString(), tenant: tenant.name, closing }) }); sheetsDetail = ' Google Sheets backup sent ✓'; } catch { sheetsDetail = ' Google Sheets backup failed (check webhook URL in Settings).'; }
    }
    setMsg(`✅ Day closed for ${date}. ${shortage > 0 ? 'Cash shortage ' + inr2(shortage) + ' ⚠️' : shortage < 0 ? 'Surplus ' + inr2(Math.abs(shortage)) : 'Cash matched ✓'} WhatsApp to owner: ${waDetail}.${sbOk ? ' Saved to server ✓' : ''}${sheetsDetail}`);
    setBusy(false); setActual(''); setNote('');
  };
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="flex items-center gap-2 text-2xl font-black"><CalendarCheck2 className="text-brand" /> Day-End Closing</h1>
      <p className="text-slate-500">Count the drawer, compare with expected cash, and send the day summary to the owner on WhatsApp — automatically.</p>
      <div className="card mt-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2"><label className="text-sm font-bold">Date <input type="date" className="input mt-1 !w-44" value={date} onChange={e => setDate(e.target.value)} /></label>
          <span className="chip bg-brand-light text-brand">{mine.length} bills today</span></div>
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {[['Total sales', inr2(totalSales)], ['Cash sales', inr2(cashSales)], ['UPI sales', inr2(upiSales)], ['Card sales', inr2(cardSales)], ['Khata (credit) sales', inr2(creditSales)], ['Expenses today', inr2(expenses)]].map(([k, v]) => <div key={k} className="flex justify-between rounded-xl bg-cream px-3 py-2"><span className="font-semibold text-slate-500">{k}</span><b>{v}</b></div>)}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <label className="text-sm font-bold">Opening cash (₹)<input type="number" min={0} className="input mt-1" value={opening} onChange={e => setOpening(e.target.value)} placeholder="Yesterday's closing cash" /></label>
          <label className="text-sm font-bold">Actual cash counted (₹) *<input type="number" min={0} className="input mt-1" value={actual} onChange={e => setActual(e.target.value)} placeholder="Count the drawer now" /></label>
        </div>
        <div className={`mt-3 rounded-xl p-3 text-sm font-bold ${actualNum === null ? 'bg-cream text-slate-500' : shortage > 0 ? 'bg-red-50 text-red-700' : shortage < 0 ? 'bg-green-50 text-green-700' : 'bg-green-50 text-green-700'}`}>
          Expected cash = opening + cash sales − expenses = <b>{inr2(expected)}</b>{actualNum !== null && <> · Actual <b>{inr2(actualNum)}</b> · <b>{shortage > 0 ? 'Shortage ' + inr2(shortage) + ' ⚠️' : shortage < 0 ? 'Surplus ' + inr2(Math.abs(shortage)) : 'Matched ✓'}</b></>}
        </div>
        <input className="input mt-3" placeholder="Closing note (optional) e.g. ₹500 sent to bank" value={note} onChange={e => setNote(e.target.value)} />
        {msg && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">{msg}</p>}
        <button disabled={busy} onClick={closeDay} className="btn-primary mt-4 w-full sm:w-auto"><Send size={16} /> {busy ? 'Closing…' : 'Close Day & Send Summary to Owner'}</button>
        <p className="mt-2 flex items-center gap-1 text-xs text-slate-400"><FileSpreadsheet size={13} /> If a Google Sheets webhook is set in Settings, the closing + full backup are also sent there automatically.</p>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card"><h3 className="font-black">Cashier-wise sales ({date})</h3>{byCashier.map(([k, v]) => <div key={k} className="flex justify-between border-b py-2 text-sm last:border-0"><span className="truncate">{k} <span className="text-slate-400">· {v.count} bills</span></span><b>{inr(v.total)}</b></div>)}{!byCashier.length && <p className="mt-2 text-sm text-slate-400">No bills on this date yet.</p>}</div>
        <div className="card"><h3 className="font-black">Closing history</h3>{history.slice(0, 10).map(c => <div key={c.id} className="border-b py-2 text-sm last:border-0"><div className="flex justify-between"><b>{fmtDate(c.date)} · {inr(c.total_sales)}</b><span className={c.shortage > 0 ? 'font-bold text-red-600' : 'font-bold text-leaf'}>{c.shortage > 0 ? 'Short ' + inr2(c.shortage) : c.shortage < 0 ? 'Surplus ' + inr2(Math.abs(c.shortage)) : 'Matched ✓'}</span></div><p className="text-xs text-slate-400">Cash {inr(c.cash_sales)} · UPI {inr(c.upi_sales)} · Card {inr(c.card_sales)} · Khata {inr(c.credit_sales)} · Exp {inr(c.expenses)} · by {c.closing_by}</p></div>)}{!history.length && <p className="mt-2 text-sm text-slate-400">No closings yet — close today to start.</p>}</div>
      </div>
    </div>
  );
}
