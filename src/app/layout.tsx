import '@/lib/polyfills';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { PWARegistry } from '@/components/PWARegistry';
import DevConsoleNoiseFilter from '@/components/DevConsoleNoiseFilter';

export const metadata: Metadata = {
  title: 'FCTA-CBT TRAINING — 2025',
  description: 'Offline CBT Training & Assessment System',
  applicationName: 'FCTA-CBT TRAINING',
  manifest: '/manifest.webmanifest',
};
export const viewport: Viewport = {
  themeColor: '#89CFF0',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Removed manual manifest and theme-color meta; handled via metadata/viewport exports */}
        {/* Duplicate dev noise filter script removed; DevConsoleNoiseFilter handles filtering */}
      </head>
      <body className="min-h-screen text-slate-800">
        <PWARegistry />
        <DevConsoleNoiseFilter />
        {children}
      </body>
    </html>
  );
}