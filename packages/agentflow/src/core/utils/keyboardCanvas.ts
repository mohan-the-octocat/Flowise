/**
 * Pure fail-closed keyboard canvas authoring guard & geometry helpers.
 * Framework-agnostic (zero React imports) per @flowiseai/agentflow 4-layer architecture.
 */

export const EDITABLE_OR_OVERLAY_SELECTOR =
    'input, textarea, select, [contenteditable="true"], [contenteditable=""], .cm-content, .ProseMirror, [role="dialog"], [role="alertdialog"], [role="menu"]'

const NON_REPEATABLE_KEYS = new Set(['Delete', 'Enter', ' '])

export interface KeyboardMutationGuardInput {
    readOnly?: boolean
    key: string
    repeat?: boolean
    target: EventTarget | null
    container: HTMLElement | null
}

/**
 * Returns true if the event target is inside an editable field, rich text / code editor,
 * or modal/menu overlay where canvas keyboard shortcuts must never fire.
 */
export function isEditableOrOverlayTarget(target: EventTarget | null): boolean {
    if (!target || typeof (target as HTMLElement).closest !== 'function') {
        return false
    }
    const element = target as HTMLElement
    if (element.isContentEditable) {
        return true
    }
    return Boolean(element.closest(EDITABLE_OR_OVERLAY_SELECTOR))
}

/**
 * Returns true if any visible modal dialog or alertdialog is currently open in the document
 * (including MUI portal dialogs mounted on document.body outside the canvas container).
 */
export function hasOpenModalDialog(doc?: Document | null): boolean {
    const targetDoc = doc || (typeof document !== 'undefined' ? document : null)
    if (!targetDoc || typeof targetDoc.querySelectorAll !== 'function') {
        return false
    }
    const dialogs = targetDoc.querySelectorAll('[role="dialog"], [role="alertdialog"]')
    for (let i = 0; i < dialogs.length; i++) {
        const dialog = dialogs[i] as HTMLElement
        if (dialog.hasAttribute('hidden') || dialog.getAttribute('aria-hidden') === 'true') {
            continue
        }
        if (typeof dialog.closest === 'function' && dialog.closest('[hidden], [aria-hidden="true"], .MuiModal-hidden')) {
            continue
        }
        return true
    }
    return false
}

export interface SaveShortcutGuardInput {
    readOnly?: boolean
    event: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'key' | 'repeat' | 'target'>
    container: HTMLElement | null
    doc?: Document | null
}

/**
 * Fail-closed guard for Cmd/Ctrl+S canvas save shortcut:
 * - Denies in readOnly mode or on key-repeat
 * - Denies if any modal dialog/alertdialog is open or target is editable/overlay
 * - Denies if target is outside container (while still supporting document-level dispatch
 *   when no specific external/editable element holds focus and only one editor is mounted)
 */
export function canExecuteCanvasSaveShortcut({ readOnly = false, event, container, doc }: SaveShortcutGuardInput): boolean {
    if (readOnly || !container) {
        return false
    }
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') {
        return false
    }
    const targetDoc = doc || container.ownerDocument || (typeof document !== 'undefined' ? document : null)
    if (event.repeat || hasOpenModalDialog(targetDoc) || isEditableOrOverlayTarget(event.target)) {
        return false
    }

    const target = event.target
    const isDocumentLevelTarget =
        Boolean(targetDoc) && (target === targetDoc || target === targetDoc?.body || target === targetDoc?.documentElement)

    if (isDocumentLevelTarget && targetDoc) {
        const activeEl = targetDoc.activeElement
        const hasSpecificActiveElement =
            activeEl instanceof Element && activeEl !== targetDoc.body && activeEl !== targetDoc.documentElement

        if (hasSpecificActiveElement) {
            return !isEditableOrOverlayTarget(activeEl) && container.contains(activeEl)
        }
        return targetDoc.querySelectorAll('.agentflow-container').length <= 1
    }

    return target instanceof Node && container.contains(target)
}

/**
 * Fail-closed guard matrix for mutating canvas keyboard actions:
 * - Denies if `readOnly` is true
 * - Denies if `key === 'Backspace'` (Delete-only removal prevents accidental deletion)
 * - Denies key-repeat for destructive/confirm keys (`Delete`, `Enter`, ` `)
 * - Denies if target is outside the canvas container
 * - Denies if target is inside an editable control, CodeMirror/TipTap editor, dialog, or menu
 * - Denies if any modal dialog or alertdialog is open in the document (including portals)
 */
export function canExecuteCanvasKeyboardMutation({
    readOnly = false,
    key,
    repeat = false,
    target,
    container
}: KeyboardMutationGuardInput): boolean {
    if (readOnly) {
        return false
    }
    if (key === 'Backspace') {
        return false
    }
    if (repeat && NON_REPEATABLE_KEYS.has(key)) {
        return false
    }
    if (!container || !target || !(target instanceof Node) || !container.contains(target)) {
        return false
    }
    if (isEditableOrOverlayTarget(target)) {
        return false
    }
    if (hasOpenModalDialog(container.ownerDocument)) {
        return false
    }
    return true
}

/**
 * Computes a staggered flow-coordinate position near the viewport center so consecutive
 * keyboard node insertions remain visibly separated.
 */
export function computeStaggeredPosition(center: { x: number; y: number }, insertionCount: number): { x: number; y: number } {
    const offset = (Math.max(0, insertionCount) % 6) * 40
    return {
        x: Math.round(center.x + offset),
        y: Math.round(center.y + offset)
    }
}

/**
 * Computes arrow-key nudge delta in flow coordinates (16px normal, 64px with Shift).
 */
export function computeArrowNudgeDelta(key: string, shiftKey = false): { dx: number; dy: number } | null {
    const step = shiftKey ? 64 : 16
    switch (key) {
        case 'ArrowUp':
            return { dx: 0, dy: -step }
        case 'ArrowDown':
            return { dx: 0, dy: step }
        case 'ArrowLeft':
            return { dx: -step, dy: 0 }
        case 'ArrowRight':
            return { dx: step, dy: 0 }
        default:
            return null
    }
}
