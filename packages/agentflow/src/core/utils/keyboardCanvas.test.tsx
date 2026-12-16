import {
    canExecuteCanvasKeyboardMutation,
    computeArrowNudgeDelta,
    computeStaggeredPosition,
    isEditableOrOverlayTarget
} from './keyboardCanvas'

describe('keyboardCanvas utilities', () => {
    describe('isEditableOrOverlayTarget', () => {
        it('returns false for null or non-element targets', () => {
            expect(isEditableOrOverlayTarget(null)).toBe(false)
            expect(isEditableOrOverlayTarget({} as EventTarget)).toBe(false)
        })

        it('detects form inputs, textareas, selects, contenteditable, editors, dialogs, and menus', () => {
            const tags = ['input', 'textarea', 'select']
            for (const tag of tags) {
                const el = document.createElement(tag)
                expect(isEditableOrOverlayTarget(el)).toBe(true)
            }

            const ce = document.createElement('div')
            ce.setAttribute('contenteditable', 'true')
            expect(isEditableOrOverlayTarget(ce)).toBe(true)

            const cm = document.createElement('div')
            cm.className = 'cm-content'
            const cmChild = document.createElement('span')
            cm.appendChild(cmChild)
            expect(isEditableOrOverlayTarget(cmChild)).toBe(true)

            const prose = document.createElement('div')
            prose.className = 'ProseMirror'
            expect(isEditableOrOverlayTarget(prose)).toBe(true)

            const dialog = document.createElement('div')
            dialog.setAttribute('role', 'dialog')
            const btnInsideDialog = document.createElement('button')
            dialog.appendChild(btnInsideDialog)
            expect(isEditableOrOverlayTarget(btnInsideDialog)).toBe(true)

            const alertDialog = document.createElement('div')
            alertDialog.setAttribute('role', 'alertdialog')
            expect(isEditableOrOverlayTarget(alertDialog)).toBe(true)

            const menu = document.createElement('div')
            menu.setAttribute('role', 'menu')
            expect(isEditableOrOverlayTarget(menu)).toBe(true)
        })

        it('returns true when element.isContentEditable is true', () => {
            const el = document.createElement('div')
            Object.defineProperty(el, 'isContentEditable', { value: true })
            expect(isEditableOrOverlayTarget(el)).toBe(true)
        })

        it('returns false for normal canvas node containers', () => {
            const nodeEl = document.createElement('div')
            nodeEl.setAttribute('data-node-id', 'node_1')
            expect(isEditableOrOverlayTarget(nodeEl)).toBe(false)
        })
    })

    describe('canExecuteCanvasKeyboardMutation', () => {
        let container: HTMLDivElement
        let nodeEl: HTMLDivElement

        beforeEach(() => {
            container = document.createElement('div')
            nodeEl = document.createElement('div')
            container.appendChild(nodeEl)
            document.body.appendChild(container)
        })

        afterEach(() => {
            container.remove()
        })

        it('allows valid non-repeating Delete and ArrowRight on canvas node inside container', () => {
            expect(
                canExecuteCanvasKeyboardMutation({
                    readOnly: false,
                    key: 'Delete',
                    repeat: false,
                    target: nodeEl,
                    container
                })
            ).toBe(true)

            expect(
                canExecuteCanvasKeyboardMutation({
                    key: 'ArrowRight',
                    repeat: true,
                    target: nodeEl,
                    container
                })
            ).toBe(true)
        })

        it('denies mutations in readOnly mode', () => {
            expect(
                canExecuteCanvasKeyboardMutation({
                    readOnly: true,
                    key: 'Delete',
                    repeat: false,
                    target: nodeEl,
                    container
                })
            ).toBe(false)
        })

        it('denies Backspace unconditionally', () => {
            expect(
                canExecuteCanvasKeyboardMutation({
                    readOnly: false,
                    key: 'Backspace',
                    repeat: false,
                    target: nodeEl,
                    container
                })
            ).toBe(false)
        })

        it('denies key-repeat for Delete, Enter, and Space', () => {
            for (const key of ['Delete', 'Enter', ' ']) {
                expect(
                    canExecuteCanvasKeyboardMutation({
                        readOnly: false,
                        key,
                        repeat: true,
                        target: nodeEl,
                        container
                    })
                ).toBe(false)
            }
        })

        it('denies when container is missing or target is outside container', () => {
            const outside = document.createElement('div')
            document.body.appendChild(outside)

            expect(
                canExecuteCanvasKeyboardMutation({
                    key: 'Delete',
                    target: nodeEl,
                    container: null
                })
            ).toBe(false)

            expect(
                canExecuteCanvasKeyboardMutation({
                    key: 'Delete',
                    target: outside,
                    container
                })
            ).toBe(false)

            outside.remove()
        })

        it('denies when target is inside an editable or dialog element within the container', () => {
            const input = document.createElement('input')
            container.appendChild(input)
            expect(
                canExecuteCanvasKeyboardMutation({
                    key: 'Delete',
                    target: input,
                    container
                })
            ).toBe(false)
        })
    })

    describe('computeStaggeredPosition', () => {
        it('staggers consecutive positions by 40px wrapping every 6 insertions', () => {
            expect(computeStaggeredPosition({ x: 100, y: 200 }, 0)).toEqual({ x: 100, y: 200 })
            expect(computeStaggeredPosition({ x: 100, y: 200 }, 1)).toEqual({ x: 140, y: 240 })
            expect(computeStaggeredPosition({ x: 100, y: 200 }, 5)).toEqual({ x: 300, y: 400 })
            expect(computeStaggeredPosition({ x: 100, y: 200 }, 6)).toEqual({ x: 100, y: 200 })
            expect(computeStaggeredPosition({ x: 100.4, y: 200.6 }, -1)).toEqual({ x: 100, y: 201 })
        })
    })

    describe('computeArrowNudgeDelta', () => {
        it('computes 16px default and 64px Shift nudges for arrow keys', () => {
            expect(computeArrowNudgeDelta('ArrowUp')).toEqual({ dx: 0, dy: -16 })
            expect(computeArrowNudgeDelta('ArrowDown')).toEqual({ dx: 0, dy: 16 })
            expect(computeArrowNudgeDelta('ArrowLeft')).toEqual({ dx: -16, dy: 0 })
            expect(computeArrowNudgeDelta('ArrowRight')).toEqual({ dx: 16, dy: 0 })

            expect(computeArrowNudgeDelta('ArrowUp', true)).toEqual({ dx: 0, dy: -64 })
            expect(computeArrowNudgeDelta('ArrowDown', true)).toEqual({ dx: 0, dy: 64 })
            expect(computeArrowNudgeDelta('ArrowLeft', true)).toEqual({ dx: -64, dy: 0 })
            expect(computeArrowNudgeDelta('ArrowRight', true)).toEqual({ dx: 64, dy: 0 })
        })

        it('returns null for non-arrow keys', () => {
            expect(computeArrowNudgeDelta('Enter')).toBeNull()
            expect(computeArrowNudgeDelta('Delete')).toBeNull()
        })
    })
})
