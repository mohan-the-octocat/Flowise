/**
 * Fail-closed keyboard authoring utilities for ReactFlow canvases in packages/ui
 * (Chatflows v1, Agentflows v2, and read-only Marketplace previews).
 */

export const ARROW_NUDGE_STEP = 16
export const ARROW_NUDGE_SHIFT_STEP = 64
export const NUDGE_COMMIT_DEBOUNCE_MS = 250
export const INSERT_STAGGER_STEP = 40
export const INSERT_STAGGER_MODULO = 6

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

export const isEditableTarget = (target) => {
    if (!target || typeof target !== 'object') {
        return false
    }

    const tagName = typeof target.tagName === 'string' ? target.tagName.toUpperCase() : ''
    if (EDITABLE_TAGS.has(tagName)) {
        return true
    }

    if (target.isContentEditable === true) {
        return true
    }

    if (typeof target.closest === 'function') {
        if (
            target.closest(
                'input, textarea, select, [contenteditable="true"], [contenteditable=""], .cm-content, .ProseMirror, [role="dialog"], [role="alertdialog"], [role="menu"]'
            )
        ) {
            return true
        }
    }

    return false
}

export const hasOpenModalDialog = (doc) => {
    const targetDoc = doc || (typeof document !== 'undefined' ? document : null)
    if (!targetDoc || typeof targetDoc.querySelector !== 'function') {
        return false
    }
    return Boolean(targetDoc.querySelector('[role="dialog"], [role="alertdialog"]'))
}

/**
 * Fail-closed guard matrix (BR-07 / BLK-05 / MAJ-01 / MAJ-06).
 * Every mutating keyboard canvas operation MUST pass this check first.
 */
export const canExecuteCanvasKeyboardMutation = ({
    readOnly = false,
    isMarketplace = false,
    hasPermission = true,
    event = null,
    containerRef = null,
    rejectRepeat = false,
    allowInsideDialog = false
} = {}) => {
    if (readOnly === true || isMarketplace === true) {
        return false
    }

    if (hasPermission !== true) {
        return false
    }

    if (rejectRepeat && event?.repeat === true) {
        return false
    }

    if (event?.target) {
        if (containerRef?.current && typeof containerRef.current.contains === 'function') {
            if (!containerRef.current.contains(event.target)) {
                return false
            }
        }

        if (!allowInsideDialog && isEditableTarget(event.target)) {
            return false
        }
    }

    if (!allowInsideDialog && hasOpenModalDialog()) {
        return false
    }

    return true
}

export const getArrowNudgeDelta = (key, shiftKey = false) => {
    const step = shiftKey ? ARROW_NUDGE_SHIFT_STEP : ARROW_NUDGE_STEP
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

export const computeStaggeredInsertPosition = (reactFlowInstance, containerEl, insertionCount = 0) => {
    const stagger = (Math.max(0, insertionCount) % INSERT_STAGGER_MODULO) * INSERT_STAGGER_STEP
    const rect = containerEl && typeof containerEl.getBoundingClientRect === 'function' ? containerEl.getBoundingClientRect() : null
    const centerX = rect ? rect.width / 2 : 400
    const centerY = rect ? rect.height / 2 : 260

    if (reactFlowInstance && typeof reactFlowInstance.project === 'function') {
        const projected = reactFlowInstance.project({ x: centerX, y: centerY })
        return {
            x: Math.round((projected?.x ?? 200) + stagger),
            y: Math.round((projected?.y ?? 150) + stagger)
        }
    }

    if (reactFlowInstance && typeof reactFlowInstance.screenToFlowPosition === 'function') {
        const projected = reactFlowInstance.screenToFlowPosition({
            x: (rect?.left ?? 0) + centerX,
            y: (rect?.top ?? 0) + centerY
        })
        return {
            x: Math.round((projected?.x ?? 200) + stagger),
            y: Math.round((projected?.y ?? 150) + stagger)
        }
    }

    return {
        x: 200 + stagger,
        y: 150 + stagger
    }
}

/**
 * Trailing debounce controller for arrow-key nudging (MAJ-06).
 * Flushes immediately on keyup/blur and clears safely on unmount.
 */
export const createDebouncedNudgeCommit = (onCommit, delayMs = NUDGE_COMMIT_DEBOUNCE_MS) => {
    let timerId = null
    let pendingPayload = null
    let hasPending = false

    const flush = () => {
        if (timerId !== null) {
            clearTimeout(timerId)
            timerId = null
        }
        if (hasPending) {
            const payload = pendingPayload
            pendingPayload = null
            hasPending = false
            onCommit(payload)
        }
    }

    const schedule = (payload) => {
        pendingPayload = payload
        hasPending = true
        if (timerId !== null) {
            clearTimeout(timerId)
        }
        timerId = setTimeout(() => {
            flush()
        }, delayMs)
    }

    const cancel = () => {
        if (timerId !== null) {
            clearTimeout(timerId)
            timerId = null
        }
        pendingPayload = null
        hasPending = false
    }

    return { schedule, flush, cancel }
}

export const extractNodeOutputHandles = (node, isAgentflowV2 = false) => {
    if (!node || !node.data) return []

    const anchors = Array.isArray(node.data.outputAnchors) ? node.data.outputAnchors : []
    const handles = []

    for (const anchor of anchors) {
        if (!anchor) continue
        if (anchor.type === 'options' && Array.isArray(anchor.options)) {
            for (const option of anchor.options) {
                if (option?.id) {
                    handles.push({
                        id: option.id,
                        label: option.label || option.name || option.id
                    })
                }
            }
        } else if (anchor.id) {
            handles.push({
                id: anchor.id,
                label: anchor.label || anchor.name || anchor.id
            })
        }
    }

    if (handles.length === 0 && isAgentflowV2 && node.data.name !== 'stickyNoteAgentflow') {
        handles.push({
            id: `${node.id}-output-0`,
            label: 'Output'
        })
    }

    return handles
}

export const extractNodeInputHandles = (node, isAgentflowV2 = false) => {
    if (!node || !node.data) return []

    if (isAgentflowV2) {
        if (node.data.hideInput || node.data.name === 'stickyNoteAgentflow') {
            return []
        }
        return [
            {
                id: node.id,
                label: 'Input'
            }
        ]
    }

    const anchors = Array.isArray(node.data.inputAnchors) ? node.data.inputAnchors : []
    return anchors
        .filter((anchor) => anchor && anchor.id)
        .map((anchor) => ({
            id: anchor.id,
            label: anchor.label || anchor.name || anchor.id
        }))
}
