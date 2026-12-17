import { usePage } from '@inertiajs/react';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';

/** Beberapa perubahan berturut-turut, misalnya panitia menghapus banyak data, cukup memuat ulang sekali. */
const REFRESH_DELAY_MS = 800;

let client: SupabaseClient | null = null;

function supabaseClient(url: string, publishableKey: string): SupabaseClient {
    client ??= createClient(url, publishableKey, {
        auth: { persistSession: false },
    });

    return client;
}

/**
 * Supabase Realtime: memanggil `onChange` setiap data pendaftaran berubah di database.
 * Database hanya mengirim nama tabel yang berubah lewat channel "registrations", bukan isi datanya.
 * Mengembalikan true selama terhubung ke channel, untuk lencana "Live".
 */
export function useRegistrationChanges(onChange: () => void): boolean {
    const { supabase } = usePage().props;
    const latest = useRef(onChange);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        latest.current = onChange;
    });

    useEffect(() => {
        if (supabase === null) {
            return;
        }

        const realtime = supabaseClient(supabase.url, supabase.publishableKey);
        let timer: ReturnType<typeof setTimeout> | undefined;

        const channel = realtime
            .channel('registrations')
            .on('broadcast', { event: 'changed' }, () => {
                clearTimeout(timer);
                timer = setTimeout(() => latest.current(), REFRESH_DELAY_MS);
            })
            .subscribe((status) => setConnected(status === 'SUBSCRIBED'));

        return () => {
            clearTimeout(timer);
            setConnected(false);
            void realtime.removeChannel(channel);
        };
    }, [supabase]);

    return connected;
}
