import React, { useState, useMemo } from "react";
import { X, Play, Copy, Check, Bug, FileCode, ChevronDown, Maximize2, Minimize2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "@/lib/utils";

interface CodeFile {
  name: string;
  language: string;
  content: string;
}

interface Props {
  content: string;
  onClose: () => void;
  onAutoDebug?: (code: string) => void;
}

const CodeCanvas: React.FC<Props> = ({ content, onClose, onAutoDebug }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"console" | "preview">("console");

  const files: CodeFile[] = useMemo(() => {
    const codeBlocks: CodeFile[] = [];
    const regex = /```(\w+)?(?:\s+(?:\/\/|#|<!--)\s*(.+?))?[\s\n]([\s\S]*?)```/g;
    let match;
    let idx = 0;
    while ((match = regex.exec(content)) !== null) {
      const lang = match[1] || "text";
      const fileName = match[2]?.trim() || `file${idx > 0 ? idx : ""}.${lang === "javascript" || lang === "js" ? "js" : lang === "typescript" || lang === "ts" ? "ts" : lang === "python" ? "py" : lang === "html" ? "html" : lang === "css" ? "css" : lang}`;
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

    // Build from scratch
    const css = cssFile ? `<style>${cssFile.content}</style>` : "";
    const js = jsFiles.map(j => `<script>${j.content}</script>`).join("");
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}</head><body>${js}</body></html>`;
  };

  const handleRun = () => {
    setConsoleOutput([]);
    setShowConsole(true);

    const lang = activeFile.language.toLowerCase();
    if (["html", "htm"].includes(lang) || files.some(f => ["html", "htm"].includes(f.language.toLowerCase()))) {
      setPreviewHtml(buildCombinedHtml());
      setPreviewMode("preview");
      setConsoleOutput(prev => [...prev, "▶ Rendered HTML preview"]);
    } else if (["javascript", "js", "typescript", "ts"].includes(lang)) {
      try {
        const logs: string[] = [];
        const mockConsole = {
          log: (...args: any[]) => logs.push(args.map(String).join(" ")),
          error: (...args: any[]) => logs.push("ERROR: " + args.map(String).join(" ")),
          warn: (...args: any[]) => logs.push("WARN: " + args.map(String).join(" ")),
          info: (...args: any[]) => logs.push("INFO: " + args.map(String).join(" ")),
          table: (data: any) => logs.push(JSON.stringify(data, null, 2)),
        };
        const cleanCode = activeFile.content.replace(/import .+/g, "// import removed").replace(/export .+/g, "// export removed");
        const fn = new Function("console", cleanCode);
        fn(mockConsole);
        setConsoleOutput(logs.length > 0 ? logs : ["✓ Code executed successfully (no output)"]);
      } catch (err: any) {
        setConsoleOutput([`❌ Error: ${err.message}`]);
      }
      setPreviewMode("console");
      setPreviewHtml(null);
    } else {
      setConsoleOutput([`ℹ️ Preview not available for ${activeFile.language} files`]);
      setPreviewMode("console");
      setPreviewHtml(null);
    }
  };

  const handleDebug = () => onAutoDebug?.(activeFile.content);

  return (
    <div className={cn(
      "canvas-panel flex flex-col bg-card border-l border-border",
      isFullscreen ? "fixed inset-0 z-50 w-full" : "h-full w-full md:w-[50vw] lg:w-[45vw]"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <FileCode className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold font-['Space_Grotesk']">Code Canvas</h3>
          <span className="text-[10px] text-muted-foreground bg-accent px-1.5 py-0.5 rounded">{files.length} file{files.length > 1 ? "s" : ""}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleRun} className="h-7 text-xs gap-1 text-green-400 hover:text-green-300">
            <Play className="h-3 w-3" /> Run
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDebug} className="h-7 text-xs gap-1">
            <Bug className="h-3 w-3" /> Debug
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs gap-1">
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownloadAll} className="h-7 text-xs gap-1">
            <Download className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(!isFullscreen)} className="h-7 w-7">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* File tabs */}
      <div className="flex items-center gap-0.5 px-2 py-1 bg-accent/30 border-b border-border overflow-x-auto">
        {files.map((file, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)}
            className={cn(
              "px-3 py-1 rounded text-xs whitespace-nowrap transition-all",
              i === activeTab ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            {file.name}
          </button>
        ))}
      </div>

      {/* Code + Preview split */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className={cn("overflow-auto", previewHtml || showConsole ? "h-1/2" : "flex-1")}>
          <SyntaxHighlighter
            language={activeFile.language}
            style={oneDark}
            showLineNumbers
            customStyle={{ margin: 0, borderRadius: 0, minHeight: "100%", fontSize: "0.8rem" }}
          >
            {activeFile.content}
          </SyntaxHighlighter>
        </div>

        {/* Preview / Console */}
        {(previewHtml || showConsole) && (
          <div className="flex-1 border-t border-border flex flex-col min-h-0">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-accent/30 border-b border-border">
              <button
                onClick={() => { setPreviewMode("preview"); if (!previewHtml) handleRun(); }}
                className={cn("text-xs px-2 py-1 rounded transition-colors", previewMode === "preview" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                Preview
              </button>
              <button
                onClick={() => setPreviewMode("console")}
                className={cn("text-xs px-2 py-1 rounded transition-colors", previewMode === "console" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground")}
              >
                Console
              </button>
              <div className="ml-auto">
                <button onClick={() => { setShowConsole(false); setPreviewHtml(null); }} className="text-xs text-muted-foreground hover:text-foreground">
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto">
              {previewMode === "preview" && previewHtml ? (
                <iframe
                  srcDoc={previewHtml}
                  className="w-full h-full bg-white"
                  sandbox="allow-scripts allow-modals"
                  title="Preview"
                />
              ) : (
                <div className="px-3 py-2 font-mono text-xs space-y-0.5 h-full bg-[hsl(240,15%,6%)]">
                  {consoleOutput.map((line, i) => (
                    <div key={i} className={cn(
                      "text-muted-foreground",
                      line.startsWith("❌") && "text-destructive",
                      line.startsWith("✓") && "text-green-400",
                      line.startsWith("WARN") && "text-yellow-400",
                      line.startsWith("ERROR") && "text-destructive"
                    )}>
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeCanvas;
