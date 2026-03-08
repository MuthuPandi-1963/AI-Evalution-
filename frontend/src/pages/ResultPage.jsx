import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Eye, FileText, Code2, Download, ExternalLink,
  ChevronLeft, Sparkles, Loader2, CheckCircle2,
  AlertTriangle, Star, TrendingUp, MessageSquare,
  BookOpen, Target, Award, BarChart3, ArrowLeft,
} from "lucide-react";

// ─── API config ───────────────────────────────────────────────────────────────
const API_BASE    = import.meta.env.VITE_API_URL     || "http://localhost:8080";
const API_KEY     = import.meta.env.VITE_API_KEY     || "hfdh464ygfsg4r5654g";
const EVAL_API    = import.meta.env.VITE_EVAL_API_URL || `${API_BASE}/evaluate`;

// ─── Evaluate API call ────────────────────────────────────────────────────────
//  Sends the OCR JSON to /evaluate and expects back a score object.
//  Expected response shape:
//  {
//    totalScore: 82,
//    maxScore: 100,
//    grade: "A",
//    feedback: "...",
//    breakdown: [
//      { category: "Content Accuracy", score: 18, max: 20, comment: "..." },
//      { category: "Completeness",     score: 16, max: 20, comment: "..." },
//      ...
//    ],
//    suggestions: ["...", "..."]
//  }
// ─────────────────────────────────────────────────────────────────────────────
// What we send  →  EvaluateRequest (evaluate.py):
//   subject   : "Physics"
//   fileName  : "notes.jpg"
//   markdown  : markdown_full from /ocr   (stored as ocrResult.markdown)
//   model     : "gemini-2.5-flash"
//
// What we get back  →  EvaluateResponse:
//   totalScore, maxScore, grade, feedback, breakdown[], suggestions[]
// ─────────────────────────────────────────────────────────────────────────────
async function evaluateOCR(ocrResult) {
  const payload = {
    subject:  ocrResult.subject  || "General",
    fileName: ocrResult.fileName || "notes",
    markdown: ocrResult.markdown || "",   // normalised from markdown_full in UploadModal
    model:    ocrResult.model    || "gemini-2.5-flash",
  };

  if (!payload.markdown.trim()) {
    throw new Error("No extracted text to evaluate. OCR may have returned empty content.");
  }

  const res = await fetch(EVAL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json())?.detail || msg; } catch {}
    throw new Error(`${res.status}: ${msg}`);
  }

  return res.json();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TABS = [
  { id: "rendered", label: "Preview",  Icon: Eye      },
  { id: "markdown", label: "Markdown", Icon: FileText  },
  { id: "raw",      label: "HTML",     Icon: Code2     },
];

function gradeColor(grade) {
  if (!grade) return "#6b7280";
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "#059669";
  if (g.startsWith("B")) return "#2563eb";
  if (g.startsWith("C")) return "#d97706";
  return "#dc2626";
}

function ScoreRing({ score, max, size = 100, strokeWidth = 7, color = "#2563eb" }) {
  const R      = (size - strokeWidth * 2) / 2;
  const CIRC   = 2 * Math.PI * R;
  const pct    = max > 0 ? score / max : 0;
  const offset = CIRC * (1 - pct);

  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="#f3f4f6" strokeWidth={strokeWidth} />
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={CIRC} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)" }}
        />
      </svg>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: size * 0.2, fontWeight: 900, color: "#111827", lineHeight: 1 }}>{score}</div>
        <div style={{ fontSize: size * 0.1, color: "#9ca3af", lineHeight: 1.4 }}>/ {max}</div>
      </div>
    </div>
  );
}

function BreakdownBar({ category, score, max, comment, color }) {
  const pct = max > 0 ? (score / max) * 100 : 0;
  return (
    <div style={{ padding: "14px 16px", background: "#f9fafb", borderRadius: 12, border: "1px solid #e5e7eb" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{category}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>
          {score} <span style={{ fontSize: 11, fontWeight: 400, color: "#9ca3af" }}>/ {max}</span>
        </span>
      </div>
      <div style={{ height: 6, background: "#e5e7eb", borderRadius: 3, overflow: "hidden", marginBottom: 8 }}>
        <div style={{
          height: "100%", width: `${pct}%`, background: color,
          borderRadius: 3, transition: "width 1s cubic-bezier(0.4,0,0.2,1)",
        }} />
      </div>
      {comment && (
        <div style={{ fontSize: 11, color: "#6b7280", lineHeight: 1.5 }}>{comment}</div>
      )}
    </div>
  );
}

// ─── Main ResultPage ──────────────────────────────────────────────────────────
export default function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const ocrResult = location.state?.ocrResult;

  const [mode,       setMode]       = useState("rendered");
  const [evalState,  setEvalState]  = useState("idle"); // idle | loading | done | error
  const [evalResult, setEvalResult] = useState(null);
  const [evalError,  setEvalError]  = useState("");

  // Guard: if navigated directly without state, go home
  if (!ocrResult) {
    return (
      <div style={{ minHeight: "100vh", background: "#f9fafb", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: "#374151" }}>No result data found.</div>
        <button onClick={() => navigate("/")} style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: "#2563eb", color: "white", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          Go Home
        </button>
      </div>
    );
  }

  const downloadHTML = () => {
    const blob = new Blob([ocrResult.html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (ocrResult.fileName || "note").replace(/\.[^.]+$/, "") + "_extracted.html";
    a.click();
  };

  const handleEvaluate = async () => {
    setEvalState("loading");
    setEvalError("");
    try {
      const result = await evaluateOCR(ocrResult);
      setEvalResult(result);
      setEvalState("done");
      // Smooth scroll to score section
      setTimeout(() => {
        document.getElementById("score-section")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setEvalError(err.message || "Evaluation failed");
      setEvalState("error");
    }
  };

  const barColor = (score, max) => {
    const p = max > 0 ? score / max : 0;
    if (p >= 0.8) return "#059669";
    if (p >= 0.6) return "#2563eb";
    if (p >= 0.4) return "#d97706";
    return "#dc2626";
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", fontFamily: "system-ui,-apple-system,'Segoe UI',sans-serif" }}>

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div style={{
        background: "white", borderBottom: "1px solid #e5e7eb",
        padding: "16px 24px", display: "flex", alignItems: "center",
        justifyContent: "space-between", flexWrap: "wrap", gap: 12,
        position: "sticky", top: 0, zIndex: 10,
        backdropFilter: "blur(12px)", background: "rgba(255,255,255,0.95)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button onClick={() => navigate("/")} style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 12px", borderRadius: 9, border: "1px solid #e5e7eb",
            background: "white", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer",
          }}>
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>
              {ocrResult.fileName || "Extracted Note"}
            </div>
            <div style={{ fontSize: 11, color: "#9ca3af" }}>
              {ocrResult.subject} · Model: {ocrResult.model}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={() => { const b = new Blob([ocrResult.html], { type: "text/html" }); window.open(URL.createObjectURL(b), "_blank"); }}
            style={{ padding: "7px 10px", borderRadius: 9, border: "1px solid #e5e7eb", background: "white", cursor: "pointer", display: "flex" }}>
            <ExternalLink size={14} color="#6b7280" />
          </button>
          <button onClick={downloadHTML} style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 14px", borderRadius: 9, border: "1px solid #e5e7eb",
            background: "white", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer",
          }}>
            <Download size={13} /> Download HTML
          </button>

          {/* ── EVALUATE NOW BUTTON ───────────────────────────────────────── */}
          {evalState !== "done" && (
            <button
              onClick={handleEvaluate}
              disabled={evalState === "loading"}
              style={{
                display: "flex", alignItems: "center", gap: 7,
                padding: "8px 20px", borderRadius: 9, border: "none",
                background: evalState === "loading"
                  ? "#e5e7eb"
                  : "linear-gradient(135deg,#2563eb,#7c3aed)",
                fontSize: 13, fontWeight: 700,
                color: evalState === "loading" ? "#9ca3af" : "white",
                cursor: evalState === "loading" ? "not-allowed" : "pointer",
                boxShadow: evalState === "loading" ? "none" : "0 2px 12px rgba(37,99,235,0.3)",
                transition: "opacity 0.15s",
              }}
              onMouseEnter={e => { if (evalState !== "loading") e.currentTarget.style.opacity = "0.9"; }}
              onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
              {evalState === "loading"
                ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Evaluating…</>
                : <><Sparkles size={14} /> Evaluate Now</>
              }
            </button>
          )}

          {evalState === "done" && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 9, background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
              <CheckCircle2 size={14} color="#059669" />
              <span style={{ fontSize: 13, fontWeight: 700, color: "#059669" }}>
                {evalResult.grade} · {evalResult.totalScore}/{evalResult.maxScore}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 24px", display: "flex", gap: 24, alignItems: "flex-start" }}>

        {/* ── Left: OCR viewer ─────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0, borderRadius: 16, overflow: "hidden", border: "1px solid #e5e7eb", background: "white", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, padding: "12px 16px", borderBottom: "1px solid #e5e7eb", background: "white" }}>
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setMode(id)} style={{
                display: "flex", alignItems: "center", gap: 5,
                padding: "7px 14px", borderRadius: 8, border: "none",
                background: mode === id ? "#eff6ff" : "transparent",
                fontSize: 12, fontWeight: 600,
                color: mode === id ? "#2563eb" : "#6b7280",
                cursor: "pointer", transition: "all 0.15s",
              }}>
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ height: "calc(100vh - 220px)", overflow: "hidden" }}>
            {mode === "rendered" && (
              <iframe srcDoc={ocrResult.html} style={{ width: "100%", height: "100%", border: "none", background: "white" }} title="Rendered" sandbox="allow-scripts" />
            )}
            {mode === "markdown" && (
              <pre style={{ height: "100%", overflowY: "auto", padding: 20, fontSize: 12, color: "#374151", lineHeight: 1.75, whiteSpace: "pre-wrap", background: "#fafafa", margin: 0 }}>
                {ocrResult.markdown}
              </pre>
            )}
            {mode === "raw" && (
              <pre style={{ height: "100%", overflowY: "auto", padding: 20, fontSize: 11, color: "#059669", lineHeight: 1.75, whiteSpace: "pre-wrap", background: "#fafafa", margin: 0 }}>
                {ocrResult.html}
              </pre>
            )}
          </div>
        </div>

        {/* ── Right: Evaluate panel ─────────────────────────────────────── */}
        <div style={{ width: 360, flexShrink: 0, display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Idle prompt card */}
          {evalState === "idle" && (
            <div style={{
              padding: 24, borderRadius: 16, background: "white",
              border: "1px solid #e5e7eb", boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
              textAlign: "center",
            }}>
              <div style={{ padding: 16, borderRadius: 20, background: "linear-gradient(135deg,#dbeafe,#ede9fe)", display: "inline-flex", marginBottom: 16 }}>
                <Sparkles size={28} color="#2563eb" />
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#111827", marginBottom: 8 }}>
                Ready to Evaluate?
              </div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.65, marginBottom: 20 }}>
                Click <strong>Evaluate Now</strong> in the top bar to get a detailed score, grade, and personalized feedback for your notes.
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { Icon: BarChart3,  text: "Content accuracy score" },
                  { Icon: BookOpen,   text: "Completeness check"      },
                  { Icon: MessageSquare, text: "Detailed AI feedback"  },
                  { Icon: Target,     text: "Improvement suggestions" },
                ].map(({ Icon, text }) => (
                  <div key={text} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", background: "#f9fafb", borderRadius: 9, border: "1px solid #f3f4f6" }}>
                    <Icon size={15} color="#2563eb" />
                    <span style={{ fontSize: 12, color: "#374151", fontWeight: 500 }}>{text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Loading */}
          {evalState === "loading" && (
            <div style={{ padding: 32, borderRadius: 16, background: "white", border: "1px solid #e5e7eb", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <div style={{ position: "relative", width: 64, height: 64 }}>
                <svg style={{ position: "absolute", inset: 0, width: 64, height: 64, transform: "rotate(-90deg)" }}>
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#e5e7eb" strokeWidth="4" />
                  <circle cx="32" cy="32" r="26" fill="none" stroke="#2563eb" strokeWidth="4"
                    strokeDasharray="163" strokeDashoffset="40"
                    strokeLinecap="round" style={{ animation: "spin 1.5s linear infinite" }} />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Sparkles size={20} color="#2563eb" />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>Evaluating notes…</div>
                <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>AI is scoring your {ocrResult.subject} notes</div>
              </div>
              {["Analyzing content accuracy", "Checking completeness", "Generating feedback"].map((step, i) => (
                <div key={step} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#6b7280" }}>
                  <Loader2 size={12} color="#2563eb" style={{ animation: `spin ${1 + i * 0.3}s linear infinite` }} />
                  {step}
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {evalState === "error" && (
            <div style={{ padding: 24, borderRadius: 16, background: "white", border: "1px solid #fecaca", textAlign: "center" }}>
              <AlertTriangle size={28} color="#dc2626" style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: "#dc2626", marginBottom: 6 }}>Evaluation failed</div>
              <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 16 }}>{evalError}</div>
              <button onClick={handleEvaluate} style={{ padding: "9px 20px", borderRadius: 9, border: "none", background: "#2563eb", color: "white", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                Retry
              </button>
            </div>
          )}

          {/* ── SCORE RESULT ──────────────────────────────────────────────── */}
          {evalState === "done" && evalResult && (
            <div id="score-section" style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* Score card */}
              <div style={{ padding: 24, borderRadius: 16, background: "white", border: "1px solid #e5e7eb", boxShadow: "0 2px 12px rgba(0,0,0,0.05)", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Overall Score
                </div>
                <ScoreRing
                  score={evalResult.totalScore}
                  max={evalResult.maxScore}
                  size={120}
                  strokeWidth={9}
                  color={barColor(evalResult.totalScore, evalResult.maxScore)}
                />
                {/* Grade badge */}
                <div style={{
                  padding: "6px 20px", borderRadius: 100,
                  background: `${gradeColor(evalResult.grade)}18`,
                  border: `1.5px solid ${gradeColor(evalResult.grade)}44`,
                  fontSize: 20, fontWeight: 900,
                  color: gradeColor(evalResult.grade),
                  letterSpacing: "0.05em",
                }}>
                  Grade {evalResult.grade}
                </div>

                {/* Overall feedback */}
                {evalResult.feedback && (
                  <div style={{ padding: "12px 16px", background: "#f9fafb", borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 12, color: "#4b5563", lineHeight: 1.65, textAlign: "center" }}>
                    {evalResult.feedback}
                  </div>
                )}
              </div>

              {/* Breakdown */}
              {evalResult.breakdown?.length > 0 && (
                <div style={{ padding: 20, borderRadius: 16, background: "white", border: "1px solid #e5e7eb", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", marginBottom: 14, display: "flex", alignItems: "center", gap: 7 }}>
                    <BarChart3 size={15} color="#2563eb" /> Score Breakdown
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {evalResult.breakdown.map((b) => (
                      <BreakdownBar
                        key={b.category}
                        category={b.category}
                        score={b.score}
                        max={b.max}
                        comment={b.comment}
                        color={barColor(b.score, b.max)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {evalResult.suggestions?.length > 0 && (
                <div style={{ padding: 20, borderRadius: 16, background: "white", border: "1px solid #e5e7eb", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", marginBottom: 14, display: "flex", alignItems: "center", gap: 7 }}>
                    <TrendingUp size={15} color="#2563eb" /> Improvement Suggestions
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {evalResult.suggestions.map((s, i) => (
                      <div key={i} style={{ display: "flex", gap: 10, padding: "10px 12px", background: "#f0f9ff", borderRadius: 9, border: "1px solid #bae6fd" }}>
                        <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 10, fontWeight: 700, color: "white" }}>
                          {i + 1}
                        </div>
                        <span style={{ fontSize: 12, color: "#0c4a6e", lineHeight: 1.6 }}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Re-evaluate */}
              <button onClick={handleEvaluate} style={{
                width: "100%", padding: "11px 0", borderRadius: 10,
                border: "1px solid #e5e7eb", background: "white",
                fontSize: 13, fontWeight: 600, color: "#6b7280", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              }}>
                <Sparkles size={13} color="#9ca3af" /> Re-evaluate
              </button>

            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );
}
