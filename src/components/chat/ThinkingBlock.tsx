import React, { useState } from "react";
import { ChevronDown, Brain } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  thinking: string;
  isStreaming?: boolean;
}

const ThinkingBlock: React.FC<Props> = ({ thinking, isStreaming }) => {
  const [expanded, setExpanded] = useState(false);

  if (!thinking && !isStreaming) return null;

  const lines = thinking ? thinking.split("\n").filter(Boolean) : [];
  const latest = lines[lines.length - 1] || "Reasoning through your request…";

  return (
    <div className="mb-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center gap-2 text-xs px-3 py-2 rounded-xl transition-all",
          "bg-accent/40 border border-border/60 hover:border-primary/40",
          isStreaming && "thinking-shimmer border-primary/30"
        )}
      >
        <Brain className={cn("h-3.5 w-3.5 text-primary flex-shrink-0", isStreaming && "animate-pulse")} />
        <span className={cn("font-semibold flex-shrink-0", isStreaming && "thinking-glow")}>
          {isStreaming ? "Thinking" : "Thought process"}
        </span>
        {isStreaming && (
          <span className="text-[10px] text-muted-foreground truncate font-normal opacity-80">
            · {latest.slice(0, 80)}
          </span>
        )}
        <ChevronDown className={cn("h-3 w-3 transition-transform ml-auto flex-shrink-0", expanded && "rotate-180")} />
      </button>
      {expanded && (
        <div className="mt-1.5 px-3 py-2 text-xs text-muted-foreground bg-accent/30 rounded-lg border border-border leading-relaxed whitespace-pre-wrap animate-in fade-in slide-in-from-top-1 max-h-64 overflow-y-auto">
          {thinking || "Waiting for reasoning stream…"}
        </div>
      )}
    </div>
  );
};

export default ThinkingBlock;
