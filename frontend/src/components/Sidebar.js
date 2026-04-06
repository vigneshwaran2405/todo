import React from "react";
import socket from "../socket";

const NAV_ITEMS = [
  { label: "Dashboard", icon: "⊞", path: "/dashboard" },
  { label: "Tasks",     icon: "✓", path: "/tasks"     },
  { label: "Analytics", icon: "◎", path: "/analytics" },
  { label: "Settings",  icon: "⚙", path: "/settings"  },
];

export default function Sidebar({ active, darkMode, setDarkMode, sidebarOpen, setSidebarOpen }) {
  const user = JSON.parse(localStorage.getItem("user"));
  const dm = darkMode;

  const logout = () => {
    if (user) socket.emit("user-logout", user.email);
    socket.disconnect();
    localStorage.removeItem("user");
    window.location.href = "/";
  };

  return (
    <aside style={{
      width: sidebarOpen ? 240 : 72,
      background: dm ? "#0d1117" : "#1e293b",
      display: "flex", flexDirection: "column",
      position: "fixed", height: "100vh", top: 0, left: 0,
      transition: "width 0.3s ease", zIndex: 200,
      overflow: "hidden", fontFamily: "'DM Sans', sans-serif",
      boxShadow: "4px 0 24px rgba(0,0,0,0.15)",
    }}>
      {/* Logo */}
      <div style={{ padding: "22px 16px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
        <div style={{ width: 40, height: 40, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", flexShrink: 0, boxShadow: "0 4px 12px rgba(99,102,241,0.4)", color: "#fff" }}>✓</div>
        {sidebarOpen && <span style={{ fontWeight: 800, fontSize: "1.1rem", fontFamily: "'Playfair Display', serif", whiteSpace: "nowrap", color: "#f1f5f9" }}>TaskFlow</span>}
      </div>

      {/* User */}
      {sidebarOpen && user && (
        <div style={{ margin: "12px 12px 0", padding: "12px 14px", background: "rgba(255,255,255,0.05)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: user.avatarColor || "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.9rem", flexShrink: 0, color: "#fff" }}>
              {user.username?.[0]?.toUpperCase() || "U"}
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 700, fontSize: "0.85rem", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#f1f5f9" }}>{user.username}</p>
              <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.35)", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: "10px", display: "flex", flexDirection: "column", gap: 3, marginTop: 8, overflowY: "auto" }}>
        {NAV_ITEMS.map(item => {
          const isActive = active === item.label;
          return (
            <button key={item.label} onClick={() => { window.location.href = item.path; }}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 13px", borderRadius: 10, border: "none", cursor: "pointer", textAlign: "left", whiteSpace: "nowrap", fontFamily: "'DM Sans', sans-serif", fontWeight: isActive ? 700 : 600, fontSize: "0.88rem", background: isActive ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "transparent", color: isActive ? "#fff" : "rgba(255,255,255,0.5)", transition: "all 0.2s", boxShadow: isActive ? "0 4px 14px rgba(99,102,241,0.35)" : "none" }}
              onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "#fff"; }}}
              onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}}
            >
              <span style={{ fontSize: "1.1rem", flexShrink: 0, width: 20, textAlign: "center" }}>{item.icon}</span>
              {sidebarOpen && item.label}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div style={{ padding: "10px 10px 16px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", gap: 5, flexShrink: 0 }}>
        <button onClick={() => setDarkMode(p => !p)}
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 13px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.84rem", transition: "all 0.2s", whiteSpace: "nowrap" }}
          onMouseEnter={e => { e.currentTarget.style.color = "#fff"; }}
          onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}
        >
          <span style={{ flexShrink: 0 }}>{dm ? "☀️" : "🌙"}</span>
          {sidebarOpen && (dm ? "Light Mode" : "Dark Mode")}
        </button>
        <button onClick={() => setSidebarOpen(p => !p)}
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 13px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "rgba(255,255,255,0.4)", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontWeight: 600, fontSize: "0.84rem", transition: "all 0.2s", whiteSpace: "nowrap" }}
        >
          <span style={{ flexShrink: 0 }}>{sidebarOpen ? "◀" : "▶"}</span>
          {sidebarOpen && "Collapse"}
        </button>
        <button onClick={logout}
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 13px", borderRadius: 10, border: "none", background: "rgba(239,68,68,0.12)", color: "#f87171", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontWeight: 700, fontSize: "0.84rem", transition: "all 0.2s", whiteSpace: "nowrap" }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.22)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(239,68,68,0.12)"}
        >
          <span style={{ flexShrink: 0 }}>🚪</span>
          {sidebarOpen && "Logout"}
        </button>
      </div>
    </aside>
  );
}