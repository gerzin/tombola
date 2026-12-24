import { useLanguage } from '@/lib/i18n/use-language';

interface ExtractedNumbersProps {
    numbers: number[];
}

const TOTAL_NUMBERS = 90;

export function ExtractedNumbers({ numbers }: ExtractedNumbersProps) {
    const { t } = useLanguage();

    return (
        <div className="panel px-3 py-2.5 lg:px-4">
            <p className="mb-1.5 text-[10px] font-semibold tracking-widest text-cream/45 uppercase">
                {t.game.inOrder}
            </p>
            {/* All 90 slots are reserved up front, so the layout never shifts while playing. */}
            <ol className="grid grid-cols-15 gap-[3px] lg:grid-cols-30">
                {Array.from({ length: TOTAL_NUMBERS }, (_, index) => {
                    const num = numbers[index];
                    if (num === undefined) {
                        return (
                            <li
                                key={`empty-${index}`}
                                aria-hidden="true"
                                className="aspect-square rounded-full bg-black/25"
                            />
                        );
                    }
                    return (
                        <li
                            key={num}
                            className={`@container flex aspect-square animate-pop items-center justify-center rounded-full font-bold tabular-nums motion-reduce:animate-none ${
                                index === numbers.length - 1
                                    ? 'bg-crimson text-white ring-1 ring-gold-light'
                                    : 'bg-cream/10 text-cream/80'
                            }`}
                        >
                            <span className="text-[length:50cqw] leading-none">{num}</span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
