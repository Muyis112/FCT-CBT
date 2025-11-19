import type { Question } from './index';
import { getDB } from './index';

export async function listQuestions(): Promise<Question[]> {
  const db = await getDB();
  return db.getAll('questions');
}

export async function clearQuestions(): Promise<void> {
  const db = await getDB();
  await db.clear('questions');
}

export async function addQuestions(items: Question[]): Promise<number> {
  const db = await getDB();
  let inserted = 0;
  for (const item of items) {
    const rest: Omit<Question, 'id'> = {
      department: item.department,
      glMin: item.glMin,
      glMax: item.glMax,
      type: item.type,
      text: item.text,
      options: item.options,
      correct: item.correct,
      explanation: item.explanation,
    };
    await db.add('questions', rest as unknown as Question);
    inserted++;
  }
  return inserted;
}

export type ImportResult = { inserted: number; errors: string[] };

export async function importQuestionsFromJSON(jsonText: string): Promise<ImportResult> {
  try {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) throw new Error('JSON must be an array of question objects');
    const normalized: Question[] = (parsed as unknown[]).map((obj) => normalizeQuestion(obj as Record<string, unknown>));
    const inserted = await addQuestions(normalized);
    return { inserted, errors: [] };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { inserted: 0, errors: [msg] };
  }
}

export async function importQuestionsFromCSV(csvText: string): Promise<ImportResult> {
  const rows = parseCSV(csvText.trim());
  if (rows.length === 0) return { inserted: 0, errors: ['CSV is empty'] };
  const errors: string[] = [];
  const items: Question[] = [];
  for (let i = 0; i < rows.length; i++) {
    try {
      const row = rows[i];
      const q = normalizeQuestion(row as Record<string, unknown>);
      if (!q.text || !q.department || !Number.isFinite(q.glMin) || !Number.isFinite(q.glMax)) {
        throw new Error('Missing required fields: department, glMin, glMax, text');
      }
      items.push(q);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`Row ${i + 1}: ${msg}`);
    }
  }
  const inserted = items.length > 0 ? await addQuestions(items) : 0;
  return { inserted, errors };
}

function pick(obj: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) return obj[k];
  }
  return undefined;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | undefined {
  const v = pick(obj, keys);
  return v == null ? undefined : String(v);
}

function normalizeQuestion(obj: Record<string, unknown>): Question {
  const department = normalizeDepartment(pick(obj, ['department', 'dept', 'Department', 'DEPT']));
  const glMin = toNumber(pick(obj, ['glMin', 'GLMin', 'gl_min', 'gradeLevelMin', 'GL', 'gl']));
  const glMax = toNumber(pick(obj, ['glMax', 'GLMax', 'gl_max', 'gradeLevelMax', 'GL', 'gl']));
  const type = normalizeType(pick(obj, ['type', 'Type']));
  const text = (pickString(obj, ['text', 'question', 'Question']) ?? '').trim();
  const options = normalizeOptions(pick(obj, ['options', 'Options']));
  const correct = normalizeCorrect(pick(obj, ['correct', 'Correct', 'answer', 'Answer']), options);
  const explanation = (pickString(obj, ['explanation', 'Explanation', 'note', 'Note']) ?? '').trim();
  return { department, glMin, glMax, type, text, options, correct: correct ?? '', explanation } as Question;
}

function normalizeDepartment(v: unknown): string {
  const s = String(v ?? '').trim();
  return s as string; // keep as-is; validation happens upstream
}

function normalizeType(v: unknown): Question['type'] {
  const s = String(v ?? '').trim().toUpperCase();
  if (s === 'TF' || s === 'TRUEFALSE' || s === 'TRUE_FALSE' || s === 'TRUE/FALSE') return 'TF';
  return 'MCQ';
}

function normalizeOptions(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x));
  if (typeof v === 'string') {
    const sep = v.includes('|') ? '|' : ',';
    return v
      .split(sep)
      .map((x) => x.trim())
      .filter((x) => x.length > 0);
  }
  return [];
}

function normalizeCorrect(v: unknown, options: string[]): string | undefined {
  if (v == null) return undefined;
  const num = Number(v);
  if (Number.isFinite(num)) {
    const zero = num >= 1 ? num - 1 : num;
    return options[zero];
  }
  const s = String(v).trim();
  if (s.toLowerCase() === 'true') return 'True';
  if (s.toLowerCase() === 'false') return 'False';
  const idx = options.findIndex((o) => o === s);
  return idx >= 0 ? options[idx] : s || undefined;
}

function toNumber(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Invalid number: ${v}`);
  return n;
}

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const header = splitLine(lines[0]);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const row: Record<string, string> = {};
    for (let c = 0; c < header.length; c++) {
      row[header[c]] = cols[c] ?? '';
    }
    rows.push(row);
  }
  return rows;
}

function splitLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result.map((s) => s.trim());
}

export async function countByDepartment(): Promise<Record<string, number>> {
  const items = await listQuestions();
  const counts: Record<string, number> = {};
  for (const q of items) {
    counts[q.department] = (counts[q.department] ?? 0) + 1;
  }
  return counts;
}

export async function countByDeptAndGL(): Promise<Record<string, Record<number, number>>> {
  const items = await listQuestions();
  const result: Record<string, Record<number, number>> = {};
  for (const q of items) {
    const dept = q.department;
    if (!result[dept]) result[dept] = {};
    const min = Math.min(q.glMin, q.glMax);
    const max = Math.max(q.glMin, q.glMax);
    for (let gl = min; gl <= max; gl++) {
      result[dept][gl] = (result[dept][gl] ?? 0) + 1;
    }
  }
  return result;
}

export async function addQuestion(item: Question): Promise<number> {
  return addQuestions([item]);
}

export async function exportQuestionsToJSON(): Promise<string> {
  const items = await listQuestions();
  return JSON.stringify(items, null, 2);
}

function escapeCsv(v: unknown): string {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export async function exportQuestionsToCSV(): Promise<string> {
  const items = await listQuestions();
  const header = ['department','glMin','glMax','type','text','options','correct','explanation'];
  const lines: string[] = [header.join(',')];
  for (const q of items) {
    const options = (q.options ?? []).join('|');
    const row = [
      escapeCsv(q.department),
      String(q.glMin),
      String(q.glMax),
      q.type,
      escapeCsv(q.text),
      escapeCsv(options),
      escapeCsv(q.correct),
      escapeCsv(q.explanation ?? ''),
    ];
    lines.push(row.join(','));
  }
  return lines.join('\n');
}