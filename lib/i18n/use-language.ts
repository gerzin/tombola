import { useSyncExternalStore } from 'react';
import { en } from './en';
import { it } from './it';

export type Language = 'it' | 'en';

const TEXTS = { it, en };
const STORAGE_KEY = 'tombola-language';

let current: Language | null = null;
const listeners = new Set<() => void>();

const isLanguage = (value: string | null): value is Language => value === 'it' || value === 'en';

/** The language chosen last time or, on the first visit, the one of the browser. */
function firstLanguage(): Language {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (isLanguage(saved)) return saved;
    } catch {
        // Storage can be blocked: the language just isn't remembered.
    }
    return navigator.language.startsWith('it') ? 'it' : 'en';
}

function setLanguage(language: Language) {
    current = language;
    try {
        localStorage.setItem(STORAGE_KEY, language);
    } catch {
        // See above.
    }
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** The current language with its texts in `t`. The pages are built in Italian. */
export function useLanguage() {
    const language = useSyncExternalStore(
        subscribe,
        () => (current ??= firstLanguage()),
        () => 'it' as const
    );
    return { language, setLanguage, t: TEXTS[language] };
}
