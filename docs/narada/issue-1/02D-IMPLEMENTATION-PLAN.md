# Implementation Plan: ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow

-   **Issue:** `#1` — Implement ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow
-   **Pipeline Stage:** Narada Step 02C (`system-architect` -> Human Gate #1 -> Step 03 `feature-builder`)
-   **Authoritative Functional Spec:** `docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md`
-   **Upstream PRD & Security Validation:** `docs/narada/issue-1/02A-PRD.md`, `docs/narada/issue-1/02B-PRD-VALIDATION.md`

---

## 1. Frozen & Untouchable Paths (HARD INVARIANT)

No workstream may create, modify, rename, or delete any file matching the following paths:

-   `extensions/**`
-   `apps/*` (except `apps/oss-app/**`; zero `apps/**` modifications are planned)
-   `packages/server/src/enterprise/**`
-   `.github/workflows/**`
-   `.husky/**`
-   `docs/narada/**` (read-only pipeline artifacts during Step 03)

### Critical Repo & Lint Invariants for Step 03 Builders

1. **`no-console` CI Rule:** Root `.eslintrc.js` sets `'no-console': [process.env.CI ? 'error' : 'warn', { allow: ['warn', 'error', 'info'] }]`. Never use `console.log()` in any source, Cypress support/config, or test helper file; use `console.info()`, `console.warn()`, or `console.error()` if logging is required.
2. **Markdown Code Block Linting (`eslint-plugin-markdown` + Prettier):** Root `pnpm lint` runs ESLint (`--ext .js,.jsx,.ts,.tsx,.md`) across all `.md` files with Prettier (`tabWidth: 4`, `printWidth: 140`, `singleQuote: true`, `semi: false`). Fenced code blocks in `.md` files tagged `js`/`jsx`/`ts`/`tsx` are parsed as standalone scripts by ESLint; use `text` or `bash` for illustrative snippets in documentation files.
3. **4-Layer `@flowiseai/agentflow` Boundary (`packages/agentflow/.eslintrc.js`):**
    - `src/core/**` MUST NOT import `react` or upper layers.
    - `src/atoms/**` MUST only import from `@/core/types`, `@/core/theme`, or `@/core/primitives` (never `@/infrastructure` or `@/features`).
    - `src/infrastructure/**` MUST NOT import from `@/atoms` or `@/features`.
    - `src/features/<feature>/**` (`canvas`, `generator`, `node-editor`, `node-palette`) MUST NOT import across sibling features or use the banned barrel `@/features`; cross-feature wiring happens exclusively in `src/Agentflow.tsx`.
4. **Clean Worktree Before Completion:** Step 03 commits worktrees using `git add -A -- .`. Never leave temporary `.sqlite`, `.mp4`, `.png`, or runtime log files inside tracked worktree paths; configure E2E `DATABASE_PATH` / `SECRETKEY_PATH` / `LOG_PATH` under `/tmp/flowise-a11y-e2e` and gitignore `packages/server/cypress/{videos,screenshots,reports}/`.

---

## 2. Parallel Worktree Decomposition Rationale

Step 03 (`feature-builder`) executes all workstreams concurrently in isolated Git worktrees branched from the same base commit and merges them sequentially with `git merge --no-ff`.

1. **Single Lockfile Owner & End-to-End Dependency Alignment:**
    - `jest-axe`, `jest-environment-jsdom`, `@testing-library/user-event`, `@testing-library/jest-dom`, `identity-obj-proxy`, and `cypress-axe` are new workspace `devDependencies` that update root `pnpm-lock.yaml`.
    - Furthermore, `BR-13` requires `pnpm test:a11y:e2e` to execute real-browser `cypress-axe` audits against **both** remediated `packages/ui` (`:3000`) and remediated `@flowiseai/agentflow` (`:5174`), while `packages/ui` consumes `@flowiseai/agentflow` directly on Agentflow v2 canvases.
    - Placing `packages/agentflow`, `packages/observe` (token sync), `packages/ui`, `packages/server/cypress`, and `pnpm-lock.yaml` in a single code workstream (`wcag-aa-ui-agentflow-e2e`) eliminates any `pnpm-lock.yaml` merge conflict and ensures `pnpm build`, `pnpm test:coverage`, and `pnpm test:a11y:e2e` run against the complete remediated stack inside the worktree.
2. **Disjoint VPAT Conformance Report Workstream:**
    - Authoring the 50-criteria ITI VPAT 2.4 Accessibility Conformance Report (`docs/accessibility/WCAG-2.1-AA-VPAT.md`) is isolated in `vpat-24-conformance-report` against the exact hex tokens, contrast ratios, component contracts, and exception disclosures locked in `docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md`.
    - Workstream 2 uses `PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile` so it never mutates `pnpm-lock.yaml` or any file outside `docs/accessibility/WCAG-2.1-AA-VPAT.md`.

### Disjoint Ownership Verification Matrix

| Path / Glob                                                                                       | Workstream 1 (`wcag-aa-ui-agentflow-e2e`) | Workstream 2 (`vpat-24-conformance-report`) | Overlap  |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------- | -------- |
| `.gitignore`, `package.json`, `pnpm-lock.yaml`                                                    | Exclusive Owner                           | Read-Only (`--frozen-lockfile`)             | **None** |
| `packages/agentflow/**`                                                                           | Exclusive Owner                           | Untouched                                   | **None** |
| `packages/observe/src/core/theme/tokens.ts`                                                       | Exclusive Owner                           | Untouched                                   | **None** |
| `packages/ui/**`                                                                                  | Exclusive Owner                           | Untouched                                   | **None** |
| `packages/server/package.json`, `packages/server/cypress.config.ts`, `packages/server/cypress/**` | Exclusive Owner                           | Untouched                                   | **None** |
| `docs/accessibility/WCAG-2.1-AA-VPAT.md`                                                          | Untouched                                 | Exclusive Owner                             | **None** |

---

## 3. Disjoint Workstream Specifications

### Workstream 1: `wcag-aa-ui-agentflow-e2e`

-   **Slug:** `wcag-aa-ui-agentflow-e2e`
-   **Title:** `WCAG 2.1 AA Remediation, Keyboard Canvas, Unit/Contrast Suites & Cypress-Axe E2E Gate`
-   **Summary:** Implement full WCAG 2.1 Level AA compliance across `@flowiseai/agentflow`, `@flowiseai/observe` (shared token parity), and `flowise-ui`, plus unit/`jest-axe`/mathematical contrast gates and the real-browser `cypress-axe` (`axe-core@4.11.2`) E2E verification suite in `packages/server/cypress` (`BR-01` through `BR-13`).
-   **Target Files (`target_files`):**
    -   `.gitignore`
    -   `package.json`
    -   `pnpm-lock.yaml`
    -   `packages/agentflow/package.json`
    -   `packages/agentflow/.eslintrc.js`
    -   `packages/agentflow/jest.config.js`
    -   `packages/agentflow/src/**`
    -   `packages/agentflow/examples/**`
    -   `packages/observe/src/core/theme/tokens.ts`
    -   `packages/ui/package.json`
    -   `packages/ui/jest.config.js`
    -   `packages/ui/public/index.html`
    -   `packages/ui/src/**`
    -   `packages/server/package.json`
    -   `packages/server/cypress.config.ts`
    -   `packages/server/cypress/**`

#### Implementation Steps

1. **Phase 1 — Workspace Dependencies, `.gitignore` & Test/Lint Infrastructure (`BR-12`, `BR-13`):**

    - Update `.gitignore` to ignore `packages/server/cypress/videos/`, `packages/server/cypress/screenshots/`, and `packages/server/cypress/reports/`.
    - Add `devDependencies`:
        - `packages/agentflow/package.json`: `jest-axe@^9.0.0`, `@types/jest-axe@^3.5.0`.
        - `packages/ui/package.json`: `jest-environment-jsdom@^29.7.0`, `jest-axe@^9.0.0`, `@testing-library/jest-dom@^6.6.3`, `@testing-library/user-event@^14.5.2`, `identity-obj-proxy@^3.0.0`.
        - `packages/server/package.json`: `cypress-axe@^1.7.0`, `axe-core@4.11.2`.
    - Run `PUPPETEER_SKIP_DOWNLOAD=true pnpm install` once to update `pnpm-lock.yaml`.
    - Upgrade `packages/agentflow/.eslintrc.js` to extend `'plugin:jsx-a11y/recommended'` with `'jsx-a11y'` plugin while preserving all 4-layer `no-restricted-imports` rules.
    - Configure `packages/ui/jest.config.js` with dual projects: `unit-node` (existing `*.test.js` excluding `src/__tests__/a11y/**`) and `a11y-jsdom` (`testEnvironment: 'jsdom'`, matching `src/**/*.a11y.test.{js,jsx}` and `src/__tests__/a11y/**/*.test.{js,jsx}`, mapping `@/(.*)` to `<rootDir>/src/$1` and CSS/SCSS/SVG mocks).

2. **Phase 2 — Mode-Split Color Palettes & Deterministic Contrast Suites (`BR-05`, `BLK-03`, `MIN-08`):**

    - Update `packages/agentflow/src/core/theme/tokens.ts` (preserving `Tokens` shape + adding `semanticByMode`, fixing `optionHover.light: '#f1f5f9'`, updating `text` and `border` tokens per `02C-FUNCTIONAL-SPEC.md` Section 4.5.2), `createAgentflowTheme.ts`, and `cssVariables.ts`.
    - Synchronize shared base token updates in `packages/observe/src/core/theme/tokens.ts`.
    - Extend `packages/agentflow/src/core/theme/tokens.test.ts` with WCAG 2.1 mathematical contrast assertions (`>= 4.5:1` text/button `contrastText`, `>= 3.0:1` borders/focus rings) across both light and dark modes.
    - Update `packages/ui/src/assets/scss/_themes-vars.module.scss`, `packages/ui/src/themes/palette.js`, and `packages/ui/src/themes/index.js` with the pre-verified mode-split hex palette in `02C-FUNCTIONAL-SPEC.md` Section 4.5.1, and create `packages/ui/src/__tests__/a11y/theme-contrast.test.js`.

3. **Phase 3 — `@flowiseai/agentflow` WCAG 2.1 AA Remediation & Keyboard Canvas (`BR-02`, `BR-04`, `BR-06`, `BR-07`, `BR-08`, `BR-10`):**

    - Remove the `jsx-a11y/label-has-associated-control` suppression in `packages/agentflow/examples/src/demos/E2eExample.tsx` and add `<html lang="en">` + skip link + light/dark mode test toggle attributes (`data-testid="agentflow-theme-toggle"`) in `packages/agentflow/examples/`.
    - Remediate `AddNodesDrawer.tsx` (`aria-expanded`, `aria-controls`, accessible `<IconButton aria-label="Clear search">`, valid helper ID, `min(360px, calc(100vw - 24px))` reflow width, `Enter`/`Space` keyboard insertion on `NodeListItem.tsx`, reduced-motion `<Fade>`).
    - Remediate `NodeCardWrapper.tsx`, `NodeInputHandler.tsx`, and `EditNodeDialog.tsx` (programmatic `htmlFor`/`id` via `useId()`, `aria-invalid`/`aria-describedby`, `Escape` `stopPropagation()`, focus restoration, decorative icon `aria-hidden="true"`, non-color execution status icons/labels).
    - Update `canvas.css` with dual-ring `:focus-visible` outlines for nodes/edges/handles/controls and `@media (prefers-reduced-motion: reduce)` dash-animation suppression.
    - Implement container-scoped fail-closed keyboard canvas authoring in `Agentflow.tsx` and `src/features/canvas/**` (`readOnly` guard, `event.repeat` rejection, active input/CodeMirror/ProseMirror/modal suppression, `+40px` staggered viewport-center node insertion, `16px`/`64px` arrow-key nudge with `keyup`/250ms debounced `setDirty` + `onFlowChange`, keyboard `ConnectNodeDialog` validated via `isValidConnectionAgentflowV2`, `Delete`-only removal (`deleteKeyCode={null}`) with 8s Undo snackbar & focus fallback, `<Controls>` `aria-label`s + Keyboard Shortcuts Help popover, and debounced `role="status"` announcements in `ValidationFeedback.tsx`).
    - Add unit + `jest-axe` tests (`Agentflow.a11y.test.tsx`, `Agentflow.keyboard.test.tsx`, `EditNodeDialog.a11y.test.tsx`).

4. **Phase 4 — `packages/ui` Shell, Forms, Dialogs, WebVTT, SSE Announcer & Canvas Parity (`BR-01`..`BR-04`, `BR-06`..`BR-11`):**

    - Add `SkipNavLink.jsx`, semantic landmarks (`header`, `aside[aria-label="Primary navigation"]`, `nav`, `main#main-content[tabIndex=-1]`) across `MainLayout`, `MinimalLayout`, and `AuthLayout`.
    - Implement `src/utils/titleSanitizer.js` + `src/hooks/useDocumentTitle.js` (stripping control/BiDi codepoints, 80-char cap, monotonic async generation guard) across `MainRoutes`, `CanvasRoutes`, `AuthRoutes`, `ExecutionRoutes`, and `ChatbotRoutes`.
    - Eliminate all 6 inline `jsx-a11y` suppressions in `packages/ui/src` (`SaveChatflowDialog.jsx`, `ViewMessagesDialog.jsx`, `NodeExecutionDetails.jsx`, `agentflowsv2/EditNodeDialog.jsx`, `CanvasHeader.jsx`, `ChatMessage.jsx`).
    - Remediate auth & management forms (`signIn`, `register`, `forgotPassword`, `resetPassword`, `organization/index.jsx`, `credentials`, `apikey`, `variables`, `ui-component/input/*`) with `id`/`htmlFor`, `autoComplete`, `aria-invalid`/`aria-describedby`, `role="alert"` banners, `aria-pressed` password toggles, anti-enumeration auth error messages, and masked secret `aria-label` hygiene.
    - Harden `ConfirmDialog.jsx` (`role="alertdialog"`, initial focus on `Cancel`), `NodeExecutionDetails.jsx` (dismissible loading dialog + 30s timeout escape hatch), and `TooltipWithParser.jsx` (`DOMPurify.sanitize` before `html-react-parser`, accessible `IconButton` label & `24x24` hit target, interactive SC 1.4.13 hover/Escape parity).
    - Implement dual-ring `:focus-visible` and `@media (prefers-reduced-motion: reduce)` in `style.scss` plus `useReducedMotion.js` integration in `NavigationScroll.jsx`, `NavMotion.jsx`, `AnimateButton.jsx`, and any `react-rewards` callers; add `320px` reflow rules and focusable `role="region"` table scroll wrappers.
    - Implement `src/utils/webVtt.js` (`buildSafeWebVttTrack` with CRLF normalization, `\n{2,}` collapse, `&`/`<`/`>` escaping, `-->` & `STYLE`/`NOTE`/`REGION` neutralization, 16 KB cap) and `blob:` lifecycle cleanup (`URL.revokeObjectURL`) + `document.documentElement.lang || 'und'` + honest `"Audio recording (captions unavailable — no transcript provided)"` fallback in `ChatMessage.jsx`.
    - Implement `src/utils/streamingAnnouncer.js` (reconnect stream-ID deduplication, 15s heartbeat throttle, 800-char completion cap, immediate `role="alert"` on error/abort) in `ChatMessage.jsx` and `role="status"` / `role="alert"` variant mapping in `useNotifier.js`.
    - Bring Chatflows v1 (`views/canvas/**`), Agentflows v2 (`views/agentflowsv2/**`), and fail-closed read-only `MarketplaceCanvas.jsx` + RBAC `hasPermission` guards to full keyboard authoring parity (`Delete`-only + Undo, arrow nudge debounce, Connect dialog via `isValidConnection`, keyboard palette insertion, shortcuts help).
    - Add `jest-axe` + unit test suites under `packages/ui/src/__tests__/a11y/*.test.{js,jsx}`.

5. **Phase 5 — `packages/server/cypress` Real-Browser `cypress-axe` E2E Gate (`BR-13`, `BLK-01`, `BLK-02`, `MAJ-02`):**
    - Configure `packages/server/cypress.config.ts` (`video: false`, `screenshotOnRunFailure: false`, `excludeSpecPattern: ['cypress/e2e/a11y-agentflow/**']`, and Node tasks to emit `packages/server/cypress/reports/a11y-compliance-summary.json`).
    - Implement `packages/server/cypress/support/a11yCommands.ts`:
        - `cy.loginForA11y()` using `cy.session()` (`POST /api/v1/auth/resolve` -> `/organization-setup` `POST /api/v1/account/register` or `/signin` `POST /api/v1/auth/login` with `x-request-from: internal`).
        - `cy.visitAuthenticatedA11yTarget(path, expectedSelector)` asserting no `/signin` or `/login` redirect and `#main-content` visible before `cy.injectAxe()`.
        - `cy.checkWcagAA(surfaceName, mode)` running `axe-core@4.11.2` tags `['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']`, enforcing `packages/server/cypress/fixtures/a11y/a11y-waivers.json` (`[]` default, strict schema + `<= 90 days` expiry validator), and failing on any unwaived `critical` or `serious` violation in both light and dark modes.
    - Add deterministic offline SSE fixtures (`packages/server/cypress/fixtures/a11y/sse-prediction-success.txt`, `sse-prediction-error.txt`) and E2E specs:
        - `packages/server/cypress/e2e/a11y/auth-and-shell.cy.ts` (Sign In / Setup, Landmarks, Skip Link, Route Titles, Light & Dark `checkWcagAA`)
        - `packages/server/cypress/e2e/a11y/dashboards-and-dialogs.cy.ts` (Chatflows, Agentflows, Credentials, API Keys, Marketplace read-only guard, `ConfirmDialog` initial Cancel focus, `320px` reflow)
        - `packages/server/cypress/e2e/a11y/canvas-and-chat.cy.ts` (Chatflow v1 & Agentflow v2 keyboard node add, arrow nudge, `Backspace` no-op, `Delete` + Undo, offline SSE `cy.intercept` streaming & WebVTT `<track>`, Light & Dark `checkWcagAA`)
        - `packages/server/cypress/e2e/a11y-agentflow/agentflow-examples.cy.ts` (Standalone `@flowiseai/agentflow` Vite `:5174` canvas in Light & Dark modes, keyboard authoring, `checkWcagAA`)
    - Add scripts to `packages/server/package.json` (`a11y:e2e:agentflow`, `a11y:e2e:ui` using `DATABASE_PATH=/tmp/flowise-a11y-e2e SECRETKEY_PATH=/tmp/flowise-a11y-e2e LOG_PATH=/tmp/flowise-a11y-e2e/logs`) and root `package.json` (`"test:a11y:e2e": "pnpm --filter flowise a11y:e2e:agentflow && pnpm --filter flowise a11y:e2e:ui"`).

#### Test & Verification Commands (`test_commands`)

```bash
PUPPETEER_SKIP_DOWNLOAD=true pnpm install
pnpm --filter @flowiseai/agentflow lint
pnpm --filter @flowiseai/agentflow test:coverage
pnpm --filter @flowiseai/agentflow build
pnpm --filter @flowiseai/observe lint
pnpm --filter @flowiseai/observe test
pnpm --filter @flowiseai/observe build
pnpm --filter flowise-ui test:coverage
pnpm --filter flowise-ui build
CI=true pnpm lint
pnpm cypress install && pnpm --filter flowise build && pnpm test:a11y:e2e
```

#### Acceptance Checks

-   Zero `jsx-a11y` suppressions exist across `packages/ui/src/**` and `packages/agentflow/{src,examples}/**`, and `CI=true pnpm lint` exits `0`.
-   All mathematical WCAG 2.1 contrast assertions (`>= 4.5:1` text, `>= 3.0:1` UI/focus) pass in both light and dark modes for `packages/ui` and `packages/agentflow`, and `@flowiseai/observe` builds and passes tests cleanly.
-   All `jest-axe` component tests and keyboard canvas unit tests (`Delete`-only, `Backspace` ignored, `event.repeat` ignored, `readOnly`/RBAC fail-closed, arrow-nudge debounce, `DOMPurify` tooltip sanitization, `buildSafeWebVttTrack` injection tests, SSE announcer deduplication/throttle/cap tests) pass.
-   `pnpm test:a11y:e2e` passes in a real headless browser across both `@flowiseai/agentflow` (`:5174`) and `flowise-ui` (`:3000`) in light and dark modes with zero unwaived `critical` or `serious` violations, leaving zero untracked runtime artifacts in the Git worktree.

---

### Workstream 2: `vpat-24-conformance-report`

-   **Slug:** `vpat-24-conformance-report`
-   **Title:** `ITI VPAT 2.4 (WCAG 2.1 Edition) Accessibility Conformance Report & Exception Register`
-   **Summary:** Author the complete 50-criteria ITI VPAT 2.4 (WCAG 2.1 Edition) Accessibility Conformance Report (`BR-14`) at `docs/accessibility/WCAG-2.1-AA-VPAT.md`, incorporating separate voluntary enhancement disclosures (`BLK-04`), scoped `SC 1.4.10` / `SC 1.2.2` exceptions (`MIN-05`, `MIN-07`), the keyboard canvas authoring reference, and the dual-control Security/Compliance sign-off workflow (`MAJ-03`).
-   **Target Files (`target_files`):**
    -   `docs/accessibility/WCAG-2.1-AA-VPAT.md`

#### Implementation Steps

1. Author `docs/accessibility/WCAG-2.1-AA-VPAT.md` following the **ITI VPAT 2.4 (WCAG 2.1 Edition)** structure defined in `docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md` Section 4.14:
    - **Section 1 — Product & Evaluation Metadata:** Product scope (`Flowise UI v3.1.4` & `@flowiseai/agentflow v0.0.0-dev.14`), report date, evaluation methods (`eslint-plugin-jsx-a11y`, `jest-axe`, WCAG 2.1 mathematical luminance contrast suite, real-browser `cypress-axe` with `axe-core@4.11.2` across light and dark modes, manual/automated keyboard authoring verification), and applicable standards (`WCAG 2.1 Level A & Level AA`, Revised Section 508, EN 301 549 reference mapping).
    - **Section 2 — WCAG 2.1 Level A Conformance Table (All 30 Criteria):** Complete criterion-by-criterion evaluation (`1.1.1` through `4.1.2`, including `4.1.1 Parsing` evaluated under WCAG 2.1 Edition) with accurate Conformance Level (`Supports`, `Partially Supports`, or `Not Applicable`) and concrete `Remarks and Explanations` referencing the architecture, tokens, and components specified in `02C-FUNCTIONAL-SPEC.md`.
    - **Section 3 — WCAG 2.1 Level AA Conformance Table (All 20 Criteria):** Complete criterion-by-criterion evaluation (`1.2.4` through `4.1.3`) with pre-verified light/dark contrast ratio evidence from `02C-FUNCTIONAL-SPEC.md` Section 4.5.
    - **Section 4 — Voluntary Forward-Compatibility Enhancements (Non-Baseline, `BLK-04`):** Explicitly separate table documenting voluntary support for `WCAG 2.2 SC 2.5.7 (Dragging Movements — AA)`, `WCAG 2.2 SC 2.4.11 (Focus Not Obscured — Minimum — AA)`, and `WCAG 2.1 SC 2.3.3 (Animation from Interactions — AAA)` so the 50-criteria WCAG 2.1 AA legal baseline remains unambiguous.
    - **Section 5 — Scoped Exceptions & Compensating Controls Register (`MIN-05`, `MIN-07`):**
        - `SC 1.4.10 Reflow`: Normative 2D spatial layout exception strictly scoped to `.react-flow__renderer` node-graph canvases, with `320 CSS px` reflow on surrounding toolbars/drawers/dialogs and keyboard pan/zoom/fit-view controls.
        - `SC 1.2.2 Captions (Prerecorded)`: Sanitized WebVTT `<track kind="captions">` provided whenever transcript metadata exists; honest `"Audio recording (captions unavailable — no transcript provided)"` disclosure when end users upload/record raw audio without a transcript.
    - **Section 6 — Keyboard Canvas Authoring Reference:** Complete user-facing keyboard shortcut table (`Tab` / `Shift+Tab`, `Enter` / `Space` palette insertion, `Arrow` `16px` / `Shift+Arrow` `64px` nudging, `Connect` handle dialog, `Delete`-only removal + `Undo` / `Ctrl+Z`, `?` shortcuts popover, `Escape` modal dismissal).
    - **Section 7 — Governance, Waiver Policy & Dual-Control Sign-Off (`MAJ-02`, `MAJ-03`):** Selector-scoped 90-day waiver governance summary and Gate #1 / Gate #2 (`axe-core@4.11.2` JSON summary evidence) / Gate #3 (Product + Legal/Compliance Officer dual sign-off required prior to external customer publication).
2. Format `docs/accessibility/WCAG-2.1-AA-VPAT.md` with Prettier and verify zero ESLint/Markdown lint errors without modifying `pnpm-lock.yaml`.

#### Test & Verification Commands (`test_commands`)

```bash
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile
npx prettier --check docs/accessibility/WCAG-2.1-AA-VPAT.md
CI=true npx eslint docs/accessibility/WCAG-2.1-AA-VPAT.md
```

#### Acceptance Checks

-   `docs/accessibility/WCAG-2.1-AA-VPAT.md` includes all 30 WCAG 2.1 Level A criteria and all 20 WCAG 2.1 Level AA criteria (50 total rows) with zero conflation of WCAG 2.2 or Level AAA criteria inside the mandatory baseline tables.
-   Voluntary enhancements (`SC 2.5.7`, `SC 2.4.11`, `SC 2.3.3`), scoped exceptions (`SC 1.4.10`, `SC 1.2.2`), keyboard shortcuts, and dual-control sign-off metadata are completely documented.
-   `npx prettier --check` and `CI=true npx eslint` exit `0`, and `git status` shows only `docs/accessibility/WCAG-2.1-AA-VPAT.md` modified.

---

## 4. Human Gate #1 Policy Confirmations Summary (`02B-PRD-VALIDATION.md`)

Per `docs/narada/issue-1/02B-PRD-VALIDATION.md` Section 5, the following architectural defaults are baked into this plan for Gate #1 confirmation:

1. **Single E2E Harness (`BLK-01`):** Standardized on Cypress + `cypress-axe` (`axe-core@4.11.2`) integrated into `packages/server/cypress` so `.github/workflows/main.yml` remains completely untouched while `pnpm test:a11y:e2e` audits both `packages/ui` and `@flowiseai/agentflow`.
2. **Waiver Policy (`MAJ-02`):** Selector-scoped temporary waivers in `packages/server/cypress/fixtures/a11y/a11y-waivers.json` default to `[]` (zero waivers) and enforce a hard `<= 90-day` expiration window with mandatory Engineering + Accessibility/Compliance dual sign-off.
3. **VPAT External Publication (`BLK-04`, `MAJ-03`):** Standardized on **ITI VPAT 2.4 (WCAG 2.1 Edition)** (50 A/AA criteria) with dual-control Product + Legal/Compliance sign-off metadata required before external customer distribution.
4. **Canvas Deletion Key Contract (`BLK-05`):** Standardized on `Delete`-only keyboard deletion (`Backspace` disabled for node/edge deletion) paired with `event.repeat` rejection and an 8-second keyboard-accessible `Undo` action.
