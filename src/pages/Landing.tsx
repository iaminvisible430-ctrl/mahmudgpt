import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, Zap, Brain, Code, Search, BarChart3, Image, Pencil, ArrowRight,
  Crown, Shield, Globe, Cpu, BookOpen, Type, Briefcase, GraduationCap,
  Lightbulb, Calculator, Video, Music, Layers, Activity, Bot
} from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import RGBBackground from "@/components/RGBBackground";

/* ─── Feature Cards ─── */
const FEATURES = [
  { icon: BookOpen, title: "Study Mastery", desc: "Upload materials, solve homework, exam prep & adaptive learning", color: "from-amber-500 to-orange-600" },
  { icon: Type, title: "Text Intelligence", desc: "Summarize, rewrite, enhance with readability analytics", color: "from-sky-500 to-cyan-600" },
  { icon: Code, title: "Code IDE", desc: "Full IDE with syntax highlighting, debugging & live preview", color: "from-emerald-500 to-teal-600" },
  { icon: Brain, title: "Deep Reasoning", desc: "Multi-step thinking with visible thought process", color: "from-purple-500 to-violet-600" },
  { icon: Image, title: "Media Generation", desc: "Create images, videos & music from text prompts", color: "from-indigo-500 to-purple-600" },
  { icon: Search, title: "Deep Research", desc: "50-100 source analysis with downloadable reports", color: "from-cyan-500 to-blue-600" },
  { icon: Briefcase, title: "Business AI", desc: "Strategy, presentations, reports & productivity", color: "from-violet-500 to-purple-600" },
  { icon: Pencil, title: "Writing Canvas", desc: "Long-form writing with markdown, LaTeX & export", color: "from-rose-500 to-pink-600" },
  { icon: Video, title: "Live Mode", desc: "Voice, camera & screen sharing with AI feedback", color: "from-red-500 to-rose-600" },
  { icon: Layers, title: "Meta Intelligence", desc: "Mood-aware, self-improving multi-AI orchestration", color: "from-fuchsia-500 to-pink-600" },
  { icon: BarChart3, title: "Data Analyst", desc: "Charts, tables & statistical insights", color: "from-green-500 to-emerald-600" },
  { icon: GraduationCap, title: "Guided Tutor", desc: "Step-by-step tutoring adapted to your level", color: "from-teal-500 to-cyan-600" },
];

const STATS = [
  { value: "14+", label: "AI Modes" },
  { value: "∞", label: "Possibilities" },
  { value: "< 1s", label: "Response Time" },
  { value: "24/7", label: "Available" },
];

/* ─── Parallax Tilt Card ─── */
const TiltCard: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className, delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), { stiffness: 200, damping: 20 });

  const handleMouse = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: delay * 0.06, duration: 0.5, type: "spring" }}
      style={{ rotateX, rotateY, transformPerspective: 800 }}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ─── Animated Orb ─── */
const AIOrb: React.FC = () => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 20 });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 3;
      mouseX.set((e.clientX - cx) * 0.02);
      mouseY.set((e.clientY - cy) * 0.02);
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, [mouseX, mouseY]);

  return (
    <motion.div
      style={{ x: springX, y: springY }}
      className="relative"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-primary/30 via-primary/15 to-transparent rounded-full blur-[80px] scale-[2.5]" />
      <div className="absolute inset-0 animate-orb-ring rounded-full" />
      <motion.div
        animate={{ scale: [1, 1.05, 1], rotate: [0, 5, -5, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="relative h-20 w-20 sm:h-28 sm:w-28 md:h-36 md:w-36 rounded-[2rem] sm:rounded-[2.5rem] bg-gradient-to-br from-primary via-primary/70 to-primary/30 flex items-center justify-center shadow-2xl shadow-primary/40 liquid-glass orb-glow"
      >
        <Sparkles className="h-10 w-10 sm:h-14 sm:w-14 md:h-18 md:w-18 text-primary-foreground drop-shadow-lg" />
        {/* Prism refraction overlay */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none prism-shift" />
      </motion.div>
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute -top-1 -right-1 h-6 w-6 sm:h-8 sm:w-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center"
      >
        <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-primary-foreground" />
      </motion.div>
    </motion.div>
  );
};

/* ─── Landing Page ─── */
const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [typedText, setTypedText] = useState("");
  const fullText = "Think. Create. Analyze. Research. Code.";

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i <= fullText.length) {
        setTypedText(fullText.slice(0, i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, 50);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <RGBBackground modeColor="purple" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center liquid-glass">
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary-foreground" />
          </div>
          <h1 className="text-xs sm:text-base font-bold font-['Space_Grotesk'] gradient-text">MahmudGPT</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate("/auth")} className="px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-lg text-[9px] sm:text-xs font-medium border border-border/30 hover:border-primary/50 bg-card/30 backdrop-blur-sm hover:bg-card/50 transition-all text-foreground">
            Sign In
          </button>
          <button onClick={() => navigate("/auth?tab=signup")} className="px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-lg text-[9px] sm:text-xs font-bold shiny-button text-primary-foreground">
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-8 pb-8 sm:pt-16 sm:pb-14 md:pt-20 md:pb-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, type: "spring", bounce: 0.3 }}
          className="mb-5 sm:mb-7"
        >
          <AIOrb />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6, type: "spring" }}
          className="text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-bold font-['Space_Grotesk'] mb-2 sm:mb-3 leading-tight"
        >
          <span className="gradient-text">MahmudGPT</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-xs sm:text-sm md:text-base text-muted-foreground max-w-sm sm:max-w-lg mb-2 px-2 h-5"
        >
          {typedText}<span className="typing-cursor" />
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5, duration: 0.5 }}
          className="text-[10px] sm:text-xs text-muted-foreground/50 mb-4"
        >
          The world's most powerful AI ecosystem — Study, Code, Create, Research, Business
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 mb-5 sm:mb-7"
        >
          {["Study", "Code", "Create", "Research", "Business", "Live", "Analyze"].map((w, i) => (
            <motion.span
              key={w}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8 + i * 0.08 }}
              className="px-2 sm:px-3 py-0.5 rounded-full text-[8px] sm:text-[10px] font-medium border border-primary/30 bg-primary/5 text-primary liquid-glass"
            >
              {w}
            </motion.span>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3"
        >
          <button
            onClick={() => navigate("/auth?tab=signup")}
            className="flex items-center gap-2 px-5 sm:px-8 py-2.5 sm:py-3.5 rounded-xl text-[11px] sm:text-sm font-bold shiny-button text-primary-foreground animate-upgrade-glow"
          >
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Start Free — No Credit Card
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            onClick={() => navigate("/auth")}
            className="flex items-center gap-2 px-5 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-medium border border-border/50 hover:border-primary/50 bg-accent/20 hover:bg-accent/40 transition-all text-muted-foreground hover:text-foreground liquid-glass"
          >
            Sign In
          </button>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="relative z-10 px-4 sm:px-6 pb-10 sm:pb-16">
        <div className="max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {STATS.map((s, i) => (
            <TiltCard key={s.label} delay={i} className="liquid-glass rounded-xl sm:rounded-2xl p-3 sm:p-4 text-center premium-card">
              <p className="text-xl sm:text-2xl md:text-3xl font-bold gradient-text font-['Space_Grotesk']">{s.value}</p>
              <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5 sm:mt-1">{s.label}</p>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="relative z-10 px-4 sm:px-6 pb-14 sm:pb-20">
        <div className="max-w-5xl mx-auto">
          <motion.h3
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xl sm:text-2xl md:text-3xl font-bold font-['Space_Grotesk'] text-center mb-2 sm:mb-3 gradient-text"
          >
            10 Core Modules. One Platform.
          </motion.h3>
          <p className="text-[10px] sm:text-xs text-muted-foreground text-center mb-6 sm:mb-10 max-w-md mx-auto">
            Study, create, code, research, and build — all powered by meta-intelligence.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {FEATURES.map((f, i) => (
              <TiltCard
                key={f.title}
                delay={i}
                className="liquid-glass rounded-xl sm:rounded-2xl p-3 sm:p-4 premium-card group cursor-default"
              >
                <div className={`h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform shadow-lg`}>
                  <f.icon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                </div>
                <h4 className="text-[11px] sm:text-sm font-bold mb-0.5 sm:mb-1 font-['Space_Grotesk']">{f.title}</h4>
                <p className="text-[9px] sm:text-[11px] text-muted-foreground leading-relaxed">{f.desc}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="relative z-10 px-4 sm:px-6 pb-14 sm:pb-20">
        <div className="max-w-3xl mx-auto liquid-glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-center rgb-border">
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6 mb-4 sm:mb-6">
            {[
              { icon: Shield, label: "Enterprise Security" },
              { icon: Globe, label: "Multi-language" },
              { icon: Cpu, label: "Latest AI Models" },
              { icon: Activity, label: "Emotional AI" },
              { icon: Crown, label: "Premium Quality" },
            ].map((t) => (
              <div key={t.label} className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground">
                <t.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                {t.label}
              </div>
            ))}
          </div>
          <button
            onClick={() => navigate("/auth?tab=signup")}
            className="inline-flex items-center gap-2 px-6 sm:px-8 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold shiny-button text-primary-foreground animate-upgrade-glow"
          >
            <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Get Started — It's Free
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/10 glass-panel-strong px-4 sm:px-6 py-4 sm:py-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
          <span className="text-xs sm:text-sm font-bold font-['Space_Grotesk'] gradient-text">MahmudGPT</span>
        </div>
        <p className="text-[9px] sm:text-[10px] text-muted-foreground">© 2025 MahmudGPT. Built by Mahmud. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;
