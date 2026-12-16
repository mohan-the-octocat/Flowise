# Repository Context Map — GitHub Issue #1

**Issue:** Implement ADA / WCAG 2.1 Level AA Accessibility Compliance across UI & Agentflow
**Repository:** Flowise (`pnpm` + Turborepo monorepo)
**Primary Target Packages:** `packages/ui` (`flowise-ui`) and `packages/agentflow` (`@flowiseai/agentflow`)

---

## 1. Tech Stack & Monorepo Package Layout

### Runtime & Tooling

-   **Node.js:** `v24.15.0` (`.nvmrc`, `engines.node: "^24"` in root `package.json`)
-   **Package Manager:** `pnpm` `10.26.0` (`engines.pnpm: "^10.26.0"`, workspaces configured in `pnpm-workspace.yaml` as `packages/*`)
-   **Build Orchestrator:** Turborepo (`turbo` `1.10.16`, `turbo.json`)
-   **Languages:** TypeScript (`^5.4.5`), JavaScript / React 18 JSX & TSX, SCSS / CSS, HTML, Markdown
-   **UI & Styling Stack:**
    -   React `^18.2.0` + React Router DOM `^6.3.0` + Redux Toolkit (`packages/ui`)
    -   Material UI v5 (`@mui/material` `^5.15.0`, `@emotion/react`, `@emotion/styled`)
    -   ReactFlow v11 (`reactflow` `^11.5.6` in `packages/ui`, `^11.10.0` in `packages/agentflow`)
    -   Icons: `@tabler/icons-react` `^2.21.0`, `@mui/icons-material`
    -   Bundler: Vite `^5.4.21` (`packages/ui`, `packages/agentflow`, `packages/observe`)

### Workspace Packages (`packages/*`)

| Path                         | Package Name           | Lang / Build                                  | Role & Entry Points                                                                                                                                                                                                                  |
| :--------------------------- | :--------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui`                | `flowise-ui`           | JS/JSX + SCSS (`vite build` -> `build/`)      | Main Flowise web application SPA (`index.html`, `src/index.jsx`, `src/App.jsx`). Includes layouts, themes, shared dialogs/inputs, Chatflow canvas (`src/views/canvas/`), and in-app Agentflow v2 canvas (`src/views/agentflowsv2/`). |
| `packages/agentflow`         | `@flowiseai/agentflow` | TS/TSX + CSS (`tsc && vite build` -> `dist/`) | Standalone embeddable React component library for AI workflow authoring (`src/index.ts`, `src/Agentflow.tsx`, `src/AgentflowProvider.tsx`).                                                                                          |
| `packages/observe`           | `@flowiseai/observe`   | TS/TSX (`tsc && vite build` -> `dist/`)       | Standalone embeddable observability React library (`src/index.ts`). Shares duplicated base theme tokens with `packages/agentflow`.                                                                                                   |
| `packages/server`            | `flowise`              | TS (`tsc` -> `dist/`)                         | Express + TypeORM backend server & CLI; serves REST APIs (`/api/v1/*`) and static `packages/ui/build` assets; hosts Cypress E2E suite (`cypress/`).                                                                                  |
| `packages/components`        | `flowise-components`   | TS (`tsc && gulp` -> `dist/`)                 | Node integrations (LLMs, tools, vector stores, credentials, document loaders).                                                                                                                                                       |
| `packages/api-documentation` | `flowise-api`          | TS (`tsc` -> `dist/`)                         | Express + Swagger UI OpenAPI documentation service.                                                                                                                                                                                  |

---

## 2. Module Boundaries & Architectural Contracts

### 2.1 `packages/ui` (`flowise-ui`) Structure

`packages/ui` is a pure JavaScript/JSX React 18 SPA (`jsconfig.json` maps `@/*` -> `src/*`) and does **not** currently import `@flowiseai/agentflow`.

-   `index.html` & `src/index.jsx` -> `src/App.jsx`: Root SPA shell wrapping `<SnackbarProvider>`, `<ThemeProvider>`, `<StyledEngineProvider injectFirst>`, `<NavigationScroll>`, and `<Routes />`.
-   `src/themes/`:
    -   `index.js`: Builds MUI theme from SCSS CSS-module variables (`assets/scss/_themes-vars.module.scss`) and `customization.isDarkMode`.
    -   `palette.js`, `typography.js`, `compStyleOverride.js`: Defines light/dark MUI palette, typography contrast mappings, and component style overrides (`MuiButton`, `MuiOutlinedInput`, `MuiPaper`, `MuiDialog`, `MuiChip`, `MuiTooltip`, `MuiAutocomplete`, etc.).
-   `src/assets/scss/`:
    -   `_themes-vars.module.scss`: Canonical hex color variables exported to JS (`paper`, `primary*`, `secondary*`, `grey*`, `dark*`, `success*`, `warning*`, `error*`).
    -   `style.scss`: Global resets, scrollbars, `.spin-animation` keyframes, node/handle helpers, and focus/hover rules.
-   `src/layout/`:
    -   `MainLayout/index.jsx` & `MainLayout/ViewHeader.jsx`: Authenticated application shell (`<AppBar>`, `<Toolbar>`, `<Header />`, `<Sidebar />`, `<Main>`) and view toolbar header (back/edit buttons, search input, filters).
    -   `MainLayout/Header/index.jsx`: Top bar (logo, drawer toggle button, workspace/org switcher, dark-mode `<MaterialUISwitch>`, GitHub star link, profile menu, notification snackbar).
    -   `MainLayout/Sidebar/index.jsx`, `MenuList/`, `NavGroup/`, `NavItem/`, `NavCollapse/`: Navigation drawer hierarchy.
    -   `MinimalLayout/`, `AuthLayout/`, & `NavigationScroll.jsx`: Unauthenticated wrappers and route-change scroll/navigation behavior.
-   `src/ui-component/`: Reusable UI component groups (`array/`, `button/`, `cards/`, `checkbox/`, `dialog/`, `dropdown/`, `editor/`, `extended/`, `file/`, `form/`, `grid/`, `input/`, `json/`, `loading/`, `markdown/`, `pagination/`, `picker/`, `rbac/`, `safe/`, `slider/`, `subscription/`, `switch/`, `table/`, `tabs/`, `toolbar/`, `tooltip/`).
-   `src/views/`: Feature route views, notably:
    -   `src/views/canvas/`: Classic Chatflow/Agentflow v1 ReactFlow editor (`index.jsx`, `CanvasHeader.jsx`, `CanvasNode.jsx`, `AddNodes.jsx`, `NodeInputHandler.jsx`, `NodeOutputHandler.jsx`, `ButtonEdge.jsx`).
    -   `src/views/agentflowsv2/`: In-app Agentflow v2 ReactFlow editor (`Canvas.jsx`, `AgentFlowNode.jsx`, `AgentFlowEdge.jsx`, `ConnectionLine.jsx`, `IterationNode.jsx`, `StickyNote.jsx`, `EditNodeDialog.jsx`, `ConfigInput.jsx`, `ValidationPopUp.jsx`, `MarketplaceCanvas.jsx`, `index.css`).
    -   Chat, Execution & Management views (`chatmessage/`, `agentexecutions/`, `chatflows/`, `agentflows/`, `assistants/`, `credentials/`, `variables/`, `apikey/`, `docstore/`, `tools/`, `marketplaces/`, `executions/`, `evaluations/`, `datasets/`, `users/`, `roles/`, `workspaces/`, `account/`, `auth/`).

### 2.2 `packages/agentflow` (`@flowiseai/agentflow`) Strict 4-Layer Architecture

Documented in `packages/agentflow/ARCHITECTURE.md` and **enforced at lint time** by `import/no-restricted-paths` and `no-restricted-imports` in `packages/agentflow/.eslintrc.js`:

1. `src/core/` (**Pure TypeScript leaf layer — NO React imports allowed**):
    - Submodules: `theme/` (`tokens.ts`, `createAgentflowTheme.ts`, `cssVariables.ts`), `types/`, `primitives/`, `utils/`, `validation/`, `node-catalog/`, `node-config/`.
    - Cannot import from `atoms`, `infrastructure`, or `features`.
2. `src/atoms/` (**Stateless UI building blocks**):
    - Components: `MainCard`, `Dropdown`, `SuggestionDropdown`, `SwitchInput`, `NodeInputHandler`, `CodeInput`, `JsonInput`, `ArrayInput`, `MessagesInput`, `ScenariosInput`, `StateKeyValueInput`, `ConditionBuilder`, `StructuredOutputBuilder`, `CredentialTypeSelector`, `VariableInput`, `VariablePicker`, `RichTextEditor`, `ExpandTextDialog`, `TooltipWithParser`.
    - Can **ONLY** import from `@/core/types`, `@/core/theme`, or `@/core/primitives` (plus React/MUI). Cannot import from `core/utils`, `core/validation`, `infrastructure`, or `features`.
3. `src/infrastructure/` (**API clients & React state/context providers**):
    - Submodules: `api/`, `store/` (`AgentflowContext`, `ApiContext`, `ConfigContext`).
    - Can **ONLY** import from `core/`. Cannot import from `atoms` or `features`.
4. `src/features/` (**Self-contained domain slices**):
    - Slices: `canvas/` (`canvas.css`, nodes, edges, handles, sticky notes, controls, toolbar/header), `node-palette/` (`AddNodesDrawer.tsx`, `NodeListItem.tsx`, search/category accordion), `node-editor/` (`EditNodeDialog.tsx`, tabs, `ConfigInput.tsx`, `AsyncInput.tsx`), `generator/` (`GenerateFlowDialog.tsx`), `validation/` (`ValidationFeedback.tsx`).
    - Can import from `core/`, `atoms/`, and `infrastructure/`, **NEVER** across sibling feature folders (`@/features` alias is banned; cross-feature orchestration happens solely in root `src/Agentflow.tsx`).
    - Every module folder uses an `index.ts` barrel export as its public gatekeeper.

### 2.3 Cross-Package Theme Token Contract (`agentflow` <-> `observe`)

-   `packages/agentflow/src/core/theme/tokens.ts` explicitly documents:
    `Base palette and node type colors are duplicated in packages/observe/src/core/theme/tokens.ts — keep in sync until extracted to packages/shared-ui in FLOWISE-628.`
-   Any contrast adjustments to `tokens.ts` in `packages/agentflow` must be verified against `packages/agentflow/src/core/theme/tokens.test.ts`, `cssVariables.test.ts`, and `createAgentflowTheme.test.ts` (which assert valid hex formats, `bg.light !== bg.dark`, CSS custom property generation, and unique node accent colors), and synchronized with `packages/observe/src/core/theme/tokens.ts` when shared base palette entries change.

---

## 3. Exact Build, Lint, Format & Test Commands

All commands below are verified from root `package.json`, workspace `package.json` manifests, and `.github/workflows/main.yml`. Run from `/home/runner/work/Flowise/Flowise`:

### Install & Build

```bash
# Install workspace dependencies (CI uses PUPPETEER_SKIP_DOWNLOAD=true)
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile

# Full monorepo build (matches CI .github/workflows/main.yml)
NODE_OPTIONS="--max_old_space_size=4096" pnpm build

# Targeted package builds (fast iteration for Issue #1)
pnpm --filter @flowiseai/agentflow build
pnpm --filter flowise-ui build
pnpm --filter @flowiseai/observe build
```

### Lint & Formatting

```bash
# Full monorepo ESLint check across JS, JSX, TS, TSX, JSON, and Markdown (runs in CI)
pnpm lint

# Full monorepo ESLint autofix
pnpm lint-fix

# Targeted package lint commands
pnpm --filter @flowiseai/agentflow lint
pnpm --filter @flowiseai/observe lint
pnpm --filter flowise-components lint

# Prettier formatting
pnpm format
pnpm --filter @flowiseai/agentflow format:check
```

### Unit & Component Tests

```bash
# Full monorepo test suite & coverage (CI runs pnpm test:coverage)
pnpm test
pnpm test:coverage

# Targeted @flowiseai/agentflow Jest suite (73 suites / 1255 tests: node .test.ts + jsdom .test.tsx)
pnpm --filter @flowiseai/agentflow test
pnpm --filter @flowiseai/agentflow test:coverage

# Targeted flowise-ui Jest suite (2 suites / 65 tests currently)
pnpm --filter flowise-ui test

# Targeted @flowiseai/observe and server Jest suites
pnpm --filter @flowiseai/observe test
pnpm --filter flowise test
```

### End-to-End Tests (Requires Live Server on `:3000`)

```bash
pnpm --filter flowise e2e
pnpm --filter flowise cypress:run
```

---

## 4. Repository Rules, Lint Policies & Frozen Paths

### `AGENTS.md` / `.narada.yml` / `.agents/` Status

-   No `AGENTS.md`, `.narada.yml`, or `.agents/` files exist in the repository.
-   Repository contribution and quality rules are governed by `CONTRIBUTING.md`, `.eslintrc.js`, `packages/agentflow/ARCHITECTURE.md`, `packages/agentflow/TESTS.md`, `.husky/*`, and `.github/workflows/*`.

### Frozen, Proprietary & Commercial-Licensed Paths (MUST NOT MODIFY)

1. `extensions/**`: **Hard-blocked** by both `.github/workflows/proprietary-path-guard.yml` and `.husky/pre-push` (reserved for proprietary enterprise extensions).
2. `apps/*` (except `apps/oss-app/**`): **Hard-blocked** by both `.github/workflows/proprietary-path-guard.yml` and `.husky/pre-push` (reserved for downstream/enterprise distributions).
3. `packages/server/src/enterprise/**`: Governed by the FlowiseAI Inc Commercial License (`packages/server/src/enterprise/LICENSE.md`) covering enterprise SSO, RBAC, licensing, and billing (`IdentityManager.ts`, `StripeManager.ts`) — out-of-scope and must not be modified without explicit commercial/security approval.
4. `.github/workflows/**` and `.husky/**`: Protected CI/CD governance, security guards, and release pipelines — do not alter without explicit approval.
5. `.narada-runtime/**`: Ephemeral local runner state — never stage or commit.

### Code Style, Git Hooks & Lint Enforcement Pitfalls

-   **Husky Pre-Commit (`.husky/pre-commit`):** Runs `npx pretty-quick --staged` and `pnpm lint-staged` (`eslint --fix` on staged JS/JSX/TS/TSX/JSON/MD).
-   **Prettier (`prettier/prettier: 'error'`):** `printWidth: 140`, `tabWidth: 4`, `singleQuote: true`, `jsxSingleQuote: true`, `semi: false`, `trailingComma: 'none'`.
-   **Import Sorting (`packages/agentflow` & `packages/observe`):** `simple-import-sort/imports: 'error'` and `simple-import-sort/exports: 'error'` are enforced on all `.ts`/`.tsx` files.
-   **No Console in CI:** Root `.eslintrc.js` sets `'no-console': [process.env.CI ? 'error' : 'warn', { allow: ['warn', 'error', 'info'] }]` — never leave `console.log` statements.
-   **Markdown Code Blocks Linted:** Root `.eslintrc.js` enables `plugin:markdown/recommended` and `pnpm lint` includes `**/*.md`. Any fenced `js`/`jsx`/`ts`/`tsx`/`json` snippet inside Markdown files is parsed by ESLint; use valid syntax or `text`/`bash` fences for pseudo-code.
-   **Existing `jsx-a11y` Baseline & Suppressions:** Root `.eslintrc.js`, `packages/agentflow/.eslintrc.js`, and `packages/observe/.eslintrc.js` already extend `plugin:jsx-a11y/recommended` (`agentflow` and `observe` also set `'jsx-a11y/no-autofocus': ['error', { ignoreNonDOM: true }]`). Several inline `eslint-disable jsx-a11y/...` comments exist in `packages/ui/src/` (`ui-component/dialog/SaveChatflowDialog.jsx`, `ui-component/dialog/ViewMessagesDialog.jsx`, `views/agentexecutions/NodeExecutionDetails.jsx`, `views/agentflowsv2/EditNodeDialog.jsx`, `views/canvas/CanvasHeader.jsx`, `views/chatmessage/ChatMessage.jsx`) and should be remediated rather than expanded.

---

## 5. Issue #1 (ADA / WCAG 2.1 Level AA) Risks, Baseline Findings & Constraints

### 5.1 Dual Agentflow Surface Area

-   Flowise contains **two** distinct Agentflow React surfaces under "UI & Agentflow":
    1. Standalone library: `packages/agentflow/src/**` (`@flowiseai/agentflow`, TypeScript/TSX).
    2. In-app UI views: `packages/ui/src/views/agentflowsv2/**` (JavaScript/JSX, alongside `packages/ui/src/views/canvas/**`, `packages/ui/src/layout/**`, `packages/ui/src/themes/**`, and `packages/ui/src/ui-component/**`).
-   Remediation must cover both `packages/ui` and `packages/agentflow` so neither surface fails WCAG 2.1 Level AA audits.

### 5.2 Color Contrast Deficits (WCAG 1.4.3 Contrast Minimum 4.5:1 / 1.4.11 Non-text 3:1)

-   **`packages/ui` Theme (`src/themes/index.js`, `palette.js`, `typography.js`, `_themes-vars.module.scss`):**
    -   Light mode sets `darkTextSecondary = color.grey500` (`#9e9e9e`) on `#ffffff` paper (~2.68:1 contrast — fails 4.5:1 for `subtitle2`, `caption`, `subMenuCaption`, input placeholders, and secondary labels) and on `#e3f2fd` (`primaryLight`) canvas/background surfaces.
    -   `text.hint` uses `grey100` (`#f5f5f5`), virtually invisible on light backgrounds.
    -   Status/accent/chip foreground-background pairs (`primaryMain` `#2196f3` at 3.12:1, `errorMain` `#f44336` at 3.68:1, `successDark` `#00c853` at 2.24:1, `warningDark` `#ffc107` at 1.63:1 on white, and dark-mode `darkSecondaryMain` `#7c4dff` at 3.58:1 on `#191b1f`) require AA contrast alignment across light and dark modes.
-   **`packages/agentflow` Theme (`src/core/theme/tokens.ts`, `createAgentflowTheme.ts`, `src/features/canvas/canvas.css`):**
    -   `tokens.colors.text.tertiary.light` (`#757575`) on `#fafafa` palette surface (`surface.palette.light`) yields ~4.35:1, falling short of 4.5:1 for 12px `.agentflow-palette-title` text.
    -   `tokens.colors.text.secondary.dark` & `text.tertiary.dark` (`#9e9e9e`) on dark input (`#32353b`, ~3.85:1-4.45:1) and dark `cardHover` (`#404040`, ~3.66:1) fall below 4.5:1, and `syncNodesFab` (`#ffa500` with white text, ~1.97:1) fails contrast thresholds.
    -   `.agentflow-sticky-note` in `canvas.css` uses `#fee440` yellow background without forcing a high-contrast dark foreground text color when dark mode is active.

### 5.3 Landmarks, Skip Navigation, Page Titles & Semantic Shell (WCAG 1.3.1, 2.4.1, 2.4.2, 2.4.6, 4.1.2)

-   `packages/ui/index.html` declares `<html lang="en">`, `<meta name="viewport" content="width=device-width, initial-scale=1" />` (zoom not disabled), and static `<title>`, while client-side route transitions (`packages/ui/src/layout/NavigationScroll.jsx` / `src/routes/`) do not dynamically update `document.title`.
-   `packages/ui/src/layout/MainLayout/index.jsx` lacks a keyboard **Skip to main content** link, and `<Main>` lacks `id='main-content'` / programmatic focus support (`tabIndex={-1}`).
-   `packages/ui/src/layout/MainLayout/Sidebar/index.jsx` uses placeholder `<Box component='nav' aria-label='mailbox folders'>` (leftover MUI boilerplate) instead of `'Primary navigation'`.
-   `packages/ui/src/layout/MainLayout/Header/index.jsx` and `ViewHeader.jsx` have unlabeled interactive controls:
    -   Sidebar toggle `<ButtonBase>` wrapping `<Avatar>` (with `onClick` on `<Avatar>`) has no `aria-label` or `aria-expanded`.
    -   Theme toggle `<MaterialUISwitch>` has no accessible name (`inputProps={{ 'aria-label': ... }}`).
    -   `<GitHubStarButton>` decorative `<svg>` lacks `aria-hidden='true'` and accessible label.
    -   Snackbar dismiss `<Button>` wrapping `<IconX />` and `ViewHeader.jsx` `<IconButton title='Edit'>` / search `<OutlinedInput>` lack explicit `aria-label` attributes.

### 5.4 Dialogs, Forms, Live Regions, Focus Indicators & Keyboard Operability (WCAG 2.1.1, 2.3.3, 2.4.3, 2.4.7, 2.5.7, 3.3.2, 4.1.2, 4.1.3)

-   **Broken Dialog & Form ARIA Associations:** Multiple `<Dialog>` components across `packages/ui/src/ui-component/dialog/*.jsx` and `packages/agentflow/src/features/` omit `aria-labelledby` or point `aria-describedby='alert-dialog-description'` / `aria-describedby='search-helper-text'` to nonexistent DOM IDs, and numerous `<OutlinedInput>` / `<IconButton>` controls lack programmatic accessible names.
-   **Keyboard Canvas Authoring Alternatives:** `packages/ui/src/views/canvas/AddNodes.jsx` relies solely on HTML5 drag-and-drop (`draggable` + `onDragStart`) with no keyboard/click insertion path, and ReactFlow canvases in both `packages/ui` and `packages/agentflow` need keyboard-accessible node insertion, selection, movement, connection, and drawer dismissal (`Escape`).
-   **Visible `:focus-visible` Outlines:** Bare `outline: none` / `outline: 0` declarations (`ExpandRichInputDialog.jsx`, `ExpandTextDialog.css`, `RichInput.jsx`, `audio-recording.css`, `RichTextEditor.tsx`, `VariableInput.tsx`) must be replaced with high-contrast (`>= 3:1`) `:focus-visible` indicators across inputs, buttons, palette items, cards, and ReactFlow nodes/handles.
-   **ARIA Live Regions:** Neither `packages/ui` nor `packages/agentflow` currently renders `aria-live` (`role='status'` / `role='alert'` / `role='log'`) regions for streaming chat messages, toast notifications, validation errors, or async loading announcements.
-   **Reduced Motion:** CSS animations (`packages/ui/src/assets/scss/style.scss`, `packages/ui/src/views/agentflowsv2/index.css`, `packages/agentflow/src/features/canvas/canvas.css`) and JS smooth scrolling (`NavigationScroll.jsx`) should honor `@media (prefers-reduced-motion: reduce)`.

### 5.5 Testing Constraints & Existing `aria-label` Contracts

-   **Preserve Existing Tested `aria-label` Selectors in `packages/agentflow`:**
    -   Existing Jest RTL suites (`packages/agentflow/src/Agentflow.test.tsx` and feature/atom `.test.tsx` files) query specific `aria-label` values including `'generate'`, `'Sync Nodes'`, `'Node actions'`, `'retry'`, `'refresh'`, `'search nodes'`, `'JSON Editor'`, and `'editor mode'`. Do not rename existing tested `aria-label` strings unless tests are intentionally updated in tandem.
    -   `packages/agentflow/jest.config.js` enforces an **80% coverage threshold** (branches, functions, lines, statements) across monitored files when `pnpm --filter @flowiseai/agentflow test:coverage` runs in CI.
-   **`packages/ui` Jest Environment & Coverage Script Constraint:**
    -   `packages/ui/jest.config.js` currently runs a single `'node'` environment matching only `<rootDir>/src/**/*.test.js`, and maps `*.scss` imports to `{}` via `src/__mocks__/styleMock.js` (meaning `_themes-vars.module.scss` returns `{}` under Jest unless mocked or fallback defaults exist).
    -   `packages/ui/package.json` currently defines `"test": "jest"` without a `"test:coverage"` script (so `turbo run test:coverage` in CI skips `packages/ui` unless `"test:coverage"` is added).
    -   `@testing-library/react` (`^14.2.1`) and `@testing-library/jest-dom` (`^5.17.0`) are already installed in `packages/ui`, and `jest-environment-jsdom` (`^29.7.0`) is available in the workspace (also wrapped at `packages/agentflow/src/__test_utils__/jest-environment-jsdom.js`). Adding `.test.jsx` component accessibility tests (`jest-axe` / RTL) in `packages/ui` requires extending `packages/ui/jest.config.js` with a `jsdom` project for `*.test.jsx` while keeping existing `.test.js` node tests green.
