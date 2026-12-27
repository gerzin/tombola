'use client';
import { useEffect, useState } from 'react';
import Stack from '@/components/ui/card/stack';
import { boardToGrid, generateBoard, generateSheet } from '@/lib/tombola/boards';
import {
    buildBoardsPdf,
    cardLabel,
    CARDS_PER_PAGE,
    logoCells,
    TEXT_MAX_LENGTH,
} from '@/lib/tombola/pdf';
import type { CardsPerPage, Mode, Unit } from '@/lib/tombola/pdf';

const LIMITS: Record<Mode, { min: number; max: number }> = {
    cards: { min: 1, max: Infinity },
    sheets: { min: 1, max: Infinity },
};
const LABEL = 'mb-2 block text-sm font-semibold text-cream/80';
const HINT = 'mt-1.5 text-xs text-cream/45';
const FIELD =
    'w-full rounded-xl border border-cream/10 bg-black/35 px-4 py-2.5 text-base text-cream outline-none transition-colors placeholder:text-cream/30 focus:border-gold/70';
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

type Logo = { bytes: Uint8Array<ArrayBuffer>; url: string; type: 'image/png' | 'image/jpeg' };

async function grayscaleLogo(url: string): Promise<Uint8Array<ArrayBuffer>> {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas non disponibile');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const gray = Math.round(
            0.2126 * pixels.data[i] + 0.7152 * pixels.data[i + 1] + 0.0722 * pixels.data[i + 2]
        );
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
    }
    ctx.putImageData(pixels, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
            (result) => (result ? resolve(result) : reject(new Error('Conversione fallita'))),
            'image/png'
        )
    );
    return new Uint8Array(await blob.arrayBuffer());
}

function createUnits(mode: Mode, count: number): Unit[] {
    if (mode === 'sheets') {
        const sheets = generateSheet();
        return Array.from({ length: count }, () => [...sheets.next().value]);
    }
    const boards = generateBoard();
    return Array.from({ length: count }, () => [boards.next().value]);
}
const SHEET_PREVIEW_UNITS = 1;
const TILTS = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1'];
function plural(amount: number, one: string, many: string) {
    return `${amount} ${amount === 1 ? one : many}`;
}
function summary(mode: Mode, count: number, cardsPerPage: CardsPerPage) {
    const pages = Math.ceil(count / (mode === 'cards' ? cardsPerPage : 2));
    const what =
        mode === 'cards' ? plural(count, 'cartella', 'cartelle') : plural(count, 'foglio', 'fogli');
    return `${what} · ${plural(pages, 'pagina', 'pagine')} A4`;
}

// Render grid directly: no overlay offsets or assumptions about Card's label height.
function PreviewCard({
    numbers,
    text,
    logoUrl,
    blackAndWhite,
}: {
    numbers: Unit[number];
    text: string;
    logoUrl?: string;
    blackAndWhite: boolean;
}) {
    const grid = boardToGrid(numbers);
    const selected = new Set(logoCells(numbers).map(([r, c]) => r * 9 + c));
    return (
        <div className="overflow-hidden border-2 border-black bg-white text-black">
            <div className="grid grid-cols-9 grid-rows-3" style={{ aspectRatio: '9 / 3.3' }}>
                {grid.flatMap((row, r) =>
                    row.map((cell, c) => (
                        <div
                            key={`${r}-${c}`}
                            className={`relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden border-black text-[clamp(7px,2.5vw,18px)] font-bold ${c < 8 ? 'border-r' : ''} ${r < 2 ? 'border-b' : ''}`}
                        >
                            {cell !== null ? (
                                cell
                            ) : logoUrl && selected.has(r * 9 + c) ? (
                                <img
                                    src={logoUrl}
                                    alt=""
                                    className="absolute inset-0 block h-full w-full object-cover object-center"
                                    style={{ filter: blackAndWhite ? 'grayscale(1)' : undefined }}
                                />
                            ) : null}
                        </div>
                    ))
                )}
            </div>
            {text && (
                <div className="truncate border-t border-black px-1 py-0.5 text-[10px] font-bold">
                    {text}
                </div>
            )}
        </div>
    );
}

export default function BoardsPage() {
    const [mode, setMode] = useState<Mode>('cards');
    const [cardsPerPage, setCardsPerPage] = useState<CardsPerPage>(CARDS_PER_PAGE);
    const [count, setCount] = useState(12);
    const [countInput, setCountInput] = useState('12');
    const [text, setText] = useState('');
    const [showCardLabels, setShowCardLabels] = useState(true);
    const [logo, setLogo] = useState<Logo | null>(null);
    const [logoName, setLogoName] = useState('');
    const [blackAndWhite, setBlackAndWhite] = useState(true);
    const [error, setError] = useState('');
    const [preview, setPreview] = useState<{ mode: Mode; units: Unit[] } | null>(null);
    const [downloading, setDownloading] = useState(false);
    useEffect(() => {
        // Generate only after mount; random generation during SSR causes hydration mismatches.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreview({
            mode,
            units: createUnits(mode, mode === 'cards' ? cardsPerPage : SHEET_PREVIEW_UNITS),
        });
    }, [mode, cardsPerPage]);
    const handleModeChange = (next: Mode) => {
        const nextCount = Math.min(Math.max(count, LIMITS[next].min), LIMITS[next].max);
        setMode(next);
        setCount(nextCount);
        setCountInput(String(nextCount));
    };
    const handleLogo = async (file?: File) => {
        setError('');
        if (!file) return;
        if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > MAX_LOGO_BYTES) {
            setError('Usa un logo PNG o JPG di massimo 2 MB.');
            return;
        }
        try {
            const buffer = await file.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            const png =
                file.type === 'image/png' &&
                bytes[0] === 137 &&
                bytes[1] === 80 &&
                bytes[2] === 78 &&
                bytes[3] === 71;
            const jpg = file.type === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216;
            if (!png && !jpg) throw new Error('Formato immagine non valido.');
            const url = URL.createObjectURL(file);
            setLogo((previous) => {
                if (previous) URL.revokeObjectURL(previous.url);
                return { bytes, url, type: file.type as Logo['type'] };
            });
            setLogoName(file.name);
        } catch {
            setError('Impossibile leggere il logo. Usa un PNG o JPG valido.');
        }
    };
    const handleDownload = async () => {
        setDownloading(true);
        setError('');
        try {
            const pdfLogo = logo && blackAndWhite ? await grayscaleLogo(logo.url) : logo?.bytes;
            const pdfLogoType = logo && blackAndWhite ? 'image/png' : logo?.type;
            const bytes = await buildBoardsPdf(
                mode,
                text,
                createUnits(mode, count),
                pdfLogo,
                pdfLogoType,
                cardsPerPage,
                showCardLabels
            );
            const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = mode === 'cards' ? 'cartelle-tombola.pdf' : 'fogli-tombola.pdf';
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch {
            setError('Impossibile creare il PDF. Verifica il logo e riprova.');
        } finally {
            setDownloading(false);
        }
    };
    return (
        <main className="flex flex-1 flex-col justify-center bg-stage">
            <section className="mx-auto w-full max-w-7xl px-3 py-6 lg:px-6 lg:py-8">
                <h2 className="mb-6 font-display text-3xl font-bold tracking-tight lg:text-4xl">
                    Crea le tue <span className="italic text-gold">Cartelle</span>
                </h2>
                <div className="grid gap-5 lg:min-h-[min(36rem,calc(100dvh-14rem))] lg:grid-cols-3">
                    <div className="lg:col-span-1">
                        <div className="panel flex h-full flex-col gap-5 p-5 lg:p-6">
                            <h3 className="font-display text-xl font-bold">Personalizzazione</h3>
                            <div>
                                <span className={LABEL}>Tipo</span>
                                <div className="grid grid-cols-2 gap-1 rounded-full border border-cream/10 bg-black/35 p-1">
                                    {(['cards', 'sheets'] as const).map((value) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={mode === value}
                                            onClick={() => handleModeChange(value)}
                                            className={`cursor-pointer rounded-full px-3 py-2 text-sm font-semibold transition-colors ${mode === value ? 'bg-cream text-ink shadow-lg' : 'text-cream/60 hover:text-cream'}`}
                                        >
                                            {value === 'cards' ? 'Cartelle singole' : 'Fogli da 6'}
                                        </button>
                                    ))}
                                </div>
                                <p className={HINT}>
                                    {mode === 'sheets'
                                        ? 'Ogni foglio contiene tutti i numeri da 1 a 90.'
                                        : `${cardsPerPage} cartelle per pagina A4.`}
                                </p>
                            </div>
                            {mode === 'cards' && (
                                <div>
                                    <span className={LABEL}>Cartelle per pagina</span>
                                    <div className="grid grid-cols-2 gap-1 rounded-full border border-cream/10 bg-black/35 p-1">
                                        {([6, 12] as const).map((value) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={cardsPerPage === value}
                                                onClick={() => setCardsPerPage(value)}
                                                className={`cursor-pointer rounded-full px-3 py-2 text-sm font-semibold transition-colors ${cardsPerPage === value ? 'bg-cream text-ink shadow-lg' : 'text-cream/60 hover:text-cream'}`}
                                            >
                                                {value} cartelle
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div>
                                <label htmlFor="count" className={LABEL}>
                                    {mode === 'cards' ? 'Numero di cartelle' : 'Numero di fogli'}
                                </label>
                                <input
                                    id="count"
                                    type="number"
                                    min={LIMITS[mode].min}
                                    max={LIMITS[mode].max}
                                    value={countInput}
                                    onChange={(e) => {
                                        setCountInput(e.target.value);
                                        const n = parseInt(e.target.value, 10);
                                        if (
                                            !Number.isNaN(n) &&
                                            n >= LIMITS[mode].min &&
                                            n <= LIMITS[mode].max
                                        )
                                            setCount(n);
                                    }}
                                    onBlur={() => setCountInput(String(count))}
                                    className={FIELD}
                                />
                                <p className={HINT}>
                                    {mode === 'cards'
                                        ? `${cardsPerPage} cartelle per pagina A4`
                                        : '2 fogli per pagina A4'}
                                </p>
                            </div>
                            <div>
                                <label htmlFor="text" className={LABEL}>
                                    Testo (opzionale)
                                </label>
                                <input
                                    id="text"
                                    type="text"
                                    value={text}
                                    maxLength={TEXT_MAX_LENGTH}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder="es. Estrazione X"
                                    className={FIELD}
                                />
                                <p className={HINT}>
                                    {text.length}/{TEXT_MAX_LENGTH} caratteri
                                </p>
                                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-cream/80">
                                    <input
                                        type="checkbox"
                                        checked={showCardLabels}
                                        onChange={(e) => setShowCardLabels(e.target.checked)}
                                        className="accent-gold"
                                    />
                                    Mostra numero cartella
                                </label>
                            </div>
                            <div>
                                <label htmlFor="logo" className={LABEL}>
                                    Logo nelle caselle vuote (opzionale)
                                </label>
                                <input
                                    id="logo"
                                    type="file"
                                    accept="image/png,image/jpeg"
                                    aria-describedby="logo-filename"
                                    onChange={(e) => {
                                        void handleLogo(e.target.files?.[0]);
                                        e.target.value = '';
                                    }}
                                    className="peer sr-only"
                                />
                                <label
                                    htmlFor="logo"
                                    className="inline-block cursor-pointer rounded-lg bg-gold px-3 py-2 text-sm font-semibold text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold"
                                >
                                    Scegli file
                                </label>
                                <p
                                    id="logo-filename"
                                    className="mt-1 break-all text-sm text-cream/80"
                                    role="status"
                                >
                                    {logoName || 'Nessun logo selezionato'}
                                </p>
                                <p className={HINT}>PNG o JPG, massimo 2 MB.</p>
                                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-cream/80">
                                    <input
                                        type="checkbox"
                                        checked={blackAndWhite}
                                        onChange={(e) => setBlackAndWhite(e.target.checked)}
                                        className="accent-gold"
                                    />
                                    Converti logo in bianco e nero
                                </label>
                                {logo && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            URL.revokeObjectURL(logo.url);
                                            setLogo(null);
                                            setLogoName('');
                                        }}
                                        className="mt-2 cursor-pointer text-sm text-gold-light underline"
                                    >
                                        Rimuovi logo
                                    </button>
                                )}
                            </div>
                            {error && (
                                <p role="alert" className="text-sm text-red-300">
                                    {error}
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={downloading}
                                className="mt-auto w-full cursor-pointer rounded-2xl bg-gradient-to-b from-gold-light to-gold px-4 py-3 text-lg font-bold text-ink shadow-[0_8px_24px_-8px_rgb(226_177_90/0.6)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                            >
                                {downloading ? 'Creazione PDF…' : 'Scarica PDF'}
                            </button>
                        </div>
                    </div>
                    <div className="hidden md:flex md:flex-col lg:col-span-2">
                        <div className="panel flex h-[30rem] flex-col gap-3 p-4 lg:h-auto lg:flex-1">
                            <div className="flex items-baseline justify-between gap-4 px-1 text-xs">
                                <p className="font-semibold uppercase tracking-widest text-cream/45">
                                    Anteprima
                                </p>
                                <p className="font-semibold tabular-nums text-gold-light">
                                    {summary(mode, count, cardsPerPage)}
                                </p>
                            </div>
                            <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-[radial-gradient(rgb(248_240_223/0.07)_1px,transparent_1px),radial-gradient(ellipse_at_center,rgb(122_14_44/0.45),rgb(0_0_0/0.4))] bg-[length:14px_14px,100%_100%] shadow-[inset_0_2px_12px_rgb(0_0_0/0.5)] [container-type:size]">
                                <div className="absolute inset-0 flex items-center justify-center">
                                    {preview?.mode !== mode ? null : mode === 'cards' ? (
                                        <div
                                            className={`grid ${cardsPerPage === 12 ? 'grid-cols-[repeat(3,var(--card))] gap-2 [--card:min(calc((100cqw-2rem)/3),calc((100cqh-5rem)/1.52),16rem)]' : 'grid-cols-[repeat(2,var(--card))] gap-3 [--card:min(calc((100cqw-2rem)/2),calc((100cqh-4rem)/1.14),22rem)]'} w-max`}
                                        >
                                            {/* Each card is approximately 0.38 times its width tall; 3 or 4 rows fit the preview. */}
                                            {preview.units.map((unit, i) => (
                                                <div
                                                    key={i}
                                                    className="animate-deal motion-reduce:animate-none"
                                                    style={{ animationDelay: `${i * 90}ms` }}
                                                >
                                                    <div
                                                        className={`shadow-[0_14px_28px_-8px_rgb(0_0_0/0.75)] transition duration-300 hover:scale-105 hover:rotate-0 ${TILTS[i]}`}
                                                    >
                                                        <PreviewCard
                                                            numbers={unit[0]}
                                                            text={cardLabel(
                                                                mode,
                                                                text,
                                                                i,
                                                                0,
                                                                showCardLabels
                                                            )}
                                                            logoUrl={logo?.url}
                                                            blackAndWhite={blackAndWhite}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="w-[var(--sheet)] -translate-x-2 -translate-y-2 animate-deal [--sheet:min(calc(100cqw-6rem),calc((100cqh-12rem)/0.55),40rem)] motion-reduce:animate-none">
                                            <Stack>
                                                <div className="grid grid-cols-2 gap-3 border-2 border-black bg-white p-3">
                                                    {preview.units[0].map((board, b) => (
                                                        <PreviewCard
                                                            key={b}
                                                            numbers={board}
                                                            text={cardLabel(
                                                                mode,
                                                                text,
                                                                0,
                                                                b,
                                                                showCardLabels
                                                            )}
                                                            logoUrl={logo?.url}
                                                            blackAndWhite={blackAndWhite}
                                                        />
                                                    ))}
                                                </div>
                                            </Stack>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
