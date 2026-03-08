import { Calculator, FlaskConical, Atom, Brain, Globe, BookOpen } from "lucide-react";

const SUBJECTS = [
  { Icon: Calculator,   name: "Mathematics", topics: ["Calculus", "Algebra", "Geometry", "Probability"] },
  { Icon: FlaskConical, name: "Physics",     topics: ["Mechanics", "Optics", "Electromagnetism", "Modern Physics"] },
  { Icon: Atom,         name: "Chemistry",   topics: ["Organic", "Inorganic", "Physical", "Analytical"] },
  { Icon: Brain,        name: "Biology",     topics: ["Botany", "Zoology", "Genetics", "Ecology"] },
  { Icon: Globe,        name: "Geography",   topics: ["Physical", "Human", "Economic", "Environmental"] },
  { Icon: BookOpen,     name: "English",     topics: ["Literature", "Grammar", "Comprehension", "Writing"] },
];

export default function Subjects() {
  return (
    <section id="subjects" style={{ padding: "80px 24px", background: "white" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <h2 style={{ fontSize: "clamp(26px,4vw,38px)", fontWeight: 900, color: "#111827", marginBottom: 12, letterSpacing: "-0.02em" }}>
            Subjects Covered
          </h2>
          <p style={{ fontSize: 16, color: "#6b7280" }}>
            Comprehensive evaluation for all 12th standard subjects
          </p>
        </div>

        {/* Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
          {SUBJECTS.map(({ Icon, name, topics }) => (
            <div key={name}
              style={{
                padding: "22px 24px", borderRadius: 16,
                border: "1px solid #e5e7eb", background: "white",
                cursor: "default", transition: "all 0.25s",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#93c5fd"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(37,99,235,0.1)"; e.currentTarget.style.transform = "translateY(-3px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.boxShadow = ""; e.currentTarget.style.transform = ""; }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <div style={{ padding: 12, borderRadius: 12, background: "linear-gradient(135deg,#dbeafe,#ede9fe)", flexShrink: 0 }}>
                  <Icon size={24} color="#2563eb" />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#111827", marginBottom: 10 }}>{name}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {topics.map((t) => (
                      <span key={t} style={{
                        fontSize: 10, fontWeight: 600, padding: "3px 10px",
                        borderRadius: 100, background: "#f3f4f6",
                        color: "#4b5563", border: "1px solid #e5e7eb",
                      }}>{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
