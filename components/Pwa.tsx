'use client';
import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Download, RefreshCw, X } from 'lucide-react';
declare global { interface Window { __pwaPrompt?: any; } }
export default function Pwa() {
  const [online, setOnline] = useState(true);
  const [updateReady, setUpdateReady] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing; if (!nw) return;
          nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) setUpdateReady(true); });
        });
      }).catch(() => {});
    }
    const promptHandler = (e: any) => { e.preventDefault(); window.__pwaPrompt = e; setCanInstall(true); };
    window.addEventListener('beforeinstallprompt', promptHandler);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('beforeinstallprompt', promptHandler); };
  }, []);
  const install = async () => { const p = window.__pwaPrompt; if (p) { p.prompt(); await p.userChoice; setCanInstall(false); } };
  return (
    <>
      <div className="no-print fixed right-3 z-50 flex flex-col items-end gap-2 bottom-[calc(92px+env(safe-area-inset-bottom))] lg:bottom-4">
        {updateReady && (
          <div className="card flex items-center gap-3 !py-3 shadow-soft">
            <RefreshCw size={16} className="text-brand" /><span className="text-sm font-semibold">New version available</span>
            <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => { navigator.serviceWorker.getRegistration().then(r => r?.waiting?.postMessage({ type: 'SKIP_WAITING' })); location.reload(); }}>Update</button>
            <button onClick={() => setUpdateReady(false)}><X size={16} /></button>
          </div>
        )}
        {canInstall && (
          <button onClick={install} className="btn-primary shadow-soft"><Download size={16} /> Install App</button>
        )}
        <div className={`chip shadow ${online ? 'bg-leaf text-white' : 'bg-red-600 text-white'}`}>
          {online ? <Wifi size={13} /> : <WifiOff size={13} />} {online ? 'Online' : 'Offline — billing saved locally'}
        </div>
      </div>
    </>
  );
}
