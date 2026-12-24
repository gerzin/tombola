'use client';

import { useEffect, useRef } from 'react';

const COLORS = ['#e2b15a', '#f6d995', '#b5123b', '#f8f0df', '#ffffff'];
const PIECES = 160;
const GRAVITY = 0.12;
const DURATION_MS = 6000;

interface Piece {
    x: number;
    y: number;
    speedX: number;
    speedY: number;
    size: number;
    angle: number;
    spin: number;
    color: string;
}

/** Shoots a piece of confetti from (x, y) upwards, spread around `direction` (radians). */
function launch(x: number, y: number, direction: number, power: number): Piece {
    const angle = direction + (Math.random() - 0.5) * 0.9;
    const speed = power * (0.6 + Math.random() * 0.6);
    return {
        x,
        y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        size: 6 + Math.random() * 6,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
    };
}

/** Confetti bursting from the two bottom corners of the screen. Draws nothing with reduced motion. */
export function Confetti() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const width = window.innerWidth;
        const height = window.innerHeight;
        const scale = Math.min(window.devicePixelRatio, 2);
        canvas.width = width * scale;
        canvas.height = height * scale;
        context.scale(scale, scale);

        const power = Math.max(width, height) / 55;
        const pieces = Array.from({ length: PIECES }, (_, i) =>
            i % 2
                ? launch(0, height, -Math.PI / 3, power)
                : launch(width, height, (-Math.PI * 2) / 3, power)
        );

        const start = performance.now();
        let frame = 0;
        const draw = (now: number) => {
            context.clearRect(0, 0, width, height);
            for (const piece of pieces) {
                piece.speedX *= 0.99;
                piece.speedY = Math.min(piece.speedY + GRAVITY, 4); // Paper falls slowly.
                piece.x += piece.speedX;
                piece.y += piece.speedY;
                piece.angle += piece.spin;

                // Turning on itself, the piece looks thinner and thicker.
                context.save();
                context.translate(piece.x, piece.y);
                context.rotate(piece.angle);
                context.fillStyle = piece.color;
                context.fillRect(
                    -piece.size / 2,
                    -piece.size / 4,
                    piece.size,
                    (piece.size / 2) * Math.abs(Math.cos(piece.angle * 2))
                );
                context.restore();
            }
            if (now - start < DURATION_MS) frame = requestAnimationFrame(draw);
            else context.clearRect(0, 0, width, height);
        };
        frame = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 size-full"
        />
    );
}
