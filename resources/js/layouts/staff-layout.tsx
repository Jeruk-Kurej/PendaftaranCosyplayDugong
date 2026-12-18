import type { ReactNode } from 'react';
import FestivalLayout from '@/layouts/festival-layout';

/** Dashboard panitia: bingkai festival (tema laut) dengan isi shadcn berwarna gelap di atas kaca. */
export default function StaffLayout({ children }: { children: ReactNode }) {
    return (
        <FestivalLayout>
            <section className="mx-auto max-w-6xl px-6 pt-4 pb-24">
                <div className="glass dark rounded-3xl p-4 text-foreground shadow-2xl sm:p-8">
                    {children}
                </div>
            </section>
        </FestivalLayout>
    );
}
