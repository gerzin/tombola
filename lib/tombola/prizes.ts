/** The prizes of a tombola, in the order they are won. `numbers` is how many it takes on a row. */
export const PRIZES = [
    { id: 'ambo', name: 'Ambo', numbers: 2 },
    { id: 'terno', name: 'Terno', numbers: 3 },
    { id: 'quaterna', name: 'Quaterna', numbers: 4 },
    { id: 'cinquina', name: 'Cinquina', numbers: 5 },
    { id: 'tombola', name: 'Tombola', numbers: 15 },
] as const;

export type Prize = (typeof PRIZES)[number];

export interface Win {
    prize: Prize;
    /** The number it was made with. */
    number: number;
}
