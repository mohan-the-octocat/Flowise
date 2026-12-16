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

-   `index.html` & `src/index.jsx` -> `src/App.jsx`: Root SPA shell wrapping `<ThemeProvider>`, `<StyledEngineProvider injectFirst>`, `<NavigationScroll>`, and `<Routes />`.
-   `src/themes/`:
    -   `index.js`: Builds MUI theme from SCSS CSS-module variables (`assets/scss/_themes-vars.module.scss`) and `customization.isDarkMode`.
    -   `palette.js`, `typography.js`, `compStyleOverride.js`: Defines light/dark MUI palette, typography contrast mappings, and component style overrides (`MuiButton`, `MuiOutlinedInput`, `MuiPaper`, `MuiDialog`, `MuiChip`, `MuiTooltip`, `MuiAutocomplete`, etc.).
-   `src/assets/scss/`:
    -   `_themes-vars.module.scss`: Canonical hex color variables exported to JS (`paper`, `primary*`, `secondary*`, `grey*`, `dark*`, `success*`, `warning*`, `error*`).
    -   `style.scss`: Global resets, scrollbars, animations, node/handle helpers, and focus/hover rules.
-   `src/layout/`:
    -   `MainLayout/index.jsx`: Authenticated application shell (`<AppBar>`, `<Toolbar>`, `<Header />`, `<Sidebar />`, `<Main>`).
    -   `MainLayout/Header/index.jsx`: Top bar (logo, drawer toggle button, workspace switcher, dark-mode switch, profile menu, notifications/snackbar).
    -   `MainLayout/Sidebar/index.jsx`, `MenuList/`, `NavGroup/`, `NavItem/`, `NavCollapse/`: Navigation drawer hierarchy.
    -   `MinimalLayout/` & `AuthLayout/`: Unauthenticated / minimal wrappers.
-   `src/ui-component/`: 26 reusable component groups (`button/`, `cards/`, `checkbox/`, `dialog/`, `dropdown/`, `extended/`, `grid/`, `input/`, `json/`, `loading/`, `markdown/`, `radio/`, `safe/`, `slider/`, `switch/`, `table/`, `tabs/`, `tooltip/`).
-   `src/views/`: 29 feature route views, notably:
    -   `src/views/canvas/`: Classic Chatflow/Agentflow v1 ReactFlow editor (`index.jsx`, `CanvasHeader.jsx`, `CanvasNode.jsx`, `AddNodes.jsx`, `NodeInputHandler.jsx`, `NodeOutputHandler.jsx`, `ButtonEdge.jsx`).
    -   `src/views/agentflowsv2/`: In-app Agentflow v2 ReactFlow editor (`Canvas.jsx`, `AgentFlowNode.jsx`, `AgentFlowEdge.jsx`, `ConnectionLine.jsx`, `IterationNode.jsx`, `StickyNote.jsx`, `EditNodeDialog.jsx`, `ConfigInput.jsx`, `MarketplaceCanvas.jsx`, `index.css`).
    -   Dashboard & management views (`chatflows/`, `agentflows/`, `assistants/`, `credentials/`, `variables/`, `apikey/`, `documentstores/`, `tools/`, `marketplaces/`, `executions/`, `evaluations/`, `datasets/`, `users/`, `roles/`, `workspaces/`, `auth/`, `chatmessage/`).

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
    - Slices: `canvas/` (`canvas.css`, nodes, edges, sticky notes, controls, toolbar/header), `node-palette/` (drawer/search/drag-and-add node list), `node-editor/` (edit node dialog/tabs/inputs), `generator/` (AI workflow generator dialog/bar).
    - Can import from `core/`, `atoms/`, and `infrastructure/`, **NEVER** across sibling feature folders (`@/features` alias is banned; cross-feature orchestration happens solely in root `src/Agentflow.tsx`).
    - Every module folder uses an `index.ts` barrel export as its public boundary.

### 2.3 Cross-Package Theme Token Contract (`agentflow` <-> `observe`)

-   `packages/agentflow/src/core/theme/tokens.ts` explicitly documents:
    `Base palette and node type colors are duplicated in packages/observe/src/core/theme/tokens.ts — keep in sync until extracted to packages/shared-ui in FLOWISE-628.`
-   Any contrast adjustments to `tokens.ts` in `packages/agentflow` should be checked against `packages/agentflow/src/core/theme/tokens.test.ts` and `createAgentflowTheme.test.ts` (which assert valid 3/6-digit hex formats, `bg.light !== bg.dark`, and unique node accent colors), and synchronized with `packages/observe/src/core/theme/tokens.ts` if shared base palette entries change.

---

## 3. Exact Build, Lint, Format & Test Commands

All commands below are verified from root `package.json`, workspace `package.json` manifests, and `.github/workflows/main.yml`. Run from `/home/runner/work/Flowise/Flowise`:

### Install & Build

```bash
# Install workspace dependencies (CI uses PUPPETEER_SKIP_DOWNLOAD=true)
PUPPETEER_SKIP_DOWNLOAD=true pnpm install --frozen-lockfile

# Full monorepo build (matches CI .github/workflows/main.yml)
NODE_OPTIONS="--max_old_space_size=4096" pnpm build

# Targeted package builds (faster iteration for Issue #1)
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

# Targeted @flowiseai/agentflow Jest suite (node project for .test.ts + jsdom project for .test.tsx)
pnpm --filter @flowiseai/agentflow test
pnpm --filter @flowiseai/agentflow test:coverage

# Targeted flowise-ui Jest suite
pnpm --filter flowise-ui test

# Targeted @flowiseai/observe Jest suite
pnpm --filter @flowiseai/observe test
```

### End-to-End Tests (Optional / Requires Live Server on `:3000`)

```bash
pnpm --filter flowise cypress:run
```

---

## 4. Repository Rules, Lint Policies & Frozen Paths

### `AGENTS.md` / `.narada.yml` / `.agents/` Status

-   No `AGENTS.md`, `.narada.yml`, or `.agents/` files currently exist in the repository.
-   Repository contribution and quality rules are governed by `CONTRIBUTING.md`, `.eslintrc.js`, `packages/agentflow/ARCHITECTURE.md`, `packages/agentflow/TESTS.md`, `.husky/*`, and `.github/workflows/*`.

### Frozen & Protected Paths (MUST NOT MODIFY)

1. `extensions/` (`extensions/**`): **Hard-blocked** by both `.github/workflows/proprietary-path-guard.yml` and `.husky/pre-push` (reserved for enterprise extensions).
2. `apps/*` (except `apps/oss-app/`): **Hard-blocked** by both `.github/workflows/proprietary-path-guard.yml` and `.husky/pre-push` (reserved for downstream/enterprise distributions).
3. `.github/workflows/**` and `.husky/**`: Protected CI/CD governance, security guards, and release pipelines — do not alter without explicit approval.
4. `.narada-runtime/**`: Ephemeral local runner state — never stage or commit.

### Code Style & Lint Enforcement Pitfalls

-   **Prettier (`prettier/prettier: 'error'`):** `printWidth: 140`, `tabWidth: 4`, `singleQuote: true`, `jsxSingleQuote: true`, `semi: false`, `trailingComma: 'none'`.
-   **Import Sorting (`packages/agentflow` & `packages/observe`):** `simple-import-sort/imports: 'error'` and `simple-import-sort/exports: 'error'` are enforced on all `.ts`/`.tsx` files.
-   **No Console in CI:** Root `.eslintrc.js` sets `'no-console': [process.env.CI ? 'error' : 'warn', { allow: ['warn', 'error', 'info'] }]` — never leave `console.log` statements.
-   **Markdown Code Blocks Linted:** Root `.eslintrc.js` enables `plugin:markdown/recommended` and `pnpm lint` includes `**/*.md`. Any fenced `js`/`jsx`/`ts`/`tsx`/`json` snippet inside Markdown files is parsed by ESLint; use valid syntax or `text`/`bash` fences for pseudo-code.
-   **Existing `jsx-a11y` Plugin:** Both root `.eslintrc.js` and `packages/agentflow/.eslintrc.js` already extend `plugin:jsx-a11y/recommended` (`packages/agentflow` also sets `'jsx-a11y/no-autofocus': ['error', { ignoreNonDOM: true }]`).

---

## 5. Issue #1 (ADA / WCAG 2.1 Level AA) Risks, Baseline Findings & Constraints

### 5.1 Dual Agentflow Surface Area

-   Flowise has **two** Agentflow implementations that users/evaluators inspect under "UI & Agentflow":
    1. Standalone library: `packages/agentflow/src/**` (`@flowiseai/agentflow`).
    2. In-app UI views: `packages/ui/src/views/agentflowsv2/**` (plus shared `packages/ui/src/views/canvas/**`, `packages/ui/src/layout/**`, `packages/ui/src/themes/**`, and `packages/ui/src/ui-component/**`).
-   Blueprinting must address both `packages/ui` and `packages/agentflow` so neither surface fails WCAG 2.1 Level AA audits.

### 5.2 Color Contrast Deficits (WCAG 1.4.3 Contrast Minimum 4.5:1 / 1.4.11 Non-text 3:1)

-   **`packages/ui` Theme (`src/themes/index.js`, `palette.js`, `typography.js`, `_themes-vars.module.scss`):**
    -   Light mode sets `darkTextSecondary = color.grey500` (`#9e9e9e`) on `#ffffff` paper (~2.68:1 contrast — fails 4.5:1 for `subtitle2`, `caption`, `subMenuCaption`, input placeholders, and secondary labels) and on `#e3f2fd` (`primaryLight`) canvas/background surfaces.
    -   `text.hint` uses `grey100` (`#f5f5f5`), virtually invisible on light backgrounds.
    -   Status/chip/badge foreground-background pairs (`warning`, `success`, `secondary`, `primary` light variants) require AA contrast verification in both light and dark modes.
-   **`packages/agentflow` Theme (`src/core/theme/tokens.ts`, `createAgentflowTheme.ts`, `src/features/canvas/canvas.css`):**
    -   `tokens.colors.text.tertiary.light` (`#757575`) on `#fafafa` palette surface (`surface.palette.light`) yields ~4.35:1, falling just short of 4.5:1 for 12px `.agentflow-palette-title` text.
    -   `tokens.colors.text.secondary.dark` & `text.tertiary.dark` (`#9e9e9e`) on dark input (`#32353b`, ~4.45:1) and dark `cardHover` (`#404040`, ~3.66:1) fall below 4.5:1.
    -   `.agentflow-sticky-note` in `canvas.css` uses `#fee440` yellow background without forcing a high-contrast dark foreground text color when dark mode is active.

### 5.3 Landmarks, Skip Navigation & Semantic Shell (WCAG 1.3.1, 2.4.1, 2.4.6, 4.1.2)

-   `packages/ui/index.html` already declares `<html lang="en">`, `<meta name="viewport" content="width=device-width, initial-scale=1" />` (zoom not disabled), and `<title>`.
-   `packages/ui/src/layout/MainLayout/index.jsx` lacks a keyboard **Skip to main content** link, and `<Main>` lacks `id='main-content'` / programmatic focus support (`tabIndex={-1}`).
-   `packages/ui/src/layout/MainLayout/Sidebar/index.jsx` uses placeholder `<Box component='nav' aria-label='mailbox folders'>` (leftover MUI boilerplate) instead of a meaningful navigation landmark label (e.g., `'Primary navigation'`).
-   `packages/ui/src/layout/MainLayout/Header/index.jsx` has multiple unlabeled interactive controls:
    -   Sidebar toggle `<ButtonBase>` wrapping `<Avatar>` + `<IconMenu2 />` has no `aria-label` or `aria-expanded`.
    -   Theme toggle `<MaterialUISwitch>` has no accessible name (`inputProps={{ 'aria-label': ... }}`).
    -   `<GitHubStarButton>` decorative `<svg>` lacks `aria-hidden='true'` and concatenates `"Star"` + `"0"` without spacing/label.
    -   Snackbar dismiss `<Button>` wrapping `<IconX />` has no `aria-label`.

### 5.4 Dialogs, Forms, Focus Indicators & Keyboard Operability (WCAG 2.1.1, 2.4.3, 2.4.7, 3.3.2, 4.1.2)

-   **Broken Dialog ARIA References:** Over 20 dialogs in `packages/ui/src/ui-component/dialog/*.jsx` specify `aria-labelledby='alert-dialog-title'` and `aria-describedby='alert-dialog-description'` where matching `id` attributes on `<DialogTitle>` / `<DialogContent>` are missing or duplicated.
-   **Visible `:focus-visible` Outlines:** Custom interactive elements (`.agentflow-header-actions button`, `.agentflow-palette-item` in `packages/agentflow/src/features/canvas/canvas.css`, clickable cards/table rows, `ButtonBase`/`IconButton` icons, and ReactFlow nodes/handles in both `packages/agentflow` and `packages/ui`) need clear `:focus-visible` indicators meeting 3:1 non-text contrast without breaking mouse UX.
-   **Keyboard Operability on Canvas & Node Palette:** Drag-only or click-only palette items (`.agentflow-palette-item` in `packages/agentflow/src/features/node-palette/`, `AddNodes` in `packages/ui`), custom node action toolbars, sticky notes, and custom input widgets must be reachable via `Tab` and operable via `Enter`/`Space` (and `Escape` for popovers/drawers).
-   **Reduced Motion (WCAG 2.3.3 / 2.2.2):** Global CSS/SCSS animations and transitions (`packages/ui/src/assets/scss/style.scss`, `packages/ui/src/views/agentflowsv2/index.css`, `packages/agentflow/src/features/canvas/canvas.css`) should respect `@media (prefers-reduced-motion: reduce)`.

### 5.5 Testing Constraints & Existing `aria-label` Contracts

-   **Preserve Existing Tested `aria-label` Selectors in `packages/agentflow`:**
    -   Existing Jest RTL suites (`packages/agentflow/src/Agentflow.test.tsx` and feature/atom `.test.tsx` files) query specific `aria-label` values including `'generate'`, `'Sync Nodes'`, `'Node actions'`, `'retry'`, `'refresh'`, `'search nodes'`, `'JSON Editor'`, and `'editor mode'`. Do not rename existing tested `aria-label` strings unless tests are intentionally updated in tandem.
    -   `packages/agentflow/jest.config.js` enforces an **80% coverage threshold** (branches, functions, lines, statements) across monitored files.
-   **`packages/ui` Jest Environment Constraint:**
    -   `packages/ui/jest.config.js` currently runs a single `'node'` environment matching only `<rootDir>/src/**/*.test.js`, and maps `*.scss` imports to `{}` via `src/__mocks__/styleMock.js` (meaning `_themes-vars.module.scss` returns `{}` under Jest unless mocked or fallback defaults exist).
    -   `@testing-library/react` (`^14.2.1`) and `@testing-library/jest-dom` (`^5.17.0`) are already installed in `packages/ui`, and `jest-environment-jsdom` (`^29.7.0`) is available in the workspace (also wrapped at `packages/agentflow/src/__test_utils__/jest-environment-jsdom.js`). If `.test.jsx` component accessibility tests (or `jest-axe` / RTL checks) are added to `packages/ui`, `packages/ui/jest.config.js` must be extended with a `jsdom` project for `*.test.jsx` without breaking existing `.test.js` node tests.
