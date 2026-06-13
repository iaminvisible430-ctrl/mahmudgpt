import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, ArrowDown, Menu, Phone, Settings2, Sparkles, Crown, LogOut, FileSearch, Volume2, VolumeX, Video, Image as ImageIcon, Film, Plus, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamChat, generateImage, generateMusic, fileToBase64, liveSearch, type ChatMessage as ChatMsg } from "@/services/chatService";
import { speak, stopSpeaking } from "@/services/ttsService";
import { audioController } from "@/services/audioController";
import { convertTextToSpeech } from "@/services/elevenlabsService";
import { cleanTextForSpeech } from "@/utils/textCleaner";
import MessageBubble from "./MessageBubble";
import type { AiMode } from "./chat/ModeSelector";
import ChatSidebar from "./chat/ChatSidebar";
import CodeCanvas from "./chat/CodeCanvas";
import WritingCanvas from "./chat/WritingCanvas";
import FileUpload, { type UploadedFile } from "./chat/FileUpload";
import VoiceChat from "./chat/VoiceChat";
import LiveMode from "./chat/LiveMode";
import SettingsPanel, { DEFAULT_SETTINGS, type UserSettings } from "./chat/SettingsPanel";
import RGBBackground from "./RGBBackground";
import FloatingBadge from "./FloatingBadge";
import ProPlanModal from "./ProPlanModal";
import { useUsageLimit } from "@/hooks/useUsageLimit";
import { useGamification } from "@/hooks/useGamification";
import { useChatPersistence, type ChatMessage } from "@/hooks/useChatPersistence";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { Skeleton } from "@/components/ui/skeleton";
import AchievementToast from "./chat/AchievementToast";
import GamificationPanel from "./chat/GamificationPanel";
import { extractArtifacts, type Artifact } from "@/lib/artifactDispatcher";
import ArtifactStage from "./workspace/ArtifactStage";
import NexusNavbar from "./workspace/NexusNavbar";
import AirApiPanel from "./workspace/AirApiPanel";
import Codespace from "./workspace/Codespace";
import { Zap, Code2 } from "lucide-react";

const MODE_COLORS: Record<string, string> = {
  assistant: "blue", codex: "purple", thinking: "purple", research: "cyan",
  "deep-research": "orange", math: "blue", analyst: "green", creative: "orange",
  image: "purple", writer: "green", guided: "cyan", study: "amber",
  "text-tools": "sky", business: "violet", meta: "purple", health: "green",
  live: "cyan",
};

import {
  Brain, GraduationCap, PenLine, Image as ImageLucide, Code, BarChart3, Calculator,
  Briefcase, Palette, Atom, Heart, FileSearch as FileSearchIcon, Wand2, GitCompare,
  Languages, Layers, Workflow,
} from "lucide-react";

const HERO_SUGGESTIONS = [
  { text: "Architect a production-grade microservice in Node + Postgres with auth, rate limiting, and CI", Icon: Workflow, label: "Architect" },
  { text: "Refactor my React component for performance — memoization, code-split, accessibility audit", Icon: Code, label: "Refactor" },
  { text: "Draft an investor-ready pitch deck outline for a B2B AI infrastructure startup", Icon: Briefcase, label: "Pitch" },
  { text: "Translate this technical doc to native-level Japanese, preserve markdown structure", Icon: Languages, label: "Translate" },
  { text: "@Image Cinematic 4K poster — neon Tokyo alley, rain, anamorphic lens, volumetric light", Icon: ImageLucide, label: "Visual" },
  { text: "Design a reasoning chain to solve this optimization problem step-by-step with proofs", Icon: Brain, label: "Reason" },
];

const MODE_OPTIONS = [
  { id: "assistant", Icon: Brain, label: "Think" },
  { id: "study", Icon: GraduationCap, label: "Study" },
  { id: "text-tools", Icon: PenLine, label: "Text" },
  { id: "image", Icon: ImageLucide, label: "Image" },
  { id: "codex", Icon: Code, label: "Code" },
  { id: "research", Icon: BarChart3, label: "Research" },
  { id: "math", Icon: Calculator, label: "Math" },
  { id: "business", Icon: Briefcase, label: "Business" },
  { id: "creative", Icon: Palette, label: "Creative" },
  { id: "meta", Icon: Atom, label: "Meta AI" },
  { id: "health", Icon: Heart, label: "Health" },
];

// Slash command power-features
const SLASH_COMMANDS = [
  { cmd: "/search", label: "Live Search", desc: "Real-time Google web search with citations", Icon: FileSearchIcon },
  { cmd: "/explain", label: "Explain", desc: "Explain selected concept in depth", Icon: Brain },
  { cmd: "/improve", label: "Improve", desc: "Polish writing — grammar, clarity, tone", Icon: Wand2 },
  { cmd: "/refactor", label: "Refactor", desc: "Refactor code for performance & clarity", Icon: Code },
  { cmd: "/diff", label: "Compare", desc: "Side-by-side diff of two code versions", Icon: GitCompare },
  { cmd: "/translate", label: "Translate", desc: "Translate while preserving formatting", Icon: Languages },
  { cmd: "/blueprint", label: "Blueprint", desc: "Multi-file project scaffold + architecture", Icon: Layers },
];

const ModernChat: React.FC = () => {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [activeMode, setActiveMode] = useState<AiMode>("assistant");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [codeCanvasContent, setCodeCanvasContent] = useState<string | null>(null);
  const [writingCanvasContent, setWritingCanvasContent] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [voiceChatOpen, setVoiceChatOpen] = useState(false);
  const [liveModeOpen, setLiveModeOpen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mahmudgpt-voice-enabled") || "false"); } catch { return false; }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [proModalReason, setProModalReason] = useState<"limit" | "locked">("limit");
  const [researchProgress, setResearchProgress] = useState(0);
  const [isResearching, setIsResearching] = useState(false);
  const [showModePanel, setShowModePanel] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [airApiOpen, setAirApiOpen] = useState(false);
  const [codespaceOpen, setCodespaceOpen] = useState(false);
  const [codespaceSeed, setCodespaceSeed] = useState<{ files?: Record<string, string>; template?: any } | null>(null);
  const [settings, setSettings] = useState<UserSettings>(() => {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem("mahmudgpt-settings") || "{}") }; } catch { return DEFAULT_SETTINGS; }
  });

  // @Image / @Video / @Music trigger detection
  const [triggerMode, setTriggerMode] = useState<"image" | "video" | "music" | null>(null);

  useEffect(() => {
    const trimmed = input.trimStart();
    if (trimmed.startsWith("@Image ") || trimmed.startsWith("@image ")) {
      setTriggerMode("image");
    } else if (trimmed.startsWith("@Video ") || trimmed.startsWith("@video ")) {
      setTriggerMode("video");
    } else if (trimmed.startsWith("@Music ") || trimmed.startsWith("@music ")) {
      setTriggerMode("music");
    } else {
      setTriggerMode(null);
    }
  }, [input]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const modePanelRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const usage = useUsageLimit();
  const gamification = useGamification();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const chat = useChatPersistence();

  // Auth guard + capture user display name
  const [userName, setUserName] = useState<string>("");
  useEffect(() => {
    const apply = (session: any) => {
      if (!session) { navigate("/"); return; }
      const u = session.user;
      const meta = u?.user_metadata || {};
      const raw =
        meta.full_name ||
        meta.name ||
        meta.preferred_username ||
        (u?.email ? u.email.split("@")[0] : "");
      const first = String(raw).split(/[\s._-]+/)[0] || "there";
      setUserName(first.charAt(0).toUpperCase() + first.slice(1));
    };
    supabase.auth.getSession().then(({ data: { session } }) => apply(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => apply(session));
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => { document.documentElement.classList.add("dark"); }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("theme-neon", "theme-emerald");
    if (settings.theme === "neon") root.classList.add("theme-neon");
    if (settings.theme === "emerald") root.classList.add("theme-emerald");
  }, [settings.theme]);

  // Close mode panel on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modePanelRef.current && !modePanelRef.current.contains(e.target as Node)) {
        setShowModePanel(false);
      }
    };
    if (showModePanel) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showModePanel]);

  const saveSettings = (s: UserSettings) => {
    setSettings(s);
    localStorage.setItem("mahmudgpt-settings", JSON.stringify(s));
  };

  const scrollToBottom = useCallback((force = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (force || nearBottom) {
      el.scrollTo({ top: el.scrollHeight, behavior: force ? "smooth" : "auto" });
    }
  }, []);

  // Only auto-scroll when message COUNT changes (new message), not on every streaming chunk.
  const lastCountRef = useRef(0);
  useEffect(() => {
    if (chat.messages.length !== lastCountRef.current) {
      lastCountRef.current = chat.messages.length;
      scrollToBottom(false);
    }
  }, [chat.messages.length, scrollToBottom]);

  // Artifact dispatcher — extract renderable artifacts from all assistant messages
  const artifacts: Artifact[] = React.useMemo(() => {
    const out: Artifact[] = [];
    for (const m of chat.messages) {
      if (m.role !== "assistant" || !m.content) continue;
      out.push(...extractArtifacts(m.content));
    }
    return out.slice(-12); // keep most recent 12
  }, [chat.messages]);

  // Auto-open Stage when a new artifact appears (desktop only — non-disruptive on mobile)
  const prevArtifactCount = useRef(0);
  useEffect(() => {
    if (artifacts.length > prevArtifactCount.current && !isMobile && !isLoading) {
      setStageOpen(true);
    }
    prevArtifactCount.current = artifacts.length;
  }, [artifacts.length, isMobile, isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  }, [input]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 100);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const downloadReport = (content: string) => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "research-report.md"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleLockedMode = () => { setProModalReason("locked"); setProModalOpen(true); };

  const send = async () => {
    let text = input.trim();
    if (!text || isLoading) return;

    if (!usage.canSend) { setProModalReason("limit"); setProModalOpen(true); return; }
    usage.increment();

    // Handle @Image / @Video triggers
    let effectiveMode = activeMode;
    if (triggerMode === "image") {
      text = text.replace(/^@[Ii]mage\s+/, "");
      effectiveMode = "image";
    } else if (triggerMode === "video") {
      text = text.replace(/^@[Vv]ideo\s+/, "");
      toast({ title: "Video Generation", description: "Video generation is coming soon! Try @Image instead.", variant: "default" });
      setInput("");
      return;
    }

    gamification.trackMessage(effectiveMode);

    // Detect /search slash command — live Google search via Gemini grounding
    const searchMatch = text.match(/^\/search\s+(.+)/i);
    if (searchMatch) {
      const q = searchMatch[1];
      const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: input.trim() };
      let convId = chat.activeConvId;
      if (!convId) convId = await chat.createConversation(`Search: ${q.slice(0, 32)}`, "research");
      chat.setMessages(prev => [...prev, userMsg]);
      setInput(""); setIsLoading(true);
      if (convId) chat.addMessage(convId, { role: "user", content: userMsg.content });
      try {
        const { answer, sources } = await liveSearch(q);
        const cited = sources.length
          ? `${answer}\n\n---\n**Sources**\n${sources.map((s, i) => `${i + 1}. [${s.title}](${s.url})`).join("\n")}`
          : answer;
        const aMsg: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: cited };
        chat.setMessages(prev => [...prev, aMsg]);
        if (convId) chat.addMessage(convId, { role: "assistant", content: cited });
      } catch (e: any) {
        toast({ title: "Search error", description: e.message, variant: "destructive" });
      }
      setIsLoading(false);
      return;
    }

    // Detect @Music trigger
    const musicMatch = text.match(/^@[Mm]usic\s+(.+)/);
    if (musicMatch) {
      const musicPrompt = musicMatch[1];
      const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: input.trim() };
      let convId = chat.activeConvId;
      if (!convId) convId = await chat.createConversation(musicPrompt.slice(0, 40), "creative");
      chat.setMessages(prev => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);
      if (convId) chat.addMessage(convId, { role: "user", content: userMsg.content });
      try {
        const audioBlob = await generateMusic(musicPrompt);
        const audioUrl = URL.createObjectURL(audioBlob);
        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(), role: "assistant",
          content: `🎵 **Music Generated!**\n\nPrompt: "${musicPrompt}"\n\n<audio controls src="${audioUrl}"></audio>\n\nYour music is ready to play above.`,
        };
        chat.setMessages(prev => [...prev, assistantMsg]);
        if (convId) chat.addMessage(convId, { role: "assistant", content: assistantMsg.content });
        const audio = new Audio(audioUrl);
        audio.play().catch(() => {});
      } catch (e: any) {
        toast({ title: "Music Error", description: e.message, variant: "destructive" });
      }
      setIsLoading(false);
      return;
    }

    const fileDataPromises = uploadedFiles.map(async (f) => ({
      name: f.file.name, type: f.file.type, base64: await fileToBase64(f.file),
    }));
    const fileData = uploadedFiles.length > 0 ? await Promise.all(fileDataPromises) : undefined;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(), role: "user", content: input.trim(),
      files: uploadedFiles.map(f => ({ name: f.file.name, type: f.file.type, previewUrl: f.previewUrl })),
    };

    let convId = chat.activeConvId;
    if (!convId) {
      convId = await chat.createConversation(text.slice(0, 40), effectiveMode);
    }

    chat.setMessages(prev => [...prev, userMsg]);
    setInput("");
    setUploadedFiles([]);
    setIsLoading(true);
    setTriggerMode(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    if (convId) chat.addMessage(convId, { role: "user", content: userMsg.content, files: userMsg.files });

    if (effectiveMode === "image") {
      try {
        const imageUrl = await generateImage(text);
        const assistantMsg: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: `Here's your generated image for: "${text}"`, imageUrl };
        chat.setMessages(prev => [...prev, assistantMsg]);
        if (convId) chat.addMessage(convId, { role: "assistant", content: assistantMsg.content, imageUrl });
      } catch (e: any) {
        toast({ title: "Image Error", description: e.message, variant: "destructive" });
      }
      setIsLoading(false);
      return;
    }

    // Deep research progress simulation
    let progressInterval: ReturnType<typeof setInterval> | null = null;
    if (effectiveMode === "deep-research") {
      setIsResearching(true);
      setResearchProgress(0);
      let p = 0;
      progressInterval = setInterval(() => {
        p += Math.random() * 3 + 0.5;
        if (p > 92) p = 92;
        setResearchProgress(p);
      }, 500);
    }

    let assistantContent = "";
    let thinkingContent = "";
    const assistantId = crypto.randomUUID();
    const chatHistory: ChatMsg[] = [...chat.messages, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      await streamChat({
        messages: chatHistory, mode: effectiveMode, fileData,
        onThinking: (chunk) => {
          if (!settings.showThinking) return;
          thinkingContent += chunk;
          chat.setMessages(prev => {
            const exists = prev.find(m => m.id === assistantId);
            if (exists) return prev.map(m => m.id === assistantId ? { ...m, thinking: thinkingContent, isStreaming: true } : m);
            return [...prev, { id: assistantId, role: "assistant", content: "", thinking: thinkingContent, isStreaming: true }];
          });
        },
        onDelta: (chunk) => {
          assistantContent += chunk;
          chat.setMessages(prev => {
            const exists = prev.find(m => m.id === assistantId);
            if (exists) return prev.map(m => m.id === assistantId ? { ...m, content: assistantContent, isStreaming: true } : m);
            return [...prev, { id: assistantId, role: "assistant", content: assistantContent, isStreaming: true }];
          });
          if (effectiveMode === "codex" && assistantContent.includes("```") && !codeCanvasContent) setCodeCanvasContent(assistantContent);
          if (effectiveMode === "writer" && assistantContent.length > 200 && !writingCanvasContent) setWritingCanvasContent(assistantContent);
        },
        onDone: () => {
          setIsLoading(false);
          if (progressInterval) { clearInterval(progressInterval); setResearchProgress(100); setTimeout(() => { setIsResearching(false); setResearchProgress(0); }, 1000); }
          chat.setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, isStreaming: false } : m));
          if (codeCanvasContent && assistantContent.includes("```")) setCodeCanvasContent(assistantContent);
          if (writingCanvasContent) setWritingCanvasContent(assistantContent);
          if (settings.autoTTS && assistantContent) {
            handleSpeak(assistantContent, assistantId);
          }
          if (convId) chat.addMessage(convId, { role: "assistant", content: assistantContent, thinking: thinkingContent || undefined });
        },
        onError: (err) => {
          toast({ title: "Error", description: err, variant: "destructive" });
          setIsLoading(false);
          if (progressInterval) { clearInterval(progressInterval); setIsResearching(false); setResearchProgress(0); }
        },
      });
    } catch (e) {
      console.error(e);
      setIsLoading(false);
      toast({ title: "Error", description: "Failed to get response.", variant: "destructive" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const handleNewChat = () => { chat.newChat(); audioController.stop(); stopSpeaking(); setCodeCanvasContent(null); setWritingCanvasContent(null); };
  const handleDeleteConv = (id: string) => { chat.deleteConversation(id); if (chat.activeConvId === id) handleNewChat(); };

  const toggleListening = () => {
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      toast({ title: "Not supported", description: "Speech recognition is not available.", variant: "destructive" }); return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SR();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;
    recognitionRef.current.onresult = (e) => { setInput(prev => prev + e.results[0][0].transcript); setIsListening(false); };
    recognitionRef.current.onerror = () => setIsListening(false);
    recognitionRef.current.onend = () => setIsListening(false);
    recognitionRef.current.start();
    setIsListening(true);
  };

  /** Global speak handler using audioController */
  const handleSpeak = async (text: string, messageId: string) => {
    if (audioController.isActiveFor(messageId) && (audioController.isPlaying || audioController.isLoading)) {
      audioController.stop();
      return;
    }
    audioController.setLoading(messageId);
    try {
      const blob = await convertTextToSpeech(text.slice(0, 2000), settings.voiceId || "en");
      // Check if still active (user may have cancelled)
      if (audioController.isActiveFor(messageId)) {
        await audioController.playBlob(blob, messageId);
      }
    } catch {
      // Fallback to browser TTS
      audioController.stop();
      speak(cleanTextForSpeech(text));
    }
  };

  const handleVoiceSpeak = async (text: string) => {
    setInput(text);
    setVoiceChatOpen(false);
    setTimeout(() => send(), 100);
  };

  const handleAutoDebug = (code: string) => {
    setInput(`Please debug this code and fix any issues:\n\n${code}`);
    setActiveMode("codex");
    setCodeCanvasContent(null);
    textareaRef.current?.focus();
  };

  const handleTextAction = (action: string, content: string) => {
    const prompts: Record<string, string> = {
      summarize: `Summarize the following text concisely, preserving key points:\n\n${content.slice(0, 3000)}`,
      rewrite: `Rewrite and restructure the following text for better clarity and flow:\n\n${content.slice(0, 3000)}`,
      enhance: `Enhance the following text — improve grammar, style, tone, and readability. Show a brief analysis (word count, readability, tone) then the enhanced version:\n\n${content.slice(0, 3000)}`,
    };
    setInput(prompts[action] || content);
    setActiveMode("text-tools");
    textareaRef.current?.focus();
  };

  const showCanvas = codeCanvasContent !== null || writingCanvasContent !== null;
  const fontSize = settings.fontSize === "sm" ? "text-xs" : settings.fontSize === "lg" ? "text-base" : "text-sm";
  const usagePercent = usage.isPro ? 100 : Math.min((usage.count / usage.limit) * 100, 100);

  return (
    <div className="flex h-dvh overflow-hidden relative">
      <RGBBackground modeColor={MODE_COLORS[activeMode] || "purple"} />

      <ChatSidebar
        conversations={chat.conversations} activeId={chat.activeConvId}
        onSelect={chat.setActiveConvId} onNew={handleNewChat} onDelete={handleDeleteConv}
        isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
        onUpgrade={() => { setProModalReason("locked"); setProModalOpen(true); }}
        activeMode={activeMode} onModeChange={setActiveMode}
        isPro={usage.isPro} onLockedMode={handleLockedMode}
        gamification={{
          streak: gamification.streak,
          xp: gamification.xp,
          level: gamification.level,
          totalMessages: gamification.totalMessages,
          achievements: gamification.achievements,
          allAchievements: gamification.allAchievements,
        }}
      />

      <div className={cn("flex-1 flex flex-col min-w-0 relative z-10", showCanvas && "hidden md:flex")}>
        <NexusNavbar
          projectName={chat.conversations.find(c => c.id === chat.activeConvId)?.title || "New session"}
          artifactCount={artifacts.length}
          syncStatus={isLoading ? "syncing" : "synced"}
          onOpenStage={() => setStageOpen(true)}
        />
        {/* Header */}
        <header className="flex items-center gap-2 px-3 py-2.5 border-b border-border/5 bg-card/30 backdrop-blur-3xl sticky top-0 z-10">
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-accent/30 rounded-xl" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-primary via-primary/80 to-primary/50 flex items-center justify-center shadow-lg shadow-primary/20 animate-logo-pulse">
              <Sparkles className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            {!isMobile && (
              <div>
                <h1 className="text-sm font-bold font-['Space_Grotesk'] gradient-text leading-none">AirNexus</h1>
                <p className="text-[8px] text-muted-foreground/40 leading-none mt-0.5">World's Best AI</p>
              </div>
            )}
          </div>

          {/* Active mode badge */}
          {(() => {
            const cur = MODE_OPTIONS.find(m => m.id === activeMode) || MODE_OPTIONS[0];
            const Icon = cur.Icon;
            return (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full glass-panel text-[9px] font-medium text-muted-foreground">
                <Icon className="h-3 w-3" />
                <span className="hidden sm:inline">{cur.label}</span>
              </div>
            );
          })()}

          {/* Usage progress bar */}
          {!usage.isPro && (
            <div className="hidden sm:flex items-center gap-2 mr-1">
              <div className="w-20 h-1.5 rounded-full bg-accent/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary via-primary/80 to-primary/60 transition-all duration-500"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              <span className="text-[9px] text-muted-foreground/50 font-mono">{usage.count}/{usage.limit}</span>
            </div>
          )}

          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost" size="icon"
              className={cn("h-8 w-8 rounded-xl hover:bg-accent/30", voiceEnabled && "text-primary bg-primary/10")}
              onClick={() => {
                const newVal = !voiceEnabled;
                setVoiceEnabled(newVal);
                localStorage.setItem("mahmudgpt-voice-enabled", JSON.stringify(newVal));
                saveSettings({ ...settings, autoTTS: newVal });
              }}
              title={voiceEnabled ? "Voice On" : "Voice Off"}
            >
              {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-accent/30" onClick={() => setLiveModeOpen(true)} title="Live Mode">
              <Video className="h-3.5 w-3.5" />
            </Button>
            {!isMobile && (
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-accent/30" onClick={() => setVoiceChatOpen(true)}>
                <Phone className="h-3.5 w-3.5" />
              </Button>
            )}
            {!isMobile && (
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-accent/30" onClick={() => setAirApiOpen(true)} title="AirAPI">
                <Zap className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-accent/30" onClick={() => setSettingsOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className="h-8 w-8 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              onClick={async () => { audioController.stop(); await supabase.auth.signOut(); navigate("/"); }}
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
            {!usage.isPro && (
              <button
                onClick={() => { setProModalReason("locked"); setProModalOpen(true); }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[9px] font-semibold shiny-button text-primary-foreground ml-0.5"
              >
                <Crown className="h-2.5 w-2.5" />
                <span className="hidden sm:inline">Pro</span>
              </button>
            )}
          </div>
        </header>

        {/* Messages */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto message-list" style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
          {chat.loadingMessages ? (
            <div className="flex flex-col gap-4 p-4 max-w-3xl mx-auto mt-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-8 w-8 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-20 rounded-lg" />
                    <Skeleton className="h-16 w-full rounded-2xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : chat.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-8">
              {/* Ultra Hero */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent rounded-full blur-3xl scale-150" />
                <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-gradient-to-br from-primary via-primary/70 to-primary/40 flex items-center justify-center animate-hero-glow shadow-2xl shadow-primary/30">
                  <Sparkles className="h-10 w-10 sm:h-12 sm:w-12 text-primary-foreground animate-float" />
                </div>
              </div>

              <div className="space-y-2 max-w-xl">
                <h2 className="text-3xl sm:text-5xl font-bold font-['Space_Grotesk'] gradient-text leading-tight">
                  Global infrastructure for thought.
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground/60">
                  Reason, code, design, research — at the speed of intuition.
                </p>
              </div>

              {/* Slash command power-strip */}
              <div className="flex flex-wrap justify-center gap-1.5 max-w-xl">
                {SLASH_COMMANDS.map(({ cmd, label, Icon }) => (
                  <button
                    key={cmd}
                    onClick={() => { setInput(cmd + " "); textareaRef.current?.focus(); }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border/15 glass-panel text-[10px] hover:border-primary/40 hover:text-primary transition"
                  >
                    <Icon className="h-3 w-3" />
                    <span className="font-mono">{cmd}</span>
                    <span className="text-muted-foreground/50 hidden sm:inline">· {label}</span>
                  </button>
                ))}
              </div>

              {/* Suggestion Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-3xl w-full">
                {HERO_SUGGESTIONS.map(({ text, Icon, label }) => (
                  <button
                    key={text}
                    onClick={() => setInput(text)}
                    className="suggestion-card text-left p-4 rounded-2xl border border-border/10 glass-panel group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/0 via-primary/0 to-primary/0 group-hover:from-primary/10 group-hover:via-transparent group-hover:to-fuchsia-500/10 transition-all duration-500" />
                    <div className="relative">
                      <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary/20 to-fuchsia-500/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Icon className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <span className="block text-[10px] font-semibold text-primary/70 mb-1 uppercase tracking-widest">{label}</span>
                      <span className="block text-[11px] leading-snug text-muted-foreground/80 group-hover:text-foreground transition-colors line-clamp-3">{text}</span>
                    </div>
                  </button>
                ))}
              </div>

              {!usage.isPro && (
                <p className="text-[9px] text-muted-foreground/25">{usage.remaining} messages remaining today</p>
              )}
            </div>
          ) : (
            <div className={fontSize}>
              {chat.messages.map(msg => (
                <MessageBubble
                  key={msg.id} message={msg}
                  onSpeak={handleSpeak}
                  onOpenCodeCanvas={setCodeCanvasContent}
                  onOpenWritingCanvas={setWritingCanvasContent}
                  onDownloadReport={activeMode === "deep-research" ? downloadReport : undefined}
                  onTextAction={handleTextAction}
                />
              ))}
              {isLoading && !chat.messages.find(m => m.role === "assistant" && m.isStreaming) && (
                <div className="px-4 py-6 flex flex-col items-center gap-3">
                  {isResearching && (
                    <div className="w-full max-w-md space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <FileSearch className="h-3.5 w-3.5 text-primary animate-pulse" />
                        <span>Deep researching… analyzing sources</span>
                        <span className="ml-auto font-mono text-primary">{Math.round(researchProgress)}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-accent/30 overflow-hidden">
                        <div
                          className="h-full rounded-full research-progress-bar transition-all duration-500 ease-out"
                          style={{ width: `${researchProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {!isResearching && (
                    <div className="flex items-center gap-3">
                      <div className="typing-indicator"><span /><span /><span /></div>
                      <span className="text-[10px] text-muted-foreground/40">Thinking...</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {showScrollBtn && (
          <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10">
            <Button variant="secondary" size="icon" className="rounded-full shadow-xl h-9 w-9 glass-panel border border-border/20" onClick={() => scrollToBottom(true)}>
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t border-border/5 bg-card/20 backdrop-blur-3xl p-2.5 sm:p-3">
          <div className="max-w-3xl mx-auto">
            {/* @Trigger indicator */}
            {triggerMode && (
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 mb-2 rounded-xl text-[10px] font-medium border animate-fade-in",
                triggerMode === "image"
                  ? "bg-primary/5 border-primary/20 text-primary"
                  : triggerMode === "music"
                  ? "bg-primary/5 border-primary/20 text-primary"
                  : "bg-accent/30 border-accent/50 text-muted-foreground"
              )}>
                {triggerMode === "image" ? (
                  <><ImageIcon className="h-3 w-3" /> Image Generation Mode</>
                ) : triggerMode === "music" ? (
                  <><Music className="h-3 w-3" /> Music Generation Mode</>
                ) : (
                  <><Film className="h-3 w-3" /> Video Generation Mode (Coming Soon)</>
                )}
              </div>
            )}

            {uploadedFiles.length > 0 && (
              <div className="mb-1.5">
                <FileUpload files={uploadedFiles} onFilesChange={setUploadedFiles} />
              </div>
            )}

            <div className={cn(
              "flex items-end gap-1.5 rounded-2xl border px-3 py-2 transition-all glass-panel",
              triggerMode === "image"
                ? "border-primary/30 bg-primary/5"
                : "border-border/10",
              "focus-within:border-primary/30 focus-within:shadow-[0_0_30px_hsl(var(--primary)/0.1)]"
            )}>
              {/* Mode panel toggle */}
              <div className="relative" ref={modePanelRef}>
                <button
                  className={cn(
                    "h-8 w-8 rounded-xl flex items-center justify-center transition-all",
                    showModePanel ? "bg-primary/10 text-primary rotate-45" : "hover:bg-accent/30 text-muted-foreground"
                  )}
                  onClick={() => setShowModePanel(!showModePanel)}
                >
                  <Plus className="h-4 w-4 transition-transform" />
                </button>
                {showModePanel && (
                  <div className="absolute bottom-12 left-0 glass-panel-strong rounded-2xl p-2 min-w-[200px] animate-scale-in shadow-2xl z-50">
                    <p className="text-[9px] font-semibold text-muted-foreground/50 uppercase tracking-wider px-2 mb-1.5">Mode</p>
                    <div className="grid grid-cols-2 gap-1">
                      {MODE_OPTIONS.map(m => {
                        const Icon = m.Icon;
                        return (
                          <button
                            key={m.id}
                            onClick={() => { setActiveMode(m.id as AiMode); setShowModePanel(false); }}
                            className={cn(
                              "flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs transition-all",
                              activeMode === m.id
                                ? "bg-primary/15 text-primary font-semibold"
                                : "hover:bg-accent/50 text-muted-foreground"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {uploadedFiles.length === 0 && (
                <FileUpload files={uploadedFiles} onFilesChange={setUploadedFiles} />
              )}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={triggerMode === "image" ? "Describe your image..." : triggerMode === "music" ? "Describe your music..." : "Message AirNexus… (try @Image, @Music, or @Video)"}
                rows={1}
                className="flex-1 bg-transparent border-none outline-none resize-none text-sm py-1.5 placeholder:text-muted-foreground/25 max-h-[160px]"
              />
              <div className="flex items-center gap-0.5 pb-0.5">
                <Button
                  variant="ghost" size="icon"
                  className={cn("h-8 w-8 rounded-xl hover:bg-accent/30", isListening && "text-destructive bg-destructive/10 animate-pulse")}
                  onClick={toggleListening}
                >
                  {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
                </Button>
                <button
                  className={cn(
                    "h-9 w-9 rounded-xl flex items-center justify-center transition-all",
                    input.trim()
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30 active:scale-90"
                      : "bg-muted/30 text-muted-foreground/40"
                  )}
                  onClick={send}
                  disabled={!input.trim() || isLoading}
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="text-center text-[8px] text-muted-foreground/15 mt-2">
              AirNexus — World's Best AI
            </p>
          </div>
        </div>
      </div>

      {/* Canvas panels */}
      {codeCanvasContent !== null && (
        <CodeCanvas
          content={codeCanvasContent}
          onClose={() => setCodeCanvasContent(null)}
          onAutoDebug={handleAutoDebug}
          onOpenInCodespace={(files, template) => {
            setCodespaceSeed({ files, template });
            setCodespaceOpen(true);
          }}
          onRewrite={(instruction, code) => {
            const prompt = `Rewrite/refactor the following code per this instruction: "${instruction}". Return ONLY the full updated code in fenced blocks (preserve filenames as comments).\n\n\`\`\`\n${code}\n\`\`\``;
            setInput(prompt);
            setTimeout(() => textareaRef.current?.focus(), 50);
          }}
        />
      )}
      {writingCanvasContent !== null && (
        <WritingCanvas initialContent={writingCanvasContent} onClose={() => setWritingCanvasContent(null)} />
      )}

      {/* Overlays */}
      <VoiceChat onSpeakText={handleVoiceSpeak} isOpen={voiceChatOpen} onClose={() => setVoiceChatOpen(false)} />
      <LiveMode isOpen={liveModeOpen} onClose={() => setLiveModeOpen(false)} voiceId={settings.voiceId} />
      <SettingsPanel
        isOpen={settingsOpen} onClose={() => setSettingsOpen(false)}
        settings={settings} onSave={saveSettings}
        usageCount={usage.count} usageLimit={usage.limit} isPro={usage.isPro}
      />
      <ProPlanModal isOpen={proModalOpen} onClose={() => setProModalOpen(false)} reason={proModalReason} onProActivated={() => usage.refreshPro()} />
      <AchievementToast achievement={gamification.newAchievement} onDismiss={gamification.dismissAchievement} />
      <FloatingBadge />
      <ArtifactStage artifacts={artifacts} isOpen={stageOpen} onClose={() => setStageOpen(false)} />
      <AirApiPanel open={airApiOpen} onClose={() => setAirApiOpen(false)} />
      <Codespace
        open={codespaceOpen}
        onClose={() => { setCodespaceOpen(false); setCodespaceSeed(null); }}
        initialFiles={codespaceSeed?.files}
        initialTemplate={codespaceSeed?.template}
      />

      {/* Mobile floating workspace button */}
      {isMobile && artifacts.length > 0 && !stageOpen && (
        <button
          onClick={() => setStageOpen(true)}
          className="fixed bottom-24 right-3 z-30 h-11 px-3 rounded-full bg-gradient-brand text-white text-xs font-semibold shadow-xl flex items-center gap-1.5"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Workspace · {artifacts.length}
        </button>
      )}
    </div>
  );
};

export default ModernChat;
