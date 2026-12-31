import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Plus, RotateCcw, Server } from 'lucide-react';
import { SERVER_INFO, type LocaleContent } from '../content';

interface SteamMockupProps {
  t: LocaleContent['guide']['steamMockup'];
}

export function SteamMockup({ t }: SteamMockupProps) {
  const [added, setAdded] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0a0e1f]/90 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#141a33]/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 text-[11px] font-semibold text-white/60">{t.windowTitle}</span>
        </div>
        {added && (
          <button
            type="button"
            onClick={() => setAdded(false)}
            aria-label={t.resetLabel}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white/55 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-2.5 w-2.5" />
          </button>
        )}
      </div>

      {/* Steam menu bar */}
      <div className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-white/8 pb-3 text-xs text-white/50">
          <span>{t.menuItems[0]}</span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#00e5ff]/60 bg-[#00e5ff]/14 px-2.5 py-0.5 font-bold text-[#a5f3fc] shadow-[0_0_20px_rgba(0,229,255,0.2)]">
            {t.menuHighlight}
          </span>
          <span>{t.menuItems[1]}</span>
          <span>{t.menuItems[2]}</span>
        </div>

        {/* Add server interactive dialog */}
        <AnimatePresence mode="wait">
          {!added ? (
            <motion.div
              key="dialog"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="rounded-xl border border-white/12 bg-[#111730] p-4"
            >
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#00e5ff]/20 text-[#67e8f9]">
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
                {t.dialogTitle}
              </div>

              <div className="rounded-lg border border-[#00e5ff]/55 bg-[#070b18] px-3.5 py-2.5 font-mono text-sm font-semibold text-white shadow-[inset_0_0_20px_rgba(0,229,255,0.08)]">
                {SERVER_INFO.address}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-white/45">{t.dialogHint}</span>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-white/8 px-3 py-1.5 text-xs font-semibold text-white/65">
                    {t.cancel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdded(true)}
                    className="cursor-pointer rounded-lg bg-gradient-to-r from-[#00e5ff] to-[#38bdf8] px-3.5 py-1.5 text-xs font-bold text-[#05121e] shadow-[0_0_22px_rgba(0,229,255,0.35)] transition-transform hover:scale-[1.04] active:scale-[0.96]"
                  >
                    {t.ok}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="added"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="rounded-xl border border-emerald-400/40 bg-emerald-400/8 p-4"
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {t.addedToast}
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0b1224] px-3.5 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00e5ff]/15 text-[#67e8f9]">
                    <Server className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-mono text-xs font-bold text-white">
                      {SERVER_INFO.address}
                    </div>
                    <div className="text-[11px] text-white/55">{t.serverRowSub}</div>
                  </div>
                </div>
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
