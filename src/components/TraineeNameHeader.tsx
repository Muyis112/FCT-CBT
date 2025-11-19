"use client";
import React from 'react';

export default function TraineeNameHeader({ className = '' }: { className?: string }) {
  const [name, setName] = React.useState('');
  const [editing, setEditing] = React.useState(false);
  const [input, setInput] = React.useState('');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const n = sessionStorage.getItem('traineeName') || '';
    setName(n);
    setInput(n);
  }, []);

  const save = () => {
    const n = input.trim();
    if (!n) return;
    setName(n);
    setEditing(false);
    try { sessionStorage.setItem('traineeName', n); } catch {}
  };

  return (
    <div className={`text-xs md:text-sm text-slate-700 ${className}`}>
      {name && !editing ? (
        <span className="inline-flex items-center gap-2">
          <span className="font-semibold">Name:</span>
          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-900">{name}</span>
          <button className="text-xs underline" onClick={() => setEditing(true)}>Edit</button>
        </span>
      ) : (
        <span className="inline-flex items-center gap-2">
          <input
            type="text"
            className="border rounded px-2 py-1 text-slate-800"
            placeholder="Enter your name"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="rounded bg-blue-600 px-2 py-1 text-white" onClick={save}>Save</button>
        </span>
      )}
    </div>
  );
}
