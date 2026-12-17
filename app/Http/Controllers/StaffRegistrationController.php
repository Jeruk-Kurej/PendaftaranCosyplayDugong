<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateRegistrationRequest;
use App\Models\Registration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The committee's view of the participants: search, filter, correct and remove registrations.
 */
class StaffRegistrationController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim($request->string('q')->value());
        $category = $request->string('category')->value();

        $registrations = Registration::query()
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search) {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], $search).'%';

                $query->whereLike('name', $like)
                    ->orWhereLike('email', $like)
                    ->orWhereLike('character_name', $like)
                    ->orWhereLike('ticket_code', $like);
            }))
            ->when(in_array($category, Registration::CATEGORIES, true), fn ($query) => $query->where('category', $category))
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Registration $registration) => $registration->only([
                'ticket_code', 'name', 'email', 'phone', 'character_name', 'category', 'notes', 'created_at',
            ]));

        return Inertia::render('dashboard', [
            'registrations' => $registrations,
            'filters' => ['q' => $search, 'category' => $category],
            'categories' => Registration::CATEGORIES,
            'totals' => [
                'all' => Registration::count(),
                ...Registration::query()->selectRaw('category, count(*) as total')->groupBy('category')->pluck('total', 'category')->all(),
            ],
        ]);
    }

    public function update(UpdateRegistrationRequest $request, Registration $registration): RedirectResponse
    {
        $registration->update($request->validated());

        return back();
    }

    public function destroy(Registration $registration): RedirectResponse
    {
        $registration->delete();

        return back();
    }
}
