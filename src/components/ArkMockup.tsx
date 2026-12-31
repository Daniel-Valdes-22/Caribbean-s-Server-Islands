import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronDown, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { SERVER_INFO, type LocaleContent } from '../content';

interface ArkMockupProps {
  t: LocaleContent['guide']['arkMockup'];
}

export function ArkMockup({ t }: ArkMockupProps) {
  const [stage, setStage] = useState<'list' | 'prompt' | 'ready'>('list');
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (value === SERVER_INFO.password) {
      setError(false);
      setStage('ready');
    } else {
      setError(true);
    }
  };

  const reset = () => {
    setStage('list');
    setValue('');
    setError(false);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0a0e1f]/90 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
      {/* Chrome */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#141a33]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 text-[11px] font-semibold text-white/60">{t.windowTitle}</span>
        </div>
        {stage !== 'list' && (
          <button
            type="button"
            onClick={reset}
            aria-label={t.resetLabel}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white/55 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-2.5 w-2.5" />
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5">
        <AnimatePresence mode="wait">
          {stage === 'list' && (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ff7a59]/55 bg-gradient-to-r from-[#1a1838] to-[#111b36] p-3.5 shadow-[0_0_28px_rgba(255,122,89,0.12)]">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ff7a59]/18 text-[#ffb38a]">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-extrabold text-white">{t.serverName}</div>
                    <div className="font-mono text-[11px] text-white/55">{t.serverMeta}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStage('prompt')}
                  className="btn-vice cursor-pointer rounded-lg px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#170712] transition-transform hover:scale-[1.04] active:scale-[0.96]"
                >
                  {t.join}
                </button>
              </div>

              <div className="mt-3.5 flex items-center gap-2 text-xs text-white/55">
                <span>{t.filterLabel}</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[#00e5ff]/55 bg-[#00e5ff]/12 px-2.5 py-1 font-bold text-[#a5f3fc]">
                  {t.filterValue}
                  <ChevronDown className="h-3 w-3" />
                </span>
              </div>
            </motion.div>
          )}

          {stage === 'prompt' && (
            <motion.form
              key="prompt"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="rounded-xl border border-white/12 bg-[#111730] p-4"
            >
              <label
                htmlFor="mock-ark-pass"
                className="mb-2.5 block text-xs font-bold text-white/85"
              >
                {t.passwordPrompt}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="mock-ark-pass"
                  type="text"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError(false);
                  }}
                  placeholder={t.passwordPlaceholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`flex-1 rounded-lg border bg-[#070b18] px-3 py-2 font-mono text-base text-white outline-none transition-colors sm:text-sm ${
                    error
                      ? 'border-rose-400 focus:border-rose-400'
                      : 'border-white/15 focus:border-[#00e5ff]'
                  }`}
                />
                <button
                  type="submit"
                  className="btn-vice cursor-pointer rounded-lg px-4 py-2 text-xs font-extrabold text-[#170712] transition-transform hover:scale-[1.03] active:scale-[0.97]"
                >
                  {t.enterWorld}
                </button>
              </div>
              {error && (
                <p className="mt-2 text-[11px] font-semibold text-rose-300">{t.passwordErr}</p>
              )}
            </motion.form>
          )}

          {stage === 'ready' && (
            <motion.div
              key="ready"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="flex items-center gap-3 rounded-xl border border-emerald-400/45 bg-emerald-400/10 p-4 text-sm font-bold text-emerald-200"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <span className="flex-1">{t.passwordOk}</span>
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffd166]" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
