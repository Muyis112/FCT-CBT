"use client";
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { listUsersByRole } from '@/lib/db/users';
import { getMockAttemptsTotal, setInstallerLock, getLicense } from '@/lib/db/config';
import type { User } from '@/lib/db';

export default function SuperadminDashboard() {
  const [admins, setAdmins] = useState<User[]>([]);
  const [mockTotal, setMockTotal] = useState(0);
  const [locked, setLocked] = useState(false);
  const [license, setLicenseState] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState('');
  const router = useRouter();

  useEffect(() => {
    listUsersByRole('admin').then(setAdmins);
    getMockAttemptsTotal().then(setMockTotal);
    getLicense().then(setLicenseState).catch(() => setLicenseState(null));
    try {
      if (typeof window !== 'undefined') {
        const u = sessionStorage.getItem('currentUser') || '';
        setCurrentUser(u);
      }
    } catch {}
  }, []);

  const toggleLock = async () => {
    const next = !locked;
    await setInstallerLock(next);
    setLocked(next);
  };

  const logout = () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('currentRole');
        sessionStorage.removeItem('currentGL');
        sessionStorage.removeItem('currentDepartment');
      }
    } catch {}
    router.push('/');
  };

  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
        <span>Superadmin Dashboard</span>
        <button className="rounded bg-white/10 px-3 py-1 text-white hover:bg-white/20" onClick={logout}>Logout</button>
      </div>
      <section className="grid md:grid-cols-3 gap-4">
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Admins</div>
          <div className="text-sm text-slate-600">Manage admin accounts</div>
          <ul className="mt-2 text-sm list-disc list-inside">
            {admins.map((a) => (<li key={a.username}>{a.username}</li>))}
          </ul>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Analytics</div>
          <div className="text-sm text-slate-600">Mock attempts total: {mockTotal}</div>
          <Link className="inline-block mt-2 underline" href="/superadmin/questions">Manage Questions</Link>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Installer Lock</div>
          <div className="text-sm text-slate-600">Lock system after 3 mock attempts.</div>
          <button className="mt-2 rounded bg-slate-900 px-3 py-1 text-white" onClick={toggleLock}>{locked ? 'Unlock' : 'Lock'}</button>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">System License</div>
          <div className="text-sm text-slate-600 break-words">{license ?? 'Not set'}</div>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Superadmin Account</div>
          <div className="text-sm text-slate-600">Username: {currentUser || '(unknown)'}</div>
          <div className="text-xs text-slate-500 mt-1">Password is stored securely and cannot be displayed.</div>
        </div>
      </section>
    </main>
  );
}