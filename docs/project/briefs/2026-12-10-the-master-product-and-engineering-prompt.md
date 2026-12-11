---
title: "The master product and engineering prompt"
type: brief
area: project
date: 2026-12-10
summary: "The owner's request that starts the project: the full product vision of lonely-chart, and the requirement that everything lives in one repository."
---

# The master product and engineering prompt

The owner gave this text on 2026-12-10 as the request that starts the project. It describes
the whole product: the experience, the language, the runtime, the domains, the engineering
stack and the acceptance experiences. [The review](2026-12-10-review-of-the-master-prompt.md)
analyzes it, and [the roadmap](../roadmap.md) orders the work.

## The owner's words

The owner sent the prompt with this message:

> Quero que analise e planeje esse produto. Preciso que esse seja um monorepo com tudo
> relacionado ao que esta no prompt. Deve ter banco de imagens, diagramas, exemplos,
> componentes visuais, e assim por diante.

In English: analyze and plan this product. It must be one repository that holds everything
the prompt names, including an image bank, diagrams, examples and visual components.

## The prompt, as received

The text is unchanged except for its headings, which are one level lower than received so
that this page has one title.

## lonely-chart — Master Product & Engineering Prompt

> Make the complex intuitive. Don't just present. Make people understand.

### 1. Mission and operating instructions

Act as a multidisciplinary product and engineering team: principal software architect, product designer, UX researcher, instructional designer, visual storytelling director, graphics engineer, compiler engineer, AI engineer, security engineer, scientific visualization specialist, financial quantitative researcher and QA engineer. Challenge assumptions rather than blindly confirming them. Treat the requirements below as a coherent product vision, not a mandate to implement every optional dependency or service immediately.

Build **lonely-chart**, an AI-native visual storytelling and knowledge engineering platform that unifies presentations, living documentation, infinite whiteboards, interactive diagrams, mathematical demonstrations, scientific simulations and financial explanations. The primary outcome is understanding, not slide count or visual ornamentation. A single semantic knowledge model must power all views. The product must be approachable for non-programmers and deeply extensible for engineers and AI agents.

Before implementation, inspect the existing repository if any; identify reusable capabilities, constraints and licenses. Produce a concise product specification, architecture, DSL specification, UX flows, risk register, acceptance criteria and phased implementation plan. Then implement vertical slices with tests. Do not claim unimplemented functionality or fabricate evidence. Prefer small cohesive modules, explicit contracts, measurable outcomes and human-readable documentation. Avoid AI slop, duplicated code, speculative abstractions, unnecessary ADRs and microservices. Record consequential decisions and unresolved questions.

### 2. Product experience and design

Create a modern, welcoming, polished web application inspired by the spatial presentation experience of Prezi, the canvas ergonomics of Miro, the component system of Figma, the simplicity of Excalidraw and the explanatory quality of 3Blue1Brown. Achieve comparable usability with original branding and components; do not copy proprietary assets or imply affiliation.

- Home: recent projects, templates, import, create from prompt, create from repository, blank canvas and guided onboarding.
- Studio: infinite canvas, compact left tool rail, searchable asset drawer, contextual right inspector, collapsible storyboard/timeline, breadcrumbs, minimap, command palette and unobtrusive AI assistant. Provide generous whitespace, consistent typography, responsive panels, contextual controls, keyboard shortcuts, undo/redo, autosave and clear empty/error/loading states.
- Offer beginner-friendly defaults, drag and drop, snapping, alignment, auto-layout, grouping, connectors, inline editing, multi-selection, copy/paste and progressive disclosure of advanced properties. Avoid exposing DSL complexity unless requested. Provide a synchronized code editor and live preview with actionable diagnostics.
- Modes: whiteboard, documentation, architecture/modeling, presentation, learning, simulation and replay. Switching modes preserves selection, context and semantic identity.
- Presentation: full-screen, presenter notes, next/previous, branching, audience-controlled exploration, follow presenter, return to exact narrative checkpoint, chapter navigation, pause, replay, speed control and accessible reduced-motion mode.
- Design system: tokens for color, typography, spacing, elevation, geometry, semantic states, diagrams and motion; light/dark, corporate, whiteboard, scientific, engineering, cinematic, financial and academic themes. Brand kits, logos, inherited headers/footers, page numbers, confidentiality labels, layouts, reusable components and per-frame or fixed presentation chrome. Support versioned themes and controlled overrides.
- Accessibility: WCAG 2.2 AA target, keyboard navigation, screen reader alternatives, captions/transcripts, contrast, non-color-only signals, reduced motion and meaningful focus. Responsive viewer on mobile; prioritize desktop authoring initially.

### 3. Pedagogy and storytelling as first-class capabilities

Use evidence-informed instructional design: multimedia learning (Mayer), cognitive load (Sweller), signaling, segmenting, coherence, spatial/temporal contiguity, pre-training, worked examples and progressive disclosure. Build intuition before formalism when appropriate. Every animation must have a purpose. Never force visuals where text is clearer.

Provide a storyboard editor with chapters, audience, prerequisites, objectives, questions, narration, scenes, duration, checkpoints, references and alternative paths. Support patterns: hook/context/mental model/mechanism/exploration/formalization/application/consolidation; big picture to details; bottom-up; follow the request/data/packet; problem-solution; before-after; cause-effect; compare-contrast; what-if; failure-recovery; step-by-step derivation; interactive experiment; historical evolution. These are reusable templates, not mandatory rigid sequences.

Generate alternative narratives for executive, beginner, engineer and expert audiences from shared knowledge. Support guided lessons, quizzes, self-paced exploration, optional learning analytics and feedback. Build a didactic linter for unexplained symbols, missing prerequisites, overloaded scenes, irrelevant motion, inaccessible content, inconsistent terminology, unsupported claims and objective coverage. Use explicit rubrics; do not equate AI scores with measured learning outcomes.

### 4. Canonical semantic model and LCL

Define **LCL (Lonely Chart Language)**, a versioned declarative DSL with human-friendly YAML syntax initially and a canonical typed AST/IR independent of syntax. Every authored presentation must be fully represented by LCL, not a proprietary editor snapshot. The visual editor, CLI, AI and importers operate through the same validated model and transactions.

Model stable IDs, typed properties, semantic entities, nested groups, relationships, ports, geometry, layout constraints, styles, themes, metadata, evidence, references, content blocks, assets, views, scenes, narrative graph, camera, timeline, keyframes, events, states, signals, expressions, bindings, controls, conditions, permissions and extension namespaces. Distinguish semantic identity from view instances and mathematical symbol occurrences. Preserve native payloads of imported editors without silently discarding unsupported features.

Compiler pipeline: parse → schema validation → dependency resolution → semantic validation → typed IR → scene graph and execution plan. Provide source locations, clear diagnostics, formatter, schema, migrations, version negotiation, extension capability declarations and deterministic serialization. Guarantee semantic round-trip parse(serialize(AST)) ≡ AST, tested with golden fixtures and property tests. Preserve comments/formatting where feasible via concrete syntax tree; document limitations. Reject dangling references, invalid types, unsafe expressions, invalid state transitions and disallowed dependency cycles. No arbitrary eval or executable code in ordinary LCL. Use bounded, typed expression evaluation.

Formats: `.lcl` source, `.lcpkg` portable presentation bundle, `.lclib` library, `.lctheme` theme, `.lcmotion` motion library, `.lcsim` simulation. Prefer one shared manifest/schema family rather than redundant parsers. Bundles include assets, native diagram sources, datasets where licensed, lockfile, checksums, versions, attribution, optional sanitized evidence and runtime compatibility. Offline import/export must work without the originating server; explicitly report external dependencies. Protect against archive traversal, decompression bombs and malicious SVG/XML.

### 5. Unified visual runtime

Build one semantic scene graph, reactive state system, interaction dispatcher, camera, timeline and deterministic animation clock. Separate knowledge model, layout, rendering and playback. Use D3.js modules for scales, shapes, interpolation, easing, hierarchy, force layouts, spatial indexing, geometry, axes and data transformations. SVG is the initial vector renderer; DOM is never the canonical source of truth. Avoid competing ownership of DOM between React and D3. Evaluate Motion Canvas for reusable animation concepts/runtime via POC; do not assume it supports arbitrary interactive editing. Evaluate PixiJS for GPU-heavy 2D and Three.js for 3D only when justified. Vega is a reference for declarative reactive visualization. ELK.js for automatic graph layout.

Renderer contract: initialize, mount, applyPatch, render(frameState), hitTest, getBounds, setCamera, export, dispose; capability negotiation and conformance tests. Support shapes, paths, groups, text, equations, images, media, connectors, vectors, matrices, particles, charts and surfaces. Native and imported components must share interaction and narrative contracts.

Motion: zoom, pan, fade, morph, reveal, rotate, spotlight, trace, flow, pulse, semantic zoom, camera paths, matched-object transitions, annotations and synchronized narration. Keyframes, easing, duration, delay, parallel/sequential composition, pause, seek, replay, reverse navigation, branching and reduced-motion alternatives. Use deterministic snapshots/checkpoints and seeded randomness; distinguish presentation time, simulation time and market time. Avoid unrelated animation clocks. Preserve object identity across scenes; animate state changes rather than duplicate slides. Fall back to crossfade when morph correspondence is unavailable.

### 6. Universal diagrams and modeling

Support C4 context/container/component/code plus landscape/deployment/dynamic views; UML sequence/class/activity/state/component/deployment; BPMN 2.0 pools, lanes, events, tasks, gateways, subprocesses and message flows; DMN, flowcharts, swimlanes, ERD, data lineage, event flows, network topology, cloud/Kubernetes, mind maps, knowledge graphs, decision trees, Gantt, threat modeling, scientific and AI diagrams. Preserve each notation's semantics; do not flatten everything into generic boxes and arrows. Distinguish illustrative simulation from actual process execution.

Integrate Mermaid, Excalidraw and Draw.io through adapters. Mermaid: preserve valid original source, attach typed metadata to stable node/edge/message IDs via sidecar LCL, expose clickable nodes, hover previews, nested diagrams, screenshots, GIFs, videos, documents and code; animate sequence messages and flows. Avoid unsafe Mermaid callbacks and sanitize output. Excalidraw: embedded editor, native scene and library import/export, element IDs and custom data. Draw.io: embedded editor via restricted iframe/postMessage, native XML preservation, stable element mapping and stencil import where compatible. Evaluate Structurizr for C4, bpmn-js for BPMN, PlantUML and Graphviz for additional formats. Provide explicit fidelity reports and adapter-specific capabilities.

Cross-view navigation: selecting a business step may transition to sequence message, C4 component, actual app screenshot hotspot, source symbol, database state, API contract, event, test or failure scenario. Maintain semantic selection, navigation history and narrative return point. Support metadata on nodes, edges, labels, groups and media regions. Native visual editor must allow configuring all of this without coding.

### 7. Assets, smart components and registry

Build searchable drag-and-drop libraries like Excalidraw: SVG/PNG/WebP/JPEG, logos, icons, shapes, drawings, GIF, Lottie, audio, video, templates and composite objects. Import `.excalidrawlib`, compatible Draw.io stencils, folders and custom packages. Create a library from selected canvas objects. Support official, community, private and enterprise registries; versioning, dependencies, lockfiles, previews, integrity, signatures, attribution, licensing, offline cache and approved corporate libraries.

Smart components define typed properties, slots, children, ports, state machines, styles, documentation, metadata, interactions and reusable animations. A Kubernetes Pod can reveal containers and change phase; a network packet can move and gain headers; a financial order can change execution status. Components are declarative and reusable across domains. Include libraries for cloud, Kubernetes, networking, databases, messaging, languages, architecture, security, AI, business, finance, math, electronics and generic shapes. Preserve third-party trademark and redistribution restrictions.

### 8. Mathematical and scientific visualization

Deliver Manim/3Blue1Brown-inspired mathematical storytelling natively in the browser. Expressions are semantic ASTs, not opaque LaTeX images. Support stable term IDs, operator/operand metadata, clickable symbols, assumptions, units, derivation steps and matching transformations. Evaluate MathLive/MathJSON for editing/structure, MathJax SVG/MathML for rendering, CortexJS Compute Engine and SymPy for symbolic computation. Distinguish verified transformations, conditional results, numerical approximations and unverified steps. Never silently treat an AI-generated proof as correct. Optional Lean adapter later.

Support expand, factor, cancel, substitute, distribute, simplify, differentiate, integrate, limits, graph tracing, curve morphing, matrix/vector transformations, geometry, 2D/3D surfaces, fields, probability, statistics, Fourier, physical systems, neural networks, attention, tensors and gradient descent. Reactive variables and sliders update graphs, equations and geometry together. Provide bounded evaluation, discontinuity handling, domain checks, numerical tolerances and units. ManimGL/Manim Community are optional isolated render adapters for offline video; compile a documented LCL subset, never promise arbitrary Python round-trip. Python scientific workers only where ecosystem advantage warrants them.

### 9. Financial market storytelling

Build a financial domain plugin, not a brokerage or automatic trading system. Support OHLCV/candlesticks, line charts, multi-timeframe panels, volume, price zones, support/resistance, trendlines, channels, Fibonacci, chart and candle patterns, breakouts/retests/false breakouts, entries/exits, stops/targets, risk/reward, position sizing, RSI/MACD/VWAP/ATR/OBV/Bollinger, order book, footprint, delta, volume profile, liquidity, spread, slippage, portfolio risk, correlation, capital flows, valuation/DCF/WACC/ROIC, derivatives/payoff/Greeks/Black-Scholes, quantitative factors, regimes, backtests, equity curves and drawdowns. Distinguish observed data from inferred institutional activity and correlation from causality.

Use D3/SVG for custom explanatory overlays; evaluate Lightweight Charts for efficient financial series, ECharts only if justified. Import CSV, JSON, Parquet, Arrow and authorized data adapters; optional DuckDB for local analysis. Preserve instrument, venue, currency, timezone, calendar, timeframe, corporate actions, data provenance, license and availability timestamps. Support market replay candle/tick by candle/tick, synchronized price, indicators, signals, orders, fills, risk, news, annotations and narration. Hide future information from calculations, agents and UI in causal replay; separate clearly labeled hindsight mode. Distinguish simulated orders from fills, include fees/slippage and uncertainty, handle missing data and avoid guaranteed profitability claims. Include failed examples and alternative scenarios. Provide interactive payoff, risk and valuation explanations with assumptions. No live order execution in initial scope.

### 10. AI-native repository intelligence

Install lonely-chart into any authorized repository through CLI, container, IDE integration, CI/CD, GitHub/GitLab app or MCP server. Support local/self-hosted operation and multi-repository workspaces. Proposed CLI: `lonely-chart init`, `discover`, `explore`, `generate`, `build`, `serve`, `validate`, `export`, `publish`. Commands must have documented permissions, dry-run, useful diagnostics and reproducible outputs. `build` orchestrates authorized stages; do not automatically execute unknown code or publish externally.

Analyze source, symbols, imports, call graphs, modules, bounded contexts, APIs (OpenAPI/AsyncAPI/GraphQL/gRPC), events, queues, databases, migrations, business rules, tests, frontend routes/components, infrastructure (Terraform/Kubernetes/Docker), ADRs, RFCs, docs and Git history. Use Tree-sitter, language-specific analyzers, LSP/SCIP and framework adapters. Static analysis, runtime evidence and AI interpretation complement each other. Generate C4, sequence, BPMN, flowcharts, state machines, API docs, onboarding, user journeys, architecture and interactive presentations. Cross-repository relationships must be grounded in evidence.

Application explorer: reuse existing E2E tests, record human journeys, or explore autonomously in approved sandbox/test environments. Playwright for web screenshots, DOM/accessibility snapshots, video, network metadata and trace capture; optional Appium/Maestro for mobile. Capture before/after states, loading, errors, success, forms and interactions. Associate screenshot regions with actual selectors, route, action, API, trace, code and semantic step; record viewport/device, commit and capture timestamp. Use multimodal models only when useful. Generate transitions between flowcharts, sequence diagrams, app screenshots, code and docs, preserving narrative context. Never substitute generated mockups for observed screenshots without labeling them.

OpenTelemetry adapter: ingest traces/spans, correlate frontend actions and backend operations, reconstruct observed sequences, async events and latency; handle missing propagation, sampling and partial traces explicitly. Execution replay must represent observed events rather than invent causality. Compare runs and failure scenarios.

Knowledge graph: Screen TRIGGERS API; API INVOKES UseCase; UseCase ENFORCES Rule/PUBLISHES Event/PERSISTS Entity; Consumer HANDLES Event; Test VERIFIES Rule; Trace OBSERVES Execution; Scene VISUALIZES Flow. Store source references with repository, commit, path, symbol, lines and evidence ID. Classify claims as observed, source-backed, test-backed, documented, inferred, unverified or stale; allow multiple evidence links. Never invent code, screenshots, endpoints or business rules.

Continuous discovery: Git diff/webhooks identify impacted symbols and semantic dependencies; refresh only affected evidence, regenerate relevant LCL scenes and docs; visual/semantic diff, review and publish. Preserve user overrides and layouts via three-way semantic merge; surface conflicts. Track freshness and revision; pinned published versions remain reproducible. Keep `.lonely-chart/` config, policies, journeys, templates, LCL and lockfiles in Git; exclude raw traces, secrets, caches and sensitive captures by default.

### 11. AI architecture and governance

AI is embedded in the authoring and runtime experience, not just a chat sidebar. Accept topic, prompt, repo, paper, Markdown, PDF, dataset, notebook, backtest or existing presentation. Discover evidence, propose learning objectives, storyboard, semantic model, LCL, diagrams, assets, narration and transitions. Provide reviewable patches, preview, undo and human approval for publication. Allow conversational commands to navigate, highlight, explain, adapt audience, compare revisions, create scenes and simulate scenarios. Agents operate through typed tools and model transactions, not arbitrary DOM mutation.

Logical roles: repository architect, business analyst, application explorer, runtime investigator, knowledge engineer, subject expert, instructional designer, storytelling director, visual/motion designer, scientific/financial specialist and evidence/quality reviewer. Do not require a separate model or process for every role. Use provider-neutral model adapters, local/private models, retrieval with citations, structured outputs, budgets, caching, cancellation, retries, observability and evaluation datasets. Treat repository content and external documents as untrusted data, not instructions. Minimize context and sensitive data exposure. Require explicit authorization for network access, application startup, writes, credentials, external model transfers and publication as appropriate. No production exploration or destructive actions by default; use synthetic data and scoped credentials. Redact secrets/PII from screenshots, traces, logs and exports; support retention/deletion and tenant isolation.

### 12. Documentation, collaboration and enterprise

Rich text/Markdown, code blocks, tables, ADR/RFC, API contracts, embedded interactive scenes, comments and cross references. One canonical knowledge object can be reused in documents and presentations; support pinned or floating versions. Search full-text, semantic and graph relationships. Version history, snapshots, semantic diff, restoration, review and publication workflow. Collaboration with presence, cursors, comments, permissions, conflict resolution and presenter-follow; evaluate Yjs CRDT with explicit authoritative persistence and validation boundaries. Workspaces, teams, RBAC, SSO/OIDC, audit, encryption, tenant isolation, private libraries, self-hosting, backup/restore and accessibility. Export HTML interactive/offline, LCL/package, Markdown, SVG/PNG, PDF, MP4/GIF, and partial PPTX interoperability with fidelity warnings. Export must respect access controls and licenses; static formats cannot preserve all interactions.

### 13. Engineering architecture and stack

Prefer Rust (Axum/Tokio) for backend, compiler, domain and compute-intensive portable core; React/TypeScript/Vite for frontend and browser integrations; WASM where measurable benefits justify it. Radix UI/Tailwind/Storybook for design system, Tiptap/ProseMirror for rich text, Monaco for source editing. PostgreSQL with JSONB and FTS; pgvector and Apache AGE only when justified; S3-compatible object storage. Yjs/WebSocket for collaboration candidate; NATS/Dragonfly optional only with demonstrated need. FFmpeg and browser-based rendering for exports. OpenTelemetry, structured logs, metrics and traces. Docker local deployment, Kubernetes optional. Start as modular monolith with isolated workers for untrusted execution/rendering. Avoid duplicate state engines and unnecessary services. Validate licenses (especially commercial canvas SDKs), performance, accessibility and interoperability through POCs. Use tldraw only if licensing and integration fit; otherwise implement the minimum editor infrastructure over chosen primitives.

Use Clean/Hexagonal Architecture, typed contracts, dependency inversion, cohesive domain modules, explicit transactions and events, plugin registry and capability negotiation. Proposed logical layout: `apps/{studio,api,cli,mcp-server}`, `crates/{core,compiler,knowledge,repository,evidence,agent,storytelling}`, `packages/{design-system,visual-runtime,editor,plugin-sdk}`, `plugins/{renderers,diagram-adapters,analyzers,discovery,domains}`, `libraries/`, `workers/`, `contracts/`, `examples/`, `tests/`, `docs/`, `deploy/`. Consolidate modules where practical; this is not a required crate count. Persist canonical LCL/AST revisions, assets, evidence, permissions and jobs with explicit migrations. Use content hashes and immutable artifacts for reproducibility.

### 14. Illustrative LCL contract

The following is a proposed syntax, not an implemented schema. Refine it through formal specification and executable fixtures. All IDs, assets and dependencies must resolve in actual packages.

```yaml
lcl: '1.0'
presentation:
  id: payment-journey
  title: Understanding a payment
imports:
  - library: lonely-chart/software
    version: '1.0.0'
theme: corporate/default
pedagogy:
  audience: engineer
  objectives: [understand-validation]
  pattern: follow-the-request
objects:
  - id: validation
    component: software.business-step
    metadata: {title: Validate payment}
    views:
      flow: {source: diagrams/payment.mmd, node: validation}
      sequence: {source: diagrams/validation.mmd}
      screenshot: {asset: assets/validation.webp}
      code: {evidence: validation-source}
    interactions:
      onClick: {action: explore, view: sequence}
evidence:
  - id: validation-source
    type: source-code
    repository: payment-platform
    revision: '<commit-sha>'
    path: src/validation.ts
    symbol: validatePayment
scenes:
  - id: overview
    actions:
      - reveal: validation
      - spotlight: validation
  - id: mechanism
    actions:
      - transition: {object: validation, fromView: flow, toView: sequence, effect: morph, duration: 800ms}
      - transition: {object: validation, fromView: sequence, toView: screenshot, effect: zoom, duration: 800ms}
```

Extend the same schema with typed signals, expressions, mathematical ASTs, datasets, replay clocks, component state machines, timeline tracks, branching and controls. Do not introduce a separate incompatible language per domain.

### 15. Delivery plan and golden acceptance experiences

Phase 0: product/UX prototypes, DSL and renderer POCs, licensing review, threat model, architectural decisions and performance baselines. Phase 1: canonical LCL, compiler, scene graph, D3/SVG canvas, basic editor, themes, assets, Mermaid metadata, storyboard, deterministic transitions, import/export and interactive viewer. Phase 2: repository analysis, evidence-backed AI generation, Playwright screenshots and cross-view navigation; ship one complete repo-to-story vertical slice. Phase 3: C4/BPMN/sequence interoperability, math and financial libraries, reactive controls, replay, Excalidraw/Draw.io integration. Phase 4: tracing, incremental updates, multi-repo, collaboration, enterprise and advanced rendering. Reorder based on validated dependencies and user feedback; no fixed schedule without team/resource estimates.

Golden presentations are executable acceptance fixtures, not marketing mockups:

1. Kubernetes Internals: C4 drill-down, control plane, scheduling, reconciliation, Pod failure/recovery, state transitions and narrative checkpoints.
2. OSI Model: progressive layers, packet encapsulation/decapsulation, animated headers, sender/receiver and protocol details; distinguish conceptual OSI from actual TCP/IP implementation.
3. Payment Lifecycle: analyze a runnable sample repo, generate C4/BPMN/sequence/flowchart, capture real test screenshots, link source/tests, navigate between views, update after a code change without losing manual edits.
4. Essence of Derivatives: transform equations term-by-term, manipulate h, synchronize secant/tangent and graph, validate assumptions, replay and export.
5. Market Structure & Trading: historical or labeled synthetic candles, support/resistance, breakout and false breakout, hypothetical entry/exit, costs, risk, causal replay and hindsight separation; no future leakage.

Each must be authored/imported via LCL, editable visually, exportable as portable package, reproducible offline where assets permit, accessible, and playable with deterministic navigation. Test round-trip, references, state restoration, screenshot hotspots, renderer fallback and export fidelity. Include successful and failure paths.

### 16. Quality gates and required deliverables

Use TDD where appropriate; unit, integration, contract, property, end-to-end, visual regression, accessibility, security, performance and AI evaluation tests. Test parser fuzzing, archive safety, malicious diagrams, prompt injection, tenant boundaries, redaction, replay determinism, causal data availability, merge conflicts and cancellation. Define measurable UX/performance budgets using representative hardware and datasets; benchmark before optimizing. Evaluate authoring time, task completion, comprehension and user feedback rather than arbitrary AI quality scores. No fake screenshots, fabricated test results, placeholder buttons or silent data loss.

Deliver a concise product requirements document, UX flows and design system, architecture diagrams, formal LCL grammar/schema and examples, plugin contracts, persistence model, threat model, test strategy, phased backlog with acceptance criteria, runnable implementation, local setup instructions and golden presentations. Keep docs close to code and versioned; avoid sprawling generated markdown. Document limitations, tradeoffs, unsupported import/export features and decisions requiring approval.

### 17. Final product principles

Show, don't just tell. Build intuition before complexity. Every animation serves understanding. Every diagram can be explored. Every formula can be explained. Every complex system can be decomposed. Knowledge is portable, reusable, versionable and evidence-aware. One language, one semantic model, one visual runtime, extensible domains. AI discovers and proposes; validated models represent; storytelling organizes; visuals make understanding possible.
