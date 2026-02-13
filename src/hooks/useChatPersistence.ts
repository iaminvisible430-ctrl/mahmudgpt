import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Conversation } from "@/components/chat/ChatSidebar";

interface DBMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string | null;
  image_url?: string | null;
  files?: any;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  imageUrl?: string;
  isStreaming?: boolean;
  files?: { name: string; type: string; previewUrl?: string }[];
}

export function useChatPersistence() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingConvs, setLoadingConvs] = useState(true);

  // Get user ID
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Load conversations
  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      setLoadingConvs(true);
      const { data } = await supabase
        .from("conversations")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (data) {
        setConversations(data.map(c => ({
          id: c.id,
          title: c.title,
          createdAt: new Date(c.created_at),
        })));
      }
      setLoadingConvs(false);
    };
    load();
  }, [userId]);

  // Load messages when conversation changes
  useEffect(() => {
    if (!activeConvId || !userId) { setMessages([]); return; }
    const load = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", activeConvId)
        .order("created_at", { ascending: true });
      if (data) {
        setMessages((data as DBMessage[]).map(m => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
          thinking: m.thinking ?? undefined,
          imageUrl: m.image_url ?? undefined,
          files: m.files ?? undefined,
        })));
      }
    };
    load();
  }, [activeConvId, userId]);

  const createConversation = useCallback(async (title: string, mode: string) => {
    if (!userId) return null;
    const { data, error } = await supabase
      .from("conversations")
      .insert({ user_id: userId, title: title.slice(0, 60), mode })
      .select()
      .single();
    if (error || !data) return null;
    const conv: Conversation = { id: data.id, title: data.title, createdAt: new Date(data.created_at) };
    setConversations(prev => [conv, ...prev]);
    setActiveConvId(data.id);
    return data.id;
  }, [userId]);

  const addMessage = useCallback(async (
    convId: string,
    msg: Omit<ChatMessage, "id">,
  ) => {
    if (!userId) return null;
    const { data } = await supabase
      .from("messages")
      .insert({
        conversation_id: convId,
        user_id: userId,
        role: msg.role,
        content: msg.content,
        thinking: msg.thinking ?? null,
        image_url: msg.imageUrl ?? null,
        files: msg.files ?? null,
      })
      .select()
      .single();
    // Also update conversation's updated_at
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", convId);
    return data?.id ?? null;
  }, [userId]);

  const deleteConversation = useCallback(async (id: string) => {
    await supabase.from("conversations").delete().eq("id", id);
    setConversations(prev => prev.filter(c => c.id !== id));
    if (activeConvId === id) {
      setActiveConvId(null);
      setMessages([]);
    }
  }, [activeConvId]);

  const newChat = useCallback(() => {
    setActiveConvId(null);
    setMessages([]);
  }, []);

  return {
    conversations, activeConvId, setActiveConvId,
    messages, setMessages,
    createConversation, addMessage, deleteConversation, newChat,
    userId, loadingConvs,
  };
}
