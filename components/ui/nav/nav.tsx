'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { GameIcon } from '@/components/ui/game-icon/game-icon';
import { LeaveDialog } from '@/components/ui/leave-dialog/leave-dialog';
import { useGameGuard } from '@/lib/game-guard';

const Nav = () => {
    const pathname = usePathname();
    const router = useRouter();
    const { inProgress, pendingHref, setPendingHref } = useGameGuard();

    const cameFromHome = useRef(false);
    const lastPathname = useRef(pathname);
    useEffect(() => {
        if (lastPathname.current === pathname) return;
        cameFromHome.current = lastPathname.current === '/';
        lastPathname.current = pathname;
    }, [pathname]);

    const goHome = () => {
        if (pathname === '/') return;
        if (cameFromHome.current) router.back();
        else router.replace('/');
    };

    // With a game under way, ask before leaving.
    const handleHomeNavigate = (event: { preventDefault: () => void }) => {
        event.preventDefault();
        if (inProgress) setPendingHref('/');
        else goHome();
    };

    return (
        <>
            <nav className="border-b border-white/10 bg-black px-4 py-2 text-white lg:px-6 print:hidden fullscreen:hidden">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <Link
                        href="/"
                        onNavigate={handleHomeNavigate}
                        className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight transition-colors hover:text-gold-light"
                    >
                        <GameIcon className="h-8 w-8" />
                        Tombola
                    </Link>

                    {pathname !== '/' && (
                        <Link
                            href="/"
                            onNavigate={handleHomeNavigate}
                            className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-medium text-white/80 transition-colors hover:border-gold/60 hover:text-gold-light"
                        >
                            ← Indietro
                        </Link>
                    )}
                </div>
            </nav>

            {/* Outside the nav, so that it still shows when the nav is hidden. */}
            <LeaveDialog
                open={pendingHref !== null}
                onStay={() => setPendingHref(null)}
                onLeave={() => {
                    setPendingHref(null);
                    goHome();
                }}
            />
        </>
    );
};

export default Nav;
