import React, { useState } from "react";
import mahmudProfile from "@/assets/mahmud-profile.jpg";

const FloatingBadge: React.FC = () => {
  const [showPopup, setShowPopup] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowPopup(true)}
        className="fixed bottom-2 right-2 z-40 px-2 py-0.5 rounded-full text-[7px] font-medium bg-card/30 backdrop-blur-md border border-border/20 text-muted-foreground/40 hover:text-muted-foreground/70 transition-all hover:border-primary/20 hover:bg-card/50"
      >
        Built with <span className="text-primary/80 font-semibold">Mahmud</span>
      </button>

      {showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm" onClick={() => setShowPopup(false)}>
          <div className="glass-panel rounded-2xl p-6 max-w-sm w-full text-center animate-in fade-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <img src={mahmudProfile} alt="Mahmud" className="h-20 w-20 rounded-full mx-auto mb-3 ring-2 ring-primary/50 object-cover" />
            <h3 className="font-semibold font-['Space_Grotesk'] text-lg">Tasnim Mahmud</h3>
            <p className="text-xs text-primary mb-2">AI System Architect</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Building the world's smartest AI platforms. Researcher, developer, and advanced AI explorer with a vision of creating scalable, intelligent systems.
            </p>
            <button onClick={() => setShowPopup(false)} className="mt-4 px-4 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors">
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingBadge;
