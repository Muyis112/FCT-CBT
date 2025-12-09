"use client";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loadResumeState } from '@/lib/db/resume';
import { useEffect, useState } from 'react';
import { getActivation } from '@/lib/db/config';
import FooterContact from "@/components/FooterContact";

export default function Home() {
  const [activated, setActivated] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    getActivation().then((a) => setActivated(a));
    // Auto-resume redirect: restore session and skip login
    (async () => {
      try {
        const snap = await loadResumeState();
        if (snap && snap.username) {
          try {
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('currentUser', snap.username);
              sessionStorage.setItem('currentRole', 'trainee');
              sessionStorage.setItem('currentGL', String(snap.gl));
              sessionStorage.setItem('currentDepartment', snap.department);
            }
          } catch {}
          router.replace(`/trainee/dashboard?u=${encodeURIComponent(snap.username)}`);
        }
      } catch {}
    })();
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-lg border bg-white shadow">
        <div className="brand-header p-4 text-white font-semibold text-center">FCTA-CBT TRAINING — 2025/2026</div>
        <div className="p-6 space-y-4">
          {activated === null ? (
            <p className="text-sm text-slate-600">Loading...</p>
          ) : !activated ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Initial setup required. Only Superadmin can activate.</p>
              <Link prefetch={false} className="inline-block rounded bg-slate-900 px-4 py-2 text-white" href="/setup">Go to Superadmin Setup</Link>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">System is activated. Choose your dashboard.</p>
              <div className="flex gap-3">
                <Link prefetch={false} className="rounded bg-slate-900 px-4 py-2 text-white" href="/login?role=trainee">Trainee</Link>
                <Link prefetch={false} className="rounded bg-slate-900 px-4 py-2 text-white" href="/login?role=admin">Admin</Link>
                <Link prefetch={false} className="rounded bg-slate-900 px-4 py-2 text-white" href="/login?role=superadmin">Superadmin</Link>
              </div>
            </div>
          )}
        </div>
        <FooterContact />
      </div>
    </main>
  );
}