import {
    PDFDocument,
    PDFFont,
    PDFImage,
    PDFPage,
    PageSizes,
    StandardFonts,
    rgb,
    pushGraphicsState,
    popGraphicsState,
    rectangle,
    clip,
    endPath,
} from 'pdf-lib';
import { boardToGrid } from './boards';
import type { Board } from './types';
export type Mode = 'cards' | 'sheets';
export type Unit = Board[];
export const TEXT_MAX_LENGTH = 40;
const MARGIN = 14;
const LABEL_HEIGHT = 18;
const LABEL_SIZE = 8;
const BLACK = rgb(0, 0, 0);
export const CARDS_PER_PAGE = 6;
export type CardsPerPage = 6 | 12;
const CARD_GAP_X = 8;
const CARD_GAP_Y = 8;
const SHEETS_PER_PAGE = 2;
const SHEET_GAP = 4;
const SHEET_MARGIN = 6;
const SHEET_CARD_ASPECT = 1.8;
export function cardLabel(
    mode: Mode,
    text: string,
    unit: number,
    board: number,
    showCardLabels = true
): string {
    const number = showCardLabels
        ? mode === 'sheets'
            ? `Foglio ${unit + 1} · Cartella ${board + 1}`
            : `Cartella ${unit + 1}`
        : '';
    return [text.trim(), number].filter(Boolean).join(' · ');
}
// Stable pseudo-random positions derived from card numbers: preview and PDF agree.
// Only select blank cells; never obscure a number. Up to three separated logos per card.
export function logoCells(board: Board): [number, number][] {
    const grid = boardToGrid(board);
    const blanks: [number, number][] = [];
    let hash = 2166136261;
    grid.forEach((row, r) =>
        row.forEach((value, c) => {
            hash = Math.imul(hash ^ (value ?? 0) ^ (r * 9 + c), 16777619) >>> 0;
            if (value === null) blanks.push([r, c]);
        })
    );
    for (let i = blanks.length - 1; i > 0; i--) {
        hash ^= hash << 13;
        hash ^= hash >>> 17;
        hash ^= hash << 5;
        hash >>>= 0;
        const j = hash % (i + 1);
        [blanks[i], blanks[j]] = [blanks[j], blanks[i]];
    }
    const apart = ([r, c]: [number, number], [s, d]: [number, number]) =>
        Math.max(Math.abs(r - s), Math.abs(c - d)) > 1;
    const distance = ([r, c]: [number, number], [s, d]: [number, number]) =>
        Math.abs(r - s) + Math.abs(c - d);
    let best: [number, number][] = [];
    let bestScore = -1;
    for (let i = 0; i < blanks.length; i++) {
        for (let j = i + 1; j < blanks.length; j++) {
            if (!apart(blanks[i], blanks[j])) continue;
            for (let k = j + 1; k < blanks.length; k++) {
                if (!apart(blanks[i], blanks[k]) || !apart(blanks[j], blanks[k])) continue;
                const score = Math.min(
                    distance(blanks[i], blanks[j]),
                    distance(blanks[i], blanks[k]),
                    distance(blanks[j], blanks[k])
                );
                if (score > bestScore) {
                    best = [blanks[i], blanks[j], blanks[k]];
                    bestScore = score;
                }
            }
        }
    }
    if (best.length) return best;
    let pair: [number, number][] = [];
    let pairDistance = -1;
    for (let i = 0; i < blanks.length; i++) {
        for (let j = i + 1; j < blanks.length; j++) {
            if (!apart(blanks[i], blanks[j])) continue;
            const score = distance(blanks[i], blanks[j]);
            if (score > pairDistance) {
                pair = [blanks[i], blanks[j]];
                pairDistance = score;
            }
        }
    }
    return pair.length ? pair : blanks.slice(0, 1);
}
const toWinAnsi = (s: string) => s.replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
function cardHeight(width: number, cellRatio = 1.1): number {
    return (width / 9) * cellRatio * 3 + LABEL_HEIGHT;
}
function drawCard(
    page: PDFPage,
    font: PDFFont,
    board: Board,
    label: string,
    x: number,
    yTop: number,
    width: number,
    logo?: PDFImage,
    cellRatio = 1.1
) {
    const cellW = width / 9;
    const cellH = cellW * cellRatio;
    const gridH = cellH * 3;
    const yBottom = yTop - gridH - LABEL_HEIGHT;
    const selected = logo ? new Set(logoCells(board).map(([r, c]) => r * 9 + c)) : null;
    boardToGrid(board).forEach((row, r) =>
        row.forEach((cell, c) => {
            const cx = x + c * cellW;
            const cy = yTop - (r + 1) * cellH;
            if (cell === null && logo && selected?.has(r * 9 + c)) {
                const scale = Math.max(cellW / logo.width, cellH / logo.height);
                const imageW = logo.width * scale;
                const imageH = logo.height * scale;
                page.pushOperators(
                    pushGraphicsState(),
                    rectangle(cx, cy, cellW, cellH),
                    clip(),
                    endPath()
                );
                page.drawImage(logo, {
                    x: cx + (cellW - imageW) / 2,
                    y: cy + (cellH - imageH) / 2,
                    width: imageW,
                    height: imageH,
                });
                page.pushOperators(popGraphicsState());
            }
            page.drawRectangle({
                x: cx,
                y: cy,
                width: cellW,
                height: cellH,
                borderColor: BLACK,
                borderWidth: 0.6,
            });
            if (cell === null) return;
            const text = String(cell);
            const size = Math.min(cellW * 0.75, cellH * 0.55, 18);
            page.drawText(text, {
                x: cx + (cellW - font.widthOfTextAtSize(text, size)) / 2,
                y: cy + (cellH - size * 0.7) / 2,
                size,
                font,
                color: BLACK,
            });
        })
    );
    page.drawRectangle({
        x,
        y: yBottom,
        width,
        height: gridH + LABEL_HEIGHT,
        borderColor: BLACK,
        borderWidth: 1.5,
    });
    page.drawLine({
        start: { x, y: yBottom + LABEL_HEIGHT },
        end: { x: x + width, y: yBottom + LABEL_HEIGHT },
        thickness: 0.6,
        color: BLACK,
    });
    const maxTextWidth = width - 8;
    const textWidth = font.widthOfTextAtSize(label, LABEL_SIZE);
    const fitted = textWidth
        ? Math.min(LABEL_SIZE, (LABEL_SIZE * maxTextWidth) / textWidth)
        : LABEL_SIZE;
    page.drawText(label, {
        x: x + 4,
        y: yBottom + 5,
        size: Math.max(fitted, 4),
        font,
        color: BLACK,
    });
}
/** Builds A4 PDF: six or twelve individual cards, or two 6-card sheets per page. */
export async function buildBoardsPdf(
    mode: Mode,
    text: string,
    units: Unit[],
    logoBytes?: Uint8Array<ArrayBuffer>,
    logoType?: 'image/png' | 'image/jpeg',
    cardsPerPage: CardsPerPage = CARDS_PER_PAGE,
    showCardLabels = true
): Promise<Uint8Array<ArrayBuffer>> {
    const cleanText = toWinAnsi(text).slice(0, TEXT_MAX_LENGTH);
    const entries = units.flatMap((unit, u) =>
        unit.map((board, b) => ({
            board,
            label: toWinAnsi(cardLabel(mode, cleanText, u, b, showCardLabels)),
        }))
    );
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const logo =
        logoBytes && logoType
            ? logoType === 'image/png'
                ? await doc.embedPng(logoBytes)
                : await doc.embedJpg(logoBytes)
            : undefined;
    if (mode === 'cards') {
        const [portraitWidth, portraitHeight] = PageSizes.A4;
        const pageWidth = portraitHeight;
        const pageHeight = portraitWidth;
        const cols = cardsPerPage === 12 ? 3 : 2;
        const rows = cardsPerPage / cols;
        const cardW = (pageWidth - 2 * MARGIN - (cols - 1) * CARD_GAP_X) / cols;
        const slotH = (pageHeight - 2 * MARGIN - (rows - 1) * CARD_GAP_Y) / rows;
        // Both layouts fit A4 landscape without shrinking cells: 2x3 or 3x4.
        for (let start = 0; start < entries.length; start += cardsPerPage) {
            const page = doc.addPage([pageWidth, pageHeight]);
            entries.slice(start, start + cardsPerPage).forEach(({ board, label }, i) => {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const x = MARGIN + col * (cardW + CARD_GAP_X);
                const slotTop = pageHeight - MARGIN - row * (slotH + CARD_GAP_Y);
                const yTop = slotTop - (slotH - cardHeight(cardW)) / 2;
                drawCard(page, font, board, label, x, yTop, cardW, logo);
            });
        }
    } else {
        const [portraitWidth, portraitHeight] = PageSizes.A4;
        const pageWidth = portraitHeight;
        const pageHeight = portraitWidth;
        const half = pageWidth / SHEETS_PER_PAGE;
        const cardW = (half - 2 * SHEET_MARGIN - SHEET_GAP) / 2;
        const cardsPerSheet = 6;
        const cardH = cardW / SHEET_CARD_ASPECT;
        const cellRatio = (cardH - LABEL_HEIGHT) / 3 / (cardW / 9);
        const sheetH = 3 * cardH + 2 * SHEET_GAP;
        const sheetTop = (pageHeight + sheetH) / 2;
        for (let start = 0; start < entries.length; start += cardsPerSheet * SHEETS_PER_PAGE) {
            const page = doc.addPage([pageWidth, pageHeight]);
            entries
                .slice(start, start + cardsPerSheet * SHEETS_PER_PAGE)
                .forEach(({ board, label }, i) => {
                    const sheet = Math.floor(i / cardsPerSheet);
                    const within = i % cardsPerSheet;
                    const col = within % 2;
                    const row = Math.floor(within / 2);
                    const x = sheet * half + SHEET_MARGIN + col * (cardW + SHEET_GAP);
                    const yTop = sheetTop - row * (cardH + SHEET_GAP);
                    drawCard(page, font, board, label, x, yTop, cardW, logo, cellRatio);
                });
            page.drawLine({
                start: { x: half, y: 0 },
                end: { x: half, y: pageHeight },
                thickness: 0.8,
                color: BLACK,
                dashArray: [6, 4],
            });
        }
    }
    return new Uint8Array(await doc.save());
}
