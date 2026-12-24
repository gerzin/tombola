import { useEffect, useState } from 'react';
import { useLanguage } from '@/lib/i18n/use-language';

interface GameControlsProps {
    onExtract: () => void;
    onReset: () => void;
    onToggleAuto: () => void;
    autoRunning: boolean;
    drawing: boolean; // A number is being revealed, so another one can't be drawn yet.
    finished: boolean;
    inProgress: boolean; // ask for confirmation if a game is under way before resetting it.
    interval: {
        value: string;
        min: number;
        max: number;
        onChange: (value: string) => void;
        onBlur: () => void;
        onStep: (delta: number) => void;
    };
}

const STEPPER_BUTTON =
    'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg text-cream/70 transition-colors hover:bg-cream/10 hover:text-cream';

export function GameControls({
    onExtract,
    onReset,
    onToggleAuto,
    autoRunning,
    drawing,
    finished,
    inProgress,
    interval,
}: GameControlsProps) {
    const { t } = useLanguage();
    const [confirmingReset, setConfirmingReset] = useState(false);

    useEffect(() => {
        if (!confirmingReset) return;
        const id = setTimeout(() => setConfirmingReset(false), 3000);
        return () => clearTimeout(id);
    }, [confirmingReset]);

    const handleReset = () => {
        if (inProgress && !confirmingReset) {
            setConfirmingReset(true);
            return;
        }
        setConfirmingReset(false);
        onReset();
    };

    return (
        // One row on mobile (reset, auto, seconds, draw); stacked in the desktop sidebar.
        <div className="flex flex-wrap items-center gap-2 border-t border-cream/10 bg-ink/90 p-3 backdrop-blur-md lg:panel lg:grid lg:grid-cols-[1fr_auto] lg:gap-2.5 lg:p-4">
            {finished && (
                <p className="order-first basis-full animate-rise rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-center text-sm font-semibold text-gold-light lg:col-span-2">
                    🎉 {t.controls.finished}
                </p>
            )}

            <button
                type="button"
                onClick={onExtract}
                disabled={finished || drawing}
                className={`order-last h-12 flex-1 cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold text-base font-bold whitespace-nowrap text-ink shadow-[0_8px_24px_-8px_rgb(226_177_90/0.6)] transition hover:brightness-110 active:scale-[0.98] disabled:shadow-none lg:order-none lg:col-span-2 lg:h-14 lg:text-xl ${
                    drawing
                        ? 'disabled:cursor-wait disabled:opacity-60'
                        : 'disabled:cursor-not-allowed disabled:opacity-35'
                }`}
            >
                {drawing ? t.controls.extracting : t.controls.extract}
                <kbd className="ml-3 hidden rounded-md border border-ink/25 px-1.5 py-0.5 align-middle font-sans text-[10px] font-semibold tracking-wider text-ink/60 uppercase lg:inline-block">
                    {t.controls.space}
                </kbd>
            </button>

            <button
                type="button"
                onClick={onToggleAuto}
                disabled={finished}
                aria-pressed={autoRunning}
                className={`flex size-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 lg:w-auto ${
                    autoRunning
                        ? 'border-crimson bg-crimson text-white'
                        : 'border-cream/15 text-cream hover:border-gold/60 hover:text-gold-light'
                }`}
            >
                <svg viewBox="0 0 16 16" className="size-3.5 fill-current" aria-hidden="true">
                    <path d={autoRunning ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z'} />
                </svg>
                <span className="sr-only lg:not-sr-only">
                    {autoRunning ? t.controls.pause : t.controls.auto}
                </span>
            </button>

            <div className="flex h-11 items-center rounded-full border border-cream/15 px-1">
                <button
                    type="button"
                    aria-label={t.controls.lessSeconds}
                    onClick={() => interval.onStep(-1)}
                    className={STEPPER_BUTTON}
                >
                    −
                </button>
                <label className="flex items-center text-cream/50">
                    <input
                        type="number"
                        inputMode="numeric"
                        aria-label={t.controls.seconds}
                        min={interval.min}
                        max={interval.max}
                        value={interval.value}
                        onChange={(e) => interval.onChange(e.target.value)}
                        onBlur={interval.onBlur}
                        className="w-8 [appearance:textfield] bg-transparent text-right text-base font-bold text-cream tabular-nums outline-none focus:text-gold-light [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-sm">s</span>
                </label>
                <button
                    type="button"
                    aria-label={t.controls.moreSeconds}
                    onClick={() => interval.onStep(1)}
                    className={STEPPER_BUTTON}
                >
                    +
                </button>
            </div>

            <button
                type="button"
                onClick={handleReset}
                className={`order-first flex size-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-base font-medium transition-colors lg:order-none lg:col-span-2 lg:h-7 lg:w-auto lg:text-sm ${
                    confirmingReset
                        ? 'bg-crimson text-white'
                        : 'text-cream/50 hover:text-gold-light'
                }`}
            >
                <span aria-hidden="true">{confirmingReset ? '✓' : '↻'}</span>
                <span className="sr-only lg:not-sr-only">
                    {confirmingReset ? t.controls.confirmReset : t.controls.reset}
                </span>
            </button>
        </div>
    );
}
