"use client";
import { useEffect, useState } from 'react';
import { setActivation, getActivation, setLicense as setConfigLicense } from '@/lib/db/config';
import { upsertUser, seedDefaultUsers } from '@/lib/db/users';
import { useRouter } from 'next/navigation';
import FooterContact from '@/components/FooterContact';

export default function SetupPage() {
  const router = useRouter();
  const [activated, setActivated] = useState<boolean | null>(null);
  const [currentRole, setCurrentRole] = useState<string>('');
  const [superadminUser, setSuperadminUser] = useState('');
  const [superadminPass, setSuperadminPass] = useState('');
  const [license, setLicense] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getActivation().then((a) => setActivated(a));
    try {
      if (typeof window !== 'undefined') {
        const r = sessionStorage.getItem('currentRole') || '';
        setCurrentRole(r);
      }
    } catch {}
  }, []);

  const onActivate = async () => {
    if (!superadminUser || !superadminPass || !license) return;
    setSaving(true);
    try {
      await upsertUser({ username: superadminUser, password: superadminPass, role: 'superadmin' });
      await setActivation(true);
      await setConfigLicense(license.trim());
      // Seed default admin and trainees (does not override superadmin)
      try { await seedDefaultUsers(); } catch {}
      setSaving(false);
      setActivated(true);
      router.push('/login?role=superadmin');
    } catch {
      setSaving(false);
    }
  };

  if (activated === null) return <div className="p-6">Loading...</div>;
  if (activated) {
    // Only SuperAdmin should be able to view setup page after activation
    if (currentRole !== 'superadmin') {
      // Redirect non-superadmin users away
      router.replace('/');
      return null;
    }
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white shadow rounded border">
          <div className="brand-header p-4 text-white font-semibold text-center">System Already Activated</div>
          <div className="p-6 space-y-3">
            <p>Go to <a className="underline" href="/superadmin/dashboard">Superadmin Dashboard</a> or <a className="underline" href="/login?role=trainee">Trainee Login</a>.</p>
          </div>
          <FooterContact />
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white shadow rounded border">
        <div className="brand-header p-4 text-white font-semibold text-center">Superadmin Setup</div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">Initial activation required. Configure Superadmin and license.</p>

          <label className="block text-sm font-medium">Superadmin Username</label>
          <input className="w-full border rounded p-2" placeholder="Enter Superadmin username" value={superadminUser} onChange={(e) => setSuperadminUser(e.target.value)} />

          <label className="block text-sm font-medium">Superadmin Password</label>
          <input type="password" className="w-full border rounded p-2" placeholder="Enter Superadmin password" value={superadminPass} onChange={(e) => setSuperadminPass(e.target.value)} />

          <label className="block text-sm font-medium">Offline License</label>
          <input className="w-full border rounded p-2" placeholder="Enter license key" value={license} onChange={(e) => setLicense(e.target.value)} />

          <button disabled={saving || !superadminUser || !superadminPass || !license} onClick={onActivate} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
            {saving ? 'Activating...' : 'Activate System'}
          </button>
        </div>
        <FooterContact />
      </div>
    </main>
  );
}