import { useEffect, useState } from 'react';
import { type Spin, stepDuration } from '@/lib/tombola/reel';

interface NumberTokenProps {
    number: number | null;
    /** Set while the next number is being revealed. */
    spin?: Spin | null;
    /** Set while the automatic extraction runs. A new key restarts the countdown. */
    countdown?: { seconds: number; key: string };
}

const SPARKS = Array.from({ length: 14 }, (_, i) => i);

function Countdown({ seconds }: { seconds: number }) {
    const [remaining, setRemaining] = useState(seconds);

    useEffect(() => {
        const id = setInterval(() => setRemaining((value) => Math.max(value - 1, 0)), 1000);
        return () => clearInterval(id);
    }, []);

    return (
        <>
            <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 size-full -rotate-90"
                aria-hidden="true"
            >
                <circle
                    cx="50"
                    cy="50"
                    r="48"
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray="100"
                    className="animate-countdown stroke-gold-light"
                    style={{ animationDuration: `${seconds}s` }}
                />
            </svg>
            <span
                role="timer"
                className="absolute -bottom-1 left-1/2 z-10 -translate-x-1/2 rounded-full border border-gold/60 bg-ink px-2.5 py-0.5 text-xs font-bold text-gold-light tabular-nums wide:text-sm"
            >
                {remaining}s
            </span>
        </>
    );
}

/** A shockwave and a ring of sparks, played once when the number lands. */
function Burst() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
            <span className="absolute inset-2 animate-shockwave rounded-full border-4 border-gold-light" />
            {SPARKS.map((i) => (
                <span
                    key={i}
                    className={`absolute top-1/2 left-1/2 -mt-[calc(var(--token)*0.07)] -ml-[3px] h-[calc(var(--token)*0.14)] w-1.5 animate-spark rounded-full bg-gradient-to-t shadow-[0_0_10px_2px_rgb(246_217_149/0.7)] ${
                        i % 2 ? 'from-crimson to-gold-light' : 'from-gold to-white'
                    }`}
                    style={
                        {
                            '--angle': `${(i * 360) / SPARKS.length}deg`,
                            '--reach': i % 2 ? 0.78 : 0.95,
                        } as React.CSSProperties
                    }
                />
            ))}
        </div>
    );
}

/** The big tombola token. Its diameter is taken from the `--token` CSS variable. */
export function NumberToken({ number, spin, countdown }: NumberTokenProps) {
    const spinning = Boolean(spin);
    const numbers = spin ? spin.numbers : [number];
    const step = spin?.step ?? 0;
    const duration = spin ? stepDuration(spin, step) : 0;
    const tipping = spin !== null && spin !== undefined && step === spin.numbers.length - 1;

    return (
        <div className="relative size-[var(--token)] shrink-0">
            <div className="absolute inset-0 rounded-full border-[3px] border-cream/10" />
            {countdown && <Countdown key={countdown.key} seconds={countdown.seconds} />}
            {spinning && (
                <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 size-full animate-spin [animation-duration:0.8s] drop-shadow-[0_0_6px_var(--color-gold)]"
                    aria-hidden="true"
                >
                    <circle
                        cx="50"
                        cy="50"
                        r="48"
                        fill="none"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        pathLength="100"
                        strokeDasharray="22 28"
                        className="stroke-gold-light"
                    />
                </svg>
            )}

            <div
                className={`absolute inset-2 flex items-center justify-center rounded-full bg-gradient-to-br from-white via-cream to-[#dfd0ae] shadow-[0_12px_32px_rgb(0_0_0/0.5)] motion-reduce:animate-none ${
                    spinning ? 'animate-wobble' : number !== null ? 'animate-land' : ''
                }`}
            >
                <div className="relative size-[82%] overflow-hidden rounded-full border-[3px] border-crimson/80">
                    {/* The reel: a column of numbers sliding through the round window. */}
                    <div
                        key={spinning ? 'reel' : 'still'}
                        aria-hidden={spinning}
                        className="flex size-full flex-col font-display text-[length:calc(var(--token)*0.4)] leading-none font-bold text-ink tabular-nums"
                        style={{
                            transform: `translateY(${-step * 100}%)`,
                            filter: spinning && duration < 130 ? 'blur(1.5px)' : 'none',
                            transition: spinning
                                ? `transform ${duration}ms ${tipping ? 'cubic-bezier(0.7, -0.5, 0.3, 1.45)' : 'linear'}, filter 200ms`
                                : undefined,
                        }}
                    >
                        {numbers.map((value, i) => (
                            <span
                                key={i}
                                className="flex size-full shrink-0 items-center justify-center"
                            >
                                {value ?? '?'}
                            </span>
                        ))}
                    </div>
                    {/* Shading that makes the window read as a turning drum. */}
                    {spinning && (
                        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-ink/35 via-transparent via-50% to-ink/35" />
                    )}
                </div>
            </div>

            {!spinning && number !== null && <Burst key={number} />}
        </div>
    );
}
