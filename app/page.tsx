'use client';

import { GameIcon, CardsIcon } from '@/components/ui/game-icon/game-icon';
import { Option } from '@/components/ui/options/option';
import { useLanguage } from '@/lib/i18n/use-language';

export default function Home() {
    const { t } = useLanguage();

    return (
        <main className="flex flex-1 items-center bg-stage">
            {/* Hero Section */}
            <section className="w-full max-w-7xl mx-auto px-4 py-10 lg:px-6 lg:py-16">
                <div className="mb-8 text-center lg:mb-14">
                    <h1 className="mb-4 font-display text-4xl font-bold tracking-tight text-balance text-cream sm:text-6xl">
                        {t.home.title} <span className="text-gold italic">Tombola</span>
                    </h1>
                    <p className="mx-auto max-w-xl text-base text-balance text-cream/65 sm:text-lg">
                        {t.home.subtitle}
                    </p>
                </div>

                {/* Main Options */}
                <div className="grid md:grid-cols-2 gap-4 lg:gap-6 max-w-4xl mx-auto">
                    <Option
                        href="/boards"
                        icon={<CardsIcon />}
                        title={t.home.boardsTitle}
                        description={t.home.boardsDescription}
                        cta={t.home.boardsLink}
                    />
                    <Option
                        href="/game"
                        icon={<GameIcon />}
                        title={t.home.gameTitle}
                        description={t.home.gameDescription}
                        cta={t.home.gameLink}
                    />
                </div>
            </section>
        </main>
    );
}
