import React, { useState, useEffect, useRef } from "react";
import { Copy, Check, Volume2, User, Bot, Code, Pencil, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import MarkdownRenderer from "./chat/MarkdownRenderer";
import ImageDisplay from "./chat/ImageDisplay";
import ThinkingBlock from "./chat/ThinkingBlock";
import mahmudProfile from "@/assets/mahmud-profile.jpg";
import type { ChatMessage } from "@/services/chatService";

interface Props {
  message: ChatMessage & {
    id: string;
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
      "message-container group px-3 sm:px-4 py-4 sm:py-5 transition-colors",
      isUser ? "bg-[hsl(var(--chat-user-bg))]" : "bg-[hsl(var(--chat-assistant-bg))]"
    )}>
      <div className="flex gap-2.5 max-w-3xl mx-auto">
        <div className={cn(
          "h-6 w-6 sm:h-7 sm:w-7 rounded-lg flex-shrink-0 flex items-center justify-center mt-0.5",
          isUser ? "bg-primary" : "bg-primary/80",
          !isUser && message.isStreaming && "animate-pulse"
        )}>
          {isUser ? <User className="h-3.5 w-3.5 text-primary-foreground" /> : <Bot className="h-3.5 w-3.5 text-primary-foreground" />}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold mb-1 text-muted-foreground">
            {isUser ? "You" : "MahmudGPT"}
            {!isUser && message.isStreaming && <span className="ml-2 streaming-dot">●</span>}
          </p>

          {message.files && message.files.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {message.files.map((f, i) => (
                <div key={i} className="flex items-center gap-1 bg-accent/50 rounded-lg px-2 py-1 text-[11px] border border-border">
                  {f.previewUrl ? <img src={f.previewUrl} alt="" className="h-5 w-5 rounded object-cover" /> : null}
                  <span className="truncate max-w-[100px]">{f.name}</span>
                </div>
              ))}
            </div>
          )}

          {!isUser && message.thinking && (
            <ThinkingBlock thinking={message.thinking} isStreaming={message.isStreaming} />
          )}

          {isDeveloperProfile && !isUser && (
            <div className="flex flex-col items-center gap-4 my-4">
              <img src={mahmudProfile} alt="Tasnim Mahmud" className="h-40 w-40 rounded-full ring-2 ring-primary/50 object-cover" />
            </div>
          )}

          {message.imageUrl && <ImageDisplay imageUrl={message.imageUrl} prompt={message.content} />}

          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className={cn(
              "prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed",
              message.isStreaming && "streaming-content"
            )}>
              <MarkdownRenderer content={displayedContent} />
              {message.isStreaming && <span className="typing-cursor" />}
            </div>
          )}

          {!isUser && message.content && !message.isStreaming && (
            <div className="flex items-center gap-0.5 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={handleCopy} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title="Copy">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              {onSpeak && (
                <button onClick={() => onSpeak(message.content)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title="Read aloud">
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              )}
              {hasCode && onOpenCodeCanvas && (
                <button onClick={() => onOpenCodeCanvas(message.content)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title="Open in Code Canvas">
                  <Code className="h-3.5 w-3.5" />
                </button>
              )}
              {onOpenWritingCanvas && (
                <button onClick={() => onOpenWritingCanvas(message.content)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title="Open in Writing Canvas">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onDownloadReport && (
                <button onClick={() => onDownloadReport(message.content)} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title="Download Report">
                  <Download className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
