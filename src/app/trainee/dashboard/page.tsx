"use client";
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { loadResumeState } from '@/lib/db/resume';
import { listAttemptsByUser } from '@/lib/db/attempts';
import { getMockAttemptsCounter, getMockCooldownUntil, getUserSubscription } from '@/lib/db/config';

function DashboardContent() {
  const params = useSearchParams();
  const username = params.get('u') || '';
  const [canMock, setCanMock] = useState(false);
  const [trainingDone, setTrainingDone] = useState(false);
  const [trainingCount, setTrainingCount] = useState(0);
  const [mockCount, setMockCount] = useState(0);
  const [mockLeft, setMockLeft] = useState(5);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [subscriptionActive, setSubscriptionActive] = useState<boolean>(false);
  const router = useRouter();
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const completed = sessionStorage.getItem('trainingCompleted') === 'true';
    setCanMock(completed);
    setTrainingDone(completed);
    // If there is an ongoing session, jump to it immediately
    (async () => {
      const snap = await loadResumeState().catch(() => null);
      if (snap && !snap.finished) {
        const dest = snap.mode === 'mock' ? '/trainee/mock' : '/trainee/training?autostart=1';
        router.replace(dest);
      }
      if (username) {
        const subs = await getUserSubscription(username).catch(() => false);
        setSubscriptionActive(subs);
        const tAttempts = await listAttemptsByUser(username, 'training').catch(() => []);
        const mAttempts = await listAttemptsByUser(username, 'mock').catch(() => []);
        setTrainingCount(tAttempts.length);
        setMockCount(mAttempts.length);
        const count = await getMockAttemptsCounter(username).catch(() => 0);
        const until = await getMockCooldownUntil(username).catch(() => 0);
        setMockLeft(Math.max(0, 5 - count));
        setCooldownUntil(until);
      }
    })();
  }, [router, username]);
  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold">Trainee Dashboard</div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="lg:col-span-1 bg-white border rounded p-4 shadow">
          <div className="text-sm text-slate-700 mb-3">Welcome, <span className="font-semibold">{username}</span></div>
          <nav className="space-y-2">
            <Link prefetch={false} className="block rounded bg-slate-900 px-3 py-2 text-white" href="/trainee/training?autostart=1&count=100">Training</Link>
            <Link prefetch={false} className={`block rounded px-3 py-2 text-white ${canMock ? 'bg-red-700' : 'bg-slate-400 cursor-not-allowed pointer-events-none'}`} href="/trainee/mock">Mock Exam</Link>
            <Link prefetch={false} className="block rounded bg-slate-900 px-3 py-2 text-white" href="/attempts">Previous Attempts</Link>
            <Link prefetch={false} className="block rounded bg-slate-900 px-3 py-2 text-white" href="/subscription">Subscription</Link>
            <Link prefetch={false} className="block rounded bg-slate-900 px-3 py-2 text-white" href="/support">Support</Link>
          </nav>
          <div className="mt-4 border-t pt-3">
            <div className="text-xs text-slate-600">Subscription: <span className={`font-semibold ${subscriptionActive ? 'text-green-600' : 'text-red-600'}`}>{subscriptionActive ? 'Active' : 'Inactive'}</span></div>
            <div className="text-xs text-slate-600 mt-1">Training done: <span className={`font-semibold ${trainingDone ? 'text-green-600' : 'text-orange-600'}`}>{trainingDone ? 'Yes' : 'No'}</span></div>
            <div className="text-xs text-slate-600 mt-1">Mock attempts left: <span className="font-semibold">{mockLeft}</span></div>
            {cooldownUntil > Date.now() && (
              <div className="text-xs text-red-600 mt-1">Cooldown until: {new Date(cooldownUntil).toLocaleString()}</div>
            )}
          </div>
          <div className="mt-6 rounded-lg border p-4 bg-gradient-to-br from-slate-50 to-white">
            <div className="text-sm font-semibold">Need Help or Want Custom Software?</div>
            <p className="text-xs text-slate-600 mt-1">Smart Digital Solutions for Training, Business & Education.</p>
            <p className="text-xs text-slate-600">Powered by <span className="font-semibold">Naija WeDeySell Digital</span></p>
            <div className="mt-2 text-sm">
              <div className="font-mono">📞 Phone / WhatsApp: <a className="underline" href="https://wa.me/2349156229982" target="_blank" rel="noopener noreferrer">+234 915 622 9982</a></div>
              <div className="font-mono">📧 Email: <a className="underline" href="mailto:naijaWeDeySell@gmail.com">naijaWeDeySell@gmail.com</a></div>
            </div>
            <div className="mt-3">
              <div className="text-xs font-semibold text-slate-700">We build:</div>
              <ul className="mt-1 text-xs text-slate-600 list-disc list-inside space-y-1">
                <li>CBT & Elearning Software</li>
                <li>Mobile Apps</li>
                <li>Websites</li>
                <li>Automation Systems</li>
                <li>Custom Business Software</li>
              </ul>
            </div>
          </div>
        </aside>
        <section className="lg:col-span-3 space-y-6">
          <div className="bg-white border rounded p-4 shadow">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Training Sessions</div>
                <div className="text-2xl font-semibold">{trainingCount}</div>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Mock Attempts</div>
                <div className="text-2xl font-semibold">{mockCount}</div>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Mock Left</div>
                <div className="text-2xl font-semibold">{mockLeft}</div>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Status</div>
                <div className="text-2xl font-semibold">{canMock ? 'Ready' : 'Train'}</div>
              </div>
            </div>
          </div>
          <div className="bg-white border rounded p-4 shadow">
            <div className="text-sm text-slate-700">Quick Actions</div>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link prefetch={false} className="rounded bg-red-700 px-4 py-2 text-white" href="/trainee/training?autostart=1&count=100">Start Training</Link>
              <Link prefetch={false} className={`rounded px-4 py-2 text-white ${canMock ? 'bg-green-700' : 'bg-slate-400 cursor-not-allowed pointer-events-none'}`} href="/trainee/mock">Start Mock</Link>
              <Link prefetch={false} className="rounded bg-slate-900 px-4 py-2 text-white" href="/attempts">View Attempts</Link>
            </div>
            {!canMock && (
              <p className="mt-2 text-xs text-slate-600">Complete training to unlock the mock exam.</p>
            )}
          </div>
        </section>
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