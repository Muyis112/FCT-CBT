"use client";
import Link from 'next/link';

export default function SupportPage() {
  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
        <span>Support & Contact</span>
        <Link className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/dashboard">Back</Link>
      </div>
      <section className="bg-white border rounded p-6 shadow">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-base font-semibold">Need Help or Want Custom Software?</div>
            <p className="text-sm text-slate-700">Smart Digital Solutions for Training, Business & Education.</p>
            <p className="text-sm text-slate-700">Powered by <span className="font-semibold">Naija WeDeySell Digital</span></p>
            <div className="mt-2 space-y-1 text-sm">
              <div className="font-mono">📞 Phone / WhatsApp: <a className="underline" href="https://wa.me/2349156229982" target="_blank" rel="noopener noreferrer">+234 915 622 9982</a></div>
              <div className="font-mono">📧 Email: <a className="underline" href="mailto:naijaWeDeySell@gmail.com">naijaWeDeySell@gmail.com</a></div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold text-slate-700">We build:</div>
            <ul className="text-sm text-slate-700 list-disc list-inside space-y-1">
              <li>CBT & Elearning Software</li>
              <li>Mobile Apps</li>
              <li>Websites</li>
              <li>Automation Systems</li>
              <li>Custom Business Software</li>
            </ul>
            <div className="pt-2">
              <a className="inline-block rounded bg-green-600 px-4 py-2 text-white" href="https://wa.me/2349156229982" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}