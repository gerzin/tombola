import { TombolaNumber } from './types';

class TombolaGame {
    private round: number = -1;
    private numbers: TombolaNumber[] = Array.from(
        { length: 90 },
        (_, i) => (i + 1) as TombolaNumber
    );

    constructor() {}

    extractNumber(): TombolaNumber | null {
        if (this.finished()) return null;

        const next = ++this.round;
        const pick = next + Math.floor(Math.random() * (this.numbers.length - next));
        [this.numbers[next], this.numbers[pick]] = [this.numbers[pick], this.numbers[next]];

        return this.numbers[next];
    }

    finished(): boolean {
        return this.round + 1 >= this.numbers.length;
    }

    extractedNumbers(): TombolaNumber[] {
        return this.numbers.slice(0, this.round + 1);
    }
}

export default TombolaGame;
