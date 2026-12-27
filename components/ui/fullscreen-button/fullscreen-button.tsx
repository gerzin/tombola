interface FullscreenButtonProps {
    active: boolean;
    onClick: () => void;
}

export function FullscreenButton({ active, onClick }: FullscreenButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-keyshortcuts="F"
            title={active ? 'Esci da schermo intero (F)' : 'Schermo intero (F)'}
            // The negative margin keeps the button from making its header row any taller.
            className="-my-1 flex size-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-cream/15 text-sm font-semibold text-cream/70 transition-colors hover:border-gold/60 hover:text-gold-light wide:w-auto wide:px-3.5"
        >
            {/* Corners pointing outwards to expand, inwards to shrink back. */}
            <svg
                viewBox="0 0 16 16"
                className="size-3.5 fill-none stroke-current stroke-2"
                aria-hidden="true"
            >
                <path
                    d={
                        active
                            ? 'M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5'
                            : 'M1 6V1h5M10 1h5v5M1 10v5h5M10 15h5v-5'
                    }
                />
            </svg>
            <span className="sr-only wide:not-sr-only">
                {active ? 'Esci da schermo intero' : 'Schermo intero'}
            </span>
        </button>
    );
}
