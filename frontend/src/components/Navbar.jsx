import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Brain, Upload, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Features",     href: "#features"     },
  { label: "How it Works", href: "#how-it-works"  },
  { label: "Subjects",     href: "#subjects"      },
];

export default function Navbar({ onUploadClick }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();
  const isLanding = location.pathname === "/";

  const scrollTo = (href) => {
    setMobileOpen(false);
    if (!isLanding) { navigate("/"); setTimeout(() => scrollToHash(href), 120); return; }
    scrollToHash(href);
  };

  const scrollToHash = (href) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "rgba(255,255,255,0.92)", backdropFilter: "blur(14px)",
      borderBottom: "1px solid #e5e7eb",
    }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px", display: "flex", alignItems: "center", height: 64, gap: 32 }}>

        {/* Logo */}
        <div onClick={() => navigate("/")} style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", flexShrink: 0 }}>
          <div style={{ padding: 8, borderRadius: 10, background: "linear-gradient(135deg,#2563eb,#7c3aed)" }}>
            <Brain size={18} color="white" />
          </div>
          <span style={{ fontSize: 16, fontWeight: 800, color: "#111827" }}>
            EduAI<span style={{ color: "#2563eb" }}>.eval</span>
          </span>
        </div>

        {/* Desktop nav links */}
        <div style={{ display: "flex", gap: 28, flex: 1 }}>
          {NAV_LINKS.map((n) => (
            <button key={n.label} onClick={() => scrollTo(n.href)}
              style={{ fontSize: 13, fontWeight: 500, color: "#4b5563", background: "none", border: "none", cursor: "pointer", padding: 0, transition: "color 0.15s" }}
              onMouseEnter={e => e.target.style.color = "#2563eb"}
              onMouseLeave={e => e.target.style.color = "#4b5563"}>
              {n.label}
            </button>
          ))}
        </div>

        {/* CTA buttons */}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button style={{ padding: "8px 16px", borderRadius: 9, border: "1px solid #e5e7eb", background: "white", fontSize: 13, fontWeight: 600, color: "#374151", cursor: "pointer" }}>
            Sign In
          </button>
          <button onClick={onUploadClick} style={{
            padding: "8px 18px", borderRadius: 9, border: "none",
            background: "linear-gradient(135deg,#2563eb,#7c3aed)",
            fontSize: 13, fontWeight: 700, color: "white", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 7,
            boxShadow: "0 2px 12px rgba(37,99,235,0.28)",
            transition: "opacity 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.9"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
            <Upload size={14} /> Upload Notes
          </button>
        </div>

        {/* Mobile toggle */}
        <button onClick={() => setMobileOpen(o => !o)}
          style={{ display: "none", padding: 6, borderRadius: 8, border: "1px solid #e5e7eb", background: "white", cursor: "pointer" }}
          className="mobile-menu-btn">
          {mobileOpen ? <X size={18} color="#374151" /> : <Menu size={18} color="#374151" />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div style={{ background: "white", borderTop: "1px solid #e5e7eb", padding: "16px 24px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          {NAV_LINKS.map((n) => (
            <button key={n.label} onClick={() => scrollTo(n.href)}
              style={{ padding: "10px 12px", borderRadius: 9, background: "none", border: "none", fontSize: 14, fontWeight: 500, color: "#374151", cursor: "pointer", textAlign: "left", transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}>
              {n.label}
            </button>
          ))}
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #e5e7eb", display: "flex", flexDirection: "column", gap: 8 }}>
            <button style={{ padding: "10px", borderRadius: 9, border: "1px solid #e5e7eb", background: "white", fontSize: 14, fontWeight: 600, color: "#374151", cursor: "pointer" }}>
              Sign In
            </button>
            <button onClick={() => { setMobileOpen(false); onUploadClick?.(); }}
              style={{ padding: "10px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#2563eb,#7c3aed)", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer" }}>
              Upload Notes
            </button>
          </div>
        </div>
      )}

      <style>{`@media (max-width: 768px) { .mobile-menu-btn { display: flex !important; } }`}</style>
    </nav>
  );
}
