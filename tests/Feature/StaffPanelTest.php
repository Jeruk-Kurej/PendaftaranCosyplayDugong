<?php

use App\Models\Registration;
use Inertia\Testing\AssertableInertia as Assert;

test('the supabase staff panel page is public and receives the categories', function () {
    $this->get(route('panel'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('panitia')
            ->where('categories', Registration::CATEGORIES));
});
