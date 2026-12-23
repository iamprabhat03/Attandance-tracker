import React, { useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, signOut, onAuthStateChanged
} from "firebase/auth";
import {
  collection, addDoc, getDocs, deleteDoc, doc, updateDoc,
  query, orderBy, serverTimestamp
} from "firebase/firestore";
import {
  Activity, BookOpen, CalendarDays, ChartNoAxesCombined, Check,
  ChevronDown, Cloud, Download, GraduationCap, LogOut, Plus,
  Settings, ShieldCheck, Trash2, Upload, X, Pencil, Menu
} from "lucide-react";
import { auth, db, firebaseConfigured } from "./firebase";

const SUBJECTS = [
  { name: "OOPS", type: "Main" },
  { name: "Data Structure", type: "Main" },
  { name: "Discrete Structure", type: "Main" },
  { name: "EEE", type: "Main" },
  { name: "Digital System", type: "Main" },
  { name: "QA", type: "Other" },
  { name: "COE", type: "Other" },
  { name: "RT", type: "Other" },
  { name: "Verbal Ability", type: "Other" }
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const today = () => new Date().toISOString().slice(0, 10);
const pct = (p, t) => t ? (p / t) * 100 : 0;

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [message, setMessage] = useState("");
  const [lectures, setLectures] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("Dashboard");
  const [target, setTarget] = useState(75);
  const [form, setForm] = useState({ subject: "OOPS", date: today(), status: "P", note: "" });
  const [editing, setEditing] = useState(null);
  const [historySubject, setHistorySubject] = useState("OOPS");
  const [selectedDate, setSelectedDate] = useState(today());
  const [month, setMonth] = useState(today().slice(0, 7));
  const [examSubject, setExamSubject] = useState("OOPS");
  const [futureCount, setFutureCount] = useState(10);
  const [schedule, setSchedule] = useState({ day: "Monday", subject: "OOPS", time: "09:00", room: "" });
  const [backupText, setBackupText] = useState("");

  useEffect(() => {
    if (!auth) { setAuthReady(true); return; }
    return onAuthStateChanged(auth, u => { setUser(u); setAuthReady(true); });
  }, []);

  async function loadData(u = user) {
    if (!u) return;
    setLoading(true);
    try {
      const [l, t] = await Promise.all([
        getDocs(query(collection(db, "users", u.uid, "lectures"), orderBy("date", "desc"))),
        getDocs(collection(db, "users", u.uid, "timetable"))
      ]);
      setLectures(l.docs.map(d => ({ id: d.id, ...d.data() })));
      setTimetable(t.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { setMessage("Could not load data: " + e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (user) loadData(user); else { setLectures([]); setTimetable([]); } }, [user]);

  async function submitAuth(e) {
    e.preventDefault(); setAuthError("");
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        setMessage("Account created. You're signed in.");
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (e) { setAuthError(authMessage(e.code)); }
  }
  function authMessage(code) {
    const map = {
      "auth/email-already-in-use": "This email already has an account. Try signing in.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/weak-password": "Use a password with at least 6 characters.",
      "auth/invalid-credential": "Email or password is incorrect.",
      "auth/too-many-requests": "Too many attempts. Try again later."
    };
    return map[code] || "Authentication failed. Check your details and Firebase setup.";
  }
  async function resetPassword() {
    setAuthError("");
    if (!email.trim()) return setAuthError("Enter your email first.");
    try { await sendPasswordResetEmail(auth, email.trim()); setMessage("Password reset email sent."); }
    catch (e) { setAuthError(authMessage(e.code)); }
  }
  async function saveLecture(e) {
    e.preventDefault();
    if (!form.date) return;
    const data = { ...form, updatedAt: serverTimestamp() };
    try {
      if (editing) await updateDoc(doc(db, "users", user.uid, "lectures", editing), data);
      else await addDoc(collection(db, "users", user.uid, "lectures"), { ...data, createdAt: serverTimestamp() });
      setForm({ subject: "OOPS", date: today(), status: "P", note: "" });
      setEditing(null); await loadData(); setTab("History");
    } catch (e) { setMessage("Could not save lecture: " + e.message); }
  }
  async function removeLecture(id) {
    if (!confirm("Delete this lecture record?")) return;
    await deleteDoc(doc(db, "users", user.uid, "lectures", id)); await loadData();
  }
  async function saveSchedule(e) {
    e.preventDefault();
    try {
      await addDoc(collection(db, "users", user.uid, "timetable"), schedule);
      setSchedule({ ...schedule, room: "" }); await loadData();
    } catch (e) { setMessage("Could not save timetable: " + e.message); }
  }
  async function removeSchedule(id) {
    await deleteDoc(doc(db, "users", user.uid, "timetable", id)); await loadData();
  }

  const stats = useMemo(() => SUBJECTS.map(s => {
    const rows = lectures.filter(l => l.subject === s.name);
    const present = rows.filter(l => l.status === "P").length;
    return { ...s, total: rows.length, present, absent: rows.length - present, percent: pct(present, rows.length) };
  }), [lectures]);
  const total = lectures.length;
  const present = lectures.filter(l => l.status === "P").length;
  const overall = pct(present, total);
  const monthly = lectures.filter(l => l.date?.startsWith(month));
  const monthlyP = monthly.filter(l => l.status === "P").length;
  const chosen = stats.find(s => s.name === examSubject);
  const prediction = chosen?.total + Number(futureCount) > 0
    ? pct(chosen.present + Number(futureCount), chosen.total + Number(futureCount)) : 0;
  const history = lectures.filter(l => l.subject === historySubject);

  function exportBackup() {
    const data = { app: "CampusTrack", version: 1, exportedAt: new Date().toISOString(), lectures: lectures.map(({id, ...x}) => x), timetable };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "campustrack-backup.json"; a.click(); URL.revokeObjectURL(url);
  }
  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== "CampusTrack" || data.version !== 1 || !Array.isArray(data.lectures) || !Array.isArray(data.timetable)) throw new Error("Invalid CampusTrack backup.");
      if (!confirm("Import will add these records to your account. Continue?")) return;
      for (const l of data.lectures) {
        if (!SUBJECTS.some(s => s.name === l.subject) || !["P", "A"].includes(l.status) || !l.date) throw new Error("Backup contains an invalid lecture.");
        await addDoc(collection(db, "users", user.uid, "lectures"), { ...l, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      for (const t of data.timetable) {
        if (!SUBJECTS.some(s => s.name === t.subject) || !DAYS.includes(t.day)) throw new Error("Backup contains an invalid timetable entry.");
        await addDoc(collection(db, "users", user.uid, "timetable"), t);
      }
      await loadData(); setMessage("Backup imported successfully.");
    } catch (e) { setMessage("Import failed: " + e.message); }
  }

  if (!firebaseConfigured) return <SetupScreen />;
  if (!authReady) return <div className="center-screen"><div className="loader"/><p>Loading CampusTrack…</p></div>;
  if (!user) return <AuthScreen {...{mode,setMode,email,setEmail,password,setPassword,authError,message,submitAuth,resetPassword}} />;

  const nav = [
    ["Dashboard", Activity], ["Mark attendance", Plus], ["Calendar", CalendarDays],
    ["Reports", ChartNoAxesCombined], ["Timetable", BookOpen], ["History", GraduationCap],
    ["Backup", Cloud], ["Exam prediction", ShieldCheck]
  ];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><GraduationCap size={23}/></div><div><b>CampusTrack</b><small>STUDENT COMMAND CENTER</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([label, Icon]) => <button key={label} className={`nav-item ${tab===label?"active":""}`} onClick={()=>setTab(label)}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-bottom"><div className="user-chip"><div className="avatar">{user.email?.[0]?.toUpperCase()}</div><div className="user-info"><b>{user.email}</b><small>Personal account</small></div></div><button className="nav-item" onClick={()=>signOut(auth)}><LogOut size={18}/>Sign out</button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><span className="eyebrow">YOUR ACADEMIC OVERVIEW</span><h1>{tab}</h1></div><div className="top-actions"><span className="cloud-status"><span/> Cloud synced</span><div className="avatar">{user.email?.[0]?.toUpperCase()}</div></div></header>
      {message && <div className="notice">{message}<button onClick={()=>setMessage("")}><X size={16}/></button></div>}
      {loading && <div className="sync-line">Syncing your records…</div>}

      {tab === "Dashboard" && <>
        <section className="hero-card"><div><span className="eyebrow light">YOUR ATTENDANCE SNAPSHOT</span><h2>Consistency builds<br/><em>your momentum.</em></h2><p>Keep your records updated and stay ahead of your attendance target.</p></div><div className="hero-ring" style={{"--progress":`${overall}%`}}><div><strong>{overall.toFixed(1)}%</strong><small>OVERALL</small></div></div></section>
        <div className="stat-grid"><Stat title="Total lectures" value={total} icon={<BookOpen/>}/><Stat title="Present" value={present} tone="green" icon={<Check/>}/><Stat title="Absent" value={total-present} tone="rose" icon={<CalendarDays/>}/><Stat title="Target" value={`${target}%`} icon={<Activity/>}/></div>
        <section className="panel"><div className="section-heading"><div><span className="eyebrow">SUBJECT PERFORMANCE</span><h2>Main subjects</h2></div><span className="count-pill">5 SUBJECTS</span></div><div className="subject-grid">{stats.filter(s=>s.type==="Main").map(s=><SubjectCard key={s.name} s={s} target={target}/>)}</div></section>
        <section className="panel"><div className="section-heading"><div><span className="eyebrow">ADDITIONAL CLASSES</span><h2>Other subjects</h2></div><span className="count-pill">4 SUBJECTS</span></div><div className="subject-grid">{stats.filter(s=>s.type==="Other").map(s=><SubjectCard key={s.name} s={s} target={target}/>)}</div></section>
        <section className="panel settings-row"><div><h3>Attendance target</h3><p>Set your preferred minimum percentage.</p></div><label className="target-input"><input type="number" min="1" max="100" value={target} onChange={e=>setTarget(Math.max(1,Math.min(100,Number(e.target.value)||1)))}/><span>%</span></label></section>
        {stats.some(s=>s.total && s.percent<target) && <div className="alert-box"><ShieldCheck size={20}/><div><b>Attendance needs attention</b><p>{stats.filter(s=>s.total && s.percent<target).map(s=>s.name).join(", ")} {stats.filter(s=>s.total && s.percent<target).length===1?"is":"are"} below your {target}% target.</p></div></div>}
      </>}

      {tab === "Mark attendance" && <section className="panel form-panel"><div className="section-heading"><div><span className="eyebrow">LECTURE REGISTER</span><h2>{editing?"Edit lecture":"Add a lecture"}</h2></div></div><form onSubmit={saveLecture} className="form-grid">
        <Field label="Subject"><select value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}>{SUBJECTS.map(s=><option key={s.name}>{s.name}</option>)}</select></Field>
        <Field label="Lecture date"><input type="date" required value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></Field>
        <Field label="Attendance status"><div className="status-choice"><button type="button" className={form.status==="P"?"chosen present":" "} onClick={()=>setForm({...form,status:"P"})}>✓ Present</button><button type="button" className={form.status==="A"?"chosen absent":" "} onClick={()=>setForm({...form,status:"A"})}>× Absent</button></div></Field>
        <Field label="Notes (optional)"><input value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Lecture topic or details"/></Field>
        <div className="form-actions"><button className="primary-btn"><Plus size={17}/>{editing?"Save changes":"Save lecture"}</button>{editing&&<button type="button" className="secondary-btn" onClick={()=>{setEditing(null);setForm({subject:"OOPS",date:today(),status:"P",note:""});}}>Cancel</button>}</div>
      </form></section>}

      {tab === "Calendar" && <section className="panel"><div className="section-heading"><div><span className="eyebrow">DAILY REGISTER</span><h2>Calendar lookup</h2></div></div><Field label="Select a date"><input type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></Field><div className="record-list">{lectures.filter(l=>l.date===selectedDate).map(l=><Record key={l.id} l={l} onEdit={()=>editLecture(l,setForm,setEditing,setTab)} onDelete={()=>removeLecture(l.id)}/>) }{!lectures.some(l=>l.date===selectedDate)&&<Empty text="No lectures recorded on this date."/>}</div></section>}

      {tab === "Reports" && <section className="panel"><div className="section-heading"><div><span className="eyebrow">MONTHLY BREAKDOWN</span><h2>Attendance reports</h2></div></div><Field label="Month"><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></Field><div className="report-total"><strong>{pct(monthlyP,monthly.length).toFixed(1)}%</strong><span>{monthlyP} present of {monthly.length} recorded lectures</span></div><div className="table-wrap"><table><thead><tr><th>Subject</th><th>Total</th><th>Present</th><th>Absent</th><th>Rate</th></tr></thead><tbody>{SUBJECTS.map(s=>{const rows=monthly.filter(l=>l.subject===s.name), p=rows.filter(l=>l.status==="P").length;return <tr key={s.name}><td>{s.name}</td><td>{rows.length}</td><td>{p}</td><td>{rows.length-p}</td><td>{pct(p,rows.length).toFixed(1)}%</td></tr>})}</tbody></table></div></section>}

      {tab === "Timetable" && <><section className="panel"><div className="section-heading"><div><span className="eyebrow">WEEKLY PLANNER</span><h2>Add a class</h2></div></div><form onSubmit={saveSchedule} className="form-grid"><Field label="Day"><select value={schedule.day} onChange={e=>setSchedule({...schedule,day:e.target.value})}>{DAYS.map(d=><option>{d}</option>)}</select></Field><Field label="Subject"><select value={schedule.subject} onChange={e=>setSchedule({...schedule,subject:e.target.value})}>{SUBJECTS.map(s=><option>{s.name}</option>)}</select></Field><Field label="Time"><input type="time" value={schedule.time} onChange={e=>setSchedule({...schedule,time:e.target.value})}/></Field><Field label="Room (optional)"><input value={schedule.room} onChange={e=>setSchedule({...schedule,room:e.target.value})} placeholder="Room / lab"/></Field><button className="primary-btn"><Plus size={17}/>Add to timetable</button></form></section>{DAYS.map(d=><section className="panel day-panel" key={d}><h3>{d}</h3>{timetable.filter(t=>t.day===d).sort((a,b)=>a.time.localeCompare(b.time)).map(t=><div className="timetable-row" key={t.id}><b>{t.time}</b><span>{t.subject}<small>{t.room||"Room not set"}</small></span><button className="icon-btn danger" onClick={()=>removeSchedule(t.id)}><Trash2 size={16}/></button></div>)}{!timetable.some(t=>t.day===d)&&<small className="muted">No classes added.</small>}</section>)}</>}

      {tab === "History" && <section className="panel"><div className="section-heading"><div><span className="eyebrow">SUBJECT REGISTER</span><h2>Lecture history</h2></div></div><Field label="Choose subject"><select value={historySubject} onChange={e=>setHistorySubject(e.target.value)}>{SUBJECTS.map(s=><option>{s.name}</option>)}</select></Field><div className="history-summary">{stats.find(s=>s.name===historySubject)?.percent.toFixed(1)}% <small>attendance</small></div><div className="record-list">{history.map(l=><Record key={l.id} l={l} onEdit={()=>editLecture(l,setForm,setEditing,setTab)} onDelete={()=>removeLecture(l.id)}/>) }{!history.length&&<Empty text="No lectures recorded for this subject yet."/>}</div></section>}

      {tab === "Backup" && <section className="panel"><div className="section-heading"><div><span className="eyebrow">YOUR DATA, YOUR CONTROL</span><h2>Backup & restore</h2></div></div><div className="backup-card"><Download/><div><b>Export your records</b><p>Download your lectures and timetable as a JSON file.</p></div><button className="primary-btn" onClick={exportBackup}>Download backup</button></div><div className="backup-card"><Upload/><div><b>Import a backup</b><p>Import records from a CampusTrack JSON backup. Existing records are kept.</p></div><label className="secondary-btn file-label">Choose file<input type="file" accept=".json,application/json" hidden onChange={e=>e.target.files?.[0]&&importBackup(e.target.files[0])}/></label></div></section>}

      {tab === "Exam prediction" && <section className="panel"><div className="section-heading"><div><span className="eyebrow">WHAT-IF CALCULATOR</span><h2>Exam attendance prediction</h2></div></div><Field label="Subject"><select value={examSubject} onChange={e=>setExamSubject(e.target.value)}>{SUBJECTS.map(s=><option>{s.name}</option>)}</select></Field><Field label="Upcoming lectures you expect to attend"><input type="number" min="0" value={futureCount} onChange={e=>setFutureCount(Math.max(0,Number(e.target.value)||0))}/></Field><div className="prediction"><span>Projected attendance</span><strong>{prediction.toFixed(1)}%</strong><span>{chosen.present+Number(futureCount)} attended / {chosen.total+Number(futureCount)} total if you attend all planned lectures</span><b className={prediction>=target?"good":"warn"}>{prediction>=target?"Projected above target":"Projected below target"}</b></div><p className="muted">This is an estimate, not a guarantee of exam eligibility. Your college's official attendance rules may differ.</p></section>}
      <footer>CampusTrack · Private student workspace · Your data is scoped to your account</footer>
    </main>
  </div>;
}

function editLecture(l,setForm,setEditing,setTab) { setForm({subject:l.subject,date:l.date,status:l.status,note:l.note||""}); setEditing(l.id); setTab("Mark attendance"); }
function Stat({title,value,icon,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone||""}`}>{icon}</div><span>{title}</span><strong>{value}</strong></div>; }
function SubjectCard({s,target}) { return <div className="subject-card"><div className="subject-top"><b>{s.name}</b><strong className={s.total&&s.percent<target?"warn":"good"}>{s.percent.toFixed(1)}%</strong></div><div className="progress"><i style={{width:`${s.percent}%`}}/></div><small>{s.present} present · {s.absent} absent · {s.total} total</small>{s.total>0&&s.percent<target&&<em>Below {target}% target</em>}</div>; }
function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }
function Empty({text}) { return <div className="empty-state">{text}</div>; }
function Record({l,onEdit,onDelete}) { return <div className="record-row"><div className="record-date">{l.date}</div><div className="record-info"><b>{l.subject}</b><small>{l.note||"No notes"}</small></div><span className={`status-tag ${l.status==="P"?"is-present":"is-absent"}`}>{l.status==="P"?"Present":"Absent"}</span><button className="icon-btn" onClick={onEdit} aria-label="Edit"><Pencil size={16}/></button><button className="icon-btn danger" onClick={onDelete} aria-label="Delete"><Trash2 size={16}/></button></div>; }

function AuthScreen(p) {
  return <div className="auth-page"><div className="auth-art"><div className="brand"><div className="brand-icon"><GraduationCap/></div><div><b>CampusTrack</b><small>YOUR ACADEMIC COMMAND CENTER</small></div></div><div className="auth-message"><span className="eyebrow light">A BETTER WAY TO STAY ON TRACK</span><h1>Own your<br/><em>attendance.</em></h1><p>One calm space for every lecture, every subject, every goal.</p><div className="auth-orbit"><GraduationCap size={72}/></div></div><small className="auth-foot">PERSONAL · PRIVATE · ORGANIZED</small></div><div className="auth-form-side"><form className="auth-card" onSubmit={p.submitAuth}><span className="eyebrow">WELCOME TO CAMPUSTRACK</span><h2>{p.mode==="register"?"Create your account":"Welcome back"}</h2><p>{p.mode==="register"?"Create an account to keep your attendance synced.":"Sign in to continue to your dashboard."}</p><Field label="Email address"><input type="email" required autoComplete="email" value={p.email} onChange={e=>p.setEmail(e.target.value)} placeholder="you@example.com"/></Field><Field label="Password"><input type="password" required minLength="6" autoComplete={p.mode==="register"?"new-password":"current-password"} value={p.password} onChange={e=>p.setPassword(e.target.value)} placeholder="At least 6 characters"/></Field>{p.authError&&<div className="error-box">{p.authError}</div>}{p.message&&<div className="notice">{p.message}</div>}<button className="primary-btn full">{p.mode==="register"?"Create account":"Sign in"}</button>{p.mode==="login"&&<button type="button" className="text-btn" onClick={p.resetPassword}>Forgot password?</button>}<div className="auth-switch">{p.mode==="register"?"Already have an account?":"New to CampusTrack?"} <button type="button" onClick={()=>{p.setMode(p.mode==="register"?"login":"register");}}>{p.mode==="register"?"Sign in":"Create account"}</button></div><small className="secure-note"><ShieldCheck size={14}/> Your records are protected by account-based database rules.</small></form></div></div>;
}

function SetupScreen() {
  return <div className="setup-page"><div className="setup-card"><div className="brand-icon"><Settings/></div><h1>Connect Firebase</h1><p>CampusTrack is ready, but Firebase configuration is missing.</p><ol><li>Create a Firebase project.</li><li>Enable Email/Password under Authentication → Sign-in method.</li><li>Create a Firestore database.</li><li>Copy your Firebase web app config into a local <code>.env</code> file using <code>.env.example</code>.</li><li>Publish the rules from <code>firestore.rules</code>.</li></ol><p>Then run <code>npm install</code> and <code>npm run dev</code>.</p></div></div>;
}
