import React, { useState } from "react";
import { Link } from "react-router-dom";
import socket from "../socket";
import logError from "../utils/errorLogger";
import { TODO_API_BASE_URL } from "../config";

export default function Login() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const loginUser = async () => {
    if (!email || !password) {
      setError("Please fill in all fields.");
      // ✦ Log validation error to OIP
      logError(null, "Login", "validation_error", "Login attempted with empty fields");
      return;
    }
    setError(""); setLoading(true);
    try {
      const res  = await fetch(`${TODO_API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("userEmail", data.user.email);
        socket.emit("user-connected", data.user.email);
        // ✦ Log successful login to OIP
        logError(null, "Login", "login", `User logged in: ${data.user.email}`);
        window.location = "/dashboard";
      } else {
        setError(data.message || "Invalid credentials.");
        // ✦ Log failed login to OIP
        logError(null, "Login", "warning", `Failed login attempt for: ${email} — ${data.message}`);
      }
    } catch (err) {
      setError("Connection error. Please try again.");
      // ✦ Log network error to OIP
      logError(err, "Login", "error");
    } finally { setLoading(false); }
  };

  const handleKey = (e) => { if (e.key === "Enter") loginUser(); };

  return (
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "'DM Sans', sans-serif", background: "#0f172a", alignItems: "center", justifyContent: "center", padding: "24px", position: "relative", overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet" />

      <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)", top: -150, left: -100, pointerEvents: "none" }} />
      <div style={{ position: "absolute", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)", bottom: -100, right: -80, pointerEvents: "none" }} />

      <div style={{ width: "100%", maxWidth: 420, background: "rgba(30,41,59,0.8)", backdropFilter: "blur(20px)", borderRadius: 24, border: "1px solid rgba(99,102,241,0.2)", padding: "44px 40px", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 36 }}>
          <div style={{ width: 44, height: 44, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>✓</div>
          <span style={{ fontWeight: 800, fontSize: "1.3rem", color: "#f1f5f9", fontFamily: "'Playfair Display', serif" }}>TaskFlow</span>
        </div>

        <h2 style={{ color: "#f1f5f9", fontWeight: 700, fontSize: "1.6rem", margin: "0 0 6px", fontFamily: "'Playfair Display', serif" }}>Welcome back</h2>
        <p style={{ color: "#64748b", margin: "0 0 28px", fontSize: "0.9rem" }}>Sign in to manage your tasks</p>

        {error && (
          <div style={{ background: "rgba(244,63,94,0.15)", border: "1px solid rgba(244,63,94,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 18, color: "#fca5a5", fontSize: "0.85rem", display: "flex", gap: 8, alignItems: "center" }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: "0.75rem", fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Email</label>
          <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={handleKey}
            style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "1.5px solid rgba(99,102,241,0.25)", background: "rgba(15,23,42,0.6)", color: "#f1f5f9", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" }} />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: "0.75rem", fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>Password</label>
          <div style={{ position: "relative" }}>
            <input type={showPass ? "text" : "password"} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={handleKey}
              style={{ width: "100%", padding: "12px 48px 12px 16px", borderRadius: 12, border: "1.5px solid rgba(99,102,241,0.25)", background: "rgba(15,23,42,0.6)", color: "#f1f5f9", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" }} />
            <button onClick={() => setShowPass(p => !p)} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: "1rem" }}>
              {showPass ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        <button onClick={loginUser} disabled={loading} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: loading ? "rgba(99,102,241,0.5)" : "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", fontWeight: 700, fontSize: "1rem", cursor: loading ? "not-allowed" : "pointer", boxShadow: loading ? "none" : "0 6px 20px rgba(99,102,241,0.45)", fontFamily: "'DM Sans', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {loading ? (
            <><span style={{ display: "inline-block", width: 18, height: 18, border: "2.5px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} /> Signing in...</>
          ) : "Sign In →"}
        </button>

        <p style={{ textAlign: "center", marginTop: 24, color: "#64748b", fontSize: "0.88rem" }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "#818cf8", fontWeight: 700, textDecoration: "none" }}>Create one free</Link>
        </p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
