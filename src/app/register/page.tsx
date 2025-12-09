"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { upsertUser } from '@/lib/db/users';
import { setUserSubscription } from '@/lib/db/config';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('GENERAL KNOWLEDGE & CURRENT AFFAIRS');
  const [gl, setGl] = useState<number>(9);
  const [subscribeNow, setSubscribeNow] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (!username || !password) { setError('Username and password are required'); return; }
    setBusy(true);
    try {
      await upsertUser({ username, password, role: 'trainee', gl, fullName, department });
      if (subscribeNow) {
        await setUserSubscription(username, true);
      }
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('currentUser', username);
        sessionStorage.setItem('currentRole', 'trainee');
        sessionStorage.setItem('currentGL', String(gl));
        sessionStorage.setItem('currentDepartment', department);
      }
      router.push(`/trainee/dashboard?u=${encodeURIComponent(username)}`);
    } catch (e) {
      setError('Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md w-full bg-white shadow rounded border">
        <div className="brand-header p-4 text-white font-semibold text-center">Create Account</div>
        <div className="p-6 space-y-3">
          <label className="block text-sm font-medium">Username</label>
          <input className="w-full border rounded p-2" value={username} onChange={(e) => setUsername(e.target.value)} />
          <label className="block text-sm font-medium">Password</label>
          <input type="password" className="w-full border rounded p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
          <label className="block text-sm font-medium">Full Name</label>
          <input className="w-full border rounded p-2" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Department</label>
              <input className="w-full border rounded p-2" value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium">Grade Level</label>
              <input type="number" className="w-full border rounded p-2" value={gl} onChange={(e) => setGl(Number(e.target.value))} />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={subscribeNow} onChange={(e) => setSubscribeNow(e.target.checked)} /> Activate subscription now</label>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button disabled={busy} onClick={onSubmit} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">Register</button>
          <div className="text-xs text-slate-600 mt-2">Already have an account? <a className="underline" href="/login?role=trainee">Login</a></div>
        </div>
      </div>
    </main>
  );
}