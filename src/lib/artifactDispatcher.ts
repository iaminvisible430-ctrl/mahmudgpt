// AirNexus Artifact Dispatcher
// Detects renderable artifacts inside an AI message string and routes them
// to the Workspace Stage instead of leaving them inline.

export type ArtifactKind = "code" | "writing" | "data" | "equation" | "mermaid" | "deck";

export interface Artifact {
  id: string;
  kind: ArtifactKind;
  title: string;
  language?: string;
  content: string;
}

const CODE_FENCE = /```([a-zA-Z0-9_+\-]*)\n([\s\S]*?)```/g;
const MATH_BLOCK = /\$\$([\s\S]+?)\$\$/g;
const ARTIFACT_TAG = /<artifact(?:\s+type="([^"]+)")?(?:\s+title="([^"]+)")?>([\s\S]*?)<\/artifact>/g;

const DECK_HEADING = /(^|\n)#{1,2}\s+/g;

function looksLikeCsv(text: string): boolean {
  const lines = text.trim().split(/\r?\n/).slice(0, 6);
  if (lines.length < 2) return false;
  const commas = lines[0].split(",").length;
  if (commas < 2) return false;
  return lines.slice(1).every(l => Math.abs(l.split(",").length - commas) <= 1);
}

function looksLikeDeck(text: string): boolean {
  const matches = text.match(DECK_HEADING);
  return !!matches && matches.length >= 3 && text.length > 400;
}

function shortTitle(content: string, fallback: string): string {
  const firstLine = content.split("\n").map(l => l.trim()).find(Boolean) || "";
  const stripped = firstLine.replace(/^[#>\s*\-]+/, "").slice(0, 48);
  return stripped || fallback;
}

let counter = 0;
const nextId = () => `art_${Date.now().toString(36)}_${counter++}`;

export function extractArtifacts(message: string): Artifact[] {
  if (!message) return [];
  const out: Artifact[] = [];
  const seen = new Set<string>();

  // 1. Explicit <artifact> tags first (highest priority)
  for (const m of message.matchAll(ARTIFACT_TAG)) {
    const type = (m[1] || "writing").toLowerCase() as ArtifactKind;
    const title = m[2] || shortTitle(m[3], "Artifact");
    out.push({ id: nextId(), kind: type, title, content: m[3].trim() });
    seen.add(m[0]);
  }

  // 2. Fenced code blocks
  for (const m of message.matchAll(CODE_FENCE)) {
    const lang = (m[1] || "").toLowerCase();
    const body = m[2];
    if (!body || body.length < 12) continue;

    if (lang === "mermaid") {
      out.push({ id: nextId(), kind: "mermaid", title: "Diagram", content: body.trim() });
    } else if (lang === "csv" || (!lang && looksLikeCsv(body))) {
      out.push({ id: nextId(), kind: "data", title: "Data table", content: body.trim() });
    } else if (lang) {
      out.push({
        id: nextId(),
        kind: "code",
        title: `${lang} snippet`,
        language: lang,
        content: body.trim(),
      });
    } else if (body.length > 80) {
      out.push({ id: nextId(), kind: "code", title: "Snippet", content: body.trim() });
    }
  }

  // 3. Block math
  for (const m of message.matchAll(MATH_BLOCK)) {
    const body = m[1].trim();
    if (body.length < 3) continue;
    out.push({ id: nextId(), kind: "equation", title: "Equation", content: body });
  }

  // 4. Long markdown writing → deck or writing artifact
  const stripped = message
    .replace(CODE_FENCE, "")
    .replace(MATH_BLOCK, "")
    .replace(ARTIFACT_TAG, "")
    .trim();

  if (stripped.length > 1200 && looksLikeDeck(stripped)) {
    out.push({ id: nextId(), kind: "deck", title: shortTitle(stripped, "Deck"), content: stripped });
  } else if (stripped.length > 1500) {
    out.push({ id: nextId(), kind: "writing", title: shortTitle(stripped, "Document"), content: stripped });
  }

  return out;
}

export function hasRenderableArtifact(message: string): boolean {
  return extractArtifacts(message).length > 0;
}
