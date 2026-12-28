import { Achievement, TombolaNumber } from './types';

const ACHIEVEMENT_ORDER = [
    Achievement.Ambo,
    Achievement.Terno,
    Achievement.Quaterna,
    Achievement.Cinquina,
    Achievement.Tombola,
] as const;

const MIN_DRAWS_FOR_PRIZE = [2, 3, 4, 5, 15] as const;

class TombolaGame {
    private round = -1;
    private readonly numbers: TombolaNumber[] = Array.from(
        { length: 90 },
        (_, i) => (i + 1) as TombolaNumber
    );
    private readonly achievementNumbers: TombolaNumber[] = [];

    extractNumber(): TombolaNumber | null {
        if (this.finished()) return null;
        const next = ++this.round;
        const pick = next + Math.floor(Math.random() * (this.numbers.length - next));
        [this.numbers[next], this.numbers[pick]] = [this.numbers[pick], this.numbers[next]];
        return this.numbers[next];
    }

    finished(): boolean {
        return this.round + 1 === this.numbers.length;
    }

    extractedNumbers(): TombolaNumber[] {
        return this.numbers.slice(0, this.round + 1);
    }

    nextAchievement(): Achievement | null {
        return ACHIEVEMENT_ORDER[this.achievementNumbers.length] ?? null;
    }

    achievementHistory(): TombolaNumber[] {
        return [...this.achievementNumbers];
    }

    setAchievement(): TombolaNumber {
        const index = this.achievementNumbers.length;
        if (index >= ACHIEVEMENT_ORDER.length) {
            throw new Error('All achievements have already been scored.');
        }

        const drawCount = this.round + 1;
        if (drawCount < MIN_DRAWS_FOR_PRIZE[index]) {
            throw new Error('Not enough numbers have been drawn for this achievement.');
        }

        const drawn = this.numbers[this.round];
        if (this.achievementNumbers.includes(drawn)) {
            throw new Error('This number has already received an achievement.');
        }

        this.achievementNumbers.push(drawn);
        return drawn;
    }

    unsetAchievement(): TombolaNumber | null {
        return this.achievementNumbers.pop() ?? null;
    }
}

export default TombolaGame;
