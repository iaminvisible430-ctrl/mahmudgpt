import React, { useState, useRef, useCallback, useEffect } from "react";
import { Camera, CameraOff, Monitor, MonitorOff, Phone, PhoneOff, Volume2, Settings2, SwitchCamera, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { streamChat, speakWithElevenLabs, type ChatMessage } from "@/services/chatService";
import { speak } from "@/services/ttsService";
import MarkdownRenderer from "./MarkdownRenderer";

const VOICES = [
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah" },
  { id: "CwhRBWXzGAHq8TQ4Fs17", name: "Roger" },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam" },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  voiceId: string;
}

type LiveModeType = "camera" | "screen" | "voice";

interface LiveMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const LiveMode: React.FC<Props> = ({ isOpen, onClose, voiceId }) => {
  const [mode, setMode] = useState<LiveModeType>("voice");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [selectedVoice, setSelectedVoice] = useState(voiceId);
  const [showSettings, setShowSettings] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [liveMessages, setLiveMessages] = useState<LiveMessage[]>([]);
  const [showTranscript, setShowTranscript] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageContainerRef = useRef<HTMLDivElement>(null);

  // Scroll lock: only auto-scroll if user is near bottom
  const scrollToBottom = useCallback(() => {
    const container = messageContainerRef.current;
    if (!container) return;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
    if (isNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  useEffect(() => { scrollToBottom(); }, [liveMessages, scrollToBottom]);

  // Camera
  const startCamera = useCallback(async () => {
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
      setMode("camera");
    } catch (err) { console.error("Camera error:", err); }
  }, [facingMode]);

  const startScreenShare = useCallback(async () => {
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
      stream.getVideoTracks()[0].onended = () => setMode("voice");
      setMode("screen");
    } catch (err) { console.error("Screen share error:", err); }
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const switchToVoice = useCallback(() => { stopStream(); setMode("voice"); }, [stopStream]);

  const captureFrame = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    const canvas = canvasRef.current;
    canvas.width = 640; canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoRef.current, 0, 0, 640, 480);
    return canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
  }, []);

  // Handle user message with parallel rendering
  const handleUserMessage = useCallback(async (text: string) => {
    if (isProcessing) return;
    setIsProcessing(true);

    const userMsg: LiveMessage = { id: crypto.randomUUID(), role: "user", content: text, timestamp: new Date() };
    setLiveMessages(prev => [...prev, userMsg]);

    const fileData: { name: string; type: string; base64: string }[] = [];
    if (mode !== "voice") {
      const frame = captureFrame();
      if (frame) fileData.push({ name: "live-frame.jpg", type: "image/jpeg", base64: frame });
    }

    const newHistory: ChatMessage[] = [...chatHistory, { role: "user", content: text }];
    const assistantId = crypto.randomUUID();
    let response = "";

    // Create assistant message immediately for progressive rendering
    setLiveMessages(prev => [...prev, { id: assistantId, role: "assistant", content: "", timestamp: new Date() }]);

    try {
      await streamChat({
        messages: newHistory,
        mode: "live",
        fileData: fileData.length > 0 ? fileData : undefined,
        onDelta: (chunk) => {
          response += chunk;
          // Progressive render: update in place
          setLiveMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: response } : m));
        },
        onDone: async () => {
          setIsProcessing(false);
          setChatHistory([...newHistory, { role: "assistant", content: response }]);
          // Low-latency speech: start speaking immediately
          setIsSpeaking(true);
          try {
            await speakWithElevenLabs(response.slice(0, 2000), selectedVoice);
          } catch {
            speak(response);
          }
          setIsSpeaking(false);
        },
        onError: (err) => {
          setIsProcessing(false);
          setLiveMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: "Sorry, an error occurred: " + err } : m));
        },
      });
    } catch {
      setIsProcessing(false);
    }
  }, [chatHistory, mode, captureFrame, selectedVoice, isProcessing]);

  // Speech recognition
  const startListening = useCallback(() => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (e) => {
      let interim = "";
      let final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      if (final) { setTranscript(final); handleUserMessage(final); }
      else setTranscript(interim);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => {
      if (isListening) { try { recognition.start(); } catch {} }
    };

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  }, [isListening, handleUserMessage]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  const toggleCamera = useCallback(() => {
    setFacingMode(prev => prev === "user" ? "environment" : "user");
  }, []);

  useEffect(() => { if (mode === "camera" && isOpen) startCamera(); }, [facingMode]);
  useEffect(() => { return () => { stopStream(); stopListening(); }; }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/98 backdrop-blur-xl flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/20">
        <div className="flex items-center gap-2">
          <div className={cn("h-2 w-2 rounded-full", isListening ? "bg-green-500 animate-pulse" : isProcessing ? "bg-primary animate-pulse" : "bg-muted-foreground/30")} />
          <h3 className="text-sm font-semibold font-['Space_Grotesk'] gradient-text">Live Mode</h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/50 text-muted-foreground capitalize">{mode}</span>
          {isProcessing && (
            <span className="text-[10px] px-2 py-0.5 rounded-full energy-flow text-primary font-medium">Analyzing...</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowSettings(!showSettings)}>
            <Settings2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive" onClick={() => { stopStream(); stopListening(); onClose(); }}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Video / Voice Visualizer */}
        <div className="flex flex-col items-center justify-center p-4 lg:w-1/2">
          {mode !== "voice" ? (
            <div className="relative w-full max-w-lg rounded-2xl overflow-hidden border border-border/30 bg-black">
              <video ref={videoRef} className="w-full aspect-video object-cover" playsInline muted autoPlay />
              {mode === "camera" && (
                <button onClick={toggleCamera} className="absolute bottom-3 right-3 p-2 rounded-full bg-background/60 backdrop-blur-sm hover:bg-background/80 transition-all">
                  <SwitchCamera className="h-4 w-4" />
                </button>
              )}
              {isProcessing && (
                <div className="absolute top-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 backdrop-blur-sm border border-primary/30">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-[10px] text-primary font-medium">Vision Active</span>
                </div>
              )}
            </div>
          ) : (
            <div className={cn("relative h-32 w-32 rounded-full flex items-center justify-center", isListening && "voice-pulse")}>
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" style={{ animationDuration: "2s" }} />
              <div className="absolute inset-2 rounded-full bg-primary/30" />
              <div className={cn(
                "relative h-20 w-20 rounded-full flex items-center justify-center glow-border transition-all",
                isSpeaking ? "bg-green-500" : isProcessing ? "bg-primary animate-pulse" : "bg-primary"
              )}>
                <Volume2 className="h-8 w-8 text-primary-foreground" />
              </div>
            </div>
          )}

          {/* Status */}
          <p className="text-sm font-semibold mt-4">
            {isProcessing ? "🧠 Thinking..." : isSpeaking ? "🔊 Speaking..." : isListening ? "🎤 Listening..." : "Tap mic to start"}
          </p>
          {transcript && <p className="text-xs text-muted-foreground mt-1 max-w-md text-center">"{transcript}"</p>}

          {/* Controls */}
          <div className="flex items-center gap-3 mt-6">
            <Button variant="outline" size="icon" className={cn("rounded-full h-12 w-12", mode === "camera" && "border-primary bg-primary/10 text-primary")} onClick={mode === "camera" ? switchToVoice : startCamera}>
              {mode === "camera" ? <CameraOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
            </Button>
            <Button size="lg" className={cn("rounded-full h-16 w-16", isListening ? "bg-destructive hover:bg-destructive/90" : "shiny-button")} onClick={isListening ? stopListening : startListening}>
              {isListening ? <PhoneOff className="h-7 w-7" /> : <Phone className="h-7 w-7" />}
            </Button>
            <Button variant="outline" size="icon" className={cn("rounded-full h-12 w-12", mode === "screen" && "border-primary bg-primary/10 text-primary")} onClick={mode === "screen" ? switchToVoice : startScreenShare}>
              {mode === "screen" ? <MonitorOff className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Right: Live Transcript / Chat */}
        <div className="flex-1 flex flex-col border-t lg:border-t-0 lg:border-l border-border/20">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border/10">
            <span className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-wider">Conversation</span>
            <button onClick={() => setShowTranscript(!showTranscript)} className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground">
              <ChevronDown className={cn("h-3 w-3 transition-transform", !showTranscript && "-rotate-90")} />
            </button>
          </div>

          {showTranscript && (
            <div ref={messageContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 message-list">
              {liveMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground/30">
                  <Volume2 className="h-8 w-8 mb-2 opacity-30" />
                  <p className="text-sm">Start speaking to see the conversation</p>
                  <p className="text-xs mt-1">AI responses render in real-time</p>
                </div>
              ) : (
                liveMessages.map(msg => (
                  <div key={msg.id} className={cn("max-w-[90%] animate-fade-in", msg.role === "user" ? "ml-auto" : "mr-auto")}>
                    <p className="text-[9px] text-muted-foreground/40 mb-1">{msg.role === "user" ? "You" : "MahmudGPT"}</p>
                    {msg.role === "user" ? (
                      <div className="glass-panel rounded-2xl rounded-tr-md px-3 py-2 text-sm">{msg.content}</div>
                    ) : (
                      <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                        <MarkdownRenderer content={msg.content} />
                        {isProcessing && msg === liveMessages[liveMessages.length - 1] && <span className="typing-cursor" />}
                      </div>
                    )}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Voice settings */}
      {showSettings && (
        <div className="absolute top-14 right-4 bg-card border border-border rounded-xl p-4 w-72 space-y-3 animate-scale-in z-50 shadow-2xl">
          <h4 className="text-sm font-semibold">Voice Settings</h4>
          <div className="grid grid-cols-2 gap-2">
            {VOICES.map(v => (
              <button key={v.id} onClick={() => setSelectedVoice(v.id)} className={cn("px-3 py-2 rounded-lg text-xs border transition-all spring-button", selectedVoice === v.id ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50")}>
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default LiveMode;
