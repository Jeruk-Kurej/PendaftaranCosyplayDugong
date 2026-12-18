import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

/** Satu klien untuk panel panitia: sesi login Supabase Auth disimpan di browser. */
export function panelClient(
    url: string,
    publishableKey: string,
): SupabaseClient {
    client ??= createClient(url, publishableKey);

    return client;
}
