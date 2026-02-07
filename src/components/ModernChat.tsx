import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Mic, MicOff, ArrowDown, Menu, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamChat, generateImage, type ChatMessage as ChatMsg } from "@/services/chatService";
import { speak, stopSpeaking, isSpeaking } from "@/services/ttsService";
import MessageBubble from "./MessageBubble";
import ModeSelector, { type AiMode } from "./chat/ModeSelector";
import ChatSidebar, { type Conversation } from "./chat/ChatSidebar";
import CodeCanvas from "./chat/CodeCanvas";
import WritingCanvas from "./chat/WritingCanvas";
import { useToast } from "@/hooks/use-toast";

interface Message extends ChatMsg {
  id: string;
  imageUrl?: string;
}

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
  const [isDark, setIsDark] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();

  // Init dark mode
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("dark");
  };

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
      setShowScrollBtn(!isNearBottom);
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    // Update conversations
    if (!activeConvId) {
      const newConv: Conversation = { id: crypto.randomUUID(), title: text.slice(0, 40), createdAt: new Date() };
      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newConv.id);
    }

    // Handle image mode
    if (activeMode === "image") {
      try {
        const imageUrl = await generateImage(text);
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Here's your generated image for: "${text}"`,
          imageUrl,
        }]);
      } catch (e: any) {
        toast({ title: "Image Error", description: e.message, variant: "destructive" });
      }
      setIsLoading(false);
      return;
    }

    let assistantContent = "";
    const assistantId = crypto.randomUUID();
    const chatHistory: ChatMsg[] = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      await streamChat({
        messages: chatHistory,
        mode: activeMode,
        onDelta: (chunk) => {
          assistantContent += chunk;
          setMessages(prev => {
            const last = prev[prev.length - 1];
            if (last?.id === assistantId) {
              return prev.map(m => m.id === assistantId ? { ...m, content: assistantContent } : m);
            }
            return [...prev, { id: assistantId, role: "assistant", content: assistantContent }];
          });
        },
        onDone: () => setIsLoading(false),
        onError: (err) => {
          toast({ title: "Error", description: err, variant: "destructive" });
          setIsLoading(false);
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

  const handleNewChat = () => {
    setMessages([]);
    setActiveConvId(null);
    stopSpeaking();
  };

  const handleDeleteConv = (id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (activeConvId === id) handleNewChat();
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
        toast({ title: "Not supported", description: "Speech recognition is not available.", variant: "destructive" });
        return;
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
    }
  };

  const handleSpeak = (text: string) => { isSpeaking() ? stopSpeaking() : speak(text); };

  const handleAutoDebug = (code: string) => {
    setInput(`Please debug this code and fix any issues:\n\n${code}`);
    setActiveMode("codex");
    setCodeCanvasContent(null);
    textareaRef.current?.focus();
  };

  const showCanvas = codeCanvasContent !== null || writingCanvasContent !== null;

  return (
    <div className="flex h-dvh bg-background">
      <ChatSidebar
        conversations={conversations}
        activeId={activeConvId}
        onSelect={setActiveConvId}
        onNew={handleNewChat}
        onDelete={handleDeleteConv}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className={cn("flex-1 flex flex-col min-w-0", showCanvas && "hidden md:flex")}>
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu className="h-4 w-4" />
            </Button>
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center glow-border">
              <span className="text-primary-foreground font-bold text-sm">M</span>
            </div>
            <h1 className="text-lg font-semibold font-['Space_Grotesk']">MahmudGPT</h1>
          </div>
          <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-8 w-8">
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </header>

        {/* Mode selector */}
        <div className="px-4 py-2 border-b border-border bg-card/50 backdrop-blur-sm">
          <ModeSelector activeMode={activeMode} onModeChange={setActiveMode} />
        </div>

        {/* Messages */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto message-list">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-6">
              <div className="h-20 w-20 rounded-2xl bg-primary/10 flex items-center justify-center glow-border shimmer-bg">
                <span className="text-4xl font-bold text-primary font-['Space_Grotesk']">M</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2 font-['Space_Grotesk']">How can I help you today?</h2>
                <p className="text-muted-foreground text-sm max-w-md">
                  Choose a mode above and ask me anything — coding, research, analysis, creative writing, or image generation.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 max-w-md w-full">
                {[
                  "Write a Python web scraper",
                  "Explain quantum computing",
                  "Generate a sunset image",
                  "Analyze pros & cons of React vs Vue",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                    className="text-left text-xs p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-accent/50 transition-all text-muted-foreground hover:text-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {messages.map(msg => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onSpeak={handleSpeak}
                  onOpenCodeCanvas={setCodeCanvasContent}
                  onOpenWritingCanvas={setWritingCanvasContent}
                />
              ))}
              {isLoading && !messages.find(m => m.role === "assistant" && m.id === messages[messages.length - 1]?.id) && (
                <div className="px-4 py-6 flex justify-center">
                  <div className="typing-indicator"><span /><span /><span /></div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {showScrollBtn && (
          <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10">
            <Button variant="secondary" size="icon" className="rounded-full shadow-lg h-8 w-8" onClick={scrollToBottom}>
              <ArrowDown className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Input */}
        <div className="border-t border-border bg-card/80 backdrop-blur-sm p-3 md:p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-end gap-2 bg-accent/50 rounded-2xl border border-border px-3 py-2 glow-border">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Message MahmudGPT (${activeMode} mode)...`}
                rows={1}
                className="flex-1 bg-transparent border-none outline-none resize-none text-sm md:text-base py-1.5 placeholder:text-muted-foreground max-h-[200px]"
              />
              <div className="flex items-center gap-1 pb-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("h-8 w-8 rounded-full", isListening && "text-destructive bg-destructive/10")}
                  onClick={toggleListening}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
                <Button
                  size="icon"
                  className="h-8 w-8 rounded-full"
                  onClick={send}
                  disabled={!input.trim() || isLoading}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              MahmudGPT can make mistakes. Consider checking important information.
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
        />
      )}
      {writingCanvasContent !== null && (
        <WritingCanvas
          initialContent={writingCanvasContent}
          onClose={() => setWritingCanvasContent(null)}
        />
      )}
    </div>
  );
};

export default ModernChat;
