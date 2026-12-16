# QA Analyst PRD Audit — GitHub Issue #1 (ADA / WCAG 2.1 Level AA)

**Audited Document:** [02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md)  
**Grounded Context:** [01-repo-map.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md), [.github/workflows/main.yml](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml), [packages/ui/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/ui/jest.config.js), [packages/agentflow/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/agentflow/jest.config.js), [packages/server/cypress/e2e/1-apikey/apikey.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js)  
**QA Readiness Verdict:** **Changes Requested (3 Blockers, 4 Majors, 3 Minors)** — The PRD has thorough baseline discovery, but several testability, E2E bootstrap, and coverage gaps will block deterministic CI execution if unresolved before engineering starts.

---

## 1. Findings by Severity

### Blockers (Must Resolve Before Implementation)

1. **[B-1] Missing E2E Auth Bootstrap & Deterministic LLM/SSE Stubbing (`BR-12`, `BR-13`)**

    - **Evidence:** Both existing Cypress specs ([apikey.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js#L1-L3) and [variables.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/2-variables/variables.cy.js#L1-L3)) are completely commented out with `TODO: Disabling for now as we need to enable login first`. On a fresh Flowise v3 server started by [.github/workflows/main.yml](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L45-L53), unauthenticated routes redirect via [`RequireAuth`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/RequireAuth.jsx#L46-L48) -> `/login` -> `POST /api/v1/auth/resolve` -> `/organization-setup` (first boot) or `/signin` (initialized DB).
    - **Impact:** New `cypress-axe` specs covering dashboard, canvas, chat popup, and settings will fail immediately on auth redirects, flake on local re-runs when the admin account already exists, or hang/fail in chat tests without real LLM provider API keys.
    - **Required Mitigation:** Specify an idempotent Cypress/Playwright auth bootstrap command (handling both first-boot `/organization-setup` and repeat-run `/signin` via deterministic test credentials) and mandate `cy.intercept` / `page.route` SSE fixtures for `/api/v1/prediction/*` and `/api/v1/internal-prediction/*` so chat streaming and live-region E2E journeys run 100% offline and deterministically.

2. **[B-2] `packages/ui` Jest `jsdom` + `jest-axe` Wiring & Contrast Verification Gaps (`BR-09`, `BR-13`, Section 6)**

    - **Evidence:**
        - [packages/ui/package.json](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L144-L160) does **not** list `jest-environment-jsdom` (pnpm strict isolation prevents borrowing it from `packages/agentflow`), pins legacy `@testing-library/user-event` `^12.8.3` (no `userEvent.setup()`, incompatible with v14 async keyboard APIs), and pins `@testing-library/jest-dom` `^5.11.10`.
        - [packages/ui/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/ui/jest.config.js#L6-L13) has `transformIgnorePatterns: ['/node_modules/']` (will break on ESM deps `uuid` v10, `@tiptap/*`, `react-markdown`, `lowlight`, `tippy.js`), lacks a `canvas` mock (compare [packages/agentflow/src/**test_utils**/jest-environment-jsdom.js](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/__test_utils__/jest-environment-jsdom.js)), and maps `*.scss` to `{}` via `styleMock.js`.
        - Because `styleMock.js` returns `{}`, [`theme()`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/themes/index.js#L16-L68) receives `undefined` hex colors under Jest, AND `axe-core` in `jsdom` **does not run `color-contrast`** (no CSS layout engine).
    - **Required Mitigation:** Explicitly require adding `jest-environment-jsdom` (with `canvas` require stub), upgrading `@testing-library/user-event` (`^14.x`) / `@testing-library/jest-dom` (`^6.x`), configuring ESM mocks/transforms + `ResizeObserver`/`window.matchMedia` setup shims, AND adding a deterministic Node unit test that parses actual hex values from [`_themes-vars.module.scss`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/assets/scss/_themes-vars.module.scss) and [`tokens.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/theme/tokens.ts) to mathematically assert WCAG 2.1 AA contrast (`>= 4.5:1` text, `>= 3:1` UI) in both light and dark modes, backed by real-browser E2E `axe-core` contrast scans in both themes.

3. **[B-3] Zero Real-Browser E2E Target for `@flowiseai/agentflow` & Undefined Cypress vs. Playwright Ownership (`BR-13`)**
    - **Evidence:** As documented in [01-repo-map.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md#L41), `packages/ui` does **not** import `@flowiseai/agentflow`. Running `cypress-axe` against `packages/server` on `http://localhost:3000` only exercises `packages/ui` (Chatflow + Agentflow v2) and **never renders `@flowiseai/agentflow` in a real browser**—leaving `canvas.css`, dark-mode sticky-note contrast, `:focus-visible`, and `prefers-reduced-motion` untested by real CSS layout. Simultaneously, Playwright is not installed in the monorepo and frozen `.github/workflows/main.yml` does not install Playwright browsers or run `pnpm test:a11y:e2e`.
    - **Required Mitigation:** Define an explicit E2E target matrix: (a) Cypress (`cypress-axe`) in `packages/server/cypress/e2e/` gates `packages/ui` routes in CI, and (b) specify how `@flowiseai/agentflow` gets real-browser `axe-core` coverage (e.g., running E2E against `pnpm --filter @flowiseai/agentflow dev:example` or mounting a test harness). Clarify whether Playwright is strictly for local/`blackbox-qa` verification (with exact `start-server-and-test`, `BASE_URL`, and Chromium-only setup) or whether Gate #1 unlocks CI for Playwright.

---

### Majors (Must Tighten Before Engineering Starts)

4. **[M-1] Incomplete Behavioral & Edge-Case Contracts for Keyboard Canvas Authoring (`BR-01`)**

    - `BR-01` needs verifiable invariants for all 3 canvas implementations (`packages/ui/src/views/canvas/`, `packages/ui/src/views/agentflowsv2/`, `packages/agentflow`):
        - **Deterministic staggered insertion:** Define exact offset delta (e.g., `+40px, +40px` modulo wrap) and zoom scaling so consecutive `Enter`/`Space` insertions have predictable non-overlapping positions.
        - **Singleton/constrained nodes:** Define expected behavior when keyboard-inserting a second `startAgentflow` (must reject with `role="alert"` and leave node count unchanged).
        - **Keyboard "Connect output..." edge cases:** Enforce `isValidConnection` identically to pointer drag; define empty-state messaging/disabled state when zero compatible target handles exist; prevent duplicate or cyclic invalid edges.
        - **Shortcut collision guard:** Suppress canvas arrow nudging, `Delete`/`Backspace`, and node cycling whenever a modal `<Dialog>`/popover/drawer is open OR `document.activeElement` is inside `<input>`, `<textarea>`, `<select>`, `[contenteditable="true"]`, `.cm-content` (CodeMirror), or `.ProseMirror` (TipTap).
        - **Post-delete focus restoration:** Move focus deterministically to the next/previous remaining node (or canvas Add Nodes trigger if empty) so focus never drops to `document.body`.
        - **Invalid ARIA nesting in `AddNodes.jsx`:** [AddNodes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/AddNodes.jsx#L663-L670) nests `<ListItem>` inside `<ListItemButton>` (`<li>` inside `role="button"`), which fails `axe-core` list/interactive nesting rules; require `<ListItem disablePadding><ListItemButton ...>`.

5. **[M-2] Missing `<main>` Landmarks on `MinimalLayout` & `AuthLayout` and Omitted `ChatbotRoutes` (`BR-03`, `BR-08`)**

    - [MinimalLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MinimalLayout/index.jsx#L5-L9) (wrapping `/canvas`, `/v2/agentcanvas`, `/marketplace/:id`, `/chatbot/:id`) renders `<><Outlet /></>` with no `<main>` landmark.
    - [AuthLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/AuthLayout/index.jsx#L9-L26) (wrapping `/login`, `/signin`, `/register`, `/organization-setup`) renders a plain `<Box>` (`<div>`), not `<main>`.
    - `BR-08` lists `MainRoutes`, `CanvasRoutes`, `AuthRoutes`, and `ExecutionRoutes`, omitting [ChatbotRoutes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/ChatbotRoutes.jsx) (`/chatbot/:id`).
    - **Required Mitigation:** Add `<main id="main-content" tabIndex={-1}>` to `MinimalLayout` and `AuthLayout` (avoiding `axe-core` `landmark-one-main`/`region` failures on auth/canvas journeys) and map `/chatbot/:id` in `BR-08`.

6. **[M-3] Missing Edge-Case Contracts for WebVTT Captions, Form Errors, and Live Regions (`BR-05`, `BR-07`, `BR-12`)**

    - **WebVTT (`BR-07`):** Specify escaping/sanitization for cue-breaking text (`-->`, `\n\n`, untrusted HTML tags), deterministic `data:text/vtt;charset=utf-8,...` (preferred over `blob:` to avoid `URL.createObjectURL` jsdom gaps and memory leaks—or enforce `URL.revokeObjectURL` on unmount), and test both transcript-present and empty-transcript fallback paths in [ChatMessage.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ChatMessage.jsx#L2235-L2240) and [ViewMessagesDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/ViewMessagesDialog.jsx#L677-L682).
    - **Form error semantics (`BR-05`, WCAG 3.3.1/3.3.3):** Require `aria-invalid="true"` and `aria-describedby` linking invalid inputs to their error messages on auth (`signIn.jsx`, `register.jsx`, `organization/index.jsx`) and node-config forms.
    - **Live regions & `notistack` v2 (`BR-12`):** Define behavior for SSE abort ("Stop generating"), mid-stream HTTP 500/network failure (`role="alert"`), empty-text tool-only response, repeated identical announcements (clearing/re-triggering deterministically without flaky real timers), and verify `notistack` `^2.0.4` renders `role="status"` (`aria-live="polite"`) for non-error toasts vs `role="alert"` (`aria-live="assertive"`) for error toasts.

7. **[M-4] Priority Misclassification of Mandatory WCAG 2.1 AA Criteria & Incomplete Non-Regression Gates (`BR-09`..`BR-13`, Section 6)**
    - `BR-09` (Color Contrast SC 1.4.3 / 1.4.11), `BR-10` (Focus Visible SC 2.4.7), and `BR-12` (Status Messages SC 4.1.3) are mandatory WCAG 2.1 Level AA success criteria (and `BR-09` causes `serious` `axe-core` CI failures), yet are tagged `P1 (Should Have)` alongside `BR-13` (CI gate). Elevate `BR-09`, `BR-10`, `BR-12`, and `BR-13` to `P0 (Must Have)`.
    - Section 6 omits explicit non-regression verification for:
        - `@flowiseai/observe` (`test`, `lint`, `build`) after shared `tokens.ts` sync;
        - [packages/agentflow/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/agentflow/jest.config.js#L45-L65) per-path **80% branch/function/line/statement thresholds** (new untested keyboard branches in `Agentflow.tsx` or `features/canvas/hooks/` will fail CI);
        - `packages/server` Jest tests (`pnpm --filter flowise test`);
        - Root `pnpm lint` Markdown ESLint checks (`plugin:markdown/recommended`) against `docs/accessibility/WCAG-2.1-AA-VPAT.md`.

---

### Minors (Clarifications for Clean Test Authoring)

8. **[m-1] Real-Browser Verification for `:focus-visible` (`BR-10`) & `prefers-reduced-motion` (`BR-11`)**

    - Because `jsdom` does not evaluate `:focus-visible` or CSS `@media (prefers-reduced-motion: reduce)`, explicitly split verification into: (a) unit tests (static assertion for zero bare `outline: none`/`0` rules + mocked `window.matchMedia` test for [`NavigationScroll`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/NavigationScroll.jsx#L11-L17) verifying `behavior: 'auto'` vs `'smooth'`), and (b) browser E2E checks verifying computed focus outlines on Tabbed controls/nodes and suppressed animation durations under emulated `reducedMotion: 'reduce'`.

9. **[m-2] `document.title` Edge Cases (`BR-08`) & AccName Assertion Standard (`BR-04`)**

    - Specify exact titles for unsaved canvases (`/canvas`, `/v2/agentcanvas`), loading/404 flow states, empty/long flow names, and resetting `document.title` when navigating away from a canvas.
    - Standardize unit assertions on Testing Library `getByRole('button', { name: ... })` (computed AccName) rather than raw `aria-label` string checks, accounting for MUI `<Tooltip>` disabled-button `<span>` wrapper behavior.

10. **[m-3] VPAT Structural Acceptance Criteria (`BR-14`) & Mandatory Light + Dark E2E Audits (`BR-09`)**
    - Require `docs/accessibility/WCAG-2.1-AA-VPAT.md` to enumerate all 50 WCAG 2.1 Level A (30) and Level AA (20) success criteria using ITI VPAT 2.4 conformance levels (`Supports`, `Partially Supports`, `Does Not Support`, `Not Applicable`), map each criterion to concrete files + automated/manual test IDs, and pass `pnpm lint`.
    - Explicitly mandate running `axe-core` E2E checks in **both light mode and dark mode** (toggling the header theme switch or `localStorage` customization state).

---

## 2. Compact Acceptance Test Matrix

| BR ID     | Primary Test Layers                                                      | Deterministic Stubs / Fixtures                                                                          | Concrete Verification & Edge-Case Assertions                                                                                                                                                                                                                                                                                                                                                                                               |
| :-------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-01** | Unit (`jsdom` + RTL `userEvent` v14), E2E (Cypress + Agentflow harness)  | Mock ReactFlow store/viewport; synthetic 2-node + singleton-node catalog fixture                        | `Enter`/`Space` inserts node at deterministic staggered coords; `Escape` closes palette & restores focus to trigger; Arrow/Shift+Arrow nudges `16px`/`64px`; shortcuts ignored inside `<input>`/`CodeMirror`/`TipTap`/open `<Dialog>`; "Connect output..." enforces `isValidConnection` & handles 0 targets; `Delete`/`Backspace` deletes node/edge & restores focus; valid `<ListItem><ListItemButton>` markup (`jest-axe` 0 violations). |
| **BR-02** | Lint (`pnpm lint`), Unit (`jsdom` + `jest-axe`)                          | Component props with `jest.fn()` handlers                                                               | Zero `jsx-a11y/click-events-have-key-events` / `no-static-element-interactions` errors or disable comments; interactive controls respond to `Enter` & `Space` (`Space` calls `preventDefault()`).                                                                                                                                                                                                                                          |
| **BR-03** | Unit (`jsdom` + `jest-axe`), E2E (Cypress)                               | Mock Redux store & `MemoryRouter`                                                                       | First Tab stop in `MainLayout` is visible "Skip to main content" link; activation moves `document.activeElement` to `<main id="main-content" tabIndex={-1}>`; Sidebar nav has `aria-label="Primary navigation"` (never `"mailbox folders"`); `MainLayout`, `MinimalLayout`, and `AuthLayout` each expose one `<main>` landmark.                                                                                                            |
| **BR-04** | Unit (`jsdom` + `jest-axe`), E2E (Cypress)                               | Synthetic props/store state                                                                             | All icon-only buttons, header sidebar toggle (`aria-expanded`), dark-mode switch, and snackbar dismiss buttons resolve non-empty accessible names via `getByRole(..., { name })`; all 8 existing `packages/agentflow` tested `aria-label` values remain unchanged.                                                                                                                                                                         |
| **BR-05** | Unit (`jsdom` + `jest-axe`), E2E (Cypress)                               | Mock form/config schemas & invalid submit payloads                                                      | All `<OutlinedInput>`/`<Select>`/`<Switch>`/custom inputs resolve accessible names via `getByLabelText` / `getByRole`; zero dangling `aria-describedby` IDs (`search-helper-text`); zero `'weight'` mislabels; invalid submissions set `aria-invalid="true"` + valid `aria-describedby` error link.                                                                                                                                        |
| **BR-06** | Unit (`jsdom` + `jest-axe`), E2E (Cypress)                               | Open/close state harness with trigger button                                                            | Every `<Dialog>` resolves `role="dialog"` with accessible name (`aria-labelledby` -> existing `<DialogTitle id>`) and valid (or omitted) `aria-describedby`; `Escape` dismisses and restores focus to invoking trigger.                                                                                                                                                                                                                    |
| **BR-07** | Lint (`pnpm lint`), Unit (`node` + `jsdom` + `jest-axe`)                 | Audio message fixtures (with transcript, empty transcript, malicious `-->` / `<script>` text)           | Zero `jsx-a11y/media-has-caption` suppressions; informative `<img>` has non-empty `alt` and decorative SVGs have `aria-hidden="true"`; `<audio>` renders `<track kind="captions">` with valid sanitized WebVTT + visible fallback text when transcript is absent; no leaked blob URLs.                                                                                                                                                     |
| **BR-08** | Unit (`jsdom`), E2E (Cypress)                                            | `MemoryRouter` + mocked `chatflowsApi.getSpecificChatflow`                                              | `document.title` updates on every route (`MainRoutes`, `CanvasRoutes`, `AuthRoutes`, `ExecutionRoutes`, `ChatbotRoutes`), reflects loaded flow name (`<Flow> - Flowise`), uses fallback on unknown/unsaved/empty routes, and resets when navigating away from canvas.                                                                                                                                                                      |
| **BR-09** | Unit (`node` contrast math), E2E (Cypress + Agentflow browser)           | Real SCSS parser on `_themes-vars.module.scss` + direct import of `tokens.ts` (`agentflow` & `observe`) | Mathematical WCAG 2.1 contrast assertions (`>= 4.5:1` normal text/placeholders/button text, `>= 3:1` UI/large text) pass for all light & dark token pairs; `observe` tokens match `agentflow`; real-browser `axe-core` `color-contrast` passes in **both light and dark modes**.                                                                                                                                                           |
| **BR-10** | Unit (static CSS/source audit), E2E (Cypress + Agentflow browser)        | Keyboard Tab traversal across shell, forms, dialogs, canvas nodes                                       | Zero bare `outline: none` / `outline: 0` without `:focus-visible` replacement; Tabbed interactive elements and ReactFlow nodes expose computed visible focus indicator (`outlineStyle !== 'none'` or visible `boxShadow`).                                                                                                                                                                                                                 |
| **BR-11** | Unit (`jsdom` `matchMedia` mock), E2E (browser emulated `reducedMotion`) | Mock `window.matchMedia('(prefers-reduced-motion: reduce)')`                                            | `NavigationScroll` calls `window.scrollTo({ behavior: 'auto' })` when reduced motion is true and `'smooth'` when false; CSS `@media (prefers-reduced-motion: reduce)` suppresses keyframe animations in real browser.                                                                                                                                                                                                                      |
| **BR-12** | Unit (`jsdom` + fake timers), E2E (Cypress with SSE stub)                | Canned SSE stream chunks, abort controller, HTTP 500 stub, validation error fixture                     | Chat container uses `role="log"` + `aria-live="polite"`; announces stream start once and final message on completion (zero per-token live mutations); abort announces cancel (`role="status"`); error/validation announces via `role="alert"`; `notistack` maps non-error -> `role="status"` and error -> `role="alert"`.                                                                                                                  |
| **BR-13** | CI (`pnpm test:coverage` + Cypress Action) & local `test:a11y:e2e`       | Idempotent auth helper + canned flow/SSE fixtures                                                       | `jest-axe` runs in both `packages/ui` and `packages/agentflow` under `pnpm test:coverage`; `cypress-axe` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) fails on any `critical`/`serious` violation across auth, dashboard, canvas, chat popup, and settings in light & dark modes.                                                                                                                                                          |
| **BR-14** | Lint (`pnpm lint`), Manual QA Review                                     | VPAT 2.4 template checklist                                                                             | `docs/accessibility/WCAG-2.1-AA-VPAT.md` covers all 50 WCAG 2.1 Level A & AA criteria with ITI conformance statuses, component/test links, keyboard authoring reference, and passes `pnpm lint`.                                                                                                                                                                                                                                           |

---

## 3. Synthetic Fixtures & `blackbox-qa` Smoke Scenarios

To enable independent `blackbox-qa` verification with zero external dependencies:

1. **Auth Bootstrap Fixture:** Deterministic local admin account (`a11y-qa@flowise.local` / strong password satisfying `passwordSchema`) provisioned idempotently via `/api/v1/auth/resolve` -> `/organization-setup` (if fresh DB) or `/signin` (if existing DB).
2. **Synthetic Flow & SSE Fixtures (`packages/server/cypress/fixtures/`):**
    - `a11y-chatflow.json`: Minimal 2-node Chatflow fixture (`ChatOpenAI` -> `LLMChain`) for canvas keyboard authoring & connection tests.
    - `a11y-sse-stream.txt`: Canned Server-Sent Events stream (`start`, multi-token `token` chunks, `metadata`, `end`) intercepted on `/api/v1/internal-prediction/*` to test `BR-12` live-region cadence and `BR-07` audio/caption playback offline.
3. **Blackbox Smoke Journeys (Run in Light Mode AND Dark Mode):**
    - **Journey 1 (Auth):** Visit `/signin` (or `/organization-setup`) -> trigger validation error -> verify `role="alert"` + `aria-invalid` + `axe-core` 0 critical/serious.
    - **Journey 2 (Shell & Skip Link):** Log in -> press `Tab` once -> verify visible "Skip to main content" -> press `Enter` -> verify focus inside `<main id="main-content">` -> navigate to `/apikey`, `/credentials`, `/variables` -> verify `document.title` updates + `axe-core` pass.
    - **Journey 3 (Keyboard-Only Canvas):** Open `/canvas` and `/v2/agentcanvas` -> open Add Nodes via keyboard -> search, clear search via keyboard button, insert two nodes via `Enter` -> nudge via Arrow keys -> connect via keyboard "Connect output..." -> delete via `Delete` -> verify `axe-core` pass.
    - **Journey 4 (Chat Popup & Live Regions):** Open Chat Popup with intercepted SSE stream -> submit prompt via keyboard -> verify stream-start and completion announcements without token flooding -> render audio upload fixture -> verify `<track kind="captions">` + `axe-core` pass.
    - **Journey 5 (`@flowiseai/agentflow` Standalone):** Launch `packages/agentflow` example app -> run `axe-core` in light and dark mode (including sticky note, AddNodesDrawer, EditNodeDialog, ValidationFeedback).

---

## 4. Exact Non-Regression Verification Commands

All commands must exit `0` from `/home/runner/work/Flowise/Flowise`:

```bash
# 1. Monorepo lint (JS/JSX/TS/TSX/JSON/MD including jsx-a11y & VPAT Markdown)
pnpm lint

# 2. Full monorepo build (matches CI)
NODE_OPTIONS="--max_old_space_size=4096" pnpm build

# 3. Monorepo unit + component test & coverage suite (CI gate — covers agentflow >=80% thresholds, ui jest-axe, observe, server)
pnpm test:coverage

# 4. Targeted package regression checks
pnpm --filter @flowiseai/agentflow lint
pnpm --filter @flowiseai/agentflow test:coverage
pnpm --filter flowise-ui test
pnpm --filter @flowiseai/observe lint
pnpm --filter @flowiseai/observe test
pnpm --filter @flowiseai/observe build
pnpm --filter flowise test

# 5. Live E2E accessibility & non-regression suite (matches CI Cypress Action)
pnpm --filter flowise e2e
```

---

## 5. Open Questions for Gate #1

1. **Cypress vs. Playwright CI Execution & `@flowiseai/agentflow` Browser E2E:** With `.github/workflows/main.yml` frozen, should `@flowiseai/agentflow` browser E2E run via Playwright (`pnpm test:a11y:e2e` against `dev:example`) locally/in blackbox-qa, or should we also add a `packages/server` test route / Cypress harness so `@flowiseai/agentflow` CSS contrast is gated in CI?
2. **Re-enabling Disabled Cypress Specs (`apikey.cy.js`, `variables.cy.js`):** Once we introduce the idempotent Cypress auth bootstrap command for `cypress-axe`, should existing commented-out `apikey.cy.js` and `variables.cy.js` stay untouched (strictly scoped to Issue #1) or be re-enabled?
3. **Priority Promotion of WCAG 2.1 AA Mandatory Criteria:** Confirm promoting `BR-09` (Contrast), `BR-10` (Focus Visible), `BR-12` (Status Messages), and `BR-13` (CI Gate) from `P1` to `P0 (Must Have)` so QA release gating aligns with ADA / WCAG 2.1 Level AA conformance.
4. **Upgrading `packages/ui` Testing DevDependencies:** Confirm approval to add `jest-environment-jsdom`, `jest-axe`, `cypress-axe`, `axe-core`, and upgrade `@testing-library/user-event` (`^12.8.3` -> `^14.5.2`) and `@testing-library/jest-dom` (`^5.11.10` -> `^6.6.3`) in `packages/ui` (updating `pnpm-lock.yaml`).
