import { getDB } from './index';

export async function getActivation(): Promise<boolean> {
  const db = await getDB();
  const row = await db.get('config', 'activation');
  return !!(row && row.value);
}

export async function setActivation(value: boolean) {
  const db = await getDB();
  await db.put('config', { key: 'activation', value });
}

export async function setInstallerLock(locked: boolean) {
  const db = await getDB();
  await db.put('config', { key: 'installerLock', value: locked });
}

export async function getInstallerLock(): Promise<boolean> {
  const db = await getDB();
  const row = await db.get('config', 'installerLock');
  return !!(row && row.value);
}

export async function incMockAttempts(totalInc = 1): Promise<number> {
  const db = await getDB();
  const row = await db.get('config', 'mockAttemptsTotal');
  const current = (row?.value as number) || 0;
  const next = current + totalInc;
  await db.put('config', { key: 'mockAttemptsTotal', value: next });
  return next;
}

export async function getMockAttemptsTotal(): Promise<number> {
  const db = await getDB();
  const row = await db.get('config', 'mockAttemptsTotal');
  return (row?.value as number) || 0;
}

export async function setSessionLock(locked: boolean): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: 'sessionLock', value: locked });
}

export async function getSessionLock(): Promise<boolean> {
  const db = await getDB();
  const row = await db.get('config', 'sessionLock');
  return !!(row && row.value);
}

export async function setUnlockPassword(password: string): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: 'unlockPassword', value: password });
}

export async function getUnlockPassword(): Promise<string | null> {
  const db = await getDB();
  const row = await db.get('config', 'unlockPassword');
  return (row?.value as string) || null;
}

export async function verifyUnlockPassword(input: string): Promise<boolean> {
  const db = await getDB();
  const row = await db.get('config', 'unlockPassword');
  const ok = !!row && String(row.value) === String(input);
  if (ok) {
    await db.put('config', { key: 'sessionLock', value: false });
  }
  return ok;
}

// Add offline license persistence
export async function setLicense(value: string): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: 'license', value });
}

export async function getLicense(): Promise<string | null> {
  const db = await getDB();
  const row = await db.get('config', 'license');
  return (row?.value as string) || null;
}

// Per-user subscription state (unlimited access once active)
export async function setUserSubscription(username: string, active: boolean): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: `subscription:${username}`, value: active });
}

export async function getUserSubscription(username: string): Promise<boolean> {
  const db = await getDB();
  const row = await db.get('config', `subscription:${username}`);
  return !!(row && row.value);
}

// Per-user mock attempts and cooldown tracking
export async function getMockAttemptsCounter(username: string): Promise<number> {
  const db = await getDB();
  const row = await db.get('config', `mockAttempts:${username}`);
  return (row?.value as number) || 0;
}

export async function setMockAttemptsCounter(username: string, count: number): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: `mockAttempts:${username}`, value: count });
}

export async function getMockCooldownUntil(username: string): Promise<number> {
  const db = await getDB();
  const row = await db.get('config', `mockCooldownUntil:${username}`);
  return (row?.value as number) || 0;
}

export async function setMockCooldownUntil(username: string, untilEpochMs: number): Promise<void> {
  const db = await getDB();
  await db.put('config', { key: `mockCooldownUntil:${username}`, value: untilEpochMs });
}