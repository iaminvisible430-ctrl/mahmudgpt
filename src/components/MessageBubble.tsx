import React, { useState, useEffect, useRef } from "react";
import { Copy, Check, Volume2, User, Code, Pencil, Download, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import MarkdownRenderer from "./chat/MarkdownRenderer";
import ImageDisplay from "./chat/ImageDisplay";
import ThinkingBlock from "./chat/ThinkingBlock";
import mahmudProfile from "@/assets/mahmud-profile.jpg";

interface Props {
  message: {
    id: string;
    role: "user" | "assistant";
    content: string;
    imageUrl?: string;
    thinking?: string;
    isStreaming?: boolean;
    files?: { name: string; type: string; previewUrl?: string }[];
  };
  onSpeak?: (text: string) => void;
  onOpenCodeCanvas?: (content: string) => void;
  onOpenWritingCanvas?: (content: string) => void;
  onDownloadReport?: (content: string) => void;
}

const MessageBubble: React.FC<Props> = ({ message, onSpeak, onOpenCodeCanvas, onOpenWritingCanvas, onDownloadReport }) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [displayedContent, setDisplayedContent] = useState("");
  const contentRef = useRef(message.content);
  const isDeveloperProfile = message.content.includes("[DEVELOPER_PROFILE_START]");

  useEffect(() => {
    if (isUser) { setDisplayedContent(message.content); return; }
    const cleanContent = message.content.replace(/\[DEVELOPER_PROFILE_START\]|\[DEVELOPER_PROFILE_END\]/g, "");
    if (message.isStreaming) {
      setDisplayedContent(cleanContent);
    } else if (contentRef.current !== message.content) {
      contentRef.current = message.content;
      setDisplayedContent(cleanContent);
    }
  }, [message.content, message.isStreaming, isUser]);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasCode = /```[\s\S]+```/.test(message.content);

  return (
    <div className={cn(
      "message-container group px-2.5 sm:px-4 py-3 sm:py-5 transition-colors",
      isUser ? "bg-[hsl(var(--chat-user-bg))]" : "bg-[hsl(var(--chat-assistant-bg))]"
    )}>
      <div className="flex gap-2 sm:gap-3 max-w-3xl mx-auto">
        {/* Avatar */}
        <div className={cn(
          "h-6 w-6 sm:h-7 sm:w-7 rounded-lg sm:rounded-xl flex-shrink-0 flex items-center justify-center mt-0.5 transition-all",
          isUser
            ? "bg-gradient-to-br from-primary/80 to-primary/40"
            : "bg-gradient-to-br from-primary to-primary/60",
          !isUser && message.isStreaming && "animate-pulse"
        )}>
          {isUser ? (
            <User className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-primary-foreground" />
          ) : (
            <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-primary-foreground" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[10px] sm:text-[11px] font-semibold mb-1 sm:mb-1.5 text-muted-foreground">
            {isUser ? "You" : <span className="gradient-text">MahmudGPT</span>}
            {!isUser && message.isStreaming && <span className="ml-2 streaming-dot">●</span>}
          </p>

          {message.files && message.files.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5 mb-1.5 sm:mb-2">
              {message.files.map((f, i) => (
                <div key={i} className="flex items-center gap-1 bg-accent/30 rounded-lg px-1.5 sm:px-2 py-0.5 sm:py-1 text-[9px] sm:text-[11px] border border-border/30">
                  {f.previewUrl ? <img src={f.previewUrl} alt="" className="h-4 w-4 sm:h-5 sm:w-5 rounded object-cover" /> : null}
                  <span className="truncate max-w-[80px] sm:max-w-[100px]">{f.name}</span>
                </div>
              ))}
            </div>
          )}

          {!isUser && message.thinking && (
            <ThinkingBlock thinking={message.thinking} isStreaming={message.isStreaming} />
          )}

          {isDeveloperProfile && !isUser && (
            <div className="flex flex-col items-center gap-4 my-4">
              <img src={mahmudProfile} alt="Tasnim Mahmud" className="h-32 w-32 sm:h-40 sm:w-40 rounded-full ring-2 ring-primary/50 object-cover animate-hero-glow" />
            </div>
          )}

          {message.imageUrl && <ImageDisplay imageUrl={message.imageUrl} prompt={message.content} />}

          {isUser ? (
            <p className="text-[13px] sm:text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className={cn(
              "prose prose-sm dark:prose-invert max-w-none text-[13px] sm:text-sm leading-relaxed",
              message.isStreaming && "streaming-content"
            )}>
              <MarkdownRenderer content={displayedContent} />
              {message.isStreaming && <span className="typing-cursor" />}
            </div>
          )}

          {!isUser && message.content && !message.isStreaming && (
            <div className="flex items-center gap-0.5 mt-2 sm:mt-2.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              {[
                { onClick: handleCopy, icon: copied ? Check : Copy, title: "Copy", show: true },
                { onClick: () => onSpeak?.(message.content), icon: Volume2, title: "Read aloud", show: !!onSpeak },
                { onClick: () => onOpenCodeCanvas?.(message.content), icon: Code, title: "Code Canvas", show: hasCode && !!onOpenCodeCanvas },
                { onClick: () => onOpenWritingCanvas?.(message.content), icon: Pencil, title: "Writing Canvas", show: !!onOpenWritingCanvas },
                { onClick: () => onDownloadReport?.(message.content), icon: Download, title: "Download Report", show: !!onDownloadReport },
              ].filter(a => a.show).map((action, i) => (
                <button
                  key={i}
                  onClick={action.onClick}
                  className="p-1 sm:p-1.5 rounded-lg hover:bg-accent/50 text-muted-foreground hover:text-foreground transition-all active:scale-95"
                  title={action.title}
                >
                  <action.icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
