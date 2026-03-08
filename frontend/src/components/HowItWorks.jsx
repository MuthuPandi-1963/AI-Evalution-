import { Upload, Cpu, FileText, TrendingUp } from "lucide-react";

const STEPS = [
  { n: "01", Icon: Upload,     title: "Upload Notes",        desc: "Upload scanned images or PDFs of your handwritten class notes." },
  { n: "02", Icon: Cpu,        title: "AI Processing",       desc: "Our advanced AI analyzes handwriting, content accuracy, and structure." },
  { n: "03", Icon: FileText,   title: "Generate Report",     desc: "Receive a detailed evaluation report with scores and feedback." },
  { n: "04", Icon: TrendingUp, title: "Improve Performance", desc: "Use insights to focus on weak areas and track your progress." },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" style={{ padding: "80px 24px", background: "#f9fafb" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <h2 style={{ fontSize: "clamp(26px,4vw,38px)", fontWeight: 900, color: "#111827", marginBottom: 12, letterSpacing: "-0.02em" }}>
            How It Works
          </h2>
          <p style={{ fontSize: 16, color: "#6b7280" }}>Simple steps from upload to results</p>
        </div>

        {/* Steps */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 28, position: "relative" }}>
          {STEPS.map(({ n, Icon, title, desc }) => (
            <div key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "8px 12px" }}>
              {/* Number circle */}
              <div style={{
                width: 60, height: 60, borderRadius: "50%",
                background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 20, fontWeight: 900, color: "white", marginBottom: 16,
                boxShadow: "0 4px 16px rgba(37,99,235,0.28)",
              }}>{n}</div>

              {/* Icon box */}
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: "white", border: "1px solid #e5e7eb",
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
              }}>
                <Icon size={20} color="#2563eb" />
              </div>

              <div style={{ fontSize: 15, fontWeight: 700, color: "#111827", marginBottom: 8 }}>{title}</div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.65 }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
