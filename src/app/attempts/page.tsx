"use client";
import { useEffect, useState } from 'react';
import { listAttemptsByUser } from '@/lib/db/attempts';
import type { Attempt } from '@/lib/db';

export default function AttemptsPage() {
  const [username, setUsername] = useState<string>('');
  const [training, setTraining] = useState<Attempt[]>([]);
  const [mock, setMock] = useState<Attempt[]>([]);

  useEffect(() => {
    const u = typeof window !== 'undefined' ? (sessionStorage.getItem('currentUser') || '') : '';
    setUsername(u);
    if (!u) return;
    (async () => {
      const t = await listAttemptsByUser(u, 'training').catch(() => []);
      const m = await listAttemptsByUser(u, 'mock').catch(() => []);
      setTraining(t);
      setMock(m);
    })();
  }, []);

  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
        <span>Previous Attempts {username ? `— ${username}` : ''}</span>
        <a className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/dashboard">Back</a>
      </div>
      <section className="bg-white border rounded p-4 shadow">
        <div className="text-sm font-semibold">Training Attempts ({training.length})</div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-2 py-1">Department</th>
                <th className="px-2 py-1">GL</th>
                <th className="px-2 py-1">Score</th>
                <th className="px-2 py-1">Total</th>
                <th className="px-2 py-1">Started</th>
                <th className="px-2 py-1">Finished</th>
              </tr>
            </thead>
            <tbody>
              {training.map((a, i) => (
                <tr key={i} className="border-t">
                  <td className="px-2 py-1">{a.department}</td>
                  <td className="px-2 py-1">{a.gl}</td>
                  <td className="px-2 py-1">{a.score}</td>
                  <td className="px-2 py-1">{a.total}</td>
                  <td className="px-2 py-1">{new Date(a.startedAt).toLocaleString()}</td>
                  <td className="px-2 py-1">{a.finishedAt ? new Date(a.finishedAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
              {training.length === 0 && (
                <tr><td className="px-2 py-3 text-slate-500" colSpan={6}>No training attempts yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <section className="bg-white border rounded p-4 shadow">
        <div className="text-sm font-semibold">Mock Attempts ({mock.length})</div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-2 py-1">Department</th>
                <th className="px-2 py-1">GL</th>
                <th className="px-2 py-1">Score</th>
                <th className="px-2 py-1">Total</th>
                <th className="px-2 py-1">Started</th>
                <th className="px-2 py-1">Finished</th>
              </tr>
            </thead>
            <tbody>
              {mock.map((a, i) => (
                <tr key={i} className="border-t">
                  <td className="px-2 py-1">{a.department}</td>
                  <td className="px-2 py-1">{a.gl}</td>
                  <td className="px-2 py-1">{a.score}</td>
                  <td className="px-2 py-1">{a.total}</td>
                  <td className="px-2 py-1">{new Date(a.startedAt).toLocaleString()}</td>
                  <td className="px-2 py-1">{a.finishedAt ? new Date(a.finishedAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
              {mock.length === 0 && (
                <tr><td className="px-2 py-3 text-slate-500" colSpan={6}>No mock attempts yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}