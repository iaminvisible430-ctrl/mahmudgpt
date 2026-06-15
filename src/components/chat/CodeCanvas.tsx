import React, { useState, useMemo, useEffect } from "react";
import { X, Play, Copy, Check, Bug, FileCode, Maximize2, Minimize2, Download, SplitSquareHorizontal, Monitor, Cloud, Wand2, Rocket, Terminal as TermIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "@/lib/utils";
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  SandpackFileExplorer,
} from "@codesandbox/sandpack-react";

interface CodeFile {
  name: string;
  language: string;
  content: string;
}

interface Props {
  content: string;
  onClose: () => void;
  onAutoDebug?: (code: string) => void;
  onOpenInCodespace?: (files: Record<string, string>, template?: string) => void;
  onRewrite?: (instruction: string, code: string) => void;
}

const CodeCanvas: React.FC<Props> = ({ content, onClose, onAutoDebug, onRewrite }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [layout, setLayout] = useState<"code" | "split" | "preview" | "ide">("split");

  const files: CodeFile[] = useMemo(() => {
    const codeBlocks: CodeFile[] = [];
    const regex = /```(\w+)?(?:\s+(?:\/\/|#|<!--)?\s*([^\n`]+?))?[\s\n]([\s\S]*?)```/g;
    let match;
    let idx = 0;
    while ((match = regex.exec(content)) !== null) {
      const lang = (match[1] || "text").toLowerCase();
      const extMap: Record<string, string> = {
        javascript: "js", js: "js", typescript: "ts", ts: "ts",
        jsx: "jsx", tsx: "tsx", python: "py", html: "html", css: "css",
        json: "json", vue: "vue", svelte: "svelte", rust: "rs", go: "go",
        java: "java", cpp: "cpp", c: "c", bash: "sh", sh: "sh", sql: "sql",
      };
      const ext = extMap[lang] || lang;
      const fileName = match[2]?.trim().replace(/[`"']/g, "") || `file${idx > 0 ? idx : ""}.${ext}`;
      codeBlocks.push({ name: fileName, language: lang, content: match[3].trim() });
      idx++;
    }
    if (codeBlocks.length === 0) {
      codeBlocks.push({ name: "code.txt", language: "text", content });
    }
    return codeBlocks;
  }, [content]);

  const activeFile = files[activeTab] || files[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadAll = () => {
    files.forEach(f => {
      const blob = new Blob([f.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = f.name; a.click();
      URL.revokeObjectURL(url);
    });
  };

  const buildCombinedHtml = (): string => {
    const htmlFile = files.find(f => ["html", "htm"].includes(f.language.toLowerCase()));
    const cssFile = files.find(f => f.language.toLowerCase() === "css");
    const jsFiles = files.filter(f => ["javascript", "js", "typescript", "ts"].includes(f.language.toLowerCase()));

    if (htmlFile) {
      let html = htmlFile.content;
      if (cssFile) html = html.replace("</head>", `<style>${cssFile.content}</style></head>`);
      if (jsFiles.length) html = html.replace("</body>", jsFiles.map(j => `<script>${j.content}</script>`).join("") + "</body>");
      return html;
    }

    const css = cssFile ? `<style>${cssFile.content}</style>` : "";
    const js = jsFiles.map(j => `<script>${j.content}</script>`).join("");
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}</head><body>${js}</body></html>`;
  };

  // Render React/JSX/TSX in the normal preview iframe via Babel standalone + esm.sh.
  // Runs the user's REAL code — no sample doc.
  const buildReactHtml = (): string => {
    const reactFiles = files.filter(f => /\.(jsx|tsx)$/i.test(f.name) || ["jsx","tsx"].includes(f.language.toLowerCase()) || /from ['"]react['"]/.test(f.content));
    const cssFiles = files.filter(f => f.language.toLowerCase() === "css");
    // Pick the entry: file that defines `App` or `export default` or the first one.
    const entry =
      reactFiles.find(f => /export\s+default/.test(f.content)) ||
      reactFiles.find(f => /function\s+App\b|const\s+App\s*=/.test(f.content)) ||
      reactFiles[0];
    if (!entry) return buildCombinedHtml();

    // Strip imports — esm.sh handles deps via importmap. Keep code that defines App.
    const stripped = entry.content
      .replace(/^\s*import\s+[^;]+;?\s*$/gm, "")
      .replace(/^\s*export\s+default\s+/gm, "const __default = ")
      .replace(/^\s*export\s+/gm, "");

    const css = cssFiles.map(c => c.content).join("\n");
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script type="importmap">{"imports":{"react":"https://esm.sh/react@18.3.1","react-dom":"https://esm.sh/react-dom@18.3.1","react-dom/client":"https://esm.sh/react-dom@18.3.1/client"}}</script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<style>html,body,#root{margin:0;padding:0;min-height:100vh;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}${css}</style>
</head><body><div id="root"></div>
<script type="module">
import React from "react";
import { createRoot } from "react-dom/client";
window.React = React;
const src = ${JSON.stringify(stripped)};
try {
  const out = Babel.transform(src, { presets: ["react", ["typescript", { allExtensions: true, isTSX: true }]], filename: "user.tsx" }).code;
  const fn = new Function("React", out + "\\nreturn (typeof __default !== 'undefined' ? __default : (typeof App !== 'undefined' ? App : null));");
  const Comp = fn(React);
  if (!Comp) { document.getElementById("root").innerHTML = "<pre style='padding:20px;color:#f87171;font-family:monospace'>No App or default export found.</pre>"; }
  else { createRoot(document.getElementById("root")).render(React.createElement(Comp)); }
  parent.postMessage({ __canvas: true, level: "ok", msg: "✓ React rendered" }, "*");
} catch (e) {
  document.getElementById("root").innerHTML = "<pre style='padding:20px;color:#f87171;font-family:monospace;white-space:pre-wrap'>" + (e.message || e) + "</pre>";
  parent.postMessage({ __canvas: true, level: "err", msg: "❌ " + (e.message || e) }, "*");
}
</script>
</body></html>`;
  };

  // Auto-detect project kind
  const projectKind = useMemo<"react" | "vue" | "svelte" | "html" | "js" | "ts" | "node" | "python" | "other">(() => {
    const langs = files.map(f => f.language.toLowerCase());
    const names = files.map(f => f.name.toLowerCase());
    const contents = files.map(f => f.content).join("\n");
    if (langs.includes("tsx") || langs.includes("jsx") || names.some(n => /\.(tsx|jsx)$/.test(n)) || /from ['"]react['"]/.test(contents)) return "react";
    if (langs.includes("vue") || names.some(n => n.endsWith(".vue"))) return "vue";
    if (langs.includes("svelte") || names.some(n => n.endsWith(".svelte"))) return "svelte";
    if (langs.some(l => ["html","htm"].includes(l))) return "html";
    if (names.some(n => n === "package.json" || n.includes("server.js") || n.includes("index.mjs"))) return "node";
    if (langs.includes("python") || names.some(n => n.endsWith(".py"))) return "python";
    if (langs.some(l => ["javascript","js"].includes(l))) return "js";
    if (langs.some(l => ["typescript","ts"].includes(l))) return "ts";
    return "other";
  }, [files]);

  // Listen for messages from preview iframe (React render success/failure)
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.__canvas) setConsoleOutput(prev => [...prev, e.data.msg]);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const handleRun = () => {
    setConsoleOutput([`▶ Detected: ${projectKind.toUpperCase()} project`]);
    // React/JSX/TSX → render in the normal preview pane using Babel + esm.sh
    if (projectKind === "react") {
      setPreviewHtml(buildReactHtml());
      setConsoleOutput(prev => [...prev, "→ Rendering React component in live preview…"]);
      if (layout === "code" || layout === "ide") setLayout("split");
      return;
    }
    // Vue / Svelte / Node → fallback to Cloud IDE (no in-browser compiler shipped)
    if (projectKind === "vue" || projectKind === "svelte" || projectKind === "node") {
      setLayout("ide");
      setConsoleOutput(prev => [...prev, `→ Launching Cloud IDE (${projectKind})…`]);
      return;
    }
    if (projectKind === "html") {
      setPreviewHtml(buildCombinedHtml());
      setConsoleOutput(prev => [...prev, "✓ Rendered HTML + CSS + JS bundle"]);
      if (layout === "code") setLayout("split");
      return;
    }
    if (projectKind === "js" || projectKind === "ts") {
      const runFile = files.find(f => ["javascript","js","typescript","ts"].includes(f.language.toLowerCase())) || activeFile;
      try {
        const logs: string[] = [];
        const mockConsole = {
          log: (...a: any[]) => logs.push(a.map(formatArg).join(" ")),
          error: (...a: any[]) => logs.push("ERROR: " + a.map(formatArg).join(" ")),
          warn: (...a: any[]) => logs.push("WARN: " + a.map(formatArg).join(" ")),
          info: (...a: any[]) => logs.push("INFO: " + a.map(formatArg).join(" ")),
          table: (d: any) => logs.push(JSON.stringify(d, null, 2)),
        };
        const cleanCode = runFile.content
          .replace(/^\s*import .+$/gm, "// import removed")
          .replace(/^\s*export (default )?/gm, "");
        new Function("console", cleanCode)(mockConsole);
        const out = logs.length ? logs : ["✓ Executed (no output)"];
        setConsoleOutput(prev => [...prev, ...out]);
        setPreviewHtml(buildLogHtml(out));
      } catch (err: any) {
        setConsoleOutput(prev => [...prev, `❌ ${err.message}`]);
        setPreviewHtml(buildLogHtml([`❌ ${err.message}`]));
      }
      if (layout === "code") setLayout("split");
      return;
    }
    setConsoleOutput(prev => [...prev, `ℹ️ No runnable preview for .${activeFile.language}`]);
    setLayout("code");
  };

  const formatArg = (a: any) => typeof a === "object" ? JSON.stringify(a) : String(a);
  const buildLogHtml = (lines: string[]) =>
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{background:#0a0a0f;color:#e2e8f0;font-family:'JetBrains Mono',ui-monospace,monospace;padding:20px;font-size:13px;line-height:1.6;margin:0}pre{white-space:pre-wrap;word-break:break-word;margin:0}.err{color:#f87171}.warn{color:#facc15}.ok{color:#4ade80}</style></head><body><pre>${
      lines.map(l => l.startsWith("ERROR") ? `<span class="err">${l}</span>` : l.startsWith("WARN") ? `<span class="warn">${l}</span>` : l.startsWith("✓") ? `<span class="ok">${l}</span>` : l).join("\n")
    }</pre></body></html>`;

  // Auto-run on mount so the user never has to click for simple snippets
  useEffect(() => {
    const t = setTimeout(() => { if (!previewHtml) handleRun(); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeploy = () => {
    const html = projectKind === "html" || projectKind === "js" || projectKind === "ts"
      ? (previewHtml || buildCombinedHtml())
      : buildCombinedHtml();
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "airnexus-deploy.html"; a.click();
    URL.revokeObjectURL(url);
    setConsoleOutput(prev => [...prev, "🚀 Bundle exported. Drop it on Vercel / Netlify / your domain."]);
  };

  const handleDebug = () => onAutoDebug?.(activeFile.content);

  return (
    <div className={cn(
      "flex flex-col glass-panel",
      isFullscreen ? "fixed inset-0 z-50 w-full" : "h-full w-full md:w-[50vw] lg:w-[45vw] border-l border-border/50"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-card/60 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <FileCode className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold font-['Space_Grotesk']">Code Canvas</h3>
          <span className="text-[10px] text-muted-foreground bg-accent/50 px-1.5 py-0.5 rounded">{files.length} file{files.length > 1 ? "s" : ""}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="sm" onClick={handleRun} className="h-7 text-xs gap-1 text-green-400 hover:text-green-300 hover:bg-green-500/10">
            <Play className="h-3 w-3" /> Run
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLayout(layout === "ide" ? "split" : "ide")}
            className={cn(
              "h-7 text-xs gap-1 hover:bg-blue-500/10",
              layout === "ide" ? "text-blue-300 bg-blue-500/10" : "text-blue-400 hover:text-blue-300"
            )}
            title="Cloud IDE (multi-file editor + terminal + preview)"
          >
            <Cloud className="h-3 w-3" />
            <span className="hidden sm:inline">IDE</span>
          </Button>
          {onRewrite && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const instr = window.prompt("How should the AI rewrite this code?", "Refactor for clarity and add comments");
                if (instr) onRewrite(instr, activeFile.content);
              }}
              className="h-7 text-xs gap-1 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
              title="AI rewrite"
            >
              <Wand2 className="h-3 w-3" />
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={handleDebug} className="h-7 text-xs gap-1">
            <Bug className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDeploy} className="h-7 text-xs gap-1 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10" title="Export deployable bundle">
            <Rocket className="h-3 w-3" />
            <span className="hidden sm:inline">Deploy</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs gap-1">
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownloadAll} className="h-7 text-xs gap-1">
            <Download className="h-3 w-3" />
          </Button>
          <div className="flex items-center bg-accent/30 rounded-lg p-0.5 mx-1">
            <button onClick={() => setLayout("code")} className={cn("p-1 rounded text-[10px]", layout === "code" ? "bg-primary/20 text-primary" : "text-muted-foreground")} title="Code only">
              <FileCode className="h-3 w-3" />
            </button>
            <button onClick={() => setLayout("split")} className={cn("p-1 rounded text-[10px]", layout === "split" ? "bg-primary/20 text-primary" : "text-muted-foreground")} title="Split view">
              <SplitSquareHorizontal className="h-3 w-3" />
            </button>
            <button onClick={() => setLayout("preview")} className={cn("p-1 rounded text-[10px]", layout === "preview" ? "bg-primary/20 text-primary" : "text-muted-foreground")} title="Preview only">
              <Monitor className="h-3 w-3" />
            </button>
            <button onClick={() => setLayout("ide")} className={cn("p-1 rounded text-[10px]", layout === "ide" ? "bg-primary/20 text-primary" : "text-muted-foreground")} title="Cloud IDE (multi-file + terminal)">
              <TermIcon className="h-3 w-3" />
            </button>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(!isFullscreen)} className="h-7 w-7">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* File tabs */}
      <div className="flex items-center gap-0.5 px-2 py-1 bg-accent/20 border-b border-border/50 overflow-x-auto">
        {files.map((file, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)}
            className={cn(
              "px-3 py-1 rounded text-xs whitespace-nowrap transition-all",
              i === activeTab ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
          >
            {file.name}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {layout === "ide" ? (
          <CloudIDE files={files} />
        ) : (
          <>
            {(layout === "code" || layout === "split") && (
              <div className={cn("overflow-auto", layout === "split" ? "w-1/2 border-r border-border/50" : "w-full")}>
                <SyntaxHighlighter
                  language={activeFile.language}
                  style={oneDark}
                  showLineNumbers
                  customStyle={{ margin: 0, borderRadius: 0, minHeight: "100%", fontSize: "0.8rem", background: "transparent" }}
                >
                  {activeFile.content}
                </SyntaxHighlighter>
              </div>
            )}

            {(layout === "split" || layout === "preview") && (
              <div className={cn("flex flex-col", layout === "split" ? "w-1/2" : "w-full")}>
                <div className="flex-1 min-h-0">
                  {previewHtml ? (
                    <iframe
                      srcDoc={previewHtml}
                      className="w-full h-full border-0"
                      sandbox="allow-scripts allow-modals allow-forms"
                      title="Live Preview"
                      style={{ background: "#fff" }}
                    />
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground h-full">
                      <div className="text-center">
                        <Monitor className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="text-sm font-medium">Auto-previewing…</p>
                        <p className="text-xs mt-1 opacity-60">Click <strong>Run</strong> to retry</p>
                      </div>
                    </div>
                  )}
                </div>
                {/* Built-in terminal */}
                <div className="h-32 border-t border-border/50 bg-[#0a0a0f] text-[11px] font-mono overflow-auto">
                  <div className="flex items-center gap-1.5 px-2 py-1 border-b border-border/40 text-muted-foreground bg-black/40 sticky top-0">
                    <TermIcon className="h-3 w-3" />
                    <span>terminal</span>
                    <button onClick={() => setConsoleOutput([])} className="ml-auto text-[10px] hover:text-foreground">clear</button>
                  </div>
                  <div className="p-2 space-y-0.5">
                    {consoleOutput.length === 0 ? (
                      <div className="text-muted-foreground/50">$ idle</div>
                    ) : consoleOutput.map((l, i) => (
                      <div key={i} className={cn(
                        "whitespace-pre-wrap break-words",
                        l.startsWith("❌") || l.startsWith("ERROR") ? "text-red-400" :
                        l.startsWith("WARN") ? "text-yellow-400" :
                        l.startsWith("✓") || l.startsWith("🚀") ? "text-emerald-400" :
                        l.startsWith("▶") || l.startsWith("→") ? "text-sky-400" :
                        "text-slate-300"
                      )}>{l}</div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Inline cloud IDE — multi-file editor + terminal + live preview, GitHub-Codespaces style.
 * Auto-detects template from file extensions.
 */
const CloudIDE: React.FC<{ files: CodeFile[] }> = ({ files }) => {
  const { template, sandFiles } = useMemo(() => {
    const sandFiles: Record<string, string> = {};
    files.forEach((f) => {
      const path = "/" + f.name.replace(/^\/+/, "");
      sandFiles[path] = f.content;
    });
    const langs = files.map(f => f.language.toLowerCase());
    const names = files.map(f => f.name.toLowerCase());
    const hasTsx = langs.includes("tsx") || names.some(n => n.endsWith(".tsx"));
    const hasJsx = langs.includes("jsx") || names.some(n => n.endsWith(".jsx"));
    const hasVue = langs.includes("vue") || names.some(n => n.endsWith(".vue"));
    const hasSvelte = langs.includes("svelte") || names.some(n => n.endsWith(".svelte"));
    const hasHtml = langs.includes("html") || names.some(n => n.endsWith(".html"));
    const hasTs = langs.includes("ts") || langs.includes("typescript");

    const tpl: any = hasTsx ? "react-ts"
      : hasJsx ? "react"
      : hasVue ? "vue"
      : hasSvelte ? "svelte"
      : hasHtml ? "static"
      : hasTs ? "vanilla-ts"
      : "vanilla";

    // Ensure react templates have an entry file Sandpack expects.
    if (tpl === "react" && !sandFiles["/App.js"] && !sandFiles["/App.jsx"]) {
      const entry = files.find(f => /\.jsx$/i.test(f.name)) || files[0];
      if (entry) sandFiles["/App.js"] = entry.content;
    }
    if (tpl === "react-ts" && !sandFiles["/App.tsx"]) {
      const entry = files.find(f => /\.tsx$/i.test(f.name)) || files[0];
      if (entry) sandFiles["/App.tsx"] = entry.content;
    }
    return { template: tpl, sandFiles };
  }, [files]);

  return (
    <SandpackProvider
      template={template}
      files={sandFiles}
      theme="dark"
      options={{ recompileMode: "delayed", recompileDelay: 500 }}
      style={{ height: "100%", width: "100%" }}
    >
      <SandpackLayout style={{ height: "100%", width: "100%", border: "none", borderRadius: 0 }}>
        <div className="hidden md:block w-44 border-r border-border">
          <SandpackFileExplorer style={{ height: "100%" }} />
        </div>
        <div className="flex-1 min-w-0 flex flex-col lg:flex-row">
          <div className="flex-1 min-h-[40vh] lg:min-h-0">
            <SandpackCodeEditor showTabs showLineNumbers wrapContent style={{ height: "100%" }} />
          </div>
          <div className="flex-1 min-h-[40vh] lg:min-h-0 lg:border-l border-t lg:border-t-0 border-border flex flex-col">
            <SandpackPreview style={{ flex: 1, minHeight: 0 }} showOpenInCodeSandbox={false} showRefreshButton />
            <div className="h-32 border-t border-border">
              <SandpackConsole style={{ height: "100%" }} />
            </div>
          </div>
        </div>
      </SandpackLayout>
    </SandpackProvider>
  );
};

export default CodeCanvas;
