import { useEffect, useLayoutEffect } from 'react'

const CONTROL_COLUMNS = ['__select', '__actions', '__reorder']

/** The column a row's link and key action land on: the `primary` one, else the first that isn't a control column. */
export function keyColumnIndex(columns) {
    const primary = columns.findIndex((column) => column.primary)

    return primary >= 0 ? primary : columns.findIndex((column) => !CONTROL_COLUMNS.includes(column.key))
}

/** Marks each column's pin: `always` for a `sticky` one, `narrow` (phones) for the key column and the controls before it. */
export function pinColumns(columns) {
    const keyIndex = keyColumnIndex(columns)

    return columns.map((column, index) => {
        const narrow = index === keyIndex || (['__select', '__reorder'].includes(column.key) && index < keyIndex)

        return { ...column, pin: column.sticky ? 'always' : narrow ? 'narrow' : null, pinIndex: index, pinEdge: index === keyIndex && !column.sticky }
    })
}

export function pinStyle(column) {
    return column.pin ? { '--pin': `var(--dt-pin-${column.pinIndex}, 0px)` } : undefined
}

function measurePins(table, columns) {
    const cells = table?.tHead?.rows[0]?.cells

    if (!cells) {
        return
    }

    let offset = 0

    columns.forEach((column, index) => {
        if (!column.pin) {
            return
        }

        table.style.setProperty(`--dt-pin-${index}`, `${offset}px`)
        offset += cells[index]?.getBoundingClientRect().width ?? 0
    })
}

/** Keeps each pinned column's left offset (`--dt-pin-<index>` on the table) in step with the widths before it, on every render and resize. */
export function useColumnPins(table, columns) {
    useLayoutEffect(() => measurePins(table.current, columns))

    useEffect(() => {
        const remeasure = () => measurePins(table.current, columns)
        window.addEventListener('resize', remeasure)

        return () => window.removeEventListener('resize', remeasure)
    })
}
