import React from "react";
import { Plus, MessageSquare, Trash2, X, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Conversation {
  id: string;
  title: string;
  createdAt: Date;
}

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onUpgrade?: () => void;
}

const ChatSidebar: React.FC<Props> = ({ conversations, activeId, onSelect, onNew, onDelete, isOpen, onClose, onUpgrade }) => {
  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-40 md:hidden" onClick={onClose} />}

      <aside className={cn(
        "fixed md:relative z-50 md:z-auto h-full w-[260px] sm:w-64 glass-panel-strong flex flex-col border-r border-border/20 transition-transform duration-300",
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0 md:w-0 md:border-0 md:overflow-hidden"
      )}>
        {/* Sidebar Header */}
        <div className="p-2.5 sm:p-3 flex items-center justify-between border-b border-border/20">
          <Button
            variant="ghost" size="sm"
            className="flex-1 justify-start gap-2 hover:bg-primary/10 transition-all text-xs sm:text-sm"
            onClick={onNew}
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" /> New Chat
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8 md:hidden hover:bg-primary/10" onClick={onClose}>
            <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto px-1.5 sm:px-2 py-2 space-y-0.5">
          {conversations.length === 0 && (
            <div className="flex flex-col items-center justify-center py-10 sm:py-12 text-center">
              <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-primary/10 flex items-center justify-center mb-2 sm:mb-3">
                <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 text-primary/50" />
              </div>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground/50">No conversations yet</p>
            </div>
          )}
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={cn("conversation-item group flex items-center gap-1.5 sm:gap-2 premium-card text-[11px] sm:text-sm", activeId === conv.id && "active")}
              onClick={() => onSelect(conv.id)}
            >
              <MessageSquare className="h-3 w-3 sm:h-3.5 sm:w-3.5 flex-shrink-0 text-primary/50" />
              <span className="flex-1 truncate">{conv.title}</span>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(conv.id); }}
                className="opacity-0 group-hover:opacity-100 p-0.5 sm:p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-all"
              >
                <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Sidebar Footer */}
        <div className="p-2.5 sm:p-3 border-t border-border/20 space-y-2">
          {onUpgrade && (
            <button
              onClick={onUpgrade}
              className="w-full flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-semibold shiny-button text-primary-foreground animate-upgrade-glow"
            >
              <Crown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Upgrade to Pro
            </button>
          )}
          <div className="flex items-center justify-center gap-1.5">
            <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-primary/40" />
            <p className="text-[8px] sm:text-[10px] text-muted-foreground/50">MahmudGPT v2.0</p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default ChatSidebar;
