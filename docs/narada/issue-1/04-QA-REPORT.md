# Black-Box QA Report: Issue #1 (Attempt 1)

-   **Verdict:** `FAIL`
-   **Issue:** `#1` — Implement ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow
-   **Branch:** `narada/issue-1` (`git diff main...HEAD`, 153 changed files)
-   **Baseline Specifications:**
    -   [02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md) (`BR-01` – `BR-14`)
    -   [02C-FUNCTIONAL-SPEC.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md)
    -   [02D-IMPLEMENTATION-PLAN.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02D-IMPLEMENTATION-PLAN.md)
-   **QA Stage:** Narada Step 04 (`blackbox-qa`, independent zero-context inspection)
-   **Report Date (UTC):** `2026-12-16T08:18:00Z`

---

## 1. Executive Summary

Independent black-box verification against the PRD (`BR-01`–`BR-14`), Functional Specification (`02C-FUNCTIONAL-SPEC.md`), and `git diff main...HEAD` returns **`FAIL`**.

### What Passed

-   **Frozen-Path & Zero-Suppression Governance:** Zero modifications to frozen paths (`extensions/**`, `apps/*`, `packages/server/src/enterprise/**`, `.github/workflows/**`, `.husky/**`), and zero `jsx-a11y/*` inline ESLint suppressions across `packages/ui/src`, `packages/agentflow/src`, and `packages/agentflow/examples`.
-   **ESLint & VPAT Lint (`CI=true pnpm lint`):** Passed with `0` errors (`9` warnings: 7 pre-existing in `fieldVisibility.test.ts`, 2 new `react-hooks/exhaustive-deps` warnings in `packages/ui/src/views/canvas/index.jsx`).
-   **Pre-Existing Automated Unit & Coverage Suites:** All 4 package test suites passed before QA boundary additions:
    -   `@flowiseai/agentflow`: `80/80` suites, `1289/1289` tests (`86.71%` Stmts / `75.03%` Branch / `79.31%` Funcs / `87.66%` Lines).
    -   `@flowiseai/observe`: `25/25` suites, `335/335` tests.
    -   `flowise-ui`: `11/11` suites, `102/102` tests.
    -   `flowise` (post-build): `32/32` suites, `939/939` tests.
-   **Real-Browser `cypress-axe` (`axe-core@4.11.2`) E2E Gate:** Both `a11y:e2e:agentflow` (`3/3` passing) and `a11y:e2e:ui` (`11/11` passing) passed cleanly in headless Electron 118, producing [a11y-compliance-summary.json](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/reports/a11y-compliance-summary.json) with **21 `(surface, mode)` entries** (`criticalViolations: 0`, `seriousViolations: 0`, `moderateViolations: 0`, `minorViolations: 0`, `activeWaiversApplied: 0`).

### Why Verdict Is `FAIL`

1. **P0 Blocker — Broken Monorepo TypeScript Build (`pnpm build` exits `2`):** Upgrading `@testing-library/jest-dom` to `^6.6.3` in [packages/ui/package.json](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L153) removed hoisted `@types/testing-library__jest-dom` from workspace `node_modules/@types`, breaking `tsc && vite build` in `@flowiseai/observe` (`189` `TS2339` errors across 14 test files) and `@flowiseai/agentflow` (`549` `TS2339` errors across 32 test files).
2. **P1 Major — `Agentflow.tsx` `Cmd/Ctrl+S` Leaks Across Instances & Bypasses `readOnly` (`PRD BR-01` / `Spec 4.7.1`):** [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L247-L276) binds a global `document.addEventListener('keydown', ...)` and never checks `readOnly`, container containment, open modal dialogs, or editable inputs.
3. **P1 Major — `streamingAnnouncer.js` Fails to Strip HTML Tags & Unicode BiDi Characters (`PRD BR-12` / `Spec 4.8`):** [streamingAnnouncer.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/streamingAnnouncer.js#L19-L51) strips Markdown and ASCII C0 control chars, leaving `<script>`/`<b>` HTML tags and Unicode BiDi controls (`\u202E`, `\u2066`, etc.) intact; `errorStream()` emits raw uncleaned text.
4. **P1 Major — `@flowiseai/agentflow` Keyboard Guard & Region Label Gaps (`PRD BR-01`, `PRD BR-03(e)` / `Spec 4.3`, `Spec 4.7.1`):** [keyboardCanvas.ts](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/utils/keyboardCanvas.ts#L42-L65) lacks a global open-modal dialog check (unlike `packages/ui`'s `hasOpenModalDialog()`), [NodeToolbarActions.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/NodeToolbarActions.tsx#L40-L107) omits `readOnly` checks on mutation buttons, and [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L305-L306) sets `aria-label='Agentflow canvas'` instead of `'Agentflow editor'`.
5. **P2 Medium/Minor Gaps:** Dynamic loaded flow names are not wired to `useDocumentTitle` in canvas/marketplace views and separator uses `|` instead of em-dash (`PRD BR-08` / `Spec 4.1`); `Provide Feedback` `<Dialog>` in `NodeExecutionDetails.jsx` lacks `aria-labelledby` and Escape `stopPropagation()` (`PRD BR-06` / `Spec 4.4`); `packages/ui/src/views/canvas/index.jsx` introduces 2 new `react-hooks/exhaustive-deps` warnings; `webVtt.js` escapes `>` before replacing `-->` leaving line 70 dead code (`PRD BR-07` / `Spec 4.11`); and `register.jsx` renders raw `ssoLoginApi.error.message` (`PRD BR-05` / `Spec 4.3`).

---

## 2. Requirements Traceability Matrix (`PRD BR-01` – `BR-14` & `02C-FUNCTIONAL-SPEC.md`)

| PRD ID  | Spec Ref                   | Requirement Summary                                                                | Automated Verification Evidence                                                                                                                                       | Observed Result |
| ------- | -------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `BR-01` | `4.7` (`Spec BR-07`)       | Fail-closed keyboard node palette & flow canvas authoring                          | `canvas-keyboard.a11y.test.jsx` (pass), `Agentflow.keyboard.test.tsx` (**2/4 failed QA boundary**), `canvas-and-chat.cy.ts` (pass), `agentflow-examples.cy.ts` (pass) | **FAIL**        |
| `BR-02` | `4.2` (`Spec BR-02`)       | Semantic interactive controls, RBAC preservation, 0 `jsx-a11y` disables            | `grep -rn "jsx-a11y"` (0 matches), `CI=true pnpm lint` (exit 0), `semantic-controls.a11y.test.jsx` (pass), `Agentflow.a11y.test.tsx` (pass)                           | **PASS**        |
| `BR-03` | `4.1` (`Spec BR-01`)       | SkipNavLink & landmarks (`MainLayout`, `MinimalLayout`, `AuthLayout`, `Agentflow`) | `landmarks-and-titles.a11y.test.jsx` (pass), `auth-and-shell.cy.ts` (pass), `Agentflow.keyboard.test.tsx` (**region `aria-label` mismatch**)                          | **PARTIAL**     |
| `BR-04` | `4.2`/`4.4`                | Accessible names, disclosure states, `DOMPurify` tooltips                          | `semantic-controls.a11y.test.jsx`, `dialogs-and-tooltips.a11y.test.jsx` (pass), `Agentflow.a11y.test.tsx` (pass), Cypress `checkWcagAA` (21/21 pass)                  | **PASS**        |
| `BR-05` | `4.3` (`Spec BR-03`)       | Form labels, `autoComplete`, `aria-invalid`, secret masking, auth hygiene          | `forms-and-auth.a11y.test.jsx` (pass), `auth-and-shell.cy.ts` (pass), code audit on `register.jsx:236` (raw SSO error message)                                        | **PARTIAL**     |
| `BR-06` | `4.4` (`Spec BR-04`)       | Modal dialogs, `Cancel` focus on `ConfirmDialog`, loading escape hatch             | `dialogs-and-tooltips.a11y.test.jsx` (pass), `EditNodeDialog.a11y.test.tsx` (pass), `dashboards-and-dialogs.cy.ts` (pass), `NodeExecutionDetails.jsx:1244` gap        | **PARTIAL**     |
| `BR-07` | `4.11` (`Spec BR-11`)      | Non-text `alt`, sanitized WebVTT captions, `blob:` cleanup, fallback               | `webvtt-and-media.test.jsx` (pass), `webVtt.js:67-70` regex order leaves `replace(/-->/g, '->')` unreachable (still neutralizes to `--&gt;`)                          | **PARTIAL**     |
| `BR-08` | `4.1` (`Spec BR-01`)       | Sanitized dynamic route & loaded flow page titles                                  | `landmarks-and-titles.a11y.test.jsx` (pass), `auth-and-shell.cy.ts` (pass), canvas views missing `useDocumentTitle` entity wiring                                     | **PARTIAL**     |
| `BR-09` | `4.5`/`4.9` (`BR-05`/`09`) | Mode-split light/dark contrast, non-color status, 320px reflow                     | `theme-contrast.test.js` (pass), `tokens.test.ts` (pass), `NodeStatusIndicator.test.tsx` (pass), `dashboards-and-dialogs.cy.ts` 320px reflow (pass)                   | **PASS**        |
| `BR-10` | `4.6` (`Spec BR-06`)       | Dual-ring `:focus-visible` outlines (light/dark, nodes/handles/MUI)                | `style.scss`, `canvas.css`, `Agentflow.a11y.test.tsx`, `cypress-axe` light & dark modes (21/21 pass)                                                                  | **PASS**        |
| `BR-11` | `4.10` (`Spec BR-10`)      | `prefers-reduced-motion: reduce` CSS & JS suppression                              | `reduced-motion.test.jsx` (pass), `useReducedMotion.test.tsx` (pass)                                                                                                  | **PASS**        |
| `BR-12` | `4.8` (`Spec BR-08`)       | Live regions, 15s heartbeat, 800-char HTML/Markdown/BiDi-stripped summary          | `streaming-announcer.test.js` (**2/6 failed QA boundary**), `ValidationFeedback.test.tsx` (pass)                                                                      | **FAIL**        |
| `BR-13` | `4.12`/`4.13`              | CI gates (`pnpm build`, `test:coverage`, `cypress-axe` E2E)                        | `pnpm test:coverage` (pass pre-QA edits), `a11y:e2e:*` (14/14 Cypress pass), **`pnpm build` FAILED (`exit 2`)**                                                       | **FAIL**        |
| `BR-14` | `4.14` (`Spec BR-14`)      | Auditable ITI VPAT 2.4 (WCAG 2.1 Edition) report                                   | [WCAG-2.1-AA-VPAT.md](file:///home/runner/work/Flowise/Flowise/docs/accessibility/WCAG-2.1-AA-VPAT.md), Prettier & ESLint pass (status depends on code fixes above)   | **PARTIAL**     |

---

## 3. Confirmed Findings & Reproduction Details

### P0-01: Monorepo TypeScript Build Broken Across `@flowiseai/observe` and `@flowiseai/agentflow` (`PRD BR-13`, Constraint 7)

-   **Severity:** P0 (Build / CI Gate Blocker)
-   **Affected Files:**
    -   [packages/ui/package.json](file:///home/runner/work/Flowise/Flowise/packages/ui/package.json#L153)
    -   [pnpm-lock.yaml](file:///home/runner/work/Flowise/Flowise/pnpm-lock.yaml)
    -   [packages/observe/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/observe/jest.config.js#L72)
    -   [packages/agentflow/jest.config.js](file:///home/runner/work/Flowise/Flowise/packages/agentflow/jest.config.js#L83)
-   **Root Cause:** Upgrading `@testing-library/jest-dom` from `^5.11.10` to `^6.6.3` in `packages/ui/package.json` removed `@types/testing-library__jest-dom@5.14.9` from `pnpm-lock.yaml` (and therefore from hoisted workspace `node_modules/@types`) because jest-dom v6 ships bundled TypeScript types. Both `packages/observe` and `packages/agentflow` compile test files during `tsc && vite build` (`tsconfig.json` includes `src`), yet rely on `setupFilesAfterEnv: ['@testing-library/jest-dom']` in Jest config without importing `@testing-library/jest-dom` inside `src/` or declaring `@types/testing-library__jest-dom`.
-   **Empirical Failure:**
    -   `pnpm --filter @flowiseai/observe build` -> **exit 2** (`189` `TS2339` errors across 14 test files, e.g., `Property 'toBeInTheDocument' does not exist on type 'JestMatchers<HTMLElement>'`).
    -   `pnpm --filter @flowiseai/agentflow build` -> **exit 2** (`549` `TS2339` errors across 32 test files).
    -   `NODE_OPTIONS="--max_old_space_size=4096" pnpm build` -> **exit 2**.
-   **Fix for `feature-builder`:** Add `import '@testing-library/jest-dom'` in each package's TypeScript test setup/utils included by `tsconfig.json` (or exclude `**/*.test.ts*` from build `tsconfig.build.json` / restore jest-dom type augmentation explicitly in both packages), then verify `NODE_OPTIONS="--max_old_space_size=4096" pnpm build` exits `0`.

### P1-01: `Agentflow.tsx` `Cmd/Ctrl+S` Listener Leaks Globally and Bypasses `readOnly` & Modal/Input Guards (`PRD BR-01`, `Spec 4.7.1`)

-   **Severity:** P1 (Major / Fail-Closed Guard Violation)
-   **Affected File:** [`AgentflowCanvas`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L247-L276)
-   **Root Cause:** `useEffect` attaches `document.addEventListener('keydown', onKeyDown)` directly on `document` instead of scoping to `reactFlowWrapper.current`. Neither `onKeyDown` nor `handleSave` checks `readOnly`, `canExecuteCanvasKeyboardMutation`, `isEditableOrOverlayTarget(e.target)`, or `reactFlowWrapper.current?.contains(e.target)`. Pressing `Ctrl+S`/`Cmd+S` triggers `validateFlow`, `setLocalNodes`, and `onSave()` even when `readOnly={true}`, when focus is outside `<Agentflow>`, or when focus is inside a modal dialog/textarea.
-   **Reproduction Receipt:** Added QA test in [Agentflow.keyboard.test.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.keyboard.test.tsx#L107-L125); `pnpm --filter @flowiseai/agentflow test -- src/Agentflow.keyboard.test.tsx` -> **exit 1** (`onSave` called 1 time despite `readOnly={true}`).
-   **Fix for `feature-builder`:** Guard `handleSave` with `if (readOnly || !onSave) return` and scope the `keydown` handler to `reactFlowWrapper.current` while rejecting events when `readOnly`, outside container, or inside editable/overlay controls or open dialogs.

### P1-02: `streamingAnnouncer.js` Fails to Strip HTML Tags and Unicode BiDi Controls; `errorStream` Unsanitized (`PRD BR-12`, `Spec 4.8`)

-   **Severity:** P1 (Major / Live-Region Sanitization Defect)
-   **Affected File:** [`sanitizeCompletionSummary`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/streamingAnnouncer.js#L19-L51) and [`errorStream`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/streamingAnnouncer.js#L122-L128)
-   **Root Cause:** `sanitizeCompletionSummary` strips Markdown tokens and ASCII C0 control chars (`[\x00-\x1F\x7F]+`), **but does not strip HTML tags (`<[^>]*>`) or Unicode BiDi override/isolate/mark characters (`[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]`)** required by `PRD BR-12`. Additionally, `errorStream(errorMessage)` interpolates untrimmed control/BiDi chars from `errorMessage` directly into `onAlert`.
-   **Reproduction Receipt:** Added QA boundary tests in [streaming-announcer.test.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/__tests__/a11y/streaming-announcer.test.js#L92-L114); `pnpm --filter flowise-ui test -- src/__tests__/a11y/streaming-announcer.test.js` -> **exit 1** (`"<b>Hello</b>\u202E <script>alert(1)</script>world\u2066!"` remained unsanitized, and `errorStream` kept `\x07` and `\u202E`).
-   **Fix for `feature-builder`:** Strip HTML tags (e.g., `/<[^>]*>/g` -> `' '`) and C0/DEL/C1 + Unicode BiDi characters in `sanitizeCompletionSummary` and sanitize `detail` in `errorStream`.

### P1-03: `@flowiseai/agentflow` Keyboard Guard Missing Global Open-Modal Check, `readOnly` Toolbar Guard & Wrong Region Label (`PRD BR-01`, `BR-03(e)`)

-   **Severity:** P1 (Major)
-   **Affected Files:**
    -   [`canExecuteCanvasKeyboardMutation`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/utils/keyboardCanvas.ts#L42-L65)
    -   [`NodeToolbarActionsComponent`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/NodeToolbarActions.tsx#L24-L110)
    -   [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L305-L306)
-   **Details:**
    1. Unlike `packages/ui`'s [keyboardCanvas.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/keyboardCanvas.js#L41-L47) (`hasOpenModalDialog()`), `packages/agentflow`'s `canExecuteCanvasKeyboardMutation` only checks `target.closest(...)`. When an MUI portal dialog is open while focus falls on the canvas container, mutations are not blocked globally.
    2. `NodeToolbarActionsComponent` renders Duplicate, Edit, Connect, and Delete action callbacks without checking `readOnly` defensively.
    3. `Agentflow.tsx` labels the canvas region `'Agentflow canvas'` instead of PRD `BR-03(e)` / Spec 4.3 `'Agentflow editor'` (verified failing in [Agentflow.keyboard.test.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.keyboard.test.tsx#L127-L131); note existing test at line 47 asserts `'Agentflow canvas'`).

### P2 Findings (Medium / Minor Spec & Hygiene Gaps)

-   **P2-01 — Dynamic Flow Titles Not Wired & Wrong Separator (`PRD BR-08` / `Spec 4.1`):** [useDocumentTitle.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/hooks/useDocumentTitle.js) and [titleSanitizer.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/titleSanitizer.js) work on static routes, but no canvas (`views/canvas/index.jsx`, `views/agentflowsv2/Canvas.jsx`, `MarketplaceCanvas.jsx`) calls `useDocumentTitle(..., flowName)`, and `formatDocumentTitle` formats `"${safePage} | Flowise"` instead of Spec 4.1 `"${sanitized} — Flowise"`.
-   **P2-02 — `Provide Feedback` Dialog Missing `aria-labelledby` & Escape Containment (`PRD BR-06` / `Spec 4.4`):** In [NodeExecutionDetails.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentexecutions/NodeExecutionDetails.jsx#L1244-L1261), the `Provide Feedback` `<Dialog>` lacks `aria-labelledby` and `onKeyDown` Escape `stopPropagation()`, unlike the sibling loading dialog at line 1289.
-   **P2-03 — Two New `react-hooks/exhaustive-deps` Warnings (`PRD BR-01`):** [packages/ui/src/views/canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L640) (`setDirty` missing from `handleAddNodeByKeyboard`) and line `655` (`onConnect` missing from `handleKeyboardConnect`) emit ESLint warnings and risk stale closures.
-   **P2-04 — Unreachable Regex in `buildSafeWebVttTrack` (`PRD BR-07` / `Spec 4.11`):** In [webVtt.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/webVtt.js#L67-L70), `>` is escaped to `&gt;` on line 67 before `replace(/-->/g, '->')` runs on line 70, making line 70 dead code (timing arrows become `--&gt;` rather than `->`).
-   **P2-05 — Raw SSO Error Message in `register.jsx` (`PRD BR-05` / `Spec 4.3`):** [packages/ui/src/views/auth/register.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/auth/register.jsx#L236) passes raw `ssoLoginApi.error.message` to `setAuthError` instead of a generic error string as done in `signIn.jsx`.

---

## 4. QA-Added Black-Box Boundary & Negative-Path Tests

Without modifying or weakening any existing assertions:

1. Added 2 negative-path tests in [`packages/ui/src/__tests__/a11y/streaming-announcer.test.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/__tests__/a11y/streaming-announcer.test.js#L92-L114) covering `PRD BR-12` HTML tag stripping (`<b>`, `<script>`), Unicode BiDi control stripping (`\u202E`, `\u2066`), and `errorStream` sanitization.
2. Added 2 boundary tests in [packages/agentflow/src/Agentflow.keyboard.test.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.keyboard.test.tsx#L107-L131) covering `PRD BR-01` / `Spec 4.7.1` `Cmd/Ctrl+S` fail-closed guards (`readOnly={true}`, outside container) and `PRD BR-03(e)` `'Agentflow editor'` region accessible name.

---

## 5. Empirical Command Receipts

| Command                                                                                                                                                   | Exit Code      | Observed Result                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git diff --name-only main...HEAD \| grep -E '^(extensions/\|apps/\|packages/server/src/enterprise/\|\\.github/workflows/\|\\.husky/)'`                   | `0` (no match) | Zero frozen-path modifications across all 153 changed files.                                                                                                  |
| `grep -rn "jsx-a11y" packages/ui/src packages/agentflow/src packages/agentflow/examples`                                                                  | `0` (no match) | Zero `jsx-a11y` ESLint suppressions.                                                                                                                          |
| `PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile`                                                                                             | `0`            | Lockfile cleanly synced dependencies in workspace.                                                                                                            |
| `CI=true pnpm lint`                                                                                                                                       | `0`            | `0` errors; `9` warnings (7 pre-existing in `fieldVisibility.test.ts` + 2 new in `packages/ui/src/views/canvas/index.jsx:640,655`).                           |
| `pnpm --filter @flowiseai/agentflow lint && pnpm --filter @flowiseai/agentflow test:coverage`                                                             | `0`            | Pre-QA edits: `80/80` suites, `1289/1289` tests passed (`86.71%` Stmts / `75.03%` Branch / `79.31%` Funcs / `87.66%` Lines).                                  |
| `pnpm --filter @flowiseai/observe test`                                                                                                                   | `0`            | `25/25` suites across 2 projects, `335/335` tests passed.                                                                                                     |
| `pnpm --filter flowise-ui test:coverage`                                                                                                                  | `0`            | Pre-QA edits: `11/11` suites, `102/102` tests passed.                                                                                                         |
| `pnpm --filter flowise-ui build`                                                                                                                          | `0`            | `vite build` succeeded in `19.55s`.                                                                                                                           |
| `NODE_OPTIONS="--max_old_space_size=4096" pnpm --filter flowise-components build && NODE_OPTIONS="--max_old_space_size=4096" pnpm --filter flowise build` | `0`            | Server and components built cleanly.                                                                                                                          |
| `pnpm --filter flowise test`                                                                                                                              | `0`            | Post-build: `32/32` suites, `939/939` tests passed in `9.404s`.                                                                                               |
| `npx prettier --check docs/accessibility/WCAG-2.1-AA-VPAT.md && CI=true npx eslint docs/accessibility/WCAG-2.1-AA-VPAT.md`                                | `0`            | VPAT document passes Prettier and ESLint Markdown rules.                                                                                                      |
| `pnpm --filter flowise a11y:e2e:agentflow`                                                                                                                | `0`            | Cypress `13.13.0` / Electron 118 headless: `agentflow-examples.cy.ts` `3/3` passing in `38s`.                                                                 |
| `pnpm --filter flowise a11y:e2e:ui`                                                                                                                       | `0`            | `auth-and-shell.cy.ts` (2/2), `canvas-and-chat.cy.ts` (3/3), `dashboards-and-dialogs.cy.ts` (6/6) -> `11/11` passing in `16s`; 21/21 axe checks 0 violations. |
| `pnpm --filter @flowiseai/observe build`                                                                                                                  | **`2`**        | Failed `tsc && vite build` with `189` `TS2339` jest-dom matcher errors across 14 test files.                                                                  |
| `pnpm --filter @flowiseai/agentflow build`                                                                                                                | **`2`**        | Failed `tsc && vite build` with `549` `TS2339` jest-dom matcher errors across 32 test files.                                                                  |
| `NODE_OPTIONS="--max_old_space_size=4096" pnpm build`                                                                                                     | **`2`**        | Monorepo `turbo run build` halted at `@flowiseai/observe#build` (`exit 2`).                                                                                   |
| `pnpm --filter flowise-ui test -- src/__tests__/a11y/streaming-announcer.test.js`                                                                         | **`1`**        | `4` existing passed, `2` new QA boundary tests **failed** (HTML tags & BiDi controls not stripped).                                                           |
| `pnpm --filter @flowiseai/agentflow test -- src/Agentflow.keyboard.test.tsx`                                                                              | **`1`**        | `2` existing passed, `2` new QA boundary tests **failed** (`Cmd/Ctrl+S` executed in `readOnly={true}`, `aria-label` was `'Agentflow canvas'`).                |
| `CI=true npx eslint packages/ui/src/__tests__/a11y/streaming-announcer.test.js packages/agentflow/src/Agentflow.keyboard.test.tsx`                        | `0`            | Added QA test files pass ESLint cleanly.                                                                                                                      |
