'use client';

import { useEffect, useRef, useState } from 'react';
import { type Prize, PRIZES, type Win } from '@/lib/tombola/prizes';
import { useLanguage } from '@/lib/i18n/use-language';

// Whoever wins calls it right away, so the last few numbers are enough to choose from.
const NUMBERS_TO_CHOOSE = 10;

interface PrizesProps {
    wins: Win[];
    extractedNumbers: number[];
    onWin: (prize: Prize, number: number) => void;
    onUndo: () => void;
    /** Called when someone starts or stops checking a win, so the game can wait. */
    onCheckingChange: (checking: boolean) => void;
}

/** Ambo, terno, quaterna, cinquina and tombola: the number each was made with, and the button for the next. */
export function Prizes({ wins, extractedNumbers, onWin, onUndo, onCheckingChange }: PrizesProps) {
    const { t } = useLanguage();
    const [checking, setChecking] = useState<Prize | null>(null);
    const next = PRIZES[wins.length];

    const openDialog = (prize: Prize) => {
        setChecking(prize);
        onCheckingChange(true);
    };

    const closeDialog = () => {
        setChecking(null);
        onCheckingChange(false);
    };

    return (
        <section className="panel px-3 py-2.5 lg:px-4">
            <div className="mb-1.5 flex items-center justify-between">
                <h2 className="text-[10px] font-semibold tracking-widest text-cream/45 uppercase">
                    {t.prizes.title}
                </h2>
                {wins.length > 0 && (
                    <button
                        type="button"
                        onClick={onUndo}
                        className="cursor-pointer text-xs text-cream/50 underline-offset-2 transition-colors hover:text-cream hover:underline"
                    >
                        {t.prizes.undo}
                    </button>
                )}
            </div>

            <ol className="grid grid-cols-5 gap-1.5">
                {PRIZES.map((prize, index) => {
                    const win = wins[index];
                    if (win) {
                        return (
                            <li
                                key={prize.id}
                                className="flex min-w-0 animate-pop flex-col items-center justify-center rounded-xl bg-gradient-to-b from-gold-light to-gold px-1 py-1.5 text-ink motion-reduce:animate-none"
                            >
                                <span className="text-xs font-bold lg:text-sm">{prize.name}</span>
                                <span className="w-full truncate text-center text-[11px] text-ink/70">
                                    {t.prizes.with(win.number)}
                                </span>
                            </li>
                        );
                    }

                    if (prize === next) {
                        // A prize can't be won before enough numbers are out, e.g. a terno needs three.
                        const tooEarly = extractedNumbers.length < prize.numbers;
                        return (
                            <li key={prize.id} className="flex">
                                <button
                                    type="button"
                                    onClick={() => openDialog(prize)}
                                    disabled={tooEarly}
                                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-gold/60 bg-gold/10 px-1 py-1.5 text-gold-light transition hover:bg-gold/20 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                    <span className="text-xs font-bold lg:text-sm">
                                        {prize.name}
                                    </span>
                                    <span className="text-[11px] text-gold-light/70">
                                        {t.prizes.mark}
                                    </span>
                                </button>
                            </li>
                        );
                    }

                    return (
                        <li
                            key={prize.id}
                            className="flex flex-col items-center justify-center rounded-xl bg-black/25 px-1 py-1.5 text-cream/35"
                        >
                            <span className="text-xs font-bold lg:text-sm">{prize.name}</span>
                            <span className="text-[11px]">&nbsp;</span>
                        </li>
                    );
                })}
            </ol>

            <PrizeDialog
                prize={checking}
                numbers={extractedNumbers.slice(-NUMBERS_TO_CHOOSE).reverse()}
                onCancel={closeDialog}
                onChoose={(number) => {
                    if (checking) onWin(checking, number);
                    closeDialog();
                }}
            />
        </section>
    );
}

interface PrizeDialogProps {
    prize: Prize | null;
    /** The numbers to choose from, starting from the last extracted. */
    numbers: number[];
    onCancel: () => void;
    onChoose: (number: number) => void;
}

/** Asks which number the prize was made with. It is nearly always the last one, shown bigger. */
function PrizeDialog({ prize, numbers, onCancel, onChoose }: PrizeDialogProps) {
    const { t } = useLanguage();
    const ref = useRef<HTMLDialogElement>(null);
    const [last, ...previous] = numbers;

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (prize && !dialog.open) dialog.showModal();
        else if (!prize && dialog.open) dialog.close();
    }, [prize]);

    return (
        <dialog
            ref={ref}
            aria-labelledby="prize-dialog-title"
            onCancel={(event) => {
                event.preventDefault();
                onCancel();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onCancel();
            }}
            className="m-auto w-[min(23rem,calc(100vw-2rem))] animate-rise rounded-3xl border border-cream/10 bg-ink p-0 text-cream shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm motion-reduce:animate-none"
        >
            <div className="p-6 text-center">
                <h2 id="prize-dialog-title" className="font-display text-2xl font-bold">
                    {prize && t.prizes.question(prize.name)}
                </h2>
                <button
                    type="button"
                    onClick={() => onChoose(last)}
                    className="mt-5 w-full cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold py-3 text-ink transition hover:brightness-110 active:scale-[0.98]"
                >
                    <span className="block font-display text-5xl font-bold tabular-nums">
                        {last}
                    </span>
                    <span className="text-sm font-semibold text-ink/70">{t.prizes.last}</span>
                </button>

                <p className="mt-5 text-sm text-cream/60">{t.prizes.previous}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                    {previous.map((number) => (
                        <button
                            key={number}
                            type="button"
                            onClick={() => onChoose(number)}
                            className="size-11 cursor-pointer rounded-full border border-cream/15 bg-cream/5 font-bold tabular-nums transition-colors hover:border-gold hover:text-gold-light"
                        >
                            {number}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={onCancel}
                    className="mt-6 w-full cursor-pointer rounded-2xl border border-cream/15 py-3 font-semibold text-cream/70 transition-colors hover:border-cream/40 hover:text-cream"
                >
                    {t.prizes.cancel}
                </button>
            </div>
        </dialog>
    );
}
