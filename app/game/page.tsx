'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import TombolaGame from '@/lib/tombola/game';
import { createSpin, type Spin, spotlightOf, stepDuration } from '@/lib/tombola/reel';
import { useWakeLock } from '@/lib/use-wake-lock';
import { useGameGuard } from '@/lib/game-guard';
import { neapolitan_smorfia, sicilian_smorfia, type SmorfiaEntry } from '@/lib/tombola/smorfia';
import { useLanguage } from '@/lib/i18n/use-language';
import { ExtractedNumbers } from '@/components/ui/extracted-numbers/extracted-numbers';
import { GameControls } from '@/components/ui/game-controls/game-controls';
import { LargeNumberDisplay } from '@/components/ui/large-number-display/large-number-display';
import {
    Tabellone,
    TabelloneCounter,
    TabelloneProgress,
} from '@/components/ui/tabellone/tabellone';
import SmorfiaSelector, { SmorfiaType } from '@/components/ui/smorfia-selector/smorfia-selector';
import { Prizes } from '@/components/ui/prizes/prizes';
import { PrizeCelebration, TombolaVictory } from '@/components/ui/victory/victory';
import type { Prize, Win } from '@/lib/tombola/prizes';

const MIN_INTERVAL_SECONDS = 1;
const MAX_INTERVAL_SECONDS = 300;
const DEFAULT_INTERVAL_SECONDS = 5;

const clampInterval = (seconds: number) =>
    Math.min(MAX_INTERVAL_SECONDS, Math.max(MIN_INTERVAL_SECONDS, Math.round(seconds)));

type SmorfiaDict = Record<number, SmorfiaEntry>;

export default function GamePage() {
    const { language, t } = useLanguage();
    // The game is created on first use (event handlers), never during render or prerendering,
    // because the shuffle is random.
    const gameRef = useRef<TombolaGame | null>(null);
    // Only revealed numbers: the one still spinning is in `spin`, so nothing gives it away early.
    const [extractedNumbers, setExtractedNumbers] = useState<number[]>([]);
    const [spin, setSpin] = useState<Spin | null>(null);
    const [smorfiaType, setSmorfiaType] = useState<SmorfiaType>('neapolitan');
    const [autoRunning, setAutoRunning] = useState(false);
    const [intervalSeconds, setIntervalSeconds] = useState(DEFAULT_INTERVAL_SECONDS);
    // Raw text of the field, so it can be emptied while typing.
    const [intervalInput, setIntervalInput] = useState(String(DEFAULT_INTERVAL_SECONDS));
    const extractRef = useRef<() => void>(() => {});
    const [wins, setWins] = useState<Win[]>([]);
    // The last ambo, terno… shown in a banner, and the tombola shown with confetti.
    const [celebration, setCelebration] = useState<Win | null>(null);
    const [victory, setVictory] = useState<Win | null>(null);
    // While someone checks their card the game waits, like when everyone shouts "fermi tutti!".
    const [checkingWin, setCheckingWin] = useState(false);

    const lastNumber = extractedNumbers.at(-1) ?? null;
    const gameFinished = extractedNumbers.length === 90;
    const spinning = spin !== null;
    // The game holds still while the player is being asked whether to leave.
    const { setInProgress, pendingHref } = useGameGuard();
    const paused = pendingHref !== null || checkingWin;

    const applyInterval = (seconds: number) => {
        const next = clampInterval(seconds);
        setIntervalSeconds(next);
        setIntervalInput(String(next));
    };

    const handleIntervalChange = (value: string) => {
        setIntervalInput(value);
        const seconds = Number(value);
        if (value !== '' && clampInterval(seconds) === seconds) setIntervalSeconds(seconds);
    };

    const handleIntervalBlur = () => {
        applyInterval(intervalInput === '' ? intervalSeconds : Number(intervalInput));
    };

    const reveal = useCallback((number: number) => {
        setSpin(null);
        setExtractedNumbers((numbers) => [...numbers, number]);
        if (gameRef.current?.finished()) setAutoRunning(false);
    }, []);

    const handleExtractNumber = () => {
        if (spinning || paused) return;
        gameRef.current ??= new TombolaGame();
        const number = gameRef.current.extractNumber();
        if (number === null) {
            setAutoRunning(false);
        } else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            reveal(number);
        } else {
            setSpin(createSpin(number, extractedNumbers));
        }
    };

    // Moves the reel one number at a time, then reveals the last one.
    useEffect(() => {
        if (!spin || paused) return;
        const id = setTimeout(
            () => {
                if (spin.step < spin.numbers.length - 1) {
                    setSpin({ ...spin, step: spin.step + 1 });
                } else {
                    reveal(spin.numbers[spin.step]!);
                }
            },
            stepDuration(spin, spin.step)
        );
        return () => clearTimeout(id);
    }, [spin, paused, reveal]);

    // Keeps the timer calling the latest handler, which closes over the current extracted numbers.
    useEffect(() => {
        extractRef.current = handleExtractNumber;
    });

    // Starts once a number is revealed (manual draws too), so it stays in step with the countdown.
    useEffect(() => {
        if (!autoRunning || spinning || paused) return;
        const id = setTimeout(() => extractRef.current(), intervalSeconds * 1000);
        return () => clearTimeout(id);
    }, [autoRunning, spinning, paused, intervalSeconds, extractedNumbers.length]);

    const inProgress = (spinning || extractedNumbers.length > 0) && !gameFinished;
    useWakeLock(inProgress);

    useEffect(() => {
        setInProgress(inProgress);
        return () => setInProgress(false);
    }, [inProgress, setInProgress]);

    // Reloading or closing the tab would lose the game too.
    useEffect(() => {
        if (!inProgress) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [inProgress]);

    // Space draws a number, unless a control has the focus and handles the key itself.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.metaKey) return;
            if (event.target instanceof Element && event.target.closest('button, input, a')) return;
            event.preventDefault();
            extractRef.current();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleResetGame = () => {
        gameRef.current = new TombolaGame();
        setExtractedNumbers([]);
        setSpin(null);
        setAutoRunning(false);
        setWins([]);
    };

    const handleWin = (prize: Prize, number: number) => {
        const win = { prize, number };
        setWins((current) => [...current, win]);
        if (prize.id === 'tombola') {
            setAutoRunning(false);
            setVictory(win);
        } else {
            setCelebration(win);
        }
    };

    const clearCelebration = useCallback(() => setCelebration(null), []);

    const getSmorfia = (num: number) => {
        const smorfia = (
            smorfiaType === 'neapolitan' ? neapolitan_smorfia : sicilian_smorfia
        ) as SmorfiaDict;
        const { text, translation } = smorfia[num];
        return { text, translation: translation[language] };
    };

    return (
        // On desktop the game is laid out to exactly fill the screen; short screens scroll to the footer.
        <main className="relative flex-1 bg-stage lg:min-h-[36rem] lg:[@media(max-height:800px)]:min-h-[calc(100dvh-3.5rem)]">
            <h1 className="sr-only">{t.game.title}</h1>

            {/* Mobile: number, tabellone, history, then controls stuck to the bottom of the screen. */}
            <div className="max-w-7xl mx-auto flex flex-col gap-3 px-3 pt-3 lg:absolute lg:inset-0 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-4 lg:px-6 lg:py-3">
                <div className="lg:col-start-2 lg:row-start-1 lg:min-h-0">
                    <LargeNumberDisplay
                        number={lastNumber}
                        smorfia={lastNumber !== null ? getSmorfia(lastNumber) : undefined}
                        // While spinning, the number that was on the token joins the previous ones.
                        previous={
                            spin ? extractedNumbers.slice(-2) : extractedNumbers.slice(-3, -1)
                        }
                        spin={spin}
                        countdown={
                            autoRunning && !spinning && !paused
                                ? {
                                      seconds: intervalSeconds,
                                      key: `${extractedNumbers.length}-${intervalSeconds}`,
                                  }
                                : undefined
                        }
                        header={<SmorfiaSelector value={smorfiaType} onChange={setSmorfiaType} />}
                    />
                </div>

                <div className="flex flex-col gap-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:min-h-0">
                    <section className="panel flex flex-col gap-2 p-2 lg:min-h-0 lg:flex-1 lg:gap-3 lg:p-4">
                        <div className="flex items-center gap-4 px-1">
                            <h2 className="font-display text-xl font-bold lg:text-2xl">
                                {t.game.board}
                            </h2>
                            <TabelloneProgress extracted={extractedNumbers.length} />
                            <TabelloneCounter extracted={extractedNumbers.length} />
                        </div>

                        <Tabellone
                            extractedNumbers={extractedNumbers}
                            lastNumber={lastNumber}
                            spotlight={spin ? spotlightOf(spin) : null}
                        />
                    </section>

                    <Prizes
                        wins={wins}
                        extractedNumbers={extractedNumbers}
                        onWin={handleWin}
                        onUndo={() => setWins((current) => current.slice(0, -1))}
                        onCheckingChange={setCheckingWin}
                    />

                    <ExtractedNumbers numbers={extractedNumbers} />
                </div>

                <div className="sticky bottom-0 z-20 -mx-3 lg:static lg:col-start-2 lg:row-start-2 lg:mx-0">
                    <GameControls
                        onExtract={handleExtractNumber}
                        onReset={handleResetGame}
                        onToggleAuto={() => setAutoRunning(!autoRunning)}
                        autoRunning={autoRunning}
                        drawing={spinning}
                        finished={gameFinished}
                        inProgress={inProgress}
                        interval={{
                            value: intervalInput,
                            min: MIN_INTERVAL_SECONDS,
                            max: MAX_INTERVAL_SECONDS,
                            onChange: handleIntervalChange,
                            onBlur: handleIntervalBlur,
                            onStep: (delta) => applyInterval(intervalSeconds + delta),
                        }}
                    />
                </div>
            </div>

            {celebration && <PrizeCelebration win={celebration} onDone={clearCelebration} />}
            <TombolaVictory win={victory} onClose={() => setVictory(null)} />
        </main>
    );
}
