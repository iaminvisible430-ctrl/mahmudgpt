import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Plus, Mic, MicOff, Volume2, VolumeX, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamChat, type ChatMessage as ChatMsg } from "@/services/chatService";
import { speak, stopSpeaking, isSpeaking } from "@/services/ttsService";
import MessageBubble from "./MessageBubble";
import { useToast } from "@/hooks/use-toast";

interface Message extends ChatMsg {
  id: string;
}

const ModernChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // Scroll detection for "scroll to bottom" button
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

    // Reset textarea height
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    let assistantContent = "";
    const assistantId = crypto.randomUUID();

    const chatHistory: ChatMsg[] = [...messages, userMsg].map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      await streamChat({
        messages: chatHistory,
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
      toast({ title: "Error", description: "Failed to get response. Please try again.", variant: "destructive" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    stopSpeaking();
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
        toast({ title: "Not supported", description: "Speech recognition is not available in your browser.", variant: "destructive" });
        return;
      }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SR();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.onresult = (e) => {
        setInput(prev => prev + e.results[0][0].transcript);
        setIsListening(false);
      };
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking()) {
      stopSpeaking();
    } else {
      speak(text);
    }
  };

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">M</span>
          </div>
          <h1 className="text-lg font-semibold">MahmudGPT</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={handleNewChat} title="New chat">
          <Plus className="h-5 w-5" />
        </Button>
      </header>

      {/* Messages */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto message-list">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <span className="text-3xl font-bold text-primary">M</span>
            </div>
            <div>
              <h2 className="text-xl font-semibold mb-1">How can I help you today?</h2>
              <p className="text-muted-foreground text-sm max-w-md">
                Ask me anything — coding, writing, analysis, or just a conversation.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto w-full">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} onSpeak={handleSpeak} />
            ))}
            {isLoading && !messages.find(m => m.role === "assistant" && m.id === messages[messages.length - 1]?.id) && (
              <div className="px-4 py-6">
                <div className="typing-indicator">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom */}
      {showScrollBtn && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-10">
          <Button variant="secondary" size="icon" className="rounded-full shadow-lg h-8 w-8" onClick={scrollToBottom}>
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Input area */}
      <div className="border-t bg-card/80 backdrop-blur-sm p-3 md:p-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-2 bg-accent/50 rounded-2xl border px-3 py-2">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message MahmudGPT..."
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
  );
};

export default ModernChat;
