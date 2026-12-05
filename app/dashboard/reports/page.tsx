'use client';
import { useStore } from '@/lib/store';
import { inr, inr2 } from '@/lib/utils';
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
  const download = () => {
    const rows = [['Order', 'Date', 'Type', 'Customer', 'Items', 'Subtotal', 'Discount', 'GST', 'Total', 'Payment', 'Status'], ...mine.map(o => [o.order_no, o.created_at.slice(0, 10), o.order_type, o.customer_name, o.items.map(i => `${i.name} x${i.qty}`).join('; '), o.subtotal, o.discount, o.gst_amount, o.total, o.payment_method, o.status])];
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'rasoicloud-sales.csv'; a.click();
  };
  return (
    <div><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-black">Sales Reports & Analytics</h1><p className="text-slate-500">GST summary ready for your CA / GSTR filing</p></div><button onClick={download} className="btn-primary">⬇ Export CSV</button></div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['Gross Sales', inr(sales)], ['GST Collected', inr2(gst)], ['Expenses', inr(expenses)], ['Net (Sales − Exp)', inr(sales - expenses)]].map(([t, v]) => <div key={t} className="card"><div className="text-xs font-bold text-slate-400">{t}</div><div className="mt-1 text-2xl font-black">{v}</div></div>)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card"><h3 className="font-black">Last 7 days sales</h3><div className="mt-4 flex h-40 items-end gap-2">{days.map(([d, v]) => <div key={d} className="flex flex-1 flex-col items-center gap-1"><span className="text-[10px] font-bold">{inr(v)}</span><div className="w-full rounded-t-lg bg-brand" style={{ height: Math.max(8, (v / max) * 110) + 'px' }} /><span className="text-[10px] text-slate-400">{d.slice(5)}</span></div>)}{!days.length && <p className="text-sm text-slate-400">No sales yet — bill from POS to see analytics.</p>}</div></div>
        <div className="card"><h3 className="font-black">Top selling items</h3>{top.map(([n, q]) => <div key={n} className="mt-2 flex justify-between border-b py-1.5 text-sm last:border-0"><span>{n}</span><b>{q} sold</b></div>)}{!top.length && <p className="mt-2 text-sm text-slate-400">—</p>}
          <h3 className="mt-4 font-black">Sales by channel</h3>{byType.map(([t, v]) => <div key={t} className="mt-1.5 flex justify-between text-sm capitalize"><span>{t.replace('_', ' ')}</span><b>{inr(v)}</b></div>)}</div>
      </div>
    </div>
  );
}
