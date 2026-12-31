import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { ArrowDown, Check, Copy, Move3d, Sparkles } from 'lucide-react';
import { CONTENT, SERVER_INFO, type Lang, type LightingMood } from './content';
import { Navbar } from './components/Navbar';
import { ServerDock } from './components/ServerDock';
import { JoinGuide } from './components/JoinGuide';
import { Troubleshooting } from './components/Troubleshooting';
import { ArtworkShowcase } from './components/ArtworkShowcase';
import { Footer } from './components/Footer';

const IslandScene = lazy(() =>
  import('./components/IslandScene').then((m) => ({ default: m.IslandScene })),
);

const LANG_KEY = 'csi-lang';
const STEPS_KEY = 'csi-steps-v2';
const PREVIEW_SRC = `${import.meta.env.BASE_URL}og-preview.jpg`;

function readInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'es') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function readInitialSteps(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STEPS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'boolean') clean[key] = value;
    }
    return clean;
  } catch {
    // ignore storage errors
  }
  return {};
}

function legacyCopy(value: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readInitialLang);
  const [mood, setMood] = useState<LightingMood>('sunset');
  const [completed, setCompleted] = useState<Record<string, boolean>>(readInitialSteps);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [touchOrbit, setTouchOrbit] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const t = CONTENT[lang];

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    setIsTouchDevice(mq.matches);
    const onChange = (e: MediaQueryListEvent) => {
      setIsTouchDevice(e.matches);
      if (!e.matches) setTouchOrbit(false);
    };
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STEPS_KEY, JSON.stringify(completed));
    } catch {
      // ignore storage errors
    }
  }, [completed]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async (value: string, key: string) => {
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        copied = legacyCopy(value);
      }
    } else {
      copied = legacyCopy(value);
    }
    if (!copied) return;
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
      copyTimerRef.current = null;
    }, 1500);
  }, []);

  const handleToggleStep = useCallback((id: string) => {
    setCompleted((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleResetSteps = useCallback(() => {
    setCompleted({});
  }, []);

  const moods: LightingMood[] = ['sunset', 'dusk', 'lagoon'];

  return (
    <MotionConfig reducedMotion="user">
    <div id="top" className="relative min-h-screen bg-[#050712] text-white">
      <Navbar lang={lang} onLangChange={setLang} t={t.nav} />

      {/* FULL-BLEED INTERACTIVE 3D HERO */}
      <section className="relative h-screen min-h-[640px] w-full overflow-hidden supports-[height:100svh]:h-[100svh]">
        {/* 3D Canvas Layer */}
        <div className="absolute inset-0 z-0">
          <Suspense
            fallback={
              <div className="relative h-full w-full overflow-hidden bg-[#050712]">
                <img
                  src={PREVIEW_SRC}
                  alt={t.hero.fallbackAlt}
                  className="h-full w-full object-cover object-center opacity-75"
                />
              </div>
            }
          >
            <IslandScene
              mood={mood}
              fallbackSrc={PREVIEW_SRC}
              fallbackAlt={t.hero.fallbackAlt}
              loadingLabel={t.hero.loadingScene}
              isTouchDevice={isTouchDevice}
              interactiveTouch={touchOrbit}
            />
          </Suspense>
        </div>

        {/* Cinematic edge vignettes preserving 3D interactivity */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#050712]/80 via-[#050712]/38 to-transparent sm:from-[#050712]/72 sm:via-[#050712]/22" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-36 bg-gradient-to-b from-[#050712]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-48 bg-gradient-to-t from-[#050712] via-[#050712]/55 to-transparent" />

        {/* Hero foreground typography — pointer-events-none lets users drag the 3D sky around text */}
        <div
          className={`pointer-events-none relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-between pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-20 sm:px-8 sm:pb-10 sm:pt-28`}
        >
          <div
            className={`my-auto max-w-xl transition-opacity duration-300 ${
              touchOrbit ? 'opacity-25 sm:opacity-100' : 'opacity-100'
            }`}
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="glass-pill mb-4 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#a5f3fc] sm:mb-5 sm:gap-2 sm:px-3.5 sm:text-[11px] sm:tracking-[0.14em]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
              {t.hero.badge}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="text-[2.6rem] font-extrabold leading-[0.98] tracking-[-0.04em] text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl"
            >
              <span className="block">{t.hero.titleLine1}</span>
              <span className="text-vice-gradient block">{t.hero.titleLine2}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 max-w-md text-base leading-relaxed text-white/82 drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)] sm:text-lg"
            >
              {t.hero.subtitle}
            </motion.p>

            {/* Primary CTA row */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3"
            >
              <a
                href="#guide"
                className="btn-vice inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-[#160711] transition-transform hover:scale-[1.03] active:scale-[0.97]"
              >
                {t.hero.primaryCta}
                <ArrowDown className="h-4 w-4 stroke-[2.5]" />
              </a>

              <button
                type="button"
                onClick={() => handleCopy(SERVER_INFO.address, 'hero-ip')}
                className={`glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition-all active:scale-[0.97] ${
                  copiedKey === 'hero-ip'
                    ? 'border-emerald-400/50 text-emerald-300'
                    : 'text-white hover:border-[#00e5ff]/55 hover:text-[#a5f3fc]'
                }`}
              >
                {copiedKey === 'hero-ip' ? (
                  <>
                    <Check className="h-4 w-4 stroke-[2.8]" />
                    {t.dock.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    {t.hero.secondaryCta}
                  </>
                )}
              </button>
            </motion.div>
          </div>

          {/* Bottom interactive bar: specs + mood switcher + drag hint */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            {/* Compact specs strip */}
            <div className="glass-pill pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 self-start rounded-2xl px-4 py-2.5 text-xs">
              <div className="whitespace-nowrap">
                <span className="text-white/45">{t.hero.statMap}: </span>
                <span className="font-bold text-white">{SERVER_INFO.map}</span>
              </div>
              <span className="hidden h-3 w-px bg-white/15 xl:inline-block" />
              <div className="whitespace-nowrap">
                <span className="text-white/45">{t.hero.statPlatform}: </span>
                <span className="font-bold text-white">{SERVER_INFO.platform}</span>
              </div>
              <span className="hidden h-3 w-px bg-white/15 xl:inline-block" />
              <div className="whitespace-nowrap">
                <span className="text-white/45">{t.hero.statAccess}: </span>
                <span className="font-bold text-[#ffd166]">{t.hero.statAccessVal}</span>
              </div>
            </div>

            {/* Right controls: mood switcher + drag hint */}
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <div className="glass-pill pointer-events-auto relative inline-flex items-center rounded-full p-1">
                {moods.map((m) => {
                  const active = mood === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      aria-pressed={active}
                      className={`relative z-10 cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                        active ? 'text-[#0a0c1c]' : 'text-white/65 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-mood-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#ffd166] via-[#ff7a59] to-[#ff4f8b]"
                        />
                      )}
                      {t.hero.moods[m]}
                    </button>
                  );
                })}
              </div>

              {isTouchDevice ? (
                <button
                  type="button"
                  onClick={() => setTouchOrbit((v) => !v)}
                  aria-pressed={touchOrbit}
                  className={`glass-pill pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    touchOrbit
                      ? 'border-[#00e5ff]/60 bg-[#00e5ff]/20 text-[#a5f3fc]'
                      : 'text-white/85'
                  }`}
                >
                  <Move3d className="h-3.5 w-3.5 text-[#67e8f9]" />
                  {touchOrbit ? t.hero.touchDone : t.hero.touchExplore}
                </button>
              ) : (
                <span className="glass-pill hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/70 sm:inline-flex">
                  <Move3d className="h-3.5 w-3.5 text-[#67e8f9]" />
                  {t.hero.dragHint}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content with subtle Vice aurora ambient glow */}
      <main className="bg-aurora relative">
        <ServerDock t={t.dock} copiedKey={copiedKey} onCopy={handleCopy} />
        <JoinGuide
          t={t.guide}
          completed={completed}
          onToggleStep={handleToggleStep}
          onReset={handleResetSteps}
        />
        <Troubleshooting t={t.trouble} />
        <ArtworkShowcase t={t.showcase} imageSrc={PREVIEW_SRC} />
      </main>

      <Footer t={t.footer} />
    </div>
    </MotionConfig>
  );
}
