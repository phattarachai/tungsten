<?php

declare(strict_types=1);

namespace Phattarachai\Tungsten\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\View;
use Illuminate\Support\Str;
use Inertia\Middleware;
use LogicException;
use Override;
use Phattarachai\Tungsten\Panel;
use Phattarachai\Tungsten\PanelRegistry;
use Phattarachai\Tungsten\RouteMeta;
use Phattarachai\Tungsten\Tungsten;
use Symfony\Component\HttpFoundation\Response;

/**
 * The panel's own Inertia middleware: its root view (not the app's `HandleInertiaRequests` one) and the shared
 * props every page reads through `usePage()` — auth, panel, switcher, nav, breadcrumbs and flash.
 *
 * @see docs/kernel.md
 */
class HandleTungstenRequests extends Middleware
{
    /** The request attribute that marks a panel request (the panel's id). */
    public const string PANEL = 'tungsten.panel';

    protected $rootView = 'tungsten::app';

    public function __construct(private readonly PanelRegistry $panels) {}

    #[Override]
    public function handle(Request $request, Closure $next): Response
    {
        $panel = $this->panels->forRoute($request->route()?->getName());

        abort_unless($panel instanceof Panel, 404);

        View::share('tungstenPanel', $panel);
        $request->attributes->set(self::PANEL, $panel->getId());

        return parent::handle($request, $next);
    }

    /**
     * @return array<string, mixed>
     */
    #[Override]
    public function share(Request $request): array
    {
        $route = $request->route();
        $panel = $this->panels->forRoute($route?->getName());

        abort_unless($panel instanceof Panel, 404);

        $shared = [
            ...parent::share($request),
            'auth' => fn (): array => $this->auth($request, $panel),
            'panel' => fn (): array => $this->panel($panel, $route),
            'panels' => fn (): array => $this->panels->switcherFor($request->user(), $panel->getId()),
            'panel_links' => fn (): array => $this->panels->linksFor($request->user()),
            'nav' => fn (): array => $panel->navigation($request),
            'breadcrumbs' => fn (): array => $panel->breadcrumbs($route),
            'layout' => fn (): ?array => $this->layout($panel, $route),
            'flash' => fn (): array => $this->flash($request),
        ];

        return [...$shared, ...$this->extra($panel, $request, $shared)];
    }

    /**
     * The panel's `share()` props; one named like a kernel prop is refused rather than allowed to replace it.
     *
     * @param  array<string, mixed>  $shared
     * @return array<string, mixed>
     */
    private function extra(Panel $panel, Request $request, array $shared): array
    {
        $extra = $panel->sharedProps($request);
        $clashes = array_keys(array_intersect_key($extra, $shared));

        throw_if($clashes !== [], LogicException::class, sprintf('Tungsten: panel [%s] shares the prop(s) [%s], which the kernel shares itself. Rename them.', $panel->getId(), implode(', ', $clashes)));

        return $extra;
    }

    /**
     * The session's flash, with an `id` new on every response that carries one, so the same message flashed twice in
     * a row still shows as a new toast.
     *
     * @return array{message: mixed, status: mixed, id: ?string}
     */
    private function flash(Request $request): array
    {
        $message = $request->hasSession() ? $request->session()->get('flash') : null;

        return [
            'message' => $message,
            'status' => $request->hasSession() ? $request->session()->get('status') : null,
            'id' => $message === null ? null : (string) Str::ulid(),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function layout(Panel $panel, ?Route $route): ?array
    {
        $layout = [...$panel->getLayout(), ...(RouteMeta::of($route)['layout'] ?? [])];

        return $layout === [] ? null : $layout;
    }

    /**
     * @return array{user: ?array{id: mixed, name: ?string, email: ?string, avatar: ?string}, profileUrl: ?string, logoutUrl: ?string}
     */
    private function auth(Request $request, Panel $panel): array
    {
        $user = $request->user();

        return [
            'user' => $user === null ? null : [
                'id' => $user->getAuthIdentifier(),
                'name' => $user->name ?? null,
                'email' => $user->email ?? null,
                'avatar' => $panel->getProfile()?->avatarUrl($user),
            ],
            'profileUrl' => $panel->getProfile() === null ? null : route("{$panel->getId()}.profile"),
            'logoutUrl' => $panel->logoutUrlFor(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function panel(Panel $panel, ?Route $route): array
    {
        return [
            'id' => $panel->getId(),
            'label' => $panel->getLabel(),
            'short' => $panel->getShort(),
            'icon' => $panel->getIcon(),
            'color' => $panel->getColor(),
            'rail' => $panel->getRail(),
            'brand' => $panel->getBrand(),
            'help' => $panel->helpUrl($route),
            'home' => $panel->homeUrl(),
            'environment' => app()->environment(),
            'env' => Tungsten::environment(),
            'search' => $panel->getGlobalSearches() === [] ? null : route("{$panel->getId()}.search"),
            'notifications' => $this->notifications($panel),
            'filterLayout' => $panel->getFilterLayout(),
        ];
    }

    /**
     * The bell's props; `live` and `all` are there only when the panel sets them.
     *
     * @return array{url: string, poll: int, live?: true, all?: string}|null
     */
    private function notifications(Panel $panel): ?array
    {
        $poll = $panel->getNotificationPoll();

        if ($poll === null) {
            return null;
        }

        $all = $panel->allNotificationsUrl();

        return [
            'url' => route("{$panel->getId()}.notifications"),
            'poll' => $poll,
            ...($panel->hasLiveNotifications() ? ['live' => true] : []),
            ...($all === null ? [] : ['all' => $all]),
        ];
    }
}
