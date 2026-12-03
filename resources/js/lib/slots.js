import { createElement } from 'react'

/**
 * App-supplied parts of the panel shell, registered once through `createTungstenApp({ slots })`:
 *
 * - `banner`: above the topbar, scrolling away with the page (the topbar stays sticky at the top);
 * - `topbarEnd`: in the topbar's right-hand group, after the search and the page's toolbar;
 * - `search`: replaces the global search box (`->globalSearch()`), e.g. an app's own launchpad;
 * - `shellEnd`: after the shell's toasts, outside the page (a floating widget that lives across visits).
 *
 * Each is a component, rendered with `{ panel }` (the shared `panel` prop), or an object of components keyed by panel
 * id with an optional `'*'` fallback. A slot with nothing for the current panel renders nothing. Nothing is
 * registered by default, so the shell looks as it always has.
 */
const SLOT_NAMES = ['banner', 'topbarEnd', 'search', 'shellEnd']

let registered = {}

export function registerSlots(slots = {}) {
    const unknown = Object.keys(slots).filter((name) => !SLOT_NAMES.includes(name))

    if (unknown.length > 0) {
        throw new Error(`Tungsten: unknown layout slot [${unknown.join(', ')}]; the slots are ${SLOT_NAMES.join(', ')}.`)
    }

    registered = { ...registered, ...slots }
}

/** The component registered for `name` on `panelId`, or null. */
export function slotComponent(name, panelId) {
    const slot = registered[name]

    if (!slot) {
        return null
    }

    if (typeof slot === 'function' || slot.$$typeof) {
        return slot
    }

    return slot[panelId] ?? slot['*'] ?? null
}

/** Renders the slot `name` for `panel`, or null when the app registered nothing for it. */
export function renderSlot(name, panel) {
    const component = slotComponent(name, panel?.id)

    return component ? createElement(component, { panel }) : null
}
