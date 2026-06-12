import { useState } from "react";
import ModernChat from "@/components/ModernChat";
import MobileBottomTabs, { type WorkspaceTab } from "@/components/workspace/MobileBottomTabs";
import { toast } from "sonner";

const Index = () => {
  const [tab, setTab] = useState<WorkspaceTab>("chat");

  const handleChange = (next: WorkspaceTab) => {
    setTab(next);
    if (next !== "chat") {
      toast.info(`${next[0].toUpperCase() + next.slice(1)} workspace shipping next phase`, {
        description: "Phase 2–6 wires up Text, Code, Deploy & Live.",
      });
      // snap back so the bar reflects the actually-active surface
      setTimeout(() => setTab("chat"), 600);
    }
  };

  return (
    <div className="relative min-h-screen">
      <div className="pb-[calc(env(safe-area-inset-bottom)+64px)] md:pb-0">
        <ModernChat />
      </div>
      <MobileBottomTabs active={tab} onChange={handleChange} />
    </div>
  );
};

export default Index;
