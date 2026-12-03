// Kit components checked in a DOM (jsdom) under Node: `npm run unit` runs it after unit-check.js, with
// dom-setup.js loaded first (`node --import`) so React sees a browser.
import assert from 'node:assert/strict'
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { Avatar, Chart, Checkbox, Combobox, CopyButton, DataTable, DatePicker, Launchpad, NotificationBell, NotificationPreferences, PickerDialog, Sortable, DateRangePicker, Facts, FormDialog, Input, PasswordInput, RadioGroup, Select, Textarea, getJson, postJson, SearchInput, sendJson, StatsStrip, Thumb, Zoomable } from '@tungsten'
import { FlashToastFor } from '@tungsten/components/panel/FlashToast'
import { PageWidthContext } from '@tungsten/lib/pageWidth'
import { AvatarField } from '@tungsten/pages/auth/Profile'
import { sameUrl } from '@tungsten/lib/launchpadStore'
import { useCollapsedGroups } from '@tungsten/lib/useCollapsedGroups'
import { RichText, RichTextButton } from '@tungsten/rich-text'
import { FormActions, GroupedNav, NavSwitcher } from '@tungsten'
import { Extension } from '@tiptap/react'

function mount(element) {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)

    act(() => root.render(element))

    return { input: host.querySelector('input'), render: (next) => act(() => root.render(next)), unmount: () => act(() => root.unmount()) }
}

function type(input, text) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set

    act(() => {
        setter.call(input, text)
        input.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
}

const checks = {
    'PasswordInput shows and hides the password with a labelled button that never submits the form': () => {
        let submitted = 0
        const host = document.createElement('div')
        document.body.append(host)
        const root = createRoot(host)
        act(() =>
            root.render(
                <form onSubmit={(event) => { event.preventDefault(); submitted++ }}>
                    <PasswordInput id="pw" defaultValue="secret" />
                </form>,
            ),
        )
        const input = host.querySelector('input')
        const button = host.querySelector('button')

        assert.equal(input.type, 'password')
        assert.equal(button.type, 'button')
        assert.equal(button.getAttribute('aria-label'), 'แสดงรหัสผ่าน')
        assert.equal(button.getAttribute('aria-controls'), 'pw')

        act(() => button.click())
        assert.equal(input.type, 'text')
        assert.equal(button.getAttribute('aria-label'), 'ซ่อนรหัสผ่าน')
        assert.equal(input.value, 'secret')

        act(() => button.click())
        assert.equal(input.type, 'password')
        assert.equal(submitted, 0)
        act(() => root.unmount())
    },
    'SearchInput follows `value` when it changes from outside (a clear-all), while the box is not focused': () => {
        const box = mount(<SearchInput value="web" onSearch={() => {}} />)
        assert.equal(box.input.value, 'web')

        box.render(<SearchInput value="" onSearch={() => {}} />)
        assert.equal(box.input.value, '')
        box.unmount()
    },

    'SearchInput keeps what the user is typing when `value` changes under a focused box': () => {
        const box = mount(<SearchInput value="" onSearch={() => {}} />)

        act(() => box.input.focus())
        type(box.input, 'webs')
        box.render(<SearchInput value="web" onSearch={() => {}} />)
        assert.equal(box.input.value, 'webs')
        box.unmount()
    },

    'an outside change cancels a pending debounced search': async () => {
        const searched = []
        const box = mount(<SearchInput value="" debounce={20} onSearch={(term) => searched.push(term)} />)

        type(box.input, 'old')
        act(() => box.input.blur())
        box.render(<SearchInput value="" debounce={20} onSearch={(term) => searched.push(term)} />)
        box.render(<SearchInput value="new" debounce={20} onSearch={(term) => searched.push(term)} />)
        await new Promise((resolve) => setTimeout(resolve, 60))

        assert.deepEqual(searched, [])
        assert.equal(box.input.value, 'new')
        box.unmount()
    },
}

const viewer = () => document.querySelector('[role="dialog"]')
const key = (name, extra = {}) => act(() => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, ...extra })))

Object.assign(checks, {
    'Zoomable opens its group full screen: focus on ×, body locked, arrows step, Tab stays inside, Escape restores': () => {
        const images = [
            { src: '/a-thumb.jpg', full: '/a.jpg', alt: 'สลิปโอน' },
            { src: '/b.jpg', alt: 'คูปอง' },
        ]
        const box = mount(
            <Zoomable images={images} index={0}>
                <img src="/a-thumb.jpg" alt="" />
            </Zoomable>,
        )
        const trigger = document.querySelector('button[aria-label="ดูรูป สลิปโอน"]')

        act(() => trigger.focus())
        act(() => trigger.click())

        assert.ok(viewer(), 'the viewer opens')
        assert.equal(viewer().querySelector('img').getAttribute('src'), '/a.jpg', 'shows the full image')
        assert.match(viewer().textContent, /สลิปโอน\s*1 \/ 2/)
        assert.equal(document.body.style.overflow, 'hidden')
        assert.equal(document.activeElement.getAttribute('aria-label'), 'ปิด')

        key('ArrowRight')
        assert.match(viewer().textContent, /คูปอง\s*2 \/ 2/)

        const buttons = [...viewer().querySelectorAll('button')]
        act(() => buttons.at(-1).focus())
        key('Tab')
        assert.equal(document.activeElement, buttons[0], 'Tab wraps to the first control')

        key('Escape')
        assert.equal(viewer(), null)
        assert.equal(document.body.style.overflow, '')
        assert.equal(document.activeElement, trigger, 'focus goes back to the thumbnail')
        box.unmount()
    },

    'a click outside the image closes the viewer, a click on it does not': () => {
        const box = mount(<Thumb src="/p.jpg" alt="สินค้า" zoom />)

        act(() => document.querySelector('button[aria-label="ดูรูป สินค้า"]').click())
        act(() => viewer().querySelector('img').click())
        assert.ok(viewer())

        act(() => viewer().click())
        assert.equal(viewer(), null)
        box.unmount()
    },

    'a Thumb without an image is not zoomable': () => {
        const box = mount(<Thumb src={null} alt="ไม่มีรูป" zoom />)

        assert.equal(document.querySelector('button[aria-label^="ดูรูป"]'), null)
        box.unmount()
    },
})

Object.assign(checks, {
    'Combobox draws an option avatar in the chosen value and the list, the initial when the URL is null': () => {
        const options = [
            { value: 1, label: 'เกศินี วงศ์ใหญ่', avatar: '/avatars/1.jpg' },
            { value: 2, label: 'สมชาย มั่นคง', avatar: null },
            { value: 3, label: 'ไม่มีรูป' },
        ]
        const box = mount(<Combobox options={options} value={1} onChange={() => {}} aria-label="ลูกค้า" />)
        const trigger = document.querySelector('button[aria-label="ลูกค้า"]')

        assert.equal(trigger.querySelector('img')?.getAttribute('src'), '/avatars/1.jpg')

        act(() => trigger.click())
        const rows = [...document.querySelectorAll('[role="option"]')]
        assert.equal(rows[0].querySelector('img')?.getAttribute('src'), '/avatars/1.jpg')
        assert.equal(rows[1].querySelector('img'), null)
        assert.match(rows[1].textContent, /^สสมชาย/, 'initial before the label')
        assert.equal(rows[2].querySelector('.rounded-full'), null, 'no avatar key, no avatar')
        box.unmount()
    },
})

Object.assign(checks, {
    'Avatar falls back to the initial when the photo fails to load, in Combobox options too': () => {
        const box = mount(<Avatar person={{ avatar: '/dead.jpg', name: 'เกศินี' }} />)

        act(() => document.querySelector('img[src="/dead.jpg"]').dispatchEvent(new window.Event('error')))
        assert.equal(document.querySelector('img[src="/dead.jpg"]'), null)
        assert.equal(document.body.textContent.trim(), 'ก')
        box.unmount()

        const combo = mount(<Combobox options={[{ value: 1, label: 'สมชาย', avatar: '/gone.jpg' }]} value={1} onChange={() => {}} aria-label="ลูกค้า" />)
        act(() => document.querySelector('img[src="/gone.jpg"]').dispatchEvent(new window.Event('error')))
        assert.match(document.querySelector('button[aria-label="ลูกค้า"]').textContent, /^สสมชาย/)
        combo.unmount()
    },

    'StatsStrip and Facts: falsy entries skipped, tone colours the value, an empty value is a dash': () => {
        const box = mount(
            <>
                <StatsStrip stats={[{ label: 'คำสั่งซื้อ', value: '12', hint: '30 วัน' }, null, { label: 'ค้างชำระ', value: '3', tone: 'todo' }]} />
                <Facts rows={[{ label: 'เบอร์โทร', value: '081' }, false, { label: 'อีเมล', value: null }]} />
            </>,
        )

        assert.equal(document.querySelectorAll('.\\@container .bg-sheet').length, 2)
        assert.ok([...document.querySelectorAll('.text-tone-todo-ink')].some((element) => element.textContent === '3'))
        assert.deepEqual([...document.querySelectorAll('dt')].map((element) => element.textContent), ['เบอร์โทร', 'อีเมล'])
        assert.equal(document.querySelectorAll('dd')[1].textContent, '—')
        box.unmount()
    },

    'sendJson sends the XSRF cookie and maps a 422 to field errors; getJson / postJson reject with the message': async () => {
        const calls = []
        document.cookie = 'XSRF-TOKEN=abc%3D'
        globalThis.fetch = async (url, init) => {
            calls.push({ url: String(url), init })

            return { ok: false, status: 422, json: async () => ({ message: 'ข้อมูลไม่ถูกต้อง', errors: { phone: ['เบอร์ไม่ถูกต้อง', 'x'] } }) }
        }

        const result = await sendJson('/admin/customers/1', 'PATCH', { phone: '1' })
        assert.equal(calls[0].init.headers['X-XSRF-TOKEN'], 'abc=')
        assert.equal(calls[0].init.body, '{"phone":"1"}')
        assert.deepEqual([result.ok, result.status, result.errors, result.message], [false, 422, { phone: 'เบอร์ไม่ถูกต้อง' }, 'ข้อมูลไม่ถูกต้อง'])

        await getJson('/admin/customers/search', { q: 'สม', empty: '' }).catch((error) => calls.push({ error }))
        assert.equal(calls[1].url, 'http://tungsten.local/admin/customers/search?q=%E0%B8%AA%E0%B8%A1')
        assert.equal(calls[1].init.body, undefined)
        assert.deepEqual([calls[2].error.message, calls[2].error.errors], ['ข้อมูลไม่ถูกต้อง', { phone: 'เบอร์ไม่ถูกต้อง' }])

        globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ id: 7 }) })
        assert.deepEqual(await postJson('/admin/customers', { name: 'ก' }), { id: 7 })
    },
})

Object.assign(checks, {
    'RadioGroup: one named group of native radios, picks by value, skips a disabled option, marks invalid': () => {
        const picked = []
        const options = [
            { value: 1, label: 'ใช้ข้อมูลของลูกค้า A', description: 'ชื่อ เบอร์ อีเมล' },
            { value: 2, label: 'ใช้ข้อมูลของลูกค้า B' },
            { value: 3, label: 'ปิดอยู่', disabled: true },
        ]
        const box = mount(<RadioGroup options={options} value="1" onChange={(value) => picked.push(value)} invalid aria-label="ข้อมูลที่เก็บไว้" />)
        const radios = [...document.querySelectorAll('input[type="radio"]')]

        assert.equal(new Set(radios.map((radio) => radio.name)).size, 1)
        assert.deepEqual(radios.map((radio) => radio.checked), [true, false, false], 'string "1" matches value 1')
        assert.equal(radios[2].disabled, true)
        assert.equal(document.querySelector('[role="radiogroup"]').getAttribute('aria-invalid'), 'true')

        act(() => radios[1].click())
        assert.deepEqual(picked, [2])
        assert.match(document.body.textContent, /ชื่อ เบอร์ อีเมล/)
        box.unmount()
    },

    'Checkbox: reports the new state, shows the mixed state and its error': () => {
        const changes = []
        const box = mount(<Checkbox checked={false} indeterminate onChange={(value) => changes.push(value)} label="ยืนยันการรวมลูกค้า" hint="ย้อนกลับไม่ได้" error="ต้องยืนยันก่อน" />)
        const input = document.querySelector('input[type="checkbox"]')

        assert.equal(input.indeterminate, true)
        assert.equal(input.getAttribute('aria-invalid'), 'true')
        assert.match(document.body.textContent, /ต้องยืนยันก่อน/)

        act(() => document.querySelector('label').click())
        assert.deepEqual(changes, [true])

        box.render(<Checkbox checked onChange={() => {}} label="ยืนยันการรวมลูกค้า" />)
        assert.equal(input.indeterminate, false)
        box.unmount()
    },
})

const classes = (element) => element.className.split(/\s+/)

Object.assign(checks, {
    "a caller's width wins over a field's own w-full; max-w / min-w keep it": () => {
        const box = mount(
            <>
                <Input data-check="input" className="w-64" />
                <Input data-check="capped" className="max-w-xs min-w-0" />
                <Textarea data-check="textarea" className="w-96" />
                <Select data-check="select" className="w-40">
                    <option>ก</option>
                </Select>
                <Select data-check="select-full">
                    <option>ก</option>
                </Select>
                <Combobox options={[]} value="" onChange={() => {}} aria-label="combo" className="w-56" />
                <DatePicker value="" onChange={() => {}} aria-label="date" className="w-48" />
                <DateRangePicker start="" end="" onChange={() => {}} className="w-64" />
            </>,
        )
        const get = (name) => document.querySelector(`[data-check="${name}"]`)

        assert.ok(classes(get('input')).includes('w-64') && !classes(get('input')).includes('w-full'))
        assert.ok(classes(get('capped')).includes('w-full'), 'max-w / min-w bound the default, not replace it')
        assert.ok(!classes(get('textarea')).includes('w-full'))
        assert.ok(!classes(get('select')).includes('w-full') && !classes(get('select').parentElement).includes('w-full'))
        assert.ok(classes(get('select-full')).includes('w-full'), 'the default stays without a caller width')
        assert.ok(!classes(document.querySelector('button[aria-label="combo"]').parentElement).includes('w-full'))

        const frames = [...document.querySelectorAll('span.rounded-md.border')].filter((frame) => classes(frame).includes('relative'))
        assert.ok(frames.length >= 2 && frames.every((frame) => !classes(frame).includes('w-full')), 'date pickers take the caller width')
        box.unmount()
    },
})

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
const pointer = (type, element, extra = {}) =>
    act(() => element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, button: 0, clientX: 5, clientY: 5, ...extra })))

Object.assign(checks, {
    'Sortable: ↑/↓ on a handle moves the row, reports the order and keeps focus on it': async () => {
        const reports = []
        const items = [{ id: 'a', name: 'ร่ม' }, { id: 'b', name: 'แก้ว' }, { id: 'c', name: 'กระเป๋า' }]
        const box = mount(<Sortable items={items} renderItem={(item) => item.name} onReorder={(next) => reports.push(next.map((item) => item.id))} numbered />)
        const handle = document.querySelector('[data-sortable-handle="a"]')

        assert.equal(handle.getAttribute('aria-label'), 'ย้ายลำดับที่ 1')
        act(() => handle.focus())
        act(() => handle.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })))
        await frame()

        assert.deepEqual(reports, [['b', 'a', 'c']])
        assert.deepEqual([...document.querySelectorAll('[data-sortable-row]')].map((row) => row.getAttribute('data-sortable-row')), ['b', 'a', 'c'])
        assert.equal(document.activeElement.getAttribute('data-sortable-handle'), 'a', 'focus stays on the moved row')
        assert.equal(document.activeElement.getAttribute('aria-label'), 'ย้ายลำดับที่ 2')
        box.unmount()
    },

    'Sortable: a pointer drag moves rows live, fades the dragged one and reports once on drop': () => {
        const reports = []
        const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
        const box = mount(<Sortable items={items} renderItem={(item) => item.id} onReorder={(next) => reports.push(next.map((item) => item.id))} />)
        const handle = document.querySelector('[data-sortable-handle="a"]')
        const original = document.elementFromPoint

        document.elementFromPoint = () => document.querySelector('[data-sortable-row="c"]')
        pointer('pointerdown', handle)
        pointer('pointermove', handle)

        assert.deepEqual([...document.querySelectorAll('[data-sortable-row]')].map((row) => row.getAttribute('data-sortable-row')), ['b', 'c', 'a'])
        assert.equal(document.querySelector('[data-sortable-row="a"]').hasAttribute('data-dragging'), true)
        assert.deepEqual(reports, [], 'nothing reported mid-drag')

        pointer('pointerup', handle)
        assert.deepEqual(reports, [['b', 'c', 'a']])
        assert.equal(document.querySelector('[data-dragging]'), null)
        document.elementFromPoint = original
        box.unmount()
    },

    'a drag still drops when the moved row loses the pointer: move and release land elsewhere, not on the handle': () => {
        const reports = []
        const rows = [{ id: 1 }, { id: 2 }, { id: 3 }]
        const box = mount(<DataTable columns={[{ key: 'id', label: '#' }]} rows={rows} reorderable={{ onReorder: (next) => reports.push(next.map((row) => row.id)) }} />)
        const original = document.elementFromPoint
        const row = (id) => document.querySelector(`tbody tr[data-sortable-row="${id}"]`)

        document.elementFromPoint = () => row(3)
        pointer('pointerdown', document.querySelector('[data-sortable-handle="1"]'))
        pointer('pointermove', row(3))
        assert.deepEqual([...document.querySelectorAll('tbody tr')].map((tr) => tr.getAttribute('data-sortable-row')), ['2', '3', '1'], 'moved live: the dragged <tr> was re-inserted')

        pointer('pointerup', document.body)
        assert.deepEqual(reports, [[2, 3, 1]], 'the drop is reported')
        assert.equal(document.querySelector('[data-dragging]'), null, 'and the row no longer fades')
        assert.equal(document.body.style.userSelect, '')

        document.elementFromPoint = () => row(1)
        pointer('pointerdown', document.querySelector('[data-sortable-handle="2"]'))
        pointer('pointermove', row(1))
        pointer('pointercancel', document.body)
        assert.deepEqual([...document.querySelectorAll('tbody tr')].map((tr) => tr.getAttribute('data-sortable-row')), ['1', '2', '3'], 'a cancelled drag puts the rows back')
        assert.equal(reports.length, 1)

        document.elementFromPoint = original
        box.unmount()
    },

    'DataTable reorderable: a handle column, rows reorder by key, sorting off; a wrap column clamps with a tooltip': async () => {
        const reports = []
        const rows = [{ id: 1, title: 'ชุดของขวัญปีใหม่ 2569 พร้อมการ์ดอวยพรและกล่องพรีเมียม' }, { id: 2, title: 'ร่ม' }]
        const columns = [{ key: 'title', label: 'ชื่อ', sortable: true, wrap: 'w-96' }]
        const box = mount(<DataTable columns={columns} rows={rows} reorderable={{ onReorder: (next) => reports.push(next.map((row) => row.id)) }} />)

        assert.equal(document.querySelectorAll('[data-sortable-handle]').length, 2)
        assert.equal(document.querySelector('th button'), null, 'no sort button while reordering')

        const clamp = document.querySelector('td .line-clamp-2')
        assert.ok(clamp.classList.contains('w-96') && clamp.classList.contains('whitespace-normal'))
        assert.equal(clamp.getAttribute('title'), rows[0].title)

        const handle = document.querySelector('[data-sortable-handle="1"]')
        act(() => handle.focus())
        act(() => handle.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })))
        await frame()
        assert.deepEqual(reports, [[2, 1]])
        assert.deepEqual([...document.querySelectorAll('tbody tr')].map((row) => row.getAttribute('data-sortable-row')), ['2', '1'])
        box.unmount()
    },
})

Object.assign(checks, {
    'Launchpad: ⌘K opens it, menus from one letter, records from two, keys, recent and pinned per panel': async () => {
        window.localStorage.clear()
        const asked = []
        const opened = []
        globalThis.fetch = async (url) => {
            asked.push(String(url))

            return {
                ok: true,
                status: 200,
                json: async () => ({ groups: [{ label: 'คำสั่งซื้อ', icon: 'package', results: [{ title: 'SO-1001 คูปองส่วนลด', url: '/admin/orders/1', details: [{ label: 'ลูกค้า', value: 'สมชาย' }], image: null }] }] }),
            }
        }
        window.open = (...args) => opened.push(args)
        const nav = [
            { group: null, items: [{ label: 'หน้าหลัก', icon: 'layout-grid', url: '/admin' }] },
            { group: 'การตลาด', items: [{ label: 'คูปอง', icon: 'ticket', url: '/admin/coupons' }, { label: 'คำสั่งซื้อ (ระบบเดิม)', url: '/legacy/orders', legacy: true, external: true }] },
            { group: 'การขาย', items: [{ label: 'คำสั่งซื้อ', icon: 'shopping-cart', url: '/admin/orders' }] },
        ]
        const box = mount(<Launchpad url="/admin/search" nav={nav} scope="admin" />)
        const trigger = document.querySelector('button[aria-haspopup="dialog"]')
        const dialog = () => document.querySelector('[role="dialog"]')
        const input = () => dialog().querySelector('input')
        const headings = () => [...dialog().querySelectorAll('[role="group"]')].map((group) => group.getAttribute('aria-label'))
        const titles = () => [...dialog().querySelectorAll('[role="option"]')].map((option) => option.querySelector('span.block').textContent)
        const selected = () => [...dialog().querySelectorAll('[role="option"]')].findIndex((option) => option.getAttribute('aria-selected') === 'true')
        const key = (name, extra = {}) => act(() => input().dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, ...extra })))

        act(() => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })))
        assert.ok(dialog(), '⌘K opens the launchpad')
        assert.match(dialog().textContent, /ปักหมุดเมนูหรือรายการที่ใช้บ่อย/, 'nothing pinned or recent yet')

        type(input(), 'ค')
        await act(() => new Promise((resolve) => setTimeout(resolve, 260)))
        assert.equal(asked.length, 0, 'one letter asks the server nothing')
        assert.deepEqual(headings(), ['เมนู'])
        assert.deepEqual(titles(), ['คูปอง', 'คำสั่งซื้อ'], 'menus match from one letter; legacy links are left out')

        type(input(), 'การตลาด')
        assert.deepEqual(titles().slice(0, 1), ['คูปอง'], 'a menu matches on its group too')

        type(input(), 'คูปอง')
        await act(() => new Promise((resolve) => setTimeout(resolve, 260)))
        assert.equal(asked.length, 1)
        assert.match(asked[0], /\/admin\/search\?q=%E0%B8%84/)
        assert.deepEqual(headings(), ['เมนู', 'คำสั่งซื้อ'], 'menus first, then the record kinds')
        assert.deepEqual(titles(), ['คูปอง', 'SO-1001 คูปองส่วนลด'])
        assert.match(dialog().textContent, /ลูกค้า สมชาย/)
        assert.equal(dialog().querySelector('mark').textContent, 'คูปอง', 'the match is marked')

        assert.equal(selected(), 0)
        key('ArrowDown')
        assert.equal(selected(), 1, '↓ moves into the record group')
        key('Enter', { metaKey: true })
        assert.deepEqual(opened, [['/admin/orders/1', '_blank', 'noopener']], '⌘↵ opens a new tab')
        assert.equal(dialog(), null, 'and closes the launchpad')
        assert.deepEqual(JSON.parse(window.localStorage.getItem('tungsten:admin:launchpad-searched')).map((item) => item.url), ['/admin/orders/1'])

        act(() => trigger.click())
        assert.deepEqual(headings(), ['ค้นหาล่าสุด'])
        assert.deepEqual(titles(), ['SO-1001 คูปองส่วนลด'])

        act(() => dialog().querySelector('button[aria-label="ปักหมุด"]').click())
        assert.deepEqual(headings(), ['ปักหมุด'], 'a pinned item leaves the recent list')
        assert.ok(dialog().querySelector('button[aria-label="เลิกปักหมุด"]'))

        key('Escape')
        assert.equal(dialog(), null)
        assert.equal(document.activeElement, trigger, 'focus goes back to the box')

        const other = mount(<Launchpad url="/admin/search" nav={nav} scope="shop" />)
        act(() => document.querySelectorAll('button[aria-haspopup="dialog"]')[1].click())
        assert.match(dialog().textContent, /ปักหมุดเมนูหรือรายการที่ใช้บ่อย/, 'each panel keeps its own lists')
        key('Escape')
        window.localStorage.setItem('tungsten:shop:launchpad-pinned', JSON.stringify([
            { kind: 'record', title: 'เกศินี วงศ์ใหญ่', url: '/admin/staff/1', image: '/dead/staff-1.jpg' },
            { kind: 'record', title: 'SO-1001', url: '/admin/orders/1', image: '/dead/order-1.jpg', icon: 'package' },
        ]))
        act(() => document.querySelectorAll('button[aria-haspopup="dialog"]')[1].click())
        const marks = () => [...dialog().querySelectorAll('[role="option"]')].map((option) => option.firstElementChild)
        assert.deepEqual(marks().map((mark) => mark.tagName), ['IMG', 'IMG'])
        marks().forEach((image) => act(() => image.dispatchEvent(new window.Event('error'))))
        assert.deepEqual(marks().map((mark) => mark.tagName), ['SPAN', 'SPAN'], 'a dead image falls back')
        assert.equal(marks()[0].textContent, 'ก', "no icon: the title's initial, as Avatar draws it")
        assert.ok(marks()[1].querySelector('svg'), "the kind's icon when it has one")
        key('Escape')
        other.unmount()

        assert.ok(sameUrl('http://tungsten.local/admin/orders/1', '/admin/orders/1'), "route()'s absolute URL is a page's relative one")
        assert.ok(!sameUrl('/admin/orders/1', '/admin/orders/12'))
        box.unmount()
    },
})

Object.assign(checks, {
    'NotificationBell: unread badge from the first load, a list on open, mark one and all read': async () => {
        const calls = []
        let items = [
            { id: 'n1', title: 'ชำระเงินแล้ว', body: 'คำสั่งซื้อ SO-1', url: null, tone: 'done', icon: 'wallet', read: false, at: new Date().toISOString() },
            { id: 'n2', title: 'ส่งสินค้าแล้ว', body: null, url: null, tone: null, icon: null, read: false, at: new Date().toISOString() },
        ]
        const answer = () => ({ ok: true, status: 200, json: async () => ({ unread: items.filter((item) => !item.read).length, items }) })
        globalThis.fetch = async (url, init) => {
            calls.push(`${init.method} ${new URL(String(url), 'http://tungsten.local').pathname}`)

            if (String(url).endsWith('/n1/read')) {
                items = items.map((item) => (item.id === 'n1' ? { ...item, read: true } : item))
            } else if (String(url).endsWith('/notifications/read')) {
                items = items.map((item) => ({ ...item, read: true }))
            }

            return answer()
        }
        const box = mount(<NotificationBell url="/admin/notifications" poll={60} />)
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))

        const bell = document.querySelector('button[aria-expanded]')
        assert.equal(bell.textContent, '2')
        assert.equal(bell.getAttribute('aria-label'), 'การแจ้งเตือน ยังไม่อ่าน 2')

        await act(async () => bell.click())
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
        assert.match(document.body.textContent, /ชำระเงินแล้ว/)
        assert.match(document.body.textContent, /คำสั่งซื้อ SO-1/)

        await act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent.includes('ชำระเงินแล้ว')).click())
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
        assert.ok(calls.includes('POST /admin/notifications/n1/read'))
        assert.equal(document.querySelector('button[aria-expanded]').textContent, '1')

        await act(async () => document.querySelector('button[aria-expanded]').click())
        await act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent === 'อ่านทั้งหมดแล้ว').click())
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
        assert.ok(calls.includes('POST /admin/notifications/read'))
        assert.equal(document.querySelector('button[aria-expanded]').textContent, '', 'no badge once all are read')
        box.unmount()
    },
})

Object.assign(checks, {
    'DataTable subRows: each line is its own row under its parent, every column drawing its own value, and moves with it': async () => {
        const rows = [
            { id: 1, title: 'วิตามินซี', variants: [{ id: 'v1', name: '30 เม็ด', sku: 'VC-30', price: '฿190' }, { id: 'v2', name: '60 เม็ด', sku: 'VC-60', price: '฿350' }] },
            { id: 2, title: 'คอลลาเจน', variants: [] },
        ]
        const columns = [
            { key: 'title', label: 'สินค้า', sub: (line) => line.name },
            { key: 'sku', label: 'SKU', sub: (line) => line.sku },
            { key: 'price', label: 'ราคา', align: 'right', sub: (line) => line.price },
            { key: 'stock', label: 'คงเหลือ' },
        ]
        const reports = []
        const box = mount(<DataTable columns={columns} rows={rows} subRows={(row) => row.variants} />)
        const body = () => [...document.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent))

        assert.deepEqual(body(), [
            ['วิตามินซี', '', '', ''],
            ['30 เม็ด', 'VC-30', '฿190', ''],
            ['60 เม็ด', 'VC-60', '฿350', ''],
            ['คอลลาเจน', '', '', ''],
        ])
        assert.ok(document.querySelectorAll('tbody tr')[2].children[2].classList.contains('text-right'), 'a sub cell keeps its column alignment')

        box.render(<DataTable columns={columns} rows={rows} subRows={(row) => row.variants} reorderable={{ onReorder: (next) => reports.push(next.map((row) => row.id)) }} />)
        assert.deepEqual([...document.querySelectorAll('tbody tr')].map((tr) => tr.getAttribute('data-sortable-row')), ['1', '1', '1', '2'], 'sub-lines carry their row')

        const handle = document.querySelector('[data-sortable-handle="1"]')
        act(() => handle.focus())
        act(() => handle.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })))
        await frame()
        assert.deepEqual(reports, [[2, 1]])
        assert.deepEqual([...document.querySelectorAll('tbody tr')].map((tr) => tr.getAttribute('data-sortable-row')), ['2', '1', '1', '1'])
        box.unmount()
    },

    'Sidebar folds: server defaults, remembered choices per panel, the active page\'s group opens on its own': async () => {
        window.localStorage.clear()
        const nav = (activeIn) => [
            { group: null, collapsed: false, items: [{ label: 'หน้าหลัก', url: '/admin', active: activeIn === null }] },
            { group: 'การขาย', collapsed: false, items: [{ label: 'คำสั่งซื้อ', url: '/admin/orders', active: activeIn === 'การขาย' }] },
            { group: 'การตลาด', collapsed: true, items: [{ label: 'คูปอง', url: '/admin/coupons', active: activeIn === 'การตลาด' }] },
        ]
        let api
        function Probe({ panel = 'admin', activeIn = null, url = '/admin' }) {
            const sections = nav(activeIn)
            api = useCollapsedGroups(panel, sections, url)

            return <p>{sections.map((section) => `${section.group ?? '-'}:${api.isCollapsed(section) ? 'shut' : 'open'}`).join(' ')}</p>
        }
        const text = () => document.querySelector('p').textContent
        const box = mount(<Probe />)

        assert.equal(text(), '-:open การขาย:open การตลาด:shut', 'the server default folds การตลาด; ungrouped never folds')
        act(() => api.toggle(nav(null)[2]))
        assert.equal(text(), '-:open การขาย:open การตลาด:open')
        act(() => api.toggle(nav(null)[1]))
        assert.deepEqual(JSON.parse(window.localStorage.getItem('panel-nav-folds:admin')), { การตลาด: false, การขาย: true })
        box.unmount()

        const again = mount(<Probe />)
        await frame()
        assert.equal(text(), '-:open การขาย:shut การตลาด:open', 'choices come back on the next page')
        again.unmount()

        const active = mount(<Probe activeIn="การขาย" url="/admin/orders" />)
        await frame()
        assert.equal(text(), '-:open การขาย:open การตลาด:open', 'a folded group opens while it holds the active page')
        act(() => api.toggle(nav('การขาย')[1]))
        assert.equal(text(), '-:open การขาย:shut การตลาด:open', 'and the user can still fold it there')
        active.unmount()

        window.localStorage.setItem('panel-nav-collapsed:shop', JSON.stringify(['การขาย']))
        const legacy = mount(<Probe panel="shop" />)
        await frame()
        assert.equal(text(), '-:open การขาย:shut การตลาด:shut', 'the older stored list still reads')
        legacy.unmount()
    },

    'DataTable fit: the table takes its columns\' width, not the full width': () => {
        const columns = [{ key: 'name', label: 'ชื่อ' }]
        const box = mount(<DataTable columns={columns} rows={[{ id: 1, name: 'ก' }]} />)

        assert.ok(document.querySelector('table').classList.contains('w-full'), 'full width by default')

        box.render(<DataTable columns={columns} rows={[{ id: 1, name: 'ก' }]} fit />)
        assert.ok(!document.querySelector('table').classList.contains('w-full'), 'fit drops w-full')
        assert.ok(document.querySelector('table').parentElement.classList.contains('w-fit'), 'the frame hugs the table')

        const spaced = [...columns, { key: 'spacer', label: '', className: 'w-full', render: () => null }]
        box.render(<DataTable columns={spaced} rows={[{ id: 1, name: 'ก' }]} />)
        assert.ok(document.querySelector('tbody td:last-child').classList.contains('w-full'), 'a spacer takes the room by default')

        box.render(<DataTable columns={spaced} rows={[{ id: 1, name: 'ก' }]} fit />)
        assert.ok(!document.querySelector('tbody td:last-child').classList.contains('w-full'), 'fit drops the spacer\'s w-full')

        box.render(
            <PageWidthContext value="fit">
                <DataTable columns={spaced} rows={[{ id: 1, name: 'ก' }]} />
            </PageWidthContext>,
        )
        assert.ok(!document.querySelector('tbody td:last-child').classList.contains('w-full'), 'a fit page drops it too')
        assert.ok(document.querySelector('table').classList.contains('w-full'), 'and the table still fills its (fitted) box')
        box.unmount()
    },
})

Object.assign(checks, {
    'RichText: loads stored HTML without reporting a change; the HTML view edits the source, and the editor follows': async () => {
        const changes = []
        const stored = '<h2>วิตามินซี</h2><p>ช่วย<strong>เสริม</strong>ภูมิคุ้มกัน</p><ul><li><p>วันละ 1 เม็ด</p></li></ul>'

        function Field() {
            const [value, setValue] = useState(stored)

            return (
                <RichText
                    value={value}
                    onChange={(html) => {
                        changes.push(html)
                        setValue(html)
                    }}
                />
            )
        }

        const box = mount(<Field />)
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

        const editable = document.querySelector('[contenteditable="true"]')
        assert.ok(editable, 'the editor mounted')
        assert.match(editable.innerHTML, /<h2>วิตามินซี<\/h2>/)
        assert.match(editable.innerHTML, /<strong>เสริม<\/strong>/)
        assert.deepEqual(changes, [], 'loading reports nothing, so stored HTML is never rewritten by opening it')

        await act(async () => document.querySelector('button[aria-label="HTML"]').click())
        const source = document.querySelector('textarea[aria-label="HTML"]')
        assert.equal(source.value, stored, 'the HTML view shows the stored source as it is')

        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set
        await act(async () => {
            setter.call(source, '<p>แก้จาก <a href="https://example.com">HTML</a></p>')
            source.dispatchEvent(new window.Event('input', { bubbles: true }))
        })
        assert.equal(changes.at(-1), '<p>แก้จาก <a href="https://example.com">HTML</a></p>')

        await act(async () => document.querySelector('button[aria-label="HTML"]').click())
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
        assert.match(document.querySelector('[contenteditable="true"]').innerHTML, /แก้จาก <a[^>]*href="https:\/\/example.com"/, 'back in the editor with the edited source')
        box.unmount()
    },
})

Object.assign(checks, {
    'PickerDialog: cards with ×qty, filtered as you type, a click picks and stays open, disabled cards do nothing': async () => {
        const picks = []
        const options = [
            { value: 1, title: 'วิตามินซี 1000', subtitle: '30 เม็ด', meta: '฿190' },
            { value: 2, title: 'คอลลาเจน', subtitle: 'ผง 200 ก.', meta: '฿590', disabled: true },
            { value: 3, title: 'น้ำมันปลา', meta: '฿350' },
        ]
        const box = mount(<PickerDialog title="เพิ่มสินค้า" options={options} counts={{ 1: 2 }} onPick={(option) => picks.push(option.value)} onClose={() => {}} />)
        const cards = () => [...document.querySelectorAll('[role="dialog"] .grid button')]

        assert.equal(cards().length, 3)
        assert.match(cards()[0].textContent, /×2/)
        await act(async () => cards()[0].click())
        await act(async () => cards()[1].click())
        assert.deepEqual(picks, [1], 'a disabled card is not picked')
        assert.ok(document.querySelector('[role="dialog"]'), 'the dialog stays open')

        type(document.querySelector('[role="dialog"] input'), 'น้ำมัน')
        assert.deepEqual(cards().map((card) => card.textContent.replace(/฿.*/, '')), ['น้ำมันปลา'])
        box.unmount()
    },

    'PickerDialog with a url: loads at once without a term, then searches as you type, debounced': async () => {
        const asked = []
        globalThis.fetch = async (url) => {
            const q = new URL(String(url)).searchParams.get('search')
            asked.push(q)

            return { ok: true, status: 200, json: async () => ({ data: [{ value: q || 'all', title: `ผล ${q || 'ทั้งหมด'}` }] }) }
        }
        const box = mount(<PickerDialog title="เลือกสินค้า" url="/admin/variants" onPick={() => {}} onClose={() => {}} />)
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
        assert.deepEqual(asked, [null], 'the first load sends no term')
        assert.match(document.querySelector('[role="dialog"] .grid').textContent, /ผล ทั้งหมด/)

        type(document.querySelector('[role="dialog"] input'), 'VC')
        await act(() => new Promise((resolve) => setTimeout(resolve, 300)))
        assert.deepEqual(asked, [null, 'VC'])
        assert.match(document.querySelector('[role="dialog"] .grid').textContent, /ผล VC/)
        box.unmount()
    },
})

Object.assign(checks, {
    'Chart: bars scaled to the highest value, a tooltip per point, three axis labels, a line as SVG, an empty state': () => {
        const data = [{ label: '1 ต.ค.', value: 4 }, { label: '2 ต.ค.', value: 0 }, { label: '3 ต.ค.', value: 8 }, { label: '4 ต.ค.', value: 2 }]
        const box = mount(<Chart data={data} unit="คลิก" tone="done" label="คลิกย้อนหลัง" />)
        const columns = [...document.querySelectorAll('[role="img"] > div')]

        assert.equal(columns.length, 4)
        assert.deepEqual(columns.map((column) => column.firstElementChild.style.height), ['50%', '0%', '100%', '25%'])
        assert.equal(columns[2].getAttribute('title'), '3 ต.ค.: 8 คลิก')
        assert.ok(columns[0].firstElementChild.classList.contains('bg-tone-done-ink/70'))
        assert.deepEqual([...document.querySelectorAll('figure > div:last-child span')].map((span) => span.textContent), ['1 ต.ค.', '2 ต.ค.', '4 ต.ค.'])

        box.render(<Chart data={data} type="line" />)
        assert.equal(document.querySelector('polyline').getAttribute('points').split(' ').length, 4)
        assert.equal(document.querySelectorAll('[role="img"] div[title]').length, 4)

        box.render(<Chart data={data.map((point) => ({ ...point, value: 0 }))} empty="ไม่มีคลิก" />)
        assert.equal(document.body.textContent, 'ไม่มีคลิก')
        box.unmount()
    },

    'CopyButton: copies the value and shows the tick for a moment': async () => {
        const written = []
        Object.defineProperty(globalThis.navigator, 'clipboard', { value: { writeText: async (text) => written.push(text) }, configurable: true })
        const box = mount(<CopyButton value="https://s.example.com/abc" label="คัดลอกลิงก์" />)
        const button = document.querySelector('button')

        assert.equal(button.getAttribute('aria-label'), 'คัดลอกลิงก์')
        await act(async () => button.click())
        assert.deepEqual(written, ['https://s.example.com/abc'])
        assert.equal(button.getAttribute('aria-label'), 'คัดลอกแล้ว')

        await act(() => new Promise((resolve) => setTimeout(resolve, 1600)))
        assert.equal(button.getAttribute('aria-label'), 'คัดลอกลิงก์')
        box.unmount()
    },
})

const zIndex = (element) => Number(/(?:^|\s)z-\[?(\d+)\]?(?:\s|$)/.exec(element.className)?.[1] ?? 0)

Object.assign(checks, {
    'the flash toast sits above every overlay: portaled to body, over the dialog (z-50) and the lightbox (z-[60])': () => {
        const box = mount(<FlashToastFor flash={{ message: { message: 'บันทึกไม่สำเร็จ', tone: 'error' }, id: 'a' }} />)
        const toast = document.querySelector('[role="status"]')

        assert.equal(toast.parentElement, document.body)
        assert.ok(zIndex(toast) > 60, `toast z-index ${zIndex(toast)}`)
        box.unmount()
    },

    'the same flash message on the next response is a new toast; the same response re-rendered is not': () => {
        const flash = (id) => ({ message: { message: 'แต้มคงเหลือไม่เพียงพอ', tone: 'error' }, id })
        const box = mount(<FlashToastFor flash={flash('1')} />)
        const first = document.querySelector('[role="status"]')

        box.render(<FlashToastFor flash={flash('1')} />)
        assert.equal(document.querySelector('[role="status"]'), first, 'same id keeps the toast')

        box.render(<FlashToastFor flash={flash('2')} />)
        const second = document.querySelector('[role="status"]')
        assert.ok(second && second !== first, 'a new id starts a new toast')
        assert.equal(document.querySelectorAll('[role="status"]').length, 1)
        box.unmount()
    },

    'the profile photo offers the trash icon for the user\'s own photo and a picked file, never for a placeholder': () => {
        const realCreate = URL.createObjectURL
        const realRevoke = URL.revokeObjectURL
        URL.createObjectURL = () => 'blob:picked'
        URL.revokeObjectURL = () => {}

        const labels = { avatar: 'รูปโปรไฟล์', changeAvatar: 'เปลี่ยนรูป', removeAvatar: 'ลบรูป' }
        let data
        function Field({ hasAvatar }) {
            const [state, setState] = useState({ avatar: null, remove_avatar: false })
            data = state

            return <AvatarField labels={labels} current="https://example.com/photo.svg" hasAvatar={hasAvatar} name="Staff" form={{ data: state, errors: {}, setData: setState }} />
        }
        const trash = () => document.querySelector('button[aria-label="ลบรูป"]')
        const pick = (input) => {
            Object.defineProperty(input, 'files', { configurable: true, value: [new window.File(['x'], 'a.png', { type: 'image/png' })] })
            act(() => input.dispatchEvent(new window.Event('change', { bubbles: true })))
        }

        const placeholder = mount(<Field hasAvatar={false} />)
        assert.equal(trash(), null, 'a placeholder has nothing to remove')

        pick(placeholder.input)
        assert.ok(trash(), 'a picked file can be dropped')
        assert.equal(trash().title, 'ลบรูป')

        act(() => trash().click())
        assert.deepEqual(data, { avatar: null, remove_avatar: false }, 'dropping it over a placeholder removes nothing on save')
        assert.equal(trash(), null)
        placeholder.unmount()

        const own = mount(<Field hasAvatar />)
        assert.ok(trash(), 'the user\'s own photo can be removed')

        act(() => trash().click())
        assert.deepEqual(data, { avatar: null, remove_avatar: true })
        assert.equal(trash(), null, 'nothing left to remove once marked')

        pick(own.input)
        assert.deepEqual([data.avatar?.name, data.remove_avatar], ['a.png', false], 'a new pick undoes the removal')
        assert.ok(trash())
        own.unmount()

        URL.createObjectURL = realCreate
        URL.revokeObjectURL = realRevoke
    },

    'submitting a FormDialog opened inside another form does not submit the outer form (React bubbles portalled events)': () => {
        const submitted = []
        const box = mount(
            <form onSubmit={(event) => (event.preventDefault(), submitted.push('outer'))}>
                <FormDialog title="เพิ่มวัตถุดิบ" onSubmit={() => submitted.push('dialog')} onClose={() => {}}>
                    <input name="name" />
                </FormDialog>
            </form>,
        )
        const dialogForm = document.querySelector('[role="dialog"] form')

        act(() => dialogForm.requestSubmit())
        assert.deepEqual(submitted, ['dialog'])
        box.unmount()
    },
})

const wait = (ms = 20) => act(() => new Promise((resolve) => setTimeout(resolve, ms)))
const json = (body, status = 200, more = {}) => ({ ok: status < 400, status, json: async () => body, ...more })
const bellAnswer = (items) => json({ unread: items.filter((item) => !item.read).length, items })
const bellItem = (id, more = {}) => ({ id, title: `เรื่อง ${id}`, body: null, url: null, tone: null, icon: null, read: false, at: '2026-11-25T10:00:00+07:00', ...more })
const toasts = () => [...document.querySelectorAll('[role="status"]')].map((toast) => toast.textContent)
const bellButton = () => document.querySelector('button[aria-expanded]')

/** Sets `document.visibilityState` and says so. */
async function visibility(value) {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value })
    await act(async () => document.dispatchEvent(new window.Event('visibilitychange')))
}

Object.assign(checks, {
    'live bell: a toast per arrival, none for what was there, none again after a remount or an edit; at most three and a count': async () => {
        let items = [bellItem('a')]
        globalThis.fetch = async () => bellAnswer(items)

        const live = <NotificationBell url="/admin/live-1" poll={0.03} live user={1} />
        const box = mount(live)
        await wait(80)
        assert.deepEqual(toasts(), [])

        items = [bellItem('b', { body: 'บรรทัดแรก\nบรรทัดสอง' }), ...items]
        await wait(80)
        assert.deepEqual(toasts(), ['เรื่อง bบรรทัดแรก\nบรรทัดสอง'])
        assert.ok(document.querySelector('[role="status"] .whitespace-pre-line'))

        box.unmount()
        const again = mount(live)
        await wait(80)
        assert.equal(toasts().length, 1, 'still the one toast after a remount')

        await act(async () => document.querySelector('[role="status"] button[aria-label="ปิด"]').click())
        await wait(320)
        items = [bellItem('b', { title: 'แก้แล้ว' }), bellItem('a')]
        await wait(80)
        assert.deepEqual(toasts(), [], 'an edit is not news')

        items = [...['g', 'f', 'e', 'd', 'c'].map((id) => bellItem(id)), ...items]
        await wait(80)
        assert.deepEqual(toasts(), ['เรื่อง g', 'เรื่อง f', 'เรื่อง e', 'อีก 2 รายการ'])
        again.unmount()

        const other = mount(<NotificationBell url="/admin/live-1" poll={0.03} live user={2} />)
        await wait(80)
        assert.deepEqual(toasts(), [], 'the next user starts from their own first load')
        other.unmount()
    },

    'live bell: opening a toast marks it read and takes it away': async () => {
        let items = []
        const calls = []
        globalThis.fetch = async (url, init) => {
            calls.push(`${init.method} ${url}`)

            if (init.method === 'POST') {
                items = items.map((item) => ({ ...item, read: true }))
            }

            return bellAnswer(items)
        }
        const box = mount(<NotificationBell url="/admin/live-2" poll={0.03} live user={1} />)
        await wait()
        items = [bellItem('a')]
        await wait(80)
        await act(async () => document.querySelector('[role="status"] button').click())
        await wait(320)
        assert.ok(calls.includes('POST /admin/live-2/a/read'))
        assert.deepEqual(toasts(), [])
        box.unmount()
    },

    'live bell: the unread count leads the tab title, over a title Inertia changes, and leaves at 0 and with the bell': async () => {
        document.title = 'คำสั่งซื้อ'
        let items = [bellItem('a'), bellItem('b')]
        globalThis.fetch = async () => bellAnswer(items)
        const box = mount(<NotificationBell url="/admin/live-3" poll={0.03} live user={1} />)
        await wait(50)
        assert.equal(document.title, '(2) คำสั่งซื้อ')

        document.title = 'ลูกค้า'
        await wait(5)
        assert.equal(document.title, '(2) ลูกค้า')

        items = items.map((item) => ({ ...item, read: true }))
        await wait(80)
        assert.equal(document.title, 'ลูกค้า')

        items = [bellItem('c'), ...items]
        await wait(80)
        assert.equal(document.title, '(1) ลูกค้า')
        box.unmount()
        assert.equal(document.title, 'ลูกค้า')
    },

    'a plain bell is as before: no toast, no title, no switches, no link, no polling behind another tab': async () => {
        document.title = 'คำสั่งซื้อ'
        let calls = 0
        let items = [bellItem('a')]
        globalThis.fetch = async () => (calls++, bellAnswer(items))
        const box = mount(<NotificationBell url="/admin/plain" poll={0.03} />)
        await wait()
        items = [bellItem('b'), ...items]
        await wait(80)
        assert.deepEqual(toasts(), [])
        assert.equal(document.title, 'คำสั่งซื้อ')
        assert.equal(bellButton().textContent, '2')

        await act(async () => bellButton().click())
        await wait()
        assert.equal(document.querySelectorAll('[role="switch"]').length, 0)
        assert.doesNotMatch(document.body.textContent, /ดูทั้งหมด/)

        await visibility('hidden')
        const before = calls
        await wait(120)
        assert.equal(calls, before)
        await visibility('visible')
        await wait()
        assert.ok(calls > before)
        box.unmount()
    },

    'the bell links to every notice and closes its menu on Escape, focus back on the bell': async () => {
        globalThis.fetch = async () => bellAnswer([bellItem('a')])
        const box = mount(<NotificationBell url="/admin/all" poll={60} all="/admin/inbox" />)
        await wait()
        await act(async () => bellButton().click())
        const link = [...document.querySelectorAll('a')].find((a) => a.textContent === 'ดูทั้งหมด')
        assert.equal(link.getAttribute('href'), '/admin/inbox')

        link.focus()
        await act(async () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
        assert.equal(bellButton().getAttribute('aria-expanded'), 'false')
        assert.equal(document.activeElement, bellButton())
        box.unmount()
    },

    'a signed-out answer stops the poll and offers the sign-in; a failed one is silent and waits longer': async () => {
        let calls = 0
        let answer = () => bellAnswer([bellItem('a')])
        globalThis.fetch = async () => (calls++, answer())

        for (const [name, signedOut] of [['401', () => json({}, 401)], ['419', () => json({}, 419)], ['redirect', () => json({}, 200, { redirected: true })]]) {
            answer = () => bellAnswer([bellItem('a')])
            const box = mount(<NotificationBell url={`/admin/out-${name}`} poll={0.03} live user={1} />)
            await wait(50)
            answer = signedOut
            await wait(80)
            const before = calls
            await wait(100)
            assert.equal(calls, before, `${name} stops the poll`)
            assert.equal(bellButton().getAttribute('aria-label'), 'หมดเวลาเข้าใช้แล้ว')
            assert.equal(bellButton().textContent, '')

            await act(async () => bellButton().click())
            await visibility('visible')
            assert.equal(calls, before)
            assert.match(document.body.textContent, /เข้าสู่ระบบใหม่/)
            box.unmount()
        }

        answer = () => bellAnswer([bellItem('a')])
        const box = mount(<NotificationBell url="/admin/net" poll={0.05} live user={1} />)
        await wait(20)
        answer = () => Promise.reject(new TypeError('Failed to fetch'))
        const before = calls
        await wait(500)
        assert.ok(calls - before >= 2 && calls - before <= 5, `backs off (${calls - before} tries in 10 polls' time)`)
        assert.equal(bellButton().textContent, '1', 'what it knew stays')
        box.unmount()
    },

    'desktop notices: asked from the profile switch only, shown once behind the tab, opening one focuses the page': async () => {
        window.localStorage.clear()
        const shown = []
        let asked = 0
        window.Notification = class {
            static permission = 'default'

            static async requestPermission() {
                asked++
                window.Notification.permission = 'granted'
            }

            constructor(title, options) {
                Object.assign(this, { title, ...options })
                shown.push(this)
            }

            close() {
                this.onclose?.()
            }
        }
        let items = [bellItem('a')]
        const calls = []
        globalThis.fetch = async (url, init) => (calls.push(`${init.method} ${url}`), bellAnswer(items))
        const box = mount(
            <>
                <NotificationBell url="/admin/desk" poll={0.03} live user={1} />
                <NotificationPreferences url="/admin/desk" user={1} />
            </>,
        )
        await wait()
        assert.equal(asked, 0)

        await act(async () => bellButton().click())
        const control = () => document.querySelector('[role="switch"][aria-label="แจ้งบนเดสก์ท็อป"]')
        assert.equal(document.querySelectorAll('[role="switch"]').length, 2, 'the two on the profile, none in the open menu')
        assert.equal(control().getAttribute('aria-checked'), 'false')
        await act(async () => control().click())
        await wait()
        assert.equal(asked, 1)
        assert.equal(control().getAttribute('aria-checked'), 'true')

        items = [bellItem('b'), ...items]
        await wait(80)
        assert.equal(shown.length, 0, 'a toast is enough while the page is in front')

        // Another tab has claimed `c`; the poll that brings `c` and `d` runs behind.
        window.localStorage.setItem('panel-bell-claims', JSON.stringify({ c: Date.now() }))
        let arrive
        globalThis.fetch = () => new Promise((resolve) => (arrive = () => resolve(bellAnswer(items))))
        await wait(60)
        items = [bellItem('d', { body: 'x\r\ny' }), bellItem('c'), ...items]
        await visibility('hidden')
        await act(async () => arrive())
        await wait()
        assert.deepEqual(shown.map(({ title, body, tag }) => [title, body, tag]), [['เรื่อง d', 'x\ny', 'panel-bell-d']])

        globalThis.fetch = async (url, init) => (calls.push(`${init.method} ${url}`), bellAnswer(items))
        let focused = 0
        window.focus = () => focused++
        await act(async () => shown[0].onclick())
        await wait()
        assert.equal(focused, 1)
        assert.ok(calls.includes('POST /admin/desk/d/read'))
        await visibility('visible')
        box.unmount()
        delete window.Notification
    },

    'the bell toasts stand on top of the flash toast': async () => {
        const box = mount(<FlashToastFor flash={{ message: 'บันทึกแล้ว', id: 'f' }} />)
        assert.match(document.documentElement.style.getPropertyValue('--flash-toast'), /^calc\(/)
        box.unmount()
        assert.equal(document.documentElement.style.getPropertyValue('--flash-toast'), '')
    },
})

Object.assign(checks, {
    'FlashToast takes `status` as another name for `tone`': () => {
        const box = mount(<FlashToastFor flash={{ message: { message: 'ลบไม่ได้', status: 'error' }, id: 's' }} />)
        assert.ok(document.querySelector('[role="status"] svg.text-red-400'), 'an error toast')
        box.unmount()
    },

    'FormActions: the main button submits the form unless onSubmit is given; cancel shows with onCancel': () => {
        let submitted = 0
        let cancelled = 0
        const host = document.createElement('div')
        document.body.append(host)
        const root = createRoot(host)
        act(() =>
            root.render(
                <form onSubmit={(event) => { event.preventDefault(); submitted++ }}>
                    <FormActions onCancel={() => cancelled++} submitLabel="บันทึกตะกร้า" />
                </form>,
            ),
        )
        const [cancel, save] = host.querySelectorAll('button')
        assert.equal(cancel.textContent, 'ยกเลิก')
        assert.equal(save.textContent, 'บันทึกตะกร้า')
        assert.equal(save.type, 'submit')
        act(() => save.click())
        act(() => cancel.click())
        assert.deepEqual([submitted, cancelled], [1, 1])

        let clicked = 0
        act(() => root.render(<FormActions onSubmit={() => clicked++} processing />))
        assert.equal(host.querySelectorAll('button').length, 1, 'no cancel without onCancel')
        assert.equal(host.querySelector('button').type, 'button')
        assert.equal(host.querySelector('button').disabled, true, 'processing disables it')
        act(() => root.unmount())
    },

    'NavSwitcher names the current item and opens the whole list; GroupedNav shows it below lg': () => {
        const items = [
            { key: 'a', label: 'ภาพรวม', href: '/a', group: { key: 'g', label: 'ตะกร้า' } },
            { key: 'b', label: 'SPF', href: '/b', active: true, group: { key: 'g', label: 'ตะกร้า' } },
            { key: 'c', label: 'ประวัติ', href: '/c', group: { key: 'h', label: 'อื่น ๆ' } },
        ]
        const box = mount(<NavSwitcher items={items} />)
        const button = document.querySelector('button[aria-expanded]')
        assert.match(button.textContent, /ตะกร้า›SPF/)
        assert.equal(document.querySelectorAll('a').length, 0, 'closed')
        act(() => button.click())
        assert.equal(document.querySelectorAll('a').length, 3)
        act(() => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })))
        assert.equal(document.querySelectorAll('a').length, 0, 'Escape closes it')
        box.unmount()

        const nav = mount(<GroupedNav items={items} />)
        assert.ok(document.querySelector('.lg\\:hidden button[aria-expanded]'), 'the switcher, for phones')
        assert.equal(document.querySelectorAll('.lg\\:block a').length, 3, 'the full list, from lg')
        nav.unmount()
    },

    'RichText takes extra extensions, toolbar buttons and its own HTML': async () => {
        const changes = []
        const seen = []
        const Marker = Extension.create({ name: 'marker', onCreate: () => seen.push('created') })

        function Field() {
            const [value, setValue] = useState('<p>a</p>')

            return (
                <RichText
                    value={value}
                    onChange={(html) => {
                        changes.push(html)
                        setValue(html)
                    }}
                    extensions={[Marker]}
                    toHtml={(editor) => `<div>${editor.getHTML()}</div>`}
                    toolbar={(editor, { disabled }) => (
                        <RichTextButton label="ล้าง" disabled={disabled} onClick={() => editor.commands.setContent('<p>b</p>', { emitUpdate: true })}>
                            x
                        </RichTextButton>
                    )}
                />
            )
        }

        const box = mount(<Field />)
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
        assert.deepEqual(seen, ['created'], 'the extension is loaded')

        await act(async () => document.querySelector('button[aria-label="ล้าง"]').click())
        assert.equal(changes.at(-1), '<div><p>b</p></div>', 'onChange gets toHtml')

        await act(async () => document.querySelector('button[aria-label="HTML"]').click())
        assert.equal(document.querySelector('button[aria-label="ล้าง"]').disabled, true, 'disabled while the source shows')
        box.unmount()
    },
})

for (const [name, check] of Object.entries(checks)) {
    await check()
    console.log(`ok  ${name}`)
}
