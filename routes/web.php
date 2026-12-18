<?php

use App\Http\Controllers\Auth\GoogleLoginController;
use App\Http\Controllers\FestivalController;
use App\Http\Controllers\RegistrationController;
use App\Http\Controllers\StaffRegistrationController;
use App\Models\Registration;
use Illuminate\Support\Facades\Route;

Route::get('/', [FestivalController::class, 'home'])->name('home');
Route::inertia('/tentang', 'about')->name('about');
Route::inertia('/jadwal', 'schedule')->name('schedule');
Route::inertia('/galeri', 'gallery')->name('gallery');
Route::inertia('/faq', 'faq')->name('faq');

Route::inertia('/panitia', 'panitia', ['categories' => Registration::CATEGORIES])->name('panel');

Route::get('/daftar', [RegistrationController::class, 'create'])->name('registration');
Route::post('/daftar', [RegistrationController::class, 'store'])->name('registration.store');
Route::get('/tiket/{registration}', [RegistrationController::class, 'success'])->name('registration.success');

Route::get('/masuk/google', [GoogleLoginController::class, 'redirect'])->middleware('guest')->name('google.redirect');
Route::get('/masuk/google/callback', [GoogleLoginController::class, 'callback'])->name('google.callback');

Route::middleware(['auth', 'verified', 'staff'])->group(function () {
    Route::get('dashboard', [StaffRegistrationController::class, 'index'])->name('dashboard');
    Route::put('dashboard/peserta/{registration}', [StaffRegistrationController::class, 'update'])->name('dashboard.registrations.update');
    Route::delete('dashboard/peserta/{registration}', [StaffRegistrationController::class, 'destroy'])->name('dashboard.registrations.destroy');
});

require __DIR__.'/settings.php';
