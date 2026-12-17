<?php

use App\Models\Registration;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    config(['festival.staff_emails' => ['panitia@example.com']]);
});

function staffUser(): User
{
    return User::factory()->create(['email' => 'Panitia@Example.com']);
}

test('guests are sent to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('signed-in visitors who are not staff cannot open the dashboard or change registrations', function () {
    $registration = Registration::factory()->create();
    $this->actingAs(User::factory()->create(['email' => 'orang@example.com']));

    $this->get(route('dashboard'))->assertForbidden();
    $this->put(route('dashboard.registrations.update', $registration), [])->assertForbidden();
    $this->delete(route('dashboard.registrations.destroy', $registration))->assertForbidden();

    expect(Registration::count())->toBe(1);
});

test('staff see the registrations with totals per category', function () {
    Registration::factory()->create(['category' => 'Solo']);
    Registration::factory()->count(2)->create(['category' => 'Duo']);
    $this->actingAs(staffUser());

    $this->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('registrations.data', 3)
        ->where('totals.all', 3)
        ->where('totals.Solo', 1)
        ->where('totals.Duo', 2));
});

test('staff can search and filter the registrations', function () {
    Registration::factory()->create(['name' => 'Budi Santoso', 'category' => 'Solo']);
    Registration::factory()->create(['name' => 'Citra Dewi', 'category' => 'Duo']);
    $this->actingAs(staffUser());

    $this->get(route('dashboard', ['q' => 'budi']))->assertInertia(fn (Assert $page) => $page
        ->has('registrations.data', 1)
        ->where('registrations.data.0.name', 'Budi Santoso'));

    $this->get(route('dashboard', ['category' => 'Duo']))->assertInertia(fn (Assert $page) => $page
        ->has('registrations.data', 1)
        ->where('registrations.data.0.name', 'Citra Dewi'));
});

test('staff can correct a registration without changing its ticket code', function () {
    $registration = Registration::factory()->create(['name' => 'Budi', 'category' => 'Solo']);
    $ticketCode = $registration->ticket_code;
    $this->actingAs(staffUser());

    $this->put(route('dashboard.registrations.update', $registration), [
        'name' => 'Budi Santoso',
        'email' => $registration->email,
        'phone' => '081234567890',
        'character_name' => 'Kapten Lamun',
        'category' => 'Duo',
        'notes' => 'Bawa properti besar',
        'ticket_code' => 'DUGONG-HACKED',
    ])->assertRedirect();

    $registration->refresh();
    expect($registration->name)->toBe('Budi Santoso')
        ->and($registration->category)->toBe('Duo')
        ->and($registration->ticket_code)->toBe($ticketCode);
});

test('a correction is rejected when the email belongs to another registration or the data is invalid', function () {
    $other = Registration::factory()->create(['email' => 'lain@example.com']);
    $registration = Registration::factory()->create();
    $this->actingAs(staffUser());

    $this->put(route('dashboard.registrations.update', $registration), [
        'name' => $registration->name,
        'email' => 'lain@example.com',
        'phone' => 'abc',
        'character_name' => $registration->character_name,
        'category' => 'Raja',
    ])->assertSessionHasErrors(['email', 'phone', 'category']);

    expect($other->fresh()->email)->toBe('lain@example.com');
});

test('staff can delete a registration', function () {
    $registration = Registration::factory()->create();
    $this->actingAs(staffUser());

    $this->delete(route('dashboard.registrations.destroy', $registration))->assertRedirect();

    expect(Registration::count())->toBe(0);
});
