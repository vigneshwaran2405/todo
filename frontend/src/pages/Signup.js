import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { TODO_API_BASE_URL } from "../config";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const getStrength = (p) => {
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^a-zA-Z0-9]/.test(p)) s++;
    return s;
  };
  const strength = getStrength(password);
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["", "#ef4444", "#f59e0b", "#3b82f6", "#10b981"];

  const handleSignup = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) return setError("All fields are required.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${TODO_API_BASE_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (data.success) {
        navigate("/login", { state: { message: "Account created! Please sign in." } });
      } else {
        setError(data.message || "Signup failed.");
      }
    } catch (err) {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", fontFamily: "'DM Sans', sans-serif",
      background: "#0f172a", alignItems: "center", justifyContent: "center",
      padding: "24px", position: "relative", overflow: "hidden"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet" />

      <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)", top: -200, right: -100, pointerEvents: "none" }} />
      <div style={{ position: "absolute", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)", bottom: -150, left: -80, pointerEvents: "none" }} />

      <div style={{
        width: "100%", maxWidth: 440, background: "rgba(30,41,59,0.8)",
        backdropFilter: "blur(20px)", borderRadius: 24,
        border: "1px solid rgba(99,102,241,0.2)",
        padding: "44px 40px", boxShadow: "0 32px 80px rgba(0,0,0,0.5)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
          <div style={{ width: 44, height: 44, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>✓</div>
          <span style={{ fontWeight: 800, fontSize: "1.3rem", color: "#f1f5f9", fontFamily: "'Playfair Display', serif" }}>TaskFlow</span>
        </div>

        <h2 style={{ color: "#f1f5f9", fontWeight: 700, fontSize: "1.6rem", margin: "0 0 6px", fontFamily: "'Playfair Display', serif" }}>Create your account</h2>
        <p style={{ color: "#64748b", margin: "0 0 28px", fontSize: "0.9rem" }}>Join thousands of productive people</p>

        {error && (
          <div style={{ background: "rgba(244,63,94,0.15)", border: "1px solid rgba(244,63,94,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 18, color: "#fca5a5", fontSize: "0.85rem", display: "flex", gap: 8, alignItems: "center" }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSignup}>
          {[
            { label: "Username", type: "text", val: username, set: setUsername, placeholder: "johndoe", icon: "👤" },
            { label: "Email Address", type: "email", val: email, set: setEmail, placeholder: "you@example.com", icon: "✉️" },
          ].map(f => (
            <div key={f.label} style={{ marginBottom: 16 }}>
              <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>{f.icon} {f.label}</label>
              <input
                type={f.type} placeholder={f.placeholder} value={f.val} required
                onChange={e => f.set(e.target.value)}
                style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: "1.5px solid rgba(99,102,241,0.25)", background: "rgba(15,23,42,0.6)", color: "#f1f5f9", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "#6366f1"}
                onBlur={e => e.target.style.borderColor = "rgba(99,102,241,0.25)"}
              />
            </div>
          ))}

          <div style={{ marginBottom: 8 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#94a3b8", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.07em" }}>🔒 Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPass ? "text" : "password"} placeholder="Min. 6 characters" value={password} required
                onChange={e => setPassword(e.target.value)}
                style={{ width: "100%", padding: "12px 48px 12px 16px", borderRadius: 12, border: "1.5px solid rgba(99,102,241,0.25)", background: "rgba(15,23,42,0.6)", color: "#f1f5f9", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif", transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "#6366f1"}
                onBlur={e => e.target.style.borderColor = "rgba(99,102,241,0.25)"}
              />
              <button type="button" onClick={() => setShowPass(p => !p)} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: "1rem" }}>
                {showPass ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {password.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
                {[1, 2, 3, 4].map(i => (
                  <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= strength ? strengthColors[strength] : "rgba(255,255,255,0.1)", transition: "background 0.3s" }} />
                ))}
              </div>
              {strength > 0 && <span style={{ fontSize: "0.75rem", color: strengthColors[strength], fontWeight: 600 }}>{strengthLabels[strength]} password</span>}
            </div>
          )}

          <button type="submit" disabled={loading} style={{
            width: "100%", padding: "14px", borderRadius: 12, border: "none",
            background: loading ? "rgba(99,102,241,0.5)" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
            color: "#fff", fontWeight: 700, fontSize: "1rem", cursor: loading ? "not-allowed" : "pointer",
            boxShadow: loading ? "none" : "0 6px 20px rgba(99,102,241,0.45)",
            transition: "all 0.2s", fontFamily: "'DM Sans', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8
          }}>
            {loading ? (
              <><span style={{ display: "inline-block", width: 18, height: 18, border: "2.5px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} /> Creating account...</>
            ) : "Create Account →"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 24, color: "#64748b", fontSize: "0.88rem" }}>
          Already have an account?{" "}
          <Link to="/" style={{ color: "#818cf8", fontWeight: 700, textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
