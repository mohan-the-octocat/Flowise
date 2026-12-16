# Functional Specification: ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow

-   **Issue:** `#1` — Implement ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow
-   **Pipeline Stage:** Narada Step 02C (`system-architect`)
-   **Upstream Artifacts:**
    -   `docs/narada/issue-1/02A-PRD.md` (Validated PRD — `BR-01` through `BR-14`)
    -   `docs/narada/issue-1/02B-PRD-VALIDATION.md` (Security & Compliance Gate — `BLK-01`..`BLK-06`, `MAJ-01`..`MAJ-08`, `MIN-01`..`MIN-08`)
    -   `docs/narada/issue-1/01-repo-map.md` (Codebase Architecture & Conventions)
-   **Target Packages & Surfaces:**
    -   `packages/ui` (`flowise-ui@3.1.4`) — Main console, Authentication, Chatflows v1, Agentflows v2, Marketplace, Chat/Bot Previews, Dialogs, Forms, Tables, Theme
    -   `packages/agentflow` (`@flowiseai/agentflow@0.0.0-dev.14`) — Standalone ReactFlow canvas library (`core` -> `atoms` / `infrastructure` -> `features` -> `Agentflow.tsx`) and `examples/` Vite app
    -   `packages/observe` (`@flowiseai/observe`) — Synchronized shared base theme tokens (`src/core/theme/tokens.ts`)
    -   `packages/server/cypress` (`flowise`) — Real-browser `cypress-axe` (`axe-core@4.11.2`) E2E accessibility verification harness
    -   `docs/accessibility/WCAG-2.1-AA-VPAT.md` — ITI VPAT 2.4 (WCAG 2.1 Edition) Accessibility Conformance Report (ACR)

---

## 1. Governance & Frozen Paths Invariant

The following paths are **strictly frozen** and MUST NOT be created, modified, or deleted by any workstream:

-   `extensions/**`
-   `apps/*` (except `apps/oss-app/**` if ever needed; no `apps/**` modifications are required for this specification)
-   `packages/server/src/enterprise/**`
-   `.github/workflows/**`
-   `.husky/**`

All CI integration hooks into the existing `.github/workflows/main.yml` steps (`pnpm lint`, `pnpm build`, `pnpm test:coverage`, and `cypress-io/github-action@v7.1.5` executing in `packages/server` against `http://localhost:3000`) without modifying any file under `.github/workflows/**`.

---

## 2. Requirements Traceability Matrix (`BR-01` – `BR-14`)

| Req ID  | WCAG 2.1 Criteria                                          | Security / Compliance Controls (`02B`)                                                                                                                                                          | Target Modules & Files                                                                                                                                                                                                                                                                                                                  | Verification Tests                                                                                                                                                             |
| ------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `BR-01` | SC 1.3.1, 2.4.1, 2.4.2, 3.1.1 (A)                          | `MAJ-08` (strip control/BiDi chars, 80-char title cap, stale async guard)                                                                                                                       | `packages/ui/public/index.html`, `packages/ui/src/layout/{MainLayout,MinimalLayout,AuthLayout}/**`, `packages/ui/src/utils/titleSanitizer.js`, `packages/ui/src/routes/{MainRoutes,CanvasRoutes,AuthRoutes,ExecutionRoutes,ChatbotRoutes}.jsx`                                                                                          | `packages/ui/src/__tests__/a11y/landmarks-and-titles.a11y.test.jsx`, `packages/server/cypress/e2e/a11y/shell-navigation.cy.ts`                                                 |
| `BR-02` | SC 1.3.1, 2.1.1, 2.1.3, 2.5.3, 4.1.2 (A)                   | Zero `jsx-a11y` suppressions across `packages/ui` & `packages/agentflow`                                                                                                                        | `SaveChatflowDialog.jsx`, `ViewMessagesDialog.jsx`, `NodeExecutionDetails.jsx`, `agentflowsv2/EditNodeDialog.jsx`, `CanvasHeader.jsx`, `ChatMessage.jsx`, `Input.jsx`, `NodeInputHandler.jsx`, `TooltipWithParser.jsx`, `packages/agentflow/src/{atoms,features}/**`, `packages/agentflow/examples/src/demos/E2eExample.tsx`            | `pnpm lint`, `packages/ui/src/__tests__/a11y/semantic-controls.a11y.test.jsx`, `packages/agentflow/src/**/*.a11y.test.tsx`                                                     |
| `BR-03` | SC 1.3.1, 1.3.5, 3.3.1, 3.3.2 (A), 3.3.3, 3.3.4 (AA)       | `MAJ-05` (no user enumeration in auth errors; never expose raw secrets in `aria-*`)                                                                                                             | `packages/ui/src/views/auth/{signIn,register,forgotPassword,resetPassword,ssoSuccess}.jsx`, `packages/ui/src/views/organization/index.jsx`, `packages/ui/src/views/credentials/**`, `packages/ui/src/views/apikey/**`, `packages/ui/src/views/variables/**`, `packages/ui/src/ui-component/input/**`, `packages/agentflow/src/atoms/**` | `packages/ui/src/__tests__/a11y/forms-and-auth.a11y.test.jsx`, `packages/server/cypress/e2e/a11y/auth-and-forms.cy.ts`                                                         |
| `BR-04` | SC 2.1.2, 2.4.3, 4.1.2 (A), 1.4.13 (AA)                    | `MAJ-04` (`DOMPurify.sanitize` before `html-react-parser`), `MIN-02` (destructive focus on `Cancel`), `MIN-03` (30s loading dialog escape hatch)                                                | `ConfirmDialog.jsx`, `SaveChatflowDialog.jsx`, `ViewMessagesDialog.jsx`, `NodeExecutionDetails.jsx`, `EditNodeDialog.jsx` (UI + Agentflow), `TooltipWithParser.jsx`, `NodeInfoDialog.jsx`                                                                                                                                               | `packages/ui/src/__tests__/a11y/dialogs-and-tooltips.a11y.test.jsx`, `packages/agentflow/src/features/node-editor/EditNodeDialog.a11y.test.tsx`                                |
| `BR-05` | SC 1.4.1 (A), 1.4.3, 1.4.11 (AA)                           | `BLK-03` (mode-split light & dark palettes), `MIN-08` (preserve exported `Tokens` type & `packages/observe` parity)                                                                             | `packages/ui/src/assets/scss/_themes-vars.module.scss`, `packages/ui/src/themes/{palette,index}.js`, `packages/agentflow/src/core/theme/{tokens,createAgentflowTheme,cssVariables}.ts`, `packages/observe/src/core/theme/tokens.ts`                                                                                                     | `packages/ui/src/__tests__/a11y/theme-contrast.test.js`, `packages/agentflow/src/core/theme/tokens.test.ts`                                                                    |
| `BR-06` | SC 2.4.7, 1.4.11 (AA), 2.4.11 (2.2 AA voluntary alignment) | Dual-ring focus indicator `>= 3:1` in light & dark modes; no sticky header occlusion                                                                                                            | `packages/ui/src/assets/scss/style.scss`, `packages/ui/src/themes/compStyleOverride.js`, `packages/agentflow/src/features/canvas/canvas.css`, `packages/agentflow/src/core/theme/createAgentflowTheme.ts`                                                                                                                               | `packages/server/cypress/e2e/a11y/focus-and-motion.cy.ts`, `packages/agentflow/src/Agentflow.a11y.test.tsx`                                                                    |
| `BR-07` | SC 2.1.1, 2.1.2, 2.1.4, 4.1.2 (A) (+ SC 2.5.7 voluntary)   | `BLK-05` (`Delete`-only, `event.repeat` guard, Undo recovery), `MAJ-01` (fail-closed `readOnly`/RBAC/`isValidConnection`), `MAJ-06` (container-scoped keys, `keyup`/250ms debounce)             | `packages/agentflow/src/Agentflow.tsx`, `packages/agentflow/src/features/canvas/**`, `packages/agentflow/src/features/node-palette/**`, `packages/ui/src/views/canvas/**`, `packages/ui/src/views/agentflowsv2/**`, `packages/ui/src/views/marketplaces/MarketplaceCanvas.jsx`                                                          | `packages/agentflow/src/Agentflow.keyboard.test.tsx`, `packages/ui/src/__tests__/a11y/canvas-keyboard.a11y.test.jsx`, `packages/server/cypress/e2e/a11y/canvas-keyboard.cy.ts` |
| `BR-08` | SC 4.1.3 (AA)                                              | `MAJ-07` (reconnect deduplication, max 1 update / 15s, 800-char cap, immediate `role="alert"` on error/abort)                                                                                   | `packages/ui/src/utils/useNotifier.js`, `packages/ui/src/utils/streamingAnnouncer.js`, `packages/ui/src/views/chatmessage/{ChatMessage,ChatPopUp,ChatExpandDialog}.jsx`, `packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx`                                                                                     | `packages/ui/src/__tests__/a11y/streaming-announcer.test.js`, `packages/agentflow/src/features/canvas/components/ValidationFeedback.test.tsx`                                  |
| `BR-09` | SC 1.4.4, 1.4.10, 1.4.12 (AA)                              | `MIN-05` (SC 1.4.10 2D exception strictly scoped to `.react-flow__renderer`; chrome reflows at `320px`)                                                                                         | `packages/ui/src/themes/typography.js`, `packages/ui/src/layout/MainLayout/**`, `packages/ui/src/ui-component/table/**`, `packages/ui/src/ui-component/dialog/**`, `packages/agentflow/src/features/node-palette/AddNodesDrawer.tsx`                                                                                                    | `packages/server/cypress/e2e/a11y/reflow-and-zoom.cy.ts`                                                                                                                       |
| `BR-10` | SC 2.2.2 (A) (+ SC 2.3.3 AAA voluntary)                    | `MIN-04` (suppress CSS, ReactFlow edge dash, `NavigationScroll`, `NavMotion`, `AnimateButton`, `react-rewards`)                                                                                 | `packages/ui/src/hooks/useReducedMotion.js`, `packages/ui/src/assets/scss/style.scss`, `packages/ui/src/layout/{NavigationScroll,NavMotion}.jsx`, `packages/ui/src/ui-component/extended/AnimateButton.jsx`, `packages/agentflow/src/features/canvas/canvas.css`                                                                        | `packages/ui/src/__tests__/a11y/reduced-motion.test.jsx`, `packages/server/cypress/e2e/a11y/focus-and-motion.cy.ts`                                                            |
| `BR-11` | SC 1.1.1, 1.2.1, 1.2.2 (A)                                 | `BLK-06` (`buildSafeWebVttTrack` sanitization, `blob:` lifecycle + `URL.revokeObjectURL`), `MIN-06` (`document.documentElement.lang                                                             |                                                                                                                                                                                                                                                                                                                                         | 'und'`), `MIN-07` (honest uncaptioned disclosure)                                                                                                                              | `packages/ui/src/utils/webVtt.js`, `packages/ui/src/views/chatmessage/ChatMessage.jsx`, `packages/ui/src/views/chatbots/BotMessagePreview.jsx`, `packages/ui/src/ui-component/cards/**`, `packages/agentflow/src/atoms/NodeCardWrapper.tsx` | `packages/ui/src/__tests__/a11y/webvtt-and-media.test.jsx` |
| `BR-12` | Automated Unit, Static Lint & Contrast Gates               | Strict `jsx-a11y/recommended` in `@flowiseai/agentflow`, dual-project Jest (`node` + `jsdom`) in `packages/ui`                                                                                  | `packages/agentflow/.eslintrc.js`, `packages/agentflow/jest.config.js`, `packages/ui/jest.config.js`, `packages/ui/package.json`, `packages/agentflow/package.json`                                                                                                                                                                     | `pnpm lint`, `pnpm test:coverage`                                                                                                                                              |
| `BR-13` | Real-Browser E2E `cypress-axe` Gate                        | `BLK-01` (single `cypress-axe` harness), `BLK-02` (idempotent auth bootstrap + fail-closed `#main-content` check + offline SSE intercepts), `MAJ-02` (selector-scoped 90-day waiver governance) | `package.json`, `packages/server/package.json`, `packages/server/cypress.config.ts`, `packages/server/cypress/support/**`, `packages/server/cypress/fixtures/a11y/**`, `packages/server/cypress/e2e/a11y/**`                                                                                                                            | `pnpm --filter flowise e2e`, `pnpm test:a11y:e2e`                                                                                                                              |
| `BR-14` | Conformance Documentation (ITI VPAT 2.4)                   | `BLK-04` (WCAG 2.1 50-criteria baseline; voluntary SC 2.5.7 / 2.3.3 labeled separately), `MAJ-03` (dual-control Security/Compliance sign-off)                                                   | `docs/accessibility/WCAG-2.1-AA-VPAT.md`                                                                                                                                                                                                                                                                                                | `npx eslint docs/accessibility/WCAG-2.1-AA-VPAT.md`, `npx prettier --check docs/accessibility/WCAG-2.1-AA-VPAT.md`                                                             |

---

## 3. System Architecture & Mermaid Diagrams

### 3.1 Component & Verification Topology (`flowchart LR`)

```mermaid
flowchart LR
    subgraph UI["packages/ui (flowise-ui)"]
        UILayouts["Layouts & Route Titles\nMainLayout / MinimalLayout / AuthLayout\nskip-link + #main-content + titleSanitizer.js"]
        UITheme["Mode-Split Theme Engine\n_themes-vars.module.scss\npalette.js + themes/index.js + style.scss"]
        UIShared["Accessible Shared Primitives\nConfirmDialog (alertdialog) + TooltipWithParser (DOMPurify)\nuseReducedMotion + buildSafeWebVttTrack + streamingAnnouncer"]
        UICanvas["Canvas & Marketplace Surfaces\nviews/canvas + views/agentflowsv2 + MarketplaceCanvas\nKeyboard Authoring + RBAC/readOnly Fail-Closed Guards"]
        UIChatForms["Auth, Forms & Chat Surfaces\nviews/auth + credentials + apikey + ChatMessage\naria-invalid/describedby + Masked Secrets + SSE Live Region"]
    end

    subgraph AF["packages/agentflow (@flowiseai/agentflow)"]
        AFCore["Layer 1: core/ (Zero React)\ntokens.ts + createAgentflowTheme.ts + cssVariables.ts\nvalidation + isValidConnectionAgentflowV2"]
        AFAtomsInfra["Layer 2: atoms/ & infrastructure/\nNodeCardWrapper + NodeInputHandler + MainCard\nAgentflowStateContext + keyboard announce bus"]
        AFFeatures["Layer 3: features/ (Isolated)\ncanvas (canvas.css, useFlowHandlers, ValidationFeedback)\nnode-palette (AddNodesDrawer) + node-editor (EditNodeDialog)"]
        AFEntry["Layer 4: Entry & Vite Harness\nAgentflow.tsx (container-scoped onKeyDown)\nexamples/ (:5174 light/dark E2E target)"]
    end

    subgraph OBS["packages/observe (@flowiseai/observe)"]
        OBSTokens["Token Parity\nsrc/core/theme/tokens.ts"]
    end

    subgraph VERIFY["Verification & Governance"]
        UnitGates["Static & Unit Gates (BR-12)\npnpm lint (0 jsx-a11y suppressions)\njest-axe (jsdom) + WCAG Contrast Math Suite"]
        CypressE2E["Real-Browser Cypress + cypress-axe (BR-13)\ncy.loginForA11y() -> /api/v1/auth/resolve\nOffline SSE cy.intercept + Waivers + JSON Report"]
        VPATDoc["ITI VPAT 2.4 WCAG 2.1 ACR (BR-14)\ndocs/accessibility/WCAG-2.1-AA-VPAT.md"]
    end

    AFCore --> AFAtomsInfra --> AFFeatures --> AFEntry
    AFCore -. "shared base token sync" .-> OBSTokens
    UITheme --> UILayouts & UIShared & UICanvas & UIChatForms
    UIShared --> UICanvas & UIChatForms
    AFEntry --> UICanvas

    UI --> UnitGates & CypressE2E
    AF --> UnitGates & CypressE2E
    UnitGates & CypressE2E --> VPATDoc
```

### 3.2 Sequence Diagram: Fail-Closed Keyboard Canvas Authoring (`BR-07`)

```mermaid
sequenceDiagram
    actor User as Keyboard Author
    participant Container as Agentflow / Canvas Container
    participant Guard as Fail-Closed Guard (readOnly/RBAC/Modal/Input)
    participant Palette as AddNodesDrawer / AddNodes
    participant Handlers as useFlowHandlers & Validator
    participant Live as Polite/Alert Live Region & Undo Toast

    User->>Palette: Focus NodeListItem + press Enter / Space
    Palette->>Guard: checkAuthoringAllowed(readOnly, hasSavePerm, isRepeat)
    alt Read-only, MarketplaceCanvas, missing RBAC, or event.repeat
        Guard-->>Palette: DENY (no state mutation)
    else Editable canvas
        Guard-->>Handlers: handleAddNode(nodeType, staggeredViewportCenter)
        Handlers->>Handlers: checkNodePlacementConstraints(nodes, nodeType)
        alt Constraint violated (e.g., duplicate Start node)
            Handlers-->>Live: role="alert" constraint violation message
        else Valid placement
            Handlers->>Container: Append FlowNode, select & focus new node
            Handlers-->>Live: aria-live="polite" "Added <Label> node to canvas"
        end
    end

    User->>Container: Focus node + press ArrowRight / Shift+ArrowDown
    Container->>Guard: checkAuthoringAllowed + not in input/CodeMirror/ProseMirror/Modal
    Guard-->>Container: Update local node position (+16px or +64px)
    Note over Container,Handlers: Debounce dirty commit until keyup or 250ms idle
    Container->>Handlers: Commit setDirty(true) + onFlowChange(updatedNodes)

    User->>Container: Trigger "Connect Handle" dialog + select target handle
    Container->>Handlers: isValidConnection / isValidConnectionAgentflowV2(source, target)
    alt Invalid cycle, self-loop, or type mismatch
        Handlers-->>Live: Inline role="alert" "Cannot connect: <reason>" (keep focus in dialog)
    else Valid connection
        Handlers->>Container: addEdge(newEdge) + setDirty(true) + close dialog
        Handlers-->>Live: aria-live="polite" "Connected <Source> to <Target>"
    end

    User->>Container: Press Backspace on selected node
    Container->>Guard: Ignore Backspace (Delete-only deletion contract)
    User->>Container: Press Delete (event.repeat === false)
    Container->>Guard: checkAuthoringAllowed(readOnly, hasSavePerm, not in input/Modal)
    Guard-->>Handlers: Snapshot deleted node + connected edges, remove from state
    Handlers->>Container: Move focus to adjacent node or Add Node FAB
    Handlers-->>Live: Show 8s Snackbar "Deleted <Label>" with keyboard-focusable [Undo]
    opt User activates [Undo] within 8s
        User->>Live: Press Enter on [Undo]
        Live->>Handlers: Restore snapshot node + edges, focus restored node
    end
```

### 3.3 Sequence Diagram: Cypress Idempotent Auth Bootstrap & SSE Live Region (`BR-08`, `BR-13`)

```mermaid
sequenceDiagram
    participant Cy as Cypress Runner (cypress-axe)
    participant API as Flowise Server (:3000 /api/v1)
    participant App as React UI & StreamingAnnouncer
    participant Axe as axe-core 4.11.2 Engine

    Cy->>API: POST /api/v1/auth/resolve (x-request-from: internal)
    API-->>Cy: 200 OK { redirectUrl }
    alt Fresh DB (redirectUrl === "/organization-setup")
        Cy->>API: POST /api/v1/account/register (synthetic strong password)
        API-->>Cy: 200/201 Registered
        Cy->>API: POST /api/v1/auth/login (cache cookie + localStorage in cy.session)
    else Existing DB (redirectUrl === "/signin")
        Cy->>API: POST /api/v1/auth/login (cache cookie + localStorage in cy.session)
    end

    Cy->>App: cy.visit("/chatflows")
    Cy->>App: Assert pathname !== "/signin" && !== "/login" && "#main-content" visible
    alt Auth redirect detected or #main-content missing
        App-->>Cy: FAIL CLOSED (abort test before cy.checkA11y)
    else Authenticated target surface rendered
        Cy->>App: cy.intercept("POST", "/api/v1/*prediction/*", offlineSseFixture)
        App->>App: SSE start (streamId="s1") -> aria-live="polite" "Generating response"
        App->>App: Token chunks arrive (throttled: max 1 progress heartbeat per 15s)
        alt SSE reconnects with duplicate streamId="s1"
            App->>App: Deduplicate announcement for streamId="s1"
        else Stream error or user abort
            App->>App: Emit immediate role="alert" error/stopped message
        else Stream completes normally
            App->>App: Announce sanitized final text capped at 800 chars
        end
        Cy->>Axe: Run cy.checkA11y() in Light Mode (wcag2a, wcag2aa, wcag21a, wcag21aa)
        Axe-->>Cy: Assert 0 critical / 0 serious violations
        Cy->>App: Toggle Dark Mode
        Cy->>Axe: Run cy.checkA11y() in Dark Mode
        Axe-->>Cy: Assert 0 critical / 0 serious violations + write JSON summary
    end
```

---

## 4. Detailed Functional & Technical Specifications

### 4.1 Landmarks, Skip Navigation & Sanitized Route Titles (`BR-01`)

1. **HTML Document Language (`SC 3.1.1`):**
    - `packages/ui/public/index.html` and `packages/agentflow/examples/index.html` MUST declare `<html lang="en">`.
2. **Skip Navigation Component (`SC 2.4.1`):**
    - Create `packages/ui/src/ui-component/extended/SkipNavLink.jsx` rendered as the first focusable child of `MainLayout`, `MinimalLayout`, and `AuthLayout`, and an equivalent skip link in `packages/agentflow/examples/src/App.tsx`.
    - Default off-screen via clip/transform (`position: fixed; top: 8px; left: 8px; transform: translateY(-200%)`) and brought on-screen on `:focus-visible` (`transform: translateY(0); z-index: 9999`) with `>= 4.5:1` text contrast and `>= 3:1` dual-ring focus indicator.
    - Activating the skip link (`href="#main-content"` + `onClick`) calls `document.getElementById('main-content')?.focus()` without triggering unwanted full-page reload.
3. **Semantic Landmarks (`SC 1.3.1`, `SC 2.4.1`):**
    - `MainLayout/index.jsx`:
        - `<AppBar component="header">` (banner landmark).
        - `Sidebar/index.jsx`: Wrap drawer navigation content in `<Box component="aside" aria-label="Primary navigation">` containing `<nav aria-label="Main menu">`.
        - `<Main component="main" id="main-content" tabIndex={-1}>` wrapping `<Outlet />` (`outline: 'none'` on programmatic focus of `#main-content` itself so the entire viewport does not draw a giant box).
    - `MinimalLayout/index.jsx` (used by `CanvasRoutes`, `ExecutionRoutes`, `ChatbotRoutes`):
        - Render `<SkipNavLink />` and wrap `<Outlet />` in `<Box component="main" id="main-content" tabIndex={-1} sx={{ outline: 'none' }}>`.
        - Canvas toolbars/headers (`CanvasHeader.jsx`) render inside `<Box component="header" aria-label="Canvas toolbar">`.
    - `AuthLayout/index.jsx`:
        - Render `<SkipNavLink />` and wrap `<Outlet />` in `<Box component="main" id="main-content" tabIndex={-1} sx={{ outline: 'none' }}>`.
4. **Sanitized Route Title Management (`SC 2.4.2`, `MAJ-08`):**
    - Create `packages/ui/src/utils/titleSanitizer.js`:
        - `sanitizeTitleSegment(raw)`:
            1. Coerce non-strings to `''`.
            2. Strip ASCII/C1 control characters (`[\u0000-\u001F\u007F-\u009F]`) and Unicode BiDi override/isolate codepoints (`[\u200E\u200F\u202A-\u202E\u2066-\u2069]`).
            3. Collapse consecutive whitespace (`\s+`) to a single space and `.trim()`.
            4. Truncate to **80 characters** maximum (appending `…` if truncated at character 79).
        - `formatDocumentTitle(pageTitle)`: returns `sanitized ? "${sanitized} — Flowise" : "Flowise"`.
    - Create `packages/ui/src/hooks/useDocumentTitle.js`:
        - Updates `document.title` synchronously on route changes across `MainRoutes.jsx`, `CanvasRoutes.jsx`, `AuthRoutes.jsx`, `ExecutionRoutes.jsx`, and `ChatbotRoutes.jsx` (using a deterministic route-to-title map: e.g., `/chatflows` -> `"Chatflows — Flowise"`, `/agentflows` -> `"Agentflows — Flowise"`, `/signin` -> `"Sign In — Flowise"`).
        - For dynamic asynchronous entity titles (e.g., loaded Chatflow or Agentflow name on `/canvas/:id` and `/v2/agentcanvas/:id`), track a monotonic `navigationGenerationRef` / cleanup flag so stale API responses resolving after route navigation NEVER overwrite the active route's `document.title`.

### 4.2 Semantic Interactive Controls & Zero `jsx-a11y` Suppressions (`BR-02`)

All **7 inline `jsx-a11y` ESLint suppressions** in `packages/ui/src` and `packages/agentflow` MUST be deleted and remediated at the root cause:

| File                                                          | Current Suppression & Defect                                                                          | Required Semantic Fix                                                                                                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/ui/src/ui-component/dialog/SaveChatflowDialog.jsx`  | `jsx-a11y/no-autofocus` on `<OutlinedInput autoFocus>`                                                | Remove `autoFocus` prop; rely on MUI `<Dialog>` focus management via `TransitionProps={{ onEntered: () => inputRef.current?.focus() }}` or `Dialog` initial focus without violating `jsx-a11y/no-autofocus`. |
| `packages/ui/src/views/chatmessage/ViewMessagesDialog.jsx`    | `jsx-a11y/click-events-have-key-events`, `no-static-element-interactions` on session list row `<div>` | Replace interactive clickable `<div>` header/row with `<ListItemButton>` or `<ButtonBase>` with explicit `aria-label` / visible label and `aria-selected={isSelected}`.                                      |
| `packages/ui/src/views/agentflowsv2/NodeExecutionDetails.jsx` | Same clickable `<div>` suppression                                                                    | Replace with `<ButtonBase>` / `<button type="button">` with `aria-expanded` / accessible name.                                                                                                               |
| `packages/ui/src/views/agentflowsv2/EditNodeDialog.jsx`       | `jsx-a11y/no-autofocus` on title input                                                                | Remove `autoFocus`; manage intentional focus via dialog lifecycle ref only when editing mode is explicitly activated by user button press.                                                                   |
| `packages/ui/src/views/canvas/CanvasHeader.jsx`               | `jsx-a11y/no-autofocus` on flow rename `<InputBase>`                                                  | Remove `autoFocus`; focus `inputRef.current?.focus()` inside the `enableEditFlowName` click/key handler callback.                                                                                            |
| `packages/ui/src/views/chatmessage/ChatMessage.jsx`           | `jsx-a11y/media-has-caption` on `<audio>`                                                             | Render sanitized `<track kind="captions">` via `buildSafeWebVttTrack()` (`BR-11`) and remove the eslint-disable comment.                                                                                     |
| `packages/agentflow/examples/src/demos/E2eExample.tsx`        | `jsx-a11y/label-has-associated-control` on `<label>`                                                  | Associate `<label htmlFor="e2e-dark-mode-toggle">` (or wrap control and supply matching `id`) and remove suppression.                                                                                        |

Additional interactive control rules (`SC 2.1.1`, `SC 2.5.3`, `SC 4.1.2`):

-   **Icon-only controls:** Every `<IconButton>` and `<Fab>` across `CanvasHeader.jsx`, `ChatMessage.jsx`, `ChatPopUp.jsx`, `AddNodes.jsx`, `NodeCardWrapper.tsx`, `AddNodesDrawer.tsx`, `EditNodeDialog.tsx`, and table row actions MUST provide a descriptive `aria-label` matching any visible tooltip (`SC 2.5.3` Label in Name).
-   **Clear-search & expand adornments:** Clickable `<InputAdornment onClick={...}>` elements (e.g., `AddNodesDrawer.tsx` clear search `<IconX>`, `Input.jsx` / `NodeInputHandler.jsx` expand/variable buttons) MUST render `<IconButton size="small" aria-label="Clear search">` (or corresponding action label) instead of static `<div>`/`InputAdornment` `onClick` handlers.
-   **Dangling `aria-describedby` removal:** Fix dangling `aria-describedby="search-helper-text"` in `AddNodesDrawer.tsx` (and `AddNodes.jsx`) by either rendering `<VisuallyHidden id="search-helper-text">Filter available nodes by name or category</VisuallyHidden>` or omitting `aria-describedby` when no helper element exists (preventing `axe` `aria-valid-attr-value` failures).
-   **Decorative icons:** Decorative SVG/Tabler/MUI icons inside labeled buttons MUST set `aria-hidden="true"` and `focusable="false"`.

### 4.3 Form Labels, Validation Announcements & Auth/Secret Hygiene (`BR-03`)

1. **Programmatic Label Association (`SC 1.3.1`, `SC 3.3.2`):**
    - Every `<OutlinedInput>`, `<TextField>`, `<Select>`, `<Switch>`, `<Checkbox>`, and custom node parameter input (`packages/ui/src/ui-component/input/Input.jsx`, `Dropdown.jsx`, `Switch.jsx`, `packages/agentflow/src/atoms/NodeInputHandler.tsx`, `Input.tsx`) MUST associate a visible `<label htmlFor={inputId}>` / `aria-labelledby={labelId}` (generated deterministically via React `useId()` when an explicit `id` prop is absent). Placeholder text alone is NEVER used as the accessible name.
    - Required fields MUST set `required` / `aria-required="true"`.
2. **Input Purpose (`SC 1.3.5`):**
    - Authentication and account setup inputs (`signIn.jsx`, `register.jsx`, `forgotPassword.jsx`, `resetPassword.jsx`, `views/organization/index.jsx`) MUST declare accurate `autoComplete` tokens: `email` / `username`, `name`, `current-password`, `new-password`.
3. **Accessible Validation & Anti-Enumeration (`SC 3.3.1`, `SC 3.3.3`, `MAJ-05`):**
    - Invalid inputs MUST set `aria-invalid={Boolean(error)}` and `aria-describedby={error ? errorId : helperId}` referencing inline `<FormHelperText id={errorId} error>{errorMessage}</FormHelperText>`.
    - Form-level submission failures render inside an `<Alert severity="error" role="alert">` banner.
    - Authentication error messages MUST remain generic on credential failure (e.g., `"Invalid email or password. Please check your credentials and try again."`) and MUST NOT disclose whether an email address or account exists (`MAJ-05`).
4. **Password Visibility Toggle & Secret Masking (`MAJ-05`):**
    - Password reveal toggles MUST be `<IconButton type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>`.
    - Credential, API key, and secret variable tables/dialogs (`views/credentials/**`, `views/apikey/**`, `views/variables/**`) MUST NEVER place raw secret values, tokens, or connection strings inside `aria-label`, `aria-description`, `title`, or `data-*` attributes; masked fields expose `aria-label="Masked secret value"`.

### 4.4 Accessible Modals, Confirm Dialogs & XSS-Hardened Tooltips (`BR-04`)

1. **Destructive Confirmation Dialog (`ConfirmDialog.jsx`, `MIN-02`):**
    - Configure MUI `<Dialog>` on `packages/ui/src/ui-component/dialog/ConfirmDialog.jsx` with `role="alertdialog"`, `aria-labelledby="confirm-dialog-title"`, and `aria-describedby="confirm-dialog-description"`.
    - Attach `ref={cancelButtonRef}` to the **Cancel** button and focus it on `TransitionProps.onEntered` (`cancelButtonRef.current?.focus()`), ensuring `Enter`/`Space` after an accidental trigger defaults to the safe non-destructive action (`SC 3.3.4`, `MIN-02`).
2. **Dialog Escape Containment & Loading Escape Hatch (`SC 2.1.2`, `MIN-03`):**
    - All modal dialogs (`SaveChatflowDialog`, `ViewMessagesDialog`, `EditNodeDialog` in UI & Agentflow, `NodeInfoDialog`, `ConfirmDialog`) MUST stop propagation of `Escape` key dismissal (`onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation() }}`) so dismissing an overlay dialog never deletes or deselects canvas nodes underneath.
    - On dialog close, focus MUST return deterministically to the trigger control that opened the dialog.
    - **`NodeExecutionDetails.jsx` Loading Dialog (`MIN-03`):** Remove any inescapable backdrop/keyboard lock when `loading === true`; allow `Escape` / a visible `"Cancel"` button to dismiss/abort the view, and start a `30,000 ms` timeout timer that transitions a stalled load into a dismissible error state (`role="alert"`) with a `"Close"` button.
3. **XSS-Hardened Rich Tooltips & SC 1.4.13 Hover/Focus Content (`MAJ-04`):**
    - In `packages/ui/src/ui-component/tooltip/TooltipWithParser.jsx`:
        1. Sanitize string HTML inputs with `DOMPurify.sanitize(String(title), { USE_PROFILES: { html: true }, ADD_ATTR: ['target', 'rel'] })` (forcing `rel="noopener noreferrer"` on links) **before** passing to `html-react-parser`.
        2. Supply an explicit `aria-label={ariaLabel || 'More information'}` on the trigger `<IconButton>` and expand its interactive hit area to at least `24x24` CSS px (using negative margin or padding so surrounding layout does not shift while keeping focusable target size accessible).
        3. Enable MUI `<Tooltip interactive enterTouchDelay={0} leaveDelay={200}>` (in MUI v5, default `disableInteractive={false}` ensures hoverable & persistent tooltip content dismissible via `Escape` without moving focus, satisfying `SC 1.4.13`).

### 4.5 Mode-Split Light & Dark Theme Tokens (`BR-05`)

To resolve `BLK-03` and `MIN-08`, both `packages/ui` and `packages/agentflow` (plus shared base tokens in `packages/observe`) implement **mode-split semantic palettes** where every normal text token achieves `>= 4.5:1` contrast and every UI border/icon/large-text/button-fill token achieves `>= 3.0:1` (and `>= 4.5:1` button `contrastText`) in **both light and dark modes**.

#### 4.5.1 `packages/ui` Mode-Split Token Specification (`_themes-vars.module.scss`, `palette.js`, `themes/index.js`)

| Semantic Role                                    | Light Surface         | Light Token Hex       | Light Contrast Ratio  | Dark Surface          | Dark Token Hex        | Dark Contrast Ratio             |
| ------------------------------------------------ | --------------------- | --------------------- | --------------------- | --------------------- | --------------------- | ------------------------------- |
| `text.primary`                                   | `#ffffff` / `#f5f5f5` | `#121926`             | `17.61:1` / `16.14:1` | `#191b1f` / `#32353b` | `#f3f4f6`             | `15.67:1` / `11.17:1`           |
| `text.secondary`                                 | `#ffffff` / `#f5f5f5` | `#4b5565`             | `7.54:1` / `6.91:1`   | `#23262c` / `#32353b` | `#b8c0cc`             | `8.27:1` / `6.70:1`             |
| `text.hint` / `text.disabled` (readable labels)  | `#ffffff` / `#f5f5f5` | `#596579`             | `5.90:1` / `5.41:1`   | `#23262c` / `#32353b` | `#a6b0bf`             | `6.82:1` / `5.61:1`             |
| `primary.main` (`contrastText`)                  | `#ffffff`             | `#1565c0` (`#ffffff`) | `5.75:1` (`5.75:1`)   | `#23262c` / `#32353b` | `#64b5f6` (`#0b1320`) | `6.85:1` / `5.55:1` (`8.40:1`)  |
| `primary.dark`                                   | `#ffffff`             | `#0d47a1`             | `8.63:1`              | `#23262c`             | `#42a5f5`             | `5.73:1`                        |
| `secondary.main` (`contrastText`)                | `#ffffff`             | `#5e35b1` (`#ffffff`) | `8.02:1` (`8.02:1`)   | `#23262c` / `#32353b` | `#b39ddb` (`#160c2e`) | `6.33:1` / `5.13:1` (`7.78:1`)  |
| `secondary.dark`                                 | `#ffffff`             | `#4527a0`             | `10.24:1`             | `#23262c`             | `#9575cd`             | `4.54:1`                        |
| `error.main` (`contrastText`)                    | `#ffffff`             | `#c62828` (`#ffffff`) | `5.62:1` (`5.62:1`)   | `#23262c` / `#32353b` | `#fca5a5` (`#1f0a0a`) | `7.98:1` / `6.48:1` (`9.60:1`)  |
| `success.main` (`contrastText`)                  | `#ffffff`             | `#1b8048` (`#ffffff`) | `4.97:1` (`4.97:1`)   | `#23262c` / `#32353b` | `#4ade80` (`#062112`) | `8.70:1` / `7.06:1` (`10.21:1`) |
| `success.dark`                                   | `#ffffff`             | `#146c3b`             | `6.49:1`              | `#23262c`             | `#22c55e`             | `6.66:1`                        |
| `warning.main` / `warning.dark` (`contrastText`) | `#ffffff`             | `#9c5700` (`#ffffff`) | `5.56:1` (`5.56:1`)   | `#23262c` / `#32353b` | `#fbbf24` (`#1f1300`) | `9.08:1` / `7.36:1` (`11.20:1`) |
| Input / Control Border (`SC 1.4.11`)             | `#ffffff`             | `#757575`             | `4.61:1` (`>= 3:1`)   | `#23262c`             | `#8b93a1`             | `4.90:1` (`>= 3:1`)             |

#### 4.5.2 `packages/agentflow` & `packages/observe` Token Specification (`tokens.ts`, `createAgentflowTheme.ts`, `cssVariables.ts`)

To satisfy `MIN-08` and keep `packages/agentflow/src/core/theme/tokens.test.ts` backward-compatible:

-   Preserve the existing exported `tokens` object shape and `Tokens` TypeScript type (`tokens.colors.nodes` 15 unique 6-digit hex strings; `tokens.colors.semantic.{success,error,warning,info}` 6-digit hex strings updated to light-safe AA defaults `#15803d`, `#b91c1c`, `#a16207`, `#0369a1`; `tokens.colors.background.*` distinct `light !== dark` values including fixing `optionHover.light` to `'#f1f5f9'`).
-   Add `tokens.colors.semanticByMode`:

```text
semanticByMode: {
    primary: { light: '#1d4ed8', dark: '#60a5fa', contrastLight: '#ffffff', contrastDark: '#0b1320' },
    success: { light: '#15803d', dark: '#4ade80', contrastLight: '#ffffff', contrastDark: '#052010' },
    error:   { light: '#b91c1c', dark: '#fca5a5', contrastLight: '#ffffff', contrastDark: '#230909' },
    warning: { light: '#a16207', dark: '#fcd34d', contrastLight: '#ffffff', contrastDark: '#1f1400' },
    info:    { light: '#0369a1', dark: '#7dd3fc', contrastLight: '#ffffff', contrastDark: '#061a26' }
}
```

-   Update `tokens.colors.text` and `tokens.colors.border` in both `packages/agentflow/src/core/theme/tokens.ts` and `packages/observe/src/core/theme/tokens.ts`:
    -   `text.primary`: `{ light: '#111827', dark: '#f8fafc' }` (`17.74:1` light on `#ffffff`; `14.14:1` dark on `#252541`)
    -   `text.secondary`: `{ light: '#4b5563', dark: '#cbd5e1' }` (`7.56:1` light on `#ffffff`, `6.93:1` on `#f5f5f5`; `9.96:1` dark on `#252541`, `8.58:1` on `#2f2f52`)
    -   `text.tertiary`: `{ light: '#596273', dark: '#a8b5c8' }` (`6.14:1` light on `#ffffff`, `5.63:1` on `#f5f5f5`; `7.12:1` dark on `#252541`, `6.13:1` on `#2f2f52`)
    -   `border.default`: `{ light: '#6e7785', dark: '#7c85ab' }` (`4.53:1` light on `#ffffff`, `4.33:1` on `#f8fafc`; `4.09:1` dark on `#252541` — all `>= 3.0:1` UI contrast)
-   Update `createAgentflowTheme.ts` and `cssVariables.ts` (`--agentflow-success`, `--agentflow-error`, `--agentflow-warning`, `--agentflow-info`, `--agentflow-focus-ring-outer`, `--agentflow-focus-ring-inner`) to select `tokens.colors.semanticByMode[role][mode]` dynamically based on `isDarkMode`.
-   **Non-Color Status Differentiation (`SC 1.4.1`):** Node execution states (`INPROGRESS`, `FINISHED`, `ERROR`, `STOPPED`, `TERMINATED`) and validation badges MUST always pair color with a distinct icon (`CircularProgress`/spinner, check icon, error triangle/cross, stop square) and accessible text/status label (`aria-label` or visible badge text).

### 4.6 Dual-Ring `:focus-visible` Indicators & Unobscured Focus (`BR-06`)

1. **Dual-Ring CSS Contract (`SC 2.4.7`, `SC 1.4.11`):**
    - Define global `:focus-visible` tokens in `packages/ui/src/assets/scss/style.scss` and `packages/agentflow/src/features/canvas/canvas.css`:
        - Light mode: `outline: 2px solid #1565c0; outline-offset: 2px; box-shadow: 0 0 0 4px #ffffff;` (`5.75:1` outer ring against `#ffffff` inner halo; inner `#ffffff` halo guarantees visibility even over dark/colored node headers).
        - Dark mode: `outline: 2px solid #64b5f6; outline-offset: 2px; box-shadow: 0 0 0 4px #191b1f;` (`7.86:1` outer ring against `#191b1f` inner halo).
2. **ReactFlow & MUI Coverage:**
    - Remove any `outline: none` rule that is not immediately paired with a `:focus-visible` replacement.
    - Apply explicit `:focus-visible` styling to `.react-flow__node`, `.react-flow__edge` (increasing stroke width + high-contrast halo filter on focus), `.react-flow__handle`, `.react-flow__controls-button`, and MUI `MuiButtonBase-root`, `MuiIconButton-root`, `MuiTab-root`, `MuiSwitch-input`, and `MuiListItemButton-root`.
3. **Focus Not Obscured (`SC 2.4.11`):**
    - Set `scroll-padding-top: 88px` on scroll containers under fixed `AppBar` / `CanvasHeader` toolbars.
    - When keyboard focus moves to a ReactFlow node located behind the floating top toolbar or palette (`top < 80px` or `left < 80px` in container coordinates), call `reactFlowInstance.panBy(...)` or `setCenter(...)` only if clipped by floating controls.

### 4.7 Full Keyboard Canvas Authoring State Machine (`BR-07`)

#### 4.7.1 Fail-Closed Guard Matrix (`BLK-05`, `MAJ-01`, `MAJ-06`)

Every keyboard mutating action (insert node, nudge node, connect handles, delete node/edge, undo) MUST evaluate `canExecuteCanvasKeyboardMutation(context)` **before** mutating state:

| Guard Condition                                                                                                                                                                                                  | Result   | Behavior                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `readOnly === true` or `MarketplaceCanvas.jsx` (`isMarketplace`)                                                                                                                                                 | **DENY** | Fail closed; zero node/edge/dirty mutations. Focus & zoom/pan inspection remain enabled.                                                     |
| Missing RBAC save/edit permission (`!hasPermission(...)` in `packages/ui`)                                                                                                                                       | **DENY** | Fail closed; zero mutations.                                                                                                                 |
| `event.repeat === true` on destructive (`Delete`) or insertion (`Enter`/`Space`) keys                                                                                                                            | **DENY** | Reject held-key auto-repeat (`BLK-05`). (Arrow-key nudge allows held repeat for movement while debouncing dirty commits.)                    |
| `event.target` is inside `input`, `textarea`, `select`, `[contenteditable="true"]`, `.cm-content` (CodeMirror), `.ProseMirror` (TipTap), or an open `[role="dialog"]` / `[role="alertdialog"]` / `[role="menu"]` | **DENY** | Native text editing / modal handling proceeds uninterrupted.                                                                                 |
| Event originated outside container ref (`!canvasRootRef.current?.contains(event.target)`)                                                                                                                        | **DENY** | Container-scoped listener on `<Agentflow>` / canvas wrapper ONLY (`MAJ-06`); never attach global `window`/`document` mutating key listeners. |

#### 4.7.2 Keyboard Operations Contract

1. **Keyboard Node Insertion from Palette (`AddNodesDrawer.tsx` & `views/canvas/AddNodes.jsx`):**
    - Each `NodeListItem` renders as a focusable `<ListItemButton>` (`role="button"`, `aria-label="Add <Node Label> node"`).
    - Activating via `Enter` or `Space` (or click) when `!readOnly`:
        - Computes current viewport center in flow coordinates via `reactFlowInstance.project({ x: width / 2, y: height / 2 })` (or `screenToFlowPosition`), applying a deterministic stagger offset `+ ((insertionCount % 6) * 40)` px on both `x` and `y` so sequential keyboard insertions do not stack invisibly at identical coordinates.
        - Validates placement via `checkNodePlacementConstraints` (in `@flowiseai/agentflow`); on failure, announces via `role="alert"`.
        - Appends the new node, marks it `selected: true`, focuses its wrapper `[data-node-id="${newId}"]` via `requestAnimationFrame`, and announces `"Added <Label> node to canvas"` in the polite canvas live region.
2. **Keyboard Node Selection, Action Toolbar & Arrow-Key Nudging:**
    - Each node card wrapper (`NodeCardWrapper.tsx` in Agentflow; `CanvasNode.jsx` / Agentflow v2 node wrappers in UI) renders with `tabIndex={0}`, `role="group"`, and `aria-label="${label} (${type})${status ? ', status ' + status : ''}${selected ? ', selected' : ''}"`.
    - Pressing `Enter` on a focused node opens its `EditNodeDialog` (or focuses its inline primary action toolbar: Edit, Duplicate, Info, Connect, Delete — all keyboard-focusable on `:focus-within`, not hover-only!).
    - **Arrow-Key Nudge (`MAJ-06`):** When a selected node wrapper has focus and `!readOnly`:
        - `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` calls `event.preventDefault()` and translates selected node(s) by `16px` (`Shift + Arrow` = `64px`) in local React state immediately for responsive visual feedback.
        - **Debounced Commit:** `setDirty(true)` and `onFlowChange(...)` are debounced (`250ms` trailing timer, flushed immediately on `keyup` or `blur`) so continuous arrow nudging does not thrash parent Redux/React re-renders.
        - Announces settled coordinates (`"Moved <Label> to x <x>, y <y>"`) once on `keyup`/debounce flush.
3. **Keyboard Handle Connection Dialog (`ConnectNodeDialog`):**
    - Accessible from the focused node's keyboard toolbar (`"Connect output..."` button or `c` shortcut when node wrapper itself is focused and not in an input).
    - Lists source output handles of the current node and valid target nodes/input handles filtered and validated through `isValidConnection` (Chatflows v1) or `isValidConnectionAgentflowV2` (Agentflow v2 / `@flowiseai/agentflow`).
    - Attempting an invalid connection (cycle, self-loop, incompatible port type) is rejected fail-closed and renders an inline `<Alert severity="error" role="alert">` inside the dialog explaining why.
    - Submitting a valid pair invokes `handleConnect({ source, sourceHandle, target, targetHandle })`, closes the dialog, returns focus to the source node, and announces `"Connected <Source Label> to <Target Label>"`.
4. **`Delete`-Only Removal with Undo Recovery (`BLK-05`):**
    - Configure ReactFlow `deleteKeyCode={null}` so ReactFlow's built-in `Backspace` deletion is disabled, and handle deletion exclusively through the guarded container `onKeyDown` handler when `event.key === 'Delete'` and `!event.repeat`.
    - Capture a deep snapshot `{ deletedNodes, deletedEdges, fallbackFocusNodeId }` in an undo buffer ref before removing selected nodes and their incident edges (excluding undeletable constraints if any).
    - Move focus deterministically to `fallbackFocusNodeId` (nearest remaining node) or the `"Add Node"` FAB button so focus NEVER drops to `document.body`.
    - Display an 8-second accessible snackbar/banner (`role="status"`, `"Deleted <Label>"`) containing a keyboard-focusable `<Button size="small">Undo</Button>` (also triggerable via `Ctrl+Z` / `Meta+Z` within the canvas container while the undo snapshot is active). Activating Undo restores `deletedNodes` and `deletedEdges`, sets dirty state, focuses the restored node, and announces `"Restored <Label>"`.
5. **Viewport Controls & Discoverable Shortcuts Help:**
    - ReactFlow `<Controls>` buttons receive explicit `aria-label`s (`"Zoom in"`, `"Zoom out"`, `"Fit view"`, `"Toggle interactivity"`), plus a `"Keyboard shortcuts"` button (`?` trigger) opening a keyboard-dismissible popover documenting all canvas keyboard commands.

### 4.8 Live Region Announcements & SSE Streaming State Machine (`BR-08`, `MAJ-07`)

1. **Toast / Snackbar Live Region Mapping (`packages/ui/src/utils/useNotifier.js`):**
    - Configure Notistack snackbar content containers based on `options.variant`:
        - `variant === 'error' | 'warning'` -> `role="alert"` (`aria-live="assertive"`).
        - `variant === 'success' | 'info' | default` -> `role="status"` (`aria-live="polite"`).
2. **SSE Chat Streaming Announcer State Machine (`packages/ui/src/utils/streamingAnnouncer.js`):**
    - States: `IDLE` -> `STREAMING` -> `COMPLETED` | `ABORTED` | `ERROR`.
    - **Token Silence:** Raw streaming token DOM updates inside `ChatMessage.jsx` MUST NOT sit inside an active `aria-live` container (preventing screen-reader token spam). Instead, a dedicated visually hidden live region (`<div aria-live="polite" aria-atomic="true">`) and alert region (`<div role="alert" aria-atomic="true">`) are driven by `useStreamingAnnouncer()`:
        - **Start & Reconnect Deduplication (`MAJ-07`):** Track `announcedStreamIds = Set<string>()` (bounded ring buffer of last 32 stream/session turn IDs). On stream start for `turnId`, announce `"Assistant is generating a response"` **at most once** per `turnId`; SSE reconnect retries for the same `turnId` MUST NOT re-announce start.
        - **15-Second Heartbeat Throttle (`MAJ-07`):** While `state === 'STREAMING'`, emit at most **one** polite progress update every `15,000 ms` (`"Assistant is still generating a response"`).
        - **800-Character Sanitized Completion Summary (`MAJ-07`):** On stream `end` / `COMPLETED`, strip Markdown syntax/control chars, cap length at **800 characters** (`"... Response complete. Navigate to message history to read full output."` if truncated), and announce once in the polite region.
        - **Immediate Error / Abort Alert (`MAJ-07`):** On stream error or user `"Stop Generating"` action, cancel pending heartbeat timers and immediately announce `"Response generation failed: <message>"` or `"Response generation stopped"` via the `role="alert"` region.
3. **Canvas Validation Live Region (`ValidationFeedback.tsx`):**
    - Debounce validation count announcements (`400 ms`) inside a `role="status" aria-live="polite"` summary (`"<N> flow validation issues found"` or `"Flow validation passed"`).

### 4.9 Text Resize (`200%`), Reflow (`320px`) & Scoped 2D Exception (`BR-09`, `MIN-05`)

1. **Typography & Spacing (`SC 1.4.4`, `SC 1.4.12`):**
    - Ensure typography definitions (`packages/ui/src/themes/typography.js`) use relative `rem` font sizes and unitless `lineHeight` (`>= 1.4` for body copy) without fixed-pixel `height` + `overflow: hidden` clipping on single-line labels, badges, or alert banners under SC 1.4.12 text-spacing overrides (`line-height: 1.5`, `letter-spacing: 0.12em`, `word-spacing: 0.16em`, `margin-bottom: 2em`).
2. **Responsive Chrome & Dialogs at `320px` (`SC 1.4.10`):**
    - Dialogs (`ConfirmDialog`, `SaveChatflowDialog`, `EditNodeDialog`, `ViewMessagesDialog`) use `maxWidth: 'calc(100vw - 24px)'` on narrow viewports with internal vertical scrolling (`overflowY: 'auto'`).
    - `AddNodesDrawer.tsx` and `views/canvas/AddNodes.jsx` constrain popper/drawer width to `min(360px, calc(100vw - 24px))` so controls remain reachable at `320 x 256` CSS px.
    - Data tables (`Chatflows`, `Agentflows`, `Credentials`, `API Keys`, `Executions`) wrap in `<TableContainer tabIndex={0} role="region" aria-label="<Table Name>">` allowing keyboard horizontal scroll of tabular data without causing page-level horizontal scrollbar overflow on surrounding chrome.
3. **Scoped 2D Spatial Canvas Exception (`MIN-05`):**
    - The WCAG 2.1 `SC 1.4.10` two-dimensional spatial layout exception applies **exclusively** to the ReactFlow graph viewport (`.react-flow__renderer` / `.react-flow`). Surrounding `CanvasHeader`, `AddNodesDrawer`, `EditNodeDialog`, and validation panels MUST reflow without page-level horizontal overflow at `320px` width.

### 4.10 `prefers-reduced-motion` Support (`BR-10`, `MIN-04`)

1. **Shared Hook (`useReducedMotion`):**
    - Create `packages/ui/src/hooks/useReducedMotion.js` (and `packages/agentflow/src/infrastructure/hooks/useReducedMotion.ts` or atom-safe utility) subscribing to `window.matchMedia?.('(prefers-reduced-motion: reduce)')` (defaulting safely to `false` when `matchMedia` is undefined in SSR/Node tests).
2. **JavaScript & Animation Suppression (`MIN-04`):**
    - `packages/ui/src/layout/NavigationScroll.jsx`: Use `behavior: prefersReducedMotion ? 'auto' : 'smooth'`.
    - `packages/ui/src/layout/NavMotion.jsx` & `packages/ui/src/ui-component/extended/AnimateButton.jsx`: Bypass Framer Motion scale/slide transitions when `prefersReducedMotion === true`.
    - `react-rewards` confetti triggers (if invoked in chatflow save/celebration views): Skip `reward()` execution when `prefersReducedMotion === true` and rely solely on the accessible success snackbar.
    - `AddNodesDrawer.tsx` `<Fade timeout={prefersReducedMotion ? 0 : 200}>`.
3. **CSS & ReactFlow Edge Animation Suppression:**
    - In `packages/ui/src/assets/scss/style.scss` and `packages/agentflow/src/features/canvas/canvas.css`:

```text
@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
    }
    .react-flow__edge.animated path,
    .react-flow__connection.animated path {
        animation: none !important;
        stroke-dasharray: 5 5;
    }
}
```

### 4.11 Media Alternatives & Sanitized WebVTT Audio Captions (`BR-11`)

1. **Pure WebVTT Sanitizer & Builder (`packages/ui/src/utils/webVtt.js`, `BLK-06`):**
    - `buildSafeWebVttTrack(rawTranscript)`:
        1. If `typeof rawTranscript !== 'string'` or `rawTranscript.trim().length === 0`, return `null`.
        2. Normalize `\r\n` and `\r` to `\n`.
        3. Collapse blank lines (`\n{2,}`) to a single space `' '` so user/LLM text can NEVER break out of the cue payload block into a new WebVTT cue or directive block.
        4. Escape HTML/VTT entities: `&` -> `&amp;`, `<` -> `&lt;`, `>` -> `&gt;`.
        5. Neutralize any residual cue timing token `-->` to `->` and prefix any line starting with `WEBVTT`, `STYLE`, `NOTE`, or `REGION` (case-insensitive) with `\u200B` or `'Transcript: '`.
        6. Enforce a **16,384-byte UTF-8 cap** (`TextEncoder` slice on codepoint boundary, appending `'…'`).
        7. Return:

```text
WEBVTT

00:00:00.000 --> 99:59:59.999
<sanitizedSingleCueText>
```

2. **`blob:` Lifecycle, Locale `srcLang` & Honest Uncaptioned Fallback (`BLK-06`, `MIN-06`, `MIN-07`):**
    - Create a reusable `<AccessibleAudioPlayer src={url} transcript={transcriptText} />` component (or hook `useWebVttTrackUrl(transcriptText)`) used in `packages/ui/src/views/chatmessage/ChatMessage.jsx` (and any bot preview audio message):
        - When `transcriptText` is non-empty: create `const blobUrl = URL.createObjectURL(new Blob([vttString], { type: 'text/vtt;charset=utf-8' }))` inside `useEffect`, store in state, and **always call `URL.revokeObjectURL(blobUrl)`** in the `useEffect` cleanup function on unmount or `transcriptText` change.
        - Render `<track kind="captions" src={blobUrl} srcLang={ resolveTrackLang() } label="Transcript" default />` where `resolveTrackLang()` reads `(typeof document !== 'undefined' && document.documentElement.lang?.trim()) || 'und'` (`MIN-06`).
        - **When no transcript is available (`MIN-07`):** Still attach a valid metadata/empty WebVTT `<track kind="captions" src={emptyVttBlobUrl} srcLang={resolveTrackLang()} label="Captions unavailable" />` so `<audio>` satisfies media element track presence, AND set `<audio controls aria-label="Audio recording (captions unavailable — no transcript provided)">` alongside a visible/SR caption status badge `"No transcript available"` so users are never misled by a fake empty `"Captions"` track (`MIN-07`).
3. **Images & Node Icons (`SC 1.1.1`):**
    - Decorative node/template avatars positioned adjacent to a visible text title set `alt=""` and `aria-hidden="true"` (eliminating redundant `"ChatOpenAI ChatOpenAI"` screen-reader announcements in `NodeCardWrapper.tsx`, `NodeListItem.tsx`, `Card.jsx`).
    - Standalone informational images/attachments in `ChatMessage.jsx` and `BotMessagePreview.jsx` set meaningful `alt={fileName || 'Uploaded image attachment'}`.

### 4.12 Automated Unit, Lint & Contrast Verification Gates (`BR-12`)

1. **ESLint `jsx-a11y` Enforcement:**
    - `packages/ui/.eslintrc.cjs`: Retain `plugin:jsx-a11y/recommended` with **zero** inline `eslint-disable` comments for `jsx-a11y/*` across `packages/ui/src/**`.
    - `packages/agentflow/.eslintrc.js`: Add `'jsx-a11y'` to `plugins` and `'plugin:jsx-a11y/recommended'` to `extends` (upgrading all `jsx-a11y` rules from off/warn to `error`), while preserving all strict 4-layer `no-restricted-imports` rules (`core` -> `atoms`/`infrastructure` -> `features` -> `Agentflow.tsx`) and zero inline suppressions across `packages/agentflow/{src,examples}/**`.
2. **Dual-Project Jest Configuration in `packages/ui` (`packages/ui/jest.config.js`):**
    - Preserve existing Node-based unit tests (`*.test.js`) while adding a `jsdom` project for React Testing Library + `jest-axe` tests (`*.a11y.test.{js,jsx}` and `src/__tests__/a11y/**/*.test.{js,jsx}`):
        - Add `devDependencies` to `packages/ui/package.json`: `jest-environment-jsdom@^29.7.0`, `jest-axe@^9.0.0`, `@testing-library/jest-dom@^6.6.3`, `@testing-library/user-event@^14.5.2`, `identity-obj-proxy@^3.0.0` (for `.scss` / `.css` imports in `jsdom`).
        - Add `devDependencies` to `packages/agentflow/package.json`: `jest-axe@^9.0.0`, `@types/jest-axe@^3.5.0`.
3. **Deterministic Mathematical Contrast Test Suites:**
    - `packages/ui/src/__tests__/a11y/theme-contrast.test.js` and `packages/agentflow/src/core/theme/tokens.test.ts` compute exact WCAG 2.1 relative luminance and contrast ratios across every foreground/background token pair in **both light and dark modes**, asserting `>= 4.5` for normal text/semantic text/button `contrastText` and `>= 3.0` for UI borders and focus rings.

### 4.13 Real-Browser `cypress-axe` E2E Harness, Auth Bootstrap & Waivers (`BR-13`)

1. **Single Cypress + `cypress-axe` Architecture (`BLK-01`):**
    - Add `cypress-axe@^1.7.0` and `axe-core@4.11.2` to `packages/server/package.json` `devDependencies`.
    - Register custom tasks in `packages/server/cypress.config.ts` (`recordA11yResult`, `writeA11ySummary`) that write a machine-readable compliance report to `packages/server/cypress/reports/a11y-compliance-summary.json` after the suite completes.
    - Because `.github/workflows/main.yml` already runs `cypress-io/github-action@v7.1.5` inside `packages/server` (discovering `cypress/e2e/**/*.cy.{js,jsx,ts,tsx}` against `http://localhost:3000`), placing the UI E2E accessibility specs in `packages/server/cypress/e2e/a11y/*.cy.ts` automatically enforces the WCAG 2.1 AA gate in CI **with zero modifications to `.github/workflows/main.yml`**.
    - Add root `package.json` script `"test:a11y:e2e"` that executes:
        1. The `packages/server` Cypress accessibility specs (`cypress run --spec "cypress/e2e/a11y/**/*.cy.ts"` against Flowise UI `:3000`, or via `start-server-and-test` when run locally).
        2. A dedicated standalone Agentflow E2E spec (`cypress/e2e/a11y-agentflow/agentflow-examples.cy.ts`) against `@flowiseai/agentflow`'s Vite `examples/` app (`http://localhost:5174`), kept outside the default `cypress/e2e/**/*.cy.ts` pattern or guarded by `CYPRESS_AGENTFLOW_EXAMPLES_URL` so `.github/workflows/main.yml`'s server-only Cypress step does not fail looking for `:5174`, while `pnpm test:a11y:e2e` starts `:5174` and audits `@flowiseai/agentflow` in real Chromium/Electron in both light and dark modes.
2. **Idempotent Auth Bootstrap & Fail-Closed Target Verification (`BLK-02`):**
    - Implement `cy.loginForA11y()` in `packages/server/cypress/support/a11yCommands.ts` using `cy.session('flowise-a11y-admin', ...)`:
        1. Send `POST /api/v1/auth/resolve` with `{}` and header `x-request-from: internal`.
        2. If `body.redirectUrl === '/organization-setup'`, send `POST /api/v1/account/register` with `{ user: { name: 'A11y Test Admin', email: Cypress.env('A11Y_EMAIL') || 'a11y-admin@flowise.local', credential: Cypress.env('A11Y_PASSWORD') || 'A11yTest!2026#Flowise' } }` (satisfying `passwordSchema`: 8–128 chars, upper, lower, digit, special), then `POST /api/v1/auth/login` with `{ email, password }`.
        3. If `body.redirectUrl === '/signin'` (or `/login`), send `POST /api/v1/auth/login` directly with `{ email, password }`.
        4. Seed `localStorage` keys expected by `authSlice.js` (`isAuthenticated: 'true'`, `isGlobal: 'true'`, `user: JSON.stringify(loginRes.body)`).
    - **Fail-Closed Page Guard (`cy.visitAuthenticatedA11yTarget(path, expectedSelector)`):**
        - Visits `path`, asserts `cy.location('pathname').should('not.be.oneOf', ['/signin', '/login', '/organization-setup'])`, asserts `cy.get('#main-content').should('be.visible')`, and asserts `cy.get(expectedSelector).should('exist')` **before** calling `cy.injectAxe()` and `cy.checkWcagAA()`. If an auth redirect occurs, the test fails immediately rather than scanning the login page by mistake!
    - **Offline Deterministic SSE Fixtures (`BLK-02`):**
        - All chat prediction tests MUST stub `cy.intercept('POST', '**/api/v1/*prediction/**', { fixture: 'a11y/sse-prediction-success.txt', headers: { 'content-type': 'text/event-stream' } })` (and an error fixture) with zero live external LLM calls or secrets.
3. **Axe Rule Configuration, JSON Compliance Artifact & Governed Waivers (`MAJ-02`):**
    - `cy.checkWcagAA(surfaceName, themeMode)` runs `cy.checkA11y(undefined, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }, violationCallback, true)`.
    - Fails the build on any `critical` or `serious` violation not covered by an active, valid entry in `packages/server/cypress/fixtures/a11y/a11y-waivers.json` (default: `[]` — zero waivers).
    - **Governed Waiver Schema (`MAJ-02`):** Any waiver entry in `a11y-waivers.json` is validated at test runtime and rejected (failing the build!) unless all fields pass:
        - `ruleId`: exact `axe-core` rule ID (never wildcard `*`).
        - `cssSelector`: exact narrow CSS selector targeting a third-party DOM node (never `body`, `html`, `#root`, `main`, or `*`).
        - `justification`: non-empty technical explanation (`>= 20` chars).
        - `compensatingControl`: non-empty description of accessible fallback (`>= 20` chars).
        - `approvedBy`: named Engineering + Accessibility/Compliance reviewer handle.
        - `createdOn` & `expiresOn`: ISO-8601 `YYYY-MM-DD` dates where `new Date(expiresOn) > new Date()` AND `(expiresOn - createdOn) <= 90 days` (`7,776,000,000 ms`).
    - **Compliance Summary JSON Schema (`packages/server/cypress/reports/a11y-compliance-summary.json`):**

```text
{
    "generatedAt": "2026-12-16T00:00:00.000Z",
    "axeCoreVersion": "4.11.2",
    "standard": "WCAG 2.1 Level A & AA",
    "tags": ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    "surfaces": [
        {
            "surface": "chatflows-dashboard",
            "mode": "light",
            "url": "/chatflows",
            "criticalViolations": 0,
            "seriousViolations": 0,
            "moderateViolations": 0,
            "minorViolations": 0,
            "activeWaiversApplied": 0
        }
    ],
    "passed": true
}
```

### 4.14 ITI VPAT 2.4 (WCAG 2.1 Edition) Conformance Report (`BR-14`)

`docs/accessibility/WCAG-2.1-AA-VPAT.md` MUST conform to the **ITI VPAT 2.4 (WCAG 2.1 Edition)** template and contain:

1. **Product & Audit Metadata:** Product name (`Flowise UI v3.1.4 & @flowiseai/agentflow v0.0.0-dev.14`), evaluation date, evaluation methods (`eslint-plugin-jsx-a11y`, `jest-axe`, mathematical WCAG contrast suite, real-browser `cypress-axe` `axe-core@4.11.2` in light & dark modes, keyboard authoring verification), applicable standards (`WCAG 2.1 Level A and Level AA`, Revised Section 508, EN 301 549 alignment notes).
2. **Complete 50-Criteria Conformance Tables:**
    - **Table 1: WCAG 2.1 Level A ( all 30 Success Criteria):** `1.1.1`, `1.2.1`, `1.2.2`, `1.2.3`, `1.3.1`, `1.3.2`, `1.3.3`, `1.4.1`, `1.4.2`, `2.1.1`, `2.1.2`, `2.1.4`, `2.2.1`, `2.2.2`, `2.3.1`, `2.4.1`, `2.4.2`, `2.4.3`, `2.4.4`, `2.5.1`, `2.5.2`, `2.5.3`, `2.5.4`, `3.1.1`, `3.2.1`, `3.2.2`, `3.3.1`, `3.3.2`, `4.1.1`, `4.1.2`.
    - **Table 2: WCAG 2.1 Level AA (all 20 Success Criteria):** `1.2.4`, `1.2.5`, `1.3.4`, `1.3.5`, `1.4.3`, `1.4.4`, `1.4.5`, `1.4.10`, `1.4.11`, `1.4.12`, `1.4.13`, `2.4.5`, `2.4.6`, `2.4.7`, `3.1.2`, `3.2.3`, `3.2.4`, `3.3.3`, `3.3.4`, `4.1.3`.
    - Each row states Conformance Level (`Supports`, `Partially Supports`, or `Not Applicable`) and concrete `Remarks and Explanations` referencing the Flowise component/test evidence.
3. **Separate Voluntary Enhancements Section (`BLK-04`):**
    - Explicitly separated from the 50 mandatory WCAG 2.1 A/AA rows:
        - `WCAG 2.2 SC 2.5.7 (Dragging Movements — Level AA)` & `WCAG 2.2 SC 2.4.11 (Focus Not Obscured — Minimum)` — Voluntary forward-compatibility enhancements implemented via keyboard node insertion, arrow nudging, and handle connection dialogs.
        - `WCAG 2.1 SC 2.3.3 (Animation from Interactions — Level AAA)` — Voluntary enhancement implemented via `prefers-reduced-motion: reduce` CSS & JS guards.
4. **Scoped Exception & Risk Register (`MIN-05`, `MIN-07`):**
    - `SC 1.4.10 Reflow`: Document the normative WCAG 2.1 two-dimensional spatial layout exception strictly scoped to `.react-flow__renderer` canvas graphs, noting that surrounding toolbars, palettes, and node editors reflow at `320 CSS px` and keyboard pan/zoom/fit-view controls are provided.
    - `SC 1.2.2 Captions (Prerecorded)`: Document that system/LLM-transcribed audio messages render sanitized WebVTT `<track kind="captions">`, whereas raw third-party/user-uploaded audio files lacking an upstream transcript disclose `"Audio recording (captions unavailable — no transcript provided)"` (`Partially Supports` when user omits transcript).
5. **Keyboard Canvas Authoring Reference & Dual-Control Sign-Off Block (`MAJ-03`):**
    - Complete end-user keyboard shortcut table for Chatflow & Agentflow canvases.
    - Dual-control sign-off metadata table capturing Gate #1 (Architecture), Gate #2 (Automated CI Evidence: `axe-core@4.11.2`, zero critical/serious violations), and Gate #3 (Product + Legal/Compliance Officer approval prior to external customer distribution).
