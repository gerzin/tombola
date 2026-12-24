'use client';

import { useEffect, useRef } from 'react';
import { createFlake, drawFlake, type Flake } from './flake';
import { SnowPile, type SnowPileKind } from './snow-pile';

const PIXELS_PER_FLAKE = 7000; // Bigger screens get more snow.
const MAX_SNOWY_NUMBERS = 4; // Just a few, so the tabellone stays easy to read.
// The cards fill up quickly at first, then less and less snow stops on them.
const CARD_CHANCE_AT_START = 0.4;
const CARD_CHANCE_LATER = 0.06;
const SLOWDOWN_SECONDS = 60;
const POINTER_REACH = 24;
const AVOID_DISTANCE = 100; // How close to the mouse, or to a finger, a falling flake can get.
const AVOID_SPEED = 260;
const GRAVITY = 220;
const SNOW_COLOR = '#eef3f7';

/** A bit of snow that fell off a pile. It can land on the next panel below. */
interface Clump {
    x: number;
    y: number;
    size: number;
    speedX: number;
    speedY: number;
    from: SnowPile;
}

/** Panels always catch the snow. Other elements ask for it with `data-snow`. */
const kindOf = (element: Element) => (element.getAttribute('data-snow') ?? 'panel') as SnowPileKind;

/** Clears the canvas and matches it to its size on the page. */
function prepare(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
    const scale = Math.min(window.devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    context.fillStyle = SNOW_COLOR;
    context.strokeStyle = SNOW_COLOR;
}

const randomItem = <T,>(items: T[]): T | undefined =>
    items[Math.floor(Math.random() * items.length)];

/**
 * Falling snow. It settles on the panels, on the cards of the tabellone and on the numbers
 * still to come out. The flakes avoid the mouse or a finger. The pointer knocks
 * the settled snow off, and so does a number when it is extracted.
 */
export function Snowfall() {
    const fallingRef = useRef<HTMLCanvasElement>(null);
    const settledRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const falling = fallingRef.current;
        const settled = settledRef.current;
        const fallingContext = falling?.getContext('2d');
        const settledContext = settled?.getContext('2d');
        if (!falling || !settled || !fallingContext || !settledContext) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let width = 0;
        let height = 0;
        let flakes: Flake[] = [];
        let clumps: Clump[] = [];
        let piles = new Map<Element, SnowPile>();
        let secondsOnCards = 0; // How long it has been snowing on the cards of this page.
        let pointer: { x: number; y: number } | null = null; // The mouse or a finger.

        const pilesOf = (kind: SnowPileKind) =>
            [...piles.values()].filter((pile) => pile.kind === kind);

        const resize = () => {
            const sameWidth = width === window.innerWidth;
            width = window.innerWidth;
            height = window.innerHeight;
            // On phones the height changes while scrolling, when the address bar hides.
            if (sameWidth) return;
            flakes = Array.from({ length: Math.round((width * height) / PIXELS_PER_FLAKE) }, () =>
                createFlake(width, height)
            );
            flakes.forEach(aim);
        };

        const updatePiles = (seconds: number) => {
            const previous = piles;
            piles = new Map();
            for (const element of document.querySelectorAll<HTMLElement>('.panel, [data-snow]')) {
                const pile = previous.get(element) ?? new SnowPile(element, kindOf(element));
                piles.set(element, pile);
                pile.follow();
                pile.settle(seconds);
                // While a pile comes down, some of its snow falls on what is below.
                if (pile.melting && Math.random() < 3 * seconds) knockOff(pile, pile.randomX(), 0);
            }
            // The numbers just extracted don't hold the snow any more.
            for (const [element, pile] of previous) {
                if (!piles.has(element) && element.isConnected) shake(pile, 0);
            }
        };

        const knockOff = (pile: SnowPile, x: number, speedX: number) => {
            const y = pile.take(x);
            if (y === null) return;
            clumps.push({
                x,
                y,
                size: 0.6 + Math.random() * 0.6,
                speedX: speedX + (Math.random() - 0.5) * 40,
                speedY: speedX === 0 ? 0 : -Math.random() * 70, // Pushed snow jumps up a little.
                from: pile,
            });
        };

        /** Drops all the snow of a small pile. */
        const shake = (pile: SnowPile, speedX: number) => {
            for (let i = 0; i < 20; i++) knockOff(pile, pile.randomX(), speedX);
        };

        /** A number for the next flake: one with snow already, once there are enough of them. */
        const chooseNumber = () => {
            const numbers = pilesOf('number');
            const snowy = numbers.filter((pile) => !pile.isEmpty());
            return randomItem(snowy.length < MAX_SNOWY_NUMBERS ? numbers : snowy);
        };

        /** Where the next flake settles. Most of them don't: they just keep falling. */
        const chooseTarget = () => {
            const slowdown = Math.exp(-secondsOnCards / SLOWDOWN_SECONDS);
            const cardChance =
                CARD_CHANCE_LATER + (CARD_CHANCE_AT_START - CARD_CHANCE_LATER) * slowdown;
            if (Math.random() < cardChance) return randomItem(pilesOf('card'));
            if (Math.random() < 0.3) return randomItem(pilesOf('panel'));
            if (Math.random() < 0.05) return chooseNumber();
            return undefined;
        };

        const aim = (flake: Flake) => {
            flake.target = chooseTarget();
            flake.x = flake.target?.randomX() ?? Math.random() * width;
        };

        const sendBackToSky = (flake: Flake) => {
            // One screen higher, so it keeps snowing at the same pace.
            flake.y -= height;
            aim(flake);
        };

        /** Pushes the flake away from the pointer: the closer it is, the harder. */
        const avoidPointer = (flake: Flake, seconds: number) => {
            if (!pointer) return;
            const dx = flake.x - pointer.x;
            const dy = flake.y - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance === 0 || distance > AVOID_DISTANCE) return;
            const push = (1 - distance / AVOID_DISTANCE) * AVOID_SPEED * seconds;
            flake.x += (dx / distance) * push;
            flake.y += (dy / distance) * push;
        };

        const moveFlake = (flake: Flake, seconds: number) => {
            flake.phase += seconds;
            flake.x += Math.sin(flake.phase) * 6 * seconds;
            flake.y += (22 + flake.depth * 44) * seconds;
            avoidPointer(flake, seconds);

            const landed = flake.target?.touches(flake.x, flake.y);
            if (landed) flake.target?.add(flake.x, 1.5 + flake.depth * 1.5);
            if (landed || flake.y > height) sendBackToSky(flake);
        };

        /** Moves the clump and says whether it is still falling. */
        const moveClump = (clump: Clump, seconds: number) => {
            clump.speedY = Math.min(clump.speedY + GRAVITY * seconds, 300);
            clump.x += clump.speedX * seconds;
            clump.y += clump.speedY * seconds;

            const pile = pilesOf('panel').find(
                (pile) => pile !== clump.from && pile.touches(clump.x, clump.y)
            );
            pile?.add(clump.x, clump.size * 2);
            return !pile && clump.y < height;
        };

        const drawFalling = () => {
            prepare(falling, fallingContext);
            fallingContext.lineWidth = 0.7;
            flakes.forEach((flake) => drawFlake(fallingContext, flake));
            for (const { x, y, size } of clumps) {
                fallingContext.beginPath();
                fallingContext.arc(x, y, size, 0, Math.PI * 2);
                fallingContext.fill();
            }
        };

        const drawSettled = () => {
            prepare(settled, settledContext);
            // The piles know their place on the screen, this canvas starts at the top of the page.
            const page = settled.getBoundingClientRect();
            settledContext.translate(-page.left, -page.top);
            piles.forEach((pile) => pile.draw(settledContext));
        };

        let frame = 0;
        let last = performance.now();
        const animate = (now: number) => {
            // At most 0.05s, so the snow doesn't jump after the tab has been hidden.
            const seconds = Math.min((now - last) / 1000, 0.05);
            last = now;

            updatePiles(seconds);
            secondsOnCards = pilesOf('card').length > 0 ? secondsOnCards + seconds : 0;
            flakes.forEach((flake) => moveFlake(flake, seconds));
            clumps = clumps.filter((clump) => moveClump(clump, seconds));

            drawFalling();
            drawSettled();
            frame = requestAnimationFrame(animate);
        };

        /** Moves the pointer, knocking off the snow it touches. */
        const movePointer = (x: number, y: number) => {
            const speedX = (x - (pointer?.x ?? x)) * 12;
            const push = Math.max(-160, Math.min(160, speedX)) || 1;
            pointer = { x, y };

            for (const pile of piles.values()) {
                if (pile.kind === 'number') {
                    if (pile.contains(x, y)) shake(pile, push);
                    continue;
                }
                for (let i = -POINTER_REACH; i <= POINTER_REACH; i += 6) {
                    // Touched if the pointer is on the snow, or just around it.
                    if (pile.touches(x + i, y - 10) || pile.touches(x + i, y + 10)) {
                        knockOff(pile, x + i, push);
                    }
                }
            }
        };

        const onMouseMove = (event: PointerEvent) => {
            if (event.pointerType === 'mouse') movePointer(event.clientX, event.clientY);
        };
        const onMouseLeave = () => {
            pointer = null;
        };
        // Touch events, unlike pointer ones, keep coming while the page scrolls.
        const onTouch = (event: TouchEvent) => {
            const finger = event.touches[0];
            if (finger) movePointer(finger.clientX, finger.clientY);
            else pointer = null;
        };
        const touchEvents = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const;

        updatePiles(0); // The first flakes already need somewhere to settle.
        resize();
        frame = requestAnimationFrame(animate);
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onMouseMove);
        touchEvents.forEach((name) => window.addEventListener(name, onTouch, { passive: true }));
        document.documentElement.addEventListener('mouseleave', onMouseLeave);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onMouseMove);
            touchEvents.forEach((name) => window.removeEventListener(name, onTouch));
            document.documentElement.removeEventListener('mouseleave', onMouseLeave);
        };
    }, []);

    return (
        <>
            {/* The settled snow is part of the page, so it scrolls together with the panels. */}
            <canvas
                ref={settledRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 size-full print:hidden"
            />
            <canvas
                ref={fallingRef}
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-10 size-full print:hidden"
            />
        </>
    );
}
