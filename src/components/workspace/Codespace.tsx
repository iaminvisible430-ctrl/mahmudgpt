// Codespace-lite: Monaco multi-file editor + WebContainer Node runtime + xterm terminal.
// JS/TS execution is in-browser via StackBlitz WebContainers (no backend).
import React, { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { WebContainer } from "@webcontainer/api";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import "xterm/css/xterm.css";
import { Button } from "@/components/ui/button";
import { Play, Square, FileCode, Plus, X, Loader2, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileMap { [path: string]: string; }

const STARTER_FILES: FileMap = {
  "package.json": JSON.stringify({
    name: "airnexus-codespace",
    type: "module",
    scripts: { dev: "node index.js" },
    dependencies: {},
  }, null, 2),
  "index.js": `console.log("Hello from AirNexus Codespace");
console.log("Node:", process.version);

// Try a tiny HTTP server:
// import http from 'http';
// http.createServer((req, res) => res.end('hi')).listen(3000);
`,
};

let containerSingleton: WebContainer | null = null;

interface Props { open: boolean; onClose: () => void; }

const Codespace: React.FC<Props> = ({ open, onClose }) => {
  const [files, setFiles] = useState<FileMap>(STARTER_FILES);
  const [active, setActive] = useState("index.js");
  const [booting, setBooting] = useState(false);
  const [running, setRunning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const termRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const procRef = useRef<any>(null);
  const wcRef = useRef<WebContainer | null>(null);

  // init terminal once
  useEffect(() => {
    if (!open || !termRef.current || xtermRef.current) return;
    const term = new Terminal({
      convertEol: true, fontSize: 12, theme: { background: "#000000", foreground: "#e5e5e5" },
      fontFamily: "JetBrains Mono, monospace",
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(termRef.current);
    setTimeout(() => fit.fit(), 50);
    xtermRef.current = term;
    fitRef.current = fit;
    term.writeln("\x1b[1;36mAirNexus Codespace\x1b[0m — Node + npm in your browser");
    term.writeln("Press \x1b[33mRun\x1b[0m to boot the WebContainer.");
    const onResize = () => fit.fit();
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); };
  }, [open]);

  const boot = async () => {
    if (wcRef.current) return wcRef.current;
    setBooting(true);
    xtermRef.current?.writeln("\r\n\x1b[2m• Booting WebContainer…\x1b[0m");
    try {
      if (!containerSingleton) containerSingleton = await WebContainer.boot();
      wcRef.current = containerSingleton;
      const tree: any = {};
      Object.entries(files).forEach(([path, content]) => {
        tree[path] = { file: { contents: content } };
      });
      await wcRef.current.mount(tree);
      wcRef.current.on("server-ready", (_port, url) => {
        setPreviewUrl(url);
        xtermRef.current?.writeln(`\r\n\x1b[1;32m▶ Preview ready:\x1b[0m ${url}`);
      });
      xtermRef.current?.writeln("\x1b[2m• Ready.\x1b[0m");
    } catch (e: any) {
      xtermRef.current?.writeln(`\r\n\x1b[31m✖ ${e.message}\x1b[0m`);
      xtermRef.current?.writeln("\x1b[2m  (WebContainers require cross-origin isolation; preview env may not support it.)\x1b[0m");
    } finally { setBooting(false); }
    return wcRef.current!;
  };

  const run = async () => {
    const wc = await boot();
    if (!wc) return;
    // sync current files into FS
    for (const [path, content] of Object.entries(files)) {
      try { await wc.fs.writeFile(path, content); } catch {}
    }
    setRunning(true);
    xtermRef.current?.writeln("\r\n\x1b[1;36m$ npm install && npm run dev\x1b[0m");
    try {
      const install = await wc.spawn("npm", ["install"]);
      install.output.pipeTo(new WritableStream({ write: c => xtermRef.current?.write(c) }));
      const code = await install.exit;
      if (code !== 0) { xtermRef.current?.writeln(`\r\n\x1b[31m✖ install failed (${code})\x1b[0m`); setRunning(false); return; }

      const proc = await wc.spawn("npm", ["run", "dev"]);
      procRef.current = proc;
      proc.output.pipeTo(new WritableStream({ write: c => xtermRef.current?.write(c) }));
      proc.exit.then(c => { xtermRef.current?.writeln(`\r\n\x1b[2m• exited (${c})\x1b[0m`); setRunning(false); });
    } catch (e: any) {
      xtermRef.current?.writeln(`\r\n\x1b[31m✖ ${e.message}\x1b[0m`);
      setRunning(false);
    }
  };

  const stop = async () => {
    try { procRef.current?.kill(); } catch {}
    setRunning(false);
  };

  const addFile = () => {
    const name = prompt("File name (e.g. utils.js)");
    if (!name || files[name]) return;
    setFiles({ ...files, [name]: "// new file\n" });
    setActive(name);
  };

  const removeFile = (name: string) => {
    if (Object.keys(files).length === 1) return;
    const next = { ...files }; delete next[name];
    setFiles(next);
    if (active === name) setActive(Object.keys(next)[0]);
  };

  if (!open) return null;

  const lang = (() => {
    if (active.endsWith(".ts") || active.endsWith(".tsx")) return "typescript";
    if (active.endsWith(".json")) return "json";
    if (active.endsWith(".css")) return "css";
    if (active.endsWith(".html")) return "html";
    if (active.endsWith(".md")) return "markdown";
    return "javascript";
  })();

  return (
    <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-md flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2 border-b border-border bg-background">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-md bg-gradient-brand flex items-center justify-center shrink-0">
            <FileCode className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold truncate">Codespace</span>
          <span className="text-[10px] text-muted-foreground hidden sm:inline">Node · npm · in-browser</span>
        </div>
        <div className="flex items-center gap-1.5">
          {!running ? (
            <Button size="sm" onClick={run} disabled={booting} className="bg-gradient-brand text-white h-8">
              {booting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Play className="h-3.5 w-3.5 mr-1" />Run</>}
            </Button>
          ) : (
            <Button size="sm" variant="destructive" onClick={stop} className="h-8">
              <Square className="h-3.5 w-3.5 mr-1" />Stop
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Body — mobile: stacked, desktop: split */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* File tabs + editor */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center gap-1 px-2 py-1 border-b border-border overflow-x-auto bg-muted/30">
            {Object.keys(files).map(f => (
              <button key={f} onClick={() => setActive(f)}
                className={cn("group px-2.5 py-1 text-xs rounded-md flex items-center gap-1 shrink-0",
                  active === f ? "bg-background border border-border" : "hover:bg-accent text-muted-foreground")}>
                {f}
                {Object.keys(files).length > 1 && (
                  <span onClick={(e) => { e.stopPropagation(); removeFile(f); }}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive">×</span>
                )}
              </button>
            ))}
            <button onClick={addFile} className="p-1 rounded hover:bg-accent shrink-0"><Plus className="h-3 w-3" /></button>
          </div>
          <div className="flex-1 min-h-0">
            <Editor
              height="100%" theme="vs-dark" language={lang} value={files[active]}
              onChange={(v) => setFiles({ ...files, [active]: v ?? "" })}
              options={{
                minimap: { enabled: false }, fontSize: 13, fontFamily: "JetBrains Mono, monospace",
                tabSize: 2, scrollBeyondLastLine: false, automaticLayout: true,
              }}
            />
          </div>
        </div>

        {/* Terminal + preview */}
        <div className="lg:w-[420px] border-t lg:border-t-0 lg:border-l border-border flex flex-col h-[40vh] lg:h-auto">
          {previewUrl && (
            <div className="border-b border-border">
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] bg-muted/40">
                <Globe className="h-3 w-3" /> <span className="truncate flex-1">{previewUrl}</span>
              </div>
              <iframe src={previewUrl} className="w-full h-40 bg-white" title="preview" />
            </div>
          )}
          <div ref={termRef} className="flex-1 bg-black p-1 min-h-0" />
        </div>
      </div>
    </div>
  );
};

export default Codespace;
