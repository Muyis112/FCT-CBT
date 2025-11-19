import { getDB, type User, type Role } from './index';
import { sha256 } from '@/lib/crypto';

export async function seedDefaultUsers() {
  const db = await getDB();

  const insertIfMissing = async (u: Omit<User, 'passwordHash'> & { password: string }) => {
    const exists = await db.get('users', u.username);
    if (exists) return;
    await db.put('users', {
      username: u.username,
      passwordHash: await sha256(u.password),
      role: u.role,
      gl: u.gl,
      fullName: u.fullName,
      department: u.department,
    });
  };

  // Do NOT override Superadmin; created during setup
  // Seed default Admin
  await insertIfMissing({ username: 'admin001', password: 'Adm@FCTA123', role: 'admin' });

  // Trainees: trainee7..trainee16
  for (let gl = 7; gl <= 16; gl++) {
    await insertIfMissing({ username: `trainee${gl}`, password: `trainee${gl}`, role: 'trainee', gl });
  }
  // Additional trainees up to trainee123 (GL7-9 share)
  for (let n = 10; n <= 123; n++) {
    await insertIfMissing({ username: `trainee${n}`, password: `trainee${n}`, role: 'trainee', gl: 9 });
  }
}

export async function authenticate(username: string, password: string): Promise<User | null> {
  const db = await getDB();
  const u = await db.get('users', username);
  if (!u) return null;
  const hash = await sha256(password);
  if (hash === u.passwordHash) return u as User;
  return null;
}

export async function updatePassword(username: string, newPassword: string) {
  const db = await getDB();
  const u = await db.get('users', username);
  if (!u) return;
  u.passwordHash = await sha256(newPassword);
  await db.put('users', u);
}

export async function listUsersByRole(role: Role): Promise<User[]> {
  const db = await getDB();
  return await db.getAllFromIndex('users', 'byRole', role);
}

// Add ability to write credentials during setup (no auto-seed)
export async function upsertUser(u: Omit<User, 'passwordHash'> & { password: string }): Promise<void> {
  const db = await getDB();
  const existing = await db.get('users', u.username);
  const row: User = {
    ...(existing || {}),
    username: u.username,
    passwordHash: await sha256(u.password),
    role: u.role,
    gl: u.gl,
    fullName: u.fullName,
    department: u.department,
  };
  await db.put('users', row);
}