import { openDB, type IDBPDatabase } from 'idb';

export type Role = 'superadmin' | 'admin' | 'trainee';

export interface User {
  id?: number;
  username: string;
  passwordHash: string;
  role: Role;
  gl?: number; // 7-16 for trainees
  fullName?: string;
  department?: string;
}

export interface Config {
  key: string; // singleton 'activation' or others
  value: unknown;
}

export interface Question {
  id?: number;
  department: string;
  glMin: number; // 7
  glMax: number; // 16
  type: 'MCQ' | 'TF';
  text: string;
  options?: string[]; // 4 options for MCQ
  correct: string; // the correct option or 'True'/'False'
  explanation?: string;
}

export interface Attempt {
  id?: number;
  username: string;
  mode: 'training' | 'mock';
  department: string;
  gl: number;
  score: number;
  total: number;
  startedAt: number;
  finishedAt?: number;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDB(): Promise<IDBPDatabase> {
  // SSR/Edge guard: IndexedDB only exists in the browser
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment'));
  }
  if (!dbPromise) {
    dbPromise = openDB('fcta-cbt-2025', 2, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('config')) {
          const config = db.createObjectStore('config', { keyPath: 'key' });
          config.put({ key: 'activation', value: false });
          config.put({ key: 'installerLock', value: false });
          config.put({ key: 'mockAttemptsTotal', value: 0 });
        }
        if (!db.objectStoreNames.contains('users')) {
          const users = db.createObjectStore('users', { keyPath: 'username' });
          users.createIndex('byRole', 'role', { unique: false });
          users.createIndex('byGL', 'gl', { unique: false });
        }
        if (!db.objectStoreNames.contains('questions')) {
          const questions = db.createObjectStore('questions', { keyPath: 'id', autoIncrement: true });
          questions.createIndex('byDept', 'department', { unique: false });
          questions.createIndex('byGLRange', ['glMin', 'glMax'], { unique: false });
        }
        if (!db.objectStoreNames.contains('attempts')) {
          const attempts = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true });
          attempts.createIndex('byUser', 'username', { unique: false });
          attempts.createIndex('byMode', 'mode', { unique: false });
        }
        if (!db.objectStoreNames.contains('resume')) {
          const resume = db.createObjectStore('resume', { keyPath: 'key' });
          resume.put({ key: 'autoResume', value: null });
        }
      },
    });
  }
  return dbPromise;
}