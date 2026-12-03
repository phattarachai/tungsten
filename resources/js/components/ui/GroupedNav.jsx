import { cn } from '../../lib/cn'

import { Icon } from './Icon'
import { NavList } from './NavList'
import { groupItems, NavSwitcher } from './NavSwitcher'

export function GroupedNav({ items, linkProps, className }) {
    return (
        <>
            <NavSwitcher items={items} linkProps={linkProps} className={cn('lg:hidden', className)} />
            <div className={cn('panel-scroll hidden space-y-2 lg:sticky lg:top-13 lg:block lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto', className)}>
                {groupItems(items).map((group) => (
                    <div key={group.key ?? 'items'} className="rounded border border-zinc-200 bg-white">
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
        </>
    )
}
