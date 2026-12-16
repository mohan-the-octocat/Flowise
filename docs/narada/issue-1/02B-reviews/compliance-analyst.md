# Compliance & Risk Analyst Review — Proposed PRD (Issue #1)

**Target Document:** [docs/narada/issue-1/02A-PRD.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/02A-PRD.md)  
**Repository Grounding:** [docs/narada/issue-1/01-repo-map.md](file:///home/runner/work/Flowise/Flowise/docs/narada/issue-1/01-repo-map.md) + live repository verification  
**Review Date (UTC):** `2026-12-16T05:02:46Z`  
**Reviewer Role:** Senior Compliance & Risk Analyst (`compliance-analyst`)

---

## Executive Assessment

The Proposed PRD demonstrates strong technical breadth across `packages/ui` and `packages/agentflow`, accurately identifies key accessibility baseline deficits, and respects frozen repository path boundaries. However, from a **regulatory readiness, auditability, data governance, segregation of duties, and recovery-policy** perspective, **3 Blockers** and **4 Majors** must be resolved before Human Gate #1 sign-off so that Flowise does not publish a legally risky VPAT/ACR, ship a silent false-negative CI compliance gate, or introduce PII/secret exposure via new ARIA/title/media surfaces.

---

## Blockers

### B-1. Unverifiable VPAT/ACR Attestation, Missing Segregation of Duties, and WCAG Taxonomy Errors

-   **PRD Sections:** Section 1, Section 2 (Obj. 5), Section 4 (`BR-14`), Section 5, Section 7
-   **Checklist Areas:** Immutable Audit Trail (#1), Segregation of Duties (#4)
-   **Governance Rationale:**
    -   Section 7 asserts _"Full ADA / WCAG 2.1 Level AA conformance"_ and `BR-14` mandates publishing `docs/accessibility/WCAG-2.1-AA-VPAT.md`. A VPAT/ACR is a formal procurement and legal attestation relied upon under ADA Title II/III and Section 508.
    -   `BR-14` omits required immutable attestation metadata: UTC ISO-8601 evaluation timestamp, evaluated package versions (`flowise-ui`, `@flowiseai/agentflow`), git commit/release SHA, `axe-core` version/ruleset, manual assistive-technology test matrix (VoiceOver/NVDA/browser/OS versions), named evaluator/approver roles, and an auditable exception/waiver register.
    -   No dual-control requirement prevents the implementing engineering team from self-attesting VPAT conformance ratings or exceptions.
    -   **Standard Misclassification:** The PRD repeatedly cites **WCAG 2.5.7 (Dragging Movements)** (a **WCAG 2.2** Level AA criterion, not WCAG 2.1) and **WCAG 2.3.3 (Animation from Interactions)** (a **WCAG 2.1 Level AAA** criterion, contradicting Section 3 Out of Scope) as WCAG 2.1 Level AA requirements, while omitting mandatory WCAG 2.1 Level A/AA criteria (`1.4.1`, `1.4.4`, `1.4.10`, `1.4.12`, `1.4.13`, `2.2.2`, `3.3.1`, `3.3.3`, `3.3.4`). Publishing a WCAG 2.1 VPAT with misclassified criteria or over-claimed _"Supports"_ ratings creates legal misrepresentation risk.
-   **Required PRD Update:**
    1. Require `docs/accessibility/WCAG-2.1-AA-VPAT.md` to follow the **ITI VPAT 2.4 (WCAG 2.1 Edition)** format with an immutable header capturing UTC ISO-8601 date, package versions, release/commit SHA, evaluation tools/versions, and evaluator + independent approver identities.
    2. Mandate explicit `Supports` / `Partially Supports` / `Does Not Support` / `Not Applicable` ratings per SC with an auditable exception register (rationale, scope, approver, UTC ISO-8601 timestamp, remediation target) — e.g., documenting the 2D canvas spatial exception under SC 1.4.10 and uncaptioned user audio under SC 1.2.2.
    3. Clearly label SC 2.5.7 as a voluntary WCAG 2.2 enhancement and SC 2.3.3 as a voluntary Level AAA enhancement (mapping auto-playing motion stop/pause to Level A SC 2.2.2), and account for all remaining WCAG 2.1 A/AA criteria in the VPAT.
    4. Require independent dual-control sign-off by a Compliance/QA reviewer separate from the implementing author before publishing or updating the VPAT.

### B-2. Non-Auditable CI E2E Compliance Gate, Auth Blind Spot, and Missing False-Positive Waiver Policy

-   **PRD Sections:** Section 3, Section 4 (`BR-13`), Discovery Assumptions
-   **Checklist Areas:** Immutable Audit Trail (#1), False-Positive & Recovery Policy (#5)
-   **Governance Rationale:**
    -   `BR-13` relies on `cypress-io/github-action` in frozen [.github/workflows/main.yml](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml#L45-L53) to gate PRs on zero critical/serious `axe-core` violations across authentication, dashboard, canvas editor, chat popup, and credentials/API keys/settings.
    -   Direct codebase verification of [apikey.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js#L1-L49) and [variables.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/2-variables/variables.cy.js#L1-L53) shows **100% of existing Cypress E2E specs are commented out** with `TODO: Disabling for now as we need to enable login first`.
    -   Without deterministic CI auth bootstrapping and route-verification assertions, `cypress-axe` tests could silently audit only a login redirect page across every protected route (false-negative compliance signal) or fail deterministically on auth walls.
    -   Furthermore, `BR-13` mandates failing builds on any `critical`/`serious` axe violation without defining a governed false-positive recovery policy (e.g., `axe-core` contrast false positives on layered ReactFlow SVGs or third-party TipTap/CodeMirror nodes) or emitting a machine-readable compliance artifact proving what routes and rules ran.
-   **Required PRD Update:**
    1. Specify deterministic CI authentication/seeding using synthetic non-PII fixtures and require explicit DOM/URL assertions confirming each target view rendered (not an auth redirect) before executing `cy.checkA11y()`.
    2. Require automated `axe-core` suites to output a structured compliance summary artifact (JSON/JUnit) recording UTC ISO-8601 run timestamp, `axe-core` version, audited routes, WCAG tags, and violation counts.
    3. Define a formal, version-controlled waiver/allowlist schema for verified false positives or upstream third-party defects requiring: `ruleId`, narrow CSS selector scope, technical rationale, linked tracking issue, UTC ISO-8601 review expiry date, and Security/Compliance sign-off. Explicitly prohibit globally disabling WCAG rules.

### B-3. Missing PII, Secret, and Retention Controls Across Dynamic Titles, Live Regions, WebVTT Blobs, and CI Logs

-   **PRD Sections:** Section 4 (`BR-05`, `BR-07`, `BR-08`, `BR-12`, `BR-13`), Section 6 (Security & DOM safety)
-   **Checklist Areas:** PII & Data Minimization (#3)
-   **Governance Rationale:**
    -   The remediation spans highly sensitive views (`credentials`, `apikey`, `variables`, `chatmessage`, `agentexecutions`, `users`, `auth`), yet Section 6 only addresses XSS (`dangerouslySetInnerHTML`) and omits PII/secret minimization and lifecycle controls:
        1. **`document.title` (`BR-08`):** Browser titles persist in browser history, OS task switchers, screen-share overlays, and telemetry. Unrestricted dynamic titles risk exposing user PII, execution inputs, credential names, or prompt excerpts.
        2. **ARIA Live Regions & Labels (`BR-05`, `BR-12`):** Audible announcements or verbose `aria-label`s on secret/API-key/credential workflows risk speaking secrets aloud to assistive technologies or shoulder-surfing environments.
        3. **Client-Side WebVTT Caption Blobs (`BR-07`):** Generating `blob:`/`data:text/vtt` tracks from chat transcripts in [ChatMessage.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ChatMessage.jsx#L2233-L2240) and [ViewMessagesDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/ViewMessagesDialog.jsx#L675-L682) holds potentially sensitive chat PII/PHI in memory without specifying `URL.revokeObjectURL()` cleanup, prohibition of `localStorage`/`sessionStorage` caching, or prohibition of sending audio/transcripts to third-party STT APIs.
        4. **Disability-Inference Telemetry (`BR-11`):** Reading `prefers-reduced-motion` or keyboard-navigation mode must never be persisted to backend databases or analytics (sensitive special-category data under GDPR Art. 9).
        5. **CI `axe-core` Violation Dumps (`BR-13`):** `axe-core` violation objects capture raw `nodes[].html` snippets; without synthetic fixtures and value redaction, sensitive DOM content could leak into CI stdout/artifacts.
-   **Required PRD Update:**
    -   Add a dedicated **Data Minimization, Secret Hygiene & Privacy** constraint in Section 6 (cross-referenced from `BR-05`, `BR-07`, `BR-08`, `BR-12`, `BR-13`) enforcing all five safeguards above.

---

## Majors

### M-1. Misleading Synthetic Captions & Hardcoded Locale for Uncaptioned User Audio

-   **PRD Sections:** Section 4 (`BR-07`), Discovery Assumptions
-   **Checklist Areas:** Explainability & User Clarity (#2), Regulatory Readiness
-   **Governance Rationale:**
    -   `BR-07` and Discovery Assumptions propose rendering `<track kind="captions" srcLang="en" label="English captions" default />` backed by a synthetic fallback WebVTT cue for raw user-uploaded audio lacking transcript metadata, to eliminate `jsx-a11y/media-has-caption` disable comments in [ChatMessage.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ChatMessage.jsx#L2235-L2239) and [ViewMessagesDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/ViewMessagesDialog.jsx#L677-L681).
    -   Advertising `"English captions"` when no real captions exist deceives deaf/hard-of-hearing users, hardcodes English (`srcLang="en"`) in a multilingual LLM platform, and distorts SC 1.2.2 compliance.
-   **Required PRD Update:**
    -   Restrict real `<track kind="captions">` cues to genuine transcript/TTS metadata (using detected/app locale or `und` for `srcLang`). When no transcript exists, present a transparent, non-accusatory UI/track disclosure (`"Captions unavailable — no transcript provided"`) and honestly document WCAG SC 1.2.2 as `Partially Supports` in the VPAT for uncaptioned user uploads.

### M-2. Missing End-User Recovery Paths for Keyboard Canvas Deletion & Stalled HITL/Loading Modals

-   **PRD Sections:** Section 4 (`BR-01`, `BR-06`)
-   **Checklist Areas:** False-Positive & Recovery Policy (#5), Segregation of Duties (#4)
-   **Governance Rationale:**
    -   `BR-01` binds `Delete`/`Backspace` to delete selected canvas nodes/edges without requiring undo (`Ctrl+Z`), confirmation, or deterministic post-deletion focus recovery—exposing keyboard/AT users to irreversible workflow loss (WCAG 3.3.4).
    -   Direct inspection of in-scope [NodeExecutionDetails.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentexecutions/NodeExecutionDetails.jsx#L1208-L1268) shows high-risk Human-in-the-Loop (`Proceed`/`Reject`) approval controls plus a modal Loading `<Dialog open={isLoading}>` with no `onClose`, cancel button, or timeout recovery. If an API call stalls, keyboard users hit a **WCAG 2.1.2 Keyboard Trap**. Additionally, `autoFocus` on confirmation/feedback controls must never predispose users to accidentally trigger irreversible `Proceed` or `Delete` actions.
-   **Required PRD Update:**
    -   Update `BR-01` to require an idempotent recovery path (undo action or confirmation prompt, polite `role="status"` announcement, and focus transfer to the next logical node or canvas toolbar) for keyboard deletions.
    -   Update `BR-06` to mandate safe initial focus (never auto-focusing irreversible approval/delete buttons on `NodeExecutionDetails.jsx` or `ConfirmDialog.jsx`) and timeout/error/cancel recovery on modal loading dialogs so keyboard focus can never be permanently trapped.

### M-3. Missing Non-Accusatory Explainability & `aria-invalid` Binding on Blocked Actions and Validation Errors

-   **PRD Sections:** Section 4 (`BR-01`, `BR-05`, `BR-12`)
-   **Checklist Areas:** Explainability & User Clarity (#2)
-   **Governance Rationale:**
    -   `BR-01` adds a keyboard "Connect output..." workflow constrained to "compatible source and target handles," and `BR-12` adds `role="alert"` for form and flow validation errors, yet the PRD does not require explaining _why_ a connection or form submission was rejected (WCAG 3.3.1 Error Identification & 3.3.3 Error Suggestion) or programmatically binding `aria-invalid="true"` + `aria-describedby`/`aria-errormessage` to invalid inputs.
-   **Required PRD Update:**
    -   Update `BR-01`, `BR-05`, and `BR-12` to require clear, non-accusatory explanations when a keyboard handle connection is disallowed (e.g., incompatible port type or cycle rule) and mandatory `aria-invalid="true"` + `aria-describedby` remediation hints on invalid inputs and flow validation items.

### M-4. Ungoverned Legacy `jsx-a11y` Suppressions & Unrecorded Gate #1 Workflow Decision

-   **PRD Sections:** Section 4 (`BR-07`), Discovery Assumptions, Section 5, Section 6
-   **Checklist Areas:** Immutable Audit Trail (#1), Segregation of Duties (#4)
-   **Governance Rationale:**
    -   Section 6 bans _new_ `jsx-a11y/*` suppressions and `BR-07` removes 2 `media-has-caption` disables, leaving 4 existing `jsx-a11y/no-autofocus` suppressions unaccounted for across [SaveChatflowDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/ui-component/dialog/SaveChatflowDialog.jsx#L34), [NodeExecutionDetails.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentexecutions/NodeExecutionDetails.jsx#L1226), [EditNodeDialog.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/EditNodeDialog.jsx#L154), and [CanvasHeader.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/canvas/CanvasHeader.jsx#L475).
    -   Additionally, the Discovery Assumptions flag a high-impact governance choice (keeping [.github/workflows/main.yml](file:///home/runner/work/Flowise/Flowise/.github/workflows/main.yml) frozen vs. unlocking it for a Playwright CI step), but do not require recording the Gate #1 decision with approver identity, UTC ISO-8601 timestamp, and rationale.
-   **Required PRD Update:**
    -   Require auditing all 6 existing `jsx-a11y/*` suppressions (remediating `autoFocus` via accessible ref focus on open or documenting approved rationale) and recording the Gate #1 CI-workflow decision in a formal PRD Decision Log (actor, UTC ISO-8601 timestamp, rationale).

---

## Minors

### m-1. Incorrect File Path Reference for `ValidationPopUp.jsx`

-   **PRD Sections:** Section 1, Section 3, Section 4 (`BR-12`)
-   **Governance Rationale:** The PRD references `packages/ui/src/views/agentflowsv2/ValidationPopUp.jsx`, which does not exist. The actual component lives at [packages/ui/src/views/chatmessage/ValidationPopUp.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/chatmessage/ValidationPopUp.jsx) (imported by [packages/ui/src/views/agentflowsv2/Canvas.jsx](file:///home/runner/work/Flowise/Flowise/packages/ui/src/views/agentflowsv2/Canvas.jsx#L35)). Accurate paths are essential for audit traceability.
-   **Required PRD Update:** Correct all references to `packages/ui/src/views/chatmessage/ValidationPopUp.jsx`.

### m-2. Explicit Coverage of WCAG 1.4.1 (Use of Color) and 1.4.13 (Content on Hover or Focus)

-   **PRD Sections:** Section 4 (`BR-09`, `BR-10`, `BR-12`)
-   **Governance Rationale:** Claiming WCAG 2.1 Level AA conformance requires verifying that status/validation/error indicators do not rely on color alone (`SC 1.4.1`) and that tooltips/popovers (`TooltipWithParser`, `ValidationPopUp`, canvas hover controls) are `Escape`-dismissible, hoverable, and persistent (`SC 1.4.13`).
-   **Required PRD Update:** Add explicit acceptance criteria for `SC 1.4.1` and `SC 1.4.13` under `BR-09`/`BR-10`/`BR-12`.

### m-3. Clarify `@flowiseai/observe` Conformance Scope Boundary in VPAT

-   **PRD Sections:** Section 3, Section 4 (`BR-09`, `BR-14`)
-   **Governance Rationale:** Section 3 modifies `packages/observe/src/core/theme/tokens.ts` for token parity, which could create ambiguity in procurement reviews over whether `@flowiseai/observe` is covered by the VPAT.
-   **Required PRD Update:** Explicitly state in Section 3 and `BR-14` that the VPAT covers `packages/ui` (`flowise-ui`) and `packages/agentflow` (`@flowiseai/agentflow`) only, and that `packages/observe` receives token parity updates without a full accessibility conformance claim in Issue #1.

---

## Open Questions for Gate #1

1. **VPAT Edition & Target Standard:** Should `docs/accessibility/WCAG-2.1-AA-VPAT.md` strictly follow **ITI VPAT 2.4 (WCAG 2.1 Edition)** (marking SC 2.5.7 Dragging Movements as a voluntary WCAG 2.2 enhancement and SC 2.3.3 as Level AAA), or should the project's formal conformance target be upgraded to **WCAG 2.2 Level AA**?
2. **Independent Conformance Approver:** Who is the designated independent **Security & Compliance Reviewer** (separate from implementing engineers) authorized to co-sign VPAT ratings, exception entries, and any `axe-core` false-positive waivers?
3. **CI Authentication Strategy for `cypress-axe`:** Given that existing Cypress E2E specs ([apikey.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/1-apikey/apikey.cy.js), [variables.cy.js](file:///home/runner/work/Flowise/Flowise/packages/server/cypress/e2e/2-variables/variables.cy.js)) are currently commented out pending login support, how should CI Cypress specs authenticate with synthetic non-PII fixtures to audit protected routes without modifying frozen `.github/workflows/main.yml`?
4. **Uncaptioned User Audio Policy:** Confirm that raw user-uploaded audio lacking server transcript metadata will display a transparent _"Captions unavailable"_ disclosure and be documented as **`Partially Supports`** under WCAG SC 1.2.2 in the VPAT rather than emitting synthetic `"English captions"` tracks.
5. **Enterprise Surface Boundary in VPAT:** Since `packages/server/src/enterprise/**` and `extensions/**` are frozen/out-of-scope, confirm that the VPAT will explicitly exclude Enterprise-only SSO/RBAC/licensing/billing UI workflows until a separate commercial-surface accessibility audit is completed.
