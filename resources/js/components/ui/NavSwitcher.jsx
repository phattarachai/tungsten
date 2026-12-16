import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { cn } from '../../lib/cn'

import { Badge } from './Badge'
import { Icon } from './Icon'
import { NavList } from './NavList'

export function groupItems(items) {
    return items.reduce((groups, { group, ...item }) => {
        const last = groups.at(-1)

        if (last && last.key === (group?.key ?? null)) {
            last.items.push(item)

            return groups
        }

        return [...groups, { key: group?.key ?? null, label: group?.label, icon: group?.icon, items: [item] }]
    }, [])
}

function currentOf(groups) {
    const all = groups.flatMap((group) => group.items.map((item) => ({ item, group })))

    return all.find(({ item }) => item.active && !item.onSelect) ?? all.find(({ item }) => item.active) ?? all[0]
}

/**
 * The phone form of a side nav: one button naming the current item that opens the whole list. `GroupedNav` shows it
 * below `lg` on its own.
 */
export function NavSwitcher({ items, linkProps, title, className }) {
    const [open, setOpen] = useState(false)
    const root = useRef(null)
    const groups = groupItems(items)
    const current = currentOf(groups)

    useEffect(() => {
        if (!open) {
            return undefined
        }

        function close(event) {
            if (event.type === 'keydown' ? event.key === 'Escape' : !root.current?.contains(event.target)) {
                setOpen(false)
            }
        }

        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', close)

        return () => {
            document.removeEventListener('mousedown', close)
            document.removeEventListener('keydown', close)
        }
    }, [open])

    if (!current) {
        return null
    }

    const heading = current.group.label ?? title

    return (
        <div ref={root} className={cn('relative', className)}>
            <button
                type="button"
                onClick={() => setOpen((previous) => !previous)}
                aria-expanded={open}
                className="flex w-full items-center gap-1.5 rounded border border-zinc-200 bg-white px-3 py-2 text-left text-[0.8125rem] hover:bg-zinc-50"
            >
                {current.group.icon && <Icon name={current.group.icon} className="size-3.5 shrink-0 text-zinc-400" />}
                {heading && <span className="shrink-0 text-zinc-500">{heading}</span>}
                {heading && <span className="shrink-0 text-zinc-300">›</span>}
                <span className="min-w-0 truncate font-semibold text-zinc-900">{current.item.label}</span>
                {current.item.meta && <span className="shrink-0 text-[0.6875rem] text-zinc-400">{current.item.meta}</span>}
                {current.item.badge && (
                    <Badge tone={current.item.badge.tone} className="shrink-0">
                        {current.item.badge.label}
                    </Badge>
                )}
                <ChevronDown className={cn('ml-auto size-4 shrink-0 text-zinc-400 transition-transform', open && 'rotate-180')} />
            </button>
            {open && (
                <div
                    className="panel-scroll absolute inset-x-0 top-full z-30 mt-1 max-h-[70vh] animate-panel-drop overflow-y-auto rounded-md border border-zinc-200 bg-white shadow-lg"
                    onClick={(event) => event.target.closest('a, button') && setOpen(false)}
                >
                    {groups.map((group) => (
                        <div key={group.key ?? 'items'} className="border-b border-zinc-100 last:border-0">
                            {group.label && (
                                <div className="flex items-center gap-1.5 px-3 pt-2 pb-0.5 text-[0.6875rem] font-semibold text-zinc-500">
                                    {group.icon && <Icon name={group.icon} className="size-3.5 text-zinc-400" />}
                                    {group.label}
                                </div>
                            )}
                            <NavList items={group.items} linkProps={linkProps} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
