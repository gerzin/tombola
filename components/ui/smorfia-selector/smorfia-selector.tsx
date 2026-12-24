import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { useLanguage } from '@/lib/i18n/use-language';

export type SmorfiaType = 'neapolitan' | 'sicilian';

const OPTIONS: { value: SmorfiaType; src: string }[] = [
    { value: 'neapolitan', src: '/naples.png' },
    { value: 'sicilian', src: '/sicily.svg' },
];

interface SmorfiaSelectorProps {
    value: SmorfiaType;
    onChange: (value: SmorfiaType) => void;
}

export default function SmorfiaSelector({ value, onChange }: SmorfiaSelectorProps) {
    const { t } = useLanguage();

    return (
        <div
            role="radiogroup"
            aria-label={t.game.smorfia}
            className="relative grid grid-cols-2 rounded-full border border-cream/10 bg-black/35 p-1"
        >
            {/* Thumb that slides under the selected option. */}
            <span
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-cream shadow-lg transition-transform duration-300 ease-out ${
                    value === OPTIONS[1].value ? 'translate-x-full' : ''
                }`}
            />
            {OPTIONS.map((option) => {
                const selected = value === option.value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(option.value)}
                        className={`group relative flex cursor-pointer items-center justify-center gap-2 rounded-full py-0.5 text-sm font-semibold transition-colors duration-300 ${
                            selected ? 'text-ink' : 'text-cream/60 hover:text-cream'
                        }`}
                    >
                        <span
                            className={`relative block size-9 shrink-0 overflow-hidden rounded-full bg-white ring-2 transition lg:size-11 ${
                                selected
                                    ? 'ring-gold'
                                    : 'opacity-75 ring-cream/20 group-hover:opacity-100'
                            }`}
                        >
                            <Image
                                src={assetPath(option.src)}
                                alt=""
                                fill
                                sizes="44px"
                                className="object-contain p-0.5"
                            />
                        </span>
                        {t.game[option.value]}
                    </button>
                );
            })}
        </div>
    );
}
