# agents.md — tinycity

## Identity

Social multiplayer life/business sim (18+) set in a fictional coastal city inspired by Rio.
Habbo shared spaces + Sims living + SimCompanies supply chains + Stardew progression.
Desktop-first browser client, mobile companion later.

**Repo:** `canedoga/tinycity` (branch `main`)
**Plane:** `TINYCITY` project at `plane.gabrielcanedo.com/tinycity/`
**CI:** GitHub Actions (`.github/workflows/ci.yml` + `pages.yml`)
**Preview:** GitHub Pages (prototypes live at `canedoga.github.io/tinycity/`)

## Architecture (locked — don't re-litigate)

| Decision | Choice | Source |
|---|---|---|
| Rendering | Bake 3D → 2D sprite sheets, compose at runtime via PixiJS (painter's order) | `docs/RENDERING.md` |
| Camera | Orthographic, 30° elevation, 45° azimuth (Habbo-style isometric) | `asset-spec.js STYLE` |
| System assets | Look strings → parametric 3D → forge → sprite atlas + dye mask | `docs/ASSETS.md` |
| Hero buildings | Authored one-by-one, 3D in scene, real footprint + height data | `docs/AESTHETIC.md` |
| Light contract | Fixed: warm sun from camera-left/front/top, cool sky fill | `asset-spec.js STYLE` |
| Multiplayer | Colyseus rooms (Node.js, authoritative) | `docs/STACK.md` |
| DB | PostgreSQL (accounts, inventory, economy, rare IDs) | `docs/STACK.md` |
| UI | React | `docs/STACK.md` |
| Language | TypeScript everywhere (shared types client/server) | `docs/STACK.md` |
| Mobile | Capacitor / PWA (later, same codebase) | `docs/STACK.md` |
| Asset CDN | Cloudflare R2 (later, for GLB/textures at scale) | `docs/STACK.md` |
| Monetization | Free w/ ads + ad-free subscription tiers, no features paywalled | `docs/DIRECTION.md` |
| Economy | Scarce real-estate, dual currency, rare IDs w/ serial + trade history | `docs/DIRECTION.md` |
| Age gate | 18+ verification at signup, enforced server-side | `docs/DIRECTION.md` |
| Moderation | Chat filter + report system from day 1 | `docs/DIRECTION.md` |

## Prototypes

All in `prototypes/`. Pure HTML+JS, zero build step, ES modules importing Three.js from CDN.

| File | What |
|---|---|
| `one-building.html` | Single real building (Mercado Ondina) diorama — the visual target |
| `asset-lab.html` | Contact sheet of all system assets (people, cars, dogs, pigeons) |
| `forge-person.html` | Sprite atlas baker — renders makePerson from 8 dirs × 2 poses |

Run locally: `python3 -m http.server 8000` from repo root.

## Code patterns

- **Zero npm deps in prototypes.** Three.js from CDN import map. Pure JS, no TS yet.
- **Style contract lives in `asset-spec.js STYLE`.** Camera, light, scale, palette — all constants there.
- **Look strings are deterministic.** `generateLook(kind, seed)` → stable string → `decodeLook(kind, look)` → options object. Same seed = same visual. Broken determinism is a bug.
- **Proportions in `STYLE.proportions`.** Road width, sidewalk, curb, floor height — all in meters.
- **No comments unless the WHY is non-obvious.** Code is self-documenting via naming.
- **Don't add error handling for internal paths.** Validate at system boundaries only.

## Clean-room rules

- **No real brands.** Cars, businesses, products use fictional names and designs.
  GTA approach: recognizable DNA, 100% invented identity (name, logo, badge).
  Real brand names or logos are explicitly forbidden.
- **GPL repos (Habbo emulators) are read-only reference.** Study mechanics and data architecture only. Never ship their code, art, names, or data.
- **No Sulake art/code/names.** Our art is 100% ours. "Habbo" appears only in docs as reference.
- **IA-generated art** (Meshy/Rodin) only for hero landmarks, with manual editing. Never for system assets.

## 18+ content direction (in design)

The game is 18+ by gate. Content can include adult themes (bars, smoking, nightlife, mature
social dynamics) in the spirit of GTA's city simulation. The boundary between "mature slice of
life" and "crime sandbox" is a design decision still open — currently leaning toward the former
(social sim with real-world edge, not a violence game). Registered in `docs/DIRECTION.md`.

## CI/CD

**On every push to `main`:**
1. `npm run ci` — syntax check (`scripts/check-syntax.mjs`) + asset manifest validation (`scripts/validate-assets.mjs`)
2. GitHub Pages deploy (`scripts/build-site.mjs` → `dist/`) — prototypes go live at `canedoga.github.io/tinycity/`

**Planned:** PR preview deploys (Vercel or Cloudflare Pages for per-PR URLs).

**To run locally:** `npm run ci` (zero deps, Node.js only).

## Plane workflow

Project identifier: `TINYCITY`
Use Plane for tracking phases, epics, and tasks. Keep it lean:
- **Epics** = major deliverables (e.g., "Forge v1", "First Colyseus room", "Catálogo v1")
- **Tasks** = concrete units of work (e.g., "Bake makeCar → sprite atlas", "Add walk animation frames")
- **States:** Backlog → In Progress → Done. No elaborate Kanban.
- Don't create tasks for things already done — Plane tracks forward work.

## Docs map

| Doc | Purpose |
|---|---|
| `docs/DIRECTION.md` | Locked game design: core loop, scope, risks, what's in/out |
| `docs/RENDERING.md` | Rendering pipeline decision with sourced research |
| `docs/AESTHETIC.md` | Visual target, HD-2D references, proportion rules |
| `docs/ASSETS.md` | Art pipeline, style contract, look strings, Habbo comparison |
| `docs/STACK.md` | Stack decisions (TS, Colyseus, Postgres, etc.) |
| `docs/BUSINESSES.md` | Playable business system design (reference, not committed) |
| `data/research/` | Full research reports with source/confidence tables |

## For AI agents working on this repo

- Read `docs/DIRECTION.md` before making design decisions — most are already locked.
- Read `asset-spec.js STYLE` before writing any rendering or asset code.
- Run `npm run ci` before committing. If it fails, fix it.
- Use look strings for all system assets. Don't hardcode colors/poses.
- Commit messages: conventional commits (`feat`, `fix`, `docs`, `refactor`).
  Portuguese in body is fine. Subject in English.
- Don't create planning documents. Work from conversation context and existing docs.
- Don't restructure the codebase without asking. The flat `prototypes/` layout is intentional for this phase.
