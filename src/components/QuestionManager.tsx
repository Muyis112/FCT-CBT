"use client"

import React from "react";
import { importQuestionsFromCSV, importQuestionsFromJSON, listQuestions, clearQuestions, countByDepartment, addQuestion, exportQuestionsToCSV, exportQuestionsToJSON, addQuestions, countByDeptAndGL } from "@/lib/db/questions";
import type { Question } from "@/lib/db";
import { financialRegulations8to13 } from "@/lib/datasets/financial_regulations_8_13";
import { financialRegulations13to14 } from "@/lib/datasets/financial_regulations_13_14";
import { financialRegulations15to16 } from "@/lib/datasets/financial_regulations_15_16";
import { publicServiceRulesGL10 } from "@/lib/datasets/public_service_rules_gl_10";
import { publicServiceRulesGL12 } from "@/lib/datasets/public_service_rules_gl_12";
import { publicServiceRulesGL14 } from "@/lib/datasets/public_service_rules_gl_14";
import { publicServiceRulesGL15 } from "@/lib/datasets/public_service_rules_gl_15";
import { publicServiceRulesGL16 } from "@/lib/datasets/public_service_rules_gl_16";
import { publicServiceRulesGL13 } from "@/lib/datasets/public_service_rules_gl_13";
import { publicServiceRulesGL7to9 } from "@/lib/datasets/public_service_rules_gl_7_9";
import { educationGL07 } from "@/lib/datasets/education_gl_07";
import { educationGL10 } from "@/lib/datasets/education_gl_10";
import { educationGL12 } from "@/lib/datasets/education_gl_12";
// Add GL15 import
import { educationGL15 } from "@/lib/datasets/education_gl_15";
import { educationGL16 } from "@/lib/datasets/education_gl_16";
import { generalKnowledgeCurrentAffairsGL7 } from "@/lib/datasets/general_knowledge_current_affairs_gl_7";
import { generalKnowledgeCurrentAffairsGL8 } from "@/lib/datasets/general_knowledge_current_affairs_gl_8";
import { generalKnowledgeCurrentAffairsGL9 } from "@/lib/datasets/general_knowledge_current_affairs_gl_9";
import { generalKnowledgeCurrentAffairsGL10 } from "@/lib/datasets/general_knowledge_current_affairs_gl_10";
import { generalKnowledgeCurrentAffairsGL13 } from "@/lib/datasets/general_knowledge_current_affairs_gl_13";
import { generalKnowledgeCurrentAffairsGL14 } from "@/lib/datasets/general_knowledge_current_affairs_gl_14";
import { generalKnowledgeCurrentAffairsGL15 } from "@/lib/datasets/general_knowledge_current_affairs_gl_15";
import { generalKnowledgeCurrentAffairsGL16 } from "@/lib/datasets/general_knowledge_current_affairs_gl_16";

export default function QuestionManager(): JSX.Element {
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState<string>("");
  const [errors, setErrors] = React.useState<string[]>([]);
  const [total, setTotal] = React.useState<number>(0);
  const [deptCounts, setDeptCounts] = React.useState<Record<string, number>>({});
  const [deptGlCounts, setDeptGlCounts] = React.useState<Record<string, Record<number, number>>>({});
  const [sample, setSample] = React.useState<Question[]>([]);

  // Defaults for Word/PDF import
  const [defaultDept, setDefaultDept] = React.useState<string>("General");
  const [defaultGlMin, setDefaultGlMin] = React.useState<number>(7);
  const [defaultGlMax, setDefaultGlMax] = React.useState<number>(16);
  const [defaultType, setDefaultType] = React.useState<Question["type"]>("MCQ");

  // Manual add form
  const [manual, setManual] = React.useState({
    department: "General",
    glMin: 7,
    glMax: 16,
    type: "MCQ" as Question["type"],
    text: "",
    options: ["", "", "", ""],
    correct: "",
    explanation: "",
  });

  // Export options
  const [exportRandomize, setExportRandomize] = React.useState<boolean>(false);

  const refresh = React.useCallback(async () => {
    const [items, counts, byDeptGl] = await Promise.all([listQuestions(), countByDepartment(), countByDeptAndGL()]);
    setTotal(items.length);
    setDeptCounts(counts);
    setDeptGlCounts(byDeptGl);
    setSample(items.slice(0, 5));
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  function parsePlainTextToQuestions(text: string): Question[] {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    const items: Question[] = [];
    let current: { text?: string; options: string[]; correct?: string; explanation?: string; type?: Question["type"] } | null = null;

    const startQuestion = (t: string) => {
      if (current && current.text) finalize();
      current = { text: t, options: [], type: undefined };
    };

    const finalize = () => {
      if (!current || !current.text) return;
      const q: Question = {
        department: defaultDept,
        glMin: defaultGlMin,
        glMax: defaultGlMax,
        type: current.type ?? defaultType,
        text: current.text,
        options: current.type === "TF" ? [] : current.options.slice(0, 4),
        correct: current.correct ?? "",
        explanation: current.explanation ?? "",
      };
      items.push(q);
      current = null;
    };

    const qRegex = [/^(\d+)\s*[\.)]\s*(.+)$/, /^Q[:\s]+(.+)$/i];
    const optRegex = [/^[A-D]\s*[\).:\-]?\s*(.+)$/i, /^(\d+)\s*[\.)]\s*(.+)$/];

    for (const line of lines) {
      const typeMatch = line.match(/^Type\s*[:\-]\s*(MCQ|TF)$/i);
      if (typeMatch && current) {
        current.type = typeMatch[1].toUpperCase() as Question["type"];
        continue;
      }
      const ansMatch = line.match(/^Answer\s*[:\-]\s*(.+)$/i);
      if (ansMatch && current) {
        const ans = ansMatch[1].trim();
        if (/^[A-D]$/i.test(ans)) {
          const idx = ans.toUpperCase().charCodeAt(0) - 65;
          current.correct = current.options[idx] ?? ans;
        } else {
          current.correct = ans;
        }
        continue;
      }
      const expMatch = line.match(/^Explanation\s*[:\-]\s*(.+)$/i);
      if (expMatch && current) {
        current.explanation = expMatch[1].trim();
        continue;
      }

      // Option lines
      let matchedOpt = false;
      for (const r of optRegex) {
        const m = line.match(r);
        if (m) {
          current = current ?? { text: undefined, options: [], type: undefined };
          current.options.push(m[2] ?? m[1]);
          matchedOpt = true;
          break;
        }
      }
      if (matchedOpt) continue;

      // Question start lines
      let matchedQ = false;
      for (const r of qRegex) {
        const m = line.match(r);
        if (m) {
          startQuestion(m[2] ?? m[1]);
          matchedQ = true;
          break;
        }
      }
      if (matchedQ) continue;

      // TF shorthand
      if (/^(True|False)$/i.test(line)) {
        current = current ?? { text: undefined, options: [], type: "TF" };
        current.correct = line[0].toUpperCase() + line.slice(1).toLowerCase();
        continue;
      }

      // Fallback: treat as question text if none started
      if (!current?.text) startQuestion(line);
    }

    if (current && current.text) finalize();
    return items;
  }

  async function importDocx(file: File): Promise<Question[]> {
    const ab = await file.arrayBuffer();
    try {
      const mammoth = await import("mammoth");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (mammoth as unknown as any).extractRawText({ arrayBuffer: ab });
      const text = (result.value as string) ?? "";
      return parsePlainTextToQuestions(text);
    } catch (e) {
      setErrors(["DOCX parsing failed: " + (e instanceof Error ? e.message : String(e))]);
      return [];
    }
  }

  async function importPdf(file: File): Promise<Question[]> {
    const ab = await file.arrayBuffer();
    try {
      const pdfjsLib = await import("pdfjs-dist");
      // Use CDN worker to avoid bundling complications
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (pdfjsLib as any).GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const loadingTask = (pdfjsLib as any).getDocument({ data: ab });
      const pdf = await loadingTask.promise;
      let fullText = "";
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const strings = content.items.map((it: { str: string }) => it.str);
        fullText += strings.join("\n") + "\n";
      }
      return parsePlainTextToQuestions(fullText);
    } catch (e) {
      setErrors(["PDF parsing failed: " + (e instanceof Error ? e.message : String(e))]);
      return [];
    }
  }

  const handleFile = async (file: File) => {
    setBusy(true);
    setErrors([]);
    setStatus("Reading file...");
    try {
      setStatus("Importing questions...");
      let res;
      const name = file.name.toLowerCase();
      if (name.endsWith(".csv")) {
        const text = await file.text();
        res = await importQuestionsFromCSV(text);
      } else if (name.endsWith(".json")) {
        const text = await file.text();
        res = await importQuestionsFromJSON(text);
      } else if (name.endsWith(".docx")) {
        const qs = await importDocx(file);
        const inserted = await Promise.all(qs.map((q) => addQuestion(q)));
        res = { inserted: inserted.reduce((a, b) => a + b, 0), errors: [] };
      } else if (name.endsWith(".pdf")) {
        const qs = await importPdf(file);
        const inserted = await Promise.all(qs.map((q) => addQuestion(q)));
        res = { inserted: inserted.reduce((a, b) => a + b, 0), errors: [] };
      } else {
        throw new Error("Unsupported file type. Use .csv, .json, .docx or .pdf");
      }
      setStatus(`Imported ${res.inserted} questions`);
      setErrors(res.errors);
      await refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus("Import failed");
      setErrors([msg]);
    } finally {
      setBusy(false);
    }
  };

  const onInputChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (f) await handleFile(f);
    e.target.value = ""; // reset input
  };

  const onDrop: React.DragEventHandler<HTMLDivElement> = async (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) await handleFile(f);
  };

  const onDragOver: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
  };

  const clearAll = async () => {
    if (!confirm("Clear all questions?")) return;
    setBusy(true);
    try {
      await clearQuestions();
      setStatus("All questions cleared");
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const addManual = async () => {
    // Validate manual entry
    if (!manual.text.trim()) {
      setErrors(["Question text is required"]);
      return;
    }
    if (manual.type === "MCQ" && manual.options.some((o) => !o.trim())) {
      setErrors(["All 4 options are required for MCQ"]);
      return;
    }
    if (!manual.correct.trim()) {
      setErrors(["Correct answer is required"]);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      await addQuestion({
        department: manual.department,
        glMin: manual.glMin,
        glMax: manual.glMax,
        type: manual.type,
        text: manual.text.trim(),
        options: manual.type === "MCQ" ? manual.options.map((o) => o.trim()) : [],
        correct: manual.correct.trim(),
        explanation: manual.explanation.trim(),
      });
      setStatus("Question added");
      setManual({ ...manual, text: "", options: ["", "", "", ""], correct: "", explanation: "" });
      await refresh();
    } catch (e: unknown) {
      setStatus("Add failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const download = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Helper functions used by export
  function escapeCsv(v: unknown): string {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function shuffle<T>(arr: T[]): void {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }

  const exportJSON = async () => {
    const json = await exportQuestionsToJSON();
    let text = json;
    if (exportRandomize) {
      const arr = JSON.parse(json) as Question[];
      shuffle(arr);
      text = JSON.stringify(arr, null, 2);
    }
    download("questions.json", text);
  };

  const exportCSV = async () => {
    // If randomize is enabled, we shuffle client-side rows after JSON then convert to CSV.
    if (exportRandomize) {
      const json = await exportQuestionsToJSON();
      const arr = JSON.parse(json) as Question[];
      shuffle(arr);
      const header = ["department","glMin","glMax","type","text","options","correct","explanation"];
      const lines: string[] = [header.join(',')];
      for (const q of arr) {
        const options = (q.options ?? []).join('|');
        const row = [q.department, String(q.glMin), String(q.glMax), q.type, q.text, options, q.correct, q.explanation ?? ""];
        lines.push(row.map(escapeCsv).join(','));
      }
      download("questions.csv", lines.join('\n'));
    } else {
      const csv = await exportQuestionsToCSV();
      download("questions.csv", csv);
    }
  };

  // Add built-in dataset import
  const importFinancialDataset = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(financialRegulations8to13);
      setStatus(`Imported ${inserted} Financial Regulations questions (GL 8–13).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };
  const importFinancialDatasetGL1314 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(financialRegulations13to14);
      setStatus(`Imported ${inserted} Financial Regulations questions (GL 13–14).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };
  const importFinancialDatasetGL1516 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(financialRegulations15to16);
      setStatus(`Imported ${inserted} Financial Regulations questions (GL 15–16).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL10 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL10);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 10).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL12 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL12);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 12).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL13 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL13);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 13).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL14 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL14);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 14).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL15 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL15);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 15).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL16 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL16);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 16).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importPSRGL7to9 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(publicServiceRulesGL7to9);
      setStatus(`Imported ${inserted} Public Service Rules questions (GL 7–9).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importEducationGL07 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(educationGL07);
      setStatus(`Imported ${inserted} Education questions (GL 07).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importEducationGL10 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(educationGL10);
      setStatus(`Imported ${inserted} Education questions (GL 10).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importEducationGL12 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(educationGL12);
      setStatus(`Imported ${inserted} Education questions (GL 12).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  // New: Education GL15 import
  const importEducationGL15 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(educationGL15);
      setStatus(`Imported ${inserted} Education questions (GL 15).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importEducationGL16 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(educationGL16);
      setStatus(`Imported ${inserted} Education questions (GL 16).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL7 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(generalKnowledgeCurrentAffairsGL7);
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 7).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL8 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(generalKnowledgeCurrentAffairsGL8);
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 8).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL9 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const inserted = await addQuestions(generalKnowledgeCurrentAffairsGL9);
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 9).`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL10 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const existing = await listQuestions();
      const existingKey = new Set(existing.map((q) => `${q.type}|${q.text.trim().toLowerCase()}`));
      const toInsert = generalKnowledgeCurrentAffairsGL10.filter((q) => !existingKey.has(`${q.type}|${q.text.trim().toLowerCase()}`));
      const inserted = await addQuestions(toInsert);
      const skipped = generalKnowledgeCurrentAffairsGL10.length - inserted;
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 10).${skipped > 0 ? ` Skipped ${skipped} duplicates.` : ''}`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL13 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const existing = await listQuestions();
      const existingKey = new Set(existing.map((q) => `${q.type}|${q.text.trim().toLowerCase()}`));
      const toInsert = generalKnowledgeCurrentAffairsGL13.filter((q) => !existingKey.has(`${q.type}|${q.text.trim().toLowerCase()}`));
      const inserted = await addQuestions(toInsert);
      const skipped = generalKnowledgeCurrentAffairsGL13.length - inserted;
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 13).${skipped > 0 ? ` Skipped ${skipped} duplicates.` : ''}`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL14 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const existing = await listQuestions();
      const existingKey = new Set(existing.map((q) => `${q.type}|${q.text.trim().toLowerCase()}`));
      const toInsert = generalKnowledgeCurrentAffairsGL14.filter((q) => !existingKey.has(`${q.type}|${q.text.trim().toLowerCase()}`));
      const inserted = await addQuestions(toInsert);
      const skipped = generalKnowledgeCurrentAffairsGL14.length - inserted;
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 14).${skipped > 0 ? ` Skipped ${skipped} duplicates.` : ''}`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL15 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const existing = await listQuestions();
      const existingKey = new Set(existing.map((q) => `${q.type}|${q.text.trim().toLowerCase()}`));
      const existingGL15GK = existing.filter((q) => q.department === "GENERAL KNOWLEDGE & CURRENT AFFAIRS" && q.glMin === 15 && q.glMax === 15);
      const remainingNeeded = Math.max(100 - existingGL15GK.length, 0);
      const filtered = generalKnowledgeCurrentAffairsGL15.filter((q) => !existingKey.has(`${q.type}|${q.text.trim().toLowerCase()}`));
      const toInsert = filtered.slice(0, remainingNeeded);
      const inserted = await addQuestions(toInsert);
      const skippedDuplicates = generalKnowledgeCurrentAffairsGL15.length - filtered.length;
      const capped = filtered.length > remainingNeeded ? filtered.length - toInsert.length : 0;
      setStatus(`Imported ${inserted} GL15 General Knowledge questions.${skippedDuplicates > 0 ? ` Skipped ${skippedDuplicates} duplicates.` : ''}${capped > 0 ? ` Capped at 100 total (skipped ${capped} extra).` : ''}`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  const importGeneralKnowledgeGL16 = async () => {
    setBusy(true);
    setErrors([]);
    try {
      const existing = await listQuestions();
      const existingKey = new Set(existing.map((q) => `${q.type}|${q.text.trim().toLowerCase()}`));
      const toInsert = generalKnowledgeCurrentAffairsGL16.filter((q) => !existingKey.has(`${q.type}|${q.text.trim().toLowerCase()}`));
      const inserted = await addQuestions(toInsert);
      const skipped = generalKnowledgeCurrentAffairsGL16.length - inserted;
      setStatus(`Imported ${inserted} General Knowledge & Current Affairs questions (GL 16).${skipped > 0 ? ` Skipped ${skipped} duplicates.` : ''}`);
      await refresh();
    } catch (e: unknown) {
      setStatus("Import failed");
      setErrors([e instanceof Error ? e.message : String(e)]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">Upload Questions</h2>
        <p className="text-sm text-gray-600">Upload a .csv, .json, .docx or .pdf file containing questions. You can drag and drop into the dashed area or use the file picker.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <label className="text-xs text-gray-600">Default Department</label>
            <input value={defaultDept} onChange={(e) => setDefaultDept(e.target.value)} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Default GL Min</label>
            <input type="number" value={defaultGlMin} onChange={(e) => setDefaultGlMin(Number(e.target.value))} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Default GL Max</label>
            <input type="number" value={defaultGlMax} onChange={(e) => setDefaultGlMax(Number(e.target.value))} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Default Type</label>
            <select value={defaultType} onChange={(e) => setDefaultType(e.target.value as Question["type"])} className="mt-1 w-full rounded-md border p-2">
              <option value="MCQ">MCQ</option>
              <option value="TF">True/False</option>
            </select>
          </div>
        </div>
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          className="mt-3 flex h-36 items-center justify-center rounded-md border-2 border-dashed border-gray-300 bg-gray-50"
        >
          <span className="text-gray-500">Drag & drop file here</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <input type="file" accept=".csv,.json,.docx,.pdf" onChange={onInputChange} disabled={busy} className="block w-full max-w-xs cursor-pointer rounded-md border p-2" />
          <button onClick={clearAll} disabled={busy} className="rounded-md bg-red-600 px-3 py-2 text-white hover:bg-red-700">Clear All</button>
          <button onClick={importFinancialDataset} disabled={busy} className="rounded-md bg-green-700 px-3 py-2 text-white hover:bg-green-800">Import Financial Regulations (GL 8–13)</button>
          <button onClick={importFinancialDatasetGL1314} disabled={busy} className="rounded-md bg-green-700 px-3 py-2 text-white hover:bg-green-800">Import Financial Regulations (GL 13–14)</button>
          <button onClick={importFinancialDatasetGL1516} disabled={busy} className="rounded-md bg-green-700 px-3 py-2 text-white hover:bg-green-800">Import Financial Regulations (GL 15–16)</button>
          <button onClick={importPSRGL7to9} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 7–9)</button>
          <button onClick={importPSRGL10} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 10)</button>
<button onClick={importPSRGL12} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 12)</button>
<button onClick={importPSRGL13} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 13)</button>
<button onClick={importPSRGL14} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 14)</button>
<button onClick={importPSRGL15} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 15)</button>
<button onClick={importPSRGL16} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Public Service Rules (GL 16)</button>
          <button onClick={importEducationGL07} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Education (GL 07)</button>
          <button onClick={importEducationGL10} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Education (GL 10)</button>
          <button onClick={importEducationGL12} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Education (GL 12)</button>
          <button onClick={importEducationGL15} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Education (GL 15)</button>
          <button onClick={importEducationGL16} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import Education (GL 16)</button>
              <button onClick={importGeneralKnowledgeGL7} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 7)</button>
              <button onClick={importGeneralKnowledgeGL8} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 8)</button>
              <button onClick={importGeneralKnowledgeGL9} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 9)</button>
              <button onClick={importGeneralKnowledgeGL10} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 10)</button>
              <button onClick={importGeneralKnowledgeGL13} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 13)</button>
              <button onClick={importGeneralKnowledgeGL14} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 14)</button>
              <button onClick={importGeneralKnowledgeGL15} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 15)</button>
              <button onClick={importGeneralKnowledgeGL16} disabled={busy} className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800">Import General Knowledge & Current Affairs (GL 16)</button>
        </div>
        <p className="mt-2 text-sm text-gray-600">CSV headers supported: <code className="font-mono">department, glMin, glMax, type, text, options, correct, explanation</code>. Options can be pipe- or comma-separated.</p>
        <p className="mt-1 text-sm text-gray-600">DOCX/PDF expected format: blocks like <code>Q: ...</code>, options <code>A) ... B) ... C) ... D) ...</code>, followed by <code>Answer: A</code> and optional <code>Explanation: ...</code>. If not present, defaults above are applied.</p>
        {status && <p className="mt-2 text-sm font-medium text-gray-700">{status}</p>}
        {errors.length > 0 && (
          <div className="mt-2 rounded-md bg-yellow-50 p-3 text-sm text-yellow-800">
            <p className="font-semibold">Import warnings:</p>
            <ul className="list-disc pl-5">
              {errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">Add Question Manually</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-gray-600">Department</label>
            <input value={manual.department} onChange={(e) => setManual({ ...manual, department: e.target.value })} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Grade Level Min</label>
            <input type="number" value={manual.glMin} onChange={(e) => setManual({ ...manual, glMin: Number(e.target.value) })} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Grade Level Max</label>
            <input type="number" value={manual.glMax} onChange={(e) => setManual({ ...manual, glMax: Number(e.target.value) })} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Type</label>
            <select value={manual.type} onChange={(e) => setManual({ ...manual, type: e.target.value as Question["type"] })} className="mt-1 w-full rounded-md border p-2">
              <option value="MCQ">MCQ</option>
              <option value="TF">True/False</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-gray-600">Question Text</label>
            <textarea value={manual.text} onChange={(e) => setManual({ ...manual, text: e.target.value })} className="mt-1 w-full rounded-md border p-2" rows={3} />
          </div>
          {manual.type === "MCQ" && (
            <div className="md:col-span-2 grid grid-cols-2 gap-3">
              {manual.options.map((opt, idx) => (
                <div key={idx}>
                  <label className="text-xs text-gray-600">Option {String.fromCharCode(65 + idx)}</label>
                  <input value={opt} onChange={(e) => {
                    const arr = manual.options.slice();
                    arr[idx] = e.target.value;
                    setManual({ ...manual, options: arr });
                  }} className="mt-1 w-full rounded-md border p-2" />
                </div>
              ))}
            </div>
          )}
          <div>
            <label className="text-xs text-gray-600">Correct Answer {manual.type === "MCQ" ? "(A/B/C/D or exact text)" : "(True/False)"}</label>
            <input value={manual.correct} onChange={(e) => setManual({ ...manual, correct: e.target.value })} className="mt-1 w-full rounded-md border p-2" />
          </div>
          <div>
            <label className="text-xs text-gray-600">Explanation (optional)</label>
            <input value={manual.explanation} onChange={(e) => setManual({ ...manual, explanation: e.target.value })} className="mt-1 w-full rounded-md border p-2" />
          </div>
        </div>
        <div className="mt-3">
          <button onClick={addManual} disabled={busy} className="rounded-md bg-blue-600 px-3 py-2 text-white hover:bg-blue-700">Add Question</button>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">Bulk Export</h2>
        <div className="mt-2 flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={exportRandomize} onChange={(e) => setExportRandomize(e.target.checked)} /> Randomize order</label>
          <button onClick={exportJSON} disabled={busy} className="rounded-md bg-gray-800 px-3 py-2 text-white hover:bg-gray-900">Export JSON</button>
          <button onClick={exportCSV} disabled={busy} className="rounded-md bg-gray-800 px-3 py-2 text-white hover:bg-gray-900">Export CSV</button>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">Summary</h2>
        <div className="mt-2 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="rounded-md bg-gray-50 p-3">
            <div className="text-sm text-gray-500">Total</div>
            <div className="text-2xl font-bold">{total}</div>
          </div>
          {Object.entries(deptCounts).map(([dept, count]) => (
            <div key={dept} className="rounded-md bg-gray-50 p-3">
              <div className="text-sm text-gray-500">{dept}</div>
              <div className="text-xl font-semibold">{count}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">GL Counts by Department</h2>
        <div className="mt-2 overflow-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left text-gray-600">Department</th>
                {Array.from({ length: 10 }, (_, i) => 7 + i).map((gl) => (
                  <th key={gl} className="px-2 py-1 text-left text-gray-600">GL {gl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.keys(deptGlCounts).length === 0 ? (
                <tr><td className="px-2 py-2 text-gray-500" colSpan={11}>No questions yet</td></tr>
              ) : (
                Object.entries(deptGlCounts).map(([dept, gls]) => (
                  <tr key={dept}>
                    <td className="px-2 py-1 font-medium">{dept}</td>
                    {Array.from({ length: 10 }, (_, i) => 7 + i).map((gl) => (
                      <td key={gl} className="px-2 py-1">{gls[gl] ?? 0}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold">Recent Questions</h2>
        <div className="mt-2 space-y-3">
          {sample.length === 0 && <p className="text-sm text-gray-500">No questions yet</p>}
          {sample.map((q) => (
            <div key={q.id ?? `${q.text}-${q.department}`} className="rounded-md border p-3">
              <div className="text-sm text-gray-500">{q.department} • GL {q.glMin}-{q.glMax} • {q.type}</div>
              <div className="mt-1 font-medium">{q.text}</div>
              {q.options?.length ? (
                <ul className="mt-2 list-decimal pl-5 text-sm text-gray-700">
                  {q.options.map((opt, idx) => (
                    <li key={idx} className={opt === q.correct ? "font-semibold" : undefined}>{opt}</li>
                  ))}
                </ul>
              ) : q.correct ? (
                <p className="mt-2 text-sm text-gray-700">Answer: {q.correct}</p>
              ) : null}
              {q.explanation && <p className="mt-2 text-sm text-gray-600">{q.explanation}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}