'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/lib/i18n/use-language';

interface LeaveDialogProps {
    open: boolean;
    onStay: () => void;
    onLeave: () => void;
}

export function LeaveDialog({ open, onStay, onLeave }: LeaveDialogProps) {
    const { t } = useLanguage();
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby="leave-dialog-title"
            onCancel={(event) => {
                event.preventDefault();
                onStay();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onStay();
            }}
            className="m-auto w-[min(23rem,calc(100vw-2rem))] animate-rise rounded-3xl border border-cream/10 bg-ink p-0 text-cream shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm motion-reduce:animate-none"
        >
            <div className="p-6 text-center">
                <h2 id="leave-dialog-title" className="font-display text-2xl font-bold">
                    {t.leave.title}
                </h2>
                <p className="mt-2 text-sm text-cream/60">{t.leave.text}</p>
                <div className="mt-6 flex flex-col gap-2">
                    <button
                        type="button"
                        onClick={onStay}
                        className="cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold py-3 font-bold text-ink transition hover:brightness-110 active:scale-[0.98]"
                    >
                        {t.leave.stay}
                    </button>
                    <button
                        type="button"
                        onClick={onLeave}
                        className="cursor-pointer rounded-2xl border border-cream/15 py-3 font-semibold text-cream/70 transition-colors hover:border-crimson hover:bg-crimson hover:text-white"
                    >
                        {t.leave.leave}
                    </button>
                </div>
            </div>
        </dialog>
    );
}
