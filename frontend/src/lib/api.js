// api.js — single source of truth for all API calls

import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const API_KEY  = import.meta.env.VITE_API_KEY  || "hfdh464ygfsg4r5654g";

// ── Axios instance ────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE,
  headers: { "x-api-key": API_KEY },
});

// ─────────────────────────────────────────────────────────────────────────────
// Auth helpers  (stored in sessionStorage — no Redux needed)
// ─────────────────────────────────────────────────────────────────────────────

export function saveSession(student) {
  sessionStorage.setItem("student", JSON.stringify(student));
}

export function getSession() {
  try {
    const raw = sessionStorage.getItem("student");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem("student");
}

// ─────────────────────────────────────────────────────────────────────────────
// Student  →  POST /api/students/register
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Register a new student.
 * Maps the camelCase form state → snake_case API body.
 * Saves the returned student object to sessionStorage so every
 * subsequent call can attach student_id automatically.
 *
 * @param {object} form  — shape from SignupPage state
 * @returns {Promise<object>}  student record from DB
 */
export async function registerStudent(form) {
  const body = {
    first_name:    form.firstName,
    last_name:     form.lastName,
    email:         form.email,
    phone:         form.phone     || undefined,
    college:       form.college   || undefined,
    degree:        form.degree    || undefined,
    year_of_study: form.year      || undefined,
    roll_number:   form.rollNumber|| undefined,
    subjects:      form.subjects  || [],
  };

  const { data } = await api.post("/api/students/register", body);
  saveSession(data);   // ← persist so ocr/evaluate can read it
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// OCR  →  POST /ocr
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upload a file for OCR extraction.
 * Automatically attaches student_id from session if available.
 *
 * @param {File}     file
 * @param {Function} onProgress  — called with 0–100
 * @returns {Promise<OCRResult>}
 */
export async function uploadForOCR(file, onProgress) {
  const form = new FormData();
  form.append("file", file);

  const student = getSession();
  const url = student?.id
    ? `/ocr?student_id=${student.id}`
    : "/ocr";

  const { data } = await api.post(url, form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => {
      if (e.total) onProgress?.(Math.round((e.loaded / e.total) * 100));
    },
  });

  return data;   // shape: { filename, model, page_count, pages, markdown_full, html, ocr_session_id }
}

// ─────────────────────────────────────────────────────────────────────────────
// Evaluate  →  POST /evaluate
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Run AI evaluation on an OCR result.
 * Automatically injects student_id + ocr_session_id for DB linkage.
 *
 * @param {object} ocrResult  — returned by uploadForOCR / stored in ResultPage state
 * @returns {Promise<EvalResult>}
 */
export async function evaluateNotes(ocrResult) {
  const student = getSession();

  const payload = {
    subject:        ocrResult.subject  || "General",
    fileName:       ocrResult.fileName || ocrResult.filename || "notes",
    markdown:       ocrResult.markdown || ocrResult.markdown_full || "",
    model:          ocrResult.model    || "gemini-2.5-flash",
    // DB linkage — backend uses these to persist the result
    student_id:     student?.id             ?? null,
    ocr_session_id: ocrResult.ocr_session_id ?? null,
  };

  if (!payload.markdown.trim()) {
    throw new Error("No extracted text to evaluate. OCR may have returned empty content.");
  }

  const { data } = await api.post("/evaluate", payload);
  return data;
  // shape: { totalScore, maxScore, grade, feedback, breakdown[], suggestions[], evaluation_id }
}

// ─────────────────────────────────────────────────────────────────────────────
// Student history  →  GET /api/evaluations?student_id=…
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchEvaluationHistory({ studentId, subject, skip = 0, limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (studentId) params.set("student_id", studentId);
  if (subject)   params.set("subject",    subject);
  params.set("skip",  skip);
  params.set("limit", limit);

  const { data } = await api.get(`/api/evaluations?${params}`);
  return data;
}

export async function fetchStudentStats(studentId) {
  const { data } = await api.get(`/api/students/${studentId}/stats`);
  return data;
}

export async function fetchStudent(studentId) {
  const { data } = await api.get(`/api/students/${studentId}`);
  return data;
}