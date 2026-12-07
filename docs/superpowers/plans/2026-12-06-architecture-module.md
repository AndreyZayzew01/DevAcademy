# Architecture Module Implementation Plan

> **For agentic workers:** Use the plan task by task with review checkpoints. Work is organized into the user-requested internal stages A–H and progress is tracked in `MODULE_04_PROGRESS.md`.

**Goal:** Deliver the architecture learning module m04 and its local, deterministic Architecture Lab without losing profile data.

**Architecture:** Reuse the typed content catalog and lesson routes. Keep educational theory in Markdown; add persistent lab data through a backward-compatible profile migration; implement simulation logic as typed deterministic domain models with focused UI.

**Tech Stack:** React 19, TypeScript, React Router, Zustand, Zod, Vite, Vitest, Playwright.

## Global Constraints

- Russian language for UI and study materials; new technical terms explain the English name, meaning and practical example.
- Do not change IDs of existing published materials or delete user progress.
- Read and validate legacy profile JSON and test migrations for schema changes.
- Do not execute user code or connect simulations to real infrastructure.
- Validate content, run unit tests and build; run E2E for study-flow changes.
- Keep simulation outcomes deterministic, bounded and visibly labeled as educational models.

---

### Task A: Foundation lessons and request-flow slice

**Files:** `src/content/architecture/*.md`, `src/content/architecture/index.ts`, `src/content/index.ts`, `src/study/ArchitectureLab.tsx`, `src/main.tsx`, `src/study/study.css`, tests, `MODULE_04_PROGRESS.md`.

- [ ] Publish five foundational lessons under stable m04 lesson IDs.
- [ ] Add six practical assignments and five interview questions per lesson, with rubrics and objective keys only where deterministic.
- [ ] Add a step-controlled request/response simulation with selectable failure point, diagnosis and reset.
- [ ] Validate the route, catalog and simulation behavior; update progress.

### Task B: Interaction and infrastructure

- [ ] Publish topics 6–13 with practical and interview material.
- [ ] Implement typed models and tests for load balancer, cache and protocol/request exercises.
- [ ] Add responsive interactions and integration into m04 navigation.

### Task C: Distributed systems models

- [ ] Publish topics 14–20.
- [ ] Implement event delivery, Kafka offsets/groups, consistency, transaction, Saga, concurrency and circuit breaker models with bounded virtual time.
- [ ] Add model invariants and repeatable fault scenarios.

### Task D: Observability and design

- [ ] Publish topics 21–22 with primary references.
- [ ] Implement local log/trace viewer with seeded synthetic data; diagram authoring is part of Task E.

### Task E: Architecture Lab and persistence

- [ ] Extend user profile with a new schema version; preserve migrations from V1–V3.
- [ ] Validate bounded user diagrams, connections, test boundaries, notes and experiment snapshots.
- [ ] Add local save/load, duplicate, undo/redo and supported JSON/Mermaid export.

### Task F: Testing design and final project

- [ ] Publish topics 23–24 and integrate with QA Workspace using existing project artifacts where practical.
- [ ] Add fault injection and test-boundary authoring.

### Task G: Interview and exam

- [ ] Ensure 120 question records and 120 practical records across lessons.
- [ ] Add interview mode, system-design tasks and exam using existing assessment/progress conventions.

### Task H: Quality

- [ ] Run `npm run validate:content`, `npm test`, `npm run build`, and `npm run test:e2e`.
- [ ] Review direct routes, persisted legacy progress, light/dark themes and narrow screens.
- [ ] Update README and progress with verified counts and known limitations.
