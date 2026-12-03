import { Link, usePage } from '@inertiajs/react'
import { ChevronDown, CircleHelp, PanelLeft } from 'lucide-react'

import { cn } from '../../lib/cn'
import { renderSlot } from '../../lib/slots'

import { opensInPanel, useHelpPanel } from './helpContext'
import { Avatar } from './Avatar'
import { GlobalSearch } from './GlobalSearch'
import { NotificationBell } from './NotificationBell'
import { PanelSwitcher } from './PanelSwitcher'
import { strings } from '../../lib/strings'
import { linkProps, urlOf } from '../../lib/href'

function Breadcrumbs({ items }) {
    if (!items || items.length === 0) {
        return null
    }

    return (
        <nav className="hidden min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-zinc-400 md:flex">
            {items.map((item, index) => (
                <span key={item.label} className={cn('min-w-0 items-center gap-1.5', index === items.length - 1 ? 'flex' : 'hidden shrink-0 xl:flex')}>
                    {index > 0 && <span className="hidden text-zinc-300 xl:inline">/</span>}
                    {item.url ? (
                        <Link href={urlOf(item.url)} prefetch className="truncate hover:text-zinc-700">
                            {item.label}
                        </Link>
                    ) : (
                        <span className={cn('truncate', index === items.length - 1 && 'text-zinc-700')} title={item.label}>{item.label}</span>
                    )}
                </span>
            ))}
        </nav>
    )
}

function UserMenu({ user }) {
    return (
        <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-topbar-hover">
                <Avatar person={{ avatar: user.avatar, name: user.name }} className="size-6 text-xs" />
                <ChevronDown className="hidden size-3.5 text-zinc-400 md:block" />
            </summary>
            <div className="absolute right-0 z-40 mt-1 w-52 group-open:animate-panel-drop overflow-hidden rounded-md border border-zinc-200 bg-white shadow-lg">
                <div className="border-b border-zinc-100 px-3 py-2">
                    <p className="truncate text-[0.8125rem] font-medium text-zinc-900">{user.name}</p>
                    <p className="truncate text-xs text-zinc-400">{user.email}</p>
                </div>
                {user.profileUrl && (
                    <Link href={urlOf(user.profileUrl)} className="block w-full px-3 py-2 text-left text-[0.8125rem] text-zinc-700 hover:bg-zinc-50">
                        {strings.profile}
                    </Link>
                )}
                {user.logoutUrl && (
                    <Link {...linkProps(user.logoutUrl, 'post')} as="button" className="block w-full px-3 py-2 text-left text-[0.8125rem] text-zinc-700 hover:bg-zinc-50">
                        {strings.signOut}
                    </Link>
                )}
            </div>
        </details>
    )
}

function HelpButton({ url }) {
    const help = useHelpPanel()

    if (!url) {
        return null
    }

    function onClick(event) {
        if (help && opensInPanel(event)) {
            event.preventDefault()
            help.togglePage()
        }
    }

    return (
        <a
            href={urlOf(url)}
            target="_blank"
            rel="noopener"
            onClick={onClick}
            aria-label={strings.helpForPage}
            className={cn('rounded p-1 text-zinc-500 hover:bg-topbar-hover hover:text-zinc-800', help?.isOpen && 'bg-topbar-hover text-zinc-900')}
        >
            <CircleHelp className="size-4" />
        </a>
    )
}

/**
 * `search` replaces the global search box (shown when the panel has `globalSearch()`), as does an app's `search` slot;
 * `toolbar` holds a page's own topbar controls, followed by the app's `topbarEnd` slot.
 */
export function Topbar({ sidebarClosed, onToggleSidebar, toolbar, search }) {
    const { auth, panel, breadcrumbs } = usePage().props

    if (!panel) {
        return null
    }


    return (
        <header className="panel-topbar sticky top-0 z-20 flex h-10 items-center justify-between gap-2 border-b border-topbar-line bg-topbar px-2 md:gap-3 md:px-3">
            <div className="flex min-w-0 items-center gap-2">
                {onToggleSidebar && (
                    <button type="button" onClick={onToggleSidebar} className="rounded p-1 text-zinc-500 hover:bg-topbar-hover" aria-label={strings.toggleSidebar}>
                        <PanelLeft className="size-4" />
                    </button>
                )}
                <div className={cn(!sidebarClosed && 'md:hidden')}>
                    <PanelSwitcher compact />
                </div>
                <Breadcrumbs items={breadcrumbs} />
            </div>
            <div className="flex shrink-0 items-center gap-1 md:gap-2">
                {search ?? renderSlot('search', panel) ?? (panel.search && <GlobalSearch url={panel.search} />)}
                {toolbar}
                {renderSlot('topbarEnd', panel)}
                {panel.notifications && <NotificationBell {...panel.notifications} user={auth?.user?.id} />}
                <HelpButton url={panel.help} />
                {auth?.user && <UserMenu user={{ ...auth.user, logoutUrl: auth.logoutUrl, profileUrl: auth.profileUrl }} />}
            </div>
        </header>
    )
}
