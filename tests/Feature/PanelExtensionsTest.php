<?php

declare(strict_types=1);

use Illuminate\Http\Request;
use Inertia\Testing\AssertableInertia as Assert;
use Phattarachai\Tungsten\Panel;
use Phattarachai\Tungsten\PanelRegistry;

function adminPanel(): Panel
{
    return app(PanelRegistry::class)->find('admin');
}

it('shares a panel\'s extra props beside the kernel\'s, later calls winning', function (): void {
    adminPanel()
        ->share(fn (Request $request): array => ['banners' => ['a'], 'path' => $request->path()])
        ->share(fn (): array => ['banners' => ['b']]);

    $this->actingAs($this->admin())
        ->get('/admin/orders')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('banners', ['b'])
            ->where('path', 'admin/orders')
            ->has('panel')
            ->has('nav'));
});

it('leaves other panels without them', function (): void {
    adminPanel()->share(fn (): array => ['banners' => ['a']]);

    $this->actingAs($this->admin(1))
        ->get('/tools')
        ->assertInertia(fn (Assert $page): Assert => $page->missing('banners'));
});

it('resolves a closure value only when the response asks for it', function (): void {
    $resolved = 0;
    $record = function () use (&$resolved): string {
        $resolved++;

        return 'SO-1';
    };
    adminPanel()->share(fn (): array => ['record' => $record]);

    $this->actingAs($this->admin())
        ->get('/admin/orders', [
            'X-Inertia' => 'true',
            'X-Inertia-Partial-Component' => 'panel/orders/Index',
            'X-Inertia-Partial-Data' => 'nav',
        ]);

    expect($resolved)->toBe(0);

    $this->actingAs($this->admin())
        ->get('/admin/orders')
        ->assertInertia(fn (Assert $page): Assert => $page->where('record', 'SO-1'));

    expect($resolved)->toBe(1);
});

it('refuses an extra prop named like one the kernel shares', function (): void {
    adminPanel()->share(fn (): array => ['nav' => [], 'flash' => null]);

    $this->withoutExceptionHandling()->actingAs($this->admin())->get('/admin/orders');
})->throws(LogicException::class, 'panel [admin] shares the prop(s) [nav, flash]');

it('opens an external switcher entry in a new tab, and marks no other row', function (): void {
    app(PanelRegistry::class)->entry(id: 'console', label: 'Console ↗', url: 'https://console.example.com', business: false, external: true);

    $this->actingAs($this->admin(1))
        ->get('/admin/orders')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('panels.3.id', 'console')
            ->where('panels.3.url', 'https://console.example.com')
            ->where('panels.3.external', true)
            ->where('panels.0.external', false)
            ->where('panels.1.external', false));
});
