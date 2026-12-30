import { motion } from 'framer-motion';
import { ShieldCheck, Smartphone, Star } from 'lucide-react';
import type { LocaleContent } from '../content';

interface ArtworkShowcaseProps {
  t: LocaleContent['showcase'];
  imageSrc: string;
}

export function ArtworkShowcase({ t, imageSrc }: ArtworkShowcaseProps) {
  const highlights = [
    { icon: Star, title: t.card1Title, desc: t.card1Desc, accent: 'text-[#ffd166]' },
    { icon: ShieldCheck, title: t.card2Title, desc: t.card2Desc, accent: 'text-[#ff7a59]' },
    { icon: Smartphone, title: t.card3Title, desc: t.card3Desc, accent: 'text-[#67e8f9]' },
  ];

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="mb-10 max-w-2xl"
      >
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#ff4f8b]">
          {t.kicker}
        </p>
        <h2 className="text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
          {t.title}
        </h2>
        <p className="mt-3 text-base text-white/65 sm:text-lg">{t.subtitle}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong group relative overflow-hidden rounded-[2rem] p-2.5 sm:p-3"
      >
        <div className="relative aspect-video overflow-hidden rounded-[1.5rem]">
          <img
            src={imageSrc}
            alt="Caribbean's Server Islands — ARK: Survival Evolved key art"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050712]/70 via-transparent to-transparent" />
          <span className="glass-pill absolute bottom-4 left-4 rounded-full px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/90">
            {t.badge}
          </span>
        </div>
      </motion.div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {highlights.map(({ icon: Icon, title, desc, accent }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className="glass rounded-2xl p-6"
          >
            <Icon className={`mb-3.5 h-5 w-5 ${accent}`} />
            <h3 className="text-base font-bold text-white">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/60">{desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
