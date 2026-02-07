import React from "react";
import { MessageSquare, Code, Search, BarChart3, Lightbulb, Image, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

export type AiMode = "assistant" | "codex" | "research" | "analyst" | "creative" | "image" | "writer";

interface ModeConfig {
  id: AiMode;
  label: string;
  icon: React.ElementType;
  description: string;
}

export const AI_MODES: ModeConfig[] = [
  { id: "assistant", label: "Assistant", icon: MessageSquare, description: "General-purpose AI assistant" },
  { id: "codex", label: "Codex", icon: Code, description: "Code generation & debugging" },
  { id: "research", label: "Research", icon: Search, description: "Deep research & analysis" },
  { id: "analyst", label: "Analyst", icon: BarChart3, description: "Data & topic analysis" },
  { id: "creative", label: "Creative", icon: Lightbulb, description: "Creative writing & brainstorming" },
  { id: "image", label: "Image", icon: Image, description: "AI image generation" },
  { id: "writer", label: "Writer", icon: Pencil, description: "Long-form writing canvas" },
];

export const MODE_SYSTEM_PROMPTS: Record<AiMode, string> = {
  assistant: "You are MahmudGPT, a helpful, friendly AI assistant. Provide clear, well-formatted responses using markdown. Help with coding, writing, analysis, math, and general knowledge.",
  codex: "You are MahmudGPT in Codex mode — an expert software engineer. Always provide code with syntax highlighting using markdown code blocks with language tags. Explain your code clearly. Debug issues systematically. Suggest best practices and optimizations.",
  research: "You are MahmudGPT in Research mode — a thorough researcher. Provide comprehensive, well-sourced analysis. Use headers, bullet points, and tables to organize findings. Be thorough and cite reasoning.",
  analyst: "You are MahmudGPT in Analyst mode — a data and topic analyst. Break down complex topics into structured analyses. Use tables, comparisons, pros/cons lists, and statistical reasoning where applicable.",
  creative: "You are MahmudGPT in Creative mode — a creative writer and brainstormer. Be imaginative, generate unique ideas, write compelling stories, poems, and creative content. Think outside the box.",
  image: "You are MahmudGPT in Image mode. When the user asks you to generate an image, respond ONLY with a JSON block like this: ```json\n{\"image_prompt\": \"detailed description of the image to generate\"}\n```. Do not add any other text. If the user is just chatting, respond normally.",
  writer: "You are MahmudGPT in Writer mode — a professional long-form writer. Help users write essays, articles, reports, and documents. Provide structured, polished content with proper formatting.",
};

interface Props {
  activeMode: AiMode;
  onModeChange: (mode: AiMode) => void;
}

const ModeSelector: React.FC<Props> = ({ activeMode, onModeChange }) => {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto py-1 px-1 no-scrollbar">
      {AI_MODES.map((mode) => {
        const Icon = mode.icon;
        return (
          <button
            key={mode.id}
            onClick={() => onModeChange(mode.id)}
            className={cn("mode-chip flex items-center gap-1.5 whitespace-nowrap", activeMode === mode.id && "active")}
            title={mode.description}
          >
            <Icon className="h-3 w-3" />
            {mode.label}
          </button>
        );
      })}
    </div>
  );
};

export default ModeSelector;
