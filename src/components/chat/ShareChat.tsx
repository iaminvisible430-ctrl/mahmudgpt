import React, { useState } from "react";
import { Share2, Copy, Check, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Props {
  conversationId: string | null;
}

const ShareChat: React.FC<Props> = ({ conversationId }) => {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleShare = async () => {
    if (!conversationId) {
      toast({ title: "No conversation", description: "Start a chat first to share it.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      // Check existing share
      const { data: existing } = await supabase
        .from("shared_chats")
        .select("public_token")
        .eq("conversation_id", conversationId)
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (existing) {
        const url = `${window.location.origin}/shared/${existing.public_token}`;
        setShareUrl(url);
      } else {
        const { data, error } = await supabase
          .from("shared_chats")
          .insert({ conversation_id: conversationId, user_id: session.user.id })
          .select("public_token")
          .single();

        if (error) throw error;
        const url = `${window.location.origin}/shared/${data.public_token}`;
        setShareUrl(url);
      }
    } catch (e: any) {
      toast({ title: "Share failed", description: e.message, variant: "destructive" });
    }
    setLoading(false);
  };

  const handleCopy = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Link copied!", description: "Share this link with anyone." });
    }
  };

  if (shareUrl) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl glass-panel text-[10px] font-medium hover:bg-accent/30 transition-all"
        >
          {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
          <span className="max-w-[120px] truncate">{shareUrl}</span>
        </button>
      </div>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 rounded-xl hover:bg-accent/30"
      onClick={handleShare}
      disabled={loading || !conversationId}
      title="Share Chat"
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
    </Button>
  );
};

export default ShareChat;
