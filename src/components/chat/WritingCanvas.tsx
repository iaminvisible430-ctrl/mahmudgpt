import React, { useState } from "react";
import { X, Copy, Check, Download, Bold, Italic, List, Heading, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  initialContent?: string;
  onClose: () => void;
}

const WritingCanvas: React.FC<Props> = ({ initialContent = "", onClose }) => {
  const [content, setContent] = useState(initialContent);
  const [copied, setCopied] = useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "document.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const insertFormat = (before: string, after: string = "") => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = content.substring(start, end);
    const newContent = content.substring(0, start) + before + sel + after + content.substring(end);
    setContent(newContent);
    setTimeout(() => {
      ta.focus();
      ta.selectionStart = start + before.length;
      ta.selectionEnd = start + before.length + sel.length;
    }, 0);
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;

  return (
    <div className="canvas-panel h-full flex flex-col w-full md:w-[45vw] lg:w-[40vw]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <h3 className="text-sm font-semibold">Writing Canvas</h3>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs gap-1">
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDownload} className="h-7 text-xs gap-1">
            <Download className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border bg-accent/30">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertFormat("**", "**")} title="Bold">
          <Bold className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertFormat("*", "*")} title="Italic">
          <Italic className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertFormat("## ")} title="Heading">
          <Heading className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertFormat("- ")} title="List">
          <List className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertFormat("> ")} title="Quote">
          <Quote className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Editor */}
      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="flex-1 bg-transparent p-4 resize-none outline-none text-sm leading-relaxed font-sans placeholder:text-muted-foreground"
        placeholder="Start writing..."
        spellCheck
      />

      {/* Footer */}
      <div className="px-4 py-2 border-t border-border text-[10px] text-muted-foreground flex justify-between">
        <span>{wordCount} words</span>
        <span>{charCount} characters</span>
      </div>
    </div>
  );
};

export default WritingCanvas;
