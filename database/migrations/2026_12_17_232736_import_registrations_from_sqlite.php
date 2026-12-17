<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * One-time move of the registrations that were collected while the live site still ran on SQLite. It only runs on
 * Postgres, only when database/database.sqlite exists and the Postgres table is still empty, and it never fails
 * the deploy: a problem is reported to the log and the site keeps working with an empty list.
 */
return new class extends Migration
{
    /** A failed statement would abort a Postgres transaction, so the import manages its own. */
    public bool $withinTransaction = false;

    public function up(): void
    {
        $path = database_path('database.sqlite');

        if (DB::connection()->getDriverName() !== 'pgsql' || ! is_file($path) || DB::table('registrations')->exists()) {
            return;
        }

        try {
            config(['database.connections.legacy_sqlite' => [
                'driver' => 'sqlite',
                'database' => $path,
                'prefix' => '',
                'foreign_key_constraints' => false,
            ]]);

            $legacy = DB::connection('legacy_sqlite');

            if (! $legacy->getSchemaBuilder()->hasTable('registrations')) {
                return;
            }

            $rows = $legacy->table('registrations')->orderBy('id')->get()->map(fn (object $row) => (array) $row)->all();

            if ($rows === []) {
                return;
            }

            DB::transaction(function () use ($rows) {
                foreach (array_chunk($rows, 100) as $chunk) {
                    DB::table('registrations')->insert($chunk);
                }

                DB::statement("SELECT setval(pg_get_serial_sequence('registrations', 'id'), (SELECT max(id) FROM registrations))");
            });
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    public function down(): void
    {
        //
    }
};
