import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, Clock, MapPin, Sparkles } from 'lucide-react';
import React, { useRef, useState } from 'react';
import type { MoodType } from '@shared/types';

interface HeroSectionProps {
  onPlanMyDay: () => void;
  onExploreMood: (mood: MoodType) => void;
}

interface HeroDestinationCard {
  id: string;
  title: string;
  neighborhood: string;
  bestHour: string;
  pkrEstimate: string;
  image: string;
  mood: MoodType;
  baseRotate: number;
  depthFactor: number;
  positionClass: string;
  zClass: string;
}

const HERO_CARDS: HeroDestinationCard[] = [
  {
    id: 'bala-hisar',
    title: 'Bala Hisar Fort',
    neighborhood: 'Old City Crest',
    bestHour: '08:45 AM',
    pkrEstimate: 'PKR 400',
    image: '/images/bala-hisar.jpg',
    mood: 'heritage',
    baseRotate: -9,
    depthFactor: 14,
    positionClass: 'top-2 left-2 sm:left-4 w-[185px] sm:w-[215px]',
    zClass: 'z-10',
  },
  {
    id: 'sethi-house',
    title: 'Sethi House Haveli',
    neighborhood: 'Mohallah Sethian',
    bestHour: '10:45 AM',
    pkrEstimate: 'PKR 500',
    image: '/images/sethi-house.jpg',
    mood: 'photography',
    baseRotate: 7,
    depthFactor: 22,
    positionClass: 'top-6 right-1 sm:right-2 w-[185px] sm:w-[220px]',
    zClass: 'z-20',
  },
  {
    id: 'bab-e-khyber',
    title: 'Bab-e-Khyber Pass',
    neighborhood: 'Jamrud Ridge',
    bestHour: '08:00 AM',
    pkrEstimate: 'PKR 950',
    image: '/images/bab-e-khyber.jpg',
    mood: 'relaxed',
    baseRotate: -4,
    depthFactor: 28,
    positionClass: 'bottom-6 left-4 sm:left-8 w-[190px] sm:w-[225px]',
    zClass: 'z-30',
  },
  {
    id: 'qissa-khwani',
    title: 'Qissa Khwani Kahwa',
    neighborhood: 'Storytellers Lane',
    bestHour: '04:30 PM',
    pkrEstimate: 'PKR 650',
    image: '/images/qissa-khwani.jpg',
    mood: 'culinary',
    baseRotate: 3.5,
    depthFactor: 36,
    positionClass: 'bottom-2 right-4 sm:right-6 w-[205px] sm:w-[242px]',
    zClass: 'z-40',
  },
];

const HEADLINE_WORDS = [
  { text: 'Discover', tone: 'muted' },
  { text: 'Peshawar.', tone: 'primary' },
  { text: 'Your', tone: 'accent' },
  { text: 'Way.', tone: 'accent' },
];

const MARQUEE_STOPS = [
  'Bala Hisar Bastions',
  'Qissa Khwani Samovar Kahwa',
  'Sethi Cedar Haveli',
  'Namak Mandi Charcoal Karahi',
  'Peshawar Gandhara Museum',
  'Bab-e-Khyber Gateway',
  'Masjid Mahabat Khan',
  'Ander Shehr Chappal Guild',
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onPlanMyDay, onExploreMood }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 135, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 135, damping: 22 });

  const stageTiltX = useTransform(smoothY, [-0.5, 0.5], [4.5, -4.5]);
  const stageTiltY = useTransform(smoothX, [-0.5, 0.5], [-5.5, 5.5]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(normX);
    mouseY.set(normY);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setHoveredId(null);
  };

  return (
    <section id="hero" className="relative pt-24 sm:pt-28 overflow-hidden">
      {/* Subtle ambient emerald backdrop aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[480px] w-[880px] rounded-full bg-emerald-500/10 dark:bg-emerald-400/10 blur-[110px]"
      />

      <div className="editorial-rail px-5 sm:px-10 pt-8 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col items-start gap-6">
            {/* Live Status Pill */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 shadow-sm"
            >
              <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              </span>
              <span className="text-xs font-semibold tracking-tight text-[var(--text-secondary)]">
                34.0151° N · 71.5249° E — Peshawar Local Experiences
              </span>
            </motion.div>

            {/* Word-by-Word Animated Headline */}
            <h1 className="text-[44px] sm:text-[60px] lg:text-[68px] font-semibold leading-[0.95] tracking-[-0.035em] select-none">
              <span className="flex flex-wrap gap-x-3.5 gap-y-1">
                {HEADLINE_WORDS.map((word, idx) => (
                  <motion.span
                    key={word.text}
                    initial={{ opacity: 0, y: 28, filter: 'blur(7px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: 0.65,
                      delay: 0.12 + idx * 0.11,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={
                      word.tone === 'muted'
                        ? 'text-[var(--text-muted)] font-medium'
                        : word.tone === 'accent'
                          ? 'font-serif italic font-normal text-emerald-700 dark:text-emerald-400 tracking-[-0.02em]'
                          : 'text-[var(--text-primary)]'
                    }
                  >
                    {word.text}
                  </motion.span>
                ))}
              </span>
            </h1>

            {/* Constrained Editorial Subcopy */}
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[450px] text-[16px] sm:text-[17px] leading-[1.55] tracking-[-0.015em] text-[var(--text-secondary)]"
            >
              Experience 2,500 years of living history through{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                smart 4-stop local itineraries
              </strong>
              —balancing Bala Hisar vistas, carved cedar havelis, samovar Kahwa, and live PKR budgets
              built to adapt on the fly.
            </motion.p>

            {/* Primary CTA Row */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.64, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onPlanMyDay}
                className="group inline-flex items-center gap-3 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian pl-2 pr-5 py-2 shadow-card transition-colors"
              >
                <img
                  src="/images/qissa-khwani.jpg"
                  alt="Qissa Khwani Bazaar preview"
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-warmWhite/40 dark:ring-obsidian/30"
                />
                <span className="text-sm font-semibold tracking-tight">Plan My Day</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </motion.button>

              <a
                href="#compare"
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector('#compare')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Compare Live Routes</span>
              </a>
            </motion.div>

            {/* Trust / Coverage Bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.78 }}
              className="flex items-center gap-3.5 pt-2"
            >
              <div className="flex -space-x-2.5">
                {[
                  '/images/bala-hisar.jpg',
                  '/images/sethi-house.jpg',
                  '/images/mahabat-khan.jpg',
                  '/images/peshawar-museum.jpg',
                ].map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt={`Peshawar landmark ${i + 1}`}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-[var(--bg-page)]"
                  />
                ))}
              </div>
              <div className="text-xs leading-snug text-[var(--text-muted)]">
                <span className="block font-semibold text-[var(--text-primary)]">
                  8 Curated Peshawar Landmarks
                </span>
                <span>Click any card to personalize your trail</span>
              </div>
            </motion.div>
          </div>

          {/* Right Stage: Overlapping Peshawar Destination Cards with Rotation + Mouse Parallax */}
          <div className="lg:col-span-6">
            <motion.div
              ref={stageRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                perspective: 1100,
                rotateX: stageTiltX,
                rotateY: stageTiltY,
              }}
              className="relative mx-auto h-[410px] sm:h-[450px] max-w-[520px] select-none"
            >
              {/* Soft architectural radial grid hint behind cards */}
              <div
                aria-hidden="true"
                className="absolute inset-6 rounded-[28px] border border-dashed border-[var(--border-subtle)] bg-gradient-to-br from-emerald-500/[0.04] to-transparent"
              />

              {HERO_CARDS.map((card, idx) => (
                <ParallaxCard
                  key={card.id}
                  card={card}
                  index={idx}
                  smoothX={smoothX}
                  smoothY={smoothY}
                  isHovered={hoveredId === card.id}
                  onHoverStart={() => setHoveredId(card.id)}
                  onHoverEnd={() => setHoveredId(null)}
                  onSelect={() => onExploreMood(card.mood)}
                />
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Anchored Editorial Neighborhood Ticker */}
      <div className="section-divider border-b border-[var(--border-rail)] bg-[var(--bg-subtle)]/50 py-4">
        <div className="editorial-rail border-y-0 px-4 overflow-hidden marquee-mask">
          <div className="marquee-track flex items-center gap-8 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {[...MARQUEE_STOPS, ...MARQUEE_STOPS].map((label, idx) => (
              <span key={`${label}-${idx}`} className="inline-flex items-center gap-3 whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600/70 dark:bg-emerald-400/70" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

interface ParallaxCardProps {
  card: HeroDestinationCard;
  index: number;
  smoothX: ReturnType<typeof useSpring>;
  smoothY: ReturnType<typeof useSpring>;
  isHovered: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onSelect: () => void;
}

const ParallaxCard: React.FC<ParallaxCardProps> = ({
  card,
  index,
  smoothX,
  smoothY,
  isHovered,
  onHoverStart,
  onHoverEnd,
  onSelect,
}) => {
  const x = useTransform(smoothX, [-0.5, 0.5], [-card.depthFactor, card.depthFactor]);
  const y = useTransform(smoothY, [-0.5, 0.5], [-card.depthFactor * 0.75, card.depthFactor * 0.75]);

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      onHoverStart={onHoverStart}
      onHoverEnd={onHoverEnd}
      style={{ x, y }}
      initial={{ opacity: 0, scale: 0.88, rotate: card.baseRotate - 4, y: 24 }}
      animate={{
        opacity: 1,
        scale: isHovered ? 1.05 : 1,
        rotate: isHovered ? 0 : card.baseRotate,
        y: isHovered ? -8 : 0,
        zIndex: isHovered ? 50 : 10 + index * 10,
      }}
      transition={{
        opacity: { duration: 0.55, delay: 0.2 + index * 0.1 },
        scale: { type: 'spring', stiffness: 260, damping: 20 },
        rotate: { type: 'spring', stiffness: 240, damping: 20 },
        y: { type: 'spring', stiffness: 240, damping: 20 },
      }}
      className={`group absolute ${card.positionClass} ${card.zClass} text-left rounded-[20px] p-1.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-card dark:shadow-cardDark focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px]">
        <img
          src={card.image}
          alt={card.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        <div className="absolute top-2.5 right-2.5 rounded-full bg-black/55 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-mono font-medium text-emerald-300 border border-white/15">
          {card.pkrEstimate}
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 text-white">
          <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-200/95">
            <MapPin className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{card.neighborhood}</span>
          </div>
          <p className="mt-0.5 text-sm font-semibold leading-tight tracking-tight truncate">
            {card.title}
          </p>
          <div className="mt-1 flex items-center gap-1 text-[10px] text-white/75">
            <Clock className="h-2.5 w-2.5" />
            <span>Best at {card.bestHour}</span>
          </div>
        </div>
      </div>
    </motion.button>
  );
};
