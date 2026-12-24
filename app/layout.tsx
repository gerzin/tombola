import type { Metadata } from 'next';
import { type ReactNode } from 'react';
import { SITE_URL } from '@/lib/site';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';
import Nav from '@/components/ui/nav/nav';
import Footer from '@/components/ui/footer/footer';
import { WinterBackground } from '@/components/ui/winter-background/winter-background';
import { assetPath } from '@/lib/asset-path';
import { GameGuardProvider } from '@/lib/game-guard';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });

const TITLE = 'Tombola online gratis – Gioca a Tombola';
const DESCRIPTION =
    'Gioca a tombola online gratis: estrazione dei numeri, tabellone, smorfia napoletana e siciliana e cartelle da stampare in PDF.';

export const metadata: Metadata = {
    title: { default: TITLE, template: '%s | Tombola' },
    description: DESCRIPTION,
    alternates: { canonical: `${SITE_URL}/` },
    openGraph: {
        type: 'website',
        locale: 'it_IT',
        siteName: 'Tombola',
        images: `${SITE_URL}/android-chrome-512x512.png`,
    },
    twitter: { card: 'summary' },
};

// Structured data, so that search engines know this is a free web game.
const JSON_LD = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Tombola',
    url: `${SITE_URL}/`,
    description: DESCRIPTION,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    inLanguage: 'it',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="it" className={`${inter.variable} ${fraunces.variable}`}>
            <head>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
                />
                <meta charSet="UTF-8" />
                <meta name="viewport" content="width=device-width" />
                <meta name="theme-color" content="#000000" />
                <link rel="manifest" href={assetPath('/site.webmanifest')} />
                <link rel="apple-touch-icon" href={assetPath('/apple-touch-icon.png')} />
            </head>
            <body className="relative flex min-h-dvh flex-col font-sans antialiased">
                <WinterBackground />
                <GameGuardProvider>
                    <Nav />
                    {children}
                    <Footer />
                </GameGuardProvider>
            </body>
        </html>
    );
}
