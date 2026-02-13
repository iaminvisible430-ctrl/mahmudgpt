import React from "react";
import { X, Zap, Brain, Search, Code, BarChart3, Infinity } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  reason?: "limit" | "locked";
}

const features = [
  { icon: Infinity, label: "Unlimited messages", free: "30/day", pro: "Unlimited" },
  { icon: Brain, label: "Advanced Reasoning", free: "—", pro: "✓" },
  { icon: Search, label: "Deep Research", free: "—", pro: "✓" },
  { icon: Code, label: "Code IDE Canvas", free: "—", pro: "✓" },
  { icon: BarChart3, label: "Full Chart Analysis", free: "Limited", pro: "✓" },
];

const ProPlanModal: React.FC<Props> = ({ isOpen, onClose, reason = "limit" }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/70 backdrop-blur-md">
      <div className="glass-panel rounded-2xl w-full max-w-md glow-border animate-in fade-in zoom-in-95">
        <div className="p-6 text-center">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 glow-border">
            <Zap className="h-7 w-7 text-primary" />
          </div>

          {reason === "limit" ? (
            <>
              <h2 className="text-lg font-bold font-['Space_Grotesk'] mb-1">Daily Limit Reached</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Upgrade to Pro for unlimited access and advanced AI capabilities.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold font-['Space_Grotesk'] mb-1">Pro Feature</h2>
              <p className="text-xs text-muted-foreground mb-4">
                This feature requires a Pro plan. Unlock it now.
              </p>
            </>
          )}

          <div className="space-y-2 mb-5">
            {features.map(f => (
              <div key={f.label} className="flex items-center gap-3 text-xs px-3 py-2 rounded-lg bg-accent/30">
                <f.icon className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="flex-1 text-left">{f.label}</span>
                <span className="text-muted-foreground w-16 text-center">{f.free}</span>
                <span className="text-primary font-medium w-16 text-center">{f.pro}</span>
              </div>
            ))}
          </div>

          <a
            href="https://wa.me/8801782242874?text=I%20want%20to%20upgrade%20to%20Mahmud%20AI%20Pro"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity glow-border"
          >
            <Zap className="h-4 w-4" />
            Upgrade to Pro
          </a>
          <p className="text-[9px] text-muted-foreground mt-2">Contact via WhatsApp</p>
        </div>

        <div className="px-6 pb-4 flex justify-center">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
            <X className="h-3 w-3 mr-1" /> Maybe Later
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProPlanModal;
