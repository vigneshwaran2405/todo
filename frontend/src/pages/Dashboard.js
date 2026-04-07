import React, { useState, useEffect } from "react";
import axios from "axios";
import socket from "../socket";
import logError from "../utils/errorLogger";
import Sidebar from "../components/Sidebar";
import { TODO_API_BASE_URL } from "../config";

const PRIORITY_OPTIONS = ["Low", "Medium", "High"];
const PRIORITY_COLORS = {
  Low:    { bg: "#e0f2fe", text: "#0369a1", dot: "#38bdf8" },
  Medium: { bg: "#fef9c3", text: "#a16207", dot: "#facc15" },
  High:   { bg: "#fee2e2", text: "#b91c1c", dot: "#f87171" },
};
const CATEGORY_OPTIONS = ["Work", "Personal", "Health", "Study", "Other"];
const CATEGORY_ICONS   = { Work:"💼", Personal:"🏠", Health:"💪", Study:"📚", Other:"✨" };

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const days   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return (
    <div style={{ textAlign: "right" }}>
      <div style={{ fontSize: "1.9rem", fontWeight: 800, fontFamily: "'Playfair Display', serif", lineHeight: 1 }}>
        {now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </div>
      <div style={{ fontSize: "0.8rem", fontWeight: 500, marginTop: 2, opacity: 0.6 }}>
        {days[now.getDay()]}, {months[now.getMonth()]} {now.getDate()}, {now.getFullYear()}
      </div>
    </div>
  );
}

function ProgressRing({ done, total }) {
  const pct  = total === 0 ? 0 : Math.round((done / total) * 100);
  const r    = 26, circ = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={68} height={68}>
        <circle cx={34} cy={34} r={r} fill="none" stroke="#e2e8f0" strokeWidth={6} />
        <circle cx={34} cy={34} r={r} fill="none" stroke="#6366f1" strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={circ - (circ * pct) / 100}
          strokeLinecap="round" transform="rotate(-90 34 34)"
          style={{ transition: "stroke-dashoffset 0.8s ease" }} />
        <text x={34} y={39} textAnchor="middle" fontSize={13} fontWeight={800} fill="#1e293b">{pct}%</text>
      </svg>
      <span style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.07em", opacity: 0.5 }}>DONE</span>
    </div>
  );
}

export default function Dashboard({ darkMode, setDarkMode, sidebarOpen, setSidebarOpen }) {
  const [date,    setDate]    = useState("");
  const [time,    setTime]    = useState("");
  const [program, setProgram] = useState("");
  const [emoji,   setEmoji]   = useState("");
  const [alarm,   setAlarm]   = useState(false);
  const [priority,setPriority]= useState("Medium");
  const [category,setCategory]= useState("Work");
  const [note,    setNote]    = useState("");
  const [todos,   setTodos]   = useState([]);
  const [search,  setSearch]  = useState("");
  const [showForm,setShowForm]= useState(false);
  const [editId,  setEditId]  = useState(null);
  const [toast,   setToast]   = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const user   = JSON.parse(localStorage.getItem("user"));
  const dm     = darkMode;
  const bg     = dm ? "#0f172a" : "#f1f5f9";
  const card   = dm ? "#1e293b" : "#ffffff";
  const tp     = dm ? "#f1f5f9" : "#1e293b";
  const ts     = dm ? "#94a3b8" : "#64748b";
  const border = dm ? "#334155" : "#e2e8f0";
  const ibg    = dm ? "#0f172a" : "#f8fafc";
  const ml     = sidebarOpen ? 240 : 72;

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadTodos = async () => {
    if (!user) return;
    try {
      const res  = await fetch(`${TODO_API_BASE_URL}/todo/todos/${user._id}`);
      const data = await res.json();
      setTodos(Array.isArray(data) ? data : []);
    } catch (err) { console.log(err); }
  };

  useEffect(() => {
    loadTodos();
    if (user) socket.emit("user-connected", user.email);
  }, []);

  useEffect(() => {
    const handleClose = () => { if (user) socket.emit("user-logout", user.email); };
    window.addEventListener("beforeunload", handleClose);
    return () => window.removeEventListener("beforeunload", handleClose);
  }, []);

  const resetForm = () => { setDate(""); setTime(""); setProgram(""); setEmoji(""); setAlarm(false); setPriority("Medium"); setCategory("Work"); setNote(""); setEditId(null); };

  const addTodo = async () => {
    if (!user)           return showToast("Not logged in", "error");
    if (!date || !time || !program.trim()) {
      showToast("Date, time & task name required", "error");
      logError(null, "Dashboard", "validation_error", "Task submitted with missing date, time or task name");
      return;
    }

    // ← ADD THIS — check if date is actually valid (catches Feb 30, Apr 31 etc.)
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      showToast("Invalid date selected", "error");
      logError(null, "Dashboard", "validation_error", `Invalid date entered: ${date}`);
      return;
    }
    try {
      if (editId) {
        await axios.put(`${TODO_API_BASE_URL}/todo/updateTodo/${editId}`, { date, time, program, emoji, alarm, priority, category, note });
        showToast("Task updated ✓");
      } else {
        await axios.post(`${TODO_API_BASE_URL}/todo/addTodo`, { userId: user._id, date, time, program, emoji, alarm, priority, category, note });
        showToast("Task added ✓");
      }
      resetForm(); setShowForm(false); loadTodos();
    } catch (err) {
      logError(err, "Dashboard", "save_error");
      showToast("Error saving task", "error");
    }
  };

  const toggleDone = async (id, current) => {
    try {
      await axios.put(`${TODO_API_BASE_URL}/todo/updateTodo/${id}`, { completed: !current });
      setTodos(prev => prev.map(t => t._id === id ? { ...t, completed: !current } : t));
      showToast(!current ? "Task completed! 🎉" : "Marked as pending");
    } catch { showToast("Update failed", "error"); }
  };

  const deleteTodo = async (id) => {
    try {
      const deleted = todos.find(t => t._id === id);
      await axios.delete(`${TODO_API_BASE_URL}/todo/deleteTodo/${id}`);
      setTodos(prev => prev.filter(t => t._id !== id));
      showToast("Task deleted"); setConfirmDelete(null);
      logError(null, "Dashboard", "task_deleted", `Task deleted by ${user.email}: ${deleted?.program || id}`);
    } catch { 
      showToast("Delete failed", "error");
      logError(null, "Dashboard", "error", "Task delete failed — server error");
    }
  };
  const startEdit = (t) => {
    setEditId(t._id); setDate(t.date); setTime(t.time); setProgram(t.program);
    setEmoji(t.emoji || ""); setAlarm(t.alarm || false);
    setPriority(t.priority || "Medium"); setCategory(t.category || "Work"); setNote(t.note || "");
    setShowForm(true); window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const today        = new Date().toISOString().split("T")[0];
  const totalCount   = todos.length;
  const doneCount    = todos.filter(t => t.completed).length;
  const todayCount   = todos.filter(t => t.date === today).length;
  const missedCount  = todos.filter(t => !t.completed && t.date < today).length;
  const upcomingCount= todos.filter(t => t.date > today).length;

  const greeting = new Date().getHours() < 12 ? "Good Morning" : new Date().getHours() < 18 ? "Good Afternoon" : "Good Evening";

  const filtered = todos.filter(t =>
    t.program.toLowerCase().includes(search.toLowerCase()) ||
    (t.note || "").toLowerCase().includes(search.toLowerCase())
  );

  const inputStyle = { width: "100%", padding: "10px 13px", borderRadius: 10, border: `1.5px solid ${border}`, background: ibg, color: tp, fontSize: "0.9rem", outline: "none", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: bg, fontFamily: "'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet" />

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, zIndex: 9999, background: toast.type === "error" ? "#ef4444" : "#22c55e", color: "#fff", padding: "12px 20px", borderRadius: 12, fontWeight: 600, fontSize: "0.88rem", boxShadow: "0 8px 32px rgba(0,0,0,0.2)", animation: "fadeSlide 0.3s ease", display: "flex", alignItems: "center", gap: 8 }}>
          {toast.type === "error" ? "⚠️" : "✅"} {toast.msg}
        </div>
      )}

      {/* Confirm delete modal */}
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9998, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: card, borderRadius: 20, padding: 28, width: 340, boxShadow: "0 24px 64px rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize: "2rem", margin: "0 0 10px" }}>🗑️</p>
            <h3 style={{ color: tp, fontWeight: 700, margin: "0 0 8px" }}>Delete this task?</h3>
            <p style={{ color: ts, margin: "0 0 22px", fontSize: "0.85rem" }}>This cannot be undone.</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmDelete(null)} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1.5px solid ${border}`, background: "transparent", color: tp, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Cancel</button>
              <button onClick={() => deleteTodo(confirmDelete)} style={{ flex: 1, padding: 10, borderRadius: 10, border: "none", background: "#ef4444", color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <Sidebar active="Dashboard" darkMode={dm} setDarkMode={setDarkMode} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main style={{ flex: 1, marginLeft: ml, padding: "32px", transition: "margin-left 0.3s", minHeight: "100vh", color: tp }}>
        {/* Header */}
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
          <div>
            <h2 style={{ fontSize: "1.9rem", fontWeight: 800, color: tp, fontFamily: "'Playfair Display', serif", margin: 0 }}>
              {greeting}{user?.username ? `, ${user.username}` : ""}! 👋
            </h2>
            <p style={{ color: ts, margin: "4px 0 0", fontWeight: 500 }}>Here's your productivity overview for today.</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ color: tp }}><LiveClock /></div>
            <button onClick={() => { resetForm(); setShowForm(p => !p); }} style={{ padding: "10px 20px", borderRadius: 12, border: "none", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.4)", fontSize: "0.9rem", fontFamily: "'DM Sans', sans-serif" }}>
              {showForm ? "✕ Cancel" : "+ New Task"}
            </button>
          </div>
        </header>

        {/* Stat cards */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 14, marginBottom: 24 }}>
          {[
            { label: "Total",    val: totalCount,    icon: "📋", grad: "linear-gradient(135deg,#6366f1,#8b5cf6)", sh: "rgba(99,102,241,0.3)" },
            { label: "Today",    val: todayCount,    icon: "📅", grad: "linear-gradient(135deg,#06b6d4,#0284c7)", sh: "rgba(6,182,212,0.3)" },
            { label: "Completed",val: doneCount,     icon: "✅", grad: "linear-gradient(135deg,#10b981,#059669)", sh: "rgba(16,185,129,0.3)" },
            { label: "Missed",   val: missedCount,   icon: "⚠️", grad: "linear-gradient(135deg,#f43f5e,#e11d48)", sh: "rgba(244,63,94,0.3)" },
            { label: "Upcoming", val: upcomingCount, icon: "🚀", grad: "linear-gradient(135deg,#f59e0b,#d97706)", sh: "rgba(245,158,11,0.3)" },
            { label: "Progress", val: null,          icon: null, grad: null, sh: null },
          ].map((c, i) =>
            c.val !== null ? (
              <div key={i} style={{ background: c.grad, color: "#fff", padding: "20px 18px", borderRadius: 16, boxShadow: `0 6px 20px ${c.sh}`, position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", right: -6, top: -6, fontSize: "3rem", opacity: 0.15 }}>{c.icon}</div>
                <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.85, margin: 0 }}>{c.label}</p>
                <h3 style={{ fontSize: "2.2rem", fontWeight: 800, margin: "4px 0 0", fontFamily: "'Playfair Display', serif" }}>{c.val}</h3>
              </div>
            ) : (
              <div key={i} style={{ background: card, padding: "20px 18px", borderRadius: 16, border: `1.5px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ProgressRing done={doneCount} total={totalCount} />
              </div>
            )
          )}
        </section>

        {/* Add/Edit Form */}
        {showForm && (
          <section style={{ marginBottom: 24 }}>
            <div style={{ background: card, borderRadius: 18, padding: 24, border: `1.5px solid ${border}`, boxShadow: `0 4px 20px rgba(0,0,0,${dm ? 0.3 : 0.07})` }}>
              <h3 style={{ color: tp, fontWeight: 700, margin: "0 0 18px", fontSize: "1rem" }}>
                {editId ? "✏️ Edit Task" : "✨ Create New Task"}
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
                {[
                  { label: "📅 Date",   type: "date",   val: date,     set: setDate     },
                  { label: "⏰ Time",   type: "time",   val: time,     set: setTime     },
                  { label: "📝 Task",   type: "text",   val: program,  set: setProgram, ph: "Task name...", span: 2 },
                  { label: "😊 Emoji",  type: "text",   val: emoji,    set: setEmoji,   ph: "🎯" },
                ].map(f => (
                  <div key={f.label} style={f.span ? { gridColumn: `span ${f.span}` } : {}}>
                    <label style={{ fontSize: "0.72rem", fontWeight: 700, color: ts, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>{f.label}</label>
                    <input type={f.type} value={f.val} placeholder={f.ph || ""} onChange={e => f.set(e.target.value)} style={inputStyle} />
                  </div>
                ))}
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 700, color: ts, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>🏷 Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
                    {PRIORITY_OPTIONS.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: "0.72rem", fontWeight: 700, color: ts, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>📂 Category</label>
                  <select value={category} onChange={e => setCategory(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
                    {CATEGORY_OPTIONS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <label style={{ fontSize: "0.72rem", fontWeight: 700, color: ts, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.07em" }}>📌 Note</label>
                  <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Optional notes..." rows={2} style={{ ...inputStyle, resize: "vertical" }} />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: "0.88rem", fontWeight: 600, color: tp }}>🔔 Alarm</span>
                  <button onClick={() => setAlarm(p => !p)} style={{ width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", background: alarm ? "linear-gradient(90deg,#6366f1,#8b5cf6)" : (dm ? "#334155" : "#e2e8f0"), position: "relative", transition: "background 0.3s" }}>
                    <div style={{ width: 18, height: 18, background: "#fff", borderRadius: "50%", position: "absolute", top: 3, left: alarm ? 23 : 3, transition: "left 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)" }} />
                  </button>
                </div>
                <button onClick={addTodo} style={{ padding: "10px 24px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(99,102,241,0.4)", fontFamily: "'DM Sans', sans-serif" }}>
                  {editId ? "Update Task" : "Add Task"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Search */}
        <div style={{ marginBottom: 16, position: "relative" }}>
          <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: ts }}>🔍</span>
          <input type="text" placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ ...inputStyle, paddingLeft: 36, width: "100%", maxWidth: 400 }} />
        </div>

        {/* Task Cards */}
        <section>
          <h3 style={{ color: tp, fontWeight: 700, margin: "0 0 14px", fontSize: "1rem" }}>
            Recent Tasks <span style={{ color: ts, fontWeight: 500, fontSize: "0.85rem" }}>({filtered.length})</span>
          </h3>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 20px", color: ts, background: card, borderRadius: 16, border: `1.5px solid ${border}` }}>
              <p style={{ fontSize: "2.5rem", margin: "0 0 10px" }}>🎯</p>
              <p style={{ fontWeight: 700, color: tp }}>No tasks yet</p>
              <p style={{ fontSize: "0.85rem" }}>Click "+ New Task" to get started!</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 }}>
              {filtered.map(t => {
                const isToday  = t.date === today;
                const isMissed = !t.completed && t.date < today;
                const pc = PRIORITY_COLORS[t.priority || "Medium"];
                return (
                  <div key={t._id} style={{
                    background: card, borderRadius: 14, padding: 18,
                    border: `1.5px solid ${t.completed ? "#10b981" : isMissed ? "#f43f5e50" : isToday ? "#6366f150" : border}`,
                    opacity: t.completed ? 0.75 : 1, position: "relative", overflow: "hidden",
                    transition: "transform 0.15s, box-shadow 0.15s",
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 24px rgba(0,0,0,${dm ? 0.4 : 0.1})`; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
                  >
                    {isToday && !t.completed && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "linear-gradient(90deg,#6366f1,#8b5cf6)" }} />}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <button onClick={() => toggleDone(t._id, t.completed)} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${t.completed ? "#10b981" : border}`, background: t.completed ? "#10b981" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}>
                          {t.completed && <span style={{ color: "#fff", fontSize: "0.65rem", fontWeight: 900 }}>✓</span>}
                        </button>
                        <span style={{ fontSize: "1.3rem" }}>{t.emoji || CATEGORY_ICONS[t.category] || "📌"}</span>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => startEdit(t)} style={{ background: "transparent", border: "none", cursor: "pointer", color: ts, fontSize: "0.85rem", padding: "2px 5px" }}>✏️</button>
                        <button onClick={() => setConfirmDelete(t._id)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#f87171", fontSize: "0.85rem", padding: "2px 5px" }}>🗑️</button>
                      </div>
                    </div>
                    <h4 style={{ color: tp, fontWeight: 700, fontSize: "0.95rem", margin: "10px 0 4px", textDecoration: t.completed ? "line-through" : "none" }}>{t.program}</h4>
                    {t.note && <p style={{ color: ts, fontSize: "0.8rem", margin: "0 0 10px", lineHeight: 1.4 }}>{t.note}</p>}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
                      <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 700, background: pc.bg, color: pc.text }}>
                        <span style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", background: pc.dot, marginRight: 4, verticalAlign: "middle" }} />{t.priority || "Medium"}
                      </span>
                      {t.category && <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 700, background: "#eff6ff", color: "#1d4ed8" }}>{CATEGORY_ICONS[t.category]} {t.category}</span>}
                      {isMissed   && <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 700, background: "#fee2e2", color: "#b91c1c" }}>Missed</span>}
                      {isToday && !t.completed && <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 700, background: "#ede9fe", color: "#7c3aed" }}>Today</span>}
                      {t.alarm    && <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 700, background: "#f0fdf4", color: "#16a34a" }}>🔔</span>}
                    </div>
                    <div style={{ display: "flex", gap: 12, marginTop: 10, paddingTop: 10, borderTop: `1px solid ${border}` }}>
                      <span style={{ fontSize: "0.75rem", color: ts }}>📅 {t.date}</span>
                      <span style={{ fontSize: "0.75rem", color: ts }}>⏰ {t.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <style>{`
        @keyframes fadeSlide { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #6366f1; border-radius: 3px; }
      `}</style>
    </div>
  );
}
