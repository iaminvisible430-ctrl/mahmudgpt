import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

type Msg = { role: "me" | "ai"; text: string };
type Chat = { id: string; title: string; messages: Msg[] };

const starters = [
  ["Plan", "Help me plan my week around one big goal"],
  ["Code", "Review a piece of code with me"],
  ["Write", "Draft an announcement for a new product"],
  ["Learn", "Explain how APIs work, with an example"],
];

const load = (): Chat[] => { try { return JSON.parse(localStorage.getItem("nexus-chats") || "[]"); } catch { return []; } };

const Mark = ({ size = 28, busy = false }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={busy ? "nx-spin" : ""}>
    <ellipse cx="16" cy="16" rx="14" ry="6" fill="none" stroke="var(--acc)" strokeWidth="2" transform="rotate(-35 16 16)" />
    <circle cx="16" cy="16" r="5" fill="var(--ink)" /><circle cx="27" cy="8.5" r="2.5" fill="var(--acc)" />
  </svg>
);

const Body = ({ text }: { text: string }) => (
  <>{text.split("```").map((part, i) => i % 2
    ? <pre key={i}><button onClick={() => navigator.clipboard.writeText(part.replace(/^.*\n/, ""))}>Copy</button><code>{part.replace(/^.*\n/, "")}</code></pre>
    : <span key={i}>{part.split("**").map((s, j) => j % 2 ? <strong key={j}>{s}</strong> : s)}</span>)}</>
);

const css = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap');
.nx{--bg:#0f1218;--panel:#161a23;--line:#272d3a;--ink:#f1eee8;--mut:#9299a8;--acc:#ff9466;display:flex;height:100dvh;background:var(--bg);color:var(--ink);font:15px/1.65 'Instrument Sans',system-ui,sans-serif}
.nx.light{--bg:#f7f4ee;--panel:#fffdf9;--line:#e3ddd1;--ink:#1a1d25;--mut:#636875;--acc:#c4522a}
.nx button,.nx a{font:inherit;color:inherit;cursor:pointer;border-radius:10px}.nx button:focus-visible,.nx a:focus-visible{outline:2px solid var(--acc)}
.nx aside{width:264px;flex:none;background:var(--panel);border-right:1px solid var(--line);display:flex;flex-direction:column;padding:14px;gap:4px}
.nx .item{display:block;text-align:left;padding:8px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}.nx .item:hover,.nx .on{background:var(--line)}
.nx .brand{display:flex;align-items:center;gap:8px;font:26px 'Instrument Serif',serif;margin-bottom:10px}
.nx main{flex:1;min-width:0;display:flex;flex-direction:column}.nx header{display:flex;justify-content:space-between;padding:10px 14px}
.nx .scroll{flex:1;overflow:auto;padding:0 18px}.nx .col{max-width:740px;margin:auto;width:100%}
.nx h1{font:400 clamp(36px,6vw,60px)/1.05 'Instrument Serif',serif;margin:10vh 0 26px}.nx h1 em{color:var(--acc)}
.nx .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
.nx .card{text-align:left;padding:14px;border:1px solid var(--line);background:var(--panel)}.nx .card:hover{border-color:var(--acc)}.nx .card b{display:block;color:var(--acc)}
.nx .me{width:fit-content;max-width:85%;margin:22px 0 22px auto;background:var(--panel);border:1px solid var(--line);padding:10px 16px;border-radius:18px;white-space:pre-wrap}
.nx .ai{display:flex;gap:12px;margin:22px 0}.nx .ai>div{min-width:0;white-space:pre-wrap}.nx .ai svg{flex:none}
.nx pre{background:#090b10;color:#e8e6e1;border-radius:12px;padding:12px;overflow:auto}.nx pre button{float:right;color:#bbb}
.nx .box{margin:10px auto 14px;background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:12px}.nx .box:focus-within{border-color:var(--acc)}
.nx textarea{width:100%;background:none;border:0;outline:0;resize:none;color:inherit;font:inherit}
.nx .bar{display:flex;gap:8px;align-items:center}.nx .pill{padding:4px 12px;border:1px solid var(--line)}
.nx .send{margin-left:auto;background:var(--acc);color:var(--bg);padding:6px 18px;font-weight:600}.nx button:disabled{opacity:.45}
.nx-spin{animation:nx 1.4s linear infinite}@keyframes nx{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.nx-spin{animation:none}}
@media(max-width:720px){.nx aside{position:fixed;inset:0 auto 0 0;z-index:5}}`;

export default function Nexus() {
  const [chats, setChats] = useState<Chat[]>(load);
  const [id, setId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("smart");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(() => window.innerWidth > 720);
  const [light, setLight] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const chat = chats.find(c => c.id === id);

  useEffect(() => { try { localStorage.setItem("nexus-chats", JSON.stringify(chats.slice(0, 30))); } catch { /* storage full */ } }, [chats]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [chat?.messages.length, busy]);

  const go = (next: string | null) => { abort.current?.abort(); setId(next); setError(""); if (window.innerWidth <= 720) setOpen(false); };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const cid = chat?.id ?? crypto.randomUUID();
    const messages: Msg[] = [...(chat?.messages ?? []), { role: "me", text }];
    setChats(p => [{ id: cid, title: messages[0].text.slice(0, 40), messages }, ...p.filter(c => c.id !== cid)]);
    setId(cid); setInput(""); setError(""); setBusy(true);
    abort.current = new AbortController();
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, mode }), signal: abort.current.signal });
      const data = await r.json().catch(() => ({ error: `Server error (${r.status}).` }));
      if (!r.ok) throw new Error(data.error);
      setChats(p => p.map(c => c.id === cid ? { ...c, messages: [...messages, { role: "ai", text: data.text }] } : c));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className={`nx ${light ? "light" : ""}`}>
      <style>{css}</style>
      {open && (
        <aside>
          <div className="brand"><Mark />Air Nexus</div>
          <button className="item" onClick={() => go(null)}>＋ New chat</button>
          <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
            {chats.map(c => <button key={c.id} className={`item ${c.id === id ? "on" : ""}`} onClick={() => go(c.id)}>{c.title}</button>)}
          </div>
          <Link className="item" to="/classic">Full workspace</Link>
          <button className="item" onClick={() => setLight(!light)}>{light ? "Dark" : "Light"} theme</button>
        </aside>
      )}
      <main>
        <header><button className="pill" onClick={() => setOpen(!open)} aria-label="Toggle sidebar">☰</button><span style={{ color: "var(--mut)" }}>Chats stay on this device</span></header>
        <div className="scroll"><div className="col">
          {!chat && (
            <>
              <h1>Curiosity brings <em>knowledge.</em></h1>
              <div className="grid">{starters.map(([k, v]) => <button key={k} className="card" onClick={() => setInput(v)}><b>{k}</b>{v}</button>)}</div>
            </>
          )}
          {chat?.messages.map((m, i) => m.role === "me"
            ? <div key={i} className="me">{m.text}</div>
            : <div key={i} className="ai"><Mark size={22} /><div><Body text={m.text} /></div></div>)}
          {busy && <div className="ai" role="status"><Mark size={22} busy />Thinking…</div>}
          {error && <p role="alert" style={{ color: "var(--acc)" }}>{error}</p>}
          <div ref={end} />
        </div></div>
        <div style={{ padding: "0 14px" }}><div className="col box">
          <textarea rows={2} value={input} placeholder="Ask Air Nexus anything" aria-label="Message" onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          <div className="bar">
            {["fast", "smart"].map(m => <button key={m} className={`pill ${mode === m ? "on" : ""}`} style={mode === m ? { borderColor: "var(--acc)" } : {}} onClick={() => setMode(m)}>{m === "fast" ? "Fast" : "Smart"}</button>)}
            {busy ? <button className="send" onClick={() => abort.current?.abort()}>Stop</button> : <button className="send" disabled={!input.trim()} onClick={send}>Send</button>}
          </div>
        </div></div>
      </main>
    </div>
  );
}
