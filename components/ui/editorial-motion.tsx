import React from 'react';
import { motion, useScroll, useSpring, useMotionValue, useMotionTemplate } from 'framer-motion';

/** Easing curve matched to PendulumWipeHero's CSS transitions */
export const EDITORIAL_EASE = [0.2, 0.9, 0.25, 1] as const;

export function ScrollProgressRule() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-[#f5f5f5] mix-blend-difference z-[90] pointer-events-none"
    />
  );
}

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, y = 28, className = '' }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MarqueeStripProps {
  items: string[];
  inverted?: boolean;
  speedSeconds?: number;
}

export function MarqueeStrip({ items, inverted = true, speedSeconds = 26 }: MarqueeStripProps) {
  const track = [...items, ...items];
  return (
    <div
      className={`relative w-full overflow-hidden border-y select-none ${
        inverted
          ? 'bg-[#f5f5f5] text-[#0a0a0a] border-neutral-300'
          : 'bg-[#0a0a0a] text-[#f5f5f5] border-neutral-800'
      }`}
      aria-hidden="true"
    >
      <div
        className="flex w-max whitespace-nowrap py-3.5 sm:py-4 items-center gap-8 sm:gap-12 font-bold uppercase tracking-[0.22em] text-[11px] sm:text-xs"
        style={{ animation: `sv-marquee ${speedSeconds}s linear infinite` }}
      >
        {track.map((item, idx) => (
          <React.Fragment key={idx}>
            <span>{item}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-40 shrink-0" />
          </React.Fragment>
        ))}
      </div>
      <style>{`
        @keyframes sv-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          div[style*="sv-marquee"] { animation: none !important; }
        }
      `}</style>
    </div>
  );
}

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  inverted?: boolean;
  onClick?: () => void;
}

export function SpotlightCard({ children, className = '', inverted = false, onClick }: SpotlightCardProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const spotlightColor = inverted ? 'rgba(10, 10, 10, 0.07)' : 'rgba(255, 255, 255, 0.08)';
  const background = useMotionTemplate`radial-gradient(360px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onClick={onClick}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
      className={`group relative overflow-hidden ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/** Subtle architectural grid + vignette backdrop used across auth & vault shells */
export function EditorialGridBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className={`absolute inset-0 ${subtle ? 'opacity-[0.16]' : 'opacity-[0.22]'}`}
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 35%, #000 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 35%, #000 35%, transparent 100%)',
        }}
      />
      <motion.div
        animate={{ opacity: [0.06, 0.14, 0.06], x: ['-10%', '10%', '-10%'] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-[#f5f5f5] blur-[140px]"
      />
    </div>
  );
}
