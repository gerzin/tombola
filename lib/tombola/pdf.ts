import { PDFDocument, PDFFont, PDFPage, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import { boardToGrid } from './boards';
import type { Texts } from '../i18n/it';
import type { Board } from './types';

export type Mode = 'cards' | 'sheets';

// One generated unit: a single card (cards mode) or a full sheet of 6 cards (sheets mode).
export type Unit = Board[];

export const TEXT_MAX_LENGTH = 40;

const MARGIN = 30;
const LABEL_HEIGHT = 18;
const LABEL_SIZE = 8;
const BLACK = rgb(0, 0, 0);

const CARDS_PER_PAGE = 12;
const CARD_MARGIN_X = 4;
const CARD_GAP_X = 10;
const CARD_WIDTH_SINGLE = (PageSizes.A4[0] - 2 * CARD_MARGIN_X - CARD_GAP_X) / 2;
const SHEETS_PER_PAGE = 2;
const SHEET_GAP = 4;
const SHEET_MARGIN = 6;
// Width-to-height ratio of a sheet card; keeps it clearly wider than tall.
const SHEET_CARD_ASPECT = 1.8;

export function cardLabel(
    mode: Mode,
    text: string,
    unit: number,
    board: number,
    names: Texts['pdf']
): string {
    const number =
        mode === 'sheets'
            ? `${names.sheet} ${unit + 1} · ${names.card} ${board + 1}`
            : `${names.card} ${unit + 1}`;
    return [text.trim(), number].filter(Boolean).join(' · ');
}

// pdf-lib's standard fonts only encode WinAnsi characters, so unsupported input is dropped.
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
    cellRatio = 1.1
) {
    const cellW = width / 9;
    const cellH = cellW * cellRatio;
    const gridH = cellH * 3;
    const yBottom = yTop - gridH - LABEL_HEIGHT;

    boardToGrid(board).forEach((row, r) =>
        row.forEach((cell, c) => {
            const cx = x + c * cellW;
            const cy = yTop - (r + 1) * cellH;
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

    // Shrink the label so it never overflows the card.
    const maxTextWidth = width - 8;
    const fitted = Math.min(
        LABEL_SIZE,
        (LABEL_SIZE * maxTextWidth) / font.widthOfTextAtSize(label, LABEL_SIZE)
    );
    page.drawText(label, {
        x: x + 4,
        y: yBottom + 5,
        size: Math.max(fitted, 4),
        font,
        color: BLACK,
    });
}

/**
 * Builds an A4 PDF with all units.
 * - cards: portrait, 2 columns x 6 rows of single cards per page.
 * - sheets: landscape, 2 sheets per page side by side, split by a dashed cut line.
 */
export async function buildBoardsPdf(
    mode: Mode,
    text: string,
    units: Unit[],
    names: Texts['pdf']
): Promise<Uint8Array<ArrayBuffer>> {
    const cleanText = toWinAnsi(text).slice(0, TEXT_MAX_LENGTH);
    const entries = units.flatMap((unit, u) =>
        unit.map((board, b) => ({
            board,
            label: toWinAnsi(cardLabel(mode, cleanText, u, b, names)),
        }))
    );

    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);

    if (mode === 'cards') {
        const [pageWidth, pageHeight] = PageSizes.A4;
        const cols = 2;
        const rows = 6;
        const slotH = (pageHeight - 2 * MARGIN) / rows;

        for (let start = 0; start < entries.length; start += CARDS_PER_PAGE) {
            const page = doc.addPage([pageWidth, pageHeight]);
            entries.slice(start, start + CARDS_PER_PAGE).forEach(({ board, label }, i) => {
                const col = i % cols;
                const row = Math.floor(i / cols);
                const x = CARD_MARGIN_X + col * (CARD_WIDTH_SINGLE + CARD_GAP_X);
                const slotTop = pageHeight - MARGIN - row * slotH;
                const yTop = slotTop - (slotH - cardHeight(CARD_WIDTH_SINGLE)) / 2;
                drawCard(page, font, board, label, x, yTop, CARD_WIDTH_SINGLE);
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
                    drawCard(page, font, board, label, x, yTop, cardW, cellRatio);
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
