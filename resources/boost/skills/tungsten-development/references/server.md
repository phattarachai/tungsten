# Tungsten server side

## Panel

One `PanelProvider` per panel, listed in `bootstrap/providers.php`:

```php
class AdminPanelProvider extends \Phattarachai\Tungsten\PanelProvider
{
    // id() defaults to 'admin': routes are named admin.*, the default gate is accessAdmin
    public function panel(Panel $panel): Panel
    {
        return $panel
            ->path('admin')
            ->label('ร้านค้า')
            ->brand('ร้านค้า', tag: 'v2', logo: 'images/brand-mark.svg')   // sidebar head + login mark
            ->color('#d42a2f')                                            // switcher chip
            ->ability('accessPanel')                                      // null: no gate
            ->middleware([EnsureFeatureEnabled::class])                    // after config('tungsten.middleware')
            ->navigationGroups(['การขาย', 'ลูกค้า', 'การตลาด' => ['collapsed' => true], 'ระบบ'])   // folded until opened
            ->discoverSets(app_path('Panel/Sets'), 'App\\Panel\\Sets')
            ->layout(['sheet' => true])                                   // AppLayout defaults for every page
            ->filterLayout('bar')                                          // or 'menu'
            ->login();                                                     // optional own sign-in page
    }
}
```

`->login(guard:, labels:, forgotPasswordUrl:, authorize: fn ($user, $panel) => true|false|'message')` adds
`{path}/login` and `{path}/logout`; guests on the panel go there. Without it, the app's own auth applies.
`passwordReset: true` adds `{path}/forgot-password` and `{path}/reset-password/{token}` (the package's own Thai mail;
`Tungsten::sendPasswordResetLink($user, 'admin')` for an admin action). `twoFactor: true|fn ($user) => bool` adds
authenticator codes: the user model implements `HasTwoFactor` (trait `InteractsWithTwoFactor`, Fortify's columns from
`vendor:publish --tag=tungsten-migrations`); required users enrol at their next sign-in; routes outside the panel on
the same guard (Filament, dev tools) add `EnsureTwoFactor::for('admin')`; `Tungsten::amr($user)` gives `pwd` / `otp`.
`twoFactorRememberDays: 30` adds "don't ask again on this device" to the code page (a signed cookie that skips the code,
not the password, until the password or the phone changes); 0, the default, hides it.

Switcher rows for things that aren't panels and footer links go in a provider's `boot()`:

```php
app(PanelRegistry::class)
    ->entry(id: 'cms', label: 'CMS', url: 'https://example.com/admin', icon: 'newspaper', color: '#111111', business: false)
    ->entry(id: 'console', label: 'Console', url: 'https://console.example.com', business: false, external: true) // new tab, ↗
    ->link('เว็บไซต์', 'https://example.com/', image: 'images/favicon.png')
    ->link('Metabase', 'https://metabase.example.com', icon: 'gauge', ability: 'viewReports');
```

`->section('งานขาย')` on a panel and `section: 'Monitoring / Dev'` on an entry group the switcher into one titled
column per section, in first-seen order; rows with no section sit under the columns.

## Global search

A topbar launchpad (click the box or ⌘K) over the panel's menus (its `nav`, from one letter) and the records it opts
in (from two letters), with pinned and recent items. One class per kind of record:

```php
class OrderSearch extends \Phattarachai\Tungsten\Search\GlobalSearch
{
    public function label(): string { return 'คำสั่งซื้อ'; }
    public function query(): Builder { return Order::query()->with('customer')->latest('id'); }
    public function attributes(): array { return ['number', 'customer.name', 'customer.phone']; }
    public function title(Model $record): string { return $record->number; }
    public function details(Model $record): array { return ['ลูกค้า' => $record->customer?->name]; }
    public function url(Model $record): string { return route('admin.orders.show', $record); }
}
```

Declare it in the set that owns the records (`public static function searches(): array { return [OrderSearch::class]; }`)
or on the panel (`->globalSearch([...])`). `ability()` hides a kind from users who fail it; `operator()` returns
`'ilike'` on PostgreSQL; `icon()` names the icon beside its results. A record's show page calls
`useRememberRecord({ title, subtitle, url, icon })` so it shows under เปิดล่าสุด.

## Notification bell

`->notifications(poll: 30)` on the panel; notifications use Laravel's `database` channel and store the panel's fields:
`return PanelNotification::make('ชำระเงินแล้ว')->body(…)->url(route(…))->tone('done')->icon('truck')->toArray();`
from `toDatabase()`. `icon` is a registered kit icon name. `live: true` adds toasts, the count in the tab title and the
desktop / sound switches on the profile page (`NotificationPreferences`); `all: 'admin.inbox'` (a route name) adds "ดูทั้งหมด".

## Profile page

`->profile(avatar: 'avatar_path')` adds `{path}/profile` (name, email, photo, password) linked from the user menu; omit
`avatar` for no photo. Needs `storage:link` for the `public` disk. `->profile(emailEditable: false)` makes the email
read-only (when an id_token or another app trusts it); a change through the profile fires `PanelUserEmailChanged`.

When photos live elsewhere (Media Library), use a bare `->profile()` and implement
`Phattarachai\Tungsten\Contracts\HasPanelAvatar` on the user: `getPanelAvatarUrl(): ?string` (a placeholder is fine),
`hasPanelAvatar(): bool` (a photo of their own, which is what the remove icon needs) and
`setPanelAvatar(?UploadedFile $file): void` (null clears). It wins over `avatar`, and drives the topbar photo too.
`config('tungsten.profile.avatar_max')` caps the photo, in KB (2048 by default).

## Sets and routes

A set is one area of the panel (orders, customers). One file, discovered by `discoverSets()`:

```php
class OrdersSet extends \Phattarachai\Tungsten\PanelSet
{
    public static function routes(): void   // inside the panel's prefix, middleware, gate and name prefix
    {
        Route::get('orders', IndexPage::class)->name('orders')
            ->nav('คำสั่งซื้อ', icon: 'shopping-cart', group: 'การขาย', badge: PendingOrders::class);
        Route::get('orders/{order}', ShowPage::class)->name('orders.show')->whereNumber('order');
        Route::get('orders/{order}/edit', EditPage::class)->name('orders.edit')->whereNumber('order')
            ->breadcrumb('แก้ไข')->width('4xl');
        Route::put('orders/{order}', [OrderController::class, 'update'])->name('orders.update')->whereNumber('order');
        Route::post('orders/reorder', ReorderOrdersController::class)->name('orders.reorder');
    }

    public static function links(): array   // nav entries for pages still in the old admin
    {
        return [['label' => 'นำเข้าคำสั่งซื้อ', 'url' => '/orders/import', 'group' => 'การขาย', 'legacy' => true]];
    }

    public static function helpTopics(): array   // route-name pattern => handbook URL for the topbar ?
    {
        return ['admin.orders*' => '/handbook/orders'];
    }
}
```

| Route macro | Does |
|---|---|
| `->nav($label, icon:, group:, sort:, badge:, ability:, pinned:)` | a sidebar entry (parameterless GET routes); `badge` is a string or an invokable class; no `group` lists it at the top with no heading; `pinned: 'bottom'` puts it at the sidebar's foot |
| `->navParent('admin.settings')` | lights up that nav entry on a page that lives under it (its name doesn't share the prefix), and makes it the breadcrumb's parent |
| `->activeFor('admin.order-types*', …)` | on a nav route: also active on routes matching these names or patterns |
| `->breadcrumb($label, parent:)` | the trail's last crumb; the parent nav route is inferred from the name (`admin.orders.edit` → `admin.orders`), or comes from `navParent` / `parent:` |
| `->breadcrumbs([...])` | a fixed trail |
| `->help($url)` | the topbar `?` for this route |
| `->width('4xl')` | caps the content width inside the sheet (`sm` … `7xl`, `full`), or `fit`: as wide as the widest child (a list with few columns) |
| `->layout([...])` | AppLayout defaults: `sheet`, `flush`, `width`, `align` (`start` or `center`: where a capped page sits), `sidebar`, `topbar`, `className`, `mainClassName` |

A route's own `can:x` middleware hides its nav entry from users who fail `x`. Point routes at controllers or page
classes, never closures (`route:cache`).

## Page classes

`php artisan make:tungsten-page Orders/Index --model=Order --label=คำสั่งซื้อ` writes the page class and its JSX, and
prints the route line to paste into the set. A page is an invokable controller:

```php
class ShowPage extends \Phattarachai\Tungsten\Page
{
    public function component(): string
    {
        return 'panel/orders/Show';
    }

    public function props(Request $request): array
    {
        $order = Order::query()->with(['customer', 'lines'])->findOrFail($request->route('order'));

        return ['order' => OrderView::from($order)];   // rows and values, never markup
    }

    public function breadcrumbs(Request $request): ?array
    {
        return Tungsten::breadcrumbs(Order::query()->find($request->route('order'))?->number);   // find(), never findOrFail()
    }
}
```

A plain controller with `Inertia::render('panel/…', [...])` works the same; pass a `breadcrumbs` prop to set the trail.

## Lists: TableQuery

```php
'orders' => TableQuery::for(Order::query()->with('customer'), $request)
    ->sorts(['number', 'created_at', 'total', 'customer' => '(select name from customers where customers.id = orders.customer_id)'])
    ->defaultSort('created_at', 'desc')
    ->search(['number', 'customer.name', 'customer.phone'])          // operator: 'ilike' on Postgres
    ->filter('status', in: ['pending', 'paid', 'cancelled'])
    ->filter('type', multiple: true)
    ->filter('date', fn ($query, $preset) => $query->where('created_at', '>=', DatePreset::start($preset)))
    ->filter('from', fn ($query, $day) => $query->whereDate('created_at', '>=', $day))
    ->filter('to', fn ($query, $day) => $query->whereDate('created_at', '<=', $day))
    ->perPage(25, [25, 50, 100])
    ->paginate(fn (Order $order) => OrderRow::from($order)),
```

The prop is `{ rows, pagination, search, sort, filters, per_page }`; `->query()` gives the filtered, sorted builder
for an export. Only whitelisted sort keys and filter values reach the query; blanks sort last; LIKE input is escaped.

Format every date for the user server-side (Thai), and send ISO too when the client shows relative times. Send each
status as `{ label, tone }`.

## Errors and flash

`Tungsten::handleExceptions($exceptions)` in `bootstrap/app.php` renders 403/404/419/500/503 for panel paths as the
kit's error page. Flash a toast with `session()->flash('flash', ['message' => 'บันทึกแล้ว', 'tone' => 'success'])`
(tones `success`, `info`, `warning`, `error`; `status` is read as `tone`).

## Extra shared props

`->share(fn (Request $request): array => [...])` on a panel adds props to every page of that panel (calls add up).
Wrap anything that queries in `fn () =>` so it resolves only when asked for. A kernel prop name (`auth`, `panel`,
`panels`, `panel_links`, `nav`, `breadcrumbs`, `layout`, `flash`, `errors`) throws a `LogicException`.

## Tests (Pest)

```php
it('lists orders for staff and filters by status', function () {
    $this->actingAs(staff())
        ->get('/admin/orders?status=paid')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('panel/orders/Index')->has('orders.rows', 2)->where('orders.filters.status', 'paid'));
});

it('forbids users without the panel ability', fn () => $this->actingAs(customer())->get('/admin/orders')->assertForbidden());
```

A kit page (`tungsten::Home`, `tungsten::UiKit`) has no file in the app: assert it with
`->component('tungsten::Home', shouldExist: false)`. Add `expect(app(PanelRegistry::class)->missingClasses())->toBe([])`
once, so a set that's listed but missing fails a test instead of being skipped quietly.
