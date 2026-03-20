import React, { useState } from "react";
import { Bot, Code, Search, Palette, Rocket, ChevronDown, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Agent {
  id: string;
  name: string;
  type: "code" | "research" | "design" | "deploy";
  status: "idle" | "thinking" | "working" | "done" | "error";
  task?: string;
  result?: string;
}

const AGENT_ICONS: Record<string, React.ElementType> = {
  code: Code,
  research: Search,
  design: Palette,
  deploy: Rocket,
};

const AGENT_COLORS: Record<string, string> = {
  code: "text-green-400",
  research: "text-cyan-400",
  design: "text-purple-400",
  deploy: "text-orange-400",
};

interface Props {
  agents: Agent[];
  isOrchestrating: boolean;
}

const AgentPanel: React.FC<Props> = ({ agents, isOrchestrating }) => {
  const [expanded, setExpanded] = useState(true);

  if (agents.length === 0 && !isOrchestrating) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 mb-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider hover:text-muted-foreground transition-colors"
      >
        <Bot className="h-3 w-3 text-primary" />
        <span>AI Agents</span>
        {isOrchestrating && (
          <span className="flex items-center gap-1 text-primary normal-case">
            <Zap className="h-2.5 w-2.5" /> Orchestrating
          </span>
        )}
        <ChevronDown className={cn("h-3 w-3 transition-transform ml-auto", !expanded && "-rotate-90")} />
      </button>

      {expanded && (
        <div className="mt-2 grid grid-cols-2 gap-2 animate-fade-in">
          {agents.map((agent) => {
            const Icon = AGENT_ICONS[agent.type] || Bot;
            const color = AGENT_COLORS[agent.type] || "text-primary";

            return (
              <div
                key={agent.id}
                className={cn(
                  "flex items-start gap-2.5 px-3 py-2.5 rounded-xl glass-panel border transition-all",
                  agent.status === "working" || agent.status === "thinking"
                    ? "border-primary/20"
                    : agent.status === "done"
                    ? "border-green-500/10"
                    : agent.status === "error"
                    ? "border-destructive/20"
                    : "border-border/10"
                )}
              >
                <div className={cn(
                  "h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0",
                  agent.status === "working" || agent.status === "thinking" ? "bg-primary/10" : "bg-accent/30"
                )}>
                  <Icon className={cn("h-3.5 w-3.5", color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold truncate">{agent.name}</span>
                    {(agent.status === "working" || agent.status === "thinking") && (
                      <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                    )}
                    {agent.status === "done" && (
                      <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    )}
                  </div>
                  {agent.task && (
                    <p className="text-[10px] text-muted-foreground/50 truncate mt-0.5">{agent.task}</p>
                  )}
                  {agent.status === "working" && (
                    <div className="h-0.5 w-full rounded-full overflow-hidden bg-accent/30 mt-1.5">
                      <div className="h-full energy-flow rounded-full" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AgentPanel;
