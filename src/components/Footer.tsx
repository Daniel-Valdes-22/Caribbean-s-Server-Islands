import { ArrowUp, ExternalLink } from 'lucide-react';
import { SERVER_INFO, type LocaleContent } from '../content';

interface FooterProps {
  t: LocaleContent['footer'];
}

export function Footer({ t }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-white/10 pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div>
          <p className="text-sm font-bold text-white">{t.tagline}</p>
          <p className="mt-1 text-xs text-white/50">{t.note}</p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={SERVER_INFO.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs font-semibold text-white/75 transition-colors hover:border-white/25 hover:text-white"
          >
            {t.github}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="#top"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs font-semibold text-white/75 transition-colors hover:border-[#00e5ff]/45 hover:text-[#a5f3fc]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            {t.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
