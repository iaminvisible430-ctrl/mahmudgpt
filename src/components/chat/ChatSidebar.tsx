import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Images, MessageSquare, Trash2, PanelLeftClose, LogIn, LogOut, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export interface Conversation { id: string; title: string; createdAt: Date }

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  [key: string]: unknown;
}

const row = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d9825b]";

export default function ChatSidebar({ conversations, activeId, onSelect, onNew, onDelete, isOpen, onClose, onUpgrade }: Props) {
  const [view, setView] = useState<"chats" | "search" | "library">("chats");
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [images, setImages] = useState<{ id: string; image_url: string | null }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_, s) => setEmail(s?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setImages([]); setError("");
    if (view !== "library" || !email) return;
    supabase.from("messages").select("id,image_url").not("image_url", "is", null)
      .order("created_at", { ascending: false }).limit(30)
      .then(({ data, error }) => { if (error) setError("Couldn’t load your library. Try again."); else setImages(data ?? []); });
  }, [view, email]);

  if (!isOpen) return null;

  const closeOnPhone = () => { if (window.innerWidth < 768) onClose(); };
  const list = view === "search" ? conversations.filter(c => c.title.toLowerCase().includes(query.toLowerCase())) : conversations;

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} />
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-[#202123] p-2 text-[#ecebe8] md:static" style={{ paddingTop: "max(8px, env(safe-area-inset-top))", paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center justify-between px-2.5 py-2">
          <span className="font-['DM_Serif_Display'] text-xl">Air Nexus</span>
          <button onClick={onClose} aria-label="Close sidebar" className="rounded-lg p-1.5 hover:bg-white/5"><PanelLeftClose className="h-4 w-4" /></button>
        </div>
        <button className={row} onClick={() => { onNew(); setView("chats"); closeOnPhone(); }}><Plus className="h-4 w-4" />New chat</button>
        <button className={row} onClick={() => setView("search")}><Search className="h-4 w-4" />Search</button>
        <button className={row} onClick={() => setView("chats")}><MessageSquare className="h-4 w-4" />Chats</button>
        <button className={row} onClick={() => setView("library")}><Images className="h-4 w-4" />Image library</button>

        {view === "search" && (
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search chats" aria-label="Search chats" className="mt-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm outline-none" />
        )}

        <div className="mt-3 flex-1 overflow-y-auto">
          {!email && <p className="px-2.5 text-xs text-white/50">Sign in to save chats and images.</p>}
          {error && <p className="px-2.5 text-xs text-red-300">{error}</p>}
          {view === "library" ? (
            <div className="grid grid-cols-2 gap-2 px-1">
              {images.map(i => <a key={i.id} href={i.image_url!} target="_blank" rel="noreferrer"><img src={i.image_url!} alt="Generated image" className="aspect-square w-full rounded-lg object-cover" /></a>)}
              {email && !images.length && !error && <p className="col-span-2 text-xs text-white/50">Images you generate appear here.</p>}
            </div>
          ) : list.map(c => (
            <div key={c.id} className={`group flex items-center rounded-lg ${c.id === activeId ? "bg-white/10" : ""}`}>
              <button className={`${row} min-w-0 flex-1`} onClick={() => { onSelect(c.id); closeOnPhone(); }}><span className="truncate">{c.title}</span></button>
              <button aria-label={`Delete ${c.title}`} className="p-2 opacity-60 md:opacity-0 md:group-hover:opacity-60 md:focus:opacity-100" onClick={() => { if (window.confirm("Delete this chat?")) onDelete(c.id); }}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 pt-2">
          <button className={row} onClick={onUpgrade}><Sparkles className="h-4 w-4" />Plans</button>
          {email ? (
            <button className={row} onClick={() => supabase.auth.signOut()}><LogOut className="h-4 w-4" /><span className="truncate">Sign out {email}</span></button>
          ) : (
            <Link className={row} to="/auth"><LogIn className="h-4 w-4" />Sign in</Link>
          )}
        </div>
      </aside>
    </>
  );
}
