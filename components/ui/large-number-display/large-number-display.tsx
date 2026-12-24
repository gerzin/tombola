import { type ReactNode } from 'react';
import { NumberToken } from '@/components/ui/number-token/number-token';
import { type Spin } from '@/lib/tombola/reel';
import { useLanguage } from '@/lib/i18n/use-language';

interface LargeNumberDisplayProps {
    number: number | null;
    smorfia?: { text: string; translation: string };
    /** The numbers extracted just before this one, oldest first. */
    previous?: number[];
    /** Set while the next number is being revealed. */
    spin?: Spin | null;
    /** Set while the automatic extraction runs. A new key restarts the countdown. */
    countdown?: { seconds: number; key: string };
    /** Content shown at the top of the panel, e.g. the dialect selector. */
    header?: ReactNode;
}

// Longer lines are set smaller, so that they never take more room than the space reserved for them.
const LONG_SAYING = 26;
const LONG_TRANSLATION = 24;

export function LargeNumberDisplay({
    number,
    smorfia,
    previous = [],
    spin,
    countdown,
    header,
}: LargeNumberDisplayProps) {
    const { t } = useLanguage();
    const longSaying = (smorfia?.text.length ?? 0) > LONG_SAYING;
    const longTranslation = (smorfia?.translation.length ?? 0) > LONG_TRANSLATION;

    return (
        <div className="panel flex flex-col p-3 lg:h-full lg:p-4">
            {header}
            {/* On desktop the token and saying scale with the height left in the sidebar. */}
            <div className="mt-3 lg:min-h-0 lg:flex-1 lg:[container-type:size]">
                <div
                    aria-live="polite"
                    className="flex items-center gap-4 [--token:6rem] sm:[--token:8rem] lg:h-full lg:flex-col lg:justify-center lg:gap-[min(1.25rem,3cqh)] lg:text-center lg:[--token:min(48cqh,72cqw,15rem)]"
                >
                    <NumberToken number={number} spin={spin} countdown={countdown} />

                    <div className="min-w-0 flex-1 [--saying:clamp(1.25rem,5.5cqh,2rem)] lg:w-full lg:flex-none">
                        {/* Always tall enough for a two-line saying, so nothing below or above it moves. */}
                        <div className="flex min-h-20 flex-col justify-center lg:min-h-[calc(var(--saying)*2.75+1.75rem)]">
                            {spin ? (
                                <p className="animate-pulse font-display text-xl text-gold-light italic lg:text-2xl">
                                    {t.game.spinning}
                                </p>
                            ) : number !== null ? (
                                <div key={number}>
                                    <p
                                        className={`animate-rise font-display leading-snug font-semibold text-balance text-cream italic [animation-delay:200ms] motion-reduce:animate-none ${
                                            longSaying
                                                ? 'text-base lg:text-[length:calc(var(--saying)*0.75)]'
                                                : 'text-xl lg:text-[length:var(--saying)]'
                                        }`}
                                    >
                                        {smorfia?.text}
                                    </p>
                                    <p
                                        className={`mt-1 animate-rise text-balance text-cream/55 [animation-delay:500ms] motion-reduce:animate-none lg:text-base ${
                                            longTranslation ? 'text-xs' : 'text-sm'
                                        }`}
                                    >
                                        {smorfia?.translation}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-base text-balance text-cream/55">
                                    {t.game.start}
                                </p>
                            )}
                        </div>
                        <p
                            className={`mt-2 flex h-7 items-center gap-1.5 text-xs text-cream/40 lg:justify-center ${
                                previous.length > 0 ? '' : 'invisible'
                            }`}
                        >
                            {t.game.before}
                            {/* Most recent first, and a touch larger than the one before it. */}
                            {[...previous].reverse().map((num, i) => (
                                <span
                                    key={num}
                                    className={`flex items-center justify-center rounded-full border border-cream/15 font-bold text-cream/70 tabular-nums ${
                                        i === 0 ? 'size-7 text-sm' : 'size-6'
                                    }`}
                                >
                                    {num}
                                </span>
                            ))}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
