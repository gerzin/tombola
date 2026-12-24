'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/ui/card/card';
import Stack from '@/components/ui/card/stack';

import { generateBoard, generateSheet } from '@/lib/tombola/boards';
import { buildBoardsPdf, cardLabel, Mode, TEXT_MAX_LENGTH, Unit } from '@/lib/tombola/pdf';
import type { Texts } from '@/lib/i18n/it';
import { useLanguage } from '@/lib/i18n/use-language';

const LIMITS: Record<Mode, { min: number; max: number }> = {
    cards: { min: 1, max: 200 },
    sheets: { min: 1, max: 200 },
};

const LABEL = 'mb-2 block text-sm font-semibold text-cream/80';
const HINT = 'mt-1.5 text-xs text-cream/45';
const FIELD =
    'w-full rounded-xl border border-cream/10 bg-black/35 px-4 py-2.5 text-base text-cream outline-none transition-colors placeholder:text-cream/30 focus:border-gold/70';

function createUnits(mode: Mode, count: number): Unit[] {
    if (mode === 'sheets') {
        const sheets = generateSheet();
        return Array.from({ length: count }, () => [...sheets.next().value]);
    }
    const boards = generateBoard();
    return Array.from({ length: count }, () => [boards.next().value]);
}

const PREVIEW_UNITS: Record<Mode, number> = { cards: 4, sheets: 1 };
const CARDS_PER_PAGE = 12;
const SHEETS_PER_PAGE = 2;
const TILTS = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1'];

function summary(mode: Mode, count: number, t: Texts) {
    const pages = Math.ceil(count / (mode === 'cards' ? CARDS_PER_PAGE : SHEETS_PER_PAGE));
    const what = mode === 'cards' ? t.boards.cardsAmount(count) : t.boards.sheetsAmount(count);
    return `${what} · ${t.boards.pagesAmount(pages)}`;
}

export default function BoardsPage() {
    const { t } = useLanguage();
    const [mode, setMode] = useState<Mode>('cards');
    const [count, setCount] = useState(12);
    const [countInput, setCountInput] = useState('12');
    const [text, setText] = useState('');
    // Sample shown as a preview, tagged with the mode it was generated for so it can never be shown under another mode.
    const [preview, setPreview] = useState<{ mode: Mode; units: Unit[] } | null>(null);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        // Must run after mount: Math.random() during prerender breaks the build and hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreview({ mode, units: createUnits(mode, PREVIEW_UNITS[mode]) });
    }, [mode]);

    const handleModeChange = (next: Mode) => {
        const nextCount = Math.min(Math.max(count, LIMITS[next].min), LIMITS[next].max);
        setMode(next);
        setCount(nextCount);
        setCountInput(String(nextCount));
    };

    const handleDownload = async () => {
        setDownloading(true);
        try {
            const bytes = await buildBoardsPdf(mode, text, createUnits(mode, count), t.pdf);
            const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = mode === 'cards' ? t.pdf.cardsFile : t.pdf.sheetsFile;
            link.click();
            URL.revokeObjectURL(url);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <>
            <main className="flex flex-1 flex-col justify-center bg-stage">
                <section className="w-full max-w-7xl mx-auto px-3 py-6 lg:px-6 lg:py-8">
                    <h2 className="mb-6 font-display text-3xl font-bold tracking-tight lg:text-4xl">
                        {t.boards.titleStart}{' '}
                        <span className="text-gold italic">{t.boards.titleEnd}</span>
                    </h2>

                    <div className="grid lg:grid-cols-3 gap-5 lg:min-h-[min(36rem,calc(100dvh-14rem))]">
                        <div className="lg:col-span-1">
                            <div className="panel flex h-full flex-col gap-5 p-5 lg:p-6">
                                <h3 className="font-display text-xl font-bold">
                                    {t.boards.customize}
                                </h3>

                                <div>
                                    <span className={LABEL}>{t.boards.type}</span>
                                    <div className="grid grid-cols-2 gap-1 rounded-full border border-cream/10 bg-black/35 p-1">
                                        {(['cards', 'sheets'] as const).map((value) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={mode === value}
                                                onClick={() => handleModeChange(value)}
                                                className={`cursor-pointer rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
                                                    mode === value
                                                        ? 'bg-cream text-ink shadow-lg'
                                                        : 'text-cream/60 hover:text-cream'
                                                }`}
                                            >
                                                {value === 'cards'
                                                    ? t.boards.cards
                                                    : t.boards.sheets}
                                            </button>
                                        ))}
                                    </div>
                                    <p className={HINT}>
                                        {mode === 'sheets'
                                            ? t.boards.sheetsHint
                                            : t.boards.cardsHint}
                                    </p>
                                </div>

                                <div>
                                    <label htmlFor="count" className={LABEL}>
                                        {mode === 'cards'
                                            ? t.boards.cardsCount
                                            : t.boards.sheetsCount}
                                    </label>
                                    <input
                                        id="count"
                                        type="number"
                                        min={LIMITS[mode].min}
                                        max={LIMITS[mode].max}
                                        value={countInput}
                                        onChange={(e) => {
                                            setCountInput(e.target.value);
                                            const n = parseInt(e.target.value, 10);
                                            if (
                                                !Number.isNaN(n) &&
                                                n >= LIMITS[mode].min &&
                                                n <= LIMITS[mode].max
                                            ) {
                                                setCount(n);
                                            }
                                        }}
                                        onBlur={() => {
                                            setCountInput(String(count));
                                        }}
                                        className={FIELD}
                                    />
                                    <p className={HINT}>{t.boards.maximum(LIMITS[mode].max)}</p>
                                </div>

                                <div>
                                    <label htmlFor="text" className={LABEL}>
                                        {t.boards.text}
                                    </label>
                                    <input
                                        id="text"
                                        type="text"
                                        value={text}
                                        maxLength={TEXT_MAX_LENGTH}
                                        onChange={(e) => setText(e.target.value)}
                                        placeholder={t.boards.textPlaceholder}
                                        className={FIELD}
                                    />
                                    <p className={HINT}>
                                        {text.length}/{TEXT_MAX_LENGTH} {t.boards.characters}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    disabled={downloading}
                                    className="mt-auto w-full cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold px-4 py-3 text-lg font-bold text-ink shadow-[0_8px_24px_-8px_rgb(226_177_90/0.6)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                                >
                                    {downloading ? t.boards.downloading : t.boards.download}
                                </button>
                            </div>
                        </div>

                        <div className="hidden md:flex md:flex-col lg:col-span-2">
                            <div className="panel flex h-[30rem] flex-col gap-3 p-4 lg:h-auto lg:flex-1">
                                <div className="flex items-baseline justify-between gap-4 px-1 text-xs">
                                    <p className="font-semibold tracking-widest text-cream/45 uppercase">
                                        {t.boards.preview}
                                    </p>
                                    <p className="font-semibold text-gold-light tabular-nums">
                                        {summary(mode, count, t)}
                                    </p>
                                </div>

                                {/* The "table" the paper lies on. It takes the leftover height, and the preview scales to fit. */}
                                <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-[radial-gradient(rgb(248_240_223/0.07)_1px,transparent_1px),radial-gradient(ellipse_at_center,rgb(122_14_44/0.45),rgb(0_0_0/0.4))] bg-[length:14px_14px,100%_100%] shadow-[inset_0_2px_12px_rgb(0_0_0/0.5)] [container-type:size]">
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        {preview?.mode !== mode ? null : mode === 'cards' ? (
                                            <div className="grid grid-cols-[repeat(2,var(--card))] gap-x-6 gap-y-5 [--card:min(calc((100cqw-4rem)/2),calc((100cqh-5.5rem)/0.75),22rem)]">
                                                {preview.units.map((unit, i) => (
                                                    <div
                                                        key={i}
                                                        className="animate-deal motion-reduce:animate-none"
                                                        style={{ animationDelay: `${i * 90}ms` }}
                                                    >
                                                        <div
                                                            className={`shadow-[0_14px_28px_-8px_rgb(0_0_0/0.75)] transition duration-300 hover:scale-105 hover:rotate-0 ${TILTS[i]}`}
                                                        >
                                                            <Card
                                                                numbers={unit[0]}
                                                                text={cardLabel(
                                                                    mode,
                                                                    text,
                                                                    i,
                                                                    0,
                                                                    t.pdf
                                                                )}
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="w-[var(--sheet)] -translate-x-2 -translate-y-2 animate-deal [--sheet:min(calc(100cqw-6rem),calc((100cqh-12rem)/0.55),40rem)] motion-reduce:animate-none">
                                                <Stack>
                                                    <div className="grid grid-cols-2 gap-3 border-2 border-black bg-white p-3">
                                                        {preview.units[0].map((board, b) => (
                                                            <Card
                                                                key={b}
                                                                numbers={board}
                                                                text={cardLabel(
                                                                    mode,
                                                                    text,
                                                                    0,
                                                                    b,
                                                                    t.pdf
                                                                )}
                                                            />
                                                        ))}
                                                    </div>
                                                </Stack>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </>
    );
}
