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
 * Fail-closed guard matrix for mutating canvas keyboard actions:
 * - Denies if `readOnly` is true
 * - Denies if `key === 'Backspace'` (Delete-only removal prevents accidental deletion)
 * - Denies key-repeat for destructive/confirm keys (`Delete`, `Enter`, ` `)
 * - Denies if target is outside the canvas container
 * - Denies if target is inside an editable control, CodeMirror/TipTap editor, dialog, or menu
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
