"use client";
import Link from 'next/link';

export default function AdminDashboard() {
  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold">Admin Dashboard</div>
      <section className="grid md:grid-cols-3 gap-4">
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Questions</div>
          <div className="text-sm text-slate-600">Upload/manage by department and GL.</div>
          <Link className="underline" href="/admin/questions">Open Question Manager</Link>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">Exports</div>
          <div className="text-sm text-slate-600">Import/export CSV/JSON.</div>
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <div className="font-semibold">License</div>
          <div className="text-sm text-slate-600">Offline license management.</div>
        </div>
      </section>
    </main>
  );
}