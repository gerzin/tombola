const COLUMN_WIDTH = 2;
const MAX_STEP = 0.65; // Between two columns. If it's steeper, the snow slides down.
const SNOWY_NUMBERS_AT_START = 0.03; // About three out of ninety.
const MELTING_SPEED = 0.7; // Pixels per second.

/** What the snow settles on, and how high it can get there. */
const MAX_HEIGHTS = { panel: 14, card: 5, number: 5 };

export type SnowPileKind = keyof typeof MAX_HEIGHTS;

/** The snow lying on top of an element, kept as a row of thin columns. */
export class SnowPile {
    private heights: number[] = [];
    private left = 0;
    private top = 0;
    private bottom = 0;
    private radius = 0;
    private width = 0;
    /** Once the pile is full it slowly comes down, then it starts growing again. */
    melting = false;

    constructor(
        readonly element: HTMLElement,
        readonly kind: SnowPileKind
    ) {}

    /** Follows the element when the page scrolls or changes size. */
    follow() {
        const { element } = this;
        // Unlike the box below, this width doesn't change while a number is lit up and scaled.
        const width = element.offsetWidth;
        const resized = width !== this.width;
        if (resized) {
            const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius);
            this.radius = Math.min(radius, width / 2, element.offsetHeight / 2);
            this.width = width;
        }

        const box = element.getBoundingClientRect();
        this.top = box.top;
        this.bottom = box.bottom;
        // The snow leaves out the ends, where the rounded corners are too steep.
        this.left = box.left + this.radius * 0.3;
        if (resized) this.startOver();
    }

    /** Clears the pile and leaves a few random patches, so the page never starts without snow. */
    private startOver() {
        const columns = Math.max(Math.floor((this.width - this.radius * 0.6) / COLUMN_WIDTH), 0);
        this.heights = new Array(columns).fill(0);

        let patches = Math.round((this.width / 70) * (0.6 + Math.random()));
        if (this.kind === 'number') patches = Math.random() < SNOWY_NUMBERS_AT_START ? 2 : 0;
        for (let i = 0; i < patches; i++) this.add(this.randomX(), 1.5 + Math.random() * 1.5);
    }

    /** Whether something at (x, y) has just touched the snow, or the bare top of the element. */
    touches(x: number, y: number) {
        const column = this.columnAt(x);
        if (this.heights[column] === undefined) return false;
        const surface = this.surfaceAt(column);
        return y >= surface && y < surface + 12;
    }

    /** Whether (x, y) is anywhere on the element. */
    contains(x: number, y: number) {
        return y >= this.top && y <= this.bottom && this.heights[this.columnAt(x)] !== undefined;
    }

    /** Adds a flake. The middle gets more snow than the sides, so it grows into a mound. */
    add(x: number, size: number) {
        const column = this.columnAt(x);
        const middle = Math.sin((Math.PI * column) / this.heights.length);
        this.change(column, size * (0.25 + middle));
    }

    /** Takes some snow away at `x`. Returns the height it was at, or null if there was none. */
    take(x: number) {
        const column = this.columnAt(x);
        if (!(this.heights[column] > 0.5)) return null;
        const surface = this.surfaceAt(column);
        this.change(column, -3);
        return surface;
    }

    /** Lets the snow settle: steep parts slide down, and a full pile melts. */
    settle(seconds: number) {
        const { heights } = this;
        for (let i = 0; i < heights.length; i++) {
            const next = heights[i + 1] ?? 0; // Nothing beyond the last column.
            const extra = Math.abs(heights[i] - next) - MAX_STEP;
            if (extra <= 0) continue;
            const slide = Math.sign(heights[i] - next) * (extra / 2);
            heights[i] -= slide;
            if (i + 1 < heights.length) heights[i + 1] += slide;
        }
        if (heights.length > 0) heights[0] = Math.min(heights[0], MAX_STEP);

        const highest = Math.max(0, ...heights);
        if (highest >= MAX_HEIGHTS[this.kind]) this.melting = true;
        if (highest < 1) this.melting = false;
        if (this.melting) {
            this.heights = heights.map((height) => Math.max(height - MELTING_SPEED * seconds, 0));
        }
    }

    randomX() {
        return this.left + Math.random() * this.heights.length * COLUMN_WIDTH;
    }

    isEmpty() {
        return !this.heights.some((height) => height > 0.4);
    }

    draw(context: CanvasRenderingContext2D) {
        if (this.isEmpty()) return;
        // Along the snow from left to right, then back along the edge of the element.
        // Where no flake has landed the two lines are the same, so nothing is drawn.
        context.beginPath();
        this.heights.forEach((_, i) => {
            context.lineTo(this.left + (i + 0.5) * COLUMN_WIDTH, this.surfaceAt(i));
        });
        for (let i = this.heights.length - 1; i >= 0; i--) {
            context.lineTo(
                this.left + (i + 0.5) * COLUMN_WIDTH,
                this.edgeAt(i) + Math.min(this.heights[i], 1)
            );
        }
        context.fill();
    }

    private columnAt(x: number) {
        return Math.floor((x - this.left) / COLUMN_WIDTH);
    }

    /** The top of the element at a column: lower near the ends, where the corners are round. */
    private edgeAt(column: number) {
        const fromEnd = Math.min(column, this.heights.length - 1 - column) * COLUMN_WIDTH;
        const intoCorner = this.radius - (this.radius * 0.3 + fromEnd);
        if (intoCorner <= 0) return this.top;
        return this.top + this.radius - Math.sqrt(this.radius ** 2 - intoCorner ** 2);
    }

    private surfaceAt(column: number) {
        return this.edgeAt(column) - this.heights[column];
    }

    /** Spreads the change over the nearby columns too, so the surface stays smooth. */
    private change(column: number, amount: number) {
        for (let distance = -3; distance <= 3; distance++) {
            const i = column + distance;
            if (this.heights[i] === undefined) continue;
            const share = 1 - Math.abs(distance) / 4;
            this.heights[i] = Math.max(this.heights[i] + amount * share, 0);
        }
    }
}
