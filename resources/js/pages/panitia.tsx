import { Head, usePage } from '@inertiajs/react';
import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRegistrationChanges } from '@/hooks/use-registration-changes';
import FestivalLayout from '@/layouts/festival-layout';
import { panelClient } from '@/lib/supabase';

type Row = {
    id: number;
    ticket_code: string;
    name: string;
    email: string;
    phone: string;
    character_name: string;
    category: string;
    notes: string | null;
    created_at: string;
};

const fieldClass =
    'w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-white placeholder:text-white/40 outline-none focus:border-teal-300';
const buttonClass =
    'rounded-full bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-teal-300 disabled:opacity-60';
const ghostClass =
    'rounded-full border border-white/25 px-4 py-2 text-sm text-white/90 transition hover:bg-white/10';

/**
 * Panel panitia yang berbicara langsung ke Supabase lewat supabase-js: login dengan Supabase Auth (email dan
 * kata sandi, atau Google), lalu baca, ubah dan hapus data. Hak aksesnya dijaga RLS di database, bukan di sini.
 */
export default function Panitia({ categories }: { categories: string[] }) {
    const { supabase: config } = usePage().props;
    const [session, setSession] = useState<Session | null>(null);
    const [ready, setReady] = useState(false);
    const [isStaff, setIsStaff] = useState<boolean | null>(null);
    const [rows, setRows] = useState<Row[]>([]);
    const [message, setMessage] = useState<string | null>(null);
    const [editing, setEditing] = useState<Row | null>(null);

    const client = config
        ? panelClient(config.url, config.publishableKey)
        : null;

    useEffect(() => {
        if (client === null) {
            return;
        }

        void client.auth.getSession().then(({ data }) => {
            setSession(data.session);
            setReady(true);
        });

        const { data } = client.auth.onAuthStateChange((_event, next) =>
            setSession(next),
        );

        return () => data.subscription.unsubscribe();
    }, [client]);

    const load = useCallback(async () => {
        if (client === null || session === null) {
            return;
        }

        const { data: staff } = await client.rpc('is_staff');
        setIsStaff(staff === true);

        if (staff !== true) {
            return;
        }

        const { data, error } = await client
            .from('registrations')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            setMessage(error.message);

            return;
        }

        setRows(data as Row[]);
    }, [client, session]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void load();
    }, [load]);

    const live = useRegistrationChanges(() => void load());

    async function signIn(
        event: FormEvent<HTMLFormElement>,
        mode: 'in' | 'up',
    ) {
        event.preventDefault();

        if (client === null) {
            return;
        }

        const form = new FormData(event.currentTarget);
        const credentials = {
            email: form.get('email') as string,
            password: form.get('password') as string,
        };
        const { error } =
            mode === 'in'
                ? await client.auth.signInWithPassword(credentials)
                : await client.auth.signUp(credentials);

        setMessage(
            error
                ? error.message
                : mode === 'up'
                  ? 'Akun dibuat. Cek email untuk konfirmasi, lalu masuk.'
                  : null,
        );
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (client === null || editing === null) {
            return;
        }

        const form = new FormData(event.currentTarget);
        const { error } = await client
            .from('registrations')
            .update({
                name: form.get('name') as string,
                phone: form.get('phone') as string,
                character_name: form.get('character_name') as string,
                category: form.get('category') as string,
            })
            .eq('id', editing.id);

        setMessage(error ? error.message : 'Data peserta disimpan.');
        setEditing(null);
        await load();
    }

    async function remove(row: Row) {
        if (
            client === null ||
            !window.confirm(`Hapus pendaftaran ${row.name}?`)
        ) {
            return;
        }

        const { error } = await client
            .from('registrations')
            .delete()
            .eq('id', row.id);

        setMessage(error ? error.message : 'Pendaftaran dihapus.');
        await load();
    }

    return (
        <FestivalLayout>
            <Head title="Panel Panitia" />

            <section className="mx-auto max-w-6xl px-6 pt-8 pb-24">
                <div className="glass rounded-3xl p-6 shadow-2xl sm:p-10">
                    <p className="text-sm font-semibold tracking-widest text-teal-200 uppercase">
                        Panitia · Supabase
                    </p>
                    <h1 className="mt-2 text-4xl font-extrabold">
                        Panel Panitia
                    </h1>

                    {message && (
                        <p
                            role="status"
                            className="mt-4 rounded-xl bg-white/10 px-4 py-2 text-sm"
                        >
                            {message}
                        </p>
                    )}

                    {client === null && (
                        <p className="mt-6 text-white/70">
                            Supabase belum dikonfigurasi di server ini.
                        </p>
                    )}

                    {client !== null && ready && session === null && (
                        <div className="mt-6 grid max-w-md gap-4">
                            <form
                                onSubmit={(event) => void signIn(event, 'in')}
                                className="grid gap-3"
                            >
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    placeholder="Email"
                                    className={fieldClass}
                                />
                                <input
                                    name="password"
                                    type="password"
                                    required
                                    minLength={6}
                                    placeholder="Kata sandi"
                                    className={fieldClass}
                                />
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="submit"
                                        className={buttonClass}
                                    >
                                        Masuk
                                    </button>
                                    <button
                                        type="button"
                                        className={ghostClass}
                                        onClick={(event) => {
                                            const form =
                                                event.currentTarget.form;

                                            if (form?.reportValidity()) {
                                                void signIn(
                                                    {
                                                        preventDefault() {},
                                                        currentTarget: form,
                                                    } as FormEvent<HTMLFormElement>,
                                                    'up',
                                                );
                                            }
                                        }}
                                    >
                                        Buat akun
                                    </button>
                                </div>
                            </form>
                            <button
                                type="button"
                                className={ghostClass}
                                onClick={() =>
                                    void client.auth.signInWithOAuth({
                                        provider: 'google',
                                        options: {
                                            redirectTo:
                                                window.location.origin +
                                                '/panitia',
                                        },
                                    })
                                }
                            >
                                Masuk dengan Google
                            </button>
                        </div>
                    )}

                    {session !== null && (
                        <div className="mt-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-white/80">
                                    Masuk sebagai {session.user.email}
                                    {isStaff && (
                                        <span className="ml-3 rounded-full bg-teal-400/20 px-3 py-1 text-xs text-teal-200">
                                            {live ? 'Live' : 'Tidak terhubung'}
                                        </span>
                                    )}
                                </p>
                                <button
                                    type="button"
                                    className={ghostClass}
                                    onClick={() => void client?.auth.signOut()}
                                >
                                    Keluar
                                </button>
                            </div>

                            {isStaff === false && (
                                <p className="mt-6 text-rose-200">
                                    Akun ini bukan panitia, jadi tidak bisa
                                    melihat data peserta.
                                </p>
                            )}

                            {isStaff && (
                                <div className="mt-6 overflow-x-auto">
                                    <table className="w-full min-w-[720px] text-left text-sm">
                                        <thead className="text-white/60">
                                            <tr>
                                                <th className="py-2">Tiket</th>
                                                <th>Nama</th>
                                                <th>Karakter</th>
                                                <th>Kategori</th>
                                                <th>Telepon</th>
                                                <th />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rows.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="border-t border-white/10"
                                                >
                                                    <td className="py-2 font-mono text-xs">
                                                        {row.ticket_code}
                                                    </td>
                                                    <td>{row.name}</td>
                                                    <td>
                                                        {row.character_name}
                                                    </td>
                                                    <td>{row.category}</td>
                                                    <td>{row.phone}</td>
                                                    <td className="space-x-2 text-right">
                                                        <button
                                                            type="button"
                                                            className={
                                                                ghostClass
                                                            }
                                                            onClick={() =>
                                                                setEditing(row)
                                                            }
                                                        >
                                                            Ubah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={
                                                                ghostClass
                                                            }
                                                            onClick={() =>
                                                                void remove(row)
                                                            }
                                                        >
                                                            Hapus
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {rows.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={6}
                                                        className="py-6 text-center text-white/60"
                                                    >
                                                        Belum ada peserta.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {editing && (
                                <form
                                    key={editing.id}
                                    onSubmit={(event) => void save(event)}
                                    className="mt-6 grid max-w-xl gap-3 rounded-2xl bg-white/5 p-5"
                                >
                                    <h2 className="font-semibold">
                                        Ubah {editing.ticket_code}
                                    </h2>
                                    <input
                                        name="name"
                                        defaultValue={editing.name}
                                        required
                                        className={fieldClass}
                                    />
                                    <input
                                        name="phone"
                                        defaultValue={editing.phone}
                                        required
                                        className={fieldClass}
                                    />
                                    <input
                                        name="character_name"
                                        defaultValue={editing.character_name}
                                        required
                                        className={fieldClass}
                                    />
                                    <select
                                        name="category"
                                        defaultValue={editing.category}
                                        className={fieldClass}
                                    >
                                        {categories.map((category) => (
                                            <option
                                                key={category}
                                                value={category}
                                                className="text-slate-900"
                                            >
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            className={buttonClass}
                                        >
                                            Simpan
                                        </button>
                                        <button
                                            type="button"
                                            className={ghostClass}
                                            onClick={() => setEditing(null)}
                                        >
                                            Batal
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}
                </div>
            </section>
        </FestivalLayout>
    );
}
