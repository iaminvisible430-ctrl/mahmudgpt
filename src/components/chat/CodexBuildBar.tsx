import React, { useMemo } from "react";
import { Code2, FileCode2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  content: string;
  isStreaming?: boolean;
}

/** Parses streaming codex output for filename hints in fenced blocks
 *  e.g. ```tsx src/App.tsx  or  ```ts // file: server.ts
 *  Shows a live "building" bar with shimmer while streaming. */
const CodexBuildBar: React.FC<Props> = ({ content, isStreaming }) => {
  const files = useMemo(() => {
    const out: { name: string; lang: string; lines: number; done: boolean }[] = [];
    const fenceRe = /```([a-zA-Z0-9]+)?\s*([^\n]*)\n([\s\S]*?)(```|$)/g;
    let m: RegExpExecArray | null;
    while ((m = fenceRe.exec(content)) !== null) {
      const lang = (m[1] || "").toLowerCase();
      const hint = (m[2] || "").trim();
      const body = m[3] || "";
      const done = m[4] === "```";
      // Try to extract a filename from the hint line or first comment
      let name = "";
      const hintMatch = hint.match(/([\w./\-]+\.[a-zA-Z0-9]+)/);
      if (hintMatch) name = hintMatch[1];
      if (!name) {
        const c = body.match(/(?:\/\/|#|<!--)\s*(?:file:\s*)?([\w./\-]+\.[a-zA-Z0-9]+)/);
        if (c) name = c[1];
      }
      if (!name && lang) name = `snippet.${lang}`;
      if (!name) name = "snippet";
      const lines = body.split("\n").length;
      out.push({ name, lang, lines, done });
    }
    return out;
  }, [content]);

  if (!isStreaming && files.length === 0) return null;
  if (files.length === 0) {
    return (
      <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-xl border border-primary/20 bg-primary/5 thinking-shimmer">
        <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
        <span className="text-xs font-medium thinking-glow">Codex is architecting your build…</span>
      </div>
    );
  }

  const current = files[files.length - 1];
  const done = files.filter(f => f.done).length;

  return (
    <div className="mb-3 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/[0.03] to-transparent overflow-hidden">
      <div className={cn(
        "flex items-center gap-2 px-3 py-2 border-b border-primary/10",
        isStreaming && "thinking-shimmer"
      )}>
        <Code2 className={cn("h-3.5 w-3.5 text-primary", isStreaming && "animate-pulse")} />
        <span className={cn("text-xs font-semibold", isStreaming && "thinking-glow")}>
          {isStreaming ? `Building ${current.name}…` : `Built ${files.length} file${files.length > 1 ? "s" : ""}`}
        </span>
        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
          {done}/{files.length}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 px-3 py-2">
        {files.map((f, i) => {
          const isCurrent = isStreaming && i === files.length - 1 && !f.done;
          return (
            <div
              key={i}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-medium border transition-all",
                isCurrent
                  ? "border-primary/40 bg-primary/10 text-primary thinking-shimmer"
                  : f.done
                  ? "border-border/40 bg-accent/40 text-foreground"
                  : "border-border/30 bg-background/40 text-muted-foreground"
              )}
            >
              {isCurrent ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
              ) : (
                <FileCode2 className="h-2.5 w-2.5" />
              )}
              <span className="truncate max-w-[160px]">{f.name}</span>
              <span className="opacity-60 tabular-nums">{f.lines}L</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CodexBuildBar;
