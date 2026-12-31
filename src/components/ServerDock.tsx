import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, ExternalLink, Eye, EyeOff, Globe, KeyRound, MapPin } from 'lucide-react';
import { SERVER_INFO, type LocaleContent } from '../content';

interface ServerDockProps {
  t: LocaleContent['dock'];
  copiedKey: string | null;
  onCopy: (value: string, key: string) => void;
}

export function ServerDock({ t, copiedKey, onCopy }: ServerDockProps) {
  const [showPass, setShowPass] = useState(true);
  const port = SERVER_INFO.address.split(':')[1] ?? '';

  return (
    <section
      id="server"
      className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="mb-10 max-w-2xl"
      >
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#67e8f9]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00e5ff] shadow-[0_0_12px_#00e5ff]" />
          {t.sectionKicker}
        </p>
        <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
          {t.sectionTitle}
        </h2>
        <p className="mt-3 text-base text-white/65 sm:text-lg">{t.sectionSub}</p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        {/* Address — hero bento card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="glass group relative overflow-hidden rounded-3xl p-6 sm:p-7 md:col-span-2 lg:col-span-5"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#00e5ff]/15 blur-3xl transition-opacity group-hover:opacity-100" />
          <div className="relative flex h-full flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/60">
                <Globe className="h-4 w-4 text-[#67e8f9]" />
                {t.addressLabel}
              </span>
              {port && (
                <span className="rounded-full border border-[#00e5ff]/25 bg-[#00e5ff]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#67e8f9]">
                  PORT {port}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <code className="select-all break-all font-mono text-lg font-bold tracking-tight text-white sm:break-normal sm:text-2xl lg:text-xl xl:text-[1.45rem]">
                {SERVER_INFO.address}
              </code>
              <button
                type="button"
                onClick={() => onCopy(SERVER_INFO.address, 'address')}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all active:scale-95 ${
                  copiedKey === 'address'
                    ? 'bg-emerald-400 text-[#052318] shadow-[0_0_24px_rgba(52,211,153,0.45)]'
                    : 'bg-white/10 text-white hover:bg-[#00e5ff] hover:text-[#04111c]'
                }`}
              >
                {copiedKey === 'address' ? (
                  <>
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {t.copy}
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-white/55 sm:text-sm">{t.addressNote}</p>
              <a
                href={`steam://connect/${SERVER_INFO.address}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#67e8f9] transition-colors hover:text-[#a5f3fc]"
              >
                {t.launchSteam}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </motion.div>

        {/* Password card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="glass group relative overflow-hidden rounded-3xl p-6 sm:p-7 md:col-span-1 lg:col-span-4"
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#ff4f8b]/18 blur-3xl" />
          <div className="relative flex h-full flex-col justify-between gap-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/60">
                <KeyRound className="h-4 w-4 text-[#ff7a59]" />
                {t.passwordLabel}
              </span>
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? t.hide : t.reveal}
                className="cursor-pointer rounded-full p-1.5 text-white/55 transition-colors hover:bg-white/10 hover:text-white"
              >
                {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <code className="select-all font-mono text-xl font-bold tracking-tight text-white sm:text-2xl">
                {showPass ? SERVER_INFO.password : '••••••••'}
              </code>
              <button
                type="button"
                onClick={() => onCopy(SERVER_INFO.password, 'password')}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all active:scale-95 ${
                  copiedKey === 'password'
                    ? 'bg-emerald-400 text-[#052318] shadow-[0_0_24px_rgba(52,211,153,0.45)]'
                    : 'bg-white/10 text-white hover:bg-[#ff4f8b] hover:text-white'
                }`}
              >
                {copiedKey === 'password' ? (
                  <>
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    {t.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    {t.copy}
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-white/55 sm:text-sm">{t.passwordNote}</p>
          </div>
        </motion.div>

        {/* Map card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="glass group relative overflow-hidden rounded-3xl p-6 sm:p-7 md:col-span-1 lg:col-span-3"
        >
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-[#ffd166]/18 blur-2xl" />
          <div className="relative flex h-full flex-col justify-between gap-6">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-white/60">
              <MapPin className="h-4 w-4 text-[#ffd166]" />
              {t.mapLabel}
            </span>
            <div>
              <p className="text-vice-gradient text-2xl font-extrabold tracking-tight">
                {SERVER_INFO.map}
              </p>
              <p className="mt-2 text-xs text-white/55">{t.mapNote}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
