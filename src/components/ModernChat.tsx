import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, ArrowDown, Menu, Phone, Settings2, Zap, Sparkles, Crown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamChat, generateImage, speakWithElevenLabs, fileToBase64, type ChatMessage as ChatMsg } from "@/services/chatService";
import { speak, stopSpeaking, isSpeaking } from "@/services/ttsService";
import MessageBubble from "./MessageBubble";
import ModeSelector, { type AiMode } from "./chat/ModeSelector";
import ChatSidebar, { type Conversation } from "./chat/ChatSidebar";
import CodeCanvas from "./chat/CodeCanvas";
import WritingCanvas from "./chat/WritingCanvas";
import FileUpload, { type UploadedFile } from "./chat/FileUpload";
import VoiceChat from "./chat/VoiceChat";
import SettingsPanel, { DEFAULT_SETTINGS, type UserSettings } from "./chat/SettingsPanel";
import RGBBackground from "./RGBBackground";
import FloatingBadge from "./FloatingBadge";
import ProPlanModal from "./ProPlanModal";
import { useUsageLimit } from "@/hooks/useUsageLimit";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface Message extends ChatMsg {
  id: string;
  imageUrl?: string;
  thinking?: string;
  isStreaming?: boolean;
  files?: { name: string; type: string; previewUrl?: string }[];
}

const MODE_COLORS: Record<string, string> = {
  assistant: "blue", codex: "purple", thinking: "purple", research: "cyan",
  "deep-research": "orange", math: "blue", analyst: "green", creative: "orange",
  image: "purple", writer: "green", guided: "cyan",
};

const HERO_SUGGESTIONS = [
  { text: "Write a Python web scraper", emoji: "🕷️" },
  { text: "Explain quantum computing", emoji: "⚛️" },
  { text: "Solve ∫x²dx step-by-step", emoji: "📐" },
  { text: "Deep research on AI ethics", emoji: "🔬" },
];

const ModernChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [activeMode, setActiveMode] = useState<AiMode>("assistant");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [codeCanvasContent, setCodeCanvasContent] = useState<string | null>(null);
  const [writingCanvasContent, setWritingCanvasContent] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [voiceChatOpen, setVoiceChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [proModalReason, setProModalReason] = useState<"limit" | "locked">("limit");
  const [settings, setSettings] = useState<UserSettings>(() => {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem("mahmudgpt-settings") || "{}") }; } catch { return DEFAULT_SETTINGS; }
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();
  const usage = useUsageLimit();
  const navigate = useNavigate();

  // Auth guard
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) navigate("/");
    };
    checkAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (!session) navigate("/");
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => { document.documentElement.classList.add("dark"); }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("theme-neon", "theme-emerald");
    if (settings.theme === "neon") root.classList.add("theme-neon");
    if (settings.theme === "emerald") root.classList.add("theme-emerald");
  }, [settings.theme]);

  const saveSettings = (s: UserSettings) => {
    setSettings(s);
    localStorage.setItem("mahmudgpt-settings", JSON.stringify(s));
  };

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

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

  const handleLockedMode = () => {
    setProModalReason("locked");
    setProModalOpen(true);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    if (!usage.canSend) {
      setProModalReason("limit");
      setProModalOpen(true);
      return;
    }

    usage.increment();

    const fileDataPromises = uploadedFiles.map(async (f) => ({
      name: f.file.name, type: f.file.type, base64: await fileToBase64(f.file),
    }));
    const fileData = uploadedFiles.length > 0 ? await Promise.all(fileDataPromises) : undefined;

    const userMsg: Message = {
      id: crypto.randomUUID(), role: "user", content: text,
      files: uploadedFiles.map(f => ({ name: f.file.name, type: f.file.type, previewUrl: f.previewUrl })),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setUploadedFiles([]);
    setIsLoading(true);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    if (!activeConvId) {
      const newConv: Conversation = { id: crypto.randomUUID(), title: text.slice(0, 40), createdAt: new Date() };
      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newConv.id);
    }

    if (activeMode === "image") {
      try {
        const imageUrl = await generateImage(text);
        setMessages(prev => [...prev, { id: crypto.randomUUID(), role: "assistant", content: `Here's your generated image for: "${text}"`, imageUrl }]);
      } catch (e: any) {
        toast({ title: "Image Error", description: e.message, variant: "destructive" });
      }
      setIsLoading(false);
      return;
    }

    let assistantContent = "";
    let thinkingContent = "";
    const assistantId = crypto.randomUUID();
    const chatHistory: ChatMsg[] = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      await streamChat({
        messages: chatHistory, mode: activeMode, fileData,
        onThinking: (chunk) => {
          if (!settings.showThinking) return;
          thinkingContent += chunk;
          setMessages(prev => {
            const exists = prev.find(m => m.id === assistantId);
            if (exists) return prev.map(m => m.id === assistantId ? { ...m, thinking: thinkingContent, isStreaming: true } : m);
            return [...prev, { id: assistantId, role: "assistant", content: "", thinking: thinkingContent, isStreaming: true }];
          });
        },
        onDelta: (chunk) => {
          assistantContent += chunk;
          setMessages(prev => {
            const exists = prev.find(m => m.id === assistantId);
            if (exists) return prev.map(m => m.id === assistantId ? { ...m, content: assistantContent, isStreaming: true } : m);
            return [...prev, { id: assistantId, role: "assistant", content: assistantContent, isStreaming: true }];
          });
          if (activeMode === "codex" && assistantContent.includes("```") && !codeCanvasContent) setCodeCanvasContent(assistantContent);
          if (activeMode === "writer" && assistantContent.length > 200 && !writingCanvasContent) setWritingCanvasContent(assistantContent);
        },
        onDone: () => {
          setIsLoading(false);
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, isStreaming: false } : m));
          if (codeCanvasContent && assistantContent.includes("```")) setCodeCanvasContent(assistantContent);
          if (writingCanvasContent) setWritingCanvasContent(assistantContent);
          if (settings.autoTTS && assistantContent) {
            speakWithElevenLabs(assistantContent.slice(0, 2000), settings.voiceId).catch(() => speak(assistantContent));
          }
        },
        onError: (err) => { toast({ title: "Error", description: err, variant: "destructive" }); setIsLoading(false); },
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

  const handleNewChat = () => { setMessages([]); setActiveConvId(null); stopSpeaking(); setCodeCanvasContent(null); setWritingCanvasContent(null); };
  const handleDeleteConv = (id: string) => { setConversations(prev => prev.filter(c => c.id !== id)); if (activeConvId === id) handleNewChat(); };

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

  const handleSpeak = (text: string) => {
    if (isSpeaking()) { stopSpeaking(); return; }
    speakWithElevenLabs(text.slice(0, 2000), settings.voiceId).catch(() => speak(text));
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

  const showCanvas = codeCanvasContent !== null || writingCanvasContent !== null;
  const fontSize = settings.fontSize === "sm" ? "text-xs" : settings.fontSize === "lg" ? "text-base" : "text-sm";

  return (
    <div className="flex h-dvh overflow-hidden relative">
      <RGBBackground modeColor={MODE_COLORS[activeMode] || "purple"} />

      <ChatSidebar
        conversations={conversations} activeId={activeConvId}
        onSelect={setActiveConvId} onNew={handleNewChat} onDelete={handleDeleteConv}
        isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
        onUpgrade={() => { setProModalReason("locked"); setProModalOpen(true); }}
      />

      <div className={cn("flex-1 flex flex-col min-w-0 relative z-10", showCanvas && "hidden md:flex")}>
        {/* Header */}
        <header className="flex items-center justify-between px-3 py-2 border-b border-border/20 glass-panel-strong sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu className="h-4 w-4" />
            </Button>
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center animate-logo-pulse rgb-border">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-sm font-bold font-['Space_Grotesk'] gradient-text leading-none">MahmudGPT</h1>
              <p className="text-[9px] text-muted-foreground leading-none mt-0.5">World's Best AI Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <ModeSelector activeMode={activeMode} onModeChange={setActiveMode} isPro={usage.isPro} onLockedMode={handleLockedMode} />
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={() => setVoiceChatOpen(true)} title="Voice Chat">
              <Phone className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10" onClick={() => setSettingsOpen(true)} title="Settings">
              <Settings2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className="h-8 w-8 hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
              onClick={async () => { await supabase.auth.signOut(); navigate("/"); }}
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
            {!usage.isPro && (
              <button
                onClick={() => { setProModalReason("locked"); setProModalOpen(true); }}
                className="ml-1 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-semibold shiny-button text-primary-foreground animate-upgrade-glow"
              >
                <Crown className="h-3 w-3" />
                <span className="hidden sm:inline">Upgrade</span>
              </button>
            )}
          </div>
        </header>

        {/* Messages */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto message-list">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-5">
              {/* Hero Logo */}
              <div className="relative">
                <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-3xl bg-gradient-to-br from-primary via-primary/80 to-primary/50 flex items-center justify-center animate-hero-glow rgb-border">
                  <Sparkles className="h-10 w-10 sm:h-12 sm:w-12 text-primary-foreground animate-float" />
                </div>
                <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center animate-pulse">
                  <Zap className="h-3 w-3 text-primary-foreground" />
                </div>
              </div>

              {/* Hero Text */}
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold mb-2 font-['Space_Grotesk'] gradient-text">MahmudGPT</h2>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
                  Fast · Reasoning · Creative · Analytical · Elite
                </p>
              </div>

              {/* Suggestion Grid */}
              <div className="grid grid-cols-2 gap-2.5 max-w-sm w-full">
                {HERO_SUGGESTIONS.map((s) => (
                  <button
                    key={s.text}
                    onClick={() => setInput(s.text)}
                    className="text-left text-[11px] sm:text-xs p-3 rounded-xl glass-panel-strong hover:border-primary/50 transition-all text-muted-foreground hover:text-foreground suggestion-card premium-card group"
                  >
                    <span className="text-lg block mb-1 group-hover:scale-110 transition-transform inline-block">{s.emoji}</span>
                    <span className="block">{s.text}</span>
                  </button>
                ))}
              </div>

              {/* Upgrade CTA in empty state */}
              {!usage.isPro && (
                <div className="flex flex-col items-center gap-2 mt-2">
                  <p className="text-[10px] text-muted-foreground/60">{usage.remaining} of {usage.limit} free messages remaining today</p>
                  <button
                    onClick={() => { setProModalReason("locked"); setProModalOpen(true); }}
                    className="flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold shiny-button text-primary-foreground animate-upgrade-glow"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Unlock Pro — Unlimited Access
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className={fontSize}>
              {messages.map(msg => (
                <MessageBubble
                  key={msg.id} message={msg}
                  onSpeak={handleSpeak}
                  onOpenCodeCanvas={setCodeCanvasContent}
                  onOpenWritingCanvas={setWritingCanvasContent}
                  onDownloadReport={activeMode === "deep-research" ? downloadReport : undefined}
                />
              ))}
              {isLoading && !messages.find(m => m.role === "assistant" && m.isStreaming) && (
                <div className="px-4 py-6 flex justify-center">
                  <div className="typing-indicator"><span /><span /><span /></div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {showScrollBtn && (
          <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-10">
            <Button variant="secondary" size="icon" className="rounded-full shadow-lg h-8 w-8 glass-panel" onClick={scrollToBottom}>
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-border/20 glass-panel-strong p-2 sm:p-3">
          <div className="max-w-3xl mx-auto">
            {uploadedFiles.length > 0 && (
              <div className="mb-2">
                <FileUpload files={uploadedFiles} onFilesChange={setUploadedFiles} />
              </div>
            )}
            <div className="flex items-end gap-1.5 bg-accent/20 rounded-2xl border border-border/30 px-2 sm:px-3 py-1.5 glow-border input-glow backdrop-blur-sm premium-input">
              {uploadedFiles.length === 0 && (
                <FileUpload files={uploadedFiles} onFilesChange={setUploadedFiles} />
              )}
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message MahmudGPT..."
                rows={1}
                className="flex-1 bg-transparent border-none outline-none resize-none text-sm py-1.5 placeholder:text-muted-foreground/50 max-h-[160px]"
              />
              <div className="flex items-center gap-0.5 pb-0.5">
                <Button
                  variant="ghost" size="icon"
                  className={cn("h-8 w-8 rounded-full hover:bg-primary/10", isListening && "text-destructive bg-destructive/10 animate-pulse")}
                  onClick={toggleListening}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
                <button
                  className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center transition-all",
                    input.trim()
                      ? "shiny-button text-primary-foreground send-button-active"
                      : "bg-muted text-muted-foreground"
                  )}
                  onClick={send}
                  disabled={!input.trim() || isLoading}
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 mt-1.5">
              <p className="text-[9px] text-muted-foreground/40">
                MahmudGPT — World's Best AI Platform
              </p>
              {!usage.isPro && (
                <span className="text-[9px] text-muted-foreground/40">• {usage.count}/{usage.limit}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Canvas panels */}
      {codeCanvasContent !== null && (
        <CodeCanvas content={codeCanvasContent} onClose={() => setCodeCanvasContent(null)} onAutoDebug={handleAutoDebug} />
      )}
      {writingCanvasContent !== null && (
        <WritingCanvas initialContent={writingCanvasContent} onClose={() => setWritingCanvasContent(null)} />
      )}

      {/* Overlays */}
      <VoiceChat onSpeakText={handleVoiceSpeak} isOpen={voiceChatOpen} onClose={() => setVoiceChatOpen(false)} />
      <SettingsPanel
        isOpen={settingsOpen} onClose={() => setSettingsOpen(false)}
        settings={settings} onSave={saveSettings}
        usageCount={usage.count} usageLimit={usage.limit} isPro={usage.isPro}
      />
      <ProPlanModal isOpen={proModalOpen} onClose={() => setProModalOpen(false)} reason={proModalReason} />
      
      <FloatingBadge />
    </div>
  );
};

export default ModernChat;
