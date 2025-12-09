"use client";
import React from 'react';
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
import { educationGL07 } from '@/lib/datasets/education_gl_07';
import { educationGL10 } from '@/lib/datasets/education_gl_10';
import { financialRegulations8to13 } from '@/lib/datasets/financial_regulations_8_13';
import { financialRegulations13to14 } from '@/lib/datasets/financial_regulations_13_14';
import { financialRegulations15to16 } from '@/lib/datasets/financial_regulations_15_16';
import { generalKnowledgeCurrentAffairsGL12 } from '@/lib/datasets/general_knowledge_current_affairs_gl_12';
import { recordMockAttempt } from '@/lib/db/attempts';
import { getMockAttemptsCounter, setMockAttemptsCounter, getMockCooldownUntil, setMockCooldownUntil } from '@/lib/db/config';
import TraineeNameHeader from '@/components/TraineeNameHeader';
import { saveResumeState, loadResumeState, type ResumeState } from '@/lib/db/resume';

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

export default function MockExamPage() {
  const canProceed = typeof window !== 'undefined' ? (sessionStorage.getItem('trainingCompleted') === 'true') : false;
  const username = typeof window !== 'undefined' ? (sessionStorage.getItem('traineeName') || sessionStorage.getItem('currentUser') || 'anonymous') : 'anonymous';
  const [cooldownUntil, setCooldownUntil] = React.useState<number>(0);
  const [attemptsCount, setAttemptsCount] = React.useState<number>(0);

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
  const [count, setCount] = React.useState<number>(100);
  const [sessionQs, setSessionQs] = React.useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [selected, setSelected] = React.useState<string>('');
  const [startedAt, setStartedAt] = React.useState<number>(0);
  const [finished, setFinished] = React.useState<boolean>(false);
  const [attempts, setAttempts] = React.useState<Array<'blank' | 'attempted' | 'correct' | 'wrong'>>([]);
  const [elapsedMs, setElapsedMs] = React.useState<number>(0);
  const [feedback, setFeedback] = React.useState<string>('');
  const [answers, setAnswers] = React.useState<string[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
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
            // General Knowledge & Current Affairs
            ...generalKnowledgeCurrentAffairsGL12,
          ]);
          itemsList = await listQuestions();
        } catch {}
      }
      if (cancelled) return;
      setQuestions(itemsList);
      const uniq = Array.from(new Set(itemsList.map((q) => q.department))).sort();
      if (cancelled) return;
      // Prepend mixed option
      const withMixed = ['ALL (Mixed)', ...uniq];
      setDepartments(withMixed);
      if (!dept && withMixed.length > 0 && !cancelled) setDept(withMixed[0]);
    })();
    return () => { cancelled = true; };
  }, [dept]);

  const startExam = async () => {
    const now = Date.now();
    const until = cooldownUntil || (await getMockCooldownUntil(username).catch(() => 0));
    const count = attemptsCount || (await getMockAttemptsCounter(username).catch(() => 0));
    if (count >= 5 && now < until) {
      setFeedback(`You have reached 5 attempts. Please wait ${Math.ceil((until - now)/3600000)} hour(s).`);
      return;
    }
    if (count >= 5 && now >= until) {
      await setMockAttemptsCounter(username, 0).catch(() => {});
      setAttemptsCount(0);
    }
    const pool = (dept === 'ALL (Mixed)')
      ? questions.filter((q) => gl >= q.glMin && gl <= q.glMax)
      : questions.filter((q) => q.department === dept && gl >= q.glMin && gl <= q.glMax);
    if (pool.length === 0) {
      setFeedback('No questions available for selected department and GL.');
      return;
    }
    const arr = pool.slice();
    shuffle(arr);
    const chosen = arr.slice(0, Math.min(100, Math.min(count, arr.length))).map((q) => ({ ...q }));
    // Randomize options but preserve correct text mapping
    for (const q of chosen) {
      if (q.options && q.options.length > 1) {
        const correctText = q.correct;
        shuffle(q.options);
        q.correct = correctText;
      }
    }
    setSessionQs(chosen);
    setCurrentIdx(0);
    setSelected('');
    setFeedback('');
    setFinished(false);
    setStartedAt(Date.now());
    setAttempts(new Array(chosen.length).fill('blank'));
    setAnswers(new Array(chosen.length).fill(''));
    setElapsedMs(0);
  };

  const submitAnswer = () => {
    const q = sessionQs[currentIdx];
    if (!q) return;
    setFeedback('Answer recorded');
    setAttempts((prev) => {
      const next = prev.slice();
      next[currentIdx] = 'attempted';
      return next;
    });
  };

  const nextQuestion = async () => {
    if (currentIdx + 1 >= sessionQs.length) {
      setFinished(true);
      // Compute score at the end
      let totalCorrect = 0;
      for (let i = 0; i < sessionQs.length; i++) {
        const q = sessionQs[i];
        const ans = answers[i];
        if (q && ans && ans.trim() === (q.correct ?? '').trim()) totalCorrect++;
      }
      // Record attempt and apply cooldown logic
      recordMockAttempt({
        username,
        department: dept,
        gl,
        score: totalCorrect,
        total: sessionQs.length,
        startedAt,
        finishedAt: Date.now(),
      }).catch(() => {});
      const prevCount = await getMockAttemptsCounter(username).catch(() => attemptsCount);
      const nextCount = (prevCount || 0) + 1;
      await setMockAttemptsCounter(username, nextCount).catch(() => {});
      setAttemptsCount(nextCount);
      if (nextCount >= 5) {
        const untilTs = Date.now() + 5 * 60 * 60 * 1000;
        await setMockCooldownUntil(username, untilTs).catch(() => {});
        setCooldownUntil(untilTs);
      }
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelected('');
    setFeedback('');
  };

  const prevQuestion = () => {
    if (currentIdx <= 0) return;
    setCurrentIdx((i) => i - 1);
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

  // Load auto-resume snapshot for mock mode
  React.useEffect(() => {
    (async () => {
      try {
        const snap = await loadResumeState();
        if (snap && snap.mode === 'mock' && !snap.finished && snap.sessionQs && snap.sessionQs.length > 0) {
          setDept(snap.department);
          setGl(snap.gl);
          setSessionQs(snap.sessionQs);
          setCurrentIdx(snap.currentIdx);
          setAttempts(snap.attempts as Array<'blank'|'attempted'|'correct'|'wrong'>);
          setAnswers(snap.answers);
          setSelected(snap.answers[snap.currentIdx] || '');
          setFinished(false);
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
      mode: 'mock',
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

  const current = sessionQs[currentIdx];
  
  // Fixed 1–100 number grid for CBT-style navigation
  const indexList = React.useMemo(() => Array.from({ length: 100 }, (_, i) => i), []);

  if (!canProceed) {
    return (
      <main className="p-6 space-y-6">
        <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
          <span>Mock Exam</span>
          <TraineeNameHeader />
        </div>
        <div className="bg-white border rounded p-4 shadow">
          <p className="text-slate-700">You need to complete the training session before starting the mock exam.</p>
          <div className="mt-3">
            <Link prefetch={false} className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/training?autostart=1&count=100">Go to Training</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 space-y-6">
      <div className="brand-header p-4 text-white font-semibold flex items-center justify-between">
        <span>Mock Exam</span>
        <div className="flex items-center gap-3">
          <div className="font-mono bg-orange-600/80 text-white px-2 py-1 rounded">Timer: {new Date(elapsedMs).toISOString().substr(14, 5)}</div>
          <button
            className="rounded bg-green-700 px-3 py-1 text-white"
            onClick={() => {
              if (finished || sessionQs.length === 0) return;
              setFinished(true);
              // Submit handled via Next button when reaching end; keep minimal here
            }}
          >Submit</button>
          <TraineeNameHeader />
        </div>
      </div>

      {sessionQs.length === 0 && (
        <section className="bg-white border rounded p-4 shadow space-y-3">
          <p className="text-sm text-slate-700">Mock exam unlocked. Start when you’re ready.</p>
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
              <label className="text-xs text-gray-600">Number of Questions</label>
              <input type="number" value={count} onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value))))} className="mt-1 w-full border rounded p-2" />
            </div>
          </div>
          <div className="mt-3 flex gap-3">
            <button className="rounded bg-slate-900 px-3 py-1 text-white" onClick={startExam}>Start Mock Exam</button>
            <Link prefetch={false} className="rounded bg-slate-900 px-3 py-1 text-white" href="/trainee/dashboard">Back to Dashboard</Link>
          </div>
          {feedback && <p className="text-sm text-yellow-800 bg-yellow-50 rounded p-2 mt-2">{feedback}</p>}
        </section>
      )}

      {sessionQs.length > 0 && (
        <section className="bg-white border rounded p-4 shadow space-y-3">
          <div className="flex justify-between items-center text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <span>Question {currentIdx + 1} of {sessionQs.length}</span>
            </div>
            <div className="font-mono">&nbsp;</div>
          </div>
          <div>
            <div className="font-medium">{current?.text}</div>
            {current?.type === 'MCQ' && current?.options && (
              <ul className="mt-2 space-y-2">
                  {current.options.map((opt, idx) => {
                    const letters = ['A','B','C','D','E','F'];
                    const letter = letters[idx] ?? String.fromCharCode(65 + idx);
                    return (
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
                          <span className="inline-block w-6 font-semibold">{letter}</span>
                          <span>{opt}</span>
                        </label>
                      </li>
                    );
                  })}
              </ul>
            )}
            {current?.type === 'TF' && (
              <div className="flex gap-3">
                <button
                  className={`rounded px-3 py-1 ${selected === 'True' ? 'bg-red-700 text-white' : 'bg-red-600 text-white'}`}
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
                  className={`rounded px-3 py-1 ${selected === 'False' ? 'bg-red-700 text-white' : 'bg-red-600 text-white'}`}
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
              <button className="rounded-full bg-green-600 px-5 py-2 text-white" onClick={submitAnswer}>Submit</button>
              <button className="rounded-full bg-red-700 px-5 py-2 text-white" onClick={prevQuestion}>Previous</button>
              <button className="rounded-full bg-green-700 px-5 py-2 text-white" onClick={nextQuestion}>Next</button>
            </div>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="text-sm">Completed. Score: {answers.filter((ans, i) => (sessionQs[i]?.correct ?? '') === ans).length} / {sessionQs.length}</div>
                <p className="text-sm text-slate-700">Thanks for completing the mock exam. Review your results and return to dashboard.</p>
                <Link prefetch={false} className="rounded bg-red-700 px-3 py-1 text-white inline-block" href="/trainee/dashboard">Back to Dashboard</Link>
                <button className="rounded bg-slate-900 px-3 py-1 text-white block" onClick={startExam}>Restart Mock</button>
              </div>
            )}
            {feedback && (
              <div className="mt-3 space-y-2">
                <p className="text-sm">{feedback}</p>
              </div>
            )}
          </div>
          {/* Bottom grid of question numbers */}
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
                    className={`${isCurrent ? 'bg-red-600 text-white' : bg} border-2 border-gray-500 rounded-none text-sm w-10 h-10 flex items-center justify-center hover:bg-red-50 ${hasQuestion ? '' : 'opacity-50 cursor-not-allowed'}`}
                    onClick={() => { if (!hasQuestion) return; setCurrentIdx(idx); setSelected(''); setFeedback(''); }}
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