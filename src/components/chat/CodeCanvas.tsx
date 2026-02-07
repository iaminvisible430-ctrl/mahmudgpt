import React, { useState, useMemo } from "react";
import { X, Play, Copy, Check, Bug, FileCode, ChevronDown } from "lucide-react";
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

  // Parse code blocks from the content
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
      codeBlocks.push({ name: "code.txt", language: "text", content: content });
    }
    return codeBlocks;
  }, [content]);

  const activeFile = files[activeTab] || files[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRun = () => {
    setConsoleOutput([]);
    setShowConsole(true);

    const lang = activeFile.language.toLowerCase();
    if (["html", "htm"].includes(lang)) {
      setPreviewHtml(activeFile.content);
      setConsoleOutput(prev => [...prev, "▶ Rendered HTML preview"]);
    } else if (["javascript", "js", "typescript", "ts"].includes(lang)) {
      try {
        const logs: string[] = [];
        const mockConsole = { log: (...args: any[]) => logs.push(args.map(String).join(" ")), error: (...args: any[]) => logs.push("ERROR: " + args.map(String).join(" ")), warn: (...args: any[]) => logs.push("WARN: " + args.map(String).join(" ")) };
        // Simple JS evaluation
        const cleanCode = activeFile.content.replace(/import .+/g, "// import removed").replace(/export .+/g, "// export removed");
        const fn = new Function("console", cleanCode);
        fn(mockConsole);
        setConsoleOutput(logs.length > 0 ? logs : ["✓ Code executed successfully (no output)"]);
      } catch (err: any) {
        setConsoleOutput([`❌ Error: ${err.message}`]);
      }
      setPreviewHtml(null);
    } else {
      setConsoleOutput([`ℹ️ Preview not available for ${activeFile.language} files`]);
      setPreviewHtml(null);
    }
  };

  const handleDebug = () => {
    onAutoDebug?.(activeFile.content);
  };

  return (
    <div className="canvas-panel h-full flex flex-col w-full md:w-[45vw] lg:w-[40vw]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <FileCode className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Code Canvas</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleRun} className="h-7 text-xs gap-1">
            <Play className="h-3 w-3" /> Run
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDebug} className="h-7 text-xs gap-1">
            <Bug className="h-3 w-3" /> Debug
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs gap-1">
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* File tabs */}
      {files.length > 1 && (
        <div className="flex items-center gap-0.5 px-2 py-1 bg-accent/30 border-b border-border overflow-x-auto">
          {files.map((file, i) => (
            <button
              key={i}
              onClick={() => setActiveTab(i)}
              className={cn(
                "px-3 py-1 rounded text-xs whitespace-nowrap transition-colors",
                i === activeTab ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {file.name}
            </button>
          ))}
        </div>
      )}

      {/* Code editor */}
      <div className="flex-1 overflow-auto">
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
        <div className="border-t border-border">
          <button
            onClick={() => { setShowConsole(!showConsole); setPreviewHtml(null); }}
            className="flex items-center gap-1 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground w-full"
          >
            <ChevronDown className={cn("h-3 w-3 transition-transform", showConsole && "rotate-180")} />
            {previewHtml ? "Preview" : "Console"}
          </button>
          <div className="max-h-48 overflow-auto">
            {previewHtml ? (
              <iframe
                srcDoc={previewHtml}
                className="w-full h-48 bg-background"
                sandbox="allow-scripts"
                title="Preview"
              />
            ) : (
              <div className="px-3 py-2 font-mono text-xs space-y-0.5">
                {consoleOutput.map((line, i) => (
                  <div key={i} className={cn("text-muted-foreground", line.startsWith("❌") && "text-destructive", line.startsWith("✓") && "text-green-500")}>
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeCanvas;
