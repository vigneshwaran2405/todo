import React, { useState, useEffect } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import logError from "../utils/errorLogger";
import { TODO_API_BASE_URL } from "../config";

const PRIORITY_OPTIONS = ["Low", "Medium", "High"];
const CATEGORY_OPTIONS = ["Work", "Personal", "Health", "Study", "Other"];
const CATEGORY_ICONS   = { Work:"💼", Personal:"🏠", Health:"💪", Study:"📚", Other:"✨" };
const PRIORITY_COLORS  = {
  Low:    { bg:"#e0f2fe", text:"#0369a1", dot:"#38bdf8" },
  Medium: { bg:"#fef9c3", text:"#a16207", dot:"#facc15" },
  High:   { bg:"#fee2e2", text:"#b91c1c", dot:"#f87171" },
};

export default function Tasks({ darkMode, setDarkMode, sidebarOpen, setSidebarOpen }) {
  const [todos,          setTodos]          = useState([]);
  const [search,         setSearch]         = useState("");
  const [filterPriority, setFilterPriority] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus,   setFilterStatus]   = useState("All");
  const [sortBy,         setSortBy]         = useState("newest");
  const [viewMode,       setViewMode]       = useState("list");
  const [showForm,       setShowForm]       = useState(false);
  const [editTodo,       setEditTodo]       = useState(null);
  const [confirmDelete,  setConfirmDelete]  = useState(null);
  const [toast,          setToast]          = useState(null);
  const [bulkSelected,   setBulkSelected]   = useState([]);
  const [form, setForm] = useState({ date:"", time:"", program:"", emoji:"", alarm:false, priority:"Medium", category:"Work", note:"" });

  const user   = JSON.parse(localStorage.getItem("user"));
  const dm     = darkMode;
  const bg     = dm ? "#0f172a" : "#f1f5f9";
  const card   = dm ? "#1e293b" : "#ffffff";
  const tp     = dm ? "#f1f5f9" : "#1e293b";
  const ts     = dm ? "#94a3b8" : "#64748b";
  const border = dm ? "#334155" : "#e2e8f0";
  const ibg    = dm ? "#0f172a" : "#f8fafc";
  const ml     = sidebarOpen ? 240 : 72;

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const loadTodos = async () => {
    if (!user) return;
    try {
      const res = await fetch(`${TODO_API_BASE_URL}/todo/todos/${user._id}`);
      const data = await res.json();
      setTodos(Array.isArray(data) ? data : []);
    } catch (err) { console.log(err); }
  };

  useEffect(() => { loadTodos(); }, []);

  const resetForm = () => setForm({ date:"", time:"", program:"", emoji:"", alarm:false, priority:"Medium", category:"Work", note:"" });

  const openEdit = (t) => {
    setEditTodo(t);
    setForm({ date:t.date, time:t.time, program:t.program, emoji:t.emoji||"", alarm:t.alarm||false, priority:t.priority||"Medium", category:t.category||"Work", note:t.note||"" });
    setShowForm(true);
  };

  const saveTask = async () => {
    if (!form.date || !form.time || !form.program.trim()) {
      showToast("Date, time & task name required", "error");
      logError(null, "Tasks", "validation_error", "Task submitted with missing date, time or task name");
      return;
    }

    // ← ADD THIS — check if date is actually valid
    const parsed = new Date(form.date);
    if (isNaN(parsed.getTime())) {
      showToast("Invalid date selected", "error");
      logError(null, "Tasks", "validation_error", `Invalid date entered: ${form.date}`);
      return;
    }
    try {
      if (editTodo) {
        await axios.put(`${TODO_API_BASE_URL}/todo/updateTodo/${editTodo._id}`, form);
        showToast("Task updated ✓");
        
      } else {
        await axios.post(`${TODO_API_BASE_URL}/todo/addTodo`, { userId: user._id, ...form });
        showToast("Task added ✓");
        logError(null, "Tasks", "task_added", `New task created by ${user.email}: ${form.program}`);

      }
      resetForm(); setShowForm(false); setEditTodo(null); loadTodos();
    } catch (err) { logError(err, "Tasks", "save_error"); showToast("Error saving", "error"); }
  };

  const toggleDone = async (id, current) => {
    try {
      await axios.put(`${TODO_API_BASE_URL}/todo/updateTodo/${id}`, { completed: !current });
      setTodos(prev => prev.map(t => t._id === id ? { ...t, completed: !current } : t));
      showToast(!current ? "Completed! 🎉" : "Marked as pending");
    } catch { showToast("Update failed", "error"); }
  };

  const deleteTodo = async (id) => {
    try {
      const deleted = todos.find(t => t._id === id);
      await axios.delete(`${TODO_API_BASE_URL}/todo/deleteTodo/${id}`);
      setTodos(prev => prev.filter(t => t._id !== id));
      showToast("Deleted"); setConfirmDelete(null);
      logError(null, "Tasks", "task_deleted", `Task deleted by ${user.email}: ${deleted?.program || id}`);
    } catch { 
      showToast("Delete failed", "error");
      logError(null, "Tasks", "error", "Task delete failed — server error");
    }
  };
  const bulkAction = async (action) => {
    for (const id of bulkSelected) {
      if (action === "delete") await axios.delete(`${TODO_API_BASE_URL}/todo/deleteTodo/${id}`);
      if (action === "done")   await axios.put(`${TODO_API_BASE_URL}/todo/updateTodo/${id}`, { completed: true });
    }
    setBulkSelected([]);
    loadTodos();
    showToast(`${bulkSelected.length} tasks ${action === "delete" ? "deleted" : "completed"}`);
  };

  const today = new Date().toISOString().split("T")[0];

  const filtered = todos
    .filter(t => {
      const s = search.toLowerCase();
      const ms = t.program.toLowerCase().includes(s) || (t.note||"").toLowerCase().includes(s);
      const mst = filterStatus === "All" || (filterStatus === "Done" && t.completed) || (filterStatus === "Pending" && !t.completed) || (filterStatus === "Today" && t.date === today) || (filterStatus === "Missed" && !t.completed && t.date < today);
      const mp  = filterPriority === "All" || t.priority === filterPriority;
      const mc  = filterCategory === "All" || t.category === filterCategory;
      return ms && mst && mp && mc;
    })
    .sort((a, b) => {
      if (sortBy === "newest")   return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === "oldest")   return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === "date")     return a.date.localeCompare(b.date);
      if (sortBy === "priority") return (["High","Medium","Low"].indexOf(a.priority||"Medium")) - (["High","Medium","Low"].indexOf(b.priority||"Medium"));
      return 0;
    });

  const kanbanCols = [
    { key:"today",   label:"⚡ Today",   color:"#f59e0b", items: filtered.filter(t => !t.completed && t.date === today) },
    { key:"pending", label:"📋 Pending", color:"#6366f1", items: filtered.filter(t => !t.completed && t.date > today) },
    { key:"missed",  label:"⚠️ Missed",  color:"#ef4444", items: filtered.filter(t => !t.completed && t.date < today) },
    { key:"done",    label:"✅ Done",    color:"#10b981", items: filtered.filter(t => t.completed) },
  ];

  const inputStyle = { width:"100%", padding:"10px 13px", borderRadius:10, border:`1.5px solid ${border}`, background:ibg, color:tp, fontSize:"0.9rem", outline:"none", boxSizing:"border-box", fontFamily:"'DM Sans', sans-serif" };

  const TaskCard = ({ t }) => {
    const isMissed = !t.completed && t.date < today;
    const isToday  = t.date === today;
    const pc = PRIORITY_COLORS[t.priority || "Medium"];
    const checked = bulkSelected.includes(t._id);
    return (
      <div style={{ background:card, borderRadius:13, padding:"16px", border:`1.5px solid ${t.completed?"#10b981":isMissed?"#f43f5e40":isToday?"#6366f140":border}`, marginBottom:10, position:"relative", transition:"transform 0.15s, box-shadow 0.15s" }}
        onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = `0 6px 18px rgba(0,0,0,${dm?0.3:0.09})`; }}
        onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
      >
        {isToday && !t.completed && <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:"linear-gradient(90deg,#6366f1,#8b5cf6)", borderRadius:"12px 12px 0 0" }} />}
        <div style={{ display:"flex", gap:9, alignItems:"flex-start" }}>
          <input type="checkbox" checked={checked} onChange={() => setBulkSelected(prev => checked ? prev.filter(i=>i!==t._id) : [...prev,t._id])} style={{ marginTop:3, accentColor:"#6366f1", cursor:"pointer", flexShrink:0 }} />
          <button onClick={() => toggleDone(t._id, t.completed)} style={{ width:22, height:22, borderRadius:"50%", border:`2px solid ${t.completed?"#10b981":border}`, background:t.completed?"#10b981":"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.2s" }}>
            {t.completed && <span style={{ color:"#fff", fontSize:"0.62rem", fontWeight:900 }}>✓</span>}
          </button>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8 }}>
              <span style={{ fontWeight:700, color:tp, fontSize:"0.93rem", textDecoration:t.completed?"line-through":"none", opacity:t.completed?0.6:1 }}>
                {t.emoji && <span style={{ marginRight:5 }}>{t.emoji}</span>}{t.program}
              </span>
              <div style={{ display:"flex", gap:3, flexShrink:0 }}>
                <button onClick={() => openEdit(t)} style={{ background:"transparent", border:"none", cursor:"pointer", color:ts, fontSize:"0.82rem", padding:"1px 4px" }}>✏️</button>
                <button onClick={() => setConfirmDelete(t._id)} style={{ background:"transparent", border:"none", cursor:"pointer", color:"#f87171", fontSize:"0.82rem", padding:"1px 4px" }}>🗑️</button>
              </div>
            </div>
            {t.note && <p style={{ color:ts, fontSize:"0.78rem", margin:"3px 0 8px", lineHeight:1.4 }}>{t.note}</p>}
            <div style={{ display:"flex", flexWrap:"wrap", gap:5, marginTop:7 }}>
              <span style={{ padding:"2px 7px", borderRadius:20, fontSize:"0.68rem", fontWeight:700, background:pc.bg, color:pc.text }}>
                <span style={{ display:"inline-block", width:5, height:5, borderRadius:"50%", background:pc.dot, marginRight:3, verticalAlign:"middle" }} />{t.priority||"Medium"}
              </span>
              {t.category && <span style={{ padding:"2px 7px", borderRadius:20, fontSize:"0.68rem", fontWeight:700, background:"#eff6ff", color:"#1d4ed8" }}>{CATEGORY_ICONS[t.category]} {t.category}</span>}
              {isMissed   && <span style={{ padding:"2px 7px", borderRadius:20, fontSize:"0.68rem", fontWeight:700, background:"#fee2e2", color:"#b91c1c" }}>Missed</span>}
              {isToday && !t.completed && <span style={{ padding:"2px 7px", borderRadius:20, fontSize:"0.68rem", fontWeight:700, background:"#ede9fe", color:"#7c3aed" }}>Today</span>}
              {t.alarm && <span style={{ padding:"2px 7px", borderRadius:20, fontSize:"0.68rem", fontWeight:700, background:"#f0fdf4", color:"#16a34a" }}>🔔</span>}
            </div>
            <div style={{ display:"flex", gap:12, marginTop:8 }}>
              <span style={{ fontSize:"0.73rem", color:ts }}>📅 {t.date}</span>
              <span style={{ fontSize:"0.73rem", color:ts }}>⏰ {t.time}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:bg, fontFamily:"'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet" />

      {toast && (
        <div style={{ position:"fixed", top:24, right:24, zIndex:9999, background:toast.type==="error"?"#ef4444":"#22c55e", color:"#fff", padding:"12px 20px", borderRadius:12, fontWeight:600, fontSize:"0.88rem", boxShadow:"0 8px 32px rgba(0,0,0,0.2)", animation:"fadeSlide 0.3s ease", display:"flex", alignItems:"center", gap:8 }}>
          {toast.type==="error"?"⚠️":"✅"} {toast.msg}
        </div>
      )}

      {confirmDelete && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:9998, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <div style={{ background:card, borderRadius:20, padding:28, width:340, boxShadow:"0 24px 64px rgba(0,0,0,0.3)" }}>
            <p style={{ fontSize:"2rem", margin:"0 0 8px" }}>🗑️</p>
            <h3 style={{ color:tp, fontWeight:700, margin:"0 0 8px" }}>Delete this task?</h3>
            <p style={{ color:ts, margin:"0 0 22px", fontSize:"0.85rem" }}>Cannot be undone.</p>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => setConfirmDelete(null)} style={{ flex:1, padding:10, borderRadius:10, border:`1.5px solid ${border}`, background:"transparent", color:tp, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans', sans-serif" }}>Cancel</button>
              <button onClick={() => deleteTodo(confirmDelete)} style={{ flex:1, padding:10, borderRadius:10, border:"none", background:"#ef4444", color:"#fff", fontWeight:700, cursor:"pointer", fontFamily:"'DM Sans', sans-serif" }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <Sidebar active="Tasks" darkMode={dm} setDarkMode={setDarkMode} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main style={{ flex:1, marginLeft:ml, padding:"32px", transition:"margin-left 0.3s", color:tp }}>
        {/* Header */}
        <header style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24, flexWrap:"wrap", gap:12 }}>
          <div>
            <h2 style={{ fontSize:"1.9rem", fontWeight:800, color:tp, fontFamily:"'Playfair Display', serif", margin:0 }}>All Tasks</h2>
            <p style={{ color:ts, margin:"4px 0 0", fontWeight:500 }}>{todos.length} total · {todos.filter(t=>t.completed).length} completed</p>
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={() => setViewMode(v => v==="list"?"kanban":"list")} style={{ padding:"9px 16px", borderRadius:10, border:`1.5px solid ${border}`, background:card, color:tp, fontWeight:600, cursor:"pointer", fontSize:"0.85rem", fontFamily:"'DM Sans', sans-serif" }}>
              {viewMode==="list"?"⬛ Kanban":"☰ List"}
            </button>
            <button onClick={() => { resetForm(); setEditTodo(null); setShowForm(true); }} style={{ padding:"9px 18px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:"0.85rem", boxShadow:"0 4px 14px rgba(99,102,241,0.4)", fontFamily:"'DM Sans', sans-serif" }}>+ Add Task</button>
          </div>
        </header>

        {/* Bulk bar */}
        {bulkSelected.length > 0 && (
          <div style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius:12, padding:"10px 18px", marginBottom:14, display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
            <span style={{ color:"#fff", fontWeight:700, fontSize:"0.88rem" }}>{bulkSelected.length} selected</span>
            <button onClick={() => bulkAction("done")}   style={{ padding:"5px 12px", borderRadius:8, border:"1.5px solid rgba(255,255,255,0.4)", background:"transparent", color:"#fff", fontWeight:600, cursor:"pointer", fontSize:"0.8rem", fontFamily:"'DM Sans', sans-serif" }}>✓ Mark done</button>
            <button onClick={() => bulkAction("delete")} style={{ padding:"5px 12px", borderRadius:8, border:"1.5px solid rgba(255,255,255,0.4)", background:"rgba(239,68,68,0.3)", color:"#fff", fontWeight:600, cursor:"pointer", fontSize:"0.8rem", fontFamily:"'DM Sans', sans-serif" }}>🗑️ Delete</button>
            <button onClick={() => setBulkSelected([])} style={{ padding:"5px 12px", borderRadius:8, border:"none", background:"transparent", color:"rgba(255,255,255,0.6)", cursor:"pointer", fontSize:"0.8rem", fontFamily:"'DM Sans', sans-serif" }}>✕ Clear</button>
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div style={{ background:card, borderRadius:16, padding:22, marginBottom:20, border:`1.5px solid ${border}`, boxShadow:`0 4px 20px rgba(0,0,0,${dm?0.3:0.07})` }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <h3 style={{ color:tp, fontWeight:700, margin:0, fontSize:"1rem" }}>{editTodo?"✏️ Edit Task":"✨ New Task"}</h3>
              <button onClick={() => { setShowForm(false); setEditTodo(null); resetForm(); }} style={{ background:"transparent", border:"none", cursor:"pointer", color:ts, fontSize:"1.4rem" }}>×</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))", gap:12 }}>
              {[
                { label:"📅 Date", type:"date", val:form.date,    set:v=>setForm(f=>({...f,date:v}))     },
                { label:"⏰ Time", type:"time", val:form.time,    set:v=>setForm(f=>({...f,time:v}))     },
              ].map(f => (
                <div key={f.label}>
                  <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>{f.label}</label>
                  <input type={f.type} value={f.val} onChange={e=>f.set(e.target.value)} style={inputStyle} />
                </div>
              ))}
              <div style={{ gridColumn:"span 2" }}>
                <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>📝 Task Name</label>
                <input type="text" value={form.program} onChange={e=>setForm(f=>({...f,program:e.target.value}))} placeholder="Task name..." style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>😊 Emoji</label>
                <input type="text" value={form.emoji} onChange={e=>setForm(f=>({...f,emoji:e.target.value}))} placeholder="🎯" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>🏷 Priority</label>
                <select value={form.priority} onChange={e=>setForm(f=>({...f,priority:e.target.value}))} style={{...inputStyle,cursor:"pointer"}}>
                  {PRIORITY_OPTIONS.map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>📂 Category</label>
                <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={{...inputStyle,cursor:"pointer"}}>
                  {CATEGORY_OPTIONS.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ gridColumn:"span 2" }}>
                <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>📌 Note</label>
                <textarea value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Optional..." rows={2} style={{...inputStyle,resize:"vertical"}} />
              </div>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                <span style={{ fontSize:"0.88rem", fontWeight:600, color:tp }}>🔔 Alarm</span>
                <button onClick={() => setForm(f=>({...f,alarm:!f.alarm}))} style={{ width:44, height:24, borderRadius:12, border:"none", cursor:"pointer", background:form.alarm?"linear-gradient(90deg,#6366f1,#8b5cf6)":(dm?"#334155":"#e2e8f0"), position:"relative", transition:"background 0.3s" }}>
                  <div style={{ width:18, height:18, background:"#fff", borderRadius:"50%", position:"absolute", top:3, left:form.alarm?23:3, transition:"left 0.3s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }} />
                </button>
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <button onClick={() => { setShowForm(false); setEditTodo(null); resetForm(); }} style={{ padding:"9px 16px", borderRadius:10, border:`1.5px solid ${border}`, background:"transparent", color:tp, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans', sans-serif" }}>Cancel</button>
                <button onClick={saveTask} style={{ padding:"9px 22px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", fontWeight:700, cursor:"pointer", boxShadow:"0 4px 14px rgba(99,102,241,0.4)", fontFamily:"'DM Sans', sans-serif" }}>{editTodo?"Update":"Add Task"}</button>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div style={{ background:card, borderRadius:13, padding:"12px 16px", marginBottom:18, border:`1.5px solid ${border}`, display:"flex", flexWrap:"wrap", gap:10, alignItems:"center" }}>
          <div style={{ flex:"1 1 180px", position:"relative" }}>
            <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:ts }}>🔍</span>
            <input type="text" placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} style={{...inputStyle, paddingLeft:30, paddingTop:8, paddingBottom:8}} />
          </div>
          {[
            { val:filterStatus,   set:setFilterStatus,   opts:["All","Today","Pending","Done","Missed"], label:"Status"   },
            { val:filterPriority, set:setFilterPriority, opts:["All",...PRIORITY_OPTIONS],              label:"Priority" },
            { val:filterCategory, set:setFilterCategory, opts:["All",...CATEGORY_OPTIONS],              label:"Category" },
            { val:sortBy,         set:setSortBy,         opts:[["newest","Newest"],["oldest","Oldest"],["date","By Date"],["priority","By Priority"]], label:"Sort" },
          ].map(f => (
            <select key={f.label} value={f.val} onChange={e=>f.set(e.target.value)} style={{ padding:"8px 12px", borderRadius:9, border:`1.5px solid ${border}`, background:ibg, color:tp, fontSize:"0.85rem", outline:"none", cursor:"pointer", fontFamily:"'DM Sans', sans-serif" }}>
              {f.opts.map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o==="All"?`${f.label}: All`:o}</option>)}
            </select>
          ))}
          <span style={{ fontSize:"0.78rem", color:ts, fontWeight:600 }}>{filtered.length} result{filtered.length!==1?"s":""}</span>
        </div>

        {/* List View */}
        {viewMode === "list" && (
          filtered.length === 0
            ? <div style={{ textAlign:"center", padding:"50px 20px", color:ts, background:card, borderRadius:16, border:`1.5px solid ${border}` }}>
                <p style={{ fontSize:"2.5rem", margin:"0 0 10px" }}>🔍</p>
                <p style={{ fontWeight:700, color:tp }}>No tasks found</p>
                <p style={{ fontSize:"0.85rem" }}>Adjust filters or add a new task</p>
              </div>
            : <div>{filtered.map(t => <TaskCard key={t._id} t={t} />)}</div>
        )}

        {/* Kanban */}
        {viewMode === "kanban" && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(240px, 1fr))", gap:14, alignItems:"start" }}>
            {kanbanCols.map(col => (
              <div key={col.key} style={{ background:card, borderRadius:14, border:`1.5px solid ${border}`, overflow:"hidden" }}>
                <div style={{ padding:"12px 14px", borderBottom:`1.5px solid ${border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontWeight:700, color:tp, fontSize:"0.88rem" }}>{col.label}</span>
                  <span style={{ width:22, height:22, borderRadius:"50%", background:col.color, color:"#fff", fontSize:"0.7rem", fontWeight:800, display:"flex", alignItems:"center", justifyContent:"center" }}>{col.items.length}</span>
                </div>
                <div style={{ padding:"10px", maxHeight:460, overflowY:"auto" }}>
                  {col.items.length === 0
                    ? <p style={{ color:ts, fontSize:"0.78rem", textAlign:"center", padding:"18px 0" }}>Empty</p>
                    : col.items.map(t => <TaskCard key={t._id} t={t} />)
                  }
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <style>{`@keyframes fadeSlide{from{transform:translateX(30px);opacity:0}to{transform:translateX(0);opacity:1}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
