import { Form, Head, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    destroy,
    update,
} from '@/actions/App/Http/Controllers/StaffRegistrationController';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useRegistrationChanges } from '@/hooks/use-registration-changes';
import { dashboard } from '@/routes';

type Row = {
    ticket_code: string;
    name: string;
    email: string;
    phone: string;
    character_name: string;
    category: string;
    notes: string | null;
    created_at: string;
};

type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Props = {
    registrations: Paginated<Row>;
    filters: { q: string; category: string };
    categories: string[];
    totals: Record<string, number>;
};

const SEARCH_DELAY_MS = 300;
const selectClass =
    'border-input bg-transparent h-9 rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
});

function formatDate(iso: string): string {
    const date = new Date(iso);

    return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

export default function Dashboard({
    registrations,
    filters,
    categories,
    totals,
}: Props) {
    const [search, setSearch] = useState(filters.q);
    const [category, setCategory] = useState(filters.category);
    const [editing, setEditing] = useState<Row | null>(null);
    const lastQuery = useRef({ q: filters.q, category: filters.category });

    const live = useRegistrationChanges(() =>
        router.reload({ only: ['registrations', 'totals'] }),
    );

    useEffect(() => {
        if (
            search === lastQuery.current.q &&
            category === lastQuery.current.category
        ) {
            return;
        }

        const timer = setTimeout(() => {
            lastQuery.current = { q: search, category };
            router.get(
                dashboard().url,
                { q: search || undefined, category: category || undefined },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    only: ['registrations', 'filters'],
                },
            );
        }, SEARCH_DELAY_MS);

        return () => clearTimeout(timer);
    }, [search, category]);

    function remove(row: Row) {
        if (
            window.confirm(
                `Hapus pendaftaran ${row.name} (${row.ticket_code})?`,
            )
        ) {
            router.delete(destroy(row.ticket_code).url, {
                preserveScroll: true,
            });
        }
    }

    return (
        <>
            <Head title="Peserta" />

            <div className="flex flex-1 flex-col gap-6 p-4">
                <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl font-semibold">Daftar Peserta</h1>
                    <Badge
                        variant={live ? 'default' : 'secondary'}
                        data-test="live-badge"
                    >
                        {live ? 'Live' : 'Tidak terhubung'}
                    </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="rounded-xl border p-4">
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="text-2xl font-semibold">
                            {totals.all ?? 0}
                        </p>
                    </div>
                    {categories.map((name) => (
                        <div key={name} className="rounded-xl border p-4">
                            <p className="text-sm text-muted-foreground">
                                {name}
                            </p>
                            <p className="text-2xl font-semibold">
                                {totals[name] ?? 0}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-3">
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Cari nama, email, karakter, atau kode tiket"
                        className="max-w-sm"
                        aria-label="Cari peserta"
                    />
                    <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        className={selectClass}
                        aria-label="Filter kategori"
                    >
                        <option value="">Semua kategori</option>
                        {categories.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full min-w-[820px] text-left text-sm">
                        <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
                            <tr>
                                <th className="px-4 py-3">Kode</th>
                                <th className="px-4 py-3">Nama</th>
                                <th className="px-4 py-3">Email</th>
                                <th className="px-4 py-3">HP</th>
                                <th className="px-4 py-3">Karakter</th>
                                <th className="px-4 py-3">Kategori</th>
                                <th className="px-4 py-3">Daftar</th>
                                <th className="px-4 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {registrations.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-10 text-center text-muted-foreground"
                                    >
                                        Belum ada peserta yang cocok.
                                    </td>
                                </tr>
                            )}
                            {registrations.data.map((row) => (
                                <tr key={row.ticket_code}>
                                    <td className="px-4 py-3 font-mono">
                                        {row.ticket_code}
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                        {row.name}
                                    </td>
                                    <td className="px-4 py-3">{row.email}</td>
                                    <td className="px-4 py-3">{row.phone}</td>
                                    <td className="px-4 py-3">
                                        {row.character_name}
                                    </td>
                                    <td className="px-4 py-3">
                                        {row.category}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        {formatDate(row.created_at)}
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setEditing(row)}
                                        >
                                            Edit
                                        </Button>{' '}
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => remove(row)}
                                            aria-label={`Hapus ${row.name}`}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>
                        Halaman {registrations.current_page} dari{' '}
                        {Math.max(registrations.last_page, 1)} ·{' '}
                        {registrations.total} peserta
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={registrations.prev_page_url === null}
                            onClick={() =>
                                registrations.prev_page_url &&
                                router.get(
                                    registrations.prev_page_url,
                                    {},
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            Sebelumnya
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={registrations.next_page_url === null}
                            onClick={() =>
                                registrations.next_page_url &&
                                router.get(
                                    registrations.next_page_url,
                                    {},
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            Berikutnya
                        </Button>
                    </div>
                </div>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent>
                    {editing && (
                        <Form
                            key={editing.ticket_code}
                            {...update.form(editing.ticket_code)}
                            options={{ preserveScroll: true }}
                            onSuccess={() => setEditing(null)}
                            className="grid gap-4"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <DialogHeader>
                                        <DialogTitle>
                                            Edit {editing.ticket_code}
                                        </DialogTitle>
                                        <DialogDescription>
                                            Kode tiket tidak bisa diubah.
                                        </DialogDescription>
                                    </DialogHeader>

                                    {(
                                        [
                                            ['name', 'Nama', editing.name],
                                            ['email', 'Email', editing.email],
                                            ['phone', 'No. HP', editing.phone],
                                            [
                                                'character_name',
                                                'Karakter',
                                                editing.character_name,
                                            ],
                                        ] as const
                                    ).map(([field, label, value]) => (
                                        <div key={field} className="grid gap-2">
                                            <Label htmlFor={`edit-${field}`}>
                                                {label}
                                            </Label>
                                            <Input
                                                id={`edit-${field}`}
                                                name={field}
                                                defaultValue={value}
                                                required
                                            />
                                            <InputError
                                                message={errors[field]}
                                            />
                                        </div>
                                    ))}

                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-category">
                                            Kategori
                                        </Label>
                                        <select
                                            id="edit-category"
                                            name="category"
                                            defaultValue={editing.category}
                                            className={selectClass}
                                        >
                                            {categories.map((name) => (
                                                <option key={name} value={name}>
                                                    {name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.category} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="edit-notes">
                                            Catatan
                                        </Label>
                                        <Input
                                            id="edit-notes"
                                            name="notes"
                                            defaultValue={editing.notes ?? ''}
                                        />
                                        <InputError message={errors.notes} />
                                    </div>

                                    <DialogFooter>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setEditing(null)}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing && <Spinner />}
                                            Simpan
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Peserta',
            href: dashboard(),
        },
    ],
};
