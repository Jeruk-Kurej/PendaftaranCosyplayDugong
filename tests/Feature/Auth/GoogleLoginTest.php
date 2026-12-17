<?php

use App\Models\User;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    config([
        'services.supabase.url' => 'https://project.supabase.co',
        'services.supabase.publishable_key' => 'sb_publishable_test',
    ]);
});

/**
 * Supabase answers the code exchange with this Google user.
 *
 * @param  array<string, mixed>  $metadata
 */
function fakeGoogle(array $metadata = []): void
{
    Http::fake(['project.supabase.co/auth/v1/token*' => Http::response([
        'access_token' => 'token',
        'user' => [
            'email' => 'Siti@Gmail.com',
            'user_metadata' => [
                'provider_id' => 'google-123',
                'full_name' => 'Siti Aminah',
                'email_verified' => true,
                ...$metadata,
            ],
        ],
    ])]);
}

/**
 * Returns from Supabase with a code, in a session that started the sign-in.
 */
function finishGoogleSignIn(string $query = 'code=one-time-code'): TestResponse
{
    return test()->withSession(['supabase_pkce_verifier' => 'verifier'])->get('/masuk/google/callback?'.$query);
}

test('the Google button sends the visitor to Supabase Auth with a PKCE challenge', function () {
    $response = $this->get('/masuk/google');

    $location = $response->headers->get('Location');
    expect($location)->toStartWith('https://project.supabase.co/auth/v1/authorize?')
        ->toContain('provider=google')
        ->toContain('code_challenge_method=s256')
        ->toContain(urlencode(route('google.callback')));
    $response->assertSessionHas('supabase_pkce_verifier');
});

test('a first-time Google visitor gets a verified account and is signed in', function () {
    fakeGoogle();

    finishGoogleSignIn()->assertRedirect(route('dashboard'));

    $user = User::firstWhere('email', 'siti@gmail.com');
    expect($user)->not->toBeNull()
        ->and($user->name)->toBe('Siti Aminah')
        ->and($user->email_verified_at)->not->toBeNull();
    $this->assertAuthenticatedAs($user);

    Http::assertSent(fn ($request) => $request['code_verifier'] === 'verifier' && $request['auth_code'] === 'one-time-code');
});

test('a Google visitor with an existing account signs in to that account', function () {
    fakeGoogle();
    $existing = User::factory()->create(['email' => 'siti@gmail.com', 'name' => 'Siti Lama']);

    finishGoogleSignIn()->assertRedirect(route('dashboard'));

    expect(User::count())->toBe(1);
    $this->assertAuthenticatedAs($existing);
});

test('a Google account without a verified email is refused', function () {
    fakeGoogle(['email_verified' => false]);

    finishGoogleSignIn()
        ->assertRedirect('/login')
        ->assertSessionHasErrors('google');

    expect(User::count())->toBe(0);
    $this->assertGuest();
});

test('a declined Google sign-in says so and is not treated as an error', function () {
    Exceptions::fake();

    finishGoogleSignIn('error=access_denied')
        ->assertRedirect('/login')
        ->assertSessionHasErrors(['google' => 'Masuk dengan Google dibatalkan.']);

    Exceptions::assertNothingReported();
    $this->assertGuest();
});

test('a return without the session that started the sign-in asks the visitor to try again', function () {
    $this->get('/masuk/google/callback?code=one-time-code')
        ->assertRedirect('/login')
        ->assertSessionHasErrors(['google' => 'Sesi login sudah habis. Klik Masuk dengan Google sekali lagi.']);
    $this->assertGuest();
});

test('an unexpected Google failure is logged and the visitor sees a plain message', function () {
    Exceptions::fake();
    Http::fake(['project.supabase.co/*' => Http::response(['error' => 'invalid_grant'], 400)]);

    finishGoogleSignIn()
        ->assertRedirect('/login')
        ->assertSessionHasErrors(['google' => 'Gagal masuk dengan Google. Coba beberapa menit lagi.']);

    Exceptions::assertReported(fn (RequestException $exception) => $exception->response->status() === 400);
    $this->assertGuest();
});
