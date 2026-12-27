import { useCallback, useEffect, useState } from 'react';

/**
 * F toggles it, Esc leaves it.
 */
export function useFullscreen() {
    const [active, setActive] = useState(false);

    const toggle = useCallback(() => {
        if (!active) document.documentElement.requestFullscreen?.().catch(() => {});
        setActive(!active);
    }, [active]);

    useEffect(() => {
        if (!active) return;
        document.documentElement.dataset.fullscreen = '';
        const onChange = () => {
            if (!document.fullscreenElement) setActive(false);
        };
        document.addEventListener('fullscreenchange', onChange);
        return () => {
            document.removeEventListener('fullscreenchange', onChange);
            delete document.documentElement.dataset.fullscreen;
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        };
    }, [active]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
            if (document.querySelector('dialog[open]')) return;
            if (event.key.toLowerCase() === 'f') toggle();
            else if (event.key === 'Escape' && active) toggle();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [active, toggle]);

    return { active, toggle };
}
