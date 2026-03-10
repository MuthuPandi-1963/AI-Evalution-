import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Brain, Upload, Menu, X, LogOut, User, ChevronDown } from "lucide-react";
import { getSession, clearSession } from "../lib/api";

const NAV_LINKS = [
  { label: "Features",     href: "#features"    },
  { label: "How it Works", href: "#how-it-works" },
  { label: "Subjects",     href: "#subjects"     },
];

export default function Navbar({ onUploadClick }) {
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [student,      setStudent]      = useState(null);

  const navigate  = useNavigate();
  const location  = useLocation();
  const isLanding = location.pathname === "/";

  // Re-read session whenever the route changes (e.g. after signup)
  useEffect(() => {
    setStudent(getSession());
  }, [location.pathname]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = () => setDropdownOpen(false);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [dropdownOpen]);

  const handleLogout = () => {
    clearSession();
    setStudent(null);
    setDropdownOpen(false);
    setMobileOpen(false);
    navigate("/");
  };

  const scrollTo = (href) => {
    setMobileOpen(false);
    if (!isLanding) { navigate("/"); setTimeout(() => scrollToHash(href), 120); return; }
    scrollToHash(href);
  };

  const scrollToHash = (href) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // Avatar initials
  const initials = student
    ? `${student.first_name?.[0] || ""}${student.last_name?.[0] || ""}`.toUpperCase()
    : "";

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

          {student ? (
            /* ── Logged-in state ─────────────────────────────────────── */
            <>
              {/* Upload button */}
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

              {/* Avatar dropdown */}
              <div style={{ position: "relative" }} onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setDropdownOpen(o => !o)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "6px 12px 6px 6px", borderRadius: 100,
                    border: "1px solid #e5e7eb", background: "white",
                    cursor: "pointer", transition: "border-color 0.15s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#2563eb"}
                  onMouseLeave={e => { if (!dropdownOpen) e.currentTarget.style.borderColor = "#e5e7eb"; }}>
                  {/* Avatar circle */}
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 800, color: "white", flexShrink: 0,
                  }}>
                    {initials}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#111827", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {student.first_name}
                  </span>
                  <ChevronDown size={13} color="#6b7280" style={{ transition: "transform 0.2s", transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)" }} />
                </button>

                {/* Dropdown menu */}
                {dropdownOpen && (
                  <div style={{
                    position: "absolute", right: 0, top: "calc(100% + 8px)",
                    background: "white", border: "1px solid #e5e7eb",
                    borderRadius: 14, minWidth: 220,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
                    overflow: "hidden", zIndex: 200,
                    animation: "dropIn 0.15s ease",
                  }}>
                    {/* User info header */}
                    <div style={{ padding: "14px 16px", borderBottom: "1px solid #f3f4f6", background: "#f9fafb" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: "50%",
                          background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 13, fontWeight: 800, color: "white", flexShrink: 0,
                        }}>
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>
                            {student.first_name} {student.last_name}
                          </div>
                          <div style={{ fontSize: 11, color: "#6b7280" }}>{student.email}</div>
                        </div>
                      </div>
                      {student.college && (
                        <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 8, paddingLeft: 46 }}>
                          {student.college} · {student.year_of_study || ""}
                        </div>
                      )}
                    </div>

                    {/* Student ID badge */}
                    <div style={{ padding: "10px 16px", borderBottom: "1px solid #f3f4f6" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 100, background: "#eff6ff", border: "1px solid #dbeafe" }}>
                        <User size={11} color="#2563eb" />
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#2563eb" }}>Student ID #{student.id}</span>
                      </div>
                    </div>

                    {/* Logout button */}
                    <button
                      onClick={handleLogout}
                      style={{
                        width: "100%", padding: "12px 16px",
                        display: "flex", alignItems: "center", gap: 10,
                        background: "none", border: "none", cursor: "pointer",
                        fontSize: 13, fontWeight: 600, color: "#dc2626",
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "#fef2f2"}
                      onMouseLeave={e => e.currentTarget.style.background = "none"}>
                      <LogOut size={14} />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* ── Logged-out state ────────────────────────────────────── */
            <>
              <Link to="/signup">
                <button  style={{ padding: "8px 16px", borderRadius: 9, border: "1px solid #e5e7eb", background: "blue", fontSize: 13, fontWeight: 600, color: "white", cursor: "pointer" }}>
                  Sign Up
                </button>
              </Link>
            </>
          )}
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
              style={{ padding: "10px 12px", borderRadius: 9, background: "none", border: "none", fontSize: 14, fontWeight: 500, color: "#374151", cursor: "pointer", textAlign: "left" }}
              onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}>
              {n.label}
            </button>
          ))}

          <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #e5e7eb", display: "flex", flexDirection: "column", gap: 8 }}>
            {student ? (
              <>
                {/* Mobile: logged-in user info */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "#f9fafb", borderRadius: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#2563eb,#7c3aed)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "white", flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>{student.first_name} {student.last_name}</div>
                    <div style={{ fontSize: 11, color: "#6b7280" }}>{student.email}</div>
                  </div>
                </div>
                <button onClick={() => { setMobileOpen(false); onUploadClick?.(); }}
                  style={{ padding: "10px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#2563eb,#7c3aed)", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                  <Upload size={14} /> Upload Notes
                </button>
                <button onClick={handleLogout}
                  style={{ padding: "10px", borderRadius: 9, border: "1px solid #fecaca", background: "#fef2f2", fontSize: 14, fontWeight: 600, color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                  <LogOut size={14} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/signup" onClick={() => setMobileOpen(false)}>
                  <button style={{ width: "100%", padding: "10px", borderRadius: 9, border: "1px solid #e5e7eb", background: "white", fontSize: 14, fontWeight: 600, color: "#374151", cursor: "pointer" }}>
                    Sign Up
                  </button>
                </Link>
                <button onClick={() => { setMobileOpen(false); onUploadClick?.(); }}
                  style={{ padding: "10px", borderRadius: 9, border: "none", background: "linear-gradient(135deg,#2563eb,#7c3aed)", fontSize: 14, fontWeight: 700, color: "white", cursor: "pointer" }}>
                  Upload Notes
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) { .mobile-menu-btn { display: flex !important; } }
        @keyframes dropIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </nav>
  );
}