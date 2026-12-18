import { Link } from '@inertiajs/react';
import { OceanPage } from '@/components/dugong/ocean';
import { festival } from '@/lib/festival';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/** Halaman masuk dan daftar memakai tema laut yang sama dengan halaman festival. Kartu diberi `dark` supaya input dan tombol bawaan terbaca di atas kaca. */
export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <OceanPage>
            <div className="relative z-10 flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
                <Link
                    href={home()}
                    className="text-lg font-bold tracking-tight"
                >
                    🌊 {festival.name}
                </Link>

                <div className="glass dark w-full max-w-sm rounded-3xl p-6 shadow-2xl sm:p-8">
                    <div className="flex flex-col gap-8">
                        <div className="space-y-2 text-center">
                            <h1 className="text-2xl font-extrabold">{title}</h1>
                            <p className="text-sm text-white/70">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </div>
            </div>
        </OceanPage>
    );
}
