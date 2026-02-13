import React from "react";

interface Props {
  modeColor?: string;
}

const RGBBackground: React.FC<Props> = ({ modeColor = "purple" }) => {
  const colorSets: Record<string, string[]> = {
    purple: ["#7c3aed", "#6366f1", "#ec4899"],
    blue: ["#3b82f6", "#6366f1", "#8b5cf6"],
    green: ["#10b981", "#06b6d4", "#3b82f6"],
    orange: ["#f97316", "#ec4899", "#ef4444"],
    cyan: ["#06b6d4", "#10b981", "#6366f1"],
  };

  const colors = colorSets[modeColor] || colorSets.purple;

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      {/* Base layer */}
      <div className="absolute inset-0 bg-gradient-radial from-background via-background to-background" />
      
      {/* Animated blobs */}
      <div 
        className="absolute w-[600px] h-[600px] rounded-full opacity-[0.07] blur-[120px] animate-blob-1"
        style={{ background: colors[0], top: "-10%", left: "-10%" }}
      />
      <div 
        className="absolute w-[500px] h-[500px] rounded-full opacity-[0.06] blur-[100px] animate-blob-2"
        style={{ background: colors[1], bottom: "-10%", right: "-5%" }}
      />
      <div 
        className="absolute w-[400px] h-[400px] rounded-full opacity-[0.05] blur-[80px] animate-blob-3"
        style={{ background: colors[2], top: "40%", left: "50%" }}
      />

      {/* Particle dots */}
      {Array.from({ length: 15 }).map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 rounded-full opacity-[0.15] animate-float-particle"
          style={{
            background: colors[i % 3],
            left: `${(i * 7 + 3) % 100}%`,
            top: `${(i * 11 + 5) % 100}%`,
            animationDelay: `${i * 0.8}s`,
            animationDuration: `${15 + i * 2}s`,
          }}
        />
      ))}
    </div>
  );
};

export default RGBBackground;
