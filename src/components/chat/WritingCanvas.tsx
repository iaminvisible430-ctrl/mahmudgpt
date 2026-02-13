import React, { useState, useEffect } from "react";
import { X, Copy, Check, Download, Eye, Edit3, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import MarkdownRenderer from "./MarkdownRenderer";
import { cn } from "@/lib/utils";

interface Props {
  initialContent?: string;
  onClose: () => void;
}

const WritingCanvas: React.FC<Props> = ({ initialContent = "", onClose }) => {
  const [content, setContent] = useState(initialContent);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"edit" | "preview" | "split">("split");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  useEffect(() => { setContent(initialContent); }, [initialContent]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "document.md"; a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className={cn(
      "flex flex-col glass-panel-strong border-l border-border/30",
      isFullscreen ? "fixed inset-0 z-50 w-full" : "h-full w-full md:w-[50vw] lg:w-[45vw]"
    )}
    style={{ animation: "slide-in-right 0.3s ease-out" }}
    >
      {/* Glass header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/20 glass-panel-strong">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <h3 className="text-sm font-semibold font-['Space_Grotesk'] gradient-text">Writing Canvas</h3>
        </div>
        <div className="flex items-center gap-1">
          <div className="flex items-center bg-accent/30 rounded-lg p-0.5 mr-2 backdrop-blur-sm border border-border/20">
            <button onClick={() => setViewMode("edit")} className={cn("px-2 py-1 rounded text-[10px] transition-all", viewMode === "edit" ? "bg-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <Edit3 className="h-3 w-3" />
            </button>
            <button onClick={() => setViewMode("split")} className={cn("px-2 py-1 rounded text-[10px] transition-all", viewMode === "split" ? "bg-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              Split
            </button>
            <button onClick={() => setViewMode("preview")} className={cn("px-2 py-1 rounded text-[10px] transition-all", viewMode === "preview" ? "bg-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <Eye className="h-3 w-3" />
            </button>
          </div>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs hover:bg-primary/10">
            {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownload} className="h-7 text-xs hover:bg-primary/10">
            <Download className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(!isFullscreen)} className="h-7 w-7 hover:bg-primary/10">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {(viewMode === "edit" || viewMode === "split") && (
          <div className={cn("flex flex-col", viewMode === "split" ? "w-1/2 border-r border-border/20" : "w-full")}>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="flex-1 bg-transparent p-4 resize-none outline-none text-sm leading-relaxed font-mono placeholder:text-muted-foreground/50 focus:bg-accent/5 transition-colors"
              placeholder="Start writing in Markdown..."
              spellCheck
            />
          </div>
        )}
        {(viewMode === "preview" || viewMode === "split") && (
          <div className={cn("overflow-auto p-4", viewMode === "split" ? "w-1/2" : "w-full")}>
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
              <MarkdownRenderer content={content} />
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-1.5 border-t border-border/20 text-[10px] text-muted-foreground/60 flex justify-between glass-panel">
        <span>{wordCount} words · {content.length} chars</span>
        <span className="flex items-center gap-1">
          <div className="h-1.5 w-1.5 rounded-full bg-primary/50" />
          Markdown
        </span>
      </div>
    </div>
  );
};

export default WritingCanvas;
