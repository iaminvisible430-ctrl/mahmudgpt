# AirNexus AI — 14-Week Build Plan

A weekly breakdown of the full spec. Each week is one shippable milestone with concrete deliverables. Weeks pair up into the 7 phases from your brief, but each week stands on its own so we can demo, test, and adjust before moving on.

Reality check up front: a few items in the brief cannot run inside Lovable's web sandbox as specified — Docker-based Python runtime, Kubernetes, 500 GB file ingest, raw FFmpeg workers. Those are flagged in the relevant weeks with the substitute we'll ship (Pyodide in-browser, Supabase Storage with chunked uploads, browser-side video frame extraction). Everything else is in scope.

---

## Phase 1 — Foundation

### Week 1 — Design system + shell
- Apple-inspired tokens: pure black/white surfaces, Apple grays, semantic HSL tokens in `index.css` + `tailwind.config.ts`
- Dark / Light / Silver Premium themes with 300 ms transitions, system detection, animated sun/moon toggle
- Liquid glass utility classes (`backdrop-blur(20px) saturate(180%)`), shimmer, neural pulse, spring presets
- Segoe UI / SF Pro font stack, fluid typography scale
- App shell: desktop sidebar + mobile bottom tab bar (Chat / Text / Code / Deploy / Live), 44 px touch targets, swipe gestures

### Week 2 — Auth, data layer, base chat
- Lovable Cloud auth: email/password + Google, profile table, RLS, password reset route
- Schema: `conversations`, `messages`, `folders`, `tags`, `attachments`, `user_settings` with grants + RLS
- Base chat screen using AI Elements (Conversation / Message / PromptInput / Shimmer)
- Streaming via `useChat` against a `chat` edge function (Lovable AI Gateway, default `google/gemini-3-flash-preview`)
- Mobile-responsive layout verified at 360 / 768 / 1024 / 1280

---

## Phase 2 — Core Workspace

### Week 3 — Chat polish + history
- Markdown + KaTeX + Prism (50+ langs), streaming cursor, edit / regenerate / reactions
- Sidebar: virtual-scrolled history, search, pin, archive, folders, tags
- Export chat → PDF / Markdown / TXT
- Attachments UI (images, files) wired to Supabase Storage

### Week 4 — Code Canvas + Text Canvas
- Monaco editor: multi-tab, file tree, fuzzy file search, find/replace + regex, minimap, multi-cursor
- TipTap text canvas: WYSIWYG / Markdown toggle, tables, image drop, code blocks, KaTeX, autosave + version history
- Inline AI (Cmd+K): rewrite / expand / summarize / tone, readability score, citation generator
- Export: PDF / DOCX / MD / HTML

---

## Phase 3 — AI Integration

### Week 5 — Multi-model routing + search
- `apiClient` with model registry, auto-routing, 3-retry failover, cost-aware fallbacks
- Coding route → strongest available coding model via Lovable AI Gateway; image route → Gemini 3 Pro Image / Nano Banana 2
- Always-on web search: trigger heuristics (latest, 2026, price, who/what/when…), source chips, "Searched the web" badge, expandable citations
- Provider for Tavily/Serper behind a secret (ask user before adding)

### Week 6 — Thinking trace + long context
- Collapsible "Thought Process" block with pulsing brain icon, streamed reasoning, copy-to-clipboard
- Continuation engine: auto-continue on token-limit, background task queue (`tasks` table), pause/resume/cancel, ETA, completion toasts
- Per-conversation rolling-summary memory to keep context within window

---

## Phase 4 — File Generation

### Week 7 — In-browser Python runtime
- Pyodide worker (substitute for Docker; sandbox can't run containers)
- Preloaded wheels: reportlab, python-docx, openpyxl, python-pptx, pandas, numpy, matplotlib, Pillow
- 30 s timeout, isolated worker, no network, auto-cleanup
- File-gen UI: type grid, template picker (resume / invoice / report), progress bar, preview, auto-download, batch mode

### Week 8 — Document, data, image generation
- PDF / DOCX / XLSX / PPTX generators with templates
- ZIP packaging via JSZip, CSV/JSON/XML exporters
- Chart rendering (matplotlib + Recharts mirror), image processing via Pillow + browser canvas
- Built-in image editor: layers, filters, brush/shapes/text, crop/resize/rotate, magic erase + AI expand + background replace via Gemini image edit

---

## Phase 5 — Heavy Files + Detection

### Week 9 — Files at scale
- Resumable chunked uploads to Supabase Storage (note: practical ceiling ~few GB per file; 500 GB needs external object store — flag to user)
- PDF understanding: stream parse, OCR (tesseract.js), table/image extraction, semantic search via pgvector, chapter nav, Q&A
- Office docs: DOCX / XLSX / PPTX / CSV parsing + Q&A
- Archives: ZIP/RAR preview without full extract

### Week 10 — Video + authenticity
- Video upload (≤5 min): chunked, resumable, preview player, scrubber
- Frame extraction in browser, transcription via ElevenLabs/AssemblyAI, SRT export, chapters, scene/object detection, video Q&A
- AI Material Detector: image / text / audio authenticity, confidence score, forensic metadata, batch mode (Hive or Illuminarty behind a user-provided key)

---

## Phase 6 — Deploy + Live Mode

### Week 11 — Artifact deploy
- Clean `/preview/[id]` route, sandboxed iframe, HMR, 500 ms debounced refresh, device toggle, collapsible console
- One-click deploy → public `air-nexus-gpt.lovable.app/p/[slug]` via a `deployments` table + edge function
- Export: ZIP, GitHub push, Vercel/Netlify deploy hooks, Dockerfile export
- Framework templates: React/Vite, Next, Vue, Nuxt, Angular, Svelte, plain HTML/CSS/JS, Node, Flask/FastAPI scaffolds

### Week 12 — Live mode 2.0
- STT via Web Speech API, 50+ langs, auto-detect, VAD, noise suppression, interim transcripts
- TTS via ElevenLabs streaming, word-highlight sync, rate/pitch/volume, SSML
- Live captions with timestamps, styling, SRT/VTT export
- Dual camera (front/back), HD 720/1080p, PiP, background blur, snapshot, recording
- Screen share (desktop) with system + mic audio mix, annotation tools
- WebSocket layer for <100 ms voice loop, barge-in, reconnect/backoff, network quality HUD

---

## Phase 7 — Polish & Launch

### Week 13 — Performance, a11y, security
- Code-split to <200 KB initial JS, lazy-load Monaco/TipTap/Pyodide/editor, WebP/AVIF, CDN, responsive images
- Lighthouse pass: <2 s load, <500 ms interactions
- WCAG 2.1 AA: contrast, keyboard nav, ARIA, focus rings, reduced-motion, high-contrast mode, large-text, voice commands, shortcuts
- Security: rate limits, OpenAI Moderation, malware scan on upload, input validation, RLS audit, 2FA, key rotation policy

### Week 14 — Analytics, monitoring, launch
- Usage telemetry table + dashboard (tokens, latency, errors, funnels)
- Sentry-equivalent error tracking, uptime + API latency monitors, alerting
- CI checks, staging env, rollback plan
- Final QA pass on mobile + desktop, publish to `air-nexus-gpt.lovable.app`

---

## Technical Notes (for reference)

**Cannot do as written — substitutes in plan**
- Docker / Kubernetes Python runtime → Pyodide web worker
- 500 GB file ingest → chunked Supabase Storage, recommend external object store for >5 GB
- FFmpeg worker farm → in-browser frame extraction + hosted transcription API
- True E2E encryption with server-side AI processing is contradictory; we ship TLS + at-rest encryption + RLS instead
- Firestore multi-cursor collaboration → Supabase Realtime presence

**New top-level files (selected)**
- `src/lib/apiClient.ts`, `src/lib/artifactDispatcher.ts`, `src/lib/pyodideWorker.ts`
- `src/components/workspace/{Sidebar,BottomTabs,WorkspaceLayout}.tsx`
- `src/components/artifacts/{Code,Writing,Data,Deck,Research}Artifact.tsx`
- `src/components/live/LiveMode2.tsx`, `src/components/editor/ImageEditor.tsx`
- `src/pages/Preview.tsx` (`/preview/:id`), `src/pages/PublicArtifact.tsx` (`/p/:slug`)
- Edge functions: `chat`, `search`, `generate-file`, `deploy-artifact`, `transcribe-video`, `detect-authenticity`

**Migrations (selected)**
- `folders`, `tags`, `attachments`, `tasks`, `deployments`, `vault_documents (pgvector)`, `usage_telemetry`, `artifact_snapshots`
- All with GRANTs + RLS scoped to `auth.uid()`

**Order of operations**
Ship one week per cycle. Each week ends with a demo on mobile + desktop and a green build. Confirm before I start **Week 1**, or tell me which week to start with.
