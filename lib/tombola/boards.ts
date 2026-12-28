// Board generation
import type { Board, TombolaNumber, Sheet, Cell } from './types';
import { shuffle } from '../utils/shuffle';

const ROWS = 3;
const COLS = 9;
const NUM_PER_ROW = 5;
const NUM_BOARDS_PER_SHEET = 6;
const NUM_PER_BOARD = ROWS * NUM_PER_ROW;
const RECENT_BOARD_LIMIT = 10_000;

const columnOf = (n: TombolaNumber): number => (n === 90 ? 8 : Math.floor(n / 10));

function columnNumbers(col: number): TombolaNumber[] {
    const min = col === 0 ? 1 : col * 10;
    const max = col === COLS - 1 ? 90 : col * 10 + 9;
    return Array.from({ length: max - min + 1 }, (_, i) => min + i) as TombolaNumber[];
}

export function validateBoard(board: Board): boolean {
    if (!Array.isArray(board) || board.length !== NUM_PER_BOARD) return false;
    if (board.some((n) => !Number.isInteger(n) || n < 1 || n > 90)) return false;
    if (new Set(board).size !== NUM_PER_BOARD) return false;
    const columns: TombolaNumber[][] = Array.from({ length: COLS }, () => []);
    for (let r = 0; r < ROWS; r++) {
        let prevCol = -1;
        for (let i = 0; i < NUM_PER_ROW; i++) {
            const n = board[r * NUM_PER_ROW + i];
            const col = columnOf(n);
            if (col <= prevCol) return false;
            prevCol = col;
            columns[col].push(n);
        }
    }
    return columns.every(
        (nums) =>
            nums.length >= 1 &&
            nums.length <= ROWS &&
            nums.every((n, i) => i === 0 || n > nums[i - 1])
    );
}

export function validateSheet(sheet: Sheet): boolean {
    return (
        Array.isArray(sheet) &&
        sheet.length === NUM_BOARDS_PER_SHEET &&
        sheet.every(validateBoard) &&
        new Set(sheet.flat()).size === 90
    );
}

// Each possible nonempty set of rows for one column, in ascending row order.
const ROW_SUBSETS: readonly (readonly number[])[] = [
    [0],
    [1],
    [2],
    [0, 1],
    [0, 2],
    [1, 2],
    [0, 1, 2],
];
const SUBSETS_BY_COUNT: readonly (readonly (readonly number[])[])[] = [
    [],
    ROW_SUBSETS.slice(0, 3),
    ROW_SUBSETS.slice(3, 6),
    ROW_SUBSETS.slice(6),
];

// Pick a weighted alternative without relying on undocumented shuffle behavior.
function chooseWeighted<T>(options: readonly { value: T; weight: number }[]): T {
    const total = options.reduce((sum, option) => sum + option.weight, 0);
    if (total <= 0) throw new Error('no valid board layout');
    let draw = Math.random() * total;
    for (const option of options) {
        draw -= option.weight;
        if (draw < 0) return option.value;
    }
    return options[options.length - 1].value;
}

// Counts completions from row loads. Memoized per sampling call.
// This makes every valid 3×9 occupied-cell layout equally likely.
function layoutSampler(counts?: readonly number[]): number[][] {
    const memo = new Map<string, number>();
    const subsets = (col: number): readonly (readonly number[])[] =>
        counts ? SUBSETS_BY_COUNT[counts[col]] : ROW_SUBSETS;
    const completions = (col: number, a: number, b: number, c: number): number => {
        if (a > NUM_PER_ROW || b > NUM_PER_ROW || c > NUM_PER_ROW) return 0;
        if (col === COLS)
            return a === NUM_PER_ROW && b === NUM_PER_ROW && c === NUM_PER_ROW ? 1 : 0;
        const key = `${col},${a},${b},${c}`;
        const cached = memo.get(key);
        if (cached !== undefined) return cached;
        let total = 0;
        for (const rows of subsets(col)) {
            total += completions(
                col + 1,
                a + Number(rows.includes(0)),
                b + Number(rows.includes(1)),
                c + Number(rows.includes(2))
            );
        }
        memo.set(key, total);
        return total;
    };
    if (!completions(0, 0, 0, 0)) throw new Error('no row placement for column counts');
    const load = [0, 0, 0];
    const placement: number[][] = [];
    for (let col = 0; col < COLS; col++) {
        const options = subsets(col)
            .map((rows) => ({
                value: rows,
                weight: completions(
                    col + 1,
                    load[0] + Number(rows.includes(0)),
                    load[1] + Number(rows.includes(1)),
                    load[2] + Number(rows.includes(2))
                ),
            }))
            .filter((option) => option.weight > 0);
        const rows = chooseWeighted(options);
        placement.push([...rows]);
        for (const row of rows) load[row]++;
    }
    return placement;
}

function buildBoard(picks: TombolaNumber[][], placement: number[][]): Board {
    const rows: TombolaNumber[][] = [[], [], []];
    for (let c = 0; c < COLS; c++) {
        placement[c].forEach((row, i) => rows[row].push(picks[c][i]));
    }
    return rows.flat() as Board;
}

// Keep deduplication bounded: an infinite generator must not retain infinite history.
function recentBoards() {
    const keys = new Set<string>();
    const queue: string[] = [];
    return {
        has(board: Board): boolean {
            return keys.has(board.join(','));
        },
        add(board: Board): void {
            const key = board.join(',');
            if (keys.has(key)) return;
            keys.add(key);
            queue.push(key);
            if (queue.length > RECENT_BOARD_LIMIT) keys.delete(queue.shift()!);
        },
    };
}

export function* generateBoard(): Generator<Board, never, void> {
    const recent = recentBoards();
    while (true) {
        const placement = layoutSampler();
        const picks = placement.map((rows, col) =>
            shuffle(columnNumbers(col))
                .slice(0, rows.length)
                .sort((a, b) => a - b)
        );
        const board = buildBoard(picks, placement);
        if (recent.has(board)) continue;
        recent.add(board);
        yield board;
    }
}

// Give each board 15 numbers, each column all its 9/10/11 numbers.
// Randomized search remains cheap (54 cells), while layoutSampler removes
// first-solution bias from placements within each board.
function sheetCounts(): number[][] {
    const extraCol = Array.from(
        { length: COLS },
        (_, c) => columnNumbers(c).length - NUM_BOARDS_PER_SHEET
    );
    const extraCard = new Array<number>(NUM_BOARDS_PER_SHEET).fill(NUM_PER_BOARD - COLS);
    const counts = Array.from({ length: NUM_BOARDS_PER_SHEET }, () =>
        new Array<number>(COLS).fill(1)
    );
    const dfs = (cell: number): boolean => {
        if (cell === NUM_BOARDS_PER_SHEET * COLS) return true;
        const card = Math.floor(cell / COLS);
        const col = cell % COLS;
        const cellsLeftInRow = COLS - col - 1;
        const cardsLeftInCol = NUM_BOARDS_PER_SHEET - card - 1;
        for (const extra of shuffle([0, 1, 2])) {
            if (extra > extraCard[card] || extra > extraCol[col]) continue;
            const cardNeed = extraCard[card] - extra;
            const colNeed = extraCol[col] - extra;
            if (cardNeed > 2 * cellsLeftInRow || colNeed > 2 * cardsLeftInCol) continue;
            extraCard[card] -= extra;
            extraCol[col] -= extra;
            counts[card][col] = 1 + extra;
            if (dfs(cell + 1)) return true;
            extraCard[card] += extra;
            extraCol[col] += extra;
        }
        return false;
    };
    if (!dfs(0)) throw new Error('no feasible sheet column counts');
    return counts;
}

export function* generateSheet(): Generator<Sheet, never, void> {
    const recent = recentBoards();
    while (true) {
        const counts = sheetCounts();
        const placements = counts.map((row) => layoutSampler(row));
        const picks: TombolaNumber[][][] = Array.from({ length: NUM_BOARDS_PER_SHEET }, () => []);
        for (let col = 0; col < COLS; col++) {
            const nums = shuffle(columnNumbers(col));
            let offset = 0;
            for (let card = 0; card < NUM_BOARDS_PER_SHEET; card++) {
                const count = counts[card][col];
                picks[card][col] = nums.slice(offset, offset + count).sort((a, b) => a - b);
                offset += count;
            }
        }
        const sheet: Sheet = [
            buildBoard(picks[0], placements[0]),
            buildBoard(picks[1], placements[1]),
            buildBoard(picks[2], placements[2]),
            buildBoard(picks[3], placements[3]),
            buildBoard(picks[4], placements[4]),
            buildBoard(picks[5], placements[5]),
        ];
        if (sheet.some((board) => recent.has(board))) continue;
        for (const board of sheet) recent.add(board);
        yield sheet;
    }
}

export function boardToGrid(board: Board): Cell[][] {
    const grid: Cell[][] = Array.from({ length: ROWS }, () => new Array<Cell>(COLS).fill(null));
    for (let r = 0; r < ROWS; r++) {
        for (let i = 0; i < NUM_PER_ROW; i++) {
            const n = board[r * NUM_PER_ROW + i];
            grid[r][columnOf(n)] = n;
        }
    }
    return grid;
}
