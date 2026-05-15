# JB³Ai Nexus Command Centre — PRD

## Original problem statement
Premium executive command centre for managing multiple AI super agents.
V1 scope (agreed with user): Agent Creator + Avatar/Headshot Generator + basic 4-voice Council Chat,
with 6 seeded agents (Adam, Vera, Bobby, Dana, Jane, MindCareAi).
Style: dark matte, graphite cards, slate-blue-steel panels, luminous green status highlights — no sci-fi clutter, no cartoon.

## Architecture
- **Backend**: FastAPI + Motor (MongoDB). All routes under `/api`. Auto-seeds 6 agents on startup.
- **Frontend**: React 19 + Tailwind + framer-motion + sonner + Shadcn UI primitives.
- **AI integrations** (via `emergentintegrations` + `EMERGENT_LLM_KEY`):
  - Headshot generation: Gemini Nano Banana (`gemini-3.1-flash-image-preview`).
  - Field suggestion: Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`).
  - Council voices (separate providers per voice):
    - Architect: `anthropic` / `claude-sonnet-4-5-20250929`
    - Skeptic: `gemini` / `gemini-3-flash-preview`
    - Pragmatist: `openai` / `gpt-5.2`
    - Critic: `anthropic` / `claude-opus-4-5-20251101`
- **Storage**: Avatars persisted as base64 data URLs on the agent doc in MongoDB.

## User personas
- The founder / executive operator orchestrating a small AI workforce.
- A creative ops lead designing new agent profiles with auto-suggest + AI headshots.

## Core requirements (static)
1. 6-agent grid with name, role, status, current task, risk pill, last activity, open profile button.
2. Click-to-expand agent profile with framer-motion `layoutId` transition.
3. Editable profile: name, role, age, gender, dress code, personality, skills, principles, automation, memory.
4. Generate / regenerate AI headshot (company-style, shared lighting + background).
5. Agent Creator panel with auto-suggest fields (LLM) and create-with-headshot option.
6. Council Chat: 4 parallel LLM voices from different providers, structured Position/Reasoning/Risk/Surprise output.

## What's been implemented (2026-02-15)
- Backend endpoints: `GET/POST/PUT/DELETE /api/agents`, `POST /api/agents/{id}/headshot`,
  `POST /api/agents/suggest-fields`, `POST /api/council/chat`, `GET /api/council/sessions`.
- Auto-seed 6 agents with avatar URLs supplied by the design agent.
- Frontend dashboard: hero, agent grid, expanded profile modal, agent creator, global council chat.
- Custom palette/fonts (Chivo + IBM Plex Sans + JetBrains Mono), grain overlay, pulse-glow status dots.
- 100% backend + frontend tests passing (iteration_1.json).

## Prioritised backlog
### P0 (next pass)
- Command Centre extras requested in original brief but deferred for v1:
  - Task command area (enter new task, select client/project, priority, send to Adam).
  - Work queue (New / Assigned / In Progress / Needs Review / Complete).
  - Output review section (pending/approved/rejected + notes).
  - System log (timestamp, action, assigned agent, result).

### P1
- Persistent council history per agent (UI surface for `GET /api/council/sessions`).
- Project + Client entities + linking tasks/outputs.
- Headshot storage via dedicated route (return image bytes) instead of base64-on-list payload.

### P2
- Auth (JWT or Emergent Google).
- Multi-image avatar variants + fit-to-purpose image generator (themes, palette, style).
- Decision Log + ADR export from council sessions.

## Next tasks
1. Build Task / Work Queue / Output Review / System Log to complete the original Command Centre brief.
2. Surface Council session history inside each AgentProfile.
3. Move headshot storage off the agent doc to keep `GET /api/agents` payload light.
