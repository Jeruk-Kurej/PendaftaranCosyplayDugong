<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Lets the staff panel talk to Supabase directly through supabase-js. The registrations table stays closed to
 * anon; a signed-in Supabase Auth user may read, update and delete only when the email is in staff_members AND
 * confirmed, so signing up with someone else's email gives no access. Postgres only.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            CREATE TABLE IF NOT EXISTS public.staff_members (email text PRIMARY KEY CHECK (email = lower(email)));
            ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

            CREATE OR REPLACE FUNCTION public.is_staff() RETURNS boolean
            LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
                SELECT EXISTS (
                    SELECT 1
                    FROM auth.users AS u
                    JOIN public.staff_members AS s ON s.email = lower(u.email)
                    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
                )
            $$;
            REVOKE EXECUTE ON FUNCTION public.is_staff() FROM public, anon;
            GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

            CREATE POLICY staff_select_registrations ON public.registrations FOR SELECT TO authenticated
                USING ((SELECT public.is_staff()));
            CREATE POLICY staff_update_registrations ON public.registrations FOR UPDATE TO authenticated
                USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
            CREATE POLICY staff_delete_registrations ON public.registrations FOR DELETE TO authenticated
                USING ((SELECT public.is_staff()));
            SQL);

        foreach (config('festival.staff_emails', []) as $email) {
            DB::table('staff_members')->insertOrIgnore(['email' => strtolower($email)]);
        }
    }

    public function down(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            DROP POLICY IF EXISTS staff_select_registrations ON public.registrations;
            DROP POLICY IF EXISTS staff_update_registrations ON public.registrations;
            DROP POLICY IF EXISTS staff_delete_registrations ON public.registrations;
            DROP FUNCTION IF EXISTS public.is_staff();
            DROP TABLE IF EXISTS public.staff_members;
            SQL);
    }
};
