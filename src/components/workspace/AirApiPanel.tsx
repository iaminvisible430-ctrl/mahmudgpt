import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Copy, Key, Trash2, Plus, Loader2, Zap, X, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  is_active: boolean;
  request_count: number;
  last_used_at: string | null;
  created_at: string;
  revoked_at: string | null;
}

const FN_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

interface Props { open: boolean; onClose: () => void; }

const AirApiPanel: React.FC<Props> = ({ open, onClose }) => {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [revealed, setRevealed] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const { toast } = useToast();

  const headers = async () => {
    const { data } = await supabase.auth.getSession();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token}`,
    };
  };

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${FN_BASE}/airapi-keys`, { headers: await headers() });
      const j = await r.json();
      setKeys(j.keys || []);
    } catch (e) { toast({ title: "Failed to load keys", variant: "destructive" }); }
    setLoading(false);
  };

  useEffect(() => { if (open) load(); }, [open]);

  const createKey = async () => {
    setCreating(true);
    try {
      const r = await fetch(`${FN_BASE}/airapi-keys`, {
        method: "POST", headers: await headers(),
        body: JSON.stringify({ name: name || "Default key" }),
      });
      const j = await r.json();
      if (j.key) {
        setRevealed(j.key);
        setName("");
        load();
      } else { toast({ title: j.error || "Failed", variant: "destructive" }); }
    } finally { setCreating(false); }
  };

  const deleteKey = async (id: string) => {
    if (!confirm("Revoke this key permanently?")) return;
    await fetch(`${FN_BASE}/airapi-keys?id=${id}`, { method: "DELETE", headers: await headers() });
    load();
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied" });
  };

  const testEndpoint = async () => {
    if (!revealed) return;
    setTestStatus("⏳ Sending test signal…");
    try {
      const r = await fetch(`${FN_BASE}/airapi`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${revealed}` },
        body: JSON.stringify({ action: "chat", messages: [{ role: "user", content: "Reply with the single word: OK" }] }),
      });
      const j = await r.json();
      const reply = j?.choices?.[0]?.message?.content || JSON.stringify(j).slice(0, 120);
      setTestStatus(`✅ ${r.status} — ${reply}`);
    } catch (e: any) {
      setTestStatus(`❌ ${e.message}`);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="liquid-glass relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border bg-background/95 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-brand flex items-center justify-center">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold">AirAPI</h2>
              <p className="text-[11px] text-muted-foreground">Programmatic access to AirNexus</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-4 space-y-5">
          <section>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Code2 className="h-3 w-3" /> Endpoint
            </h3>
            <div className="rounded-xl border border-border bg-muted/40 p-3 font-mono text-[11px] sm:text-xs overflow-x-auto">
              <div className="flex items-center justify-between gap-2">
                <code className="break-all">POST {FN_BASE}/airapi</code>
                <Button size="sm" variant="ghost" onClick={() => copy(`${FN_BASE}/airapi`)}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <pre className="mt-2 text-[10px] sm:text-[11px] opacity-80 whitespace-pre-wrap">{`Header: Authorization: Bearer airk_live_...
Body:   { "action":"chat", "messages":[{"role":"user","content":"hi"}] }
Image:  { "action":"image", "prompt":"sunset on mars" }`}</pre>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Create new key</h3>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name (e.g. production-bot)" className="flex-1" />
              <Button onClick={createKey} disabled={creating} className="bg-gradient-brand text-white shrink-0">
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="h-4 w-4 mr-1" />Generate</>}
              </Button>
            </div>
          </section>

          {revealed && (
            <section className="rounded-xl border-2 border-primary/40 bg-primary/5 p-3 sm:p-4 space-y-2">
              <p className="text-xs font-semibold text-primary">⚠️ Copy now — full key is shown only once</p>
              <div className="flex gap-2 items-center">
                <code className="flex-1 text-[11px] sm:text-xs font-mono break-all bg-background px-2 py-2 rounded">{revealed}</code>
                <Button size="sm" variant="outline" onClick={() => copy(revealed)}><Copy className="h-3 w-3" /></Button>
              </div>
              <div className="flex gap-2 pt-1">
                <Button size="sm" onClick={testEndpoint} className="bg-gradient-brand text-white">
                  <Zap className="h-3 w-3 mr-1" /> Send test signal
                </Button>
                <Button size="sm" variant="ghost" onClick={() => { setRevealed(null); setTestStatus(null); }}>Done</Button>
              </div>
              {testStatus && <p className="text-[11px] font-mono pt-1">{testStatus}</p>}
            </section>
          )}

          <section>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Key className="h-3 w-3" /> Your keys ({keys.length})
            </h3>
            {loading ? (
              <div className="flex items-center justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : keys.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No keys yet. Generate one above.</p>
            ) : (
              <div className="space-y-2">
                {keys.map(k => (
                  <div key={k.id} className={cn("rounded-xl border border-border p-3 flex items-center justify-between gap-2", !k.is_active && "opacity-50")}>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm truncate">{k.name}</div>
                      <code className="text-[10px] sm:text-[11px] font-mono text-muted-foreground break-all">{k.key_prefix}</code>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {k.request_count} calls · {k.last_used_at ? `last ${new Date(k.last_used_at).toLocaleDateString()}` : "never used"}
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => deleteKey(k.id)} className="shrink-0 text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default AirApiPanel;
