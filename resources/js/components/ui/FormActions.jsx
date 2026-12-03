import { useEffect, useRef, useState } from 'react'

import { cn } from '../../lib/cn'
import { strings } from '../../lib/strings'

import { Button } from './Button'

/**
 * The save bar at the end of a form. It sticks to the bottom of the screen while the form runs past it, and gets a
 * line and a blur once it is floating. Without `onSubmit` the main button submits the surrounding `<form>`; `start`
 * sits on the left (a hint, a "last saved" line), `children` go before the buttons.
 */
export function FormActions({ onCancel, cancelLabel = strings.cancel, cancelDisabled, submitLabel = strings.save, submitDisabled, onSubmit, processing = false, start, className, children }) {
    const bar = useRef(null)
    const [stuck, setStuck] = useState(false)

    useEffect(() => {
        const node = bar.current
        if (!node || typeof IntersectionObserver === 'undefined') {
            return undefined
        }

        const observer = new IntersectionObserver(([entry]) => setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top > 0), { rootMargin: '0px 0px -1px 0px', threshold: 1 })
        observer.observe(node)

        return () => observer.disconnect()
    }, [])

    return (
        <div
            ref={bar}
            className={cn(
                'sticky bottom-0 z-10 -mx-3 flex flex-wrap items-center justify-end gap-2 border-t px-3 py-2',
                stuck ? 'border-zinc-200 bg-white/80 shadow-[0_-0.25rem_0.75rem_rgba(22,28,36,0.06)] backdrop-blur' : 'border-transparent',
                className,
            )}
        >
            {start && <div className="mr-auto min-w-0">{start}</div>}
            {children}
            {onCancel && (
                <Button variant="outline" onClick={onCancel} disabled={processing || cancelDisabled}>
                    {cancelLabel}
                </Button>
            )}
            <Button type={onSubmit ? 'button' : 'submit'} onClick={onSubmit} disabled={processing || submitDisabled}>
                {submitLabel}
            </Button>
        </div>
    )
}
