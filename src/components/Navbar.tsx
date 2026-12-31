import { motion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import type { Lang, LocaleContent } from '../content';

interface NavbarProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: LocaleContent['nav'];
}

export function Navbar({ lang, onLangChange, t }: NavbarProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
      <nav
        aria-label={t.primaryLabel}
        className="glass-strong pointer-events-auto flex w-full max-w-5xl items-center justify-between gap-2 rounded-full py-2 pl-2.5 pr-2.5 sm:gap-3 sm:pl-4 sm:pr-2.5"
      >
        {/* Brand emblem */}
        <a
          href="#top"
          className="flex min-w-0 shrink items-center gap-2 rounded-full pr-1 transition-opacity hover:opacity-90 sm:gap-2.5"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#ff4f8b] via-[#ff7a59] to-[#ffd166] shadow-[0_0_20px_rgba(255,79,139,0.45)]">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
              <path
                d="M12 2.5 L16.2 14 L14.4 20.5 L9.6 20.5 L7.8 14 Z"
                fill="#071120"
                stroke="#67e8f9"
                strokeWidth="1.2"
              />
              <polygon points="12,7.2 14.3,12 12,16.8 9.7,12" fill="#e0faff" />
            </svg>
          </span>
          <span className="truncate whitespace-nowrap text-[13px] font-bold tracking-tight text-white sm:text-sm">
            {t.brand}
          </span>
        </a>

        {/* Center anchor links (desktop) */}
        <div className="hidden items-center gap-1 md:flex">
          {[
            { href: '#server', label: t.server },
            { href: '#guide', label: t.guide },
            { href: '#troubleshooting', label: t.trouble },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Right controls: EN / ES pill + CTA */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t.languageLabel}
            className="relative flex items-center rounded-full border border-white/12 bg-black/35 p-0.5"
          >
            {(['en', 'es'] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLangChange(code)}
                  aria-pressed={active}
                  className={`relative z-10 cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    active ? 'text-[#070b18]' : 'text-white/65 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-lang-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#67e8f9] to-[#22d3ee] shadow-[0_0_16px_rgba(0,229,255,0.45)]"
                    />
                  )}
                  {code}
                </button>
              );
            })}
          </div>

          <a
            href="#guide"
            className="btn-vice hidden items-center gap-1 rounded-full px-4 py-1.5 text-xs font-bold text-[#140711] transition-transform hover:scale-[1.03] active:scale-[0.98] sm:inline-flex"
          >
            {t.joinBtn}
            <ArrowDownRight className="h-3.5 w-3.5 stroke-[2.5]" />
          </a>
        </div>
      </nav>
    </header>
  );
}
