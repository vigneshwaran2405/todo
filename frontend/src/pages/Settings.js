import React, { useState } from "react";
import axios from "axios";
import Sidebar from "../components/Sidebar";
import { TODO_API_BASE_URL } from "../config";

const AVATAR_COLORS = ["#6366f1","#ec4899","#10b981","#f59e0b","#ef4444","#8b5cf6","#06b6d4","#f97316"];

export default function Settings({ darkMode, setDarkMode, sidebarOpen, setSidebarOpen }) {
  const storedUser = JSON.parse(localStorage.getItem("user")) || {};
  const [user,setUser]       = useState(storedUser);
  const [tab,setTab]        = useState("profile");
  const [toast,setToast]      = useState(null);

  const [username,setUsername]     = useState(storedUser.username || "");
  const [email,setEmail]        = useState(storedUser.email || "");
  const [bio,setBio]          = useState(storedUser.bio || "");
  const [avatarColor,setAvatarColor]  = useState(storedUser.avatarColor || "#6366f1");

  const [currentPass,setCurrentPass]  = useState("");
  const [newPass,setNewPass]      = useState("");
  const [confirmPass,setConfirmPass]  = useState("");
  const [showPasses,setShowPasses]   = useState({ cur:false, nw:false, cn:false });

  // Preferences
  const [prefs, setPrefs] = useState({
    emailNotifications:  storedUser.prefs?.emailNotifications  ?? true,
    alarmSound:          storedUser.prefs?.alarmSound          ?? true,
    weekStartMonday:     storedUser.prefs?.weekStartMonday     ?? false,
    defaultPriority:     storedUser.prefs?.defaultPriority     ?? "Medium",
    defaultCategory:     storedUser.prefs?.defaultCategory     ?? "Work",
    compactView:         storedUser.prefs?.compactView         ?? false,
    showCompletedTasks:  storedUser.prefs?.showCompletedTasks  ?? true,
    language:            storedUser.prefs?.language            ?? "English",
  });

  const dm     = darkMode;
  const bg     = dm ? "#0f172a" : "#f1f5f9";
  const card   = dm ? "#1e293b" : "#ffffff";
  const tp     = dm ? "#f1f5f9" : "#1e293b";
  const ts     = dm ? "#94a3b8" : "#64748b";
  const border = dm ? "#334155" : "#e2e8f0";
  const ibg    = dm ? "#0f172a" : "#f8fafc";
  const ml     = sidebarOpen ? 240 : 72;

  const showToast = (msg, type="success") => { setToast({ msg, type }); setTimeout(()=>setToast(null), 3000); };

  const saveProfile = async () => {
    try {
      await axios.put(`${TODO_API_BASE_URL}/auth/updateProfile/${user._id}`, { username, email, bio, avatarColor });
      const updated = { ...user, username, email, bio, avatarColor };
      localStorage.setItem("user", JSON.stringify(updated));
      setUser(updated);
      showToast("Profile updated ✓");
    } catch { showToast("Error updating profile", "error"); }
  };

  const changePassword = async () => {
    if (!currentPass||!newPass||!confirmPass) return showToast("All fields required", "error");
    if (newPass !== confirmPass)              return showToast("New passwords don't match", "error");
    if (newPass.length < 6)                  return showToast("Min 6 characters", "error");
    try {
      await axios.put(`${TODO_API_BASE_URL}/auth/changePassword/${user._id}`, { currentPass, newPass });
      setCurrentPass(""); setNewPass(""); setConfirmPass("");
      showToast("Password changed ✓");
    } catch (err) { showToast(err.response?.data?.message || "Error changing password", "error"); }
  };

  const savePreferences = () => {
    const updated = { ...user, prefs };
    localStorage.setItem("user", JSON.stringify(updated));
    setUser(updated);
    showToast("Preferences saved ✓");
  };

  const exportJSON = async () => {
    try {
      const res = await fetch(`${TODO_API_BASE_URL}/todo/todos/${user._id}`);
      const todos = await res.json();
      const blob = new Blob([JSON.stringify(todos, null, 2)], { type:"application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `tasks-${new Date().toISOString().split("T")[0]}.json`; a.click();
      showToast("Exported as JSON ✓");
    } catch { showToast("Export failed", "error"); }
  };

  const exportCSV = async () => {
    try {
      const res = await fetch(`${TODO_API_BASE_URL}/todo/todos/${user._id}`);
      const todos = await res.json();
      const header = "Program,Date,Time,Priority,Category,Completed,Note\n";
      const rows = todos.map(t => `"${t.program}","${t.date}","${t.time}","${t.priority||""}","${t.category||""}","${t.completed}","${(t.note||"").replace(/"/g,'""')}"`).join("\n");
      const blob = new Blob([header+rows], { type:"text/csv" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `tasks-${new Date().toISOString().split("T")[0]}.csv`; a.click();
      showToast("Exported as CSV ✓");
    } catch { showToast("Export failed", "error"); }
  };

  const deleteAllTasks = async () => {
    if (!window.confirm("Delete ALL tasks? This cannot be undone.")) return;
    try {
      await axios.delete(`${TODO_API_BASE_URL}/todo/deleteAll/${user._id}`);
      showToast("All tasks deleted");
    } catch { showToast("Error deleting tasks", "error"); }
  };

  const inputStyle = { width:"100%", padding:"11px 14px", borderRadius:10, border:`1.5px solid ${border}`, background:ibg, color:tp, fontSize:"0.9rem", outline:"none", boxSizing:"border-box", fontFamily:"'DM Sans', sans-serif" };

  const Toggle = ({ val, onChange, label, desc }) => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"13px 0", borderBottom:`1px solid ${border}` }}>
      <div>
        <p style={{ color:tp, fontWeight:600, fontSize:"0.88rem", margin:0 }}>{label}</p>
        {desc && <p style={{ color:ts, fontSize:"0.75rem", margin:"2px 0 0" }}>{desc}</p>}
      </div>
      <button onClick={onChange} style={{ width:46, height:25, borderRadius:13, border:"none", cursor:"pointer", background:val?"linear-gradient(90deg,#6366f1,#8b5cf6)":(dm?"#334155":"#e2e8f0"), position:"relative", transition:"background 0.3s", flexShrink:0 }}>
        <div style={{ width:19, height:19, background:"#fff", borderRadius:"50%", position:"absolute", top:3, left:val?24:3, transition:"left 0.3s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }}/>
      </button>
    </div>
  );

  const TABS = [
    { key:"profile",     label:"👤 Profile"     },
    { key:"password",    label:"🔒 Password"    },
    { key:"preferences", label:"⚙️ Preferences" },
    { key:"appearance",  label:"🎨 Appearance"  },
    { key:"data",        label:"💾 Data"        },
  ];

  const getStrength = (p) => { let s=0; if(p.length>=8)s++; if(/[A-Z]/.test(p))s++; if(/[0-9]/.test(p))s++; if(/[^a-zA-Z0-9]/.test(p))s++; return s; };
  const strength = getStrength(newPass);
  const strengthColors = ["","#ef4444","#f59e0b","#3b82f6","#10b981"];
  const strengthLabels = ["","Weak","Fair","Good","Strong"];

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:bg, fontFamily:"'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet"/>

      {toast && (
        <div style={{ position:"fixed", top:24, right:24, zIndex:9999, background:toast.type==="error"?"#ef4444":"#22c55e", color:"#fff", padding:"12px 20px", borderRadius:12, fontWeight:600, fontSize:"0.88rem", boxShadow:"0 8px 32px rgba(0,0,0,0.2)", animation:"fadeSlide 0.3s ease", display:"flex", alignItems:"center", gap:8 }}>
          {toast.type==="error"?"⚠️":"✅"} {toast.msg}
        </div>
      )}

      <Sidebar active="Settings" darkMode={dm} setDarkMode={setDarkMode} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}/>

      <main style={{ flex:1, marginLeft:ml, padding:"32px", transition:"margin-left 0.3s", color:tp }}>
        <header style={{ marginBottom:24 }}>
          <h2 style={{ fontSize:"1.9rem", fontWeight:800, color:tp, fontFamily:"'Playfair Display', serif", margin:0 }}>Settings</h2>
          <p style={{ color:ts, margin:"4px 0 0", fontWeight:500 }}>Manage your account and preferences</p>
        </header>

        <div style={{ display:"flex", gap:20, alignItems:"flex-start" }}>
          {/* Tab sidebar */}
          <div style={{ width:190, background:card, borderRadius:14, border:`1.5px solid ${border}`, padding:"8px", flexShrink:0 }}>
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{ width:"100%", padding:"10px 12px", borderRadius:9, border:"none", cursor:"pointer", textAlign:"left", fontFamily:"'DM Sans', sans-serif", fontWeight:600, fontSize:"0.86rem", background:tab===t.key?"linear-gradient(135deg,#6366f1,#8b5cf6)":"transparent", color:tab===t.key?"#fff":ts, transition:"all 0.2s", marginBottom:2 }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ flex:1, background:card, borderRadius:16, border:`1.5px solid ${border}`, padding:"26px", boxShadow:`0 2px 16px rgba(0,0,0,${dm?0.3:0.06})` }}>

            {/* PROFILE */}
            {tab === "profile" && (
              <div>
                <h3 style={{ color:tp, fontWeight:700, margin:"0 0 5px", fontSize:"1.05rem" }}>Profile Information</h3>
                <p style={{ color:ts, fontSize:"0.82rem", margin:"0 0 22px" }}>Update your name, email and details</p>

                <div style={{ display:"flex", alignItems:"center", gap:18, marginBottom:24, padding:"18px", background:dm?"#0f172a":"#f8fafc", borderRadius:13, border:`1px solid ${border}` }}>
                  <div style={{ width:68, height:68, borderRadius:"50%", background:avatarColor, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.7rem", fontWeight:800, color:"#fff", flexShrink:0, boxShadow:`0 6px 20px ${avatarColor}50` }}>
                    {username?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <p style={{ color:tp, fontWeight:700, margin:"0 0 8px", fontSize:"0.86rem" }}>Pick avatar color</p>
                    <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                      {AVATAR_COLORS.map(c => (
                        <button key={c} onClick={() => setAvatarColor(c)} style={{ width:26, height:26, borderRadius:"50%", background:c, border:`3px solid ${avatarColor===c?"#fff":"transparent"}`, cursor:"pointer", outline:avatarColor===c?`2px solid ${c}`:"none", transition:"all 0.15s" }}/>
                      ))}
                    </div>
                  </div>
                </div>

                {[
                  { label:"Username", val:username, set:setUsername, type:"text",  ph:"Your display name" },
                  { label:"Email",    val:email,    set:setEmail,    type:"email", ph:"you@example.com"   },
                ].map(f => (
                  <div key={f.label} style={{ marginBottom:16 }}>
                    <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>{f.label}</label>
                    <input type={f.type} value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.ph} style={inputStyle}/>
                  </div>
                ))}
                <div style={{ marginBottom:20 }}>
                  <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>Bio</label>
                  <textarea value={bio} onChange={e=>setBio(e.target.value)} placeholder="Tell us about yourself..." rows={3} style={{...inputStyle, resize:"vertical"}}/>
                </div>
                <button onClick={saveProfile} style={{ padding:"11px 22px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", fontWeight:700, cursor:"pointer", boxShadow:"0 4px 14px rgba(99,102,241,0.4)", fontFamily:"'DM Sans', sans-serif", fontSize:"0.9rem" }}>Save Profile</button>
              </div>
            )}

            {/* PASSWORD */}
            {tab === "password" && (
              <div>
                <h3 style={{ color:tp, fontWeight:700, margin:"0 0 5px", fontSize:"1.05rem" }}>Change Password</h3>
                <p style={{ color:ts, fontSize:"0.82rem", margin:"0 0 22px" }}>Keep your account secure</p>
                {[
                  { label:"Current Password", val:currentPass, set:setCurrentPass, sk:"cur" },
                  { label:"New Password",     val:newPass,     set:setNewPass,     sk:"nw"  },
                  { label:"Confirm Password", val:confirmPass, set:setConfirmPass, sk:"cn"  },
                ].map(f => (
                  <div key={f.label} style={{ marginBottom:f.sk==="nw"?6:16 }}>
                    <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>{f.label}</label>
                    <div style={{ position:"relative" }}>
                      <input type={showPasses[f.sk]?"text":"password"} value={f.val} onChange={e=>f.set(e.target.value)} placeholder="••••••••" style={{...inputStyle, paddingRight:44}}/>
                      <button onClick={() => setShowPasses(p=>({...p,[f.sk]:!p[f.sk]}))} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:ts }}>
                        {showPasses[f.sk]?"🙈":"👁️"}
                      </button>
                    </div>
                    {f.sk==="nw" && newPass.length>0 && (
                      <div style={{ marginTop:6 }}>
                        <div style={{ display:"flex", gap:3, marginBottom:3 }}>
                          {[1,2,3,4].map(i => <div key={i} style={{ flex:1, height:3, borderRadius:2, background:i<=strength?strengthColors[strength]:(dm?"#334155":"#e2e8f0"), transition:"background 0.3s" }}/>)}
                        </div>
                        {strength>0 && <span style={{ fontSize:"0.72rem", color:strengthColors[strength], fontWeight:600 }}>{strengthLabels[strength]} password</span>}
                      </div>
                    )}
                  </div>
                ))}
                <div style={{ background:dm?"#0c2a3e":"#eff6ff", borderRadius:10, padding:"10px 14px", marginBottom:18, border:`1px solid ${dm?"#1d4ed840":"#bfdbfe"}` }}>
                  <p style={{ color:dm?"#7dd3fc":"#1d4ed8", fontSize:"0.8rem", margin:0, fontWeight:600 }}>💡 Use 8+ characters with letters, numbers & symbols.</p>
                </div>
                <button onClick={changePassword} style={{ padding:"11px 22px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", fontWeight:700, cursor:"pointer", boxShadow:"0 4px 14px rgba(99,102,241,0.4)", fontFamily:"'DM Sans', sans-serif", fontSize:"0.9rem" }}>Update Password</button>
              </div>
            )}

            {/* PREFERENCES */}
            {tab === "preferences" && (
              <div>
                <h3 style={{ color:tp, fontWeight:700, margin:"0 0 5px", fontSize:"1.05rem" }}>Preferences</h3>
                <p style={{ color:ts, fontSize:"0.82rem", margin:"0 0 14px" }}>Customize how TaskFlow works for you</p>
                <Toggle val={prefs.emailNotifications} onChange={()=>setPrefs(p=>({...p,emailNotifications:!p.emailNotifications}))} label="Email Notifications" desc="Receive daily summaries by email"/>
                <Toggle val={prefs.alarmSound}         onChange={()=>setPrefs(p=>({...p,alarmSound:!p.alarmSound}))}                 label="Alarm Sound"          desc="Play sound when alarm triggers"/>
                <Toggle val={prefs.weekStartMonday}    onChange={()=>setPrefs(p=>({...p,weekStartMonday:!p.weekStartMonday}))}        label="Week Starts Monday"   desc="Affects calendar views"/>
                <Toggle val={prefs.compactView}        onChange={()=>setPrefs(p=>({...p,compactView:!p.compactView}))}               label="Compact View"         desc="Smaller task cards"/>
                <Toggle val={prefs.showCompletedTasks} onChange={()=>setPrefs(p=>({...p,showCompletedTasks:!p.showCompletedTasks}))} label="Show Completed Tasks" desc="Display done tasks in list"/>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginTop:18 }}>
                  {[
                    { label:"Default Priority", key:"defaultPriority", opts:["Low","Medium","High"] },
                    { label:"Default Category", key:"defaultCategory", opts:["Work","Personal","Health","Study","Other"] },
                    { label:"Language",         key:"language",        opts:["English","Tamil","Hindi","French","Spanish"] },
                  ].map(s => (
                    <div key={s.key}>
                      <label style={{ fontSize:"0.72rem", fontWeight:700, color:ts, display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.07em" }}>{s.label}</label>
                      <select value={prefs[s.key]} onChange={e=>setPrefs(p=>({...p,[s.key]:e.target.value}))} style={{...inputStyle,cursor:"pointer"}}>
                        {s.opts.map(o=><option key={o}>{o}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <button onClick={savePreferences} style={{ marginTop:22, padding:"11px 22px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", fontWeight:700, cursor:"pointer", boxShadow:"0 4px 14px rgba(99,102,241,0.4)", fontFamily:"'DM Sans', sans-serif", fontSize:"0.9rem" }}>Save Preferences</button>
              </div>
            )}

            {/* APPEARANCE */}
            {tab === "appearance" && (
              <div>
                <h3 style={{ color:tp, fontWeight:700, margin:"0 0 5px", fontSize:"1.05rem" }}>Appearance</h3>
                <p style={{ color:ts, fontSize:"0.82rem", margin:"0 0 20px" }}>Personalize your workspace look</p>
                <p style={{ color:tp, fontWeight:600, margin:"0 0 12px", fontSize:"0.88rem" }}>Theme</p>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:24 }}>
                  {[
                    { key:false, label:"☀️ Light Mode", desc:"Clean & bright",   preview:["#f1f5f9","#ffffff","#1e293b"] },
                    { key:true,  label:"🌙 Dark Mode",  desc:"Easy on the eyes", preview:["#0f172a","#1e293b","#f1f5f9"] },
                  ].map(t => (
                    <button key={String(t.key)} onClick={() => setDarkMode(t.key)} style={{ padding:"16px", borderRadius:12, border:`2px solid ${dm===t.key?"#6366f1":border}`, background:dm===t.key?(dm?"#1a1f35":"#f0f0ff"):"transparent", cursor:"pointer", textAlign:"left", fontFamily:"'DM Sans', sans-serif" }}>
                      <div style={{ display:"flex", gap:4, marginBottom:8 }}>
                        {t.preview.map((c,i) => <div key={i} style={{ width:18, height:18, borderRadius:4, background:c, border:"1px solid rgba(0,0,0,0.1)" }}/>)}
                      </div>
                      <p style={{ color:tp, fontWeight:700, margin:"0 0 2px", fontSize:"0.86rem" }}>{t.label}</p>
                      <p style={{ color:ts, fontSize:"0.74rem", margin:0 }}>{t.desc}</p>
                      {dm===t.key && <span style={{ fontSize:"0.7rem", color:"#6366f1", fontWeight:700 }}>✓ Active</span>}
                    </button>
                  ))}
                </div>
                <p style={{ color:tp, fontWeight:600, margin:"0 0 12px", fontSize:"0.88rem" }}>Accent Colors (coming soon)</p>
                <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                  {AVATAR_COLORS.map(c => (
                    <button key={c} onClick={() => showToast("Custom accent colors coming soon!")} style={{ width:34, height:34, borderRadius:"50%", background:c, border:"3px solid transparent", cursor:"pointer", transition:"transform 0.15s", boxShadow:`0 3px 10px ${c}50` }}
                      onMouseEnter={e=>e.currentTarget.style.transform="scale(1.2)"}
                      onMouseLeave={e=>e.currentTarget.style.transform=""}/>
                  ))}
                </div>
              </div>
            )}

            {/* DATA */}
            {tab === "data" && (
              <div>
                <h3 style={{ color:tp, fontWeight:700, margin:"0 0 5px", fontSize:"1.05rem" }}>Data Management</h3>
                <p style={{ color:ts, fontSize:"0.82rem", margin:"0 0 22px" }}>Export, backup or delete your data</p>
                {[
                  { icon:"📤", title:"Export as JSON", desc:"Download all tasks as a JSON backup file.", btnLabel:"Export JSON", btnColor:"#6366f1", action:exportJSON,      danger:false },
                  { icon:"📊", title:"Export as CSV",  desc:"Download tasks in spreadsheet-friendly CSV format.", btnLabel:"Export CSV",  btnColor:"#10b981", action:exportCSV,       danger:false },
                  { icon:"🗑️", title:"Delete All Tasks", desc:"Permanently delete all your tasks. Cannot be undone.", btnLabel:"Delete All", btnColor:"#ef4444", action:deleteAllTasks, danger:true  },
                ].map(item => (
                  <div key={item.title} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"18px", borderRadius:13, border:`1.5px solid ${item.danger?"#ef444330":border}`, marginBottom:14, background:item.danger?(dm?"#2d0a0a":"#fff5f5"):"transparent" }}>
                    <div style={{ display:"flex", gap:13, alignItems:"flex-start" }}>
                      <span style={{ fontSize:"1.5rem" }}>{item.icon}</span>
                      <div>
                        <p style={{ color:tp, fontWeight:700, margin:"0 0 3px", fontSize:"0.92rem" }}>{item.title}</p>
                        <p style={{ color:ts, fontSize:"0.8rem", margin:0, maxWidth:320 }}>{item.desc}</p>
                      </div>
                    </div>
                    <button onClick={item.action} style={{ padding:"9px 16px", borderRadius:9, border:"none", background:item.btnColor, color:"#fff", fontWeight:700, cursor:"pointer", fontSize:"0.8rem", flexShrink:0, fontFamily:"'DM Sans', sans-serif", boxShadow:`0 3px 10px ${item.btnColor}50` }}>
                      {item.btnLabel}
                    </button>
                  </div>
                ))}
                <div style={{ marginTop:4, padding:"14px", borderRadius:11, background:dm?"#0c2a3e":"#eff6ff", border:`1px solid ${dm?"#1d4ed840":"#bfdbfe"}` }}>
                  <p style={{ color:dm?"#7dd3fc":"#1d4ed8", fontSize:"0.8rem", margin:0, fontWeight:600 }}>🔐 Your data is stored securely and never shared with third parties.</p>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>
      <style>{`@keyframes fadeSlide{from{transform:translateX(30px);opacity:0}to{transform:translateX(0);opacity:1}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
