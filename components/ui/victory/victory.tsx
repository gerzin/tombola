'use client';

import { useEffect, useRef } from 'react';
import { Confetti } from '@/components/ui/confetti/confetti';
import type { Win } from '@/lib/tombola/prizes';
import { useLanguage } from '@/lib/i18n/use-language';

const CELEBRATION_MS = 2800;

interface CelebrationProps {
    win: Win;
    onDone: () => void;
}

/** A short banner for ambo, terno, quaterna and cinquina. It goes away by itself. */
export function PrizeCelebration({ win, onDone }: CelebrationProps) {
    const { t } = useLanguage();

    useEffect(() => {
        const id = setTimeout(onDone, CELEBRATION_MS);
        return () => clearTimeout(id);
    }, [win, onDone]);

    return (
        <div
            role="status"
            className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4"
        >
            <p className="animate-pop rounded-full border border-gold-light/60 bg-ink/95 px-6 py-3 text-center shadow-[0_12px_40px_-8px_rgb(226_177_90/0.6)] motion-reduce:animate-none">
                <span className="font-display text-2xl font-bold text-gold-light">
                    {win.prize.name}!
                </span>
                <span className="ml-2 text-cream/80">{t.prizes.with(win.number)}</span>
            </p>
        </div>
    );
}

interface TombolaVictoryProps {
    win: Win | null;
    onClose: () => void;
}

/** The big moment: someone made tombola. Confetti and a card with the winning number. */
export function TombolaVictory({ win, onClose }: TombolaVictoryProps) {
    const { t } = useLanguage();
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (win && !dialog.open) dialog.showModal();
        else if (!win && dialog.open) dialog.close();
    }, [win]);

    return (
        <dialog
            ref={ref}
            aria-labelledby="victory-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="m-auto w-[min(26rem,calc(100vw-2rem))] overflow-visible bg-transparent p-0 text-cream backdrop:bg-black/75 backdrop:backdrop-blur-sm"
        >
            {win && <Confetti />}
            <div className="relative z-20 animate-pop rounded-3xl border border-gold/50 bg-ink p-8 text-center shadow-[0_24px_80px_-12px_rgb(226_177_90/0.5)] motion-reduce:animate-none">
                <p className="text-5xl" aria-hidden="true">
                    🎉
                </p>
                <h2
                    id="victory-title"
                    className="mt-3 font-display text-6xl font-bold tracking-tight text-gold-light"
                >
                    Tombola!
                </h2>
                <p className="mt-3 text-lg">
                    {t.prizes.madeWith} <strong className="text-gold-light">{win?.number}</strong>
                </p>
                <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 w-full cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold py-3 font-bold text-ink transition hover:brightness-110 active:scale-[0.98]"
                >
                    {t.prizes.hooray}
                </button>
            </div>
        </dialog>
    );
}
