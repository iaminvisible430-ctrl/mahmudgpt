import React from "react";
import { X, Zap, Brain, Search, Code, BarChart3, Infinity, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  reason?: "limit" | "locked";
}

const features = [
  { icon: Infinity, label: "Unlimited messages", free: "30/day", pro: "∞" },
  { icon: Brain, label: "Advanced Reasoning", free: "—", pro: "✓" },
  { icon: Search, label: "Deep Research", free: "—", pro: "✓" },
  { icon: Code, label: "Code IDE Canvas", free: "—", pro: "✓" },
  { icon: BarChart3, label: "Full Chart Analysis", free: "Limited", pro: "✓" },
];

const ProPlanModal: React.FC<Props> = ({ isOpen, onClose, reason = "limit" }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/70 backdrop-blur-xl">
      <div className="glass-panel-strong rounded-3xl w-full max-w-md rgb-border animate-in fade-in zoom-in-95">
        <div className="p-6 text-center">
          {/* Premium Icon */}
          <div className="relative mx-auto mb-5 w-fit">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center animate-hero-glow">
              <Crown className="h-8 w-8 text-primary-foreground" />
            </div>
            <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center animate-pulse">
              <Sparkles className="h-3 w-3 text-primary-foreground" />
            </div>
          </div>

          {reason === "limit" ? (
            <>
              <h2 className="text-xl font-bold font-['Space_Grotesk'] mb-1 gradient-text">Daily Limit Reached</h2>
              <p className="text-xs text-muted-foreground mb-5">
                Upgrade to Pro for unlimited access and advanced AI capabilities.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold font-['Space_Grotesk'] mb-1 gradient-text">Unlock Pro Features</h2>
              <p className="text-xs text-muted-foreground mb-5">
                This feature requires a Pro plan. Unlock the full power of Mahmud AI.
              </p>
            </>
          )}

          {/* Feature Comparison */}
          <div className="space-y-1.5 mb-6">
            <div className="flex items-center gap-3 text-[10px] px-3 py-1 text-muted-foreground/60">
              <span className="flex-1" />
              <span className="w-14 text-center font-medium">Free</span>
              <span className="w-14 text-center font-medium text-primary">Pro</span>
            </div>
            {features.map(f => (
              <div key={f.label} className="flex items-center gap-3 text-xs px-3 py-2.5 rounded-xl bg-accent/20 border border-border/20 premium-card">
                <f.icon className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="flex-1 text-left">{f.label}</span>
                <span className="text-muted-foreground/60 w-14 text-center">{f.free}</span>
                <span className="text-primary font-semibold w-14 text-center">{f.pro}</span>
              </div>
            ))}
          </div>

          {/* Upgrade Button */}
          <a
            href="https://wa.me/8801782242874?text=I%20want%20to%20upgrade%20to%20Mahmud%20AI%20Pro"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-bold shiny-button text-primary-foreground animate-upgrade-glow"
          >
            <Zap className="h-4 w-4" />
            Upgrade to Pro
          </a>
          <p className="text-[9px] text-muted-foreground/50 mt-2">Contact via WhatsApp</p>
        </div>

        <div className="px-6 pb-5 flex justify-center">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs text-muted-foreground/60 hover:text-foreground">
            <X className="h-3 w-3 mr-1" /> Maybe Later
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProPlanModal;
