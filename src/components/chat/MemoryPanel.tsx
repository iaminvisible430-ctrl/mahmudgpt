import React, { useState, useEffect } from "react";
import { Brain, Clock, Trash2, ChevronDown, Plus, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface MemoryEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  created_at: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  project: "bg-blue-500/10 text-blue-400",
  preference: "bg-purple-500/10 text-purple-400",
  learning: "bg-green-500/10 text-green-400",
  general: "bg-orange-500/10 text-orange-400",
};

const MemoryPanel: React.FC = () => {
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchMemories = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }

    const { data } = await supabase
      .from("user_memory")
      .select("id, category, title, content, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (data) setMemories(data);
    setLoading(false);
  };

  useEffect(() => {
    if (expanded && memories.length === 0) fetchMemories();
  }, [expanded]);

  const deleteMemory = async (id: string) => {
    await supabase.from("user_memory").delete().eq("id", id);
    setMemories(prev => prev.filter(m => m.id !== id));
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="px-2 mb-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-2 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/40 hover:text-muted-foreground transition-colors"
      >
        <Brain className="h-3 w-3" />
        <span className="flex-1 text-left">AI Memory</span>
        <span className="text-primary/40 normal-case text-[8px]">{memories.length}</span>
        <ChevronDown className={cn("h-3 w-3 transition-transform", !expanded && "-rotate-90")} />
      </button>

      {expanded && (
        <div className="space-y-1 mt-1 animate-fade-in max-h-[200px] overflow-y-auto no-scrollbar">
          {loading ? (
            <p className="text-[10px] text-muted-foreground/30 text-center py-4">Loading memories...</p>
          ) : memories.length === 0 ? (
            <div className="text-center py-4">
              <Brain className="h-6 w-6 mx-auto text-muted-foreground/20 mb-1" />
              <p className="text-[10px] text-muted-foreground/30">No memories yet</p>
              <p className="text-[9px] text-muted-foreground/20">AI will remember important context</p>
            </div>
          ) : (
            memories.map(mem => (
              <div
                key={mem.id}
                className="group flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-accent/20 transition-all"
              >
                <div className={cn("px-1.5 py-0.5 rounded text-[8px] font-semibold mt-0.5 flex-shrink-0", CATEGORY_COLORS[mem.category] || CATEGORY_COLORS.general)}>
                  {mem.category}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-medium truncate">{mem.title || mem.content.slice(0, 40)}</p>
                  <p className="text-[9px] text-muted-foreground/40 flex items-center gap-1">
                    <Clock className="h-2 w-2" />
                    {formatDate(mem.created_at)}
                  </p>
                </div>
                <button
                  onClick={() => deleteMemory(mem.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-destructive/10 hover:text-destructive transition-all"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default MemoryPanel;
