'use client';

import { useSyncExternalStore } from 'react';
import { Snowfall } from './snowfall';

/** The winter scene is shown from 20 December to 10 January, both included. */
const isWinterSeason = () => {
    const today = new Date();
    const month = today.getMonth();
    const day = today.getDate();
    return (month === 11 && day >= 20) || (month === 0 && day <= 10);
};

const isChristmas = () => {
    const today = new Date();
    return today.getMonth() === 11 && today.getDate() === 25;
};

const neverChanges = () => () => {};

/** Where the trees stand on the hills. `size` 1 is a tree 100 units tall. */
const TREES = [
    { x: 60, y: 205, size: 1.25 },
    { x: 150, y: 215, size: 0.8 },
    { x: 330, y: 222, size: 1 },
    { x: 585, y: 214, size: 0.85 },
    { x: 660, y: 212, size: 1.3 },
    { x: 800, y: 214, size: 0.95 },
    { x: 1080, y: 206, size: 0.8 },
    { x: 1250, y: 196, size: 1.3 },
    { x: 1345, y: 194, size: 0.9 },
];

/** Lights on each tree, placed by hand from top to bottom. */
const LIGHTS = [
    { x: -5, y: -72, color: 'fill-gold-light' },
    { x: 9, y: -56, color: 'fill-crimson' },
    { x: -13, y: -40, color: 'fill-gold' },
    { x: 6, y: -33, color: 'fill-gold-light' },
    { x: 20, y: -17, color: 'fill-crimson' },
    { x: -20, y: -14, color: 'fill-gold-light' },
];

function Tree({ x, y, size }: (typeof TREES)[number]) {
    return (
        <g transform={`translate(${x} ${y}) scale(${size})`}>
            <rect x="-4" y="-8" width="8" height="14" fill="#2a1a14" />
            <path d="M0 -58 L32 -6 L-32 -6 Z" fill="#143524" />
            <path d="M0 -80 L25 -32 L-25 -32 Z" fill="#194230" />
            <path d="M0 -100 L18 -58 L-18 -58 Z" fill="#1f4f3a" />
            {/* Snow on the top. */}
            <path d="M0 -100 L9 -79 L4 -82 L0 -77 L-4 -82 L-9 -79 Z" fill="#e8eef2" />
            {LIGHTS.map((light, i) => (
                <circle
                    key={i}
                    cx={light.x}
                    cy={light.y}
                    r="2.2"
                    className={`animate-twinkle motion-reduce:animate-none ${light.color}`}
                    style={{ animationDelay: `${(i * 0.7 + x * 0.01) % 3}s` }}
                />
            ))}
        </g>
    );
}

/**
 * The scene behind every page during the holidays: snowy hills and falling snow.
 * On Christmas Day the trees appear.
 */
export function WinterBackground() {
    // The pages are built ahead of time, so the date is only known in the browser.
    const winterSeason = useSyncExternalStore(neverChanges, isWinterSeason, () => false);
    const christmas = useSyncExternalStore(neverChanges, isChristmas, () => false);

    if (!winterSeason) return null;

    return (
        <>
            <div
                aria-hidden="true"
                data-winter
                className="pointer-events-none fixed inset-0 -z-10 bg-ink print:hidden"
            >
                <svg
                    viewBox="0 0 1440 300"
                    preserveAspectRatio="xMidYMax slice"
                    className="absolute bottom-0 h-[38%] w-full"
                >
                    <path d="M0 190 Q200 130 480 190 T960 180 T1440 160 V300 H0 Z" fill="#3b3440" />
                    {christmas && TREES.map((tree) => <Tree key={tree.x} {...tree} />)}
                    <path
                        d="M0 205 Q260 240 620 212 T1100 208 T1440 192 V300 H0 Z"
                        fill="#a9b4c2"
                    />
                    <path d="M0 250 Q360 215 760 250 T1440 235 V300 H0 Z" fill="#dfe6ec" />
                </svg>
            </div>
            <Snowfall />
        </>
    );
}
