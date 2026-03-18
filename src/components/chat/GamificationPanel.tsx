import React from "react";
import { Trophy, Flame, Star, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Achievement } from "@/hooks/useGamification";

interface Props {
  streak: number;
  xp: number;
  level: number;
  totalMessages: number;
  achievements: Achievement[];
  allAchievements: Achievement[];
}

const GamificationPanel: React.FC<Props> = ({ streak, xp, level, totalMessages, achievements, allAchievements }) => {
  const xpInLevel = xp % 200;
  const xpProgress = (xpInLevel / 200) * 100;

  return (
    <div className="px-3 py-2 space-y-2">
      {/* Stats Row */}
      <div className="flex items-center gap-3 justify-between">
        <div className="flex items-center gap-1.5">
          <Flame className={cn("h-3.5 w-3.5", streak > 0 ? "text-orange-500" : "text-muted-foreground/30")} />
          <span className="text-[10px] font-bold text-foreground">{streak}</span>
          <span className="text-[8px] text-muted-foreground/50">day streak</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-primary" />
          <span className="text-[10px] font-bold text-foreground">Lv.{level}</span>
        </div>
      </div>

      {/* XP Bar */}
      <div className="space-y-0.5">
        <div className="flex justify-between text-[8px] text-muted-foreground/40">
          <span>{xpInLevel} / 200 XP</span>
          <span>{totalMessages} msgs</span>
        </div>
        <div className="h-1 rounded-full bg-accent/30 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-700"
            style={{ width: `${xpProgress}%` }}
          />
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="flex flex-wrap gap-1 pt-1">
        {allAchievements.slice(0, 8).map(ach => {
          const unlocked = achievements.find(a => a.id === ach.id);
          return (
            <div
              key={ach.id}
              className={cn(
                "h-6 w-6 rounded-lg flex items-center justify-center text-xs transition-all",
                unlocked
                  ? "bg-primary/15 shadow-sm shadow-primary/20"
                  : "bg-accent/20 opacity-30 grayscale"
              )}
              title={`${ach.title}: ${ach.description}`}
            >
              {ach.icon}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GamificationPanel;
