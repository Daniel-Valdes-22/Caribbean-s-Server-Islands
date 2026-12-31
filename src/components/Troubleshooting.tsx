import { Fragment, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Wrench } from 'lucide-react';
import type { LocaleContent } from '../content';

interface TroubleshootingProps {
  t: LocaleContent['trouble'];
}

export function Troubleshooting({ t }: TroubleshootingProps) {
  const [openId, setOpenId] = useState<string | null>(t.items[0]?.id ?? null);

  return (
    <section
      id="troubleshooting"
      className="relative z-10 mx-auto max-w-4xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="mb-10 text-center"
      >
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#67e8f9]">
          <Wrench className="h-3.5 w-3.5" />
          {t.kicker}
        </p>
        <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
          {t.title}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-balance text-base text-white/65 sm:text-lg">{t.subtitle}</p>
      </motion.div>

      <div className="flex flex-col gap-3">
        {t.items.map((item, idx) => {
          const isOpen = openId === item.id;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.06 }}
              className={`glass overflow-hidden rounded-2xl transition-colors ${
                isOpen ? 'border-[#00e5ff]/35' : 'hover:border-white/22'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`trouble-panel-${item.id}`}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left"
              >
                <span className="text-base font-bold text-white sm:text-lg">{item.question}</span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                    isOpen
                      ? 'rotate-45 border-[#00e5ff]/50 bg-[#00e5ff]/18 text-[#67e8f9]'
                      : 'border-white/12 bg-white/5 text-white/65'
                  }`}
                >
                  <Plus className="h-4 w-4 stroke-[2.4]" />
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`trouble-panel-${item.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <ul className="space-y-2.5 border-t border-white/8 px-6 pb-6 pt-4 text-sm leading-relaxed text-white/75 sm:text-[15px]">
                      {item.bullets.map((parts, bIdx) => (
                        <li key={bIdx} className="flex gap-3">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#ff4f8b] to-[#00e5ff]" />
                          <span>
                            {parts.map((p, pIdx) => {
                              if (p.strong) {
                                return (
                                  <strong key={pIdx} className="font-bold text-white">
                                    {p.text}
                                  </strong>
                                );
                              }
                              if (p.code) {
                                return (
                                  <code
                                    key={pIdx}
                                    className="rounded-md border border-[#00e5ff]/25 bg-[#00e5ff]/12 px-1.5 py-0.5 font-mono text-[0.88em] font-semibold text-[#a5f3fc]"
                                  >
                                    {p.text}
                                  </code>
                                );
                              }
                              return <Fragment key={pIdx}>{p.text}</Fragment>;
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
