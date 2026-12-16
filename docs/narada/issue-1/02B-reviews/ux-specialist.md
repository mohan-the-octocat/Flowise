# UX Specialist PRD Review — GitHub Issue #1

**Target PRD:** [02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md)  
**Repo Context:** [01-repo-map.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md)  
**Scope:** ADA / WCAG 2.1 Level AA Accessibility Compliance across `packages/ui` and `packages/agentflow`

The PRD provides a thorough, well-grounded technical inventory and smartly resolves the frozen `.github/workflows/main.yml` constraint. From a **Principal UX Specialist** perspective, however, several critical interaction, landmark, visual-hierarchy, and state-design gaps must be resolved before implementation so the remediation delivers genuinely usable keyboard, screen-reader, and low-vision workflows rather than merely passing automated checks.

---

## Blockers

### B-1. Under-Specified Canvas Keyboard Interaction Model & Uncalibrated Destructive Deletion (BR-01, Friction Calibration)

-   **Grounded Evidence:**
    -   In [CanvasNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasNode.jsx#L103-L150), node actions (`Duplicate`, `Delete`, `Info`) live inside `<NodeTooltip disableFocusListener={true}>` — explicitly disabled for keyboard focus and reachable only on pointer hover.
    -   In [AgentFlowNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/AgentFlowNode.jsx#L210-L261) and [AgentFlowNode.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/containers/AgentFlowNode.tsx#L79-L84), toolbar visibility relies on `data.selected || isHovered`, and clicking `Delete` invokes `deleteNode(id)` immediately with **no undo stack and no confirmation**.
    -   Both [Canvas.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L735) and [canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx#L600) currently restrict `deleteKeyCode` to `['Delete']` only — BR-01 adds `Backspace` deletion, which significantly increases accidental, irreversible deletion of configured nodes/edges.
-   **UX Improvement / Mitigation:**
    1. Specify the exact keyboard interaction contract across all three canvases: focus traversal between nodes, `Enter` to open the node editor or focus the node action toolbar, removal of `disableFocusListener={true}` in [CanvasNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasNode.jsx#L107), and `:focus-within` persistence on `NodeToolbar`.
    2. Calibrate destructive deletion friction: either keep keyboard deletion on `Delete` only (excluding `Backspace`) or pair node/edge deletion with an **Undo snackbar action** (or confirmation dialog when deleting a node with configured inputs/connections).
    3. Define deterministic focus placement after node deletion (move focus to next/previous node or canvas region) so focus never falls back to `document.body`.

### B-2. Missing `<main>` Landmarks & Skip-Navigation on Canvas (`MinimalLayout`) and Auth (`AuthLayout`) Routes (BR-03, Visual Hierarchy & Accessibility)

-   **Grounded Evidence:**
    -   BR-03 adds the "Skip to main content" link and `<Main id="main-content" tabIndex={-1}>` only to [MainLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/index.jsx#L113).
    -   However, [CanvasRoutes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/CanvasRoutes.jsx#L18) renders all Chatflow/Agentflow/Marketplace canvases inside [MinimalLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MinimalLayout/index.jsx#L5-L9) (an empty fragment with no `<main>` and no skip link above `<AppBar><CanvasHeader /></AppBar>`), and [AuthRoutes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/routes/AuthRoutes.jsx#L20) renders all auth views inside [AuthLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/AuthLayout/index.jsx#L10-L25) (a generic `<Box>` div without `<main>`).
    -   Consequently, WCAG 2.4.1 (Bypass Blocks) and `axe-core`'s `landmark-one-main`/`region` checks will fail on both the **authentication** and **canvas editor** E2E journeys in BR-13.
-   **UX Improvement / Mitigation:**
    -   Render [AuthLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/AuthLayout/index.jsx#L10) with `component='main' id='main-content' tabIndex={-1}`.
    -   Add a "Skip to canvas" / "Skip to main content" link preceding `<AppBar>` in [canvas/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/index.jsx) and [agentflowsv2/Canvas.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L697), targeting `<main id='main-content' tabIndex={-1}>` around the canvas workspace.
    -   Give standalone [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L246) an accessible `<section role='region' aria-label='Agentflow editor'>` landmark (not `<main>`, since host apps own the page `<main>`).

---

## Majors

### M-1. Color-Only & Unfocusable Status/Warning Indicators Violate WCAG 1.4.1 & 1.4.13 (BR-04, BR-07, BR-09)

-   **Grounded Evidence:**
    -   In [NodeStatusIndicator.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/NodeStatusIndicator.tsx#L23-L116) and [AgentFlowNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/AgentFlowNode.jsx#L279-L328), execution statuses and warnings are 22px icon-only `<Avatar>` badges inside hover-only `<Tooltip>` wrappers with no `tabIndex` and no `aria-label`. `tooltipTitle` is `''` for `FINISHED`, `INPROGRESS`, `STOPPED`, and `TERMINATED`. Worse, `STOPPED` and `WAITING_FOR_INPUT` use the **exact same icon (`StopCircleIcon`) and color (`error.main`)**.
    -   Node validation errors rely primarily on a `#FFB938` border and an unfocusable `color='orange'` warning badge ([AgentFlowNode.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/containers/AgentFlowNode.tsx#L89-L104)).
    -   [CanvasNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasNode.jsx#L168) hardcodes `alt='Notification'` on every Chatflow node icon, and [AddNodes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/AddNodes.jsx#L545-L563) renders an unlabeled orange `!` badge on the LlamaIndex tab.
-   **UX Improvement / Mitigation:**
    -   Require distinct icon + explicit programmatic status text (`aria-label` / sr-only text) + keyboard-focusable tooltip/disclosure trigger for all node execution and warning states.
    -   Differentiate `STOPPED` vs. `WAITING_FOR_INPUT` visually (distinct icon and semantic token).
    -   Fix `alt={data.label}` (or decorative `alt=''` when adjacent to visible `{data.label}`) in `CanvasNode.jsx` and add an accessible explanation for the LlamaIndex deprecation/warning badge in `AddNodes.jsx`.

### M-2. Missing Empty, Loading & Failure State Specifications (BR-01, BR-12)

-   **Grounded Evidence:**
    -   **Palette search empty state:** Neither [AddNodes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/AddNodes.jsx#L610-L657) nor [AddNodesDrawer.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/node-palette/AddNodesDrawer.tsx#L263-L297) renders empty-state messaging or announces filtered result counts when a search matches 0 nodes (users see a blank panel).
    -   **Keyboard "Connect" dialog edge cases (BR-01):** No specification for empty state (0 compatible target nodes), selecting among multiple output anchors (`conditionAgentflow`), disconnecting existing edges via keyboard, or displaying inline constraint errors when a connection is rejected.
    -   **Streaming chat failure/abort/long-run states (BR-12):** Covers stream start and completion, but omits user-aborted generation, mid-stream network timeout/partial output, and long-running multi-tool agent execution (>15–30s).
    -   **Validation panel parity:** [ValidationPopUp.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ValidationPopUp.jsx#L265-L270) shows only an image (`alt='validate_empty'`) with no text distinguishing pre-validation from 0 issues (unlike [ValidationFeedback.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx#L239-L251)) and lacks `aria-busy` / polite status announcement during `Validating...`.
-   **UX Improvement / Mitigation:**
    -   Add an "Empty, Loading & Failure States" requirement covering all four surfaces above, including polite search result count announcements (`"N nodes found"` / `"No nodes match '<query>'"`), inline `role='alert'` validation inside the Connect dialog, abort/timeout announcements in chat, and copy/ARIA parity between `ValidationPopUp.jsx` and `ValidationFeedback.tsx`.

### M-3. Tone, Recovery UX, Auto-Dismissing Error Toasts & Dual-Surface Consistency (Section 3, BR-04, BR-12)

-   **Grounded Evidence:**
    -   **Unhelpful error recovery & fast auto-dismiss:** In [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L209-L212) and [Agentflow.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/Agentflow.tsx#L370), Save validation failure shows `"Flow has validation errors. Please fix them before saving."` in a 5-second auto-dismissing toast without error count or a button to open the checklist. [ValidationPopUp.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ValidationPopUp.jsx#L78) auto-dismisses API errors in 3 seconds.
    -   **Technical copy:** Discovery Assumptions proposes `"Audio attachment - no transcript metadata provided"`, which leaks implementation jargon ("metadata") into end-user chat UI.
    -   **Missing disclosure ARIA states:** Toggle triggers (`AddNodesDrawer` FAB, `ValidationPopUp` FAB, `ValidationFeedback` FAB, [Header/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/Header/index.jsx#L226) sidebar toggle) lack `aria-expanded` and `aria-controls`.
    -   **Incorrect file paths in PRD:** Section 3 & BR-12 cite `packages/ui/src/views/agentflowsv2/ValidationPopUp.jsx` (actual: [packages/ui/src/views/chatmessage/ValidationPopUp.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ValidationPopUp.jsx)) and `packages/agentflow/src/features/validation/ValidationFeedback.tsx` (actual: [packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx)).
-   **UX Improvement / Mitigation:**
    -   Fix the two validation component paths in Section 3 and BR-12.
    -   Use calm, actionable error copy (e.g., `"Couldn't save flow — 2 issues need attention"` + `"View checklist"` action) and plain-language audio fallback (`"Audio recording (transcript unavailable)"`).
    -   Persist error toasts until dismissed (or pause on hover/focus with `>= 8s` duration and labeled dismiss button `aria-label='Dismiss notification'`).
    -   Standardize `aria-expanded` and `aria-controls` across all panel/drawer/menu triggers while preserving tested `aria-label` strings in `packages/agentflow`.

### M-4. Dialog & Popper Focus Entry, Layered `Escape` Handling & Destructive Confirmation Ergonomics (BR-06)

-   **Grounded Evidence:**
    -   [AddNodes.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/AddNodes.jsx#L478-L479) relies on `// eslint-disable-next-line` + `autoFocus` (contradicting Section 6's zero `jsx-a11y` suppressions), whereas [AddNodesDrawer.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/node-palette/AddNodesDrawer.tsx#L135-L140) only restores focus on close and never moves focus into the drawer on open.
    -   [ConfirmDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/ConfirmDialog.jsx#L11-L31) renders identical primary-styled confirm buttons for safe and irreversible destructive actions without `role='alertdialog'` or safe-button initial focus guidance.
-   **UX Improvement / Mitigation:**
    -   Programmatically focus the search input via ref in `useEffect` when `AddNodes` / `AddNodesDrawer` opens (removing `autoFocus` suppression).
    -   Specify layered `Escape` handling (`event.stopPropagation()`) so dismissing a nested autocomplete/dialog does not collapse an underlying popper or lose context.
    -   Extend `ConfirmDialog` for destructive flows: `role='alertdialog'`, clear danger styling + explicit action verb (`Delete Flow`), and initial focus on `Cancel` to prevent accidental `Enter` confirmation.

---

## Minors

### m-1. Reflow & 200% Zoom Ergonomics on Fixed-Width Poppers & Auth Shell (WCAG 1.4.4, 1.4.10)

-   **Finding:** [ValidationPopUp.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ValidationPopUp.jsx#L185) (`width: '400px'`), [ValidationFeedback.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/components/ValidationFeedback.tsx#L173) (`width: 400`), and [AuthLayout/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/AuthLayout/index.jsx#L12-L13) (`100vw`/`100vh`) can clip or cause horizontal overflow at 200% zoom or 320px CSS viewport width.
-   **Mitigation:** Constrain popper/panel widths with `maxWidth: 'calc(100vw - 32px)'`, use `minHeight: '100vh'` in `AuthLayout`, and include 200% zoom / 320px reflow checks in BR-14 (documenting the justified 2D canvas exception while ensuring surrounding chrome and forms reflow).

### m-2. In-App Discoverability of New Canvas Keyboard Controls (BR-01, BR-14)

-   **Finding:** Keyboard shortcuts for visual authoring are documented only in `docs/accessibility/WCAG-2.1-AA-VPAT.md`, leaving end users with no in-UI way to discover arrow-key nudging, `Shift+Arrow`, or the keyboard Connect flow.
-   **Mitigation:** Add a compact, keyboard-accessible "Keyboard Shortcuts" help button/dialog inside the canvas `<Controls>` bar (or an accessible canvas instruction hint).

### m-3. External Link Naming & New-Tab Disclosure (BR-04)

-   **Finding:** [Header/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/Header/index.jsx#L87-L134) (`GitHubStarButton`) opens in `target='_blank'` without `rel='noopener noreferrer'`, without `aria-hidden='true'` on its decorative SVG, and without indicating a new tab to screen-reader users.
-   **Mitigation:** Add explicit accessible naming with new-tab disclosure (e.g., `"Star Flowise on GitHub, 35,000 stars (opens in a new tab)"`), `rel='noopener noreferrer'`, and `aria-hidden='true'` on decorative icons across external links.

### m-4. Static Switch Naming & Disabled-With-Reason Exposure (BR-04, BR-05)

-   **Finding:** [Header/index.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/layout/MainLayout/Header/index.jsx#L268) (`MaterialUISwitch`) and [CanvasHeader.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasHeader.jsx#L52-L119) (`ScheduleSwitch` / `LockedScheduleSwitch`) need static noun labels (`"Dark mode"`, `"Schedule"`) rather than dynamic action labels that conflict with `aria-checked`, and disabled/locked controls must expose their reason via `aria-describedby` rather than hover-only tooltips on disabled inputs.
-   **Mitigation:** Specify static switch labeling and accessible lock/disabled explanations in BR-04/BR-05.

### m-5. Dual-Ring `:focus-visible` Contrast Across Pastel Canvas Node Colors (BR-10)

-   **Finding:** [AgentFlowNode.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/AgentFlowNode.jsx#L267) and [AgentFlowNode.tsx](file:///home/runner/work/Flowise/Flowise/packages/agentflow/src/features/canvas/containers/AgentFlowNode.tsx#L91) indicate selection with a 1px ring derived from pastel node accent colors (`#7EE787`, `#fee440`, `#E4B7FF`), which fail 3:1 focus contrast on light surfaces.
-   **Mitigation:** Define a dual-ring (contrasting inner offset + `>= 3:1` high-contrast `2px` outer ring) `:focus-visible` token for canvas nodes, handles, and controls in both light and dark themes.

---

## Open Questions for Gate #1

1. **Canvas Node Deletion Friction:** Should keyboard/toolbar node deletion trigger a low-friction **Undo snackbar**, show a **confirmation dialog** when deleting configured/connected nodes, or keep keyboard deletion bound strictly to `Delete` (excluding `Backspace`)?
2. **In-App Keyboard Shortcuts Reference:** Should Issue #1 include an in-canvas "Keyboard Shortcuts" dialog (`?` button in `<Controls>`) so keyboard users can discover arrow-key nudging and the Connect workflow in-product, or rely solely on `aria-description` hints + the VPAT doc?
3. **Error Toast Persistence:** Should error notifications (`variant: 'error'` in `notistack` and `<Snackbar>` in `Agentflow.tsx`) persist until explicitly dismissed (or pause on hover/focus for `>= 8s`) so assistive-technology users aren't cut off after 3–5 seconds?
4. **Save-Validation Recovery Flow:** When saving a flow fails validation (`Agentflow.tsx`), should the UI automatically open the Validation Checklist (or include a `"View issues"` action button inside the alert) so keyboard/screen-reader users can navigate straight to failing nodes?
5. **Standalone `@flowiseai/agentflow` Landmark Role:** Confirm whether `<Agentflow>` should expose `<section role='region' aria-label='Agentflow editor'>` (safe for embedding inside host apps that already render `<main>`), while full-page canvas routes in `packages/ui` wrap the canvas in `<main id='main-content' tabIndex={-1}>`.
