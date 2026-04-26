"use client";
import React, { useState, useCallback, useEffect, useRef } from "react";

/**
 * ============================================================
 *  ResumeAI v5 — Production MVP
 * ============================================================
 *
 *  CORE AI LOGIC:
 *
 *  XYZ Formula (Google's resume framework):
 *    "Accomplished [X] as measured by [Y], by doing [Z]"
 *    Every bullet must have: achievement + metric + method.
 *    Weak bullets (e.g. "helped improve performance") are
 *    flagged with weak:true and a suggestion to fix them.
 *
 *  The Interrogator:
 *    After the AI parses raw input, it scans for vague claims
 *    lacking quantifiable evidence. These are surfaced in a
 *    "needsMetrics" array. The user can add context (team size,
 *    % growth, budget) and re-generate for stronger output.
 *
 *  JD-Aware Generation:
 *    When a Target Job Description is provided, the AI:
 *    1. Extracts keywords from the JD
 *    2. Aligns bullet points to prioritize matching language
 *    3. Returns a 0–100 matchScore and matched keywords
 *    4. Tailors the professional summary to the role
 * ============================================================
 */



/* ─────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────── */
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Jost:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; font-family: 'Jost', sans-serif; background: #0e0c0a; }
    textarea, input, button { font-family: 'Jost', sans-serif; }
    ::-webkit-scrollbar { width: 3px; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,.08); border-radius: 2px; }

    @keyframes fadeUp   { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
    @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
    @keyframes shimmer  { from{transform:translateX(-100%)} to{transform:translateX(100%)} }
    @keyframes spin     { to{transform:rotate(360deg)} }
    @keyframes pulse    { 0%,100%{opacity:1} 50%{opacity:.35} }
    @keyframes dockUp   { from{opacity:0;transform:translate(-50%,20px)} to{opacity:1;transform:translate(-50%,0)} }
    @keyframes blockIn  { from{opacity:0;transform:scale(.97) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
    @keyframes confetti { 0%{transform:translateY(0) rotate(0deg);opacity:1} 100%{transform:translateY(100vh) rotate(720deg);opacity:0} }
    @keyframes checkPop { 0%{transform:scale(0)} 70%{transform:scale(1.25)} 100%{transform:scale(1)} }

    .au   { animation: fadeUp  .32s cubic-bezier(.4,0,.2,1) forwards; }
    .ai   { animation: fadeIn  .28s ease forwards; }
    .bi   { animation: blockIn .3s  cubic-bezier(.4,0,.2,1) forwards; }
    .spin { animation: spin    .75s linear infinite; }
    .plse { animation: pulse   1.5s ease infinite; }
    .du   { animation: dockUp  .4s  cubic-bezier(.4,0,.2,1) forwards; }
    .cp   { animation: checkPop .4s cubic-bezier(.4,0,.2,1) forwards; }

    .gb {
      background: rgba(255,255,255,.04);
      border: 1px solid rgba(255,255,255,.08);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-radius: 14px;
      transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
    }
    .gb:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 36px rgba(0,0,0,.45);
      border-color: rgba(255,255,255,.14);
    }

    .sh {
      background: linear-gradient(90deg, rgba(0,0,0,.04) 25%, rgba(0,0,0,.1) 50%, rgba(0,0,0,.04) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s ease infinite;
      border-radius: 5px;
    }

    .inp {
      width: 100%; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.09);
      border-radius: 8px; padding: 9px 11px; font-size: 12.5px; color: rgba(255,255,255,.82);
      outline: none; transition: border-color .2s;
    }
    .inp:focus { border-color: rgba(249,115,22,.5); }
    .inp::placeholder { color: rgba(255,255,255,.2); }

    .btnp { transition: transform .15s ease, box-shadow .15s ease; }
    .btnp:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 8px 28px rgba(249,115,22,.4); }
    .btnp:active:not(:disabled) { transform: translateY(0); }

    .cfti { position:fixed; border-radius:2px; pointer-events:none; z-index:9999; animation:confetti linear forwards; }

    @media print {
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      body > * { display: none !important; }
      #resume-print-root {
        display: block !important; position: fixed !important;
        top: 0 !important; left: 0 !important; width: 100vw !important;
        padding: 52px 68px !important; background: #fff !important;
      }
      #resume-print-root * { page-break-inside: avoid; }
      .print-bullet { page-break-inside: avoid; break-inside: avoid; }
      .no-print { display: none !important; }
    }
  `}</style>
);

/* ─────────────────────────────────────────
   CONSTANTS & CONFIG
───────────────────────────────────────── */
const THEMES = {
  Orange:  { h:"#f97316", l:"rgba(249,115,22,.15)", m:"#fb923c", p:"rgba(249,115,22,.25)", d:"#ea580c" },
  Amber:   { h:"#f59e0b", l:"rgba(245,158,11,.15)", m:"#fbbf24", p:"rgba(245,158,11,.25)", d:"#d97706" },
  Rose:    { h:"#f43f5e", l:"rgba(244,63,94,.15)",  m:"#fb7185", p:"rgba(244,63,94,.25)",  d:"#e11d48" },
  Indigo:  { h:"#6366f1", l:"rgba(99,102,241,.15)", m:"#818cf8", p:"rgba(99,102,241,.25)", d:"#4f46e5" },
  Emerald: { h:"#10b981", l:"rgba(16,185,129,.15)", m:"#34d399", p:"rgba(16,185,129,.25)", d:"#059669" },
  Slate:   { h:"#64748b", l:"rgba(100,116,139,.15)", m:"#94a3b8", p:"rgba(100,116,139,.25)", d:"#475569" },
};

const LS_BLOCKS = "rai_v5_blocks";
const LS_JD     = "rai_v5_jd";

const EMPTY_BLOCK = () => ({
  id: `b${Date.now()}${Math.random().toString(36).slice(2,6)}`,
  title: "", company: "", raw: ""
});

/**
 * AI SYSTEM PROMPT
 * Enforces XYZ formula, Interrogator logic, and JD alignment.
 * Returns strict JSON — no prose, no markdown fences.
 */
const SYSTEM = `You are an elite resume strategist. Apply the XYZ formula to every bullet:
"Accomplished [X] as measured by [Y], by doing [Z]." — achievement + metric + method.

Given experience blocks and optionally a Target JD, return ONLY valid JSON:
{
  "matchScore": 0-100 or null,
  "matchedKeywords": ["keyword"],
  "summary": "3-sentence professional summary tailored to JD (or general). No first-person pronoun.",
  "experiences": [
    {
      "blockId": "string",
      "title": "Job Title",
      "company": "Company",
      "bullets": [
        { "text": "Full XYZ bullet", "weak": false, "suggestion": "Rewrite tip if weak, else empty" }
      ]
    }
  ],
  "skills": { "technical": ["skill"], "soft": ["skill"] },
  "needsMetrics": [
    { "blockId": "string", "phrase": "vague phrase", "question": "Specific quantification prompt" }
  ]
}

Rules:
- 3-5 bullets per block. Lead with strong verbs: Led, Engineered, Scaled, Reduced, Drove.
- Mark weak:true if bullet lacks a number, %, $, or clear outcome.
- If JD provided: extract keywords, align bullets, compute matchScore 0-100.
- technical skills: tools, languages, platforms. soft: leadership, cross-functional, communication.
- No markdown, no code fences, no text outside the JSON object.`;

/* ─────────────────────────────────────────
   CONFETTI — fires when match ≥ 85%
───────────────────────────────────────── */
function fireConfetti() {
  const colors = ["#f97316","#fbbf24","#34d399","#60a5fa","#f472b6","#a78bfa","#fff"];
  for (let i = 0; i < 90; i++) {
    const el = document.createElement("div");
    el.className = "cfti";
    el.style.cssText = `
      left:${Math.random()*100}vw; top:-10px;
      width:${6+Math.random()*8}px; height:${6+Math.random()*8}px;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      animation-duration:${1.5+Math.random()*2}s;
      animation-delay:${Math.random()*.9}s;
      transform:rotate(${Math.random()*360}deg);
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }
}

/* ─────────────────────────────────────────
   ROOT APP
───────────────────────────────────────── */
function App() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => { setIsMounted(true); }, []);

  // LocalStorage-persisted state
  const [blocks, setBlocks] = useState<any[]>(() => {
    try { const s = localStorage.getItem(LS_BLOCKS); return s ? JSON.parse(s) : [EMPTY_BLOCK()]; }
    catch { return [EMPTY_BLOCK()]; }
  });
  const [jd, setJd] = useState(() => {
    try { return localStorage.getItem(LS_JD) || ""; } catch { return ""; }
  });
  const [details, setDetails] = useState<any>(() => {
    try { const s = localStorage.getItem("rai_v5_details"); return s ? JSON.parse(s) : { name: "", subtitle: "", email: "", location: "", link: "" }; }
    catch { return { name: "", subtitle: "", email: "", location: "", link: "" }; }
  });

  useEffect(() => { try { localStorage.setItem(LS_BLOCKS, JSON.stringify(blocks)); } catch {} }, [blocks]);
  useEffect(() => { try { localStorage.setItem(LS_JD, jd); } catch {} }, [jd]);
  useEffect(() => { try { localStorage.setItem("rai_v5_details", JSON.stringify(details)); } catch {} }, [details]);

  const [jdOpen,  setJdOpen]  = useState(true);
  const [theme,   setTheme]   = useState("Orange");
  const [layout,  setLayout]  = useState("Classic");
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<any>(null);
  const [metrics, setMetrics] = useState<any[]>([]);
  const [extras,  setExtras]  = useState<any>({});
  const [error,   setError]   = useState("");
  const confettiFired = useRef(false);

  const T = (THEMES as any)[theme];

  const addBlock    = ()         => setBlocks(b => [...b, EMPTY_BLOCK()]);
  const removeBlock = (id: any)         => setBlocks((b: any) => b.filter((x: any) => x.id !== id));
  const upBlock     = (id: any, f: any, v: any) => setBlocks((b: any) => b.map((x: any) => x.id === id ? {...x,[f]:v} : x));

  // Confetti trigger
  useEffect(() => {
    if (result?.matchScore >= 85 && !confettiFired.current) {
      confettiFired.current = true;
      fireConfetti();
    }
    if (!result) confettiFired.current = false;
  }, [result?.matchScore, result]);

  /**
   * GENERATE
   * Sends experience blocks + optional JD to Claude.
   * If Interrogator finds vague claims, halts for user input (skip=false).
   * skip=true bypasses the Interrogator and generates immediately.
   */
  const generate = useCallback(async (skip = false) => {
    setLoading(true); setError(""); if (!skip) setMetrics([]);
    try {
      const userMsg =
        (jd.trim() ? `TARGET JD:\n${jd.trim()}\n\n---\n\n` : "") +
        blocks.map(b =>
          `Block ID: ${b.id}\nTitle: ${b.title||"Unknown"}\nCompany: ${b.company||"Unknown"}\nRaw:\n${b.raw}` +
          (extras[b.id] ? `\nAdditional context: ${extras[b.id]}` : "")
        ).join("\n\n---\n\n");

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system: SYSTEM,
          messages: [{ role: 'user', content: userMsg }]
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || response.statusText);
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const cleanJson = data.text.replace(/```json/g, '').replace(/```/g, '').trim();
      let parsed = JSON.parse(cleanJson);

      if (!skip && parsed.needsMetrics?.length) {
        setMetrics(parsed.needsMetrics); // Pause — Interrogator flagged vague claims
      } else {
        setMetrics([]);
        setResult(parsed);
      }
    } catch(e) {
      setError("Generation failed — check your input and try again.");
    }
    setLoading(false);
  }, [blocks, jd, extras]);

  // Data portability — download full backup as JSON
  const downloadJSON = () => {
    const blob = new Blob(
      [JSON.stringify({ blocks, jd, result, exported: new Date().toISOString() }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "resumeai-backup.json"; a.click();
    URL.revokeObjectURL(url);
  };

  const hasJD         = jd.trim().length > 50;
  const hasQuantified = blocks.some((b:any) => /\d/.test(b.raw));
  const hasKeywords   = (result?.matchedKeywords?.length || 0) > 0;

  if (!isMounted) return null;

  return (
    <>
      <GlobalStyles/>
      <div style={{position:"fixed",inset:0,zIndex:0,background:"radial-gradient(ellipse 70% 50% at 15% 0%,rgba(249,115,22,.14) 0%,transparent 55%), radial-gradient(ellipse 55% 45% at 85% 100%,rgba(234,88,12,.09) 0%,transparent 55%), #0e0c0a"}}/>

      <div style={{position:"relative",zIndex:1,display:"flex",height:"100vh",overflow:"hidden"}}>

        {/* ══════════ LEFT SIDEBAR ══════════ */}
        <div style={{
          width:"clamp(300px,36vw,410px)",display:"flex",flexDirection:"column",
          background:"rgba(14,12,10,.8)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",
          borderRight:"1px solid rgba(255,255,255,.07)",
        }}>
          {/* Logo bar */}
          <div style={{padding:"16px 16px 12px",borderBottom:"1px solid rgba(255,255,255,.05)"}}>
            <div style={{display:"flex",alignItems:"center",gap:9}}>
              <div style={{width:30,height:30,borderRadius:9,background:`linear-gradient(135deg,${T.h},${T.d})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,boxShadow:`0 4px 14px ${T.h}55`}}>✦</div>
              <div>
                <p style={{fontSize:16,fontWeight:700,color:"#fff",letterSpacing:"-.3px",lineHeight:1}}>ResumeAi</p>
              </div>
            </div>
          </div>

          <div style={{flex:1,overflowY:"auto",padding:"12px 14px 0"}}>
            
            {/* Personal Details UI */}
            <p style={{fontSize:9,fontWeight:700,letterSpacing:"2px",textTransform:"uppercase",color:"rgba(255,255,255,.2)",marginBottom:8}}>Personal Info</p>
            <div className="gb bi" style={{padding:13, marginBottom:16, display:"flex", flexDirection:"column", gap:7}}>
              <input className="inp" value={details.name} onChange={e=>setDetails((d:any)=>({...d,name:e.target.value}))} placeholder="Full Name" />
              <input className="inp" value={details.subtitle} onChange={e=>setDetails((d:any)=>({...d,subtitle:e.target.value}))} placeholder="Headline / Subtitle" />
              <div style={{display:"flex",gap:7}}>
                <input className="inp" value={details.email} onChange={e=>setDetails((d:any)=>({...d,email:e.target.value}))} placeholder="Email" style={{flex:1}}/>
                <input className="inp" value={details.location} onChange={e=>setDetails((d:any)=>({...d,location:e.target.value}))} placeholder="City, State" style={{flex:1}}/>
              </div>
              <input className="inp" value={details.link} onChange={e=>setDetails((d:any)=>({...d,link:e.target.value}))} placeholder="LinkedIn / Portfolio URL" />
            </div>

            {/* JD Collapsible */}
            <div className="gb" style={{marginBottom:10,overflow:"hidden"}}>
              <button onClick={() => setJdOpen(o=>!o)} style={{
                width:"100%",padding:"11px 13px",background:"none",border:"none",cursor:"pointer",
                display:"flex",alignItems:"center",gap:9,
              }}>
                <span style={{fontSize:16}}>🎯</span>
                <span style={{fontSize:9.5,fontWeight:700,letterSpacing:"1.5px",textTransform:"uppercase",color:hasJD?T.m:"rgba(255,255,255,.35)"}}>Target Job Description</span>
                {hasJD && <span className="cp" style={{width:14,height:14,borderRadius:"50%",background:T.h,display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,color:"#fff",flexShrink:0}}>✓</span>}
                <span style={{marginLeft:"auto",color:"rgba(255,255,255,.2)",fontSize:11,transform:jdOpen?"scaleY(-1)":"none",transition:"transform .2s",display:"inline-block"}}>▾</span>
              </button>
              {jdOpen && (
                <div style={{padding:"0 13px 13px"}} className="au">
                  <textarea className="inp" value={jd} onChange={e=>setJd(e.target.value)} rows={5}
                    placeholder="Paste the job description. AI aligns your resume and calculates a match score…"
                    style={{resize:"vertical",lineHeight:1.7}}/>
                </div>
              )}
            </div>

            {/* Block header */}
            <p style={{fontSize:9,fontWeight:700,letterSpacing:"2px",textTransform:"uppercase",color:"rgba(255,255,255,.2)",marginBottom:8}}>Experience Blocks</p>

            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              {blocks.map((b:any,i:any) => (
                <ExperienceBlock key={b.id} block={b} index={i}
                  onUpdate={upBlock} onRemove={removeBlock} canRemove={blocks.length>1} T={T}/>
              ))}
              <button onClick={addBlock} style={{
                padding:10,background:"transparent",border:"1.5px dashed rgba(255,255,255,.1)",borderRadius:12,cursor:"pointer",
                color:"rgba(255,255,255,.28)",fontSize:12,fontWeight:600,
                transition:"border-color .2s, color .2s",
              }}
                onMouseEnter={e=>{e.currentTarget.style.borderColor=T.h;e.currentTarget.style.color=T.m;}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,.1)";e.currentTarget.style.color="rgba(255,255,255,.28)";}}>
                + Add Experience Block
              </button>
            </div>

            {/* Interrogator card */}
            {metrics.length > 0 && (
              <div className="au gb" style={{marginTop:10,padding:13,background:"rgba(245,158,11,.07)",borderColor:"rgba(245,158,11,.22)"}}>
                <p style={{fontWeight:700,fontSize:11.5,color:"#fbbf24",marginBottom:10}}>
                  📊 Interrogator — {metrics.length} vague claim{metrics.length>1?"s":""} flagged
                </p>
                {metrics.map((m:any,i:any) => (
                  <div key={i} style={{marginBottom:10}}>
                    <p style={{fontSize:11,color:"rgba(251,191,36,.6)",marginBottom:4,fontStyle:"italic"}}>"{m.phrase}"</p>
                    <p style={{fontSize:11,color:"rgba(255,255,255,.35)",marginBottom:6}}>{m.question}</p>
                    <input className="inp" value={extras[m.blockId]||""} onChange={e=>setExtras((c:any)=>({...c,[m.blockId]:e.target.value}))}
                      placeholder="e.g. team of 12, 37% latency reduction, $2M budget"/>
                  </div>
                ))}
                <div style={{display:"flex",gap:7,marginTop:4}}>
                  <button onClick={()=>{setMetrics([]);generate(true);}} style={{
                    flex:1,padding:"9px",borderRadius:8,border:"none",
                    background:`linear-gradient(135deg,${T.h},${T.d})`,color:"#fff",fontWeight:600,fontSize:12,cursor:"pointer",
                  }}>Re-generate with context</button>
                  <button onClick={()=>{setMetrics([]);generate(true);}} style={{
                    padding:"9px 12px",borderRadius:8,border:"1px solid rgba(255,255,255,.08)",
                    background:"transparent",color:"rgba(255,255,255,.3)",fontSize:12,cursor:"pointer",
                  }}>Skip</button>
                </div>
              </div>
            )}
          </div>

          {/* Generate CTA */}
          <div style={{padding:"12px 14px 72px",borderTop:"1px solid rgba(255,255,255,.05)"}}>
            {error && <p style={{color:"#f87171",fontSize:11.5,marginBottom:8}}>{error}</p>}
            <button onClick={()=>generate(false)} disabled={loading} className="btnp" style={{
              width:"100%",padding:13,borderRadius:11,border:"none",cursor:loading?"default":"pointer",
              background:loading?`rgba(249,115,22,.35)`:`linear-gradient(135deg,${T.h},${T.d})`,
              color:"#fff",fontWeight:700,fontSize:14,letterSpacing:".3px",
              boxShadow:loading?"none":`0 4px 20px ${T.h}44`,
            }}>
              {loading
                ? <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:9}}>
                    <span className="spin" style={{width:13,height:13,border:"2px solid rgba(255,255,255,.25)",borderTopColor:"#fff",borderRadius:"50%",display:"inline-block"}}/>
                    <span className="plse">Generating…</span>
                  </span>
                : "✦ Generate Resume"}
            </button>
          </div>
        </div>

        {/* ══════════ RIGHT PREVIEW ══════════ */}
        <div style={{flex:1,overflowY:"auto",padding:"22px clamp(14px,3vw,26px) 100px"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
            <span style={{fontSize:9,fontWeight:700,letterSpacing:"2.5px",textTransform:"uppercase",color:"rgba(255,255,255,.22)"}}>Resume Preview</span>
            {result && <ProgressChecklist hasJD={hasJD} hasQuantified={hasQuantified} hasKeywords={hasKeywords} T={T}/>}
          </div>

          {result?.matchScore != null && (
            <MatchScore score={result.matchScore} keywords={result.matchedKeywords} T={T}/>
          )}

          {/* Resume paper with texture */}
          <div id="resume-print-root" style={{
            background:"#fff",borderRadius:16,overflow:"visible",
            boxShadow:"0 0 0 1px rgba(255,255,255,.05), 0 28px 70px rgba(0,0,0,.65)",position:"relative",
          }}>
            <div style={{position:"absolute",inset:0,borderRadius:16,pointerEvents:"none",zIndex:1,opacity:.4,
              backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='.04'/%3E%3C/svg%3E")`}}/>
            <div style={{position:"relative",zIndex:2}}>
              {loading  ? <ShimmerResume/>
               : !result ? <OnboardingEmpty T={T}/>
               : <ResumeDoc result={result} details={details} T={T} layout={layout}/>}
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING DOCK */}
      <FloatingDock theme={theme} setTheme={setTheme} layout={layout} setLayout={setLayout} result={result} T={T} onDownload={downloadJSON}/>
    </>
  );
}

/* ─────────────────────────────────────────
   COMPONENTS
───────────────────────────────────────── */
function ExperienceBlock({ block, index, onUpdate, onRemove, canRemove, T }: any) {
  return (
    <div className="gb bi" style={{padding:13}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:9,alignItems:"center"}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:T.h,boxShadow:`0 0 6px ${T.h}88`}}/>
          <span style={{fontSize:9,fontWeight:700,letterSpacing:"1.5px",textTransform:"uppercase",color:T.m}}>Role {index+1}</span>
        </div>
        {canRemove && (
          <button onClick={()=>onRemove(block.id)} style={{background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,.18)",fontSize:17,lineHeight:1,transition:"color .2s"}}
            onMouseEnter={e=>(e.target as any).style.color="#f87171"} onMouseLeave={e=>(e.target as any).style.color="rgba(255,255,255,.18)"}>×</button>
        )}
      </div>
      <div style={{display:"flex",gap:7,marginBottom:7}}>
        <input className="inp" value={block.title}   onChange={e=>onUpdate(block.id,"title",e.target.value)}   placeholder="Job Title" style={{flex:1}}/>
        <input className="inp" value={block.company} onChange={e=>onUpdate(block.id,"company",e.target.value)} placeholder="Company"   style={{flex:1}}/>
      </div>
      <textarea className="inp" value={block.raw} onChange={e=>onUpdate(block.id,"raw",e.target.value)} rows={3}
        placeholder="Raw duties, achievements, projects — anything…" style={{resize:"vertical",lineHeight:1.7}}/>
    </div>
  );
}

function ProgressChecklist({ hasJD, hasQuantified, hasKeywords, T }: any) {
  return (
    <div style={{display:"flex",gap:5}} className="no-print">
      {[["JD Added",hasJD],["Quantified",hasQuantified],["KW Matched",hasKeywords]].map(([label,done],i)=>(
        <div key={i} style={{display:"flex",alignItems:"center",gap:5,padding:"4px 9px",borderRadius:20,background:done?T.l:"rgba(255,255,255,.04)",border:`1px solid ${done?T.h+"55":"rgba(255,255,255,.07)"}`,transition:"all .3s"}}>
          <span style={{width:13,height:13,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,background:done?T.h:"rgba(255,255,255,.08)",color:done?"#fff":"rgba(255,255,255,.25)",flexShrink:0}}>{done?"✓":"·"}</span>
          <span style={{fontSize:9.5,fontWeight:600,color:done?T.m:"rgba(255,255,255,.25)",letterSpacing:".3px"}}>{label}</span>
        </div>
      ))}
    </div>
  );
}

function MatchScore({ score, keywords, T }: any) {
  const r = 38, circ = 2*Math.PI*r;
  const color = score>=70?"#10b981":score>=45?"#f59e0b":"#f43f5e";
  const label = score>=85?"🎉 Excellent match!":score>=70?"Strong alignment":score>=45?"Moderate — refine further":"Low match — tailor your experience";
  return (
    <div className="au no-print" style={{background:"rgba(255,255,255,.03)",backdropFilter:"blur(12px)",border:"1px solid rgba(255,255,255,.07)",borderRadius:16,padding:"14px 18px",marginBottom:16,display:"flex",alignItems:"center",gap:16}}>
      <svg width="86" height="86" viewBox="0 0 86 86">
        <circle cx="43" cy="43" r={r} fill="none" stroke="rgba(0,0,0,.06)" strokeWidth="7"/>
        <circle cx="43" cy="43" r={r} fill="none" stroke={color} strokeWidth="7"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ-(score/100)*circ}
          transform="rotate(-90 43 43)" style={{transition:"stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)"}}/>
        <text x="43" y="39" textAnchor="middle" fontSize="16" fontWeight="700" fill={color} fontFamily="Jost,sans-serif">{score}%</text>
        <text x="43" y="51" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,.28)" fontFamily="Jost,sans-serif">MATCH</text>
      </svg>
      <div style={{flex:1}}>
        <p style={{fontSize:13,fontWeight:600,color:"rgba(255,255,255,.8)",marginBottom:7}}>{label}</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
          {keywords?.slice(0,12).map((k: any,i: any)=>(
            <span key={i} style={{padding:"2px 9px",borderRadius:20,fontSize:10.5,background:T.l,color:T.m,border:`1px solid ${T.p}`,fontWeight:500}}>{k}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShimmerResume() {
  const L = (w: any,h=10,mt=0) => (
    <div style={{width:w,height:h,marginTop:mt,borderRadius:5,background:"rgba(0,0,0,.05)",overflow:"hidden",position:"relative"}}>
      <div className="sh" style={{position:"absolute",inset:0}}/>
    </div>
  );
  return (
    <div style={{padding:"44px 48px"}}>
      {L("42%",26,0)}{L("58%",13,10)}
      <div style={{display:"flex",gap:18,marginTop:10}}>{L("24%",10)}{L("20%",10)}{L("26%",10)}</div>
      <div style={{height:1,background:"rgba(0,0,0,.05)",margin:"22px 0"}}/>
      {L("18%",10)}{L("100%",10,14)}{L("96%",10,7)}{L("90%",10,7)}{L("75%",10,7)}
      <div style={{height:1,background:"rgba(0,0,0,.04)",margin:"22px 0"}}/>
      {L("16%",10)}{L("100%",10,14)}{L("92%",10,7)}{L("83%",10,7)}
      <div style={{height:1,background:"rgba(0,0,0,.04)",margin:"22px 0"}}/>
      {L("11%",10)}
      <div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:12}}>
        {[65,85,52,72,95,58,70].map((w: any,i: any)=>(
          <div key={i} style={{width:w,height:24,borderRadius:20,background:"rgba(0,0,0,.04)",overflow:"hidden",position:"relative"}}>
            <div className="sh" style={{position:"absolute",inset:0}}/>
          </div>
        ))}
      </div>
      <div style={{marginTop:26,textAlign:"center",paddingBottom:8}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:9,padding:"9px 18px",borderRadius:20,background:"rgba(249,115,22,.05)"}}>
          <span className="spin" style={{width:14,height:14,border:"2px solid rgba(249,115,22,.2)",borderTopColor:"#f97316",borderRadius:"50%",display:"inline-block"}}/>
          <span style={{fontSize:12,color:"rgba(0,0,0,.28)",fontWeight:500,letterSpacing:".4px"}}>AI is crafting your resume…</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   ONBOARDING EMPTY STATE
───────────────────────────────────────── */
function OnboardingEmpty({ T }: any) {
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:520,gap:16,padding:40,textAlign:"center"}}>
      <div style={{position:"relative",marginBottom:4}}>
        <div style={{width:76,height:76,borderRadius:22,background:T.l,border:`1.5px solid ${T.p}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:34}}>📄</div>
        <div style={{position:"absolute",bottom:-6,right:-6,width:26,height:26,borderRadius:9,background:`linear-gradient(135deg,${T.h},${T.d})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,boxShadow:`0 4px 12px ${T.h}55`}}>✦</div>
      </div>
      <div>
        <p style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#1a1a1a",fontWeight:600,marginBottom:8,lineHeight:1.3}}>Ready for a promotion?</p>
        <p style={{fontSize:13,color:"rgba(0,0,0,.38)",lineHeight:1.75,maxWidth:310}}>Add your experience in the left panel and click <strong style={{color:T.d}}>Generate Resume</strong> to see your AI-crafted, XYZ-formula resume appear here.</p>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8,alignItems:"flex-start",background:"rgba(0,0,0,.03)",border:"1px solid rgba(0,0,0,.06)",borderRadius:12,padding:"14px 18px",width:"100%",maxWidth:330}}>
        {["Paste a job description to get a match score","Add numbers for stronger bullet points","Switch themes and print to PDF when ready"].map((tip,i)=>(
          <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start"}}>
            <span style={{width:17,height:17,borderRadius:"50%",background:T.l,color:T.h,fontSize:9.5,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1}}>{i+1}</span>
            <span style={{fontSize:12,color:"rgba(0,0,0,.42)",lineHeight:1.6,textAlign:"left"}}>{tip}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   RESUME DOCUMENT
───────────────────────────────────────── */
function ResumeDoc({ result, details, T, layout }: any) {
  if (layout === "Minimal") return <ResumeDocMinimal result={result} details={details} T={T}/>;
  if (layout === "Split")   return <ResumeDocSplit result={result} details={details} T={T}/>;
  return <ResumeDocClassic result={result} details={details} T={T}/>;
}

function ResumeDocClassic({ result, details, T }: any) {
  const serif = "'Playfair Display',Georgia,serif";
  const sans  = "'Jost',sans-serif";
  return (
    <div className="ai" style={{padding:"clamp(30px,5vw,50px) clamp(26px,5vw,50px)"}}>
      {/* Header */}
      <div style={{borderBottom:`2.5px solid ${T.h}`,paddingBottom:18,marginBottom:22}}>
        <h1 style={{fontFamily:serif,fontSize:"clamp(24px,4vw,36px)",fontWeight:700,color:"#111",letterSpacing:"-1px",lineHeight:1.1}}>{details?.name || "Your Name"}</h1>
        <p style={{fontFamily:serif,fontStyle:"italic",fontSize:13,color:T.m,marginTop:4,marginBottom:10,letterSpacing:".2px"}}>{details?.subtitle || "Senior Professional · Technologist · Leader"}</p>
        <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
          {[details?.email || "you@email.com", details?.location || "San Francisco, CA", details?.link || "linkedin.com/in/you"].filter(Boolean).map((x,i)=>(
            <span key={i} style={{fontSize:11.5,color:"#777",fontFamily:sans,display:"flex",alignItems:"center",gap:5,letterSpacing:".3px"}}>
              <span style={{color:T.h,fontSize:7}}>◆</span>{x}
            </span>
          ))}
        </div>
      </div>

      {/* Summary */}
      {result.summary && (
        <div style={{marginBottom:24}}>
          <SecTitle serif={serif} T={T}>Professional Summary</SecTitle>
          <p style={{fontSize:12.5,lineHeight:1.9,color:"#444",fontFamily:sans,fontStyle:"italic",letterSpacing:".1px",paddingLeft:14,borderLeft:`3px solid ${T.h}33`}}>{result.summary}</p>
        </div>
      )}

      {/* Experience with vertical accent line */}
      <div style={{marginBottom:24}}>
        <SecTitle serif={serif} T={T}>Professional Experience</SecTitle>
        <div style={{borderLeft:`2px solid ${T.h}18`,paddingLeft:22,display:"flex",flexDirection:"column",gap:22}}>
          {result.experiences?.map((exp: any,i: any)=>(
            <div key={i} className="print-bullet">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:9,height:9,borderRadius:"50%",background:T.h,flexShrink:0,marginLeft:-27,marginRight:18,boxShadow:`0 0 0 3px ${T.h}22`}}/>
                    <h3 style={{fontFamily:serif,fontSize:16,fontWeight:600,color:"#111",letterSpacing:"-.2px"}}>{exp.title}</h3>
                  </div>
                  <p style={{fontSize:10.5,fontWeight:600,color:T.m,letterSpacing:"1.2px",textTransform:"uppercase",fontFamily:sans,marginTop:3}}>{exp.company}</p>
                </div>
                <span style={{fontSize:10.5,color:"#bbb",fontFamily:sans}}>Recent</span>
              </div>
              <ul style={{paddingLeft:0,listStyle:"none",marginTop:9}}>
                {exp.bullets?.map((b: any,j: any)=><HoverBullet key={j} b={b} T={T} sans={sans}/>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Skills */}
      {result.skills && (
        <>
          <div style={{height:1,background:"#eee",marginBottom:16}}/>
          <SecTitle serif={serif} T={T}>Skills</SecTitle>
          <div style={{display:"flex",flexDirection:"column",gap:9}}>
            {result.skills.technical?.length>0 && <PillRow label="Technical"  items={result.skills.technical} T={T} sans={sans}/>}
            {result.skills.soft?.length>0      && <PillRow label="Leadership" items={result.skills.soft}      T={T} sans={sans} soft/>}
          </div>
        </>
      )}
    </div>
  );
}

function ResumeDocMinimal({ result, details, T }: any) {
  const serif = "'Playfair Display',Georgia,serif";
  const sans  = "'Jost',sans-serif";
  return (
    <div className="ai" style={{padding:"clamp(30px,5vw,50px) clamp(26px,5vw,50px)"}}>
      <div style={{textAlign:"center",marginBottom:24}}>
        <h1 style={{fontFamily:sans,fontSize:"clamp(24px,4vw,34px)",fontWeight:600,color:"#111",letterSpacing:"-1px",lineHeight:1.1}}>{details?.name || "Your Name"}</h1>
        <p style={{fontFamily:sans,fontSize:14,color:T.h,marginTop:4,marginBottom:6,fontWeight:500,letterSpacing:".5px",textTransform:"uppercase"}}>{details?.subtitle || "Senior Professional · Technologist · Leader"}</p>
        <div style={{display:"flex",gap:16,justifyContent:"center",flexWrap:"wrap"}}>
          {[details?.email || "you@email.com", details?.location || "San Francisco, CA", details?.link || "linkedin.com/in/you"].filter(Boolean).map((x,i)=>(
            <span key={i} style={{fontSize:11.5,color:"#555",fontFamily:sans}}>{x}</span>
          ))}
        </div>
      </div>
      {result.summary && (
        <div style={{marginBottom:24}}>
          <p style={{fontSize:12.5,lineHeight:1.8,color:"#333",fontFamily:sans}}>{result.summary}</p>
        </div>
      )}
      <div style={{height:1,background:"#eee",marginBottom:20}}/>
      <div style={{marginBottom:24}}>
        {result.experiences?.map((exp: any,i: any)=>(
          <div key={i} className="print-bullet" style={{marginBottom:18}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:4}}>
              <h3 style={{fontFamily:sans,fontSize:15,fontWeight:600,color:"#111"}}>{exp.title} <span style={{fontWeight:400,color:"#666"}}>| {exp.company}</span></h3>
              <span style={{fontSize:10.5,color:"#aaa",fontFamily:sans}}>Recent</span>
            </div>
            <ul style={{paddingLeft:16,marginTop:6,color:"#444",listStyleType:"circle"}}>
              {exp.bullets?.map((b: any,j: any)=><HoverBullet key={j} b={b} T={T} sans={sans} minimal/>)}
            </ul>
          </div>
        ))}
      </div>
      {result.skills && (
        <>
          <div style={{height:1,background:"#eee",marginBottom:16}}/>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {result.skills.technical?.length>0 && <p style={{fontFamily:sans,fontSize:12,color:"#333"}}><strong style={{color:"#111"}}>Technical:</strong> {result.skills.technical.join(", ")}</p>}
            {result.skills.soft?.length>0      && <p style={{fontFamily:sans,fontSize:12,color:"#333"}}><strong style={{color:"#111"}}>Leadership:</strong> {result.skills.soft.join(", ")}</p>}
          </div>
        </>
      )}
    </div>
  );
}

function ResumeDocSplit({ result, details, T }: any) {
  const serif = "'Playfair Display',Georgia,serif";
  const sans  = "'Jost',sans-serif";
  return (
    <div className="ai" style={{display:"flex",minHeight:800}}>
      {/* Left Column */}
      <div style={{width:"32%",background:T.l,padding:"40px 26px" }}>
        <h1 style={{fontFamily:sans,fontSize:22,fontWeight:700,color:"#111",lineHeight:1.1,marginBottom:4}}>{details?.name || "Your Name"}</h1>
        <p style={{fontFamily:sans,fontSize:11,color:T.d,fontWeight:600,letterSpacing:".5px",textTransform:"uppercase",marginBottom:24}}>{details?.subtitle || "Professional"}</p>
        
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:32}}>
          {[details?.email || "you@email.com", details?.location || "San Francisco, CA", details?.link || "linkedin.com/in/you"].filter(Boolean).map((x,i)=>(
            <span key={i} style={{fontSize:11,color:"#444",fontFamily:sans,wordBreak:"break-all"}}>{x}</span>
          ))}
        </div>

        {result.skills && (
          <div>
            <h2 style={{fontFamily:sans,fontSize:10,fontWeight:700,letterSpacing:"1.5px",textTransform:"uppercase",color:T.d,marginBottom:12}}>Skills</h2>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {result.skills.technical?.length>0 && (
                <div>
                  <p style={{fontSize:9.5,fontWeight:600,color:"#777",marginBottom:6,textTransform:"uppercase"}}>Technical</p>
                  <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                    {result.skills.technical.map((s: any,i: any)=><span key={i} style={{fontSize:10.5,background:"rgba(255,255,255,.6)",padding:"2px 8px",borderRadius:4,color:"#333"}}>{s}</span>)}
                  </div>
                </div>
              )}
              {result.skills.soft?.length>0 && (
                <div>
                  <p style={{fontSize:9.5,fontWeight:600,color:"#777",marginBottom:6,textTransform:"uppercase"}}>Leadership</p>
                  <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                    {result.skills.soft.map((s: any,i: any)=><span key={i} style={{fontSize:10.5,background:"rgba(255,255,255,.6)",padding:"2px 8px",borderRadius:4,color:"#333"}}>{s}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div style={{flex:1,padding:"40px 36px",background:"#fff"}}>
        {result.summary && (
          <div style={{marginBottom:28}}>
            <h2 style={{fontFamily:sans,fontSize:13,fontWeight:700,color:T.h,textTransform:"uppercase",letterSpacing:"1px",marginBottom:10}}>Summary</h2>
            <p style={{fontSize:12.5,lineHeight:1.8,color:"#444",fontFamily:sans}}>{result.summary}</p>
          </div>
        )}
        <div>
          <h2 style={{fontFamily:sans,fontSize:13,fontWeight:700,color:T.h,textTransform:"uppercase",letterSpacing:"1px",marginBottom:16}}>Experience</h2>
          <div style={{display:"flex",flexDirection:"column",gap:20}}>
            {result.experiences?.map((exp: any,i: any)=>(
              <div key={i} className="print-bullet">
                <div style={{marginBottom:6}}>
                  <h3 style={{fontFamily:sans,fontSize:15,fontWeight:600,color:"#222"}}>{exp.title}</h3>
                  <p style={{fontSize:11.5,fontWeight:500,color:T.d,fontFamily:sans}}>{exp.company}</p>
                </div>
                <ul style={{paddingLeft:16,marginTop:6,color:"#444",listStyleType:"circle"}}>
                  {exp.bullets?.map((b: any,j: any)=><HoverBullet key={j} b={b} T={T} sans={sans} minimal/>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SecTitle({ children, serif, T }: any) {
  return <h2 style={{fontFamily:serif,fontSize:10,fontWeight:600,letterSpacing:"2.5px",textTransform:"uppercase",color:T.h,marginBottom:13,opacity:.85}}>{children}</h2>;
}

/* Bullet with Copy + Fix tooltip — interactive in preview, clean in print */
function HoverBullet({ b, T, sans, minimal }: any) {
  const [hover,  setHover]  = useState(false);
  const [tip,    setTip]    = useState(false);
  const [copied, setCopied] = useState(false);

  const copyText = async () => {
    try { await navigator.clipboard.writeText(b.text); setCopied(true); setTimeout(()=>setCopied(false),1800); } catch {}
  };

  return (
    <li className="print-bullet" style={{display:"flex",gap:9,fontSize:12.5,lineHeight:1.85,color:"#333",marginBottom:4,fontFamily:sans,position:"relative",letterSpacing:".05px", listStyle: minimal ? "inherit" : "none"}}
      onMouseEnter={()=>setHover(true)} onMouseLeave={()=>{setHover(false);setTip(false);}}>
      {!minimal && <span style={{color:T.h,marginTop:5,flexShrink:0,fontSize:8}}>◆</span>}
      <span style={{flex:1,background:b.weak&&hover?T.l:"transparent",borderRadius:4,padding:b.weak&&hover?"1px 5px":"0",transition:"background .2s"}}>
        {b.text}
        {hover && (
          <span className="no-print" style={{display:"inline-flex",gap:5,marginLeft:7,verticalAlign:"middle"}}>
            <button onClick={copyText} style={{
              padding:"1px 7px",borderRadius:20,border:`1px solid ${copied?T.h:T.h+"55"}`,
              background:copied?T.h:T.l,color:copied?"#fff":T.h,
              fontSize:9.5,cursor:"pointer",fontWeight:600,transition:"all .2s",
            }}>{copied?"✓ Copied":"Copy"}</button>
            {b.weak && (
              <button onClick={()=>setTip(t=>!t)} style={{
                padding:"1px 7px",borderRadius:20,border:`1px solid ${T.h}`,
                background:T.h,color:"#fff",fontSize:9.5,cursor:"pointer",fontWeight:600,
              }}>✦ Fix</button>
            )}
          </span>
        )}
      </span>
      {tip && b.suggestion && (
        <div className="au" style={{
          position:"absolute",left:0,top:"calc(100% + 4px)",zIndex:99,
          background:"#1a1208",color:"#f5f5f5",fontSize:11.5,lineHeight:1.7,
          padding:"11px 15px",borderRadius:12,maxWidth:420,
          boxShadow:`0 12px 40px rgba(0,0,0,.4)`,fontFamily:sans,
          border:`1px solid ${T.h}44`,
        }}>
          <span style={{fontSize:9,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",color:T.m,display:"block",marginBottom:5}}>✦ Suggestion</span>
          {b.suggestion}
        </div>
      )}
    </li>
  );
}

function PillRow({ label, items, T, sans, soft }: any) {
  return (
    <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
      <span style={{fontSize:9.5,fontWeight:700,color:"#bbb",fontFamily:sans,minWidth:74,paddingTop:4,letterSpacing:".8px",textTransform:"uppercase"}}>{label}</span>
      <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
        {items.map((s: any,i: any)=>(
          <span key={i} style={{
            padding:"3px 11px",borderRadius:20,fontSize:11.5,fontFamily:sans,fontWeight:500,
            background:soft?"#f5f0ea":T.l, color:soft?"#5a4a3a":T.h,
            border:`1px solid ${soft?"#e8ddd0":T.p}`,letterSpacing:".2px",
          }}>{s}</span>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   FLOATING DOCK
───────────────────────────────────────── */
function FloatingDock({ theme, setTheme, layout, setLayout, result, T, onDownload }: any) {
  return (
    <div className="du no-print" style={{
      position:"fixed",bottom:18,left:"50%",transform:"translateX(-50%)",
      display:"flex",alignItems:"center",gap:9,
      background:"rgba(14,12,10,.85)",backdropFilter:"blur(22px)",WebkitBackdropFilter:"blur(22px)",
      border:"1px solid rgba(255,255,255,.09)",borderRadius:20,padding:"8px 15px",
      boxShadow:"0 20px 60px rgba(0,0,0,.55)",zIndex:200,
    }}>
      <span style={{fontSize:9,fontWeight:700,letterSpacing:"1.5px",textTransform:"uppercase",color:"rgba(255,255,255,.18)",marginRight:1}}>Layout</span>
      {["Classic","Minimal","Split"].map(l=>(
        <button key={l} onClick={()=>setLayout(l)} style={{
          background:layout===l?T.l:"transparent",color:layout===l?T.m:"rgba(255,255,255,.4)",
          border:`1px solid ${layout===l?T.h+"66":"transparent"}`,
          borderRadius:10,padding:"3px 8px",fontSize:10.5,cursor:"pointer",fontWeight:500,transition:"all .2s"
        }}>{l}</button>
      ))}
      <div style={{width:1,height:16,background:"rgba(255,255,255,.08)",margin:"0 3px"}}/>
      <span style={{fontSize:9,fontWeight:700,letterSpacing:"1.5px",textTransform:"uppercase",color:"rgba(255,255,255,.18)",marginRight:3,marginLeft:3}}>Theme</span>
      {Object.entries(THEMES).map(([name,t])=>(
        <button key={name} onClick={()=>setTheme(name)} title={name} style={{
          width:20,height:20,borderRadius:"50%",background:t.h,cursor:"pointer",outline:"none",
          border:theme===name?"3px solid rgba(255,255,255,.75)":"2px solid transparent",
          boxShadow:theme===name?`0 0 10px ${t.h}99`:"none",
          transition:"all .2s",
        }}/>
      ))}
      <div style={{width:1,height:16,background:"rgba(255,255,255,.08)",margin:"0 3px"}}/>
      <DockBtn onClick={onDownload}        T={T} label="⬇ Backup JSON"/>
      {result && <DockBtn onClick={()=>window.print()} T={T} label="🖨 Print / PDF"/>}
    </div>
  );
}

function DockBtn({ onClick, T, label }: any) {
  const [hov,setHov] = useState(false);
  return (
    <button onClick={onClick}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{
        padding:"5px 12px",borderRadius:10,
        border:`1px solid ${hov?T.h+"66":"rgba(255,255,255,.08)"}`,
        background:hov?T.l:"rgba(255,255,255,.04)",
        color:hov?T.m:"rgba(255,255,255,.5)",
        fontSize:11.5,fontWeight:600,cursor:"pointer",
        transition:"all .2s",letterSpacing:".3px",whiteSpace:"nowrap",
      }}>{label}</button>
  );
}


        export default App;
    