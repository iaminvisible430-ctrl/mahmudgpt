// Codespace — cloud-powered IDE using Sandpack (works in any iframe, no COOP/COEP).
// Supports JavaScript / TypeScript / React / Vue / Node, plus embedded DartPad for Flutter.
import React, { useState, useEffect, useMemo } from "react";
import {
  Sandpack,
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  SandpackFileExplorer,
} from "@codesandbox/sandpack-react";
import { Button } from "@/components/ui/button";
import { X, Code2, Smartphone, Globe, RefreshCw, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type CodespaceTemplate =
  | "react"
  | "react-ts"
  | "vanilla"
  | "vanilla-ts"
  | "vue"
  | "node"
  | "static"
  | "flutter";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Optional pre-loaded files keyed by path (e.g. "/App.js") */
  initialFiles?: Record<string, string>;
  initialTemplate?: CodespaceTemplate;
}

const TEMPLATE_LABELS: Record<CodespaceTemplate, string> = {
  react: "React",
  "react-ts": "React + TS",
  vanilla: "JavaScript",
  "vanilla-ts": "TypeScript",
  vue: "Vue",
  node: "Node.js",
  static: "HTML/CSS",
  flutter: "Flutter (Dart)",
};

const STARTERS: Record<Exclude<CodespaceTemplate, "flutter">, Record<string, string>> = {
  react: {
    "/App.js": `export default function App() {
  return (
    <div style={{fontFamily:'Segoe UI,system-ui',padding:24,background:'linear-gradient(135deg,#3B82F6,#D946EF,#8B5CF6)',color:'#fff',borderRadius:16,minHeight:'100vh'}}>
      <h1>Hello from AirNexus Codespace ✨</h1>
      <p>Edit App.js and watch the preview hot-reload.</p>
    </div>
  );
}`,
  },
  "react-ts": {
    "/App.tsx": `export default function App(){
  return <h1 style={{fontFamily:'Segoe UI'}}>AirNexus React + TS</h1>;
}`,
  },
  vanilla: {
    "/index.js": `document.body.style.cssText='font-family:Segoe UI;padding:24px;background:#0F172A;color:#fff';
document.body.innerHTML='<h1>AirNexus JavaScript Codespace</h1><p>Open the console panel to see logs.</p>';
console.log('Hello from Codespace');`,
  },
  "vanilla-ts": {
    "/index.ts": `const msg: string = "AirNexus TypeScript Codespace";
document.body.innerHTML = \`<h1 style="font-family:Segoe UI">\${msg}</h1>\`;
console.log(msg);`,
  },
  vue: {
    "/src/App.vue": `<template>
  <div :style="{fontFamily:'Segoe UI',padding:'24px'}">
    <h1>{{ msg }}</h1>
  </div>
</template>
<script setup>
import { ref } from 'vue';
const msg = ref('AirNexus Vue Codespace');
</script>`,
  },
  node: {
    "/index.js": `console.log("AirNexus Node Codespace");
console.log("Node version:", process.version);
const arr = [1,2,3].map(n => n * n);
console.log("squares:", arr);`,
  },
  static: {
    "/index.html": `<!DOCTYPE html><html><head><meta charset="utf-8"><title>AirNexus</title>
<style>body{font-family:'Segoe UI',system-ui;background:#0F172A;color:#fff;padding:24px}
h1{background:linear-gradient(135deg,#3B82F6,#D946EF,#8B5CF6);-webkit-background-clip:text;color:transparent}</style>
</head><body><h1>AirNexus Static Codespace</h1><p>Edit index.html and the preview updates live.</p></body></html>`,
  },
};

const Codespace: React.FC<Props> = ({ open, onClose, initialFiles, initialTemplate = "react" }) => {
  const [template, setTemplate] = useState<CodespaceTemplate>(initialTemplate);
  const [fullscreen, setFullscreen] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (open) setTemplate(initialTemplate);
  }, [open, initialTemplate]);

  const files = useMemo(() => {
    if (initialFiles && Object.keys(initialFiles).length) return initialFiles;
    if (template === "flutter") return {};
    return STARTERS[template];
  }, [initialFiles, template]);

  if (!open) return null;

  return (
    <div className={cn("fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex flex-col")}>
      {/* Header */}
      <div className="flex items-center justify-between px-2 sm:px-4 py-2 border-b border-border bg-background gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-md bg-gradient-to-br from-[#3B82F6] via-[#D946EF] to-[#8B5CF6] flex items-center justify-center shrink-0">
            <Code2 className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold truncate">Codespace</span>
          <span className="hidden sm:inline text-[10px] text-muted-foreground">cloud · multi-language</span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto max-w-[55vw] sm:max-w-none">
          {(Object.keys(TEMPLATE_LABELS) as CodespaceTemplate[]).map((t) => (
            <button
              key={t}
              onClick={() => setTemplate(t)}
              className={cn(
                "px-2 py-1 text-[10px] sm:text-[11px] rounded-md whitespace-nowrap transition-colors",
                template === t
                  ? "bg-gradient-to-r from-[#3B82F6] via-[#D946EF] to-[#8B5CF6] text-white"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted",
              )}
            >
              {t === "flutter" ? <Smartphone className="h-3 w-3 inline mr-0.5" /> : null}
              {TEMPLATE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setReloadKey((k) => k + 1)} title="Reload preview">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 hidden sm:inline-flex" onClick={() => setFullscreen((f) => !f)}>
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0">
        {template === "flutter" ? (
          <FlutterPad key={reloadKey} />
        ) : (
          <SandpackProvider
            key={`${template}-${reloadKey}`}
            template={template === "node" ? "node" : (template as any)}
            files={files}
            theme="dark"
            options={{ recompileMode: "delayed", recompileDelay: 500 }}
          >
            <SandpackLayout style={{ height: "100%", border: "none", borderRadius: 0 }}>
              <div className="hidden lg:block w-44 border-r border-border">
                <SandpackFileExplorer style={{ height: "100%" }} />
              </div>
              <div className="flex-1 min-w-0 flex flex-col lg:flex-row">
                <div className="flex-1 min-h-[40vh] lg:min-h-0">
                  <SandpackCodeEditor showTabs showLineNumbers wrapContent style={{ height: "100%" }} />
                </div>
                <div className="flex-1 min-h-[40vh] lg:min-h-0 lg:border-l border-t lg:border-t-0 border-border flex flex-col">
                  {template === "node" ? (
                    <SandpackConsole style={{ height: "100%" }} resetOnPreviewRestart />
                  ) : (
                    <>
                      <SandpackPreview
                        style={{ flex: 1, minHeight: 0 }}
                        showOpenInCodeSandbox={false}
                        showRefreshButton
                      />
                      <div className="h-32 border-t border-border">
                        <SandpackConsole style={{ height: "100%" }} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </SandpackLayout>
          </SandpackProvider>
        )}
      </div>
    </div>
  );
};

const FlutterPad: React.FC = () => (
  <div className="w-full h-full flex flex-col">
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 border-b border-border text-[11px]">
      <Globe className="h-3 w-3" />
      <span>DartPad — runs Flutter / Dart in the cloud</span>
    </div>
    <iframe
      src="https://dartpad.dev/embed-flutter.html?theme=dark&split=60"
      className="w-full flex-1 bg-white"
      title="Flutter DartPad"
    />
  </div>
);

export default Codespace;
