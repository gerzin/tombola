import type { SnowPile } from './snow-pile';

// The far flakes are tiny dots. From this depth on, they are close enough to see their shape.
const CRYSTAL_DEPTH = 0.7;

export interface Flake {
    x: number;
    y: number;
    /** From 0 (far away: small, slow and faint) to 1 (close). */
    depth: number;
    /** Grows with time: it sways the flake and turns the crystals. */
    phase: number;
    /** The pile it will settle on. Without one, it falls all the way down. */
    target?: SnowPile;
}

/** They all start above the screen, so it begins to snow when the page opens. */
export function createFlake(width: number, height: number): Flake {
    return {
        x: Math.random() * width,
        y: -Math.random() * height,
        depth: Math.random(),
        phase: Math.random() * Math.PI * 2,
    };
}

export function drawFlake(context: CanvasRenderingContext2D, flake: Flake) {
    const { x, y, depth, phase } = flake;
    context.globalAlpha = 0.15 + depth * 0.65;
    context.beginPath();
    if (depth < CRYSTAL_DEPTH) {
        context.arc(x, y, 0.5 + depth * 0.8, 0, Math.PI * 2);
        context.fill();
    } else {
        traceCrystal(context, x, y, 1.4 + depth * 1.6, phase * 0.4);
        context.stroke();
    }
    context.globalAlpha = 1;
}

/** The classic snowflake: six arms, each one with two small branches. */
function traceCrystal(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    turn: number
) {
    for (let arm = 0; arm < 6; arm++) {
        const angle = turn + (arm * Math.PI) / 3;
        const pointAt = (distance: number, side = 0): [number, number] => [
            x + Math.cos(angle + side) * radius * distance,
            y + Math.sin(angle + side) * radius * distance,
        ];
        context.moveTo(x, y);
        context.lineTo(...pointAt(1));
        context.moveTo(...pointAt(0.9, -0.4));
        context.lineTo(...pointAt(0.55));
        context.lineTo(...pointAt(0.9, 0.4));
    }
}
