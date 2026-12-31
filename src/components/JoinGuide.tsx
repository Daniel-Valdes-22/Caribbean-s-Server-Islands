import { Fragment, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gamepad2, Lightbulb, Monitor, RotateCcw, Sparkles } from 'lucide-react';
import type { LocaleContent, StepItem } from '../content';
import { SteamMockup } from './SteamMockup';
import { ArkMockup } from './ArkMockup';

interface JoinGuideProps {
  t: LocaleContent['guide'];
  completed: Record<string, boolean>;
  onToggleStep: (id: string) => void;
  onReset: () => void;
}

function renderParts(parts: StepItem['parts']) {
  return parts.map((p, idx) => {
    if (p.strong) {
      return (
        <strong key={idx} className="font-bold text-white">
          {p.text}
        </strong>
      );
    }
    if (p.code) {
      return (
        <code
          key={idx}
          className="rounded-md border border-[#00e5ff]/25 bg-[#00e5ff]/12 px-1.5 py-0.5 font-mono text-[0.88em] font-semibold text-[#a5f3fc]"
        >
          {p.text}
        </code>
      );
    }
    return <Fragment key={idx}>{p.text}</Fragment>;
  });
}

export function JoinGuide({ t, completed, onToggleStep, onReset }: JoinGuideProps) {
  const [tab, setTab] = useState<'steam' | 'ark'>('steam');
  const tabRefs = useRef<Partial<Record<'steam' | 'ark', HTMLButtonElement | null>>>({});

  const tabs = [
    { id: 'steam' as const, label: t.tabSteam, icon: Monitor },
    { id: 'ark' as const, label: t.tabArk, icon: Gamepad2 },
  ];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    else return;
    e.preventDefault();
    const nextTab = tabs[nextIdx].id;
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const allSteps = [...t.steamSteps, ...t.arkSteps];
  const doneCount = allSteps.filter((s) => completed[s.id]).length;
  const pct = Math.round((doneCount / allSteps.length) * 100);
  const allDone = doneCount === allSteps.length;

  const activeSteps = tab === 'steam' ? t.steamSteps : t.arkSteps;

  return (
    <section
      id="guide"
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end"
      >
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#ff7a59]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4f8b] shadow-[0_0_12px_#ff4f8b]" />
            {t.kicker}
          </p>
          <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
            {t.title}
          </h2>
          <p className="mt-3 text-base text-white/65 sm:text-lg">{t.subtitle}</p>
        </div>

        {/* Progress meter */}
        <div className="glass shrink-0 rounded-2xl px-5 py-4 md:min-w-[260px]">
          <div className="mb-2 flex items-center justify-between gap-4 text-xs">
            <span className="font-bold text-white/80">
              {doneCount} / {allSteps.length} {t.progressLabel}
            </span>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-white/50 transition-colors hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                {t.resetBtn}
              </button>
            )}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#ff4f8b] via-[#ff7a59] to-[#00e5ff]"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          </div>
          <AnimatePresence>
            {allDone && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.doneBadge}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Segmented step switcher */}
      <div className="mb-6 flex justify-start">
        <div
          role="tablist"
          className="glass-pill relative inline-flex rounded-full p-1.5"
        >
          {tabs.map(({ id, label, icon: Icon }, idx) => {
            const active = tab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                id={`guide-tab-${id}`}
                role="tab"
                type="button"
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                aria-controls={`guide-panel-${id}`}
                onClick={() => setTab(id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative z-10 inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                  active ? 'text-[#0a0c1c]' : 'text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="guide-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#fff6e5] via-[#ffd166] to-[#ff7a59] shadow-[0_6px_24px_-4px_rgba(255,122,89,0.55)]"
                  />
                )}
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main glass stage */}
      <div className="glass-strong overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            id={`guide-panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`guide-tab-${tab}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10"
          >
            {/* Left: interactive checklist */}
            <div className="lg:col-span-7">
              <h3 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {tab === 'steam' ? t.steamTitle : t.arkTitle}
              </h3>
              <p className="mt-2 text-sm text-white/60 sm:text-base">
                {tab === 'steam' ? t.steamSubtitle : t.arkSubtitle}
              </p>

              <ul className="mt-6 flex flex-col gap-3">
                {activeSteps.map((step, i) => {
                  const checked = !!completed[step.id];
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => onToggleStep(step.id)}
                        aria-pressed={checked}
                        className={`group flex w-full cursor-pointer items-start gap-4 rounded-2xl border p-4 text-left transition-all sm:p-4.5 ${
                          checked
                            ? 'border-emerald-400/35 bg-emerald-400/[0.06] opacity-75'
                            : 'border-white/10 bg-white/[0.03] hover:border-[#00e5ff]/45 hover:bg-white/[0.06]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                            checked
                              ? 'scale-105 border-emerald-400 bg-emerald-400 text-[#052318] shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                              : 'border-white/30 bg-transparent text-transparent group-hover:border-[#00e5ff]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3.2]" />
                        </span>
                        <span className="flex-1">
                          <span className="mr-2 font-mono text-xs font-bold text-white/35">
                            0{i + 1}
                          </span>
                          <span
                            className={`text-sm leading-relaxed sm:text-[15px] ${
                              checked ? 'text-white/55 line-through' : 'text-white/88'
                            }`}
                          >
                            {renderParts(step.parts)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right: interactive mockup + Pro Tip */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {tab === 'steam' ? (
                <SteamMockup t={t.steamMockup} />
              ) : (
                <>
                  <ArkMockup t={t.arkMockup} />
                  <div className="rounded-2xl border border-[#ffd166]/35 bg-gradient-to-br from-[#ffd166]/12 via-[#ff7a59]/8 to-transparent p-4.5">
                    <div className="mb-1.5 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#ffd166]">
                      <Lightbulb className="h-4 w-4" />
                      {t.proTipLabel}
                    </div>
                    <p className="text-sm leading-relaxed text-[#fef3c7]/90">
                      {t.proTip.map((part, idx) =>
                        part.em ? (
                          <em key={idx} className="font-semibold italic text-white">
                            {part.text}
                          </em>
                        ) : (
                          <Fragment key={idx}>{part.text}</Fragment>
                        ),
                      )}
                    </p>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
