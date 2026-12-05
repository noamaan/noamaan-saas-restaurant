'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { uid, hashPassword, deepClone } from '@/lib/utils';
import type { StaffRole } from '@/lib/types';
import { UserCog, Plus, Trash2, KeyRound, ShieldCheck } from 'lucide-react';

const ROLE_INFO: Record<StaffRole, { label: string; desc: string; badge: string }> = {
  owner: { label: 'Owner', desc: 'Full access incl. billing, settings & staff', badge: 'bg-ink text-white' },
  manager: { label: 'Manager', desc: 'Everything except managing staff passwords', badge: 'bg-brand text-white' },
  cashier: { label: 'Cashier', desc: 'POS billing, orders, menu & customers', badge: 'bg-green-100 text-leaf' },
  kitchen: { label: 'Kitchen', desc: 'Kitchen display & order/KOT status only', badge: 'bg-amber-100 text-amber-700' },
};

export default function StaffPage() {
  const { db, tenant, session, update } = useStore();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', staffRole: 'cashier' as StaffRole });
  const [msg, setMsg] = useState('');
  const [resetPw, setResetPw] = useState<Record<string, string>>({});
  if (!tenant) return null;
  const myRole = (session?.staffRole || 'owner') as StaffRole;
  if (myRole === 'cashier' || myRole === 'kitchen') return <div className="card mx-auto max-w-lg text-center shadow-soft"><UserCog className="mx-auto text-brand" size={36} /><h2 className="mt-3 text-xl font-black">Only Owner / Manager can manage staff</h2><p className="mt-1 text-sm text-slate-500">Ask the business owner to add or change staff accounts.</p></div>;
  const mine = db.users.filter(u => u.tenantId === tenant.id);
  const add = async () => {
    if (!f.name.trim() || !f.email.trim() || f.password.length < 4) { setMsg('Please add name, login email and a password/PIN (min 4 characters).'); return; }
    if (db.users.some(u => u.email.toLowerCase() === f.email.trim().toLowerCase())) { setMsg('That email is already registered. Use a different login email for this staff member.'); return; }
    const hashed = await hashPassword(f.password);
    update(prev => { const d = deepClone(prev); d.users.push({ id: uid(), email: f.email.trim().toLowerCase(), password: hashed, name: f.name.trim(), role: 'tenant', tenantId: tenant.id, staffRole: f.staffRole, phone: f.phone }); return d; }, `staff_added ${f.email} (${f.staffRole})`);
    setF({ name: '', email: '', phone: '', password: '', staffRole: 'cashier' }); setMsg(`✅ ${f.name} added as ${ROLE_INFO[f.staffRole].label}. They can now login with ${f.email.toLowerCase()} on the login page.`);
  };
  const setRole = (id: string, r: StaffRole) => update(prev => { const d = deepClone(prev); const u = d.users.find(x => x.id === id); if (u && u.staffRole !== 'owner') u.staffRole = r; return d; }, 'staff_role_changed');
  const del = (id: string) => update(prev => { const d = deepClone(prev); d.users = d.users.filter(x => x.id !== id); return d; }, 'staff_removed');
  const resetPassword = async (id: string) => {
    const pw = resetPw[id] || '';
    if (pw.length < 4) { setMsg('Enter a new password/PIN of at least 4 characters first.'); return; }
    const hashed = await hashPassword(pw);
    update(prev => { const d = deepClone(prev); const u = d.users.find(x => x.id === id); if (u) u.password = hashed; return d; }, 'staff_password_reset');
    setResetPw({ ...resetPw, [id]: '' }); setMsg('✅ Password updated for that staff member.');
  };
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="flex items-center gap-2 text-2xl font-black"><UserCog className="text-brand" /> Staff & Roles</h1>
      <p className="text-slate-500">Add your cashiers, kitchen staff and managers. Each person logs in with their own email + password and only sees the screens their role allows.</p>
      {msg && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">{msg}</p>}

      <div className="card mt-4 shadow-soft">
        <h3 className="font-black">Add staff member</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input className="input" placeholder="Full name *" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
          <input className="input" type="tel" inputMode="tel" placeholder="Phone (optional)" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
          <input className="input" type="email" inputMode="email" autoCapitalize="none" placeholder="Login email *" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          <input className="input" placeholder="Password / PIN (min 4) *" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          <select className="input sm:col-span-2" value={f.staffRole} onChange={e => setF({ ...f, staffRole: e.target.value as StaffRole })}>
            <option value="manager">Manager — almost everything</option>
            <option value="cashier">Cashier — POS, orders, menu, customers</option>
            <option value="kitchen">Kitchen — kitchen display & KOT only</option>
          </select>
        </div>
        <button onClick={add} className="btn-primary mt-3 w-full sm:w-auto"><Plus size={16} /> Add Staff</button>
        <div className="mt-4 grid gap-2 text-[13px] sm:grid-cols-3">
          {(['manager', 'cashier', 'kitchen'] as StaffRole[]).map(r => <div key={r} className="rounded-xl bg-cream p-3"><span className={`chip ${ROLE_INFO[r].badge}`}>{ROLE_INFO[r].label}</span><p className="mt-1 text-slate-500">{ROLE_INFO[r].desc}</p></div>)}
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {mine.map(u => { const r = (u.staffRole || 'owner') as StaffRole; const isOwner = r === 'owner'; const isSelf = u.id === session?.userId; return (
          <div key={u.id} className="card flex flex-wrap items-center gap-2 !py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light font-black text-brand">{u.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-36 flex-1">
              <b className="text-sm">{u.name} {isSelf && <span className="text-xs text-slate-400">(you)</span>}</b>
              <div className="truncate text-xs text-slate-400">{u.email}{u.phone ? ` · ${u.phone}` : ''}</div>
            </div>
            {isOwner ? <span className={`chip ${ROLE_INFO.owner.badge}`}><ShieldCheck size={12} /> Owner</span> : (
              <select className="input !w-36 !py-1.5" value={r} onChange={e => setRole(u.id, e.target.value as StaffRole)}>
                <option value="manager">Manager</option><option value="cashier">Cashier</option><option value="kitchen">Kitchen</option>
              </select>)}
            {!isOwner && !isSelf && <input className="input !w-36 !py-1.5" placeholder="New password/PIN" value={resetPw[u.id] || ''} onChange={e => setResetPw({ ...resetPw, [u.id]: e.target.value })} />}
            {!isOwner && !isSelf && <button onClick={() => resetPassword(u.id)} className="btn-ghost !py-1.5 !text-xs"><KeyRound size={13} /> Set password</button>}
            {!isOwner && !isSelf && <button aria-label="Remove staff" onClick={() => del(u.id)} className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-500"><Trash2 size={16} /></button>}
          </div>); })}
        {!mine.length && <p className="card text-slate-400">No staff yet.</p>}
      </div>
      <p className="mt-3 text-xs text-slate-400">Staff log in from the normal Login page with their email + password. Removing a staff member immediately blocks their login on this device.</p>
    </div>
  );
}
