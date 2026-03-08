import { useState } from "react";
import { Brain, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, Github } from "lucide-react";

const FOOTER_LINKS = {
  Product:   ["Features", "How It Works", "Subjects", "Pricing", "API"],
  Company:   ["About Us", "Careers", "Blog", "Press", "Partners"],
  Support:   ["Help Center", "Contact Us", "Privacy Policy", "Terms", "FAQ"],
  Resources: ["Documentation", "Tutorials", "Research", "Case Studies", "Webinars"],
};

const SOCIALS = [
  { Icon: Facebook,  label: "Facebook"  },
  { Icon: Twitter,   label: "Twitter"   },
  { Icon: Instagram, label: "Instagram" },
  { Icon: Linkedin,  label: "LinkedIn"  },
  { Icon: Github,    label: "GitHub"    },
];

export default function Footer() {
  const [email, setEmail] = useState("");

  return (
    <footer style={{ background: "#111827", color: "#d1d5db" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "64px 24px 40px" }}>

        {/* Top grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 56, marginBottom: 52 }}>

          {/* Left — brand + newsletter */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <div style={{ padding: 8, borderRadius: 10, background: "linear-gradient(135deg,#2563eb,#7c3aed)" }}>
                <Brain size={18} color="white" />
              </div>
              <span style={{ fontSize: 16, fontWeight: 800, color: "white" }}>
                EduAI<span style={{ color: "#60a5fa" }}>.eval</span>
              </span>
            </div>
            <p style={{ fontSize: 13, color: "#9ca3af", lineHeight: 1.75, maxWidth: 300 }}>
              Transforming education with AI-powered evaluation for 12th standard students.
              Get instant, accurate feedback on your handwritten notes.
            </p>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "white", marginBottom: 10 }}>Stay Updated</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  style={{
                    flex: 1, padding: "9px 14px", borderRadius: 9,
                    border: "1px solid #374151", background: "#1f2937",
                    color: "white", fontSize: 12, outline: "none",
                  }}
                />
                <button style={{
                  padding: "9px 16px", borderRadius: 9, border: "none",
                  background: "#2563eb", color: "white", fontSize: 12, fontWeight: 700, cursor: "pointer",
                  transition: "background 0.15s",
                }}
                  onMouseEnter={e => e.currentTarget.style.background = "#1d4ed8"}
                  onMouseLeave={e => e.currentTarget.style.background = "#2563eb"}>
                  Subscribe
                </button>
              </div>
              <div style={{ fontSize: 11, color: "#4b5563", marginTop: 7 }}>
                Join 5,000+ students receiving weekly learning tips
              </div>
            </div>
          </div>

          {/* Right — link columns */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 24 }}>
            {Object.entries(FOOTER_LINKS).map(([cat, links]) => (
              <div key={cat}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "white", marginBottom: 14 }}>{cat}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {links.map((l) => (
                    <a key={l} href="#" style={{ fontSize: 12, color: "#9ca3af", textDecoration: "none", transition: "color 0.15s" }}
                      onMouseEnter={e => e.target.style.color = "#60a5fa"}
                      onMouseLeave={e => e.target.style.color = "#9ca3af"}>
                      {l}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: "1px solid #1f2937", paddingTop: 28, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              {[{ Icon: Mail, t: "support@eduai-eval.com" }, { Icon: Phone, t: "+91 98765 43210" }, { Icon: MapPin, t: "Mumbai, India" }].map(({ Icon, t }) => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12 }}>
                  <Icon size={13} color="#60a5fa" /> {t}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {SOCIALS.map(({ Icon, label }) => (
                <a key={label} href="#" aria-label={label}
                  style={{ padding: 8, borderRadius: 8, background: "#1f2937", display: "flex", transition: "background 0.15s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#374151"}
                  onMouseLeave={e => e.currentTarget.style.background = "#1f2937"}>
                  <Icon size={15} color="#9ca3af" />
                </a>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 11, color: "#4b5563" }}>
            © {new Date().getFullYear()} EduAI.eval. All rights reserved. Designed for CBSE, ICSE, and State Board students.
          </div>
          <div style={{ fontSize: 10, color: "#374151" }}>
            DISCLAIMER: This is an AI-powered evaluation system. Results are for guidance and should supplement traditional learning.
          </div>
        </div>
      </div>
    </footer>
  );
}
