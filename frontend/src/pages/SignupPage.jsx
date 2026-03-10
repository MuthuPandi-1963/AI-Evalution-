import { useState } from "react";
import {
  Brain, User, Mail, Phone, BookOpen, GraduationCap,
  Hash, ChevronRight, CheckCircle, Eye, EyeOff,
  Sparkles, ArrowRight, Lock, Building2, Calendar, Loader2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { registerStudent } from "../lib/api";   // ← single source of truth


const SUBJECTS = [
  "Mathematics", "Physics", "Chemistry", "Biology",
  "Computer Science", "English", "History", "Economics",
  "Statistics", "Accountancy",
];
const YEARS   = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];
const DEGREES = ["B.Tech / B.E.", "B.Sc", "B.Com", "B.A.", "BCA", "MBA", "M.Tech", "M.Sc", "Other"];
const STEPS   = ["Personal Info", "Academic Details", "Subjects & Password"];

function ProgressBar({ step }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 40 }}>
      {STEPS.map((label, i) => {
        const done = i < step, active = i === step;
        return (
          <div key={label} style={{ display: "flex", alignItems: "center", flex: i < STEPS.length - 1 ? 1 : "none" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: done ? "linear-gradient(135deg,#2563eb,#7c3aed)" : active ? "white" : "#f3f4f6",
                border: active ? "2.5px solid #2563eb" : done ? "none" : "2px solid #e5e7eb",
                boxShadow: active ? "0 0 0 4px rgba(37,99,235,0.12)" : "none",
                transition: "all 0.3s",
              }}>
                {done ? <CheckCircle size={16} color="white" />
                  : <span style={{ fontSize: 13, fontWeight: 700, color: active ? "#2563eb" : "#9ca3af" }}>{i + 1}</span>}
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, whiteSpace: "nowrap",
                color: active ? "#2563eb" : done ? "#6b7280" : "#9ca3af" }}>{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 2, margin: "0 8px", marginBottom: 22,
                background: done ? "linear-gradient(90deg,#2563eb,#7c3aed)" : "#e5e7eb",
                transition: "background 0.4s",
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function InputField({ icon: Icon, label, type = "text", value, onChange, placeholder, error, suffix, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{label}</label>
      <div style={{
        display: "flex", alignItems: "center",
        border: `1.5px solid ${error ? "#ef4444" : focused ? "#2563eb" : "#e5e7eb"}`,
        borderRadius: 11, background: disabled ? "#f9fafb" : "white", padding: "0 14px",
        transition: "border-color 0.2s, box-shadow 0.2s",
        boxShadow: focused ? "0 0 0 3px rgba(37,99,235,0.1)" : "none",
      }}>
        <Icon size={16} color={focused ? "#2563eb" : "#9ca3af"} style={{ flexShrink: 0 }} />
        <input type={type} value={value} onChange={onChange} placeholder={placeholder}
          disabled={disabled} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ flex: 1, border: "none", outline: "none", padding: "12px 10px",
            fontSize: 14, color: "#111827", background: "transparent", fontFamily: "inherit" }} />
        {suffix}
      </div>
      {error && <span style={{ fontSize: 12, color: "#ef4444" }}>{error}</span>}
    </div>
  );
}

function SelectField({ icon: Icon, label, value, onChange, options, placeholder, error, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>{label}</label>
      <div style={{
        display: "flex", alignItems: "center",
        border: `1.5px solid ${error ? "#ef4444" : focused ? "#2563eb" : "#e5e7eb"}`,
        borderRadius: 11, background: disabled ? "#f9fafb" : "white", padding: "0 14px",
        transition: "border-color 0.2s, box-shadow 0.2s",
        boxShadow: focused ? "0 0 0 3px rgba(37,99,235,0.1)" : "none",
      }}>
        <Icon size={16} color={focused ? "#2563eb" : "#9ca3af"} style={{ flexShrink: 0 }} />
        <select value={value} onChange={onChange} disabled={disabled}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ flex: 1, border: "none", outline: "none", padding: "12px 10px",
            fontSize: 14, color: value ? "#111827" : "#9ca3af",
            background: "transparent", fontFamily: "inherit", cursor: "pointer", appearance: "none" }}>
          <option value="" disabled>{placeholder}</option>
          {options.map(o => <option key={o} value={o} style={{ color: "#111827" }}>{o}</option>)}
        </select>
        <ChevronRight size={14} color="#9ca3af" style={{ transform: "rotate(90deg)" }} />
      </div>
      {error && <span style={{ fontSize: 12, color: "#ef4444" }}>{error}</span>}
    </div>
  );
}

function SubjectPicker({ selected, onToggle, disabled }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
        Subjects for Evaluation <span style={{ color: "#9ca3af", fontWeight: 400 }}>(select all that apply)</span>
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {SUBJECTS.map(sub => {
          const active = selected.includes(sub);
          return (
            <button key={sub} onClick={() => !disabled && onToggle(sub)} style={{
              padding: "8px 14px", borderRadius: 100,
              border: `1.5px solid ${active ? "#2563eb" : "#e5e7eb"}`,
              background: active ? "linear-gradient(135deg,#dbeafe,#ede9fe)" : "white",
              fontSize: 12, fontWeight: 600, color: active ? "#2563eb" : "#6b7280",
              cursor: disabled ? "default" : "pointer", transition: "all 0.18s",
              display: "flex", alignItems: "center", gap: 5, opacity: disabled ? 0.6 : 1,
            }}>
              {active && <CheckCircle size={12} color="#2563eb" />}{sub}
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <span style={{ fontSize: 12, color: "#7c3aed", fontWeight: 500 }}>
          {selected.length} subject{selected.length > 1 ? "s" : ""} selected
        </span>
      )}
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div style={{
      padding: "12px 16px", borderRadius: 10, marginBottom: 16,
      background: "#fef2f2", border: "1px solid #fecaca",
      display: "flex", alignItems: "flex-start", gap: 10,
    }}>
      <span style={{ fontSize: 16, lineHeight: 1.4 }}>⚠️</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#dc2626", marginBottom: 2 }}>Registration failed</div>
        <div style={{ fontSize: 12, color: "#991b1b", lineHeight: 1.5 }}>{message}</div>
      </div>
      <button onClick={onDismiss} style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af", fontSize: 18, padding: 0 }}>×</button>
    </div>
  );
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [step, setStep]               = useState(0);
  const [showPass, setShowPass]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [apiError, setApiError]       = useState("");
  const [student, setStudent]         = useState(null);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    college: "", degree: "", year: "", rollNumber: "",
    subjects: [], password: "", confirmPassword: "",
  });
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));
  const toggleSubject = (sub) => setForm(f => ({
    ...f,
    subjects: f.subjects.includes(sub) ? f.subjects.filter(s => s !== sub) : [...f.subjects, sub],
  }));

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.firstName.trim()) e.firstName = "First name is required";
      if (!form.lastName.trim())  e.lastName  = "Last name is required";
      if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email = "Enter a valid email";
      if (!form.phone.match(/^\d{10}$/)) e.phone = "Enter a valid 10-digit phone number";
    }
    if (step === 1) {
      if (!form.college.trim())    e.college    = "College name is required";
      if (!form.degree)            e.degree     = "Please select your degree";
      if (!form.year)              e.year       = "Please select your year";
      if (!form.rollNumber.trim()) e.rollNumber = "Roll number is required";
    }
    if (step === 2) {
      if (form.subjects.length === 0)            e.subjects       = "Select at least one subject";
      if (form.password.length < 8)              e.password       = "Password must be at least 8 characters";
      if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const back = () => { setApiError(""); setStep(s => s - 1); };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    setApiError("");
    try {
      const data = await registerStudent(form);
      setStudent(data);
    } catch (err) {
      if (err?.response?.status === 409) {
        setApiError("This email is already registered. Try signing in instead.");
      } else {
        setApiError(err?.response?.data?.detail || err?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ── Success ───────────────────────────────────────────────────────────────
  if (student) {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#f0f4ff 0%,#f5f3ff 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{
          background: "white", borderRadius: 24, padding: "56px 48px", maxWidth: 480, width: "100%",
          textAlign: "center", boxShadow: "0 20px 60px rgba(37,99,235,0.12)", animation: "fadeUp 0.5s ease",
        }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", margin: "0 auto 20px",
            background: "linear-gradient(135deg,#2563eb,#7c3aed)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 8px 24px rgba(37,99,235,0.35)" }}>
            <CheckCircle size={38} color="white" />
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px",
            borderRadius: 100, background: "#dcfce7", marginBottom: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#16a34a" }}>Student ID #{student.id}</span>
          </div>
          <h2 style={{ fontSize: 26, fontWeight: 900, color: "#111827", marginBottom: 10 }}>
            You're all set, {student.first_name}! 🎉
          </h2>
          <p style={{ fontSize: 15, color: "#6b7280", lineHeight: 1.7, marginBottom: 28 }}>
            Your account is live. Start uploading notes for AI evaluations in{" "}
            <strong>{form.subjects.join(", ")}</strong>.
          </p>
          <button onClick={() => navigate("/")} style={{
            width: "100%", padding: "14px", borderRadius: 12, border: "none",
            background: "linear-gradient(135deg,#2563eb,#7c3aed)",
            fontSize: 15, fontWeight: 700, color: "white", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            boxShadow: "0 4px 20px rgba(37,99,235,0.35)",
          }}>
            Go to Dashboard <ArrowRight size={17} />
          </button>
        </div>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(24px) } to { opacity:1; transform:translateY(0) } }`}</style>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#f0f4ff 0%,#f5f3ff 100%)", display: "flex", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>

      {/* Left panel */}
      <div style={{ width: 420, flexShrink: 0, background: "linear-gradient(160deg,#1e40af 0%,#7c3aed 100%)",
        padding: "56px 48px", display: "flex", flexDirection: "column", justifyContent: "space-between",
        position: "relative", overflow: "hidden" }} className="left-panel">
        <div style={{ position: "absolute", top: -60, right: -60, width: 240, height: 240, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
        <div style={{ position: "absolute", bottom: 80, left: -80, width: 300, height: 300, borderRadius: "50%", background: "rgba(255,255,255,0.04)" }} />
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 64 }}>
            <div style={{ padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)" }}>
              <Brain size={22} color="white" />
            </div>
            <span style={{ fontSize: 18, fontWeight: 800, color: "white" }}>EduAI<span style={{ opacity: 0.75 }}>.eval</span></span>
          </div>
          <h2 style={{ fontSize: 32, fontWeight: 900, color: "white", marginBottom: 14, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
            Start your AI evaluation journey
          </h2>
          <p style={{ fontSize: 15, color: "rgba(255,255,255,0.72)", lineHeight: 1.75, marginBottom: 40 }}>
            Join thousands of students who get instant, accurate evaluations on their handwritten notes.
          </p>
          {[
            { icon: Sparkles, text: "Instant marks & detailed feedback" },
            { icon: BookOpen, text: "10+ subjects supported" },
            { icon: CheckCircle, text: "99% accuracy with AI grading" },
            { icon: GraduationCap, text: "Tailored for Indian college exams" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={15} color="white" />
              </div>
              <span style={{ fontSize: 14, color: "rgba(255,255,255,0.85)", fontWeight: 500 }}>{text}</span>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: 16, padding: "20px 24px", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.15)" }}>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", lineHeight: 1.7, marginBottom: 12, fontStyle: "italic" }}>
            "EduAI.eval helped me identify my weak areas in Physics. My scores went up 18 marks in just 3 weeks!"
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg,#fbbf24,#f59e0b)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "white" }}>P</span>
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "white" }}>Priya Sharma</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>B.Sc 2nd Year, Delhi University</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "48px 40px", overflowY: "auto" }}>
        <div style={{ width: "100%", maxWidth: 520 }}>
          <div style={{ marginBottom: 36 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, background: "#dbeafe", marginBottom: 16 }}>
              <Sparkles size={12} color="#2563eb" />
              <span style={{ fontSize: 12, fontWeight: 600, color: "#2563eb" }}>Free Student Account</span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: "#111827", letterSpacing: "-0.02em", marginBottom: 6 }}>Create your account</h1>
            <p style={{ fontSize: 14, color: "#6b7280" }}>
              Already have an account?{" "}
              <Link to="/signin" style={{ color: "#2563eb", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
            </p>
          </div>

          <ProgressBar step={step} />
          <ErrorBanner message={apiError} onDismiss={() => setApiError("")} />

          {step === 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "fadeIn 0.3s ease" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <InputField icon={User} label="First Name" value={form.firstName} onChange={set("firstName")} placeholder="Rahul" error={errors.firstName} />
                <InputField icon={User} label="Last Name"  value={form.lastName}  onChange={set("lastName")}  placeholder="Sharma" error={errors.lastName} />
              </div>
              <InputField icon={Mail}  label="Email Address" type="email" value={form.email} onChange={set("email")} placeholder="rahul@example.com" error={errors.email} />
              <InputField icon={Phone} label="Phone Number"  type="tel"   value={form.phone} onChange={set("phone")} placeholder="9876543210"     error={errors.phone} />
            </div>
          )}

          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "fadeIn 0.3s ease" }}>
              <InputField icon={Building2}    label="College / University Name" value={form.college} onChange={set("college")} placeholder="Delhi University" error={errors.college} />
              <SelectField icon={GraduationCap} label="Degree Program" value={form.degree} onChange={set("degree")} options={DEGREES} placeholder="Select your degree" error={errors.degree} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <SelectField icon={Calendar} label="Year of Study" value={form.year} onChange={set("year")} options={YEARS} placeholder="Select year" error={errors.year} />
                <InputField  icon={Hash}     label="Roll Number"   value={form.rollNumber} onChange={set("rollNumber")} placeholder="2024CS0042" error={errors.rollNumber} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20, animation: "fadeIn 0.3s ease" }}>
              <SubjectPicker selected={form.subjects} onToggle={toggleSubject} disabled={submitting} />
              {errors.subjects && <span style={{ fontSize: 12, color: "#ef4444", marginTop: -12 }}>{errors.subjects}</span>}
              <div style={{ height: 1, background: "#f3f4f6" }} />
              <InputField icon={Lock} label="Create Password" type={showPass ? "text" : "password"}
                value={form.password} onChange={set("password")} placeholder="Min. 8 characters"
                error={errors.password} disabled={submitting}
                suffix={<button onClick={() => setShowPass(s => !s)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "#9ca3af", display: "flex" }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>} />
              <InputField icon={Lock} label="Confirm Password" type={showConfirm ? "text" : "password"}
                value={form.confirmPassword} onChange={set("confirmPassword")} placeholder="Re-enter password"
                error={errors.confirmPassword} disabled={submitting}
                suffix={<button onClick={() => setShowConfirm(s => !s)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "#9ca3af", display: "flex" }}>
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>} />
              {form.password.length > 0 && (
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {[0, 1, 2, 3].map(i => (
                    <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, transition: "background 0.3s",
                      background: form.password.length >= [4, 6, 8, 11][i] ? ["#ef4444","#f59e0b","#3b82f6","#22c55e"][i] : "#e5e7eb" }} />
                  ))}
                  <span style={{ fontSize: 11, color: "#9ca3af", flexShrink: 0 }}>
                    {form.password.length < 4 ? "Too weak" : form.password.length < 6 ? "Weak" : form.password.length < 8 ? "Good" : "Strong"}
                  </span>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
            {step > 0 && (
              <button onClick={back} disabled={submitting} style={{
                flex: 1, padding: "14px", borderRadius: 12, border: "1.5px solid #e5e7eb",
                background: "white", fontSize: 14, fontWeight: 600, color: "#374151",
                cursor: "pointer", opacity: submitting ? 0.5 : 1,
              }}>Back</button>
            )}
            <button onClick={step === 2 ? handleSubmit : next} disabled={submitting} style={{
              flex: 2, padding: "14px", borderRadius: 12, border: "none",
              background: submitting ? "#e5e7eb" : "linear-gradient(135deg,#2563eb,#7c3aed)",
              fontSize: 14, fontWeight: 700, color: submitting ? "#9ca3af" : "white",
              cursor: submitting ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: submitting ? "none" : "0 4px 20px rgba(37,99,235,0.3)",
              transition: "transform 0.15s, box-shadow 0.15s",
            }}
              onMouseEnter={e => { if (!submitting) { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(37,99,235,0.38)"; }}}
              onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = submitting ? "none" : "0 4px 20px rgba(37,99,235,0.3)"; }}>
              {submitting
                ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Creating account…</>
                : <>{step === 2 ? "Create Account" : "Continue"}<ArrowRight size={16} /></>}
            </button>
          </div>

          {step === 0 && (
            <p style={{ textAlign: "center", fontSize: 12, color: "#9ca3af", marginTop: 20, lineHeight: 1.6 }}>
              By signing up, you agree to our{" "}
              <a href="#" style={{ color: "#6b7280", textDecoration: "underline" }}>Terms of Service</a>{" "}and{" "}
              <a href="#" style={{ color: "#6b7280", textDecoration: "underline" }}>Privacy Policy</a>
            </p>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateX(12px) } to { opacity:1; transform:translateX(0) } }
        @keyframes spin   { to { transform: rotate(360deg) } }
        @media (max-width: 860px) { .left-panel { display: none !important; } }
      `}</style>
    </div>
  );
}