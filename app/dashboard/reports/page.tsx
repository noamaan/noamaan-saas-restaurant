'use client';
import { useStore } from '@/lib/store';
import { inr, inr2, fmtDate, downloadFile } from '@/lib/utils';
const esc = (x: any) => `"${String(x ?? '').replace(/"/g, '""')}"`;
const toCsv = (rows: any[][]) => rows.map(r => r.map(esc).join(',')).join('\n');
export default function Reports() {
  const { db, tenant } = useStore();
  if (!tenant) return null;
  const mine = db.orders.filter(o => o.tenant_id === tenant.id && o.status !== 'cancelled');
  const sales = mine.reduce((a, o) => a + o.total, 0);
  const gst = mine.reduce((a, o) => a + o.gst_amount, 0);
  const expenses = db.expenses.filter(e => e.tenant_id === tenant.id).reduce((a, e) => a + e.amount, 0);
  const byDay: Record<string, number> = {}; mine.forEach(o => { const d = o.created_at.slice(0, 10); byDay[d] = (byDay[d] || 0) + o.total; });
  const days = Object.entries(byDay).sort().slice(-7); const max = Math.max(1, ...days.map(([, v]) => v));
  const itemSales: Record<string, number> = {}; mine.forEach(o => o.items.forEach(i => itemSales[i.name] = (itemSales[i.name] || 0) + i.qty));
  const top = Object.entries(itemSales).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const byType = (['dine_in', 'takeaway', 'delivery'] as const).map(t => [t, mine.filter(o => o.order_type === t).reduce((a, o) => a + o.total, 0)] as const);
  const downloadCsv = () => {
    const rows = [['Order', 'Date', 'Type', 'Customer', 'Phone', 'Items', 'Subtotal', 'Discount', 'GST', 'Total', 'Payment', 'Status', 'Billed By'], ...mine.map(o => [o.order_no, o.created_at.slice(0, 10), o.order_type, o.customer_name, o.customer_phone, o.items.map(i => `${i.name} x${i.qty}`).join('; '), o.subtotal, o.discount, o.gst_amount, o.total, o.payment_method, o.status, o.created_by || ''])];
    downloadFile('rasoicloud-sales.csv', toCsv(rows), 'text/csv');
  };
  const downloadExcel = () => {
    const head = ['Order', 'Date', 'Type', 'Customer', 'Phone', 'Subtotal', 'Discount', 'GST', 'Total', 'Payment', 'Billed By'];
    const body = mine.map(o => `<tr>${[o.order_no, o.created_at.slice(0, 10), o.order_type, o.customer_name, o.customer_phone, o.subtotal, o.discount, o.gst_amount, o.total, o.payment_method, o.created_by || ''].map(v => `<td>${String(v ?? '').replace(/</g, '&lt;')}</td>`).join('')}</tr>`).join('');
    downloadFile('rasoicloud-sales.xls', `<html><head><meta charset="utf-8"></head><body><table border="1"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${body}</table></body></html>`, 'application/vnd.ms-excel');
  };
  // GSTR-1 style: B2B invoices (customers with GSTIN) + B2C rate-wise summary
  const downloadGstr1 = () => {
    const custByPhone = new Map(db.customers.filter(c => c.tenant_id === tenant.id).map(c => [c.phone, c]));
    const rows: any[][] = [['Type', 'Invoice No', 'Invoice Date', 'Customer', 'Customer GSTIN', 'Rate %', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Total Tax']];
    mine.forEach(o => {
      const cust = o.customer_phone ? custByPhone.get(o.customer_phone) : undefined;
      const discFactor = 1 - (o.discount_pct || 0) / 100;
      const byRate: Record<string, number> = {};
      o.items.forEach(i => { byRate[i.gst_rate] = (byRate[i.gst_rate] || 0) + i.price * i.qty * discFactor; });
      Object.entries(byRate).forEach(([rate, taxable]) => {
        const tax = Math.round(taxable * Number(rate) / 100 * 100) / 100;
        const sameState = tenant.same_state_gst !== false;
        if (cust?.gstin) rows.push(['B2B', o.order_no, o.created_at.slice(0, 10), o.customer_name || cust.name, cust.gstin, rate, taxable.toFixed(2), sameState ? (tax / 2).toFixed(2) : '0.00', sameState ? (tax / 2).toFixed(2) : '0.00', sameState ? '0.00' : tax.toFixed(2), tax.toFixed(2)]);
        else rows.push(['B2C', o.order_no, o.created_at.slice(0, 10), o.customer_name || 'Walk-in', '', rate, taxable.toFixed(2), sameState ? (tax / 2).toFixed(2) : '0.00', sameState ? (tax / 2).toFixed(2) : '0.00', sameState ? '0.00' : tax.toFixed(2), tax.toFixed(2)]);
      });
    });
    downloadFile('gstr1-rasoicloud.csv', toCsv(rows), 'text/csv');
  };
  const downloadHsn = () => {
    const byHsn: Record<string, { qty: number; taxable: number; tax: number; rate: number }> = {};
    mine.forEach(o => { const df = 1 - (o.discount_pct || 0) / 100; o.items.forEach(i => { const prod = db.products.find(p => p.tenant_id === tenant.id && p.name === i.name); const hsn = prod?.hsn || '—'; const k = hsn + '|' + i.gst_rate; byHsn[k] = byHsn[k] || { qty: 0, taxable: 0, tax: 0, rate: i.gst_rate }; byHsn[k].qty += i.qty; const tv = i.price * i.qty * df; byHsn[k].taxable += tv; byHsn[k].tax += tv * i.gst_rate / 100; }); });
    const rows: any[][] = [['HSN', 'GST Rate %', 'Quantity', 'Taxable Value', 'Tax Amount']];
    Object.entries(byHsn).forEach(([k, v]) => { const [hsn] = k.split('|'); rows.push([hsn, v.rate, v.qty, v.taxable.toFixed(2), v.tax.toFixed(2)]); });
    downloadFile('hsn-summary.csv', toCsv(rows), 'text/csv');
  };
  const downloadTally = () => {
    const vouchers = mine.map(o => {
      const taxable = Math.round((o.total - o.gst_amount) * 100) / 100;
      return `<VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>${o.created_at.slice(0, 10).replace(/-/g, '')}</DATE><VOUCHERNUMBER>${o.order_no}</VOUCHERNUMBER><PARTYLEDGERNAME>${(o.customer_name || 'Walk-in').replace(/&/g, '&amp;')}</PARTYLEDGERNAME><ALLLEDGERENTRIES.LIST><LEDGERNAME>Sales</LEDGERNAME><AMOUNT>${taxable.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST><ALLLEDGERENTRIES.LIST><LEDGERNAME>Output GST</LEDGERNAME><AMOUNT>${Number(o.gst_amount).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST><AMOUNT>${Number(o.total).toFixed(2)}</AMOUNT></VOUCHER>`;
    }).join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ENVELOPE><HEADER><TALLYREQUEST>Import</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME></REQUESTDESC><REQUESTDATA>${vouchers}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
    downloadFile('tally-sales.xml', xml, 'text/xml');
  };
  const tenantActors = new Set(db.users.filter(u => u.tenantId === tenant.id).map(u => u.email.toLowerCase()));
  let activities = (db.activity || []).filter(a => a.tenant_id === tenant.id);
  if (!activities.length) activities = (db.activity || []).filter(a => tenantActors.has((a.actor || '').toLowerCase()));
  activities = activities.slice(0, 40);
  const btn = "btn-ghost !py-2 !text-xs";
  return (
    <div><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-black">Sales Reports & Analytics</h1><p className="text-slate-500">GST summary ready for your CA / GSTR filing</p></div>
      <div className="flex flex-wrap gap-2"><button onClick={downloadCsv} className="btn-primary !py-2 !text-xs">⬇ Sales CSV</button><button onClick={downloadExcel} className={btn}>⬇ Excel (.xls)</button><button onClick={downloadGstr1} className={btn}>⬇ GSTR-1</button><button onClick={downloadHsn} className={btn}>⬇ HSN Summary</button><button onClick={downloadTally} className={btn}>⬇ Tally XML</button></div></div>
      <p className="mt-2 text-xs text-slate-400">GSTR-1 file: B2B rows carry the customer GSTIN (add GSTIN in Customers when known); all other bills are B2C rate-wise. HSN comes from Menu → Products.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['Gross Sales', inr(sales)], ['GST Collected', inr2(gst)], ['Expenses', inr(expenses)], ['Net (Sales − Exp)', inr(sales - expenses)]].map(([t, v]) => <div key={t} className="card"><div className="text-xs font-bold text-slate-400">{t}</div><div className="mt-1 text-2xl font-black">{v}</div></div>)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card"><h3 className="font-black">Last 7 days sales</h3><div className="mt-4 flex h-40 items-end gap-2">{days.map(([d, v]) => <div key={d} className="flex flex-1 flex-col items-center gap-1"><span className="text-[10px] font-bold">{inr(v)}</span><div className="w-full rounded-t-lg bg-brand" style={{ height: Math.max(8, (v / max) * 110) + 'px' }} /><span className="text-[10px] text-slate-400">{d.slice(5)}</span></div>)}{!days.length && <p className="text-sm text-slate-400">No sales yet — bill from POS to see analytics.</p>}</div></div>
        <div className="card"><h3 className="font-black">Top selling items</h3>{top.map(([n, q]) => <div key={n} className="mt-2 flex justify-between border-b py-1.5 text-sm last:border-0"><span>{n}</span><b>{q} sold</b></div>)}{!top.length && <p className="mt-2 text-sm text-slate-400">—</p>}
          <h3 className="mt-4 font-black">Sales by channel</h3>{byType.map(([t, v]) => <div key={t} className="mt-1.5 flex justify-between text-sm capitalize"><span>{t.replace('_', ' ')}</span><b>{inr(v)}</b></div>)}
          <h3 className="mt-4 font-black">Sales by payment</h3>{(['cash', 'upi', 'card', 'credit'] as const).map(m => <div key={m} className="mt-1.5 flex justify-between text-sm capitalize"><span>{m === 'credit' ? 'Khata (credit)' : m}</span><b>{inr(mine.filter(o => o.payment_method === m).reduce((a, o) => a + o.total, 0))}</b></div>)}</div>
      </div>
      <div className="card mt-4"><h3 className="font-black">Activity Log — who did what</h3><p className="text-xs text-slate-400">Bills, voids (with manager), KOT changes, day closing, khata payments, settings — recorded automatically.</p>
        <div className="mt-2">{activities.map(a => <div key={a.id} className="flex flex-wrap justify-between gap-2 border-b py-1.5 text-sm last:border-0"><span><b className="capitalize">{a.action.replace(/_/g, ' ')}</b> <span className="text-slate-500">· {a.detail}</span></span><span className="text-xs text-slate-400">{a.actor} · {fmtDate(a.created_at)} {new Date(a.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></div>)}{!activities.length && <p className="text-sm text-slate-400">No activity recorded yet.</p>}</div>
      </div>
    </div>
  );
}
