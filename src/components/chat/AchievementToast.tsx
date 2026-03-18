import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Achievement } from "@/hooks/useGamification";

interface Props {
  achievement: Achievement | null;
  onDismiss: () => void;
}

const AchievementToast: React.FC<Props> = ({ achievement, onDismiss }) => (
  <AnimatePresence>
    {achievement && (
      <motion.div
        initial={{ opacity: 0, y: 60, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ type: "spring", damping: 20, stiffness: 300 }}
        className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50"
        onClick={onDismiss}
      >
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl glass-panel-strong border border-primary/30 shadow-2xl shadow-primary/20 cursor-pointer">
          <div className="text-2xl animate-bounce">{achievement.icon}</div>
          <div>
            <p className="text-xs font-bold text-primary">Achievement Unlocked!</p>
            <p className="text-sm font-semibold text-foreground">{achievement.title}</p>
            <p className="text-[10px] text-muted-foreground">{achievement.description}</p>
          </div>
          <div className="text-xs font-bold text-primary/60">+50 XP</div>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);

export default AchievementToast;
