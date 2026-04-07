import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { TODO_API_BASE_URL } from "../config";

const DAYS    = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MONTHS  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CAT_COLORS  = { Work:"#6366f1", Personal:"#ec4899", Health:"#10b981", Study:"#f59e0b", Other:"#64748b" };
const PRI_COLORS  = { Low:"#38bdf8", Medium:"#facc15", High:"#f87171" };

function StatCard({ icon, label, value, sub, color, card, tp, ts, border }) {
  return (
    <div style={{ background:card, borderRadius:14, padding:"18px", border:`1.5px solid ${border}`, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", right:-8, top:-8, fontSize:"3rem", opacity:0.08 }}>{icon}</div>
      <div style={{ width:36, height:36, borderRadius:10, background:`${color}22`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.1rem", marginBottom:10 }}>{icon}</div>
      <p style={{ fontSize:"0.72rem", fontWeight:700, color:ts, textTransform:"uppercase", letterSpacing:"0.07em", margin:0 }}>{label}</p>
      <h3 style={{ fontSize:"1.9rem", fontWeight:800, color:tp, margin:"3px 0 2px", fontFamily:"'Playfair Display', serif" }}>{value}</h3>
      {sub && <p style={{ fontSize:"0.75rem", color:ts, margin:0 }}>{sub}</p>}
    </div>
  );
}

function DonutChart({ data, size=130 }) {
  const total = data.reduce((s,d) => s+d.value, 0);
  if (total === 0) return <div style={{ width:size, height:size, borderRadius:"50%", background:"#e2e8f0", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.75rem", color:"#94a3b8" }}>No data</div>;
  const r=size/2-12, cx=size/2, cy=size/2, circ=2*Math.PI*r;
  let offset=0;
  const segs = data.filter(d=>d.value>0).map(d => {
    const pct=d.value/total;
    const s = { ...d, pct, offset, dash:pct*circ, gap:(1-pct)*circ };
    offset += pct; return s;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e2e8f0" strokeWidth={11}/>
      {segs.map((seg,i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={seg.color} strokeWidth={11}
          strokeDasharray={`${seg.dash} ${seg.gap}`} strokeDashoffset={-seg.offset*circ}
          transform={`rotate(-90 ${cx} ${cy})`} style={{ transition:"stroke-dasharray 0.8s ease" }}/>
      ))}
      <text x={cx} y={cy-4} textAnchor="middle" fontSize={20} fontWeight={800} fill="#1e293b">{total}</text>
      <text x={cx} y={cy+13} textAnchor="middle" fontSize={10} fill="#94a3b8" fontWeight={600}>TOTAL</text>
    </svg>
  );
}

export default function Analytics({ darkMode, setDarkMode, sidebarOpen, setSidebarOpen }) {
  const [todos, setTodos] = useState([]);
  const [range, setRange] = useState("7");
  const user = JSON.parse(localStorage.getItem("user"));
  const dm     = darkMode;
  const bg     = dm ? "#0f172a" : "#f1f5f9";
  const card   = dm ? "#1e293b" : "#ffffff";
  const tp     = dm ? "#f1f5f9" : "#1e293b";
  const ts     = dm ? "#94a3b8" : "#64748b";
  const border = dm ? "#334155" : "#e2e8f0";
  const ml     = sidebarOpen ? 240 : 72;

  useEffect(() => {
    if (!user) return;
    fetch(`${TODO_API_BASE_URL}/todo/todos/${user._id}`)
      .then(r => r.json())
      .then(d => setTodos(Array.isArray(d) ? d : []));
  }, []);

  const todayStr = new Date().toISOString().split("T")[0];

  const ranged = todos.filter(t => {
    if (range === "all") return true;
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - parseInt(range));
    return new Date(t.date) >= cutoff;
  });

  const total    = ranged.length;
  const done     = ranged.filter(t => t.completed).length;
  const missed   = ranged.filter(t => !t.completed && t.date < todayStr).length;
  const pending  = ranged.filter(t => !t.completed && t.date >= todayStr).length;
  const rate     = total === 0 ? 0 : Math.round((done/total)*100);

  const streak = (() => {
    let s=0, d=new Date();
    while (true) {
      const ds = d.toISOString().split("T")[0];
      const dt = todos.filter(t => t.date === ds);
      if (dt.length === 0 || dt.some(t => !t.completed)) break;
      s++; d.setDate(d.getDate()-1);
    }
    return s;
  })();

  const weekData = Array.from({length:7}, (_,i) => {
    const d = new Date(); d.setDate(d.getDate()-(6-i));
    const ds = d.toISOString().split("T")[0];
    const dt = todos.filter(t => t.date === ds);
    return { idx: d.getDay(), total:dt.length, done:dt.filter(t=>t.completed).length };
  });

  const catData = Object.entries(CAT_COLORS).map(([cat,color]) => ({ label:cat, value:ranged.filter(t=>t.category===cat).length, color }));
  const priData = Object.entries(PRI_COLORS).map(([pri,color]) => ({ label:pri, value:ranged.filter(t=>t.priority===pri).length, color }));

  const monthlyData = Array.from({length:6}, (_,i) => {
    const d=new Date(); d.setMonth(d.getMonth()-(5-i));
    const m=d.getMonth(), y=d.getFullYear();
    const mt = todos.filter(t => { const td=new Date(t.date); return td.getMonth()===m && td.getFullYear()===y; });
    return { label:MONTHS[m], total:mt.length, done:mt.filter(t=>t.completed).length };
  });
  const maxM = Math.max(...monthlyData.map(d=>d.total), 1);
  const maxW = Math.max(...weekData.map(d=>d.total), 1);

  const score = Math.min(100, Math.round(rate*0.5 + Math.min(streak*10,30) + Math.min(total*2,20)));
  const grade = score>=80?"A":score>=60?"B":score>=40?"C":"D";
  const gradeColor = score>=80?"#10b981":score>=60?"#6366f1":score>=40?"#f59e0b":"#ef4444";
  const r54=54, c54=2*Math.PI*r54;

  const recent = [...todos].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,8);

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:bg, fontFamily:"'DM Sans', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&family=Playfair+Display:wght@700;800&display=swap" rel="stylesheet"/>
      <Sidebar active="Analytics" darkMode={dm} setDarkMode={setDarkMode} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen}/>

      <main style={{ flex:1, marginLeft:ml, padding:"32px", transition:"margin-left 0.3s", color:tp }}>
        {/* Header */}
        <header style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24, flexWrap:"wrap", gap:12 }}>
          <div>
            <h2 style={{ fontSize:"1.9rem", fontWeight:800, color:tp, fontFamily:"'Playfair Display', serif", margin:0 }}>Analytics</h2>
            <p style={{ color:ts, margin:"4px 0 0", fontWeight:500 }}>Your productivity at a glance</p>
          </div>
          <div style={{ display:"flex", background:card, borderRadius:10, border:`1.5px solid ${border}`, overflow:"hidden" }}>
            {[["7","7 days"],["30","30 days"],["all","All time"]].map(([val,label]) => (
              <button key={val} onClick={() => setRange(val)} style={{ padding:"8px 16px", border:"none", cursor:"pointer", fontWeight:600, fontSize:"0.82rem", fontFamily:"'DM Sans', sans-serif", background:range===val?"linear-gradient(135deg,#6366f1,#8b5cf6)":"transparent", color:range===val?"#fff":ts, transition:"all 0.2s" }}>{label}</button>
            ))}
          </div>
        </header>

        {/* KPI cards */}
        <section style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:14, marginBottom:22 }}>
          {[
            { icon:"📋", label:"Total",       value:total,   sub:"in range",       color:"#6366f1" },
            { icon:"✅", label:"Completed",   value:done,    sub:`${rate}% rate`,  color:"#10b981" },
            { icon:"⏳", label:"Pending",     value:pending, sub:"upcoming",       color:"#f59e0b" },
            { icon:"⚠️", label:"Missed",      value:missed,  sub:"overdue",        color:"#ef4444" },
            { icon:"🔥", label:"Streak",      value:`${streak}d`, sub:"days in a row", color:"#f97316" },
            { icon:"📈", label:"Completion",  value:`${rate}%`,   sub:"success rate",  color:"#8b5cf6" },
          ].map((c,i) => <StatCard key={i} {...c} card={card} tp={tp} ts={ts} border={border} />)}
        </section>

        {/* Row 1: Week + Donuts */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:18, marginBottom:18 }}>
          {/* Weekly */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>📅 This Week</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 14px" }}>Tasks per day</p>
            <div style={{ display:"flex", alignItems:"flex-end", gap:6, height:160, paddingTop:10 }}>
              {weekData.map((d,i) => {
                const bH = Math.max(4, (d.total/maxW)*120);
                const dH = Math.max(0, (d.done/maxW)*120);
                const isToday = i === new Date().getDay();
                return (
                  <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                    <span style={{ fontSize:"0.66rem", fontWeight:700, color:ts }}>{d.total||""}</span>
                    <div style={{ width:"100%", height:bH, borderRadius:"5px 5px 0 0", background:dm?"#334155":"#e2e8f0", position:"relative", overflow:"hidden" }}>
                      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:dH, background:isToday?"linear-gradient(180deg,#8b5cf6,#6366f1)":"linear-gradient(180deg,#10b981,#059669)", transition:"height 0.8s ease" }}/>
                    </div>
                    <span style={{ fontSize:"0.66rem", fontWeight:isToday?800:600, color:isToday?"#6366f1":ts }}>{DAYS[d.idx]}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category donut */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>📂 By Category</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 14px" }}>Task distribution</p>
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
              <DonutChart data={catData} size={120}/>
              <div style={{ flex:1 }}>
                {catData.filter(d=>d.value>0).map(d => (
                  <div key={d.label} style={{ display:"flex", alignItems:"center", gap:7, marginBottom:6 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:d.color, flexShrink:0 }}/>
                    <span style={{ fontSize:"0.75rem", color:ts, flex:1 }}>{d.label}</span>
                    <span style={{ fontSize:"0.75rem", fontWeight:700, color:tp }}>{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Priority */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>🏷 By Priority</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 14px" }}>Urgency breakdown</p>
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
              <DonutChart data={priData} size={120}/>
              <div style={{ flex:1 }}>
                {priData.map(d => (
                  <div key={d.label} style={{ marginBottom:9 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                      <span style={{ fontSize:"0.75rem", color:ts }}>{d.label}</span>
                      <span style={{ fontSize:"0.75rem", fontWeight:700, color:tp }}>{d.value}</span>
                    </div>
                    <div style={{ height:5, borderRadius:3, background:dm?"#334155":"#e2e8f0" }}>
                      <div style={{ height:"100%", width:`${total===0?0:(d.value/total)*100}%`, background:d.color, borderRadius:3, transition:"width 0.8s" }}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Monthly trend + Activity */}
        <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:18, marginBottom:18 }}>
          {/* Monthly bars */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>📊 Monthly Trend</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 18px" }}>Last 6 months — total vs completed</p>
            <div style={{ display:"flex", alignItems:"flex-end", gap:10 }}>
              {monthlyData.map((m,i) => {
                const tH = Math.max(4, (m.total/maxM)*140);
                const dH = Math.max(0, (m.done/maxM)*140);
                return (
                  <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                    <span style={{ fontSize:"0.66rem", color:ts, fontWeight:600 }}>{m.total}</span>
                    <div style={{ width:"100%", height:tH, borderRadius:"5px 5px 0 0", background:dm?"#334155":"#e2e8f0", position:"relative", overflow:"hidden" }}>
                      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:dH, background:"linear-gradient(180deg,#6366f1,#8b5cf6)", transition:"height 0.8s ease" }}/>
                    </div>
                    <span style={{ fontSize:"0.66rem", color:ts, fontWeight:600 }}>{m.label}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display:"flex", gap:14, marginTop:14 }}>
              {[{color:dm?"#334155":"#e2e8f0",label:"Total"},{color:"#6366f1",label:"Completed"}].map(l=>(
                <div key={l.label} style={{ display:"flex", alignItems:"center", gap:5 }}>
                  <div style={{ width:10, height:10, borderRadius:2, background:l.color }}/>
                  <span style={{ fontSize:"0.72rem", color:ts }}>{l.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent activity */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>⚡ Recent Activity</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 14px" }}>Latest added tasks</p>
            <div>
              {recent.length===0 ? <p style={{ color:ts, fontSize:"0.82rem" }}>No tasks yet</p> :
                recent.map(t => (
                  <div key={t._id} style={{ display:"flex", alignItems:"center", gap:9, padding:"8px 0", borderBottom:`1px solid ${border}` }}>
                    <div style={{ width:7, height:7, borderRadius:"50%", background:t.completed?"#10b981":!t.completed&&t.date<todayStr?"#ef4444":"#6366f1", flexShrink:0 }}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <p style={{ color:tp, fontWeight:600, fontSize:"0.8rem", margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", textDecoration:t.completed?"line-through":"none", opacity:t.completed?0.6:1 }}>
                        {t.emoji&&<span style={{ marginRight:4 }}>{t.emoji}</span>}{t.program}
                      </p>
                      <p style={{ color:ts, fontSize:"0.7rem", margin:"1px 0 0" }}>{t.date} · {t.category||"Other"}</p>
                    </div>
                    <span style={{ fontSize:"0.68rem", fontWeight:700, padding:"2px 6px", borderRadius:20, background:t.completed?"#10b98120":"#6366f120", color:t.completed?"#10b981":"#6366f1", flexShrink:0 }}>
                      {t.completed?"Done":"Open"}
                    </span>
                  </div>
                ))
              }
            </div>
          </div>
        </div>

        {/* Row 3: Category bars + Score */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:18 }}>
          {/* Category completion */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>📂 Completion by Category</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 18px" }}>Done tasks per category</p>
            {Object.entries(CAT_COLORS).map(([cat,color]) => {
              const ct = ranged.filter(t=>t.category===cat);
              const cd = ct.filter(t=>t.completed).length;
              const maxCat = Math.max(...Object.keys(CAT_COLORS).map(c=>ranged.filter(t=>t.category===c&&t.completed).length),1);
              return (
                <div key={cat} style={{ marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                    <span style={{ fontSize:"0.78rem", fontWeight:600, color:ts }}>{cat} ({cd}/{ct.length})</span>
                    <span style={{ fontSize:"0.78rem", fontWeight:700, color:tp }}>{cd}</span>
                  </div>
                  <div style={{ height:7, borderRadius:4, background:dm?"#334155":"#e2e8f0" }}>
                    <div style={{ height:"100%", width:`${maxCat===0?0:(cd/maxCat)*100}%`, background:color, borderRadius:4, transition:"width 0.8s" }}/>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Score */}
          <div style={{ background:card, borderRadius:16, padding:"20px", border:`1.5px solid ${border}` }}>
            <h3 style={{ color:tp, fontWeight:700, fontSize:"0.92rem", margin:"0 0 3px" }}>🎯 Productivity Score</h3>
            <p style={{ color:ts, fontSize:"0.75rem", margin:"0 0 18px" }}>Based on completion, streak & volume</p>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:18 }}>
              <svg width={140} height={140} viewBox="0 0 140 140">
                <circle cx={70} cy={70} r={r54} fill="none" stroke={dm?"#334155":"#e2e8f0"} strokeWidth={12}/>
                <circle cx={70} cy={70} r={r54} fill="none" stroke={gradeColor} strokeWidth={12}
                  strokeDasharray={`${(score/100)*c54} ${c54}`} strokeDashoffset={c54*0.25}
                  strokeLinecap="round" style={{ transition:"stroke-dasharray 1s ease" }}/>
                <text x={70} y={63} textAnchor="middle" fontSize={26} fontWeight={900} fill={gradeColor}>{grade}</text>
                <text x={70} y={82} textAnchor="middle" fontSize={14} fontWeight={700} fill={tp}>{score}</text>
                <text x={70} y={96} textAnchor="middle" fontSize={10} fill="#94a3b8">/ 100</text>
              </svg>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:9 }}>
              {[
                { label:"Completion Rate", val:`${rate}%`,       icon:"✅" },
                { label:"Streak",          val:`${streak} days`, icon:"🔥" },
                { label:"This Week",       val:weekData.reduce((s,d)=>s+d.total,0), icon:"📅" },
                { label:"Avg/Day",         val:total===0?0:(total/Math.max(parseInt(range)||1,1)).toFixed(1), icon:"📊" },
              ].map(s => (
                <div key={s.label} style={{ background:dm?"#0f172a":"#f8fafc", borderRadius:9, padding:"10px 12px", border:`1px solid ${border}` }}>
                  <span style={{ fontSize:"0.9rem" }}>{s.icon}</span>
                  <p style={{ color:tp, fontWeight:700, fontSize:"1rem", margin:"3px 0 1px" }}>{s.val}</p>
                  <p style={{ color:ts, fontSize:"0.7rem", margin:0 }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <style>{`*{box-sizing:border-box}`}</style>
    </div>
  );
}
