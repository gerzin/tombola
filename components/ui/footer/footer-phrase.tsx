'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/lib/i18n/use-language';
import { DEFAULT_PHRASE, EXTRA_PHRASES } from './phrases';

// Wait interval of the default phrase. Picked at random.
const MIN_WAIT_MS = 2 * 60 * 1000;
const MAX_WAIT_MS = 6 * 60 * 1000;
const EXTRA_DURATION_MS = 7 * 1000;

const LETTER_DELAY_MS = 22;
// Long phrases ripple faster, so that their animation doesn't drag on.
const MAX_STAGGER_MS = 900;
const LETTER_DURATION_MS = 450;

const segmenter = new Intl.Segmenter('it');
// Splits by grapheme, so that emoji stay in one piece.
const letters = (word: string) => Array.from(segmenter.segment(word), (part) => part.segment);
const letterDelay = (length: number) => Math.min(LETTER_DELAY_MS, MAX_STAGGER_MS / length);

function pickExtra(extras: string[], previous: string) {
    const fresh = extras.filter((phrase) => phrase !== previous);
    const options = fresh.length > 0 ? fresh : extras;
    return options[Math.floor(Math.random() * options.length)]!;
}

export function FooterPhrase() {
    const { language } = useLanguage();
    // The key starts over when the language changes.
    return (
        <RotatingPhrase
            key={language}
            defaultPhrase={DEFAULT_PHRASE[language]}
            extras={EXTRA_PHRASES[language]}
        />
    );
}

interface RotatingPhraseProps {
    defaultPhrase: string;
    extras: string[];
}

function RotatingPhrase({ defaultPhrase, extras }: RotatingPhraseProps) {
    const [phrase, setPhrase] = useState(defaultPhrase);
    const [lastExtra, setLastExtra] = useState('');
    const [leaving, setLeaving] = useState(false);
    const isDefault = phrase === defaultPhrase;
    // The phrase rendered on page load appears without any animation.
    const animated = lastExtra !== '';

    useEffect(() => {
        let id: ReturnType<typeof setTimeout>;
        if (leaving) {
            const length = letters(phrase).length;
            const exitTime = length * letterDelay(length) + LETTER_DURATION_MS;
            id = setTimeout(() => {
                const next = isDefault ? pickExtra(extras, lastExtra) : defaultPhrase;
                if (isDefault) setLastExtra(next);
                setPhrase(next);
                setLeaving(false);
            }, exitTime);
        } else {
            const wait = isDefault
                ? MIN_WAIT_MS + Math.random() * (MAX_WAIT_MS - MIN_WAIT_MS)
                : EXTRA_DURATION_MS;
            id = setTimeout(() => setLeaving(true), wait);
        }
        return () => clearTimeout(id);
    }, [phrase, leaving, isDefault, lastExtra, defaultPhrase, extras]);

    const words = phrase.split(' ').map(letters);
    // Position of each word's first letter in the phrase, to stagger the animation.
    const offsets = words.map((_, i) => words.slice(0, i).reduce((sum, w) => sum + w.length, 0));
    const delay = letterDelay(letters(phrase).length);

    return (
        <p className="grid items-center text-center text-sm text-balance">
            {/* Invisible copies reserve the room of the longest phrase, so nothing jumps. */}
            {[defaultPhrase, ...extras].map((text) => (
                <span key={text} aria-hidden="true" className="invisible col-start-1 row-start-1">
                    {text}
                </span>
            ))}
            <span className="sr-only">{phrase}</span>
            <span
                key={phrase}
                aria-hidden="true"
                className={`col-start-1 row-start-1 perspective-midrange ${
                    isDefault ? 'text-white/60' : 'font-semibold text-gold-light'
                }`}
            >
                {words.map((word, w) => (
                    <span key={w}>
                        {w > 0 && ' '}
                        <span className="inline-block whitespace-nowrap">
                            {word.map((letter, i) => (
                                <span
                                    key={i}
                                    className={`inline-block motion-reduce:animate-none ${
                                        leaving
                                            ? 'animate-flip-out'
                                            : animated
                                              ? 'animate-flip-in'
                                              : ''
                                    }`}
                                    style={{
                                        animationDelay: `${(offsets[w] + i) * delay}ms`,
                                        animationDuration: `${LETTER_DURATION_MS}ms`,
                                    }}
                                >
                                    {letter}
                                </span>
                            ))}
                        </span>
                    </span>
                ))}
            </span>
        </p>
    );
}
