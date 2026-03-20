import React from "react";
import { Brain, Zap, CheckCircle2, Loader2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface ReasoningStep {
  id: string;
  label: string;
  status: "pending" | "active" | "done";
  detail?: string;
}

interface Props {
  steps: ReasoningStep[];
  isActive: boolean;
  modelName?: string;
  mode?: string;
}

const ReasoningPanel: React.FC<Props> = ({ steps, isActive, modelName, mode }) => {
  const [expanded, setExpanded] = useState(true);

  if (steps.length === 0 && !isActive) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 mb-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider hover:text-muted-foreground transition-colors"
      >
        <Brain className="h-3 w-3 text-primary" />
        <span>AI Reasoning</span>
        {modelName && <span className="normal-case font-mono text-primary/50">({modelName})</span>}
        <ChevronDown className={cn("h-3 w-3 transition-transform", !expanded && "-rotate-90")} />
      </button>

      {expanded && (
        <div className="mt-2 space-y-1.5 animate-fade-in">
          {steps.map((step) => (
            <div
              key={step.id}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all",
                step.status === "active" && "glass-panel border-primary/20 text-primary",
                step.status === "done" && "text-muted-foreground/60",
                step.status === "pending" && "text-muted-foreground/30"
              )}
            >
              {step.status === "active" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              ) : step.status === "done" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500/60" />
              ) : (
                <div className="h-3.5 w-3.5 rounded-full border border-muted-foreground/20" />
              )}
              <span className="font-medium">{step.label}</span>
              {step.detail && (
                <span className="text-muted-foreground/40 ml-auto text-[10px]">{step.detail}</span>
              )}
              {step.status === "active" && (
                <div className="ml-auto h-1 w-12 rounded-full overflow-hidden bg-accent/30">
                  <div className="h-full energy-flow rounded-full" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReasoningPanel;
