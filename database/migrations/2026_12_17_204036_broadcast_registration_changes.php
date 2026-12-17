<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Supabase Realtime: every change to registrations sends a "changed" broadcast on the public "registrations"
 * channel, so the open home page and staff dashboard refresh themselves. Only the table name is sent, never row
 * data, so the table stays closed to the Data API (RLS without policies). Postgres only; SQLite has no Realtime.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION public.broadcast_registration_change() RETURNS trigger
            LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
            BEGIN
                PERFORM realtime.send(jsonb_build_object('table', TG_TABLE_NAME), 'changed', 'registrations', false);
                RETURN NULL;
            END
            $$;
            REVOKE EXECUTE ON FUNCTION public.broadcast_registration_change() FROM public, anon, authenticated;
            SQL);

        DB::statement(
            'CREATE TRIGGER registrations_broadcast_change AFTER INSERT OR UPDATE OR DELETE ON public.registrations '
            .'FOR EACH STATEMENT EXECUTE FUNCTION public.broadcast_registration_change()',
        );
    }

    public function down(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('DROP TRIGGER IF EXISTS registrations_broadcast_change ON public.registrations');
        DB::statement('DROP FUNCTION IF EXISTS public.broadcast_registration_change()');
    }
};
