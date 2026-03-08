import { Upload, Zap, CheckCircle, ScanLine } from "lucide-react";

export default function UploadSection({ onUploadClick }) {
  return (
    <section style={{ padding: "80px 24px", background: "#f9fafb" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div style={{
          borderRadius: 24, padding: "64px 52px",
          background: "linear-gradient(135deg,#2563eb,#7c3aed)",
          position: "relative", overflow: "hidden",
        }}>
          {/* dot pattern */}
          <div style={{
            position: "absolute", inset: 0, opacity: 0.07,
            backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
            backgroundSize: "36px 36px",
          }} />

          <div style={{ position: "relative", maxWidth: 620 }}>
            <h2 style={{ fontSize: "clamp(26px,4vw,42px)", fontWeight: 900, color: "white", marginBottom: 16, lineHeight: 1.2, letterSpacing: "-0.02em" }}>
              Ready to Elevate Your Learning?
            </h2>
            <p style={{ fontSize: 16, color: "rgba(255,255,255,0.8)", marginBottom: 36, lineHeight: 1.75 }}>
              Upload your handwritten notes now and receive instant AI-powered evaluation.
              Start improving your scores today!
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 40 }}>
              <button onClick={onUploadClick} style={{
                padding: "13px 28px", borderRadius: 11, border: "none",
                background: "white", fontSize: 14, fontWeight: 700, color: "#2563eb",
                cursor: "pointer", display: "flex", alignItems: "center", gap: 8,
                boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                transition: "transform 0.15s",
              }}
                onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                onMouseLeave={e => e.currentTarget.style.transform = ""}>
                <Upload size={16} /> Upload Notes Now
              </button>
              <button style={{
                padding: "13px 28px", borderRadius: 11,
                border: "2px solid rgba(255,255,255,0.4)",
                background: "transparent", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer",
                transition: "background 0.15s",
              }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                View Sample Report
              </button>
            </div>

            <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
              {[{ Icon: Zap, t: "Instant Results" }, { Icon: CheckCircle, t: "99% Accuracy" }, { Icon: ScanLine, t: "Secure Processing" }].map(({ Icon, t }) => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ padding: 7, borderRadius: 9, background: "rgba(255,255,255,0.15)" }}>
                    <Icon size={15} color="white" />
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.9)" }}>{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
