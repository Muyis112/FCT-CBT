"use client";
import { useEffect, useState } from 'react';
import { getUserSubscription, setUserSubscription } from '@/lib/db/config';

export default function SubscriptionPage() {
  const [username, setUsername] = useState('');
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const u = typeof window !== 'undefined' ? (sessionStorage.getItem('currentUser') || '') : '';
    setUsername(u);
    if (!u) return;
    getUserSubscription(u).then(setActive).catch(() => setActive(false));
  }, []);

  const toggle = async () => {
    if (!username) return;
    setBusy(true);
    try {
      await setUserSubscription(username, !active);
      setActive(!active);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
        <span>Subscription</span>
        <a className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/dashboard">Back</a>
      </div>
      <section className="bg-white border rounded p-4 shadow">
        <div className="text-sm text-slate-700">Account: <span className="font-semibold">{username || '(unknown)'} </span></div>
        <div className="mt-3 text-sm">Status: <span className={`font-semibold ${active ? 'text-green-600' : 'text-red-600'}`}>{active ? 'Active — Unlimited Access' : 'Inactive'}</span></div>
        <button disabled={busy} onClick={toggle} className="mt-3 rounded bg-slate-900 px-4 py-2 text-white">{active ? 'Deactivate' : 'Activate'} Subscription</button>
        <p className="mt-3 text-xs text-slate-600">Note: Once activated, access remains unlimited without lockouts.</p>
      </section>
    </main>
  );
}