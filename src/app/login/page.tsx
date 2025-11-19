"use client";
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { authenticate, seedDefaultUsers } from '@/lib/db/users';
import { getInstallerLock, getSessionLock, verifyUnlockPassword, getUnlockPassword, setUnlockPassword } from '@/lib/db/config';
import FooterContact from "@/components/FooterContact";

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const roleParam = params.get('role') || 'trainee';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockStatus, setUnlockStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [inst, sess] = await Promise.all([getInstallerLock(), getSessionLock()]);
        if (!cancelled) setLocked(!!inst || !!sess);
      } catch {
        if (!cancelled) setLocked(false);
      }
      try {
        const p = await getUnlockPassword();
        if (!p) {
          try { await setUnlockPassword('9999'); } catch {}
        }
      } catch {}
      // Ensure default admin and trainees exist
      try { await seedDefaultUsers(); } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  const handleUnlock = async () => {
    setUnlockStatus(null);
    try {
      const ok = await verifyUnlockPassword(unlockInput);
      if (ok) {
        setLocked(false);
        setUnlockStatus('Unlocked. Trainee login enabled.');
      } else {
        setUnlockStatus('Incorrect unlock password.');
      }
    } catch {
      setUnlockStatus('Unlock failed. Please try again.');
    }
  };

  const handleLogin = async () => {
    setError(null);
    try {
      const user = await authenticate(username, password);
      if (!user) {
        setError('Invalid credentials');
        return;
      }
      if (roleParam !== user.role) {
        setError(`You are not ${roleParam}`);
        return;
      }
      if (user.role === 'trainee' && locked) {
        setError('System locked after mock completion. Enter unlock password.');
        return;
      }
      const dest = user.role === 'superadmin' ? '/superadmin/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/trainee/dashboard';
      try {
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('currentUser', user.username);
          sessionStorage.setItem('currentRole', user.role);
          if (user.gl != null) sessionStorage.setItem('currentGL', String(user.gl));
          if (user.department) sessionStorage.setItem('currentDepartment', user.department);
        }
      } catch {}
      router.push(dest + `?u=${encodeURIComponent(user.username)}`);
    } catch {
      setError('Login failed. Check your connection and try again.');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md w-full bg-white shadow rounded border">
        <div className="brand-header p-4 text-white font-semibold text-center">Login — {roleParam}</div>
        <div className="p-6 space-y-4">
          {locked && roleParam === 'trainee' && (
            <div className="space-y-2">
              <div className="text-sm text-red-600">System locked. Enter unlock password to enable next trainee login.</div>
              <div className="flex items-center gap-2">
                <input className="flex-1 border rounded p-2" placeholder="Unlock password" value={unlockInput} onChange={(e) => setUnlockInput(e.target.value)} />
                <button className="rounded bg-slate-900 px-3 py-1 text-white" type="button" onClick={handleUnlock}>Unlock</button>
              </div>
              {unlockStatus && <div className="text-xs text-slate-700">{unlockStatus}</div>}
            </div>
          )}
          <label className="block text-sm font-medium">Username</label>
          <input className="w-full border rounded p-2" value={username} onChange={(e) => setUsername(e.target.value)} />
          <label className="block text-sm font-medium">Password</label>
          <div className="flex items-center gap-2">
            <input type={showPass ? 'text' : 'password'} className="flex-1 border rounded p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="text-xs underline" type="button" onClick={() => setShowPass((v) => !v)}>{showPass ? 'Hide' : 'Show'}</button>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button onClick={handleLogin} className="rounded bg-slate-900 px-4 py-2 text-white">Login</button>
        </div>
        <FooterContact />
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}