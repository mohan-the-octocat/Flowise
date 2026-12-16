# Black-Box QA Report: Issue #1 (Attempt 2)

-   **Verdict:** `PASS`
-   **Issue:** `#1` — Implement ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow
-   **Branch / Commit:** `narada/issue-1` at `a6244088` (`git diff main...HEAD`, 158 changed files)
-   **Baseline Specifications:**
    -   [02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md) (`BR-01` – `BR-14`)
    -   [02C-FUNCTIONAL-SPEC.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md)
    -   [02D-IMPLEMENTATION-PLAN.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02D-IMPLEMENTATION-PLAN.md)
-   **QA Stage:** Narada Step 04 (`blackbox-qa`, independent zero-context verification, Attempt 2)
-   **Report Date (UTC):** `2026-12-16T08:39:00Z`

---

## 1. Executive Summary

Independent black-box verification of commit `a6244088` against [02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md) (`BR-01`–`BR-14`), [02C-FUNCTIONAL-SPEC.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02C-FUNCTIONAL-SPEC.md), [02D-IMPLEMENTATION-PLAN.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02D-IMPLEMENTATION-PLAN.md), and `git diff main...HEAD` returns **`PASS`**.

All blockers identified in Attempt 1 were remediated and verified empirically at HEAD `a6244088`:

1. **Monorepo Build Restored (`pnpm build` exit `0`):** All `6` Turborepo workspace builds (`flowise-ui`, `@flowiseai/observe`, `@flowiseai/agentflow`, `flowise-components`, `flowise`) compile and bundle cleanly via explicit `@testing-library/jest-dom` type import bridges in [`packages/agentflow/src/__test_utils__/jest-dom.d.ts`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/__test_utils__/jest-dom.d.ts) and [`packages/observe/src/__test_utils__/jest-dom.d.ts`](file:///home/runner/work/Flowise/Flowise/packages/observe/src/__test_utils__/jest-dom.d.ts).
2. **All Attempt 1 Functional & Security Gaps Resolved:**
    - `Agentflow.tsx` scopes `Cmd/Ctrl+S` to `reactFlowWrapper.current`, blocks `readOnly`, editable targets, and open modal dialogs, and sets `aria-label='Agentflow editor'` on the canvas region (`PRD BR-01`, `BR-03(e)`).
    - `packages/agentflow` enforces global `hasOpenModalDialog()` inside [`canExecuteCanvasKeyboardMutation`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/core/utils/keyboardCanvas.ts) and `readOnly` defense-in-depth in [`NodeToolbarActions.tsx`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/NodeToolbarActions.tsx).
    - [`streamingAnnouncer.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/streamingAnnouncer.js) strips HTML tags, Markdown syntax, C0/C1 control characters, and Unicode BiDi isolate/override characters across both `sanitizeCompletionSummary` and `errorStream` (`PRD BR-12`).
    - [`useDocumentTitle.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/hooks/useDocumentTitle.js) and [`titleSanitizer.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/titleSanitizer.js) wire sanitized em-dash (`—`) route + dynamic entity titles across Chatflow, Agentflow v2, and Marketplace views with monotonic navigation generation protection (`PRD BR-08`).
    - [`NodeExecutionDetails.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentexecutions/NodeExecutionDetails.jsx) adds `aria-labelledby`, Escape `stopPropagation()`, 30s loading alert timeout, `Cancel` escape hatch, and ref-based focus management (`PRD BR-06`), while [`webVtt.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/webVtt.js), [`register.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/auth/register.jsx), and [`views/canvas/index.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx) resolve timing-arrow order, generic SSO error masking, and hook dependency hygiene.
3. **Full Automated CI & Accessibility Gates Green:** Zero ESLint errors, zero `jsx-a11y/*` inline suppressions, zero frozen-path diffs, `100%` pass rates across all 4 package test suites (`80` agentflow + `25` observe + `11` ui + `32` server suites), `@flowiseai/agentflow` coverage thresholds exceeded (`86.79%` Stmts / `75.4%` Branches / `79.36%` Funcs / `87.76%` Lines), and `pnpm test:a11y:e2e` passing **`14/14`** Cypress specs across **21 `(surface, mode)` checks** with **`0` critical/serious/moderate/minor violations** and **`0` active waivers**.

---

## 2. Requirements Traceability Matrix (`PRD BR-01`–`BR-14` & `02C-FUNCTIONAL-SPEC.md`)

| PRD ID  | Spec Section / Spec ID        | Requirement Summary                                                               | Empirical Verification Evidence                                                                                                                                                              | Status   |
| ------- | ----------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `BR-01` | `4.7` (`Spec BR-07`)          | Fail-closed keyboard node palette, move/delete/connect, shortcuts popover, save   | `keyboardCanvas.test.tsx`, `useKeyboardCanvas.test.tsx`, `Agentflow.keyboard.test.tsx`, `canvas-keyboard.a11y.test.jsx`, `agentflow-examples.cy.ts`, `canvas-and-chat.cy.ts`                 | **PASS** |
| `BR-02` | `4.2` (`Spec BR-02`)          | Semantic interactive controls, RBAC/props parity, 0 `jsx-a11y` suppressions       | `grep_search` (`0` matches in `packages/ui/src`, `packages/agentflow/src`, `packages/agentflow/examples`), `CI=true pnpm lint` (`exit 0`), `semantic-controls.a11y.test.jsx`, `Agentflow.a11y.test.tsx` | **PASS** |
| `BR-03` | `4.1` (`Spec BR-01`)          | Skip-to-content (`#main-content`) & semantic landmarks across layouts + Agentflow | `landmarks-and-titles.a11y.test.jsx`, `Agentflow.keyboard.test.tsx` (`'Agentflow editor'`), `auth-and-shell.cy.ts`, `agentflow-examples.cy.ts`                                                | **PASS** |
| `BR-04` | `4.2`, `4.4`                  | Accessible names, disclosure states (`aria-expanded`), `DOMPurify` tooltips       | `semantic-controls.a11y.test.jsx`, `dialogs-and-tooltips.a11y.test.jsx`, `Agentflow.a11y.test.tsx`, 21/21 Cypress `axe-core` surface checks                                                  | **PASS** |
| `BR-05` | `4.3` (`Spec BR-03`)          | Form labels, `autoComplete`, `aria-invalid`, secret masking, anti-enumeration     | `forms-and-auth.a11y.test.jsx`, `auth-and-shell.cy.ts`, `register.jsx` / `signIn.jsx` audit                                                                                                | **PASS** |
| `BR-06` | `4.4` (`Spec BR-04`)          | Modals, `ConfirmDialog` `Cancel` focus, `Escape` containment, loading escape      | `dialogs-and-tooltips.a11y.test.jsx`, `EditNodeDialog.a11y.test.tsx`, `dashboards-and-dialogs.cy.ts`, `NodeExecutionDetails.jsx` (30s timeout + `Cancel`)                                    | **PASS** |
| `BR-07` | `4.11` (`Spec BR-11`)         | Non-text `alt`, sanitized WebVTT captions, `blob:` URL cleanup, text fallback     | `webvtt-and-media.test.jsx`, [`webVtt.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/webVtt.js) (`-->` before `>` escaping)                                             | **PASS** |
| `BR-08` | `4.1` (`Spec BR-01`)          | Sanitized dynamic route & loaded flow page titles (`— Flowise`), stale-load guard | `landmarks-and-titles.a11y.test.jsx` (incl. QA stale-generation boundary test), `auth-and-shell.cy.ts`, `canvas/index.jsx` & `Canvas.jsx` wiring                                           | **PASS** |
| `BR-09` | `4.5`, `4.9` (`BR-05`, `09`)  | Mode-split light/dark `>=4.5:1` / `>=3.0:1` contrast, non-color status, 320px reflow | `theme-contrast.test.js`, `tokens.test.ts`, `NodeStatusIndicator.test.tsx`, `dashboards-and-dialogs.cy.ts` (320px reflow check)                                                              | **PASS** |
| `BR-10` | `4.6` (`Spec BR-06`)          | Dual-ring `:focus-visible` indicators in Light & Dark modes across nodes/controls | `style.scss`, `canvas.css`, `compStyleOverride.js`, `Agentflow.a11y.test.tsx`, 21/21 Cypress Light/Dark audits                                                                               | **PASS** |
| `BR-11` | `4.10` (`Spec BR-10`)         | `prefers-reduced-motion: reduce` CSS & JS suppression across motion hooks         | `reduced-motion.test.jsx`, `useReducedMotion.test.tsx`, `style.scss`, `canvas.css`, `NavMotion.jsx`, `AnimateButton.jsx`                                                                     | **PASS** |
| `BR-12` | `4.8` (`Spec BR-08`)          | Live regions, 15s heartbeat, 800-char sanitized completion & error announcements  | `streaming-announcer.test.js`, `ValidationFeedback.test.tsx`, `canvas-and-chat.cy.ts` (deterministic offline SSE fixtures)                                                                   | **PASS** |
| `BR-13` | `4.12`, `4.13`                | Automated CI gate (`pnpm build`, coverage >=80% agentflow, `cypress-axe` E2E)     | `pnpm build` (`6/6`), `agentflow test:coverage` (`86.79%` Stmts), `observe` (`25/25`), `ui` (`11/11`), `server` (`32/32`), `pnpm test:a11y:e2e` (`14/14` Cypress, `0` violations)            | **PASS** |
| `BR-14` | `4.14` (`Spec BR-14`)         | Auditable ITI VPAT 2.4 (WCAG 2.1 Edition) with 30 Level A + 20 Level AA criteria  | [WCAG-2.1-AA-VPAT.md](file:///home/runner/work/Flowise/Flowise/docs/accessibility/WCAG-2.1-AA-VPAT.md) verified against Prettier & ESLint Markdown rules                                      | **PASS** |

---

## 3. Architecture, Security & Governance Verification

1. **Frozen-Path Integrity:** `git diff --name-only main...HEAD | grep -E '^(extensions/|apps/|packages/server/src/enterprise/|\.github/workflows/|\.husky/)'` returned empty across all 158 changed files.
2. **Zero `jsx-a11y` Suppressions:** Ripgrep checks across [`packages/ui/src`](file:///home/runner/work/Flowise/Flowise/packages/ui/src), [`packages/agentflow/src`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src), and [`packages/agentflow/examples`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/examples) returned `0` matches.
3. **`@flowiseai/agentflow` 4-Layer Architecture & ESLint Boundaries:** Verified via `pnpm --filter @flowiseai/agentflow lint` (`0` errors, `0` boundary violations; only 7 pre-existing `@typescript-eslint/no-explicit-any` warnings in `fieldVisibility.test.ts`).
4. **Security & Input Sanitization Boundary Checks:**
    - [`streamingAnnouncer.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/streamingAnnouncer.js): strips `<script>`/`<b>` HTML tags, Markdown syntax, C0/C1 control chars, and BiDi isolate/override chars before writing to `aria-live` regions, caps output at 800 characters, and clears debounce/heartbeat timers on reset.
    - [`titleSanitizer.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/titleSanitizer.js) & [`useDocumentTitle.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/hooks/useDocumentTitle.js): strips control/BiDi characters, enforces 60-character segment limits, and blocks stale async entity-name overwrites across route transitions.
    - [`webVtt.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/webVtt.js): escapes HTML characters cleanly after preserving `-->` cues and revokes created `blob:` URLs on unmount/change in [`AccessibleAudioPlayer.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/extended/AccessibleAudioPlayer.jsx).
    - Fail-closed canvas keyboard guards: both `packages/ui` and `packages/agentflow` verify `readOnly`, non-editable focus target, no open modal dialogs, and container scope before running graph mutations or `Cmd/Ctrl+S`.
5. **Non-Blocking Procedural Governance Note:** [WCAG-2.1-AA-VPAT.md](file:///home/runner/work/Flowise/Flowise/docs/accessibility/WCAG-2.1-AA-VPAT.md) Section 1 notes baseline SHA `79fd0698...` with `(final release SHA locked at Gate #2/#3)`, and Section 7.2 tracks manual VoiceOver/NVDA walkthrough sign-off and legal/compliance approval as Gate #3 release-governance steps.

---

## 4. QA-Added Black-Box Boundary Tests

Without modifying, skipping, or weakening any existing assertions:

1. **Stale Route Entity-Title Guard (`PRD BR-08` / `Spec 4.1`):** Added boundary test `'stale async entityName from an earlier navigation generation never overwrites the active route title'` in [`landmarks-and-titles.a11y.test.jsx`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/__tests__/a11y/landmarks-and-titles.a11y.test.jsx#L151-L181), confirming that when a route transition increments `activeNavigationGeneration`, late entity resolution on an earlier mounted route hook does not overwrite `document.title`.
2. **Preserved Attempt 1 Boundary Suites:** Previously added negative-path tests in [`streaming-announcer.test.js`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/__tests__/a11y/streaming-announcer.test.js) (HTML tag stripping, BiDi stripping, `errorStream` sanitization) and [`Agentflow.keyboard.test.tsx`](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.keyboard.test.tsx) (`Cmd/Ctrl+S` fail-closed guards & `'Agentflow editor'` region label) now all pass unconditionally against the repaired implementation.

---

## 5. Empirical Verification Receipts (HEAD `a6244088`)

| Verification Command                                                                 | Exit Code      | Exact Empirical Result                                                                                                                                                                    |
| ------------------------------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git diff --name-only main...HEAD \| grep -E '^(extensions/\|apps/\|packages/server/src/enterprise/\|\\.github/workflows/\|\\.husky/)' \|\| echo FROZEN_PATHS_CLEAN` | `0`            | `FROZEN_PATHS_CLEAN` across all 158 changed files.                                                                                                                                        |
| `grep_search` (`ripgrep`) for `jsx-a11y` in `packages/ui/src`, `packages/agentflow/src`, `packages/agentflow/examples` | `0` (no match) | `0` matches (`0` inline `jsx-a11y/*` suppressions).                                                                                                                                       |
| `PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile && CI=true pnpm lint`   | `0`            | Lockfile verified; ESLint `0` errors (`7` pre-existing `@typescript-eslint/no-explicit-any` warnings in `fieldVisibility.test.ts`). Re-verified post-QA edits.                            |
| `NODE_OPTIONS="--max_old_space_size=4096" pnpm build`                                | `0`            | Turborepo `6 successful, 6 total` (`flowise-ui`, `@flowiseai/observe`, `@flowiseai/agentflow`, `flowise-components`, `flowise`).                                                          |
| `pnpm --filter @flowiseai/agentflow lint && pnpm --filter @flowiseai/agentflow test:coverage` | `0`            | `80/80` suites, `1298/1298` tests passed (`0` snapshots); Coverage: `86.79%` Stmts (`3393/3909`), `75.4%` Branches (`1643/2179`), `79.36%` Funcs (`723/911`), `87.76%` Lines (`3171/3613`). |
| `pnpm --filter @flowiseai/observe test`                                              | `0`            | `25/25` suites across 2 Jest projects, `335/335` tests passed (`0` snapshots).                                                                                                            |
| `pnpm --filter flowise-ui test:coverage`                                             | `0`            | Post-QA boundary test addition: `11/11` suites across 2 Jest projects, `106/106` tests passed (`0` snapshots).                                                                            |
| `pnpm --filter flowise test`                                                         | `0`            | `32/32` suites, `939/939` tests passed (`0` snapshots).                                                                                                                                   |
| `pnpm test:a11y:e2e`                                                                 | `0`            | Cypress `13.13.0` (headless Electron 118): `a11y:e2e:agentflow` (`3/3` in `agentflow-examples.cy.ts`) + `a11y:e2e:ui` (`11/11` across `auth-and-shell`, `canvas-and-chat`, `dashboards-and-dialogs`) = `14/14` passing. |
| Verified report [a11y-compliance-summary.json](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/reports/a11y-compliance-summary.json) & [a11y-waivers.json](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/fixtures/a11y/a11y-waivers.json) | N/A            | `axe-core@4.11.2` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`), `passed: true`, **21 `(surface, mode)` checks**: `0` critical, `0` serious, `0` moderate, `0` minor, `0` active waivers (`[]`). |
