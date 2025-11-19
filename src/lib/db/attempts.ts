import { getDB, type Attempt } from './index';

export async function recordTrainingAttempt(input: Omit<Attempt, 'id' | 'mode'>): Promise<number> {
  const db = await getDB();
  const rec: Omit<Attempt, 'id'> = { ...input, mode: 'training' };
  const id = await db.add('attempts', rec);
  return Number(id);
}

export async function recordMockAttempt(input: Omit<Attempt, 'id' | 'mode'>): Promise<number> {
  const db = await getDB();
  const rec: Omit<Attempt, 'id'> = { ...input, mode: 'mock' };
  const id = await db.add('attempts', rec);
  return Number(id);
}

export async function listAttemptsByUser(username: string, mode?: Attempt['mode']): Promise<Attempt[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('attempts', 'byUser', username);
  return mode ? (items.filter((a) => a.mode === mode) as Attempt[]) : (items as Attempt[]);
}