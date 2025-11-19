"use client";
import React, { Suspense } from 'react';
import Link from 'next/link';
import type { Question } from '@/lib/db';
import { listQuestions, addQuestions } from '@/lib/db/questions';
import { publicServiceRulesGL7to9 } from '@/lib/datasets/public_service_rules_gl_7_9';
import { publicServiceRulesGL10 } from '@/lib/datasets/public_service_rules_gl_10';
import { publicServiceRulesGL12 } from '@/lib/datasets/public_service_rules_gl_12';
import { publicServiceRulesGL13 } from '@/lib/datasets/public_service_rules_gl_13';
import { publicServiceRulesGL14 } from '@/lib/datasets/public_service_rules_gl_14';
import { publicServiceRulesGL15 } from '@/lib/datasets/public_service_rules_gl_15';
import { publicServiceRulesGL16 } from '@/lib/datasets/public_service_rules_gl_16';
import { educationGL12 } from '@/lib/datasets/education_gl_12';
import { educationGL13 } from '@/lib/datasets/education_gl_13';
import { educationGL07 } from '@/lib/datasets/education_gl_07';
import { educationGL10 } from '@/lib/datasets/education_gl_10';
import { financialRegulations8to13 } from '@/lib/datasets/financial_regulations_8_13';
// Add GL15 import
import { educationGL15 } from '@/lib/datasets/education_gl_15';
import { financialRegulations13to14 } from '@/lib/datasets/financial_regulations_13_14';
// Add GL16 import
import { educationGL16 } from '@/lib/datasets/education_gl_16';
import { financialRegulations15to16 } from '@/lib/datasets/financial_regulations_15_16';
import { generalKnowledgeCurrentAffairsGL12 } from '@/lib/datasets/general_knowledge_current_affairs_gl_12';
import { recordTrainingAttempt } from '@/lib/db/attempts';
import { useSearchParams } from 'next/navigation';
import TraineeNameHeader from '@/components/TraineeNameHeader';
import { saveResumeState, loadResumeState, type ResumeState } from '@/lib/db/resume';

type FilterType = 'MCQ' | 'TF' | 'ALL';

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function TraineeTrainingContent() {
  const [departments, setDepartments] = React.useState<string[]>([]);
  const [questions, setQuestions] = React.useState<Question[]>([]);
  const [dept, setDept] = React.useState<string>('');
  const [gl, setGl] = React.useState<number>(() => {
    if (typeof window !== 'undefined') {
      const gl = Number(sessionStorage.getItem('currentGL'));
      return Number.isFinite(gl) ? gl : 9;
    }
    return 9;
  });
  const [type, setType] = React.useState<FilterType>('ALL');
  const searchParams = useSearchParams();
  const autostartParam = (searchParams.get('autostart') || searchParams.get('start') || '').toLowerCase();
  const autostart = autostartParam === '1' || autostartParam === 'true' || searchParams.has('autostart');
  const countParam = searchParams.get('count');
  const [count, setCount] = React.useState<number>(() => {
    const n = Number(countParam);
    return Number.isFinite(n) && n > 0 ? Math.min(100, Math.max(1, n)) : 100;
  });
  const [attempts, setAttempts] = React.useState<Array<'blank' | 'attempted' | 'correct' | 'wrong'>>([]);
  const [elapsedMs, setElapsedMs] = React.useState<number>(0);
  const [randomizeOptions, setRandomizeOptions] = React.useState<boolean>(true);
  const [randomizeOrder, setRandomizeOrder] = React.useState<boolean>(true);
  const autostarted = React.useRef(false);
  // Session state
  const [sessionQs, setSessionQs] = React.useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [selected, setSelected] = React.useState<string>('');
  const [answers, setAnswers] = React.useState<string[]>([]);
  const [score, setScore] = React.useState<number>(0);
  const [startedAt, setStartedAt] = React.useState<number>(0);
  const [finished, setFinished] = React.useState<boolean>(false);
  const [feedback, setFeedback] = React.useState<string>('');
  const showFilters = !autostart || startedAt === 0;

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let itemsList = await listQuestions();
        if (itemsList.length === 0) {
          try {
            await addQuestions([
            // PSR
            ...publicServiceRulesGL7to9,
            ...publicServiceRulesGL10,
            ...publicServiceRulesGL12,
            ...publicServiceRulesGL13,
            ...publicServiceRulesGL14,
            ...publicServiceRulesGL15,
            ...publicServiceRulesGL16,
            // Financial Regulations
            ...financialRegulations8to13,
            ...financialRegulations13to14,
            ...financialRegulations15to16,
            // Education
            ...educationGL07,
            ...educationGL10,
            ...educationGL12,
            ...educationGL13,
            ...educationGL15,
            ...educationGL16,
            // General Knowledge & Current Affairs
            ...generalKnowledgeCurrentAffairsGL12,
            ]);
            itemsList = await listQuestions();
          } catch {
            // seeding failed; leave itemsList empty
          }
        }
        if (cancelled) return;
        setQuestions(itemsList);
        const uniq = Array.from(new Set(itemsList.map((q) => q.department))).sort();
        if (!cancelled) {
          setDepartments(uniq);
          if (!dept && uniq.length > 0) setDept(uniq[0]);
        }
      } catch {
        if (!cancelled) {
          setFeedback('Unable to access local database. Please reload.');
          setQuestions([]);
          setDepartments([]);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [dept]);

  const startSession = React.useCallback(() => {
    const pool = questions.filter((q) => q.department === dept && gl >= q.glMin && gl <= q.glMax && (type === 'ALL' || q.type === type));
    if (pool.length === 0) {
      setFeedback('No questions match your filters.');
      return;
    }
    const arr = pool.slice();
    if (randomizeOrder) shuffle(arr);
    const chosen = arr.slice(0, Math.min(count, arr.length)).map((q) => ({ ...q }));
    if (randomizeOptions) {
      for (const q of chosen) {
        if (q.options && q.options.length > 1) {
          const correctText = q.correct;
          shuffle(q.options);
          // Keep correct mapping by text
          q.correct = correctText;
        }
      }
    }
    setSessionQs(chosen);
    setCurrentIdx(0);
    setSelected('');
    setScore(0);
    setFeedback('');
    setFinished(false);
    setStartedAt(Date.now());
    setAttempts(new Array(chosen.length).fill('blank'));
    setAnswers(new Array(chosen.length).fill(''));
    setElapsedMs(0);
  }, [questions, dept, gl, type, randomizeOrder, count, randomizeOptions]);
  
  // Autostart when params indicate and data is present
  React.useEffect(() => {
    if (!autostart || autostarted.current) return;
    if (questions.length > 0 && dept) {
      autostarted.current = true;
      startSession();
    }
  }, [autostart, questions, dept, startSession]);
  // Load auto-resume snapshot for training mode
  React.useEffect(() => {
    (async () => {
      try {
        const snap = await loadResumeState();
        if (snap && snap.mode === 'training' && !snap.finished && snap.sessionQs && snap.sessionQs.length > 0) {
          setDept(snap.department);
          setGl(snap.gl);
          setSessionQs(snap.sessionQs);
          setCurrentIdx(snap.currentIdx);
          setAttempts(snap.attempts as Array<'blank'|'attempted'|'correct'|'wrong'>);
          setAnswers(snap.answers);
          setSelected(snap.answers[snap.currentIdx] || '');
          setFinished(false);
          // Resume timer: reconstruct startedAt so elapsed continues from saved value
          setStartedAt(Date.now() - snap.elapsedMs);
          setElapsedMs(snap.elapsedMs);
        }
      } catch {}
    })();
  }, []);

  // Persist snapshot on relevant state changes
  React.useEffect(() => {
    const username = typeof window !== 'undefined' ? (sessionStorage.getItem('traineeName') || sessionStorage.getItem('currentUser') || 'anonymous') : 'anonymous';
    if (sessionQs.length === 0) return;
    const snap: ResumeState = {
      mode: 'training',
      username,
      department: dept,
      gl,
      sessionQs,
      currentIdx,
      attempts: attempts as unknown as ResumeState['attempts'],
      answers,
      startedAt,
      elapsedMs,
      finished,
    };
    saveResumeState(snap).catch(() => {});
  }, [dept, gl, sessionQs, currentIdx, attempts, answers, startedAt, elapsedMs, finished]);
  const submitAnswer = () => {
    const q = sessionQs[currentIdx];
    if (!q) return;
    const isCorrect = selected.trim() === q.correct.trim();
    if (isCorrect) {
      setScore((s) => s + 1);
      setFeedback('Correct ✅');
    } else {
      setFeedback(`Incorrect ❌. Correct: ${q.correct}`);
    }
    setAttempts((prev) => {
      const next = prev.slice();
      next[currentIdx] = isCorrect ? 'correct' : 'wrong';
      return next;
    });
  };

  const nextQuestion = () => {
    if (currentIdx + 1 >= sessionQs.length) {
      setFinished(true);
      const username = typeof window !== 'undefined' ? (sessionStorage.getItem('traineeName') || 'anonymous') : 'anonymous';
      recordTrainingAttempt({
        username,
        department: dept,
        gl,
        score,
        total: sessionQs.length,
        startedAt,
        finishedAt: Date.now(),
      }).catch(() => {});
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('trainingCompleted', 'true');
        sessionStorage.setItem('trainingCompletedAt', new Date().toISOString());
      }
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelected('');
    setFeedback('');
  };

  React.useEffect(() => {
    if (!startedAt || finished || sessionQs.length === 0) return;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt, finished, sessionQs.length]);

  const prevQuestion = () => {
    if (currentIdx <= 0) return;
    setCurrentIdx((i) => i - 1);
    setSelected('');
    setFeedback('');
  };

  const current = sessionQs[currentIdx];
  
  // Fixed 1–100 number grid for CBT-style navigation
  const indexList = React.useMemo(() => Array.from({ length: 100 }, (_, i) => i), []);

  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold">Trainee — Training Mode</div>

      {showFilters && (
      <section className="bg-white border rounded p-4 shadow space-y-3">
        <p className="text-sm text-slate-700">
          Practice without affecting mock attempt limits. Choose filters and start a randomized session.
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="text-xs text-gray-600">Department</label>
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="mt-1 w-full border rounded p-2">
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Your Grade Level</label>
            <input type="number" value={gl} onChange={(e) => setGl(Number(e.target.value))} className="mt-1 w-full border rounded p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as FilterType)} className="mt-1 w-full border rounded p-2">
              <option value="ALL">All</option>
              <option value="MCQ">MCQ</option>
              <option value="TF">True/False</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Number of Questions</label>
            <input type="number" value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full border rounded p-2" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={randomizeOrder} onChange={(e) => setRandomizeOrder(e.target.checked)} />
            <span className="text-sm">Randomize question order</span>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={randomizeOptions} onChange={(e) => setRandomizeOptions(e.target.checked)} />
            <span className="text-sm">Randomize option order</span>
          </div>
        </div>
        <div className="mt-2 flex gap-3">
          <button className="rounded bg-slate-900 px-3 py-1 text-white" onClick={startSession}>Start</button>
          <Link prefetch={false} className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/dashboard">Back to Dashboard</Link>
          <Link prefetch={false} className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/mock">Go to Mock Exam</Link>
        </div>
        {feedback && <p className="text-sm text-yellow-800 bg-yellow-50 rounded p-2 mt-2">{feedback}</p>}
      </section>
      )}

      {sessionQs.length > 0 && (
      <section className="bg-white border rounded p-4 shadow space-y-3">
        <div className="flex justify-between items-center text-sm text-slate-700">
          <div className="flex items-center gap-3">
            <span>Question {currentIdx + 1} of {sessionQs.length}</span>
            <TraineeNameHeader />
          </div>
          <div className="font-mono">Timer: {new Date(elapsedMs).toISOString().substr(14, 5)}</div>
        </div>
        <div>
          <div className="font-medium">{current?.text}</div>
          {current?.type === 'MCQ' && current?.options && (
          <ul className="mt-2 space-y-2">
            {current.options.map((opt, idx) => (
            <li key={`${opt}-${idx}`}>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="opt"
                  value={opt}
                  checked={selected === opt}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setAttempts((prev) => {
                      const next = prev.slice();
                      if (next[currentIdx] === 'blank') next[currentIdx] = 'attempted';
                      return next;
                    });
                    setAnswers((prev) => {
                      const next = prev.slice();
                      next[currentIdx] = e.target.value;
                      return next;
                    });
                  }}
                />
                <span>{opt}</span>
              </label>
            </li>
          ))}
          </ul>
          )}
          {current?.type === 'TF' && (
            <div className="flex gap-3">
              <button
                className={`rounded px-3 py-1 ${selected === 'True' ? 'bg-blue-700 text-white' : 'bg-blue-600 text-white'}`}
                onClick={() => {
                  setSelected('True');
                  setAttempts((prev) => {
                    const next = prev.slice();
                    if (next[currentIdx] === 'blank') next[currentIdx] = 'attempted';
                    return next;
                  });
                  setAnswers((prev) => { const n = prev.slice(); n[currentIdx] = 'True'; return n; });
                }}
              >True</button>
              <button
                className={`rounded px-3 py-1 ${selected === 'False' ? 'bg-blue-700 text-white' : 'bg-blue-600 text-white'}`}
                onClick={() => {
                  setSelected('False');
                  setAttempts((prev) => {
                    const next = prev.slice();
                    if (next[currentIdx] === 'blank') next[currentIdx] = 'attempted';
                    return next;
                  });
                  setAnswers((prev) => { const n = prev.slice(); n[currentIdx] = 'False'; return n; });
                }}
              >False</button>
            </div>
          )}
          {!finished ? (
          <div className="mt-3 flex gap-3">
            <button className="rounded bg-green-600 px-3 py-1 text-white" onClick={submitAnswer}>Submit</button>
            <button className="rounded bg-slate-900 px-3 py-1 text-white" onClick={prevQuestion}>Previous</button>
            <button className="rounded bg-slate-900 px-3 py-1 text-white" onClick={nextQuestion}>Next</button>
          </div>
          ) : (
          <div className="mt-3 space-y-2">
            <div className="text-sm">Completed. Score: {score} / {sessionQs.length}</div>
            <p className="text-sm text-slate-700">Great effort! Keep practicing — you’re getting closer to acing the mock exam. Believe in yourself and start your mock when ready.</p>
            <Link prefetch={false} className="rounded bg-blue-700 px-3 py-1 text-white inline-block" href="/trainee/mock">Start Mock Exam</Link>
            <button className="rounded bg-slate-900 px-3 py-1 text-white block" onClick={startSession}>Restart</button>
          </div>
          )}
          {feedback && (
          <div className="mt-3 space-y-2">
            <p className="text-sm">{feedback}</p>
            {current?.explanation && (
              <p className="text-sm text-slate-600">Explanation: {current.explanation}</p>
            )}
          </div>
          )}
        </div>
        {/* Bottom 20-column number grid */}
        <div className="mt-4">
          <div className="inline-block bg-gray-200 text-gray-800 text-xs font-semibold px-2 py-1 border border-gray-500 rounded-none mb-1">Attempted {attempts.filter(a=>a!=='blank').length}/{sessionQs.length || 100}</div>
          <div className="border border-gray-500 p-2 inline-block">
          <div className="grid grid-cols-20 gap-2">
            {indexList.map((idx) => {
              const hasQuestion = idx < sessionQs.length;
              const status = hasQuestion ? attempts[idx] : 'blank';
              const isCurrent = hasQuestion && idx === currentIdx;
              const bg = status === 'correct' ? 'bg-green-100' : status === 'wrong' ? 'bg-red-100' : status === 'attempted' ? 'bg-gray-100' : 'bg-white';
              return (
                <button
                  key={`num-${idx}`}
                  className={`${isCurrent ? 'bg-blue-600 text-white' : bg} border-2 border-gray-500 rounded-none text-sm w-10 h-10 flex items-center justify-center hover:bg-blue-50 ${hasQuestion ? '' : 'opacity-50 cursor-not-allowed'}`}
                  onClick={() => {
                    if (!hasQuestion) return;
                    setCurrentIdx(idx); setSelected(''); setFeedback('');
                  }}
                  >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          </div>
        </div>
      </section>
      )}
    </main>
  );
}

export default function TraineeTrainingPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <TraineeTrainingContent />
    </Suspense>
  );
}
