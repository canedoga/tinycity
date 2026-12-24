# AGENTS.md — tinycity

## Project

tinycity (working name — keep until a final name is approved) is a persistent social
multiplayer life and business simulation (18+) set in a fictional coastal city inspired by
Rio de Janeiro.

It combines social presence, personal expression, property ownership, businesses and
player-driven economic relationships. The economy should enrich social life, not replace it.

References: Habbo, The Sims, SimCompanies and Stardew Valley. Use them to understand
successful mechanics, not to reproduce their intellectual property — see the clean-room rule
in `docs/ASSETS.md`.

* Repository: `canedoga/tinycity`, default branch `main`
* Project management: Plane — `TINYCITY`
* CI/CD: GitHub Actions (`.github/workflows/`)
* Preview: `canedoga.github.io/tinycity/`
* Client: desktop-first browser experience, mobile companion later
* Current stage: visual-identity and asset-pipeline prototyping. No production system exists
  yet — no server, no database, no multiplayer code. Treat anything beyond `prototypes/` and
  `scripts/` as design intent, not implemented behavior.

## Context

Read the assigned Plane issue, README and relevant documentation before working.

Inspect existing code, assets, prototypes and tests before introducing new implementations.

The repository and Plane are the persistent project context. Do not rely on previous
conversations being available.

Distinguish implemented behavior, approved decisions, working assumptions, experiments and
future ideas. `docs/DIRECTION.md` marks what's locked versus still open — read it before
making a design call.

## Working principles

* Prefer simple, maintainable solutions appropriate to the current stage of the project.
* Make reasonable implementation decisions independently.
* Prefer small, reversible experiments over premature abstractions.
* Reuse existing systems and assets when appropriate.
* Investigate alternatives when the current approach has measurable limitations.
* Do not introduce paid services or dependencies without approval.
* Avoid unrelated changes and unnecessary complexity.

Existing architectural decisions are the current baseline, not immutable rules. Challenge
them with evidence when appropriate. Seek approval before replacing foundational
architecture or making consequential, difficult-to-reverse changes.

## Game design

The city should be interesting to inhabit, not merely efficient to operate.

Consider how mechanics affect social presence, identity, autonomy, ownership, cooperation
and progression.

Evaluate features through playable prototypes whenever practical. Do not confuse implemented
mechanics with validated player experiences.

Keep the economy configurable and suitable for simulation. Avoid unnecessary currencies,
progression systems and artificial engagement requirements.

Product pillars, anti-goals and the crime/career risk analysis live in `docs/DIRECTION.md` —
this file stays operational, not a game design document.

## Engineering

Follow the existing architecture and relevant technical contracts (`prototypes/asset-spec.js`
for the visual contract, `docs/STACK.md` for the intended stack).

* The server is authoritative over persistent gameplay, ownership, inventory, currency and
  permissions.
* Treat client input as untrusted.
* Economic transactions must be atomic, auditable and safe against duplicate requests.
* Protect persistent state against disconnection, concurrency and partial failures.
* Preserve deterministic asset generation and appearance compatibility.
* Respect intellectual property, asset provenance and licensing requirements.

Apply these invariants where relevant. Do not build infrastructure for hypothetical
requirements prematurely — none of them are implemented yet; they govern the first system
that needs them.

## Quality

Validate changes according to their nature and risk.

* Code: applicable CI checks (`npm run ci`) and regression tests.
* Visuals: comparable captures and inspection against the visual contract (contact sheet from
  `prototypes/asset-lab.html` or the relevant prototype).
* Assets: reproducibility, consistency and runtime suitability (`npm run validate` against
  `data/asset_manifest.json`).
* Performance: reproducible measurements.
* Gameplay: playable experiments and, when available, playtest evidence.
* Multiplayer and economy: authorization, persistence and transaction integrity.

Automated checks do not establish visual quality or gameplay quality by themselves.

Report what was verified, what remains uncertain and any relevant limitations.

## Documentation

Keep documentation concise, accurate and useful to future agents.

* Maintain one primary source for each decision or contract.
* Update affected documentation when behavior or decisions change.
* Consolidate overlapping documents.
* Remove obsolete or redundant documentation after preserving relevant context.
* Prefer existing documents over creating new ones.
* Record significant decisions and their rationale where they belong — see the doc index in
  `README.md`.

Do not create plans, reports, ADRs or additional documentation solely to satisfy a process.

Use relevant industry references when they improve decisions. Do not adopt frameworks as
mandatory rituals.

## Delivery

Work in an isolated branch when changing the project.

Use Plane to maintain task context, acceptance criteria, progress and evidence. Keep issue
detail proportional to the complexity of the work.

Run `npm run ci` before submitting changes. Include visual evidence for meaningful visual
changes.

Link the relevant Plane issue in the PR. Clearly report blockers and unverified assumptions.

Mark tasks Done only when their acceptance criteria are demonstrated.

Do not merge without explicit authorization or an approved merge policy.

Do not expose credentials, change protected infrastructure or perform destructive operations
outside the authorized scope.
