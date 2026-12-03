import { usePage } from '@inertiajs/react'
import { ArrowUpRight, Check, ChevronsUpDown } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { cn } from '../../lib/cn'

import { BrandLabel } from './EnvLine'
import { PanelChip } from './PanelChip'
import { Badge } from '../ui/Badge'
import { Icon } from '../ui/Icon'
import { urlOf } from '../../lib/href'

function useCloseOnOutside(details) {
    useEffect(() => {
        function close(event) {
            const element = details.current

            if (element?.open && (event.type === 'keydown' ? event.key === 'Escape' : !element.contains(event.target))) {
                element.open = false
            }
        }

        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', close)

        return () => {
            document.removeEventListener('mousedown', close)
            document.removeEventListener('keydown', close)
        }
    }, [details])
}

function ReplacementButton({ entry }) {
    return (
        <a
            href={urlOf(entry.url)}
            title={`${entry.label} — ${entry.description}`}
            className={cn('mr-1 shrink-0 self-center rounded-md p-0.5 hover:bg-zinc-100', entry.current && 'ring-2 ring-brand-600 ring-offset-1')}
        >
            <PanelChip entry={entry} />
        </a>
    )
}

function PanelRow({ entry, replacements }) {
    return (
        <div className={cn('flex items-stretch rounded-md hover:bg-zinc-50', entry.current && 'bg-brand-50 hover:bg-brand-50')}>
            <a href={urlOf(entry.url)} {...(entry.external ? { target: '_blank', rel: 'noopener' } : {})} className="flex min-w-0 flex-1 items-start gap-2.5 px-2.5 py-2">
                <PanelChip entry={entry} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-[0.8125rem] font-medium text-zinc-900">
                        <span className="truncate">{entry.label}</span>
                        {entry.current && <Check className="size-3.5 text-brand-600" />}
                        {entry.external && <ArrowUpRight className="size-3 shrink-0 text-zinc-400" aria-hidden />}
                    </span>
                    <span className="line-clamp-2 text-[0.6875rem] leading-snug text-zinc-500">{entry.description}</span>
                </span>
            </a>
            {replacements.map((replacement) => (
                <ReplacementButton key={replacement.id} entry={replacement} />
            ))}
        </div>
    )
}

const COLUMN_WIDTHS = ['w-72', 'w-72', 'w-72 sm:w-[30rem]', 'w-72 sm:w-[30rem] lg:w-[44rem]']

function rowsOf(entries, panels) {
    return entries.map((entry) => <PanelRow key={entry.id} entry={entry} replacements={panels.filter((replacement) => replacement.replaces === entry.id)} />)
}

/**
 * The rows that have a `section`, grouped by it in first-seen order; a chip row (`replaces`) never opens a section.
 */
function sectionsOf(panels) {
    const sections = []

    for (const entry of panels.filter((row) => !row.replaces && row.section)) {
        const section = sections.find((candidate) => candidate.label === entry.section)

        section ? section.entries.push(entry) : sections.push({ label: entry.section, entries: [entry] })
    }

    return sections
}

/**
 * No sections: one list, with a divider after each row marked `divider_after`.
 */
function PanelList({ panels }) {
    return panels
        .filter((entry) => !entry.replaces)
        .map((entry) => (
            <div key={entry.id}>
                <PanelRow entry={entry} replacements={panels.filter((replacement) => replacement.replaces === entry.id)} />
                {entry.divider_after && <div className="my-1 border-t border-zinc-100" />}
            </div>
        ))
}

/**
 * One titled column per section, up to three side by side; they stack on a narrow screen. Rows without a section
 * follow under the columns.
 */
function SectionColumns({ sections, panels }) {
    const loose = panels.filter((entry) => !entry.replaces && !entry.section)

    return (
        <>
            <div className={cn('grid grid-cols-1 gap-x-2 gap-y-1', sections.length > 1 && 'sm:grid-cols-2', sections.length > 2 && 'lg:grid-cols-3')}>
                {sections.map((section) => (
                    <section key={section.label} className="min-w-0">
                        <h3 className="px-2.5 pt-1 pb-1.5 text-[0.6875rem] font-semibold tracking-wide text-zinc-400">{section.label}</h3>
                        {rowsOf(section.entries, panels)}
                    </section>
                ))}
            </div>
            {loose.length > 0 && <div className="mt-1 border-t border-zinc-100 pt-1">{rowsOf(loose, panels)}</div>}
        </>
    )
}

/**
 * App-wide links under the panel rows (`PanelRegistry::link()`), two to a row; they always open a new tab.
 */
function FooterLinks({ links }) {
    return (
        <div className="mt-1 grid grid-cols-2 gap-1 border-t border-zinc-100 pt-1">
            {links.map((link) => (
                <a key={`${link.label}-${link.url}`} href={urlOf(link.url)} target="_blank" rel="noopener" className="flex min-w-0 items-center gap-1.5 rounded px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50">
                    <span className="grid size-4 shrink-0 place-items-center overflow-hidden rounded text-zinc-500">
                        {link.image ? <img src={link.image} alt="" className="size-full object-contain" /> : <Icon name={link.icon} className="size-3" />}
                    </span>
                    <span className="truncate">{link.label}</span>
                    <ArrowUpRight className="ml-auto size-3 shrink-0 text-zinc-400" />
                </a>
            ))}
        </div>
    )
}

export function PanelSwitcher({ compact = false }) {
    const { panels = [], panel_links: links = [], panel } = usePage().props
    const details = useRef(null)
    const current = panels.find((entry) => entry.current)
    const brand = panel?.brand
    const env = panel?.env ?? null

    const sections = sectionsOf(panels)

    useCloseOnOutside(details)

    if (!current) {
        return null
    }

    return (
        <details ref={details} className={cn('group relative', !compact && 'w-full')}>
            <summary
                className={cn(
                    'flex cursor-pointer list-none items-center gap-2 rounded-md text-[0.8125rem] font-semibold',
                    compact ? 'border border-zinc-200 px-1.5 py-0.5 text-zinc-800 hover:bg-topbar-hover' : 'w-full px-2 py-1.5 text-rail-ink-active hover:bg-rail-hover',
                )}
            >
                <PanelChip entry={brand ? { ...current, icon: brand.icon, logo: brand.logo } : current} className={compact ? 'size-5 text-[0.5625rem]' : undefined} />
                <BrandLabel label={brand?.label ?? current.label} env={compact ? null : env} className={compact ? 'hidden md:inline' : undefined} />
                {brand?.tag && (
                    <span className={cn('shrink-0 rounded px-1 text-[0.625rem] leading-4 font-semibold', compact ? 'hidden bg-zinc-100 text-zinc-500 md:inline' : 'bg-rail-active text-rail-muted')}>{brand.tag}</span>
                )}
                {compact && env && <Badge tone={env.tone}>{env.label}</Badge>}
                <ChevronsUpDown className={cn('ml-auto size-3.5 shrink-0', compact ? 'hidden text-zinc-400 md:block' : 'text-rail-muted')} />
            </summary>
            <div
                className={cn(
                    'absolute left-0 z-50 mt-1 max-h-[calc(100vh-5rem)] max-w-[calc(100vw-1.5rem)] overflow-y-auto group-open:animate-panel-drop rounded-lg border border-zinc-200 bg-white p-2 shadow-lg',
                    COLUMN_WIDTHS[Math.min(sections.length, 3)],
                )}
            >
                {sections.length > 0 ? <SectionColumns sections={sections} panels={panels} /> : <PanelList panels={panels} />}
                {links.length > 0 && <FooterLinks links={links} />}
            </div>
        </details>
    )
}
