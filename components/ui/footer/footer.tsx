import Image from 'next/image';
import { assetPath } from '@/lib/asset-path';
import { FooterPhrase } from './footer-phrase';

export default function Footer() {
    const repoUrl = 'https://github.com/gerzin/tombola';
    return (
        <footer className="border-t border-white/10 bg-black px-6 py-2 text-white print:hidden fullscreen:hidden">
            <div className="max-w-7xl mx-auto flex flex-col items-center lg:grid lg:grid-cols-[108px_1fr_108px] lg:gap-4">
                <div className="w-full lg:col-start-2">
                    <FooterPhrase />
                </div>
                <a
                    href={repoUrl}
                    className="inline-block transition-opacity hover:opacity-80 lg:col-start-3"
                >
                    <Image
                        src={assetPath('/GitHub_Lockup_White_Clearspace.svg')}
                        alt="GitHub"
                        width={108}
                        height={36}
                    />
                </a>
            </div>
        </footer>
    );
}
