import React from "react";
import { Sparkles, Layers, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  projectName?: string;
  artifactCount: number;
  syncStatus?: "synced" | "syncing" | "offline";
  onOpenStage: () => void;
}

const NexusNavbar: React.FC<Props> = ({
  projectName = "Untitled session",
  artifactCount,
  syncStatus = "synced",
  onOpenStage,
}) => {
  const statusColor =
    syncStatus === "synced" ? "text-emerald-500"
    : syncStatus === "syncing" ? "text-amber-500"
    : "text-muted-foreground";

  return (
    <div className="hidden md:flex items-center gap-3 px-3 py-1.5 border-b border-border/10 bg-card/40 backdrop-blur-xl text-[11px]">
      <div className="flex items-center gap-1.5">
        <div className="h-5 w-5 rounded-md bg-gradient-brand flex items-center justify-center">
          <Sparkles className="h-3 w-3 text-white" />
        </div>
        <span className="font-semibold tracking-tight">AirNexus</span>
        <span className="text-muted-foreground/40">·</span>
        <span className="text-muted-foreground truncate max-w-[200px]">{projectName}</span>
      </div>

      <div className="flex items-center gap-1 ml-auto">
        <CircleDot className={cn("h-3 w-3", statusColor)} />
        <span className="text-muted-foreground/70 capitalize">{syncStatus}</span>
      </div>

      <button
        onClick={onOpenStage}
        disabled={artifactCount === 0}
        className={cn(
          "flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all",
          artifactCount > 0
            ? "bg-gradient-brand text-white shadow-md hover:shadow-lg hover:-translate-y-px"
            : "bg-muted/30 text-muted-foreground/50 cursor-not-allowed"
        )}
      >
        <Layers className="h-3 w-3" />
        <span>Workspace</span>
        {artifactCount > 0 && (
          <span className="ml-0.5 h-4 min-w-[16px] px-1 rounded-full bg-white/25 text-[9px] font-bold flex items-center justify-center">
            {artifactCount}
          </span>
        )}
      </button>
    </div>
  );
};

export default NexusNavbar;
