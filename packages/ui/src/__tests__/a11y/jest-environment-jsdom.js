/**
 * Custom Jest environment for jsdom accessibility tests.
 * Prevents optional native `canvas` module loading failures in CI environments.
 */

const Module = require('module')
const originalRequire = Module.prototype.require

Module.prototype.require = function (id) {
    if (id === 'canvas') {
        return {
            createCanvas: () => ({
                getContext: () => ({}),
                toBuffer: () => Buffer.from(''),
                toDataURL: () => ''
            }),
            createImageData: () => ({ data: [] }),
            loadImage: () => Promise.resolve({}),
            Image: class Image {
                constructor() {
                    this.src = ''
                    this.width = 0
                    this.height = 0
                    this.onload = null
                    this.onerror = null
                    this.naturalWidth = 0
                    this.naturalHeight = 0
                }
            }
        }
    }
    return originalRequire.apply(this, arguments)
}

const { TextEncoder, TextDecoder } = require('util')
const JSDOMEnvironment = require('jest-environment-jsdom').default

class CustomJSDOMEnvironment extends JSDOMEnvironment {
    constructor(config, context) {
        super(config, context)
        if (!this.global.TextEncoder) {
            this.global.TextEncoder = TextEncoder
        }
        if (!this.global.TextDecoder) {
            this.global.TextDecoder = TextDecoder
        }
    }
}

module.exports = CustomJSDOMEnvironment
