import { Achievement, TombolaNumber } from './types';

const ACHIEVEMENT_ORDER = [
    Achievement.Ambo,
    Achievement.Terno,
    Achievement.Quaterna,
    Achievement.Cinquina,
    Achievement.Tombola,
] as const;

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
        return (
            this.achievementNumbers.length === ACHIEVEMENT_ORDER.length ||
            this.round + 1 === this.numbers.length
        );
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
        if (this.nextAchievement() === null) throw new Error('Tombola has already been scored.');
        if (this.round < 0) throw new Error('Draw a number before recording an achievement.');
        const drawn = this.numbers[this.round];
        this.achievementNumbers.push(drawn);
        return drawn;
    }
    unsetAchievement(): TombolaNumber | null {
        return this.achievementNumbers.pop() ?? null;
    }
}

export default TombolaGame;
