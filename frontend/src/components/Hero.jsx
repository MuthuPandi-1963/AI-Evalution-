import { Sparkles, ArrowRight, CheckCircle } from "lucide-react";

const STATS = [
  { value: "99%",     label: "Accuracy Rate"    },
  { value: "Instant", label: "Evaluation"       },
  { value: "10+",     label: "Subjects Covered" },
  { value: "24/7",    label: "Available"        },
];

const BADGES = [
  "Handwritten Note Support",
  "Subject-Wise Analysis",
  "Instant Results",
];

export default function Hero({ onGetStarted }) {
  return (
    <section style={{ position: "relative", overflow: "hidden", padding: "80px 24px 96px", background: "white" }}>
      {/* Soft blobs */}
      <div style={{ position: "absolute", top: "18%", left: "12%", width: 440, height: 440, background: "rgba(37,99,235,0.055)", borderRadius: "50%", filter: "blur(72px)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "12%", right: "12%", width: 380, height: 380, background: "rgba(124,58,237,0.055)", borderRadius: "50%", filter: "blur(72px)", pointerEvents: "none" }} />

      <div style={{ maxWidth: 820, margin: "0 auto", textAlign: "center", position: "relative" }}>

        {/* Badge */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 18px", borderRadius: 100, background: "#dbeafe", marginBottom: 32 }}>
          <Sparkles size={14} color="#2563eb" />
          <span style={{ fontSize: 13, fontWeight: 600, color: "#2563eb" }}>Powered by Advanced AI</span>
        </div>

        {/* Heading */}
        <h1 style={{ fontSize: "clamp(34px,5vw,58px)", fontWeight: 900, lineHeight: 1.1, color: "#111827", marginBottom: 20, letterSpacing: "-0.03em" }}>
          AI-Powered Evaluation for{" "}
          <span style={{ background: "linear-gradient(135deg,#2563eb,#7c3aed)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            12th Standard Students
          </span>
        </h1>

        {/* Subtext */}
        <p style={{ fontSize: 18, color: "#6b7280", maxWidth: 580, margin: "0 auto 36px", lineHeight: 1.75 }}>
          Upload your handwritten notes and receive instant, subject-wise evaluations with detailed feedback. Perfect for board exam preparation.
        </p>

        {/* CTAs */}
        <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", marginBottom: 60 }}>
          <button onClick={onGetStarted} style={{
            padding: "14px 32px", borderRadius: 12, border: "none",
            background: "linear-gradient(135deg,#2563eb,#7c3aed)",
            fontSize: 15, fontWeight: 700, color: "white", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 8,
            boxShadow: "0 4px 20px rgba(37,99,235,0.35)",
            transition: "transform 0.15s, box-shadow 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 8px 28px rgba(37,99,235,0.42)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 4px 20px rgba(37,99,235,0.35)"; }}>
            Get Started Free <ArrowRight size={17} />
          </button>
          <button style={{
            padding: "14px 32px", borderRadius: 12, border: "2px solid #e5e7eb",
            background: "white", fontSize: 15, fontWeight: 700, color: "#374151", cursor: "pointer",
            transition: "border-color 0.15s, color 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563eb"; e.currentTarget.style.color = "#2563eb"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.color = "#374151"; }}>
            Watch Demo
          </button>
        </div>

        {/* Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, maxWidth: 580, margin: "0 auto 48px" }}>
          {STATS.map((s) => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#111827" }}>{s.value}</div>
              <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: 24, justifyContent: "center", flexWrap: "wrap" }}>
          {BADGES.map((b) => (
            <div key={b} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, color: "#4b5563" }}>
              <CheckCircle size={16} color="#22c55e" /> {b}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
