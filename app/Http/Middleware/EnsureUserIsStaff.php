<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The participant dashboard is for the committee only. Staff are the signed-in users whose email is listed in STAFF_EMAILS.
 */
class EnsureUserIsStaff
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->user()?->isStaff(), 403, 'Halaman ini hanya untuk panitia.');

        return $next($request);
    }
}
