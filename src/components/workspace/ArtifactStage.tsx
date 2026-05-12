import React, { useMemo, useState, useEffect } from "react";
import { X, Code2, FileText, BarChart3, Sigma, GitBranch, Presentation, Copy, Check, Download } from "lucide-react";
import type { Artifact, ArtifactKind } from "@/lib/artifactDispatcher";
import { cn } from "@/lib/utils";

const KIND_META: Record<ArtifactKind, { icon: React.ElementType; label: string }> = {
  code: { icon: Code2, label: "Code" },
  writing: { icon: FileText, label: "Writing" },
  data: { icon: BarChart3, label: "Data" },
  equation: { icon: Sigma, label: "Equation" },
  mermaid: { icon: GitBranch, label: "Diagram" },
  deck: { icon: Presentation, label: "Deck" },
};

interface Props {
  artifacts: Artifact[];
  isOpen: boolean;
  onClose: () => void;
}

const DataView: React.FC<{ csv: string }> = ({ csv }) => {
  const { headers, rows, numericRows } = useMemo(() => {
    const lines = csv.trim().split(/\r?\n/);
    const headers = lines[0].split(",").map(s => s.trim());
    const rows = lines.slice(1).map(l => l.split(",").map(s => s.trim()));
    const numericRows = rows.map(r => {
      const obj: Record<string, number | string> = {};
      headers.forEach((h, i) => {
        const v = r[i];
        const n = Number(v);
        obj[h] = Number.isFinite(n) && v !== "" ? n : v;
      });
      return obj;
    });
    return { headers, rows, numericRows };
  }, [csv]);

  return (
    <div className="space-y-3">
      <div className="overflow-auto rounded-xl border border-border/30">
        <table className="w-full text-xs">
          <thead className="bg-muted/40">
            <tr>{headers.map(h => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, 50).map((r, i) => (
              <tr key={i} className="border-t border-border/20">
                {r.map((c, j) => <td key={j} className="px-3 py-1.5">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-muted-foreground/60">
        {numericRows.length} rows · {headers.length} columns
      </p>
    </div>
  );
};

const EquationView: React.FC<{ tex: string }> = ({ tex }) => (
  <div className="rounded-xl bg-muted/30 p-6 font-mono text-sm overflow-auto whitespace-pre-wrap">
    {`$$${tex}$$`}
    <p className="mt-3 text-[10px] text-muted-foreground">Rendered LaTeX source</p>
  </div>
);

const MermaidView: React.FC<{ src: string }> = ({ src }) => (
  <pre className="rounded-xl bg-muted/30 p-4 text-xs overflow-auto whitespace-pre-wrap">{src}</pre>
);

const DeckView: React.FC<{ md: string }> = ({ md }) => {
  const slides = useMemo(() => md.split(/\n(?=#{1,2}\s)/g).filter(s => s.trim()), [md]);
  const [i, setI] = useState(0);
  const cur = slides[i] || "";
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border/30 bg-gradient-to-br from-card to-muted/20 p-8 min-h-[260px]">
        <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed">{cur}</pre>
      </div>
      <div className="flex items-center justify-between">
        <button
          onClick={() => setI(Math.max(0, i - 1))}
          disabled={i === 0}
          className="text-xs px-3 py-1.5 rounded-lg bg-muted/40 disabled:opacity-30"
        >Prev</button>
        <span className="text-xs text-muted-foreground">{i + 1} / {slides.length}</span>
        <button
          onClick={() => setI(Math.min(slides.length - 1, i + 1))}
          disabled={i >= slides.length - 1}
          className="text-xs px-3 py-1.5 rounded-lg bg-muted/40 disabled:opacity-30"
        >Next</button>
      </div>
    </div>
  );
};

const ArtifactStage: React.FC<Props> = ({ artifacts, isOpen, onClose }) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!activeId && artifacts.length > 0) setActiveId(artifacts[0].id);
    if (activeId && !artifacts.find(a => a.id === activeId) && artifacts.length > 0) {
      setActiveId(artifacts[0].id);
    }
  }, [artifacts, activeId]);

  const active = artifacts.find(a => a.id === activeId);

  const copy = () => {
    if (!active) return;
    navigator.clipboard.writeText(active.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    if (!active) return;
    const ext = active.kind === "code" ? (active.language || "txt")
      : active.kind === "data" ? "csv"
      : active.kind === "mermaid" ? "mmd"
      : active.kind === "equation" ? "tex"
      : "md";
    const blob = new Blob([active.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `airnexus-artifact.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* backdrop on mobile */}
      <div
        className="fixed inset-0 bg-background/60 backdrop-blur-md z-40 md:hidden"
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed top-0 right-0 z-50 h-full w-full md:w-[480px] lg:w-[560px]",
          "bg-card/85 backdrop-blur-2xl border-l border-border/20",
          "flex flex-col animate-in slide-in-from-right duration-300 shadow-2xl"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/15">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-brand flex items-center justify-center">
              <Presentation className="h-3.5 w-3.5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold leading-tight">Workspace Stage</h3>
              <p className="text-[10px] text-muted-foreground/70 leading-tight">
                {artifacts.length} artifact{artifacts.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={copy} className="h-8 w-8 rounded-lg hover:bg-accent/40 flex items-center justify-center" title="Copy">
              {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button onClick={download} className="h-8 w-8 rounded-lg hover:bg-accent/40 flex items-center justify-center" title="Download">
              <Download className="h-3.5 w-3.5" />
            </button>
            <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-accent/40 flex items-center justify-center">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        {artifacts.length > 1 && (
          <div className="flex gap-1 overflow-x-auto px-3 py-2 border-b border-border/10 no-scrollbar">
            {artifacts.map(a => {
              const Icon = KIND_META[a.kind].icon;
              const isActive = a.id === activeId;
              return (
                <button
                  key={a.id}
                  onClick={() => setActiveId(a.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] whitespace-nowrap transition-all",
                    isActive
                      ? "bg-gradient-brand text-white font-medium shadow-md"
                      : "bg-muted/30 hover:bg-muted/50 text-muted-foreground"
                  )}
                >
                  <Icon className="h-3 w-3" />
                  <span className="truncate max-w-[120px]">{a.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-auto p-4">
          {!active ? (
            <div className="text-xs text-muted-foreground/60 text-center pt-12">No artifact selected</div>
          ) : active.kind === "code" ? (
            <pre className="rounded-xl bg-muted/30 p-4 text-xs overflow-auto whitespace-pre"><code>{active.content}</code></pre>
          ) : active.kind === "data" ? (
            <DataView csv={active.content} />
          ) : active.kind === "equation" ? (
            <EquationView tex={active.content} />
          ) : active.kind === "mermaid" ? (
            <MermaidView src={active.content} />
          ) : active.kind === "deck" ? (
            <DeckView md={active.content} />
          ) : (
            <article className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
              {active.content}
            </article>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-border/10 flex items-center justify-between text-[10px] text-muted-foreground/60">
          <span>AirNexus Workspace</span>
          {active && <span className="font-mono">{KIND_META[active.kind].label}</span>}
        </div>
      </aside>
    </>
  );
};

export default ArtifactStage;
