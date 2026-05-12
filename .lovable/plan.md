
# AirNexus v1.0 — Rebrand & Feature Rollout Plan

This is a 30-task spec spanning rebrand, infrastructure, UI artifact system, and agentic features. I'll ship it in phases. Some items cannot be built inside Lovable's web sandbox and are flagged honestly.

---

## Cannot Build (Platform Limits)

- **Real GitHub Codespaces / Dockerized worker with `pdflatex` + Python execution** — sandbox cannot spin up containers. Will provide Monaco IDE + JS/Python (Pyodide) in-browser execution + KaTeX for LaTeX rendering instead.
- **Custom hardware ID card login (AISA Infinite)** — UI mock only.
- **AirLearn ecosystem sync** — no such external service exists; will stub button.
- **True multi-cursor Firestore collaboration** — would require Firestore project + heavy infra. Will defer or build a lightweight Supabase Realtime presence demo.
- **`signInWithCustomToken` against AIRCIMPCo user DB** — no such DB exists. Will use existing Lovable Cloud auth and document migration path.

Everything else is buildable.

---

## Phase 1 — Rebrand to AirNexus (this build)

1. Global rename MahmudGPT → AirNexus across UI strings, landing page, sidebar footer, manifest, `index.html` `<title>` + meta, README headers.
2. Update color tokens in `src/index.css` and `tailwind.config.ts`:
   - Light: `#FFFFFF` bg, `#F8FAFC` surface
   - Dark: `#0F172A` bg, `#1E293B` surface
   - Brand gradient: `#3B82F6 → #D946EF → #8B5CF6` as `--gradient-brand`
3. Apply Segoe UI font stack globally (`"Segoe UI", system-ui, ...`).
4. System prompt update in `supabase/functions/chat/index.ts`: identity = "AirNexus by AIRCIMPCo Ltd", never say MahmudGPT.

## Phase 2 — Spatial UI & Artifact Dispatcher

5. New 3-pane layout `WorkspaceLayout.tsx`: collapsible navy sidebar | center Artifact Stage | right Intelligence Feed (chat). Mobile = tabs.
6. Top "Nexus" navbar: project name | sync status | export menu | profile.
7. Artifact dispatcher: parser detects ```lang code blocks, `\begin{equation}`, `<artifact>` tags, CSV, JSON, mermaid → routes to Stage instead of inline.
8. Artifact types: Code IDE (Monaco), Writing Canvas (TipTap + KaTeX), Data Dashboard (Recharts auto from CSV), Strategy Deck (slide/kanban renderer).
9. Reasoning "Thought Trace" collapsible gray box with brain icon (already partially exists — wire into all reasoning modes).
10. Guided Tutor mode modal: blocks direct answer, returns Socratic clues.

## Phase 3 — Audio & Live Mode 2.0

11. Audio kill-switch: global `audioController` singleton with `stopAll()` called on every prompt submit and "Stop" button. Replace any remaining `SpeechSynthesis` with ElevenLabs streaming.
12. Voice presets: Professional / Academic / Energetic mapped to ElevenLabs voice IDs.
13. Live Mode 2.0: full-screen mesh gradient, `backdrop-blur-3xl`, framer-motion orb scaling from `AnalyserNode` mic volume, 15–20 word response cap via system prompt instruction.

## Phase 4 — Backend & Knowledge Vault

14. `apiClient.ts` with model registry (Gemini, GPT, Claude via Lovable AI Gateway) + 3-retry failover chain.
15. Knowledge Vault: enable `pgvector`, `vault_documents` table (id, user_id, title, content, embedding vector(1536)), `vault-ingest` edge function (chunks + embeds via Lovable AI), `vault-query` for RAG context injection into chat.
16. Developer / API Keys page (`/developer`): `api_keys` table, `acmp_live_*` keys, table UI with eye toggle, scopes, usage counter.
17. Usage analytics table + small dashboard (tokens used, response time).

## Phase 5 — Advanced Features

18. Export Hub: PDF (`jspdf` + autotable), DOCX (`docx`), JPEG (`html2canvas`), JSON/CSV, ZIP (`jszip`) with AIRCIMPCo branded header.
19. Project Timeline: snapshot artifact state every 5 min into `artifact_snapshots` table, slider to rewind.
20. Reasoning Arena: split-view two-model side-by-side compare.
21. Deep Research engine upgrade: chained Perplexity/web-search calls, outputs `.md` research artifact.
22. Vision-to-Workspace: image upload → Gemini vision → LaTeX or Mermaid artifact.
23. Autonomous Task Agent: extend `agent-orchestrate` with plan→search→execute loop and visible step list.
24. Self-improving style memory: log successful exports into `user_memory` with `category='style'`, inject into system prompt.
25. GitHub sync (lightweight): OAuth via connector → read repo file tree, pull files into Code Canvas. No execution containers.
26. Lightweight collaborative presence via Supabase Realtime (cursor positions in Writing Canvas) — best-effort substitute for Firestore ghost sync.

---

## Technical Details

### New Files
- `src/lib/apiClient.ts` — model registry + failover
- `src/lib/artifactDispatcher.ts` — pattern detector + router
- `src/components/workspace/WorkspaceLayout.tsx`
- `src/components/workspace/NexusNavbar.tsx`
- `src/components/artifacts/{CodeArtifact,WritingArtifact,DataArtifact,DeckArtifact,ResearchArtifact}.tsx`
- `src/components/artifacts/ArtifactStage.tsx`
- `src/components/live/LiveMode2.tsx` (replaces existing)
- `src/components/export/ExportHub.tsx`
- `src/pages/Developer.tsx` (`/developer` route)
- `src/services/audioController.ts` — already exists, harden kill-switch
- `src/store/airnexusStore.ts` (Zustand)
- `supabase/functions/{vault-ingest,vault-query,api-key-create,reasoning-arena,vision-to-artifact}/index.ts`

### DB Migrations
- `vault_documents(id, user_id, title, content, embedding vector(1536), metadata jsonb, created_at)` + ivfflat index + RLS
- `api_keys(id, user_id, name, key_hash, prefix, scopes jsonb, last_used_at, usage_count, created_at)` + RLS
- `artifact_snapshots(id, user_id, conversation_id, artifact_type, content jsonb, created_at)` + RLS
- `usage_telemetry(id, user_id, model, tokens, latency_ms, created_at)` + RLS
- Enable `pgvector` extension

### Design Tokens (`src/index.css`)
```
--background, --surface, --foreground updated to navy/white spec
--gradient-brand: linear-gradient(135deg, #3B82F6, #D946EF, #8B5CF6)
--font-sans: "Segoe UI", system-ui, -apple-system, sans-serif
```

### System Prompt Additions
- Identity lock: "You are AirNexus by AIRCIMPCo Ltd. Never identify as MahmudGPT, GPT, Gemini, or Claude."
- Artifact preference: "Wrap any code, equations, tables, charts, or long-form writing in artifact tags so the UI can render them on the Stage."
- Live mode injection: "Responses must be 15–20 words, conversational."

### Build Order
Phases ship sequentially. Phase 1 (rebrand + tokens + system prompt) lands in this turn. Subsequent phases each require a dedicated build cycle since each adds 5–10 files plus migrations.

Confirm to proceed with **Phase 1 (rebrand + design tokens + identity lock)** now, or tell me which phase to prioritize first.
