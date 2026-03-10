import { useState, useEffect, useCallback } from "react";
import {
  Brain, Users, FileText, BarChart3, TrendingUp,
  Search, Filter, ChevronDown, ChevronRight, Eye,
  Award, BookOpen, Clock, Download, RefreshCw,
  AlertCircle, CheckCircle, XCircle, Star,
  GraduationCap, Building2, Phone, Mail,
  Hash, Calendar, ChevronUp, Loader2,
  Shield, LogOut, Bell, MoreVertical,
  ArrowUpRight, ArrowDownRight, Minus,
  X, SlidersHorizontal,
} from "lucide-react";

// ── API config ────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const API_KEY  = import.meta.env.VITE_API_KEY  || "hfdh464ygfsg4r5654g";

const headers = { "x-api-key": API_KEY, "Content-Type": "application/json" };

async function apiFetch(path) {
  const res = await fetch(`${API_BASE}${path}`, { headers });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.json();
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function gradeColor(grade = "") {
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return { bg: "#052e16", border: "#166534", text: "#4ade80" };
  if (g.startsWith("B")) return { bg: "#0c1a4e", border: "#1e3a8a", text: "#60a5fa" };
  if (g.startsWith("C")) return { bg: "#2d1b00", border: "#92400e", text: "#fbbf24" };
  return { bg: "#2d0a0a", border: "#7f1d1d", text: "#f87171" };
}

function scoreColor(pct) {
  if (pct >= 80) return "#4ade80";
  if (pct >= 60) return "#60a5fa";
  if (pct >= 40) return "#fbbf24";
  return "#f87171";
}

function initials(first = "", last = "") {
  return `${first[0] || ""}${last[0] || ""}`.toUpperCase();
}

function avatarGradient(id = 0) {
  const pairs = [
    ["#6366f1", "#8b5cf6"], ["#0ea5e9", "#6366f1"], ["#10b981", "#0ea5e9"],
    ["#f59e0b", "#ef4444"], ["#ec4899", "#8b5cf6"], ["#14b8a6", "#6366f1"],
  ];
  return pairs[id % pairs.length];
}

function timeAgo(iso) {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ── Mini bar ──────────────────────────────────────────────────────────────────
function ScoreBar({ score, max, color }) {
  const pct = max > 0 ? (score / max) * 100 : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 5, background: "#1e293b", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)" }} />
      </div>
      <span style={{ fontSize: 11, color: "#64748b", minWidth: 28, textAlign: "right" }}>{score}</span>
    </div>
  );
}

// ── Ring ──────────────────────────────────────────────────────────────────────
function Ring({ score, max, size = 64, stroke = 6, color }) {
  const R = (size - stroke * 2) / 2;
  const C = 2 * Math.PI * R;
  const pct = max > 0 ? score / max : 0;
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg style={{ position: "absolute", transform: "rotate(-90deg)" }} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="#1e293b" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s ease" }} />
      </svg>
      <span style={{ fontSize: size * 0.18, fontWeight: 800, color: "#f1f5f9" }}>{score}</span>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, color, trend }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16,
      padding: "20px 22px", display: "flex", flexDirection: "column", gap: 12,
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, borderRadius: "50%", background: `${color}10` }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={18} color={color} />
        </div>
        {trend !== undefined && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700,
            color: trend > 0 ? "#4ade80" : trend < 0 ? "#f87171" : "#64748b" }}>
            {trend > 0 ? <ArrowUpRight size={12} /> : trend < 0 ? <ArrowDownRight size={12} /> : <Minus size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <div style={{ fontSize: 26, fontWeight: 900, color: "#f1f5f9", letterSpacing: "-0.03em", lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: color, marginTop: 3, fontWeight: 600 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ── Student detail drawer ─────────────────────────────────────────────────────
function StudentDrawer({ student, evaluations, onClose }) {
  if (!student) return null;
  const [c1, c2] = avatarGradient(student.id);
  const avgScore = evaluations.length
    ? Math.round(evaluations.reduce((a, e) => a + e.total_score, 0) / evaluations.length)
    : 0;
  const best = evaluations.length ? Math.max(...evaluations.map(e => e.total_score)) : 0;

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)", zIndex: 40 }} />
      {/* Panel */}
      <div style={{
        position: "fixed", right: 0, top: 0, bottom: 0, width: 520,
        background: "#0a0f1e", borderLeft: "1px solid #1e293b",
        zIndex: 50, overflowY: "auto", display: "flex", flexDirection: "column",
        animation: "slideIn 0.25s cubic-bezier(0.4,0,0.2,1)",
      }}>
        {/* Header */}
        <div style={{ padding: "24px 28px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: `linear-gradient(135deg,${c1},${c2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, color: "white", flexShrink: 0 }}>
              {initials(student.first_name, student.last_name)}
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#f1f5f9" }}>{student.first_name} {student.last_name}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>Student ID #{student.id}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid #1e293b", background: "#0f172a", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={15} color="#64748b" />
          </button>
        </div>

        <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Quick stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { label: "Evaluations", value: evaluations.length, color: "#6366f1" },
              { label: "Avg Score", value: `${avgScore}%`, color: "#10b981" },
              { label: "Best Score", value: best, color: "#f59e0b" },
            ].map(s => (
              <div key={s.label} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, padding: "14px 12px", textAlign: "center" }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Personal info */}
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "18px 20px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}>Personal Details</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { Icon: Mail,         label: "Email",   value: student.email },
                { Icon: Phone,        label: "Phone",   value: student.phone || "—" },
                { Icon: Building2,    label: "College", value: student.college || "—" },
                { Icon: GraduationCap,label: "Degree",  value: student.degree || "—" },
                { Icon: Calendar,     label: "Year",    value: student.year_of_study || "—" },
                { Icon: Hash,         label: "Roll No", value: student.roll_number || "—" },
              ].map(({ Icon, label, value }) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={13} color="#6366f1" />
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
                    <div style={{ fontSize: 13, color: "#e2e8f0", fontWeight: 500 }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Subjects */}
          {student.subjects?.length > 0 && (
            <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "18px 20px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Enrolled Subjects</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {student.subjects.map(s => (
                  <span key={s} style={{ padding: "5px 12px", borderRadius: 100, background: "#1e293b", border: "1px solid #334155", fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Evaluation history */}
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Evaluation History</div>
            {evaluations.length === 0 ? (
              <div style={{ padding: 24, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, textAlign: "center", color: "#475569", fontSize: 13 }}>
                No evaluations yet
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {evaluations.map(ev => {
                  const gc = gradeColor(ev.grade);
                  const pct = Math.round((ev.total_score / ev.max_score) * 100);
                  const c = scoreColor(pct);
                  return (
                    <div key={ev.id} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "16px 18px" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>{ev.subject}</div>
                          <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{ev.filename} · {timeAgo(ev.created_at)}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Ring score={ev.total_score} max={ev.max_score} size={48} stroke={5} color={c} />
                          <div style={{ padding: "3px 10px", borderRadius: 100, background: gc.bg, border: `1px solid ${gc.border}`, fontSize: 12, fontWeight: 800, color: gc.text }}>
                            {ev.grade}
                          </div>
                        </div>
                      </div>
                      {ev.feedback && (
                        <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.6, padding: "10px 12px", background: "#0a0f1e", borderRadius: 8, marginBottom: 10 }}>
                          {ev.feedback.length > 140 ? ev.feedback.slice(0, 140) + "…" : ev.feedback}
                        </div>
                      )}
                      {ev.breakdown?.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {ev.breakdown.map(b => (
                            <div key={b.category}>
                              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                                <span style={{ fontSize: 10, color: "#475569" }}>{b.category}</span>
                                <span style={{ fontSize: 10, color: "#64748b" }}>{b.score}/{b.max_score}</span>
                              </div>
                              <ScoreBar score={b.score} max={b.max_score} color={scoreColor((b.score / b.max_score) * 100)} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main Admin Page ───────────────────────────────────────────────────────────
export default function AdminPage() {
  const [students,    setStudents]    = useState([]);
  const [evaluations, setEvaluations] = useState([]);   // all evals (for stats)
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [search,      setSearch]      = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [gradeFilter,   setGradeFilter]   = useState("All");
  const [sortBy,      setSortBy]      = useState("created_at");   // created_at | score | name
  const [sortDir,     setSortDir]     = useState("desc");
  const [activeTab,   setActiveTab]   = useState("students");     // students | evaluations
  const [selected,    setSelected]    = useState(null);           // student for drawer
  const [selectedEvs, setSelectedEvs] = useState([]);             // evals for drawer
  const [loadingDrawer, setLoadingDrawer] = useState(false);
  const [refreshing,  setRefreshing]  = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const [studs, evs] = await Promise.all([
        apiFetch("/api/students?limit=200"),
        apiFetch("/api/evaluations?limit=200"),
      ]);
      setStudents(studs);
      setEvaluations(evs);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openDrawer = async (student) => {
    setSelected(student);
    setLoadingDrawer(true);
    try {
      const evs = await apiFetch(`/api/evaluations?student_id=${student.id}&limit=50`);
      setSelectedEvs(evs);
    } catch { setSelectedEvs([]); }
    finally { setLoadingDrawer(false); }
  };

  // ── Derived stats ──────────────────────────────────────────────────────────
  const totalStudents = students.length;
  const totalEvals    = evaluations.length;
  const avgScore      = evaluations.length
    ? Math.round(evaluations.reduce((a, e) => a + e.total_score, 0) / evaluations.length)
    : 0;
  const activeToday   = evaluations.filter(e => {
    const d = new Date(e.created_at);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  }).length;

  const allSubjects = ["All", ...new Set(evaluations.map(e => e.subject))].sort();
  const allGrades   = ["All", "A+", "A", "B+", "B", "C", "D"];

  // ── Student table rows ─────────────────────────────────────────────────────
  const studentsWithStats = students.map(s => {
    const evs = evaluations.filter(e => e.student_id === s.id);
    const avg  = evs.length ? Math.round(evs.reduce((a, e) => a + e.total_score, 0) / evs.length) : null;
    const last = evs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
    return { ...s, _evCount: evs.length, _avgScore: avg, _lastEval: last?.created_at };
  });

  const filteredStudents = studentsWithStats
    .filter(s => {
      const q = search.toLowerCase();
      return !q || `${s.first_name} ${s.last_name} ${s.email} ${s.college || ""} ${s.roll_number || ""}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name")       cmp = a.first_name.localeCompare(b.first_name);
      if (sortBy === "score")      cmp = (a._avgScore ?? -1) - (b._avgScore ?? -1);
      if (sortBy === "created_at") cmp = new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === "evals")      cmp = a._evCount - b._evCount;
      return sortDir === "desc" ? -cmp : cmp;
    });

  // ── Eval table rows ────────────────────────────────────────────────────────
  const filteredEvals = evaluations
    .filter(e => {
      const q = search.toLowerCase();
      const student = students.find(s => s.id === e.student_id);
      const name = student ? `${student.first_name} ${student.last_name}` : "";
      const matchSearch = !q || `${name} ${e.subject} ${e.filename} ${e.grade}`.toLowerCase().includes(q);
      const matchSubject = subjectFilter === "All" || e.subject === subjectFilter;
      const matchGrade   = gradeFilter   === "All" || e.grade   === gradeFilter;
      return matchSearch && matchSubject && matchGrade;
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const SortBtn = ({ field, label }) => (
    <button onClick={() => { if (sortBy === field) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortBy(field); setSortDir("desc"); } }}
      style={{ display: "flex", alignItems: "center", gap: 4, background: "none", border: "none", cursor: "pointer",
        color: sortBy === field ? "#6366f1" : "#475569", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
      {label}
      {sortBy === field ? (sortDir === "desc" ? <ChevronDown size={11} /> : <ChevronUp size={11} />) : null}
    </button>
  );

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 20 }}>
        <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Brain size={26} color="white" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Loader2 size={18} color="#6366f1" style={{ animation: "spin 1s linear infinite" }} />
          <span style={{ fontSize: 14, color: "#64748b" }}>Loading admin data…</span>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <AlertCircle size={40} color="#f87171" />
        <div style={{ fontSize: 15, color: "#f87171", fontWeight: 700 }}>Failed to load data</div>
        <div style={{ fontSize: 13, color: "#475569", maxWidth: 360, textAlign: "center" }}>{error}</div>
        <button onClick={() => load()} style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: "#6366f1", color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
          Retry
        </button>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#e2e8f0", fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif" }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <div style={{
        position: "fixed", left: 0, top: 0, bottom: 0, width: 220,
        background: "#0a0f1e", borderRight: "1px solid #1e293b",
        display: "flex", flexDirection: "column", zIndex: 30,
      }}>
        {/* Logo */}
        <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid #1e293b" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Brain size={18} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#f1f5f9" }}>EduAI<span style={{ color: "#6366f1" }}>.eval</span></div>
              <div style={{ fontSize: 10, color: "#334155", fontWeight: 600, letterSpacing: "0.08em" }}>ADMIN PANEL</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: "16px 12px", flex: 1 }}>
          {[
            { id: "students",    Icon: Users,    label: "Students"    },
            { id: "evaluations", Icon: BarChart3, label: "Evaluations" },
          ].map(({ id, Icon, label }) => (
            <button key={id} onClick={() => setActiveTab(id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 10, border: "none",
              background: activeTab === id ? "#1e1b4b" : "transparent",
              color: activeTab === id ? "#818cf8" : "#475569",
              fontSize: 13, fontWeight: 600, cursor: "pointer",
              marginBottom: 4, transition: "all 0.15s",
              borderLeft: activeTab === id ? "3px solid #6366f1" : "3px solid transparent",
            }}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        {/* Admin badge */}
        <div style={{ padding: "16px 20px", borderTop: "1px solid #1e293b" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Shield size={14} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0" }}>Admin</div>
              <div style={{ fontSize: 10, color: "#334155" }}>Full access</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div style={{ marginLeft: 220, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* Top bar */}
        <div style={{
          position: "sticky", top: 0, zIndex: 20,
          background: "rgba(3,7,18,0.92)", backdropFilter: "blur(16px)",
          borderBottom: "1px solid #1e293b", padding: "0 28px",
          height: 60, display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div>
            <span style={{ fontSize: 16, fontWeight: 800, color: "#f1f5f9" }}>
              {activeTab === "students" ? "Student Registry" : "Evaluation Records"}
            </span>
            <span style={{ fontSize: 12, color: "#334155", marginLeft: 10 }}>
              {activeTab === "students" ? `${filteredStudents.length} students` : `${filteredEvals.length} records`}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => load(true)} disabled={refreshing} style={{
              width: 34, height: 34, borderRadius: 9, border: "1px solid #1e293b",
              background: "#0f172a", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <RefreshCw size={14} color={refreshing ? "#6366f1" : "#475569"} style={{ animation: refreshing ? "spin 1s linear infinite" : "none" }} />
            </button>
          </div>
        </div>

        <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 24 }}>

          {/* ── Stat cards ───────────────────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            <StatCard icon={Users}     label="Total Students"    value={totalStudents} color="#6366f1" trend={12} sub={`${students.filter(s => {const d=new Date(s.created_at);return d>new Date(Date.now()-7*86400000);}).length} this week`} />
            <StatCard icon={FileText}  label="Total Evaluations" value={totalEvals}    color="#10b981" trend={8}  sub={`${activeToday} today`} />
            <StatCard icon={BarChart3} label="Average Score"     value={`${avgScore}%`} color="#f59e0b" sub="across all evaluations" />
            <StatCard icon={Award}     label="Top Grade (A+)"    value={evaluations.filter(e => e.grade === "A+").length} color="#ec4899" sub="of all evaluations" />
          </div>

          {/* ── Search + filters ─────────────────────────────────────────── */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            {/* Search */}
            <div style={{ flex: 1, minWidth: 240, position: "relative" }}>
              <Search size={14} color="#475569" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)" }} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${activeTab}…`}
                style={{
                  width: "100%", padding: "10px 14px 10px 36px", borderRadius: 10,
                  border: "1px solid #1e293b", background: "#0f172a",
                  fontSize: 13, color: "#e2e8f0", outline: "none",
                  fontFamily: "inherit", boxSizing: "border-box",
                }} />
            </div>

            {activeTab === "evaluations" && (
              <>
                {/* Subject filter */}
                <div style={{ position: "relative" }}>
                  <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
                    style={{ padding: "10px 32px 10px 14px", borderRadius: 10, border: "1px solid #1e293b",
                      background: "#0f172a", color: subjectFilter !== "All" ? "#818cf8" : "#475569",
                      fontSize: 12, fontWeight: 600, cursor: "pointer", appearance: "none", outline: "none", fontFamily: "inherit" }}>
                    {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <ChevronDown size={12} color="#475569" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                </div>

                {/* Grade filter */}
                <div style={{ position: "relative" }}>
                  <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)}
                    style={{ padding: "10px 32px 10px 14px", borderRadius: 10, border: "1px solid #1e293b",
                      background: "#0f172a", color: gradeFilter !== "All" ? "#818cf8" : "#475569",
                      fontSize: 12, fontWeight: 600, cursor: "pointer", appearance: "none", outline: "none", fontFamily: "inherit" }}>
                    {allGrades.map(g => <option key={g} value={g}>Grade: {g}</option>)}
                  </select>
                  <ChevronDown size={12} color="#475569" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                </div>
              </>
            )}

            {activeTab === "students" && (
              <div style={{ display: "flex", gap: 8 }}>
                {[
                  { field: "name",       label: "Name"    },
                  { field: "score",      label: "Score"   },
                  { field: "evals",      label: "Evals"   },
                  { field: "created_at", label: "Joined"  },
                ].map(s => (
                  <button key={s.field} onClick={() => { if (sortBy === s.field) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortBy(s.field); setSortDir("desc"); } }}
                    style={{
                      padding: "8px 14px", borderRadius: 9, border: "1px solid #1e293b",
                      background: sortBy === s.field ? "#1e1b4b" : "#0f172a",
                      color: sortBy === s.field ? "#818cf8" : "#475569",
                      fontSize: 12, fontWeight: 600, cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 5,
                    }}>
                    {s.label}
                    {sortBy === s.field && (sortDir === "desc" ? <ChevronDown size={11} /> : <ChevronUp size={11} />)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── STUDENTS TAB ─────────────────────────────────────────────── */}
          {activeTab === "students" && (
            <div style={{ background: "#0a0f1e", border: "1px solid #1e293b", borderRadius: 16, overflow: "hidden" }}>
              {/* Table header */}
              <div style={{
                display: "grid", gridTemplateColumns: "2.5fr 2fr 1.5fr 1fr 1fr 1fr 80px",
                padding: "12px 20px", borderBottom: "1px solid #1e293b",
                background: "#0f172a",
              }}>
                {["Student", "College / Degree", "Subjects", "Evaluations", "Avg Score", "Joined", ""].map((h, i) => (
                  <div key={i} style={{ fontSize: 10, fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</div>
                ))}
              </div>

              {filteredStudents.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#334155", fontSize: 13 }}>No students found</div>
              ) : (
                filteredStudents.map((s, idx) => {
                  const [c1, c2] = avatarGradient(s.id);
                  const pct = s._avgScore;
                  return (
                    <div key={s.id} onClick={() => openDrawer(s)} style={{
                      display: "grid", gridTemplateColumns: "2.5fr 2fr 1.5fr 1fr 1fr 1fr 80px",
                      padding: "16px 20px", borderBottom: "1px solid #0f172a",
                      cursor: "pointer", transition: "background 0.15s",
                      animation: `fadeRow 0.3s ease ${idx * 0.03}s both`,
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = "#0f172a"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>

                      {/* Name */}
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg,${c1},${c2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "white", flexShrink: 0 }}>
                          {initials(s.first_name, s.last_name)}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>{s.first_name} {s.last_name}</div>
                          <div style={{ fontSize: 11, color: "#475569" }}>{s.email}</div>
                        </div>
                      </div>

                      {/* College */}
                      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                        <div style={{ fontSize: 12, color: "#94a3b8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.college || "—"}</div>
                        <div style={{ fontSize: 11, color: "#334155" }}>{s.degree || "—"} · {s.year_of_study || "—"}</div>
                      </div>

                      {/* Subjects */}
                      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                        {(s.subjects || []).slice(0, 2).map(sub => (
                          <span key={sub} style={{ padding: "2px 8px", borderRadius: 100, background: "#1e293b", fontSize: 10, color: "#64748b" }}>{sub}</span>
                        ))}
                        {(s.subjects || []).length > 2 && (
                          <span style={{ fontSize: 10, color: "#334155" }}>+{s.subjects.length - 2}</span>
                        )}
                      </div>

                      {/* Eval count */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 28, height: 28, borderRadius: 8, background: s._evCount > 0 ? "#1e1b4b" : "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <FileText size={13} color={s._evCount > 0 ? "#818cf8" : "#334155"} />
                          </div>
                          <span style={{ fontSize: 14, fontWeight: 800, color: s._evCount > 0 ? "#e2e8f0" : "#334155" }}>{s._evCount}</span>
                        </div>
                      </div>

                      {/* Avg score */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        {pct !== null ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: scoreColor(pct) }} />
                            <span style={{ fontSize: 14, fontWeight: 800, color: scoreColor(pct) }}>{pct}%</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: "#334155" }}>—</span>
                        )}
                      </div>

                      {/* Joined */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span style={{ fontSize: 11, color: "#475569" }}>{timeAgo(s.created_at)}</span>
                      </div>

                      {/* Action */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                        <div style={{ width: 28, height: 28, borderRadius: 8, border: "1px solid #1e293b", background: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <ChevronRight size={13} color="#475569" />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ── EVALUATIONS TAB ──────────────────────────────────────────── */}
          {activeTab === "evaluations" && (
            <div style={{ background: "#0a0f1e", border: "1px solid #1e293b", borderRadius: 16, overflow: "hidden" }}>
              {/* Table header */}
              <div style={{
                display: "grid", gridTemplateColumns: "2fr 1.5fr 1.2fr 1fr 1fr 1.5fr 1fr",
                padding: "12px 20px", borderBottom: "1px solid #1e293b", background: "#0f172a",
              }}>
                {["Student", "Subject / File", "Score", "Grade", "Breakdown", "Feedback", "When"].map((h, i) => (
                  <div key={i} style={{ fontSize: 10, fontWeight: 700, color: "#334155", textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</div>
                ))}
              </div>

              {filteredEvals.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#334155", fontSize: 13 }}>No evaluations found</div>
              ) : (
                filteredEvals.map((ev, idx) => {
                  const student = students.find(s => s.id === ev.student_id);
                  const [c1, c2] = avatarGradient(ev.student_id || 0);
                  const pct = Math.round((ev.total_score / ev.max_score) * 100);
                  const gc  = gradeColor(ev.grade);
                  const c   = scoreColor(pct);
                  return (
                    <div key={ev.id} onClick={() => student && openDrawer(student)} style={{
                      display: "grid", gridTemplateColumns: "2fr 1.5fr 1.2fr 1fr 1fr 1.5fr 1fr",
                      padding: "16px 20px", borderBottom: "1px solid #0f172a",
                      cursor: student ? "pointer" : "default", transition: "background 0.15s",
                      animation: `fadeRow 0.3s ease ${idx * 0.02}s both`,
                    }}
                      onMouseEnter={e => { if (student) e.currentTarget.style.background = "#0f172a"; }}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>

                      {/* Student */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 9, background: `linear-gradient(135deg,${c1},${c2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "white", flexShrink: 0 }}>
                          {student ? initials(student.first_name, student.last_name) : "?"}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0" }}>
                            {student ? `${student.first_name} ${student.last_name}` : `Student #${ev.student_id}`}
                          </div>
                          <div style={{ fontSize: 10, color: "#334155" }}>{student?.roll_number || `ID #${ev.student_id || "—"}`}</div>
                        </div>
                      </div>

                      {/* Subject */}
                      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>{ev.subject}</div>
                        <div style={{ fontSize: 10, color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ev.filename}</div>
                      </div>

                      {/* Score */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Ring score={ev.total_score} max={ev.max_score} size={44} stroke={4} color={c} />
                        <span style={{ fontSize: 11, color: "#475569" }}>{pct}%</span>
                      </div>

                      {/* Grade badge */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <div style={{ padding: "4px 12px", borderRadius: 100, background: gc.bg, border: `1px solid ${gc.border}`, fontSize: 13, fontWeight: 900, color: gc.text }}>
                          {ev.grade}
                        </div>
                      </div>

                      {/* Mini breakdown */}
                      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 3 }}>
                        {(ev.breakdown || []).slice(0, 3).map(b => (
                          <ScoreBar key={b.category} score={b.score} max={b.max_score} color={scoreColor((b.score / b.max_score) * 100)} />
                        ))}
                        {(ev.breakdown || []).length === 0 && <span style={{ fontSize: 10, color: "#334155" }}>—</span>}
                      </div>

                      {/* Feedback snippet */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span style={{ fontSize: 11, color: "#475569", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                          {ev.feedback || "—"}
                        </span>
                      </div>

                      {/* Time */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span style={{ fontSize: 11, color: "#334155" }}>{timeAgo(ev.created_at)}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ── Subject breakdown chart ───────────────────────────────────── */}
          {activeTab === "evaluations" && evaluations.length > 0 && (() => {
            const bySubject = {};
            evaluations.forEach(e => {
              if (!bySubject[e.subject]) bySubject[e.subject] = { total: 0, count: 0 };
              bySubject[e.subject].total += e.total_score;
              bySubject[e.subject].count++;
            });
            const rows = Object.entries(bySubject)
              .map(([subj, d]) => ({ subj, avg: Math.round(d.total / d.count), count: d.count }))
              .sort((a, b) => b.avg - a.avg);
            return (
              <div style={{ background: "#0a0f1e", border: "1px solid #1e293b", borderRadius: 16, padding: "22px 24px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 18 }}>
                  Average Score by Subject
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {rows.map(({ subj, avg, count }) => (
                    <div key={subj} style={{ display: "grid", gridTemplateColumns: "140px 1fr 60px 40px", alignItems: "center", gap: 14 }}>
                      <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>{subj}</span>
                      <div style={{ height: 8, background: "#1e293b", borderRadius: 4, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${avg}%`, background: `linear-gradient(90deg, ${scoreColor(avg)}, ${scoreColor(avg)}aa)`, borderRadius: 4, transition: "width 1s ease" }} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 800, color: scoreColor(avg), textAlign: "right" }}>{avg}%</span>
                      <span style={{ fontSize: 10, color: "#334155", textAlign: "right" }}>{count}x</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

        </div>
      </div>

      {/* Drawer */}
      {selected && (
        <StudentDrawer
          student={selected}
          evaluations={loadingDrawer ? [] : selectedEvs}
          onClose={() => { setSelected(null); setSelectedEvs([]); }}
        />
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes fadeRow { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        ::-webkit-scrollbar       { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: #0a0f1e; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
        select option { background: #0f172a; }
      `}</style>
    </div>
  );
}