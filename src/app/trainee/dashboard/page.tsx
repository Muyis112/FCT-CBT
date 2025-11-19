"use client";
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { loadResumeState } from '@/lib/db/resume';

function DashboardContent() {
  const params = useSearchParams();
  const username = params.get('u') || '';
  const [canMock, setCanMock] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const completed = sessionStorage.getItem('trainingCompleted') === 'true';
    setCanMock(completed);
    // If there is an ongoing session, jump to it immediately
    (async () => {
      const snap = await loadResumeState().catch(() => null);
      if (snap && !snap.finished) {
        const dest = snap.mode === 'mock' ? '/trainee/mock' : '/trainee/training?autostart=1';
        router.replace(dest);
      }
    })();
  }, [router]);
  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold">Trainee Dashboard</div>
      <div className="bg-white border rounded p-4 shadow">
        <div className="text-sm text-slate-700">Welcome, <span className="font-semibold">{username}</span></div>
        <div className="mt-3 flex gap-3">
          <Link prefetch={false} className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/training?autostart=1&count=100">Start Training</Link>
          <Link
            className={`rounded px-3 py-1 text-white ${canMock ? 'bg-slate-900' : 'bg-slate-400 cursor-not-allowed pointer-events-none'}`}
            prefetch={false}
            href="/trainee/mock"
          >
            Mock Exam
          </Link>
        </div>
        {!canMock && (
          <p className="mt-2 text-xs text-slate-600">Complete the training session to unlock the mock exam.</p>
        )}
      </div>
    </main>
  );
}

export default function TraineeDashboard() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}