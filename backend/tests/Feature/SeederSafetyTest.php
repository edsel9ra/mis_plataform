<?php

use App\Models\Company;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoMentorshipSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Support\Facades\Hash;

uses()->group('security');

function setSuperAdminPasswordEnv(?string $value): void
{
    if ($value === null) {
        putenv('SUPER_ADMIN_PASSWORD');
        unset($_ENV['SUPER_ADMIN_PASSWORD'], $_SERVER['SUPER_ADMIN_PASSWORD']);
    } else {
        putenv("SUPER_ADMIN_PASSWORD={$value}");
        $_ENV['SUPER_ADMIN_PASSWORD'] = $value;
        $_SERVER['SUPER_ADMIN_PASSWORD'] = $value;
    }
}

beforeEach(function () {
    $this->originalEnv = app()->environment();
    $this->originalPassword = env('SUPER_ADMIN_PASSWORD');
});

afterEach(function () {
    app()->detectEnvironment(fn () => $this->originalEnv);
    setSuperAdminPasswordEnv($this->originalPassword);
});

it('keeps a changed admin password when the seeder runs again', function () {
    setSuperAdminPasswordEnv(null);

    (new AdminUserSeeder)->run();

    $admin = User::where('email', 'admin@mis.com')->firstOrFail();
    $admin->forceFill(['password' => Hash::make('RotatedPassword456!')])->save();

    (new AdminUserSeeder)->run();

    $admin->refresh();
    expect(Hash::check('RotatedPassword456!', $admin->password))->toBeTrue();
});

it('refuses to seed the admin in production without SUPER_ADMIN_PASSWORD', function () {
    app()->detectEnvironment(fn () => 'production');
    setSuperAdminPasswordEnv(null);

    expect(fn () => (new AdminUserSeeder)->run())
        ->toThrow(RuntimeException::class, 'SUPER_ADMIN_PASSWORD');
});

it('does not seed demo users in production', function () {
    app()->detectEnvironment(fn () => 'production');
    setSuperAdminPasswordEnv('ProductionAdmin!234');

    (new DatabaseSeeder)->run();

    expect(User::where('email', 'admin@mis.com')->exists())->toBeTrue()
        ->and(User::where('email', 'ana.demo@mis.com')->exists())->toBeFalse()
        ->and(User::where('email', 'mentor.bienestar@mis.com')->exists())->toBeFalse();
});

it('links the demo company admin on initial seed and repairs an existing missing link', function () {
    $this->seed(RolePermissionSeeder::class);
    $this->seed(DemoMentorshipSeeder::class);

    $user = User::where('email', 'felipe.demo@mis.com')->firstOrFail();
    $company = Company::where('admin_id', $user->id)->sole();

    expect($user->company_id)->toBe($company->id)
        ->and($user->role)->toBe('company_admin')
        ->and($user->hasRole('company_admin'))->toBeTrue();

    $user->update(['company_id' => null, 'role' => 'mentee']);
    $user->syncApplicationRole('mentee');
    $this->seed(DemoMentorshipSeeder::class);

    $user->refresh();
    expect($user->company_id)->toBe($company->id)
        ->and($user->role)->toBe('company_admin')
        ->and($user->hasRole('company_admin'))->toBeTrue();

    $this->actingAs($user, 'sanctum')
        ->getJson("/api/v1/companies/{$company->id}/employees")
        ->assertOk();
});
