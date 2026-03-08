import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  X, Upload, FileText, AlertCircle, Check,
  Cpu, Layers, CheckCircle2,
} from "lucide-react";

// ─── API config ───────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const API_KEY  = import.meta.env.VITE_API_KEY  || "hfdh464ygfsg4r5654g";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/tiff", "application/pdf"];
const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "English", "Geography", "History", "Economics"];

// ─── XHR upload returning real progress ───────────────────────────────────────
function uploadForOCR(file, onUploadProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onUploadProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)); }
        catch { reject(new Error("Invalid JSON from server")); }
      } else {
        let detail = xhr.statusText;
        try { detail = JSON.parse(xhr.responseText)?.detail || detail; } catch {}
        reject(new Error(`${xhr.status}: ${detail}`));
      }
    });
    xhr.addEventListener("error", () => reject(new Error("Network error")));
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));
    xhr.open("POST", `${API_BASE}/ocr`);
    xhr.setRequestHeader("x-api-key", API_KEY);
    xhr.send(form);
  });
}

// ─── 3-Step Progress ──────────────────────────────────────────────────────────
const STEPS = [
  { id: "upload",  label: "Uploading",  sub: "Sending to server",            Icon: Upload, color: "#2563eb" },
  { id: "parsing", label: "Parsing",    sub: "OCR pass · Text extraction",   Icon: Cpu,    color: "#7c3aed" },
  { id: "extract", label: "Extracting", sub: "Diagrams · LaTeX · Structure", Icon: Layers, color: "#059669" },
];
const EXTRACT_DURATION = 900;

function ThreeStepProgress({ uploadPct, apiDone, onAllDone }) {
  const [cur, setCur]   = useState(0);
  const [pct, setPct]   = useState(0);
  const [done, setDone] = useState([]);
  const rafRef   = useRef(null);
  const stateRef = useRef({ cur: 0, done: [] });

  const animateFixed = useCallback((stepIdx, duration, onFinish) => {
    stateRef.current.cur = stepIdx;
    setCur(stepIdx); setPct(0);
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(((now - t0) / duration) * 100, 100);
      setPct(p);
      if (p < 100) { rafRef.current = requestAnimationFrame(tick); }
      else {
        const next = [...stateRef.current.done, STEPS[stepIdx].id];
        stateRef.current.done = next; setDone([...next]);
        onFinish?.();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Step 0 — mirrors real XHR bytes
  useEffect(() => {
    if (stateRef.current.cur !== 0) return;
    setPct(uploadPct);
    if (uploadPct >= 100) {
      cancelAnimationFrame(rafRef.current);
      const next = [...stateRef.current.done, "upload"];
      stateRef.current.done = next; setDone([...next]);
      stateRef.current.cur = 1; setCur(1); setPct(0);
    }
  }, [uploadPct]);

  // Step 1 — looping indeterminate while API is pending
  useEffect(() => {
    if (stateRef.current.cur !== 1) return;
    let loopStart = performance.now();
    const LOOP = 2200;
    const tick = (now) => {
      const raw = ((now - loopStart) % LOOP) / LOOP;
      const p = 80 * (raw < 0.5 ? 2 * raw * raw : -1 + (4 - 2 * raw) * raw);
      setPct(p);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [cur]);

  // Step 1 → Step 2 when API resolves
  useEffect(() => {
    if (!apiDone || stateRef.current.cur !== 1) return;
    cancelAnimationFrame(rafRef.current);
    setPct(100);
    const snap = [...stateRef.current.done, "parsing"];
    stateRef.current.done = snap; setDone([...snap]);
    setTimeout(() => {
      animateFixed(2, EXTRACT_DURATION, () => setTimeout(() => onAllDone?.(), 200));
    }, 120);
  }, [apiDone]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const R = 22, CIRC = 2 * Math.PI * R;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, padding: "24px 0" }}>
      {/* Step row */}
      <div style={{ display: "flex", alignItems: "center" }}>
        {STEPS.map((step, i) => {
          const isDone   = done.includes(step.id);
          const isActive = cur === i && !isDone;
          const { Icon, color } = step;
          return (
            <div key={step.id} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, width: 100 }}>
                <div style={{ position: "relative", width: 52, height: 52, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg style={{ position: "absolute", inset: 0, width: 52, height: 52, transform: "rotate(-90deg)" }}>
                    <circle cx="26" cy="26" r={R} fill="none" stroke="#e5e7eb" strokeWidth="2.5" />
                    {(isActive || isDone) && (
                      <circle cx="26" cy="26" r={R} fill="none" stroke={color} strokeWidth="2.5"
                        strokeDasharray={CIRC}
                        strokeDashoffset={CIRC * (1 - (isDone ? 1 : pct / 100))}
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                  <div style={{
                    width: 38, height: 38, borderRadius: "50%",
                    background: isDone ? `${color}15` : isActive ? `${color}10` : "#f9fafb",
                    border: `1.5px solid ${isDone || isActive ? color + "55" : "#e5e7eb"}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "all 0.3s",
                  }}>
                    {isDone
                      ? <Check size={15} color={color} strokeWidth={2.5} />
                      : <Icon size={14} color={isActive ? color : "#9ca3af"}
                          style={isActive && i !== 2 ? { animation: "spin 1.5s linear infinite" } : {}} />
                    }
                  </div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: isDone ? color : isActive ? color : "#9ca3af", letterSpacing: "0.04em" }}>{step.label}</div>
                  <div style={{ fontSize: 9, color: isActive ? "#6b7280" : "#d1d5db", marginTop: 2, maxWidth: 88, textAlign: "center", lineHeight: 1.35 }}>{step.sub}</div>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{
                  width: 36, height: 2, margin: "-20px 0 0",
                  background: done.includes(step.id)
                    ? `linear-gradient(90deg, ${step.color}, ${STEPS[i + 1].color})`
                    : "#e5e7eb",
                  borderRadius: 1, transition: "background 0.5s",
                }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Progress detail bar */}
      {cur < STEPS.length && !done.includes(STEPS[STEPS.length - 1].id) && (
        <div style={{
          width: "100%", maxWidth: 300, padding: "12px 16px",
          background: "white", border: `1px solid ${STEPS[cur].color}33`,
          borderRadius: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: STEPS[cur].color }}>{STEPS[cur].label}…</span>
            <span style={{ fontSize: 10, color: "#9ca3af" }}>{cur === 1 ? "server processing" : `${Math.round(pct)}%`}</span>
          </div>
          <div style={{ height: 4, background: "#f3f4f6", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: STEPS[cur].color, borderRadius: 2, transition: cur === 2 ? "width 0.05s linear" : "none" }} />
          </div>
        </div>
      )}

      {done.length === STEPS.length && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "#059669", animation: "fadeUp 0.4s ease" }}>
          <CheckCircle2 size={15} color="#059669" /> Extraction complete!
        </div>
      )}

      <style>{`
        @keyframes spin   { to { transform:rotate(360deg); } }
        @keyframes fadeUp { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}

// ─── Main UploadModal ─────────────────────────────────────────────────────────
export default function UploadModal({ isOpen, onClose }) {
  const navigate = useNavigate();

  const [dragging, setDragging]   = useState(false);
  const [files, setFiles]         = useState([]);
  const [subject, setSubject]     = useState("");
  const [phase, setPhase]         = useState("idle"); // idle | processing | done | error
  const [ocrResult, setOcrResult] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [errMsg, setErrMsg]       = useState("");

  // internal progress for ThreeStepProgress
  const [uploadPct, setUploadPct] = useState(0);
  const [apiDone, setApiDone]     = useState(false);

  const reset = () => {
    setFiles([]); setSubject(""); setPhase("idle");
    setOcrResult(null); setFileError(null); setErrMsg("");
    setUploadPct(0); setApiDone(false);
  };
  const close = () => { reset(); onClose(); };

  const addFiles = (incoming) => {
    const valid = incoming.filter(f => ACCEPTED.includes(f.type));
    if (valid.length < incoming.length) {
      setFileError("Only PNG, JPG, WebP, TIFF, PDF allowed");
      setTimeout(() => setFileError(null), 3000);
    }
    setFiles(prev => [...prev, ...valid].slice(0, 5));
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, []);

  const handleInput = (e) => {
    addFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const startEval = async () => {
    if (!subject || !files.length) return;
    setPhase("processing");
    setUploadPct(0); setApiDone(false);

    try {
      const result = await uploadForOCR(files[0], (pct) => setUploadPct(pct));
      setApiDone(true);
      // Wait for step-2 animation to finish before transitioning
      await new Promise(r => setTimeout(r, EXTRACT_DURATION + 400));
      // Backend returns: { filename, model, page_count, pages, markdown_full, html }
      // Normalise into a flat shape for ResultPage + evaluate API
      setOcrResult({
        // fields the viewer needs
        html:       result.html,
        markdown:   result.markdown_full,   // ← backend key is markdown_full
        model:      result.model,
        page_count: result.page_count,
        pages:      result.pages,           // full page breakdown if needed
        // fields the evaluate API needs
        subject,
        fileName:   result.filename ?? files[0].name,
      });
      setPhase("done");
    } catch (err) {
      setErrMsg(err.message || "Upload failed");
      setPhase("error");
    }
  };

  // When phase=done, after brief delay navigate to /result with state
  const goToResult = () => {
    close();
    navigate("/result", { state: { ocrResult } });
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 1000,
        background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>

      <div style={{
        width: "100%", maxWidth: 520, background: "white", borderRadius: 20,
        boxShadow: "0 24px 64px rgba(0,0,0,0.15)",
        maxHeight: "92vh", overflowY: "auto",
        animation: "modalIn 0.25s cubic-bezier(0.34,1.56,0.64,1)",
      }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px 16px", borderBottom: "1px solid #f3f4f6" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ padding: 8, borderRadius: 10, background: "linear-gradient(135deg,#2563eb,#7c3aed)" }}>
              <Upload size={16} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>Upload Handwritten Notes</div>
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 1 }}>Supports PDF, JPG, PNG · Max 5 files</div>
            </div>
          </div>
          <button onClick={close} style={{ padding: 6, borderRadius: 8, border: "none", background: "#f3f4f6", cursor: "pointer", display: "flex" }}>
            <X size={15} color="#6b7280" />
          </button>
        </div>

        <div style={{ padding: "20px 24px" }}>

          {/* ── FORM ── */}
          {phase === "idle" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Subject */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 10 }}>Select Subject *</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6 }}>
                  {SUBJECTS.map(s => (
                    <button key={s} onClick={() => setSubject(s)} style={{
                      padding: "7px 4px", borderRadius: 8, fontSize: 10, fontWeight: 600, cursor: "pointer",
                      border: subject === s ? "2px solid #2563eb" : "1px solid #e5e7eb",
                      background: subject === s ? "#dbeafe" : "white",
                      color: subject === s ? "#2563eb" : "#4b5563",
                      transition: "all 0.15s",
                    }}>{s}</button>
                  ))}
                </div>
              </div>

              {/* Drop zone */}
              <label
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
                  padding: 28, border: `2px dashed ${dragging ? "#2563eb" : "#d1d5db"}`,
                  borderRadius: 14, background: dragging ? "#dbeafe" : "#f9fafb",
                  cursor: "pointer", transition: "all 0.2s",
                }}>
                <input type="file" multiple accept={ACCEPTED.join(",")} style={{ display: "none" }} onChange={handleInput} />
                <div style={{ padding: 14, borderRadius: 14, background: dragging ? "#dbeafe" : "white", border: "1px solid #e5e7eb" }}>
                  <Upload size={24} color={dragging ? "#2563eb" : "#9ca3af"} strokeWidth={1.5} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>
                    {dragging ? "Drop to upload" : "Drag & drop files here"}
                  </div>
                  <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 3 }}>
                    or <span style={{ color: "#2563eb", textDecoration: "underline" }}>browse files</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", justifyContent: "center" }}>
                  {["PNG", "JPG", "WebP", "TIFF", "PDF"].map(ext => (
                    <span key={ext} style={{ fontSize: 9, padding: "2px 8px", background: "white", border: "1px solid #e5e7eb", borderRadius: 100, color: "#6b7280" }}>{ext}</span>
                  ))}
                </div>
              </label>

              {fileError && (
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11, color: "#dc2626", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "9px 12px" }}>
                  <AlertCircle size={13} /> {fileError}
                </div>
              )}

              {/* File list */}
              {files.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>Selected ({files.length}/5)</div>
                  {files.map((f, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "#f9fafb", borderRadius: 10, border: "1px solid #e5e7eb" }}>
                      <FileText size={16} color={f.type === "application/pdf" ? "#dc2626" : "#2563eb"} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "#1f2937", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
                        <div style={{ fontSize: 10, color: "#9ca3af" }}>{(f.size / 1024).toFixed(0)} KB</div>
                      </div>
                      <button onClick={() => setFiles(p => p.filter((_, j) => j !== i))} style={{ padding: 4, border: "none", background: "transparent", cursor: "pointer" }}>
                        <X size={13} color="#9ca3af" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={close} style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "1px solid #e5e7eb", background: "white", fontSize: 13, fontWeight: 600, color: "#4b5563", cursor: "pointer" }}>
                  Cancel
                </button>
                <button onClick={startEval} disabled={!subject || !files.length} style={{
                  flex: 1, padding: "11px 0", borderRadius: 10, border: "none",
                  background: (!subject || !files.length) ? "#e5e7eb" : "linear-gradient(135deg,#2563eb,#7c3aed)",
                  fontSize: 13, fontWeight: 700,
                  color: (!subject || !files.length) ? "#9ca3af" : "white",
                  cursor: (!subject || !files.length) ? "not-allowed" : "pointer",
                }}>
                  Start Evaluation →
                </button>
              </div>
            </div>
          )}

          {/* ── PROCESSING ── */}
          {phase === "processing" && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "8px 0 12px" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#111827", marginBottom: 2 }}>Analyzing your notes…</div>
              <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 4 }}>Running 2-pass Gemini OCR</div>
              <ThreeStepProgress uploadPct={uploadPct} apiDone={apiDone} onAllDone={() => {}} />
            </div>
          )}

          {/* ── DONE ── */}
          {phase === "done" && ocrResult && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12 }}>
                <div style={{ padding: 8, borderRadius: 10, background: "#059669" }}>
                  <CheckCircle2 size={16} color="white" />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#166534" }}>OCR Extraction Complete!</div>
                  <div style={{ fontSize: 11, color: "#4ade80" }}>Model: {ocrResult.model} · Subject: {ocrResult.subject}</div>
                </div>
              </div>

              <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid #e5e7eb", height: 220 }}>
                <iframe srcDoc={ocrResult.html} style={{ width: "100%", height: "100%", border: "none" }} title="Preview" sandbox="allow-scripts" />
              </div>

              <button onClick={goToResult} style={{
                width: "100%", padding: "13px 0", borderRadius: 11, border: "none",
                background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                boxShadow: "0 4px 16px rgba(37,99,235,0.3)",
                transition: "opacity 0.15s",
              }}
                onMouseEnter={e => e.currentTarget.style.opacity = "0.9"}
                onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
                View Full Result & Evaluate Now →
              </button>
            </div>
          )}

          {/* ── ERROR ── */}
          {phase === "error" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "center", padding: "24px 0", textAlign: "center" }}>
              <div style={{ padding: 20, borderRadius: 20, background: "#fef2f2", border: "1px solid #fecaca" }}>
                <AlertCircle size={28} color="#dc2626" strokeWidth={1.5} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#dc2626" }}>Extraction failed</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>{errMsg}</div>
              </div>
              <button onClick={reset} style={{ padding: "10px 24px", borderRadius: 10, border: "1px solid #e5e7eb", background: "white", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer" }}>
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes modalIn { from{opacity:0;transform:scale(0.93) translateY(14px)} to{opacity:1;transform:scale(1) translateY(0)} }`}</style>
    </div>
  );
}
