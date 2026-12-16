# Senior IT Architect PRD Review — Issue #1 (ADA / WCAG 2.1 Level AA)

**Reviewed Artifact:** [`02A-PRD.md`](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md)  
**Grounded Repo Map:** [`01-repo-map.md`](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md)

The proposed PRD accurately captures baseline WCAG 2.1 AA deficits and respects frozen repository paths, but several architectural, build-boundary, token-contract, and concurrency/lifecycle gaps must be resolved before implementation.

---

## Blockers

1. **Unresolved Auth-Bootstrap Deadlock in Live Cypress E2E Gate (`BR-13`, Sections 3 & 4)**

    - **Evidence:** [`.github/workflows/main.yml`](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L45-L53) (frozen) boots `packages/server` via `pnpm start` with no seeded auth session, while [`RequireAuth.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/RequireAuth.jsx#L46-L48) redirects all unauthenticated routes in [`MainRoutes.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/MainRoutes.jsx) and [`CanvasRoutes.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/CanvasRoutes.jsx) to `/login` ([`login.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/auth/login.jsx)) -> `/organization-setup` or `/signin`. This is why both existing Cypress specs ([`apikey.cy.js`](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js#L1-L3) and [`variables.cy.js`](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/2-variables/variables.cy.js#L1-L3)) are completely commented out, and `packages/server/src/enterprise/**` is frozen/commercial-licensed.
    - **Impact:** `cypress-axe` specs targeting dashboard, canvas editor, chat popup, credentials, API keys, and settings will redirect to setup/login and fail CI unless an explicit, idempotent auth-bootstrap/fixture contract is defined.
    - **Mitigation:** Specify a deterministic Cypress auth-bootstrap contract in `packages/server/cypress/support/` (programmatic first-run org-setup + login via existing public endpoints with idempotent handling for already-initialized DBs and cleanup, or `cy.intercept` fixtures for authenticated UI audits) without modifying `.github/workflows/**` or `packages/server/src/enterprise/**`.

2. **Mode-Coupled Color Token Architecture Breaks Dark Mode When Fixing Light Mode (`BR-09`, Section 4)**

    - **Evidence:** [`palette.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/themes/palette.js#L14-L53), [`tokens.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/theme/tokens.ts#L160-L197) (consumed directly in [`createAgentflowTheme.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/theme/createAgentflowTheme.ts#L20-L28)), and [`packages/observe/src/core/theme/tokens.ts`](file:///home/runner/work/Flowise/Flowise/packages/observe/src/core/theme/tokens.ts#L125-L139) store `primary`, `error`, `success`, and `warning` as **single scalar hex strings** shared across light and dark modes (only `secondary` is mode-split).
    - **Impact:** Darkening scalar tokens (`#2196f3` -> `#1565c0`, `#f44336` -> `#c62828`) achieves 5.6–5.75:1 on `#ffffff` light surfaces but drops contrast on `#191b1f`/`#23262c` dark surfaces to ~3.1:1 (failing WCAG 1.4.3). Conversely, converting `tokens.colors.semantic.*` directly into `{ light, dark }` objects breaks [`tokens.test.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/theme/tokens.test.ts#L80-L89) and `packages/observe` parity.
    - **Mitigation:** Define an explicit mode-split palette contract in [`palette.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/themes/palette.js) and [`createAgentflowTheme.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/theme/createAgentflowTheme.ts), keeping `packages/agentflow` and `packages/observe` synchronized and verified by automated light-and-dark contrast matrix tests.

3. **`packages/ui` Jest `jsdom`, pnpm Isolation, and Babel/ESM Transform Gaps (`BR-13`, Sections 3 & 6)**
    - **Evidence:** Adding `"test:coverage": "jest --coverage"` to [`packages/ui/package.json`](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L111-L118) plugs `packages/ui` directly into [`.github/workflows/main.yml`](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L37). Currently:
        1. Under pnpm strict dependency isolation, `packages/ui/package.json` does **not** declare `jest-environment-jsdom` or `jest-axe`, and pins legacy `@testing-library/jest-dom@^5.11.10` / `@testing-library/user-event@^12.8.3` (mismatching `packages/agentflow`'s v6/v14).
        2. [`packages/ui/package.json`](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L119-L131) lacks `{ "runtime": "automatic" }` on `@babel/preset-react`, causing `React is not defined` in JSX components written for Vite (e.g., [`MainLayout/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/index.jsx)).
        3. [`packages/ui/jest.config.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/jest.config.js#L13) sets `transformIgnorePatterns: ['/node_modules/']`, which cannot parse ESM-only dependencies (`@tiptap/*`, `lowlight`, `react-markdown`, `rehype-*`, `remark-*`, `uuid` v10, `axios` 1.15.0) without explicit CJS mocks/transforms (unlike [`packages/agentflow/jest.config.js`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/jest.config.js#L19-L25)).
    - **Mitigation:** Specify exact devDependency additions, Babel automatic runtime config, ESM mock/transform mappings, and `_themes-vars.module.scss` token mocks in `packages/ui/jest.config.js` before enabling `test:coverage`.

---

## Majors

1. **Dual E2E Framework Sprawl & Cross-Package Boundary Coupling (`BR-13`)**

    - Mandating _both_ `cypress-axe` inside `packages/server/cypress/e2e/` (coupling UI a11y dependencies into the backend `flowise` package) and a separate `@axe-core/playwright` stack that is **not executed by `.github/workflows/main.yml`** doubles browser binaries, auth fixtures, and maintenance while exposing Playwright specs to silent bit-rot. Standardize on one CI-gated E2E harness.

2. **Three-Canvas Divergence & Arrow-Nudge Dirty-State / Event-Storm Defect (`BR-01`, Sections 4 & 7)**

    - Three unshared ReactFlow v11 canvases exist: legacy Chatflow v1 ([`packages/ui/src/views/canvas/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L119-L164), where `onConnect` mutates typed `inputAnchors`/`inputParams` with `{{sourceNodeId.data.instance}}`), in-app Agentflow v2 ([`packages/ui/src/views/agentflowsv2/Canvas.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L131-L172)), and embeddable `@flowiseai/agentflow` ([`useFlowHandlers.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/hooks/useFlowHandlers.ts#L48-L106)).
    - Critically, [`useFlowHandlers.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/hooks/useFlowHandlers.ts#L114-L124) explicitly excludes `position` changes (`c.type !== 'position'`) in `handleNodesChange` and relies on `handleNodeDragStop` to fire `setDirty(true)` and `onFlowChange`. Arrow-key nudging will either silently fail to mark flows dirty or trigger 30Hz `onFlowChange` storms on key-repeat unless committed on `keyup` / 250ms debounce with debounced live-region announcements.

3. **Multi-Instance Embeddability, `readOnly` Guard & Rapid-Insertion ID Collisions (`BR-01`)**

    - [`Agentflow.tsx`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L219-L228) attaches `document.addEventListener('keydown', ...)` globally without `readOnly` or container-focus scoping. Adding canvas shortcuts at `document` level breaks isolation when multiple `<Agentflow />` instances coexist or are embedded in host apps.
    - [`useFlowHandlers.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/hooks/useFlowHandlers.ts#L169-L208) reads closure `nodes` for `checkNodePlacementConstraints` and `getUniqueNodeId` outside `setLocalNodes(currentNodes => ...)`, so rapid/held keyboard activations collide on node IDs; [`Canvas.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L424-L441) mutates `node.data.selected` in place inside `setNodes`. Guard `e.repeat`, enforce `readOnly`, compute IDs/staggered offsets atomically, and deduplicate edges idempotently.

4. **Validation & Call-Ordering Preconditions Before Expensive LLM/Canvas Mutations (`BR-01`, `BR-06`, `BR-12`)**

    - Explicitly require deterministic client-side checks (`readOnly`, node placement constraints, `isValidConnection`/`isValidConnectionAgentflowV2`, cycle/duplicate checks, required form inputs) to run _before_ mutating canvas state, shifting focus, or invoking expensive LLM endpoints (`GenerateFlowDialog.tsx`, `ChatMessage.jsx` `/api/v1/internal-prediction/*`), announcing rejections via `role="alert"` without moving focus to nonexistent nodes.

5. **Missing Latency, Retry, Disconnect & Payload-Cap Budgets for SSE Live Regions & CI (`BR-12`, `BR-13`)**

    - [`ChatMessage.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ChatMessage.jsx#L1124-L1215) uses `@microsoft/fetch-event-source` (auto-retrying on disconnect and emitting `start`, `token`, `thinking`, `agentFlowEvent`, `error`, `abort`, `tts_*`, `end`, `onclose`). BR-12 must define reconnect deduplication (preventing repeated "Assistant is generating" loops), terminal announcements on `abort`/`onclose`, bounded status cadence for 60s+ agent runs, and a payload size cap on final `aria-live` text to avoid VoiceOver/NVDA speech queue lockups.
    - BR-13 also needs CI wall-clock budgets and `axe.run()` scoping so sequential `pnpm test:coverage` + Cypress execution stays safely within [`.github/workflows/main.yml`](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L52) limits.

6. **Incomplete Layout Landmark Coverage (`AuthLayout`, `MinimalLayout`) & Async `document.title` Race (`BR-03`, `BR-08`)**

    - BR-03 only covers [`MainLayout/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/index.jsx). Both [`AuthLayout/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/AuthLayout/index.jsx) (bare `<Box>`) and [`MinimalLayout/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MinimalLayout/index.jsx) (bare Fragment wrapping [`CanvasRoutes.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/CanvasRoutes.jsx) and [`ChatbotRoutes.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/ChatbotRoutes.jsx)) lack `<main>` landmarks, failing `axe-core` `landmark-one-main`/`region`.
    - BR-08 omits `ChatbotRoutes.jsx` (`/chatbot/:id`) and must guard async `getSpecificChatflowApi` title updates against stale overwrites after rapid route navigation.

7. **`notistack` v2.0.4 Live-Region & Action-Button Architecture Limitation (`BR-04`, `BR-12`)**
    - [`packages/ui/package.json`](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L84) pins `notistack@^2.0.4` (no v3 `Components` slot API), [`useNotifier.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/useNotifier.js) forwards caller `options` directly, and call sites (e.g., [`Canvas.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L381-L405)) pass inline unlabeled `<Button><IconX /></Button>` actions. Centralize accessible toast rendering / Redux-driven polite & assertive live announcements instead of patching individual callers.

---

## Minors

1. **Inaccurate File Paths in Section 3 Scope:** `ValidationFeedback.tsx` is at [`packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx) (not `src/features/validation/`; [`packages/agentflow/.eslintrc.js`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/.eslintrc.js#L1) restricts features to `canvas`, `generator`, `node-editor`, `node-palette`). `ValidationPopUp.jsx` is at `packages/ui/src/views/chatmessage/ValidationPopUp.jsx` (not `views/agentflowsv2/`).
2. **Incomplete `<audio>` Inventory & WebVTT Memory Lifecycle (`BR-07`):** Also audit [`AudioWaveform.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/extended/AudioWaveform.jsx#L210) and [`TextToSpeech.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/extended/TextToSpeech.jsx#L630). Prefer sanitized, size-capped `data:text/vtt;charset=utf-8,...` tracks over `blob:` URLs to avoid `URL.revokeObjectURL` leaks (pending CSP `media-src` verification).
3. **JS-Driven Animations Outside CSS `prefers-reduced-motion` (`BR-11`):** Guard `react-rewards` 150-particle confetti in [`Canvas.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L471-L485) and `framer-motion` animations in [`NavMotion.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/NavMotion.jsx) / [`AnimateButton.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/button/AnimateButton.jsx) via `matchMedia('(prefers-reduced-motion: reduce)')` / `<MotionConfig reducedMotion="user">`.
4. **Detached Focus-Return Fallbacks (`BR-06`):** Define deterministic fallback focus targets (next sibling item, canvas container, or `#main-content`) when a dialog trigger unmounts prior to close (e.g., item deletion in `ConfirmDialog.jsx`).

---

## Architecture Open Questions for Gate #1

1. **E2E Auth-Bootstrap & Single-Harness Decision:** How should `cypress-axe` authenticate against fresh `pnpm start` in frozen `.github/workflows/main.yml` (programmatic first-run org-setup + login with DB cleanup vs. `cy.intercept` route fixtures), and should we drop the ungated Playwright duplicate stack?
2. **Mode-Split Theme Token Strategy:** Should `primary`/`error`/`success`/`warning` palettes be split into explicit `{ light, dark }` mode variants across `packages/ui`, `packages/agentflow`, and `packages/observe` (updating `tokens.test.ts` and `cssVariables.ts` in lockstep), or use additive dark-mode text/fill tokens to keep scalar `Tokens` fields backward-compatible?
3. **Legacy Chatflow v1 vs. Agentflow v2 Connection Scope:** Given typed multi-port `inputAnchors` in `packages/ui/src/views/canvas/index.jsx`, should legacy Chatflow v1 receive full multi-port keyboard handle connection parity or a scoped node-level "Connect Input/Output" selector?
4. **CSP Headers for WebVTT Captions:** Does `packages/server`'s HTTP header configuration allow `data:text/vtt` or `blob:` under `media-src` / `default-src`?
5. **Streaming Live-Region Budget for Long-Running Agentflows:** What periodic status cadence (e.g., max 1 polite update per 10–15s on stage transitions) and final announcement character cap (e.g., 500–1000 chars + transcript pointer) should govern 60s+ streaming agent responses?
