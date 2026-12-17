<?php

// Data acara untuk email. Jaga agar tetap sama dengan resources/js/lib/festival.ts.
return [
    'name' => 'Dugong Cosplay Fest',
    'tagline' => 'Selami dunia sang sapi laut!',
    'date' => 'Sabtu, 14 Maret 2027',
    'time' => '09.00 – 21.00 WIB',
    'venue' => 'Lokasi akan diumumkan',
    'instagram' => '@dugongcosplayfest',

    // Email panitia yang boleh membuka dashboard peserta, dipisah koma di STAFF_EMAILS.
    'staff_emails' => array_values(array_filter(array_map(
        fn (string $email) => strtolower(trim($email)),
        explode(',', (string) env('STAFF_EMAILS', '')),
    ))),

    'schedule' => [
        ['time' => '09.00', 'title' => 'Registrasi Ulang & Check-in', 'description' => 'Tunjukkan kode tiket di meja registrasi.'],
        ['time' => '10.00', 'title' => 'Pembukaan', 'description' => 'Sambutan panitia dan pembukaan festival.'],
        ['time' => '11.00', 'title' => 'Photo Spot Bawah Laut', 'description' => 'Sesi foto bebas di area bertema samudra.'],
        ['time' => '13.00', 'title' => 'Lomba Solo & Duo', 'description' => 'Penampilan panggung kategori Solo dan Duo.'],
        ['time' => '16.00', 'title' => 'Lomba Grup', 'description' => 'Penampilan panggung kategori Grup.'],
        ['time' => '19.30', 'title' => 'Pengumuman Pemenang', 'description' => 'Penyerahan penghargaan untuk semua kategori.'],
    ],
];
