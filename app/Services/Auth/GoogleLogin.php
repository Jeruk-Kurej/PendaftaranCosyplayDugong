<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Str;

/**
 * Turns a verified Google profile into the local user that signs in. A first-time visitor gets an account with an
 * unusable random password; whether they may open the staff dashboard is decided separately by `User::isStaff()`.
 */
class GoogleLogin
{
    /**
     * @throws GoogleLoginRejected
     */
    public function resolve(GoogleProfile $profile): User
    {
        if ($profile->googleId === '' || $profile->email === null || ! $profile->emailVerified) {
            throw new GoogleLoginRejected('Akun Google ini belum punya email yang terverifikasi.');
        }

        $user = User::firstWhere('email', Str::lower($profile->email));

        if ($user === null) {
            $user = new User([
                'name' => $profile->name ?: Str::before($profile->email, '@'),
                'email' => Str::lower($profile->email),
                'password' => Str::random(40),
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
        } elseif ($user->email_verified_at === null) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return $user;
    }
}
