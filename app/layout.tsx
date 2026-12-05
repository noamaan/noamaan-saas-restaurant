import './globals.css';
import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/lib/store';
import Pwa from '@/components/Pwa';
export const metadata: Metadata = {
  title: 'RasoiCloud — POS for Indian Restaurants, Cafes & Food Stalls',
  description: 'GST POS billing, KOT, tables, inventory, WhatsApp CRM, loyalty and digital menus. Built for Indian food businesses.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'RasoiCloud' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
};
export const viewport: Viewport = { themeColor: '#EA580C', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>{children}<Pwa /></StoreProvider>
      </body>
    </html>
  );
}
