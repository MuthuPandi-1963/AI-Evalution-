import { Zap, BarChart3, Clock, FileText } from "lucide-react";

const FEATURES = [
  {
    Icon: Zap,
    title: "Instant Evaluation",
    description: "Get results within seconds of uploading your handwritten notes.",
    gradient: "linear-gradient(135deg,#f59e0b,#f97316)",
  },
  {
    Icon: BarChart3,
    title: "Detailed Analytics",
    description: "Comprehensive performance breakdown with actionable insights.",
    gradient: "linear-gradient(135deg,#2563eb,#06b6d4)",
  },
  {
    Icon: Clock,
    title: "24/7 Availability",
    description: "Access evaluation anytime, from anywhere on any device.",
    gradient: "linear-gradient(135deg,#7c3aed,#ec4899)",
  },
  {
    Icon: FileText,
    title: "Multiple Formats",
    description: "Supports PDF, JPG, PNG, WebP formats of handwritten notes.",
    gradient: "linear-gradient(135deg,#ef4444,#f97316)",
  },
];

export default function Features() {
  return (
    <section id="features" style={{ padding: "80px 24px", background: "white" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <h2 style={{ fontSize: "clamp(26px,4vw,38px)", fontWeight: 900, color: "#111827", marginBottom: 12, letterSpacing: "-0.02em" }}>
            Powerful Features for Smart Learning
          </h2>
          <p style={{ fontSize: 16, color: "#6b7280", maxWidth: 480, margin: "0 auto" }}>
            Everything you need to excel in your 12th standard board exams.
          </p>
        </div>

        {/* Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 20 }}>
          {FEATURES.map(({ Icon, title, description, gradient }) => (
            <div key={title}
              style={{
                padding: 28, borderRadius: 16, background: "white",
                border: "1px solid #e5e7eb", cursor: "default",
                transition: "transform 0.25s, box-shadow 0.25s, border-color 0.25s",
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "0 12px 32px rgba(0,0,0,0.09)"; e.currentTarget.style.borderColor = "#d1d5db"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; e.currentTarget.style.borderColor = "#e5e7eb"; }}>
              <div style={{ display: "inline-flex", padding: 12, borderRadius: 12, background: gradient, marginBottom: 18 }}>
                <Icon size={20} color="white" />
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 8 }}>{title}</div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.65 }}>{description}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
