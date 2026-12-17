<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('staff can visit the dashboard', function () {
    config(['festival.staff_emails' => ['panitia@example.com']]);
    $this->actingAs(User::factory()->create(['email' => 'panitia@example.com']));

    $this->get(route('dashboard'))->assertOk();
});
