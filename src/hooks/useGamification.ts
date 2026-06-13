import { useState, useEffect, useCallback } from "react";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface GamificationState {
  streak: number;
  lastActiveDate: string;
  totalMessages: number;
  totalSessions: number;
  modesUsed: string[];
  achievements: Achievement[];
  xp: number;
  level: number;
}

const ACHIEVEMENTS: Achievement[] = [
  { id: "first-chat", title: "First Steps", description: "Send your first message", icon: "🎯" },
  { id: "streak-3", title: "On a Roll", description: "3-day streak", icon: "🔥" },
  { id: "streak-7", title: "Week Warrior", description: "7-day streak", icon: "⚡" },
  { id: "streak-30", title: "Monthly Master", description: "30-day streak", icon: "🏆" },
  { id: "messages-50", title: "Conversationalist", description: "Send 50 messages", icon: "💬" },
  { id: "messages-200", title: "Power User", description: "Send 200 messages", icon: "🚀" },
  { id: "modes-5", title: "Explorer", description: "Try 5 different modes", icon: "🧭" },
  { id: "modes-10", title: "Polymath", description: "Try 10 different modes", icon: "🌟" },
  { id: "coder", title: "Code Master", description: "Use Codex mode 10 times", icon: "💻" },
  { id: "researcher", title: "Deep Thinker", description: "Use Deep Research mode", icon: "🔬" },
  { id: "creative", title: "Creative Soul", description: "Generate an image", icon: "🎨" },
  { id: "studious", title: "Scholar", description: "Use Study mode 20 times", icon: "📚" },
];

const STORAGE_KEY = "mahmudgpt-gamification";

const getDefaultState = (): GamificationState => ({
  streak: 0,
  lastActiveDate: "",
  totalMessages: 0,
  totalSessions: 0,
  modesUsed: [],
  achievements: [],
  xp: 0,
  level: 1,
});

const loadState = (): GamificationState => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return { ...getDefaultState(), ...JSON.parse(stored) };
  } catch {}
  return getDefaultState();
};

export function useGamification() {
  const [state, setState] = useState<GamificationState>(loadState);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);

  const save = useCallback((s: GamificationState) => {
    setState(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }, []);

  // Check and update streak on mount
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const s = { ...state };
    
    if (s.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (s.lastActiveDate === yesterday) {
        s.streak += 1;
      } else if (s.lastActiveDate && s.lastActiveDate !== today) {
        s.streak = 1;
      } else if (!s.lastActiveDate) {
        s.streak = 1;
      }
      s.lastActiveDate = today;
      s.totalSessions += 1;
      save(s);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAchievements = useCallback((s: GamificationState): GamificationState => {
    const unlocked = s.achievements.map(a => a.id);
    const tryUnlock = (id: string, condition: boolean) => {
      if (condition && !unlocked.includes(id)) {
        const ach = ACHIEVEMENTS.find(a => a.id === id);
        if (ach) {
          const unlockAch = { ...ach, unlockedAt: new Date().toISOString() };
          s.achievements = [...s.achievements, unlockAch];
          s.xp += 50;
          setNewAchievement(unlockAch);
          setTimeout(() => setNewAchievement(null), 4000);
        }
      }
    };

    tryUnlock("first-chat", s.totalMessages >= 1);
    tryUnlock("streak-3", s.streak >= 3);
    tryUnlock("streak-7", s.streak >= 7);
    tryUnlock("streak-30", s.streak >= 30);
    tryUnlock("messages-50", s.totalMessages >= 50);
    tryUnlock("messages-200", s.totalMessages >= 200);
    tryUnlock("modes-5", s.modesUsed.length >= 5);
    tryUnlock("modes-10", s.modesUsed.length >= 10);
    tryUnlock("researcher", s.modesUsed.includes("deep-research"));
    tryUnlock("creative", s.modesUsed.includes("image"));

    // Extensive level system: exponential XP curve. Level N requires 100 * N * (N+1) / 2 total XP.
    // Levels 1-100 with rank titles.
    let level = 1;
    while (level < 100 && s.xp >= 100 * level * (level + 1) / 2) level++;
    s.level = level;

    return s;
  }, []);

  const trackMessage = useCallback((mode: string) => {
    let s = { ...state };
    s.totalMessages += 1;
    s.xp += 10;
    if (!s.modesUsed.includes(mode)) {
      s.modesUsed = [...s.modesUsed, mode];
    }
    s = checkAchievements(s);
    save(s);
  }, [state, save, checkAchievements]);

  const dismissAchievement = useCallback(() => setNewAchievement(null), []);

  return {
    ...state,
    allAchievements: ACHIEVEMENTS,
    newAchievement,
    trackMessage,
    dismissAchievement,
  };
}
