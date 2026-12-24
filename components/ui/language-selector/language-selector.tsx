import { useEffect } from 'react';
import { type Language, useLanguage } from '@/lib/i18n/use-language';

const LANGUAGES: { value: Language; label: string; name: string }[] = [
    { value: 'it', label: 'IT', name: 'Italiano' },
    { value: 'en', label: 'EN', name: 'English' },
];

export function LanguageSelector() {
    const { language, setLanguage, t } = useLanguage();

    // Tells the browser and screen readers which language the page is in.
    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    return (
        <div
            role="group"
            aria-label={t.nav.language}
            className="flex rounded-full border border-white/15 p-0.5"
        >
            {LANGUAGES.map(({ value, label, name }) => (
                <button
                    key={value}
                    type="button"
                    aria-label={name}
                    aria-pressed={language === value}
                    onClick={() => setLanguage(value)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-bold transition-colors ${
                        language === value ? 'bg-cream text-ink' : 'text-white/60 hover:text-white'
                    }`}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}
