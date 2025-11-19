import { getDB } from './index';
import type { Question } from './index';

export type AttemptStatus = 'blank' | 'attempted' | 'correct' | 'wrong';

export interface ResumeState {
  mode: 'training' | 'mock';
  username: string;
  department: string;
  gl: number;
  sessionQs: Question[];
  currentIdx: number;
  attempts: AttemptStatus[];
  answers: string[];
  startedAt: number; // original start time
  elapsedMs: number; // elapsed at last save
  finished: boolean;
}

export async function saveResumeState(state: ResumeState): Promise<void> {
  const db = await getDB();
  await db.put('resume', { key: 'autoResume', value: state });
}

export async function loadResumeState(): Promise<ResumeState | null> {
  const db = await getDB();
  const row = await db.get('resume', 'autoResume');
  return (row?.value as ResumeState) || null;
}

export async function clearResumeState(): Promise<void> {
  const db = await getDB();
  await db.put('resume', { key: 'autoResume', value: null });
}