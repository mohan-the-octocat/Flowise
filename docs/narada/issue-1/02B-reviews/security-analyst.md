# Security Analyst PRD Review — Issue #1 (`02A-PRD.md`)

**Reviewer Persona:** Principal Application Security Analyst (`security-analyst`)  
**Target Document:** [docs/narada/issue-1/02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md)  
**Repo Context:** [docs/narada/issue-1/01-repo-map.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md)

---

## Blockers

### B-1. Fail-Open E2E `axe-core` CI Gate & Missing Authentication / Secret-Redaction Contract

-   **PRD Section:** Section 4 (`BR-13`), Discovery Assumptions (`Frozen .github/workflows/main.yml`), Section 7
-   **Exact Risk:**
    -   [.github/workflows/main.yml](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L45-L53) launches `packages/server` via `pnpm start` with no auth environment variables or seeded user credentials, and runs Cypress against `http://localhost:3000`.
    -   Both existing Cypress E2E specs—[apikey.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js#L1-L3) and [variables.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/2-variables/variables.cy.js#L1-L3)—are currently **commented out** with `TODO: Disabling for now as we need to enable login first`.
    -   [RequireAuth.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/RequireAuth.jsx#L46-L48) and [DefaultRedirect.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/DefaultRedirect.jsx#L67-L69) redirect unauthenticated sessions to `/login` ([login.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/auth/login.jsx#L17-L36)).
    -   Without an explicit authenticated E2E bootstrap and fail-closed route assertion contract, `BR-13` risks: (1) **silently failing open** by auditing `/login` across all protected routes; (2) tempting implementers to commit hardcoded credentials or introduce an insecure auth-bypass flag in `packages/server`; and (3) **leaking secrets in CI logs**, since `axe-core` dumps failing `node.html` snippets when scanning `/apikey`, `/credentials`, `/variables`, or `/account`.
-   **Concrete Mitigation:**
    1. Explicitly prohibit adding any auth-bypass toggle or weakening auth middleware in `packages/server`.
    2. Specify an ephemeral, isolated E2E auth bootstrap (runtime-generated or CI env-injected test credentials against an ephemeral SQLite DB, never logged or committed).
    3. Require every authenticated `cypress-axe` / `@axe-core/playwright` spec to assert the exact post-navigation pathname (e.g., `cy.location('pathname').should('eq', '/apikey')`) and authenticated landmark (`#main-content`) **before** calling `checkA11y()`, failing closed on unexpected redirects to `/login`, `/unauthorized`, or HTTP 4xx/5xx responses.
    4. Use synthetic dummy fixtures only, never click "Show" to unmask secrets during `axe-core` runs, and redact `value` attributes / sensitive DOM text in custom `axe-core` violation reporters.

### B-2. Missing Fail-Closed `readOnly`, RBAC, `disabled`, and `isValidConnection` Guards on New Keyboard Mutation Workflows

-   **PRD Section:** Section 4 (`BR-01`, `BR-02`), Discovery Assumptions (`Keyboard canvas node connection UX`)
-   **Exact Risk:**
    -   **RBAC & Read-Only Bypass:** [CanvasRoutes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/CanvasRoutes.jsx#L20-L83) authorizes `/canvas/:id`, `/agentcanvas/:id`, and `/v2/agentcanvas/:id` with `:view` permissions only, while [CanvasHeader.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasHeader.jsx#L150-L151) gates persistence via `<Available permission={savePermission}>`. Meanwhile, [MarketplaceCanvas.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/MarketplaceCanvas.jsx#L107-L120) reuses `AgentFlowNode`/`AgentFlowEdge` for read-only previews without locking `onNodesChange`/`onEdgesChange`, and [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L219-L228) already fires `handleSave()` on `Cmd+S`/`Ctrl+S` without checking `readOnly`. Adding keyboard node insertion, nudging, Connect dialogs, and deletion without explicit `!readOnly` and RBAC checks lets read-only/view-only users mutate flow state or trigger `onSave`/`onFlowChange`.
    -   **Connection Validation Bypass:** In classic Chatflow ([canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L119-L164)), `onConnect(params)` does **not** invoke [`isValidConnection`](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/genericHelper.js#L426) internally (relying solely on pointer-drag `<Handle isValidConnection={...} />`), and directly splits `params.targetHandle.split('-')`. A keyboard "Connect output..." dialog invoking `onConnect` without validation can create illegal cycles, incompatible type bindings, or malformed handle state.
    -   **Disabled / RBAC Control Activation (`BR-02`):** Converting clickable static elements to `role="button"` + `tabIndex={0}` + `onKeyDown` without guarding `disabled`/`aria-disabled` and preserving `<Available>` / `Permission*` wrappers ([RBACButtons.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/button/RBACButtons.jsx#L7-L85)) risks keyboard activation of disabled or unauthorized controls.
-   **Concrete Mitigation:**
    1. Require all keyboard mutation shortcuts (`Enter`/`Space` insert, arrow nudge, keyboard Connect, `Delete`/`Backspace`, and `Cmd/Ctrl+S`) to fail closed when `readOnly` is true, when the canvas is a `MarketplaceCanvas` preview, or when `hasPermission(savePermission)` is false (for write actions).
    2. Enforce `isValidConnection` ([genericHelper.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/genericHelper.js#L426)), `isValidConnectionAgentflowV2` ([genericHelper.js](file:///home/runner/work/Flowise/Flowise/packages/ui/src/utils/genericHelper.js#L463)), and `@flowiseai/agentflow`'s connection validator both when filtering candidate targets in the keyboard Connect UI and defensively inside `onConnect` itself.
    3. Require every `BR-02` keyboard-enabled control to short-circuit `onKeyDown` when `disabled` or `aria-disabled="true"` and retain all existing RBAC wrappers.

---

## Majors

### M-1. WebVTT Caption Injection, `STYLE` Spoofing, CSP Conflicts & `blob:` Memory-Leak DoS

-   **PRD Section:** Section 4 (`BR-07`), Discovery Assumptions (`Audio/media captions`), Section 6 (`Security & DOM safety`)
-   **Exact Risk:**
    -   `BR-07` generates `blob:`/`data:text/vtt` `<track kind="captions">` from chat message text/transcripts in [ChatMessage.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ChatMessage.jsx#L2233-L2240) and [ViewMessagesDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/ViewMessagesDialog.jsx#L675-L682).
    -   Section 6 forbids `dangerouslySetInnerHTML`, which is insufficient for **WebVTT syntax injection**: untrusted chat/LLM text containing `\n\n`, `-->`, `STYLE`, `NOTE`, `REGION`, or cue tags (`<c>`, `<v>`, `<ruby>`, `<00:00:01.000>`) can break out of cue payloads, inject WebVTT CSS `STYLE` blocks supported by Chromium/WebKit, or spoof caption cues.
    -   Creating `blob:` URLs inside `renderFileUploads` on every re-render without `URL.revokeObjectURL()` causes unbounded memory leaks (client DoS via long transcripts); conversely, `data:text/vtt` is blocked by strict enterprise reverse-proxy CSPs (`media-src 'self' blob:`).
-   **Concrete Mitigation:**
    -   Build a dedicated pure utility (e.g., `buildSafeWebVttTrack(text)`) that normalizes line endings, collapses blank lines (`\n{2,}`), escapes `&`, `<`, `>`, neutralizes `-->`, and truncates to a bounded max length (e.g., 16 KB) with a plain-text truncation note.
    -   Manage `blob:` URLs via a dedicated hook/subcomponent using `useEffect` + `URL.revokeObjectURL()` cleanup, failing gracefully if `Blob`/`blob:` is blocked, and add unit tests for WebVTT injection payloads (`\n\nSTYLE\n::cue...`, `-->`, `<c.evil>`).

### M-2. Pre-Existing Unsanitized `html-react-parser` XSS in `packages/ui` `TooltipWithParser.jsx`

-   **PRD Section:** Section 4 (`BR-04`, `BR-05`)
-   **Exact Risk:**
    -   [packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx#L11-L12) renders an unlabeled `<IconButton>` (directly in `BR-04` scope) and calls `parser(title)` **without `DOMPurify.sanitize(title)`**, unlike [packages/agentflow/src/atoms/TooltipWithParser.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/atoms/TooltipWithParser.tsx#L21) which properly sanitizes with `DOMPurify.sanitize(title)`.
    -   Crafted node, custom tool, or marketplace template descriptions can inject arbitrary HTML/event payloads via `TooltipWithParser`, and reusing `title` for accessible naming without sanitization/text-stripping would leak raw markup into ARIA attributes.
-   **Concrete Mitigation:**
    -   Wrap `title` in `DOMPurify.sanitize(title)` in [packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx#L11) (matching `packages/agentflow`), and strip HTML to plain text if deriving an `aria-label`.

### M-3. Secret Exposure Hygiene Across ARIA Attributes, Live Regions, and E2E Violation Reports

-   **PRD Section:** Section 4 (`BR-04`, `BR-05`, `BR-12`, `BR-13`), Section 6 (`Security & DOM safety`)
-   **Exact Risk:**
    -   [packages/ui/src/views/apikey/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/apikey/index.jsx#L88-L98) renders masked/unmasked API keys alongside unlabeled Copy/Show `<IconButton>` controls, and `credentials`, `variables`, and `auth` views manage passwords and secret tokens.
    -   Without explicit secret-hygiene rules, adding contextual `aria-label` strings, `role="alert"` error messages, or `axe-core` failure dumps can inadvertently copy secret substrings, password values, or signed URLs into accessibility trees, screen-reader speech logs, or CI build output.
-   **Concrete Mitigation:**
    -   Add a mandatory Section 6 invariant: never interpolate secret values, API key substrings, passwords, credentials, or signed file URLs into `aria-label`, `aria-describedby`, `aria-live`, `alt`, or `document.title` (use non-secret names such as `"Copy API key for DefaultKey"`).
    -   Ensure form validation `role="alert"` regions report field-level errors without echoing input values, and redact `value` attributes/sensitive DOM nodes in `axe-core` reporters.

### M-4. Keyboard Auto-Repeat DoS & Destructive `Backspace` / Dialog-Scope Race Conditions

-   **PRD Section:** Section 4 (`BR-01`, `BR-06`), Section 7
-   **Exact Risk:**
    -   `BR-01` introduces `Enter`/`Space` node insertion and `Delete`/`Backspace` deletion without rejecting `event.repeat === true`. Holding a key down fires repeated events, enabling rapid unbounded node creation (client memory/DOM DoS and oversized `flowData` save payloads) or cascading deletion of adjacent elements.
    -   Both [packages/ui/src/views/canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L600) and [packages/ui/src/views/agentflowsv2/Canvas.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L735) intentionally restrict `deleteKeyCode` to `['Delete']` (omitting `Backspace`) to prevent accidental node deletion while editing embedded rich editors (CodeMirror/TipTap) or MUI Popovers/Selects. Adding `Backspace` without verifying open modal state (`canvas.canvasDialogShow`, `state.editingNodeId`), Shadow DOM `activeElement`, and ARIA `role="textbox"`/`role="combobox"` risks accidental destructive mutations.
    -   Note also the global `window.addEventListener('paste', handlePaste)` flow-overwrite listener in [canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L533-L549); new keyboard shortcuts must not conflict with modal/editor focus scoping.
-   **Concrete Mitigation:**
    -   Reject `event.repeat === true` on all discrete mutation shortcuts (node insertion, deletion, Connect confirmation).
    -   Keep deletion bound to `Delete` only—or restrict `Backspace` strictly to when focus is directly on a canvas `.react-flow__node`/`.react-flow__edge` element AND no dialog (`canvas.canvasDialogShow`, `state.editingNodeId`), popover, `[contenteditable]`, `input`, `textarea`, `select`, `role="textbox"`, or `role="combobox"` is active.

---

## Minors

### m-1. Prompt-Injection, BiDi Spoofing & Speech-Queue DoS in Streaming Chat Live Regions

-   **PRD Section:** Section 4 (`BR-12`), Section 6 (`Security & DOM safety`)
-   **Exact Risk:** Untrusted LLM output announced via `aria-live="polite"` in `ChatMessage.jsx` / `ChatPopUp.jsx` may contain massive Markdown/code blocks (locking up screen-reader speech queues), raw HTML/Markdown syntax, or prompt-injected/BiDi-override text (`U+202A–U+202E`, `U+2066–U+2069`) impersonating system alerts to blind users.
-   **Concrete Mitigation:** Strip HTML/Markdown to plain text, strip Unicode BiDi/control characters, prefix announcements with clear attribution (e.g., `"Assistant responded: ..."`), and cap live-region announcement length (e.g., 500–1,000 chars with a cue to read the full message in the `role="log"` transcript).

### m-2. Untrusted Flow Names & Pre-Auth Metadata in Dynamic `document.title`

-   **PRD Section:** Section 4 (`BR-08`), Section 6
-   **Exact Risk:** Reflecting flow names into `document.title` (`<Page or Flow Name> - Flowise`) without stripping newlines/BiDi/control characters or bounding length allows visual title spoofing in browser tabs/history; setting flow names before auth/authz completes could leak flow metadata on unauthorized routes.
-   **Concrete Mitigation:** Sanitize `document.title` inputs by stripping control/BiDi characters, collapsing whitespace, capping length (e.g., 80 chars), and updating flow-specific titles strictly after authorized flow data loads (never from raw URL params or on `/unauthorized`).

### m-3. Supply-Chain Hygiene for New Accessibility Test Dependencies & Execution `alt` Text

-   **PRD Section:** Section 4 (`BR-07`, `BR-13`)
-   **Exact Risk:** Introducing `jest-axe`, `cypress-axe`, `@axe-core/playwright`, and `axe-core` across workspaces risks accidentally bundling test packages into production `build/`/`dist/` outputs if misplaced in `dependencies`. Additionally, adding `alt` text to images in [NodeExecutionDetails.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentexecutions/NodeExecutionDetails.jsx#L585-L607) must not expose internal `FILE-STORAGE::` paths or signed URL query strings.
-   **Concrete Mitigation:** Pin all new a11y testing packages strictly under `devDependencies`, verify `pnpm-lock.yaml` integrity with `--frozen-lockfile`, confirm zero `axe-core` imports in production bundles, and derive `alt` attributes strictly from sanitized display names/tool names (never raw URLs/paths).

---

## Open Questions for Human Gate #1

1. **Authenticated Cypress E2E Bootstrap under Frozen `.github/workflows/main.yml` (`B-1`):** Because `.github/workflows/main.yml` is frozen and launches `pnpm start` with no auth env vars (and both existing Cypress specs are disabled pending login), should `packages/server/cypress` perform an ephemeral first-run organization/admin setup against a fresh local SQLite database using runtime-generated test credentials, or will maintainers unlock `.github/workflows/main.yml` to inject dedicated CI test secrets/env vars?
2. **Canvas `Backspace` Deletion vs. `Delete`-Only (`M-4`):** Classic Chatflow (`packages/ui/src/views/canvas/index.jsx:600`) and Agentflow v2 (`packages/ui/src/views/agentflowsv2/Canvas.jsx:735`) intentionally bind node deletion to `['Delete']` only to avoid accidental deletion inside embedded editors. Should `BR-01` standardize on `Delete`-only (avoiding `Backspace` collisions altogether) or strictly gate `Backspace` to focused `.react-flow__node`/`.react-flow__edge` elements outside all editors and modals?
3. **WebVTT Transport & Enterprise CSP Policy (`M-1`):** Should `BR-07` standardize exclusively on lifecycle-managed `blob:` URLs (with `URL.revokeObjectURL` cleanup) rather than `data:text/vtt` URLs, to stay compatible with strict enterprise reverse-proxy CSPs (`media-src 'self' blob:`)?
4. **In-Scope Remediation of Unsanitized `TooltipWithParser.jsx` (`M-2`):** Confirm that adding `DOMPurify.sanitize(title)` to `packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx` (matching `packages/agentflow`) is approved as part of `BR-04` remediation.
