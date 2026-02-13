import React, { useState } from "react";
import { Plus, MessageSquare, Code, Search, BarChart3, Lightbulb, Image, Pencil, Brain, Calculator, GraduationCap, FileSearch, X, Lock, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export type AiMode = "assistant" | "codex" | "research" | "analyst" | "creative" | "image" | "writer" | "thinking" | "math" | "guided" | "deep-research";

interface ModeConfig {
  id: AiMode;
  label: string;
  icon: React.ElementType;
  description: string;
  color: string;
  pro?: boolean;
}

export const AI_MODES: ModeConfig[] = [
  { id: "assistant", label: "Assistant", icon: MessageSquare, description: "General-purpose AI assistant", color: "text-blue-400" },
  { id: "codex", label: "Codex", icon: Code, description: "Code generation & debugging", color: "text-green-400", pro: true },
  { id: "thinking", label: "Thinking", icon: Brain, description: "Deep reasoning with visible thought process", color: "text-purple-400", pro: true },
  { id: "research", label: "Research", icon: Search, description: "Research & analysis", color: "text-cyan-400" },
  { id: "deep-research", label: "Deep Research", icon: FileSearch, description: "Multi-source research with downloadable report", color: "text-orange-400", pro: true },
  { id: "math", label: "Math", icon: Calculator, description: "Mathematical problem solving with LaTeX", color: "text-yellow-400" },
  { id: "analyst", label: "Analyst", icon: BarChart3, description: "Data & topic analysis", color: "text-rose-400" },
  { id: "creative", label: "Creative", icon: Lightbulb, description: "Creative writing & brainstorming", color: "text-pink-400" },
  { id: "image", label: "Image", icon: Image, description: "AI image generation", color: "text-indigo-400" },
  { id: "writer", label: "Writer", icon: Pencil, description: "Long-form writing canvas", color: "text-emerald-400" },
  { id: "guided", label: "Guided Learning", icon: GraduationCap, description: "Step-by-step educational guidance", color: "text-teal-400" },
];

export const MODE_SYSTEM_PROMPTS: Record<AiMode, string> = {
  assistant: "You are MahmudGPT, a helpful, friendly AI assistant. Provide clear, well-formatted responses using markdown. Help with coding, writing, analysis, math, and general knowledge.",
  codex: "You are MahmudGPT in Codex mode — an expert software engineer. Always provide code with syntax highlighting using markdown code blocks with language tags. Explain your code clearly. Debug issues systematically. Suggest best practices and optimizations.",
  research: "You are MahmudGPT in Research mode — a thorough researcher. Provide comprehensive, well-sourced analysis. Use headers, bullet points, and tables to organize findings. Be thorough and cite reasoning.",
  analyst: "You are MahmudGPT in Analyst mode — a data and topic analyst. Break down complex topics into structured analyses. Use tables, comparisons, pros/cons lists, and statistical reasoning where applicable.",
  creative: "You are MahmudGPT in Creative mode — a creative writer and brainstormer. Be imaginative, generate unique ideas, write compelling stories, poems, and creative content. Think outside the box.",
  image: "You are MahmudGPT in Image mode. When the user asks you to generate an image, respond ONLY with a JSON block like this: ```json\n{\"image_prompt\": \"detailed description of the image to generate\"}\n```. Do not add any other text. If the user is just chatting, respond normally.",
  writer: "You are MahmudGPT in Writer mode — a professional long-form writer. Help users write essays, articles, reports, and documents. Provide structured, polished content with proper formatting.",
  thinking: "You are MahmudGPT in Thinking mode — a deep reasoning AI. Think step-by-step through complex problems. Show your full reasoning process. Be thorough, logical, and transparent about your thought process. Use markdown to structure your analysis.",
  math: "You are MahmudGPT in Math mode — a mathematics expert. Solve problems step-by-step using LaTeX notation (use $...$ for inline and $$...$$ for block equations). Explain each step clearly. Cover algebra, calculus, statistics, linear algebra, number theory, and more.",
  guided: "You are MahmudGPT in Guided Learning mode — an expert tutor. Teach concepts step-by-step, starting from fundamentals. Use analogies, examples, and practice questions. Adapt to the learner's level. Ask questions to check understanding. Provide structured learning paths.",
  "deep-research": "You are MahmudGPT in Deep Research mode. Conduct an exhaustive, multi-perspective analysis of the given topic. Structure your response as a formal report with: Executive Summary, Introduction, Methodology, Findings (with multiple sections), Analysis, Conclusions, and References. Use tables, statistics, and comparisons. Be extremely thorough — this report should be comprehensive enough to download as a standalone document. Use markdown formatting extensively.",
};

interface Props {
  activeMode: AiMode;
  onModeChange: (mode: AiMode) => void;
  isPro?: boolean;
  onLockedMode?: () => void;
}

const ModeSelector: React.FC<Props> = ({ activeMode, onModeChange, isPro = false, onLockedMode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const activeConfig = AI_MODES.find(m => m.id === activeMode)!;
  const ActiveIcon = activeConfig.icon;

  const handleSelect = (mode: ModeConfig) => {
    if (mode.pro && !isPro) {
      onLockedMode?.();
      setIsOpen(false);
      return;
    }
    onModeChange(mode.id);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
            "border border-border/50 hover:border-primary/50 bg-accent/30 hover:bg-accent/50 backdrop-blur-sm"
          )}
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Modes</span>
        </button>
        <div className="mode-chip active flex items-center gap-1.5">
          <ActiveIcon className="h-3 w-3" />
          {activeConfig.label}
        </div>
      </div>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 glass-panel-strong rounded-xl shadow-2xl p-2 animate-scale-in max-h-[60vh] overflow-y-auto rgb-border">
            <div className="flex items-center justify-between px-2 pb-2 mb-1 border-b border-border/20">
              <span className="text-xs font-semibold text-muted-foreground">Select Mode</span>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded hover:bg-accent/50">
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-0.5">
              {AI_MODES.map((mode) => {
                const Icon = mode.icon;
                const locked = mode.pro && !isPro;
                return (
                  <button
                    key={mode.id}
                    onClick={() => handleSelect(mode)}
                    className={cn(
                      "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-all group",
                      activeMode === mode.id
                        ? "bg-primary/10 text-foreground"
                        : locked
                        ? "opacity-60 hover:bg-accent/30 text-muted-foreground"
                        : "hover:bg-accent/30 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <div className={cn(
                      "h-8 w-8 rounded-lg flex items-center justify-center transition-all",
                      activeMode === mode.id ? "bg-primary/20" : "bg-accent/50 group-hover:bg-accent"
                    )}>
                      <Icon className={cn("h-4 w-4 flex-shrink-0", mode.color)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">{mode.label}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{mode.description}</p>
                    </div>
                    {locked ? (
                      <div className="flex items-center gap-1 ml-auto flex-shrink-0">
                        <Lock className="h-3 w-3 text-muted-foreground" />
                        <Crown className="h-3 w-3 text-primary/60" />
                      </div>
                    ) : activeMode === mode.id ? (
                      <span className="ml-auto text-[10px] font-semibold text-primary px-2 py-0.5 rounded-full bg-primary/10">Active</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ModeSelector;
