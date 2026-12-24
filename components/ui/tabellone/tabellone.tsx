import { useLanguage } from '@/lib/i18n/use-language';

/**
 * Tabellone is the table used in the game of Tombola to display all the numbers.
 *
 * It has 9 rows of 10 numbers: row 1 holds 1-10, row 2 holds 11-20, and so on up to 90.
 * The numbers are grouped into its six 5×3 cartelle.
 */

interface TabelloneProps {
    extractedNumbers?: number[];
    lastNumber?: number | null;
    /** The number lit up while the next one is being revealed. */
    spotlight?: number | null;
}

const TOTAL_NUMBERS = 90;

// Two cartelle side by side, three deep: 1-5/11-15/21-25, then 6-10/16-20/26-30, and so on.
const BLOCKS = Array.from({ length: 6 }, (_, block) => {
    const firstRow = Math.floor(block / 2) * 3;
    const firstColumn = (block % 2) * 5;
    return Array.from(
        { length: 15 },
        (_, i) => (firstRow + Math.floor(i / 5)) * 10 + firstColumn + (i % 5) + 1
    );
});

interface TabelloneCounterProps {
    extracted: number;
}

export function TabelloneCounter({ extracted }: TabelloneCounterProps) {
    const { t } = useLanguage();

    return (
        <p className="text-sm text-cream/50 tabular-nums">
            <span className="font-display text-xl font-bold text-gold-light">{extracted}</span> /{' '}
            {TOTAL_NUMBERS} {t.game.extracted}
        </p>
    );
}

interface TabelloneProgressProps {
    extracted: number;
}

export function TabelloneProgress({ extracted }: TabelloneProgressProps) {
    return (
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-cream/10">
            <div
                className="h-full rounded-full bg-gradient-to-r from-gold to-gold-light transition-all duration-500"
                style={{ width: `${(extracted / TOTAL_NUMBERS) * 100}%` }}
            />
        </div>
    );
}

/**
 * The token diameter (--d) follows the available space, so on desktop the board needs a parent
 * with a definite height (a sized flex column).
 */
export function Tabellone({
    extractedNumbers = [],
    lastNumber = null,
    spotlight = null,
}: TabelloneProps) {
    const extractedSet = new Set(extractedNumbers);

    const tokenClassName = (num: number) => {
        if (num === spotlight) {
            // Lights up at once and fades out slowly, leaving a trail behind.
            return 'z-10 scale-110 duration-0 bg-gold-light/35 text-white shadow-[0_0_0_2px_var(--color-gold-light),0_0_18px_4px_rgb(246_217_149/0.55)]';
        }
        if (num === lastNumber) {
            return 'z-10 animate-pop bg-[radial-gradient(circle_at_35%_30%,#e8385f,#b5123b_60%,#850a29)] text-white shadow-[0_0_0_2px_var(--color-gold-light),0_0_20px_4px_rgb(246_217_149/0.4)] motion-reduce:animate-none';
        }
        if (extractedSet.has(num)) {
            return 'bg-[radial-gradient(circle_at_35%_30%,#ffedbd,#e9bb66_60%,#bd8a37)] text-ink shadow-[0_2px_5px_rgb(0_0_0/0.5),inset_0_0_0_2px_rgb(255_255_255/0.3)]';
        }
        // An empty socket, waiting for its token.
        return 'bg-black/30 text-cream/35 shadow-[inset_0_2px_4px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(248_240_223/0.07)]';
    };

    return (
        <div className="@container w-full select-none lg:min-h-0 lg:flex-1 lg:[container-type:size]">
            <div className="mx-auto grid max-w-[calc(var(--d)*13+4rem)] grid-cols-2 gap-1.5 [--d:min(calc((100cqw-3rem)/10),3.5rem)] lg:h-full lg:content-center lg:gap-3 lg:[--d:min(calc((100cqh-5.5rem)/9),calc((100cqw-5rem)/10))]">
                {BLOCKS.map((block) => {
                    const complete = block.every((num) => extractedSet.has(num));
                    return (
                        <div
                            key={block[0]}
                            data-snow="card"
                            className={`grid grid-cols-5 justify-items-center gap-y-1 rounded-xl border p-1 transition-colors duration-700 lg:rounded-2xl lg:px-2 lg:py-1.5 ${
                                complete
                                    ? 'border-gold/70 bg-gold/10'
                                    : 'border-cream/10 bg-cream/[0.025]'
                            }`}
                        >
                            {block.map((num) => (
                                <div
                                    key={num}
                                    // Snow settles on the numbers still waiting, and falls once they come out.
                                    data-snow={extractedSet.has(num) ? undefined : 'number'}
                                    className={`relative flex size-[var(--d)] items-center justify-center rounded-full text-[length:calc(var(--d)*0.42)] leading-none font-bold tabular-nums transition-[color,background-color,box-shadow,scale] duration-500 ${tokenClassName(num)}`}
                                >
                                    {num}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
