import React, { useState } from "react";
import { Copy, Check, Volume2, User, Bot } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import type { ChatMessage } from "@/services/chatService";

interface Props {
  message: ChatMessage & { id: string };
  onSpeak?: (text: string) => void;
}

const MessageBubble: React.FC<Props> = ({ message, onSpeak }) => {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn("message-container group px-4 py-5 md:py-6", isUser ? "bg-[hsl(var(--chat-user-bg))]" : "bg-[hsl(var(--chat-assistant-bg))]")}>
      <div className="flex gap-3 max-w-3xl mx-auto">
        {/* Avatar */}
        <div className={cn(
          "h-7 w-7 rounded-lg flex-shrink-0 flex items-center justify-center mt-0.5",
          isUser ? "bg-primary" : "bg-primary/80"
        )}>
          {isUser
            ? <User className="h-4 w-4 text-primary-foreground" />
            : <Bot className="h-4 w-4 text-white" />
          }
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold mb-1.5 text-muted-foreground">
            {isUser ? "You" : "MahmudGPT"}
          </p>
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm leading-relaxed">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}

          {/* Actions (visible on hover) */}
          {!isUser && message.content && (
            <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                title="Copy"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              {onSpeak && (
                <button
                  onClick={() => onSpeak(message.content)}
                  className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                  title="Read aloud"
                >
                  <Volume2 className="h-3.5 w-3.5" />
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
