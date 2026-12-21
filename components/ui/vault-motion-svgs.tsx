import React from 'react';
import { motion } from 'framer-motion';

/**
 * CipherRingSVG
 * Concentric counter-rotating cryptographic dial with ticks and orbiting nodes.
 * Strictly monochrome black & white (pass inverted={true} on white backgrounds).
 */
export function CipherRingSVG({
  inverted = false,
  className = '',
  size = 360,
}: {
  inverted?: boolean;
  className?: string;
  size?: number;
}) {
  const stroke = inverted ? '#0a0a0a' : '#ffffff';
  const muted = inverted ? 'rgba(10,10,10,0.22)' : 'rgba(255,255,255,0.2)';

  return (
    <motion.svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: [0.2, 0.9, 0.25, 1] }}
    >
      {/* Outer dashed dial rotating slowly clockwise */}
      <motion.g
        style={{ transformOrigin: '200px 200px' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="200" cy="200" r="184" stroke={muted} strokeWidth="1.2" strokeDasharray="4 10" />
        <circle cx="200" cy="200" r="168" stroke={stroke} strokeWidth="1" strokeOpacity="0.35" strokeDasharray="48 24 8 24" />
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = 200 + Math.cos(angle) * (i % 3 === 0 ? 152 : 158);
          const y1 = 200 + Math.sin(angle) * (i % 3 === 0 ? 152 : 158);
          const x2 = 200 + Math.cos(angle) * 166;
          const y2 = 200 + Math.sin(angle) * 166;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={stroke}
              strokeWidth={i % 3 === 0 ? 2 : 1}
              strokeOpacity={i % 3 === 0 ? 0.65 : 0.25}
            />
          );
        })}
      </motion.g>

      {/* Middle arc ring counter-rotating */}
      <motion.g
        style={{ transformOrigin: '200px 200px' }}
        animate={{ rotate: -360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="200" cy="200" r="128" stroke={stroke} strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="72 44 20 44" />
        <circle cx="328" cy="200" r="5" fill={stroke} />
        <circle cx="72" cy="200" r="4" fill={stroke} fillOpacity="0.5" />
        <circle cx="200" cy="72" r="3" stroke={stroke} strokeWidth="1.5" />
      </motion.g>

      {/* Inner reticle rotating clockwise faster */}
      <motion.g
        style={{ transformOrigin: '200px 200px' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
      >
        <circle cx="200" cy="200" r="88" stroke={muted} strokeWidth="1" />
        <path
          d="M200 102 V120 M200 280 V298 M102 200 H120 M280 200 H298"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="200" cy="112" r="3.5" fill={stroke} />
      </motion.g>

      {/* Pulsing center padlock emblem */}
      <motion.g
        style={{ transformOrigin: '200px 200px' }}
        animate={{ scale: [1, 1.07, 1] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="200" cy="200" r="52" stroke={stroke} strokeWidth="1.5" strokeOpacity="0.8" />
        <path
          d="M186 196 V186 C186 178.3 192.3 172 200 172 C207.7 172 214 178.3 214 186 V196"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect x="178" y="196" width="44" height="32" rx="6" fill={stroke} />
        <circle cx="200" cy="210" r="4" fill={inverted ? '#ffffff' : '#0a0a0a'} />
        <line
          x1="200"
          y1="213"
          x2="200"
          y2="220"
          stroke={inverted ? '#ffffff' : '#0a0a0a'}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </motion.g>
    </motion.svg>
  );
}

/**
 * NetworkMeshSVG
 * Animated decentralized IPFS-style node constellation with traveling pulses.
 */
export function NetworkMeshSVG({
  inverted = false,
  className = '',
}: {
  inverted?: boolean;
  className?: string;
}) {
  const stroke = inverted ? '#0a0a0a' : '#ffffff';
  const nodes: [number, number][] = [
    [60, 80],
    [220, 40],
    [400, 95],
    [560, 50],
    [130, 190],
    [310, 170],
    [480, 185],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 4],
    [1, 5],
    [2, 5],
    [2, 6],
    [3, 6],
    [4, 5],
    [5, 6],
  ];

  return (
    <svg
      viewBox="0 0 620 230"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-auto ${className}`}
    >
      {edges.map(([a, b], i) => {
        const [x1, y1] = nodes[a];
        const [x2, y2] = nodes[b];
        const d = `M ${x1} ${y1} L ${x2} ${y2}`;
        return (
          <g key={i}>
            <path d={d} stroke={stroke} strokeOpacity="0.18" strokeWidth="1.2" />
            <motion.path
              d={d}
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
              initial={{ pathLength: 0.12, pathOffset: 0, opacity: 0 }}
              animate={{ pathOffset: [0, 1], opacity: [0, 0.9, 0] }}
              transition={{
                duration: 2.8 + (i % 4) * 0.6,
                repeat: Infinity,
                delay: i * 0.35,
                ease: 'linear',
              }}
            />
          </g>
        );
      })}
      {nodes.map(([cx, cy], i) => (
        <g key={i}>
          <motion.circle
            cx={cx}
            cy={cy}
            r="10"
            stroke={stroke}
            strokeOpacity="0.25"
            strokeWidth="1"
            animate={{ scale: [1, 1.45, 1], opacity: [0.35, 0.05, 0.35] }}
            transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.25, ease: 'easeInOut' }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
          />
          <circle cx={cx} cy={cy} r="4.5" fill={stroke} />
        </g>
      ))}
    </svg>
  );
}

/**
 * AnimatedKeyDrawSVG
 * Line-art shield & key that draws its own strokes on mount and gently floats.
 */
export function AnimatedKeyDrawSVG({
  inverted = false,
  className = '',
  size = 84,
}: {
  inverted?: boolean;
  className?: string;
  size?: number;
}) {
  const stroke = inverted ? '#0a0a0a' : '#ffffff';

  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.path
        d="M50 8 L84 22 V50 C84 72 68 85 50 92 C32 85 16 72 16 50 V22 Z"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: [0.2, 0.9, 0.25, 1] }}
      />
      <motion.circle
        cx="50"
        cy="42"
        r="9"
        stroke={stroke}
        strokeWidth="2.5"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.45, duration: 0.8, ease: [0.2, 0.9, 0.25, 1] }}
      />
      <motion.path
        d="M50 51 V70 M50 61 H57 M50 67 H55"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.8, duration: 0.7, ease: [0.2, 0.9, 0.25, 1] }}
      />
    </motion.svg>
  );
}

/**
 * CornerCrosshair
 * Subtle animated rotating architectural crosshair badge for corners of cards/sections.
 */
export function CornerCrosshair({ inverted = false, className = '' }: { inverted?: boolean; className?: string }) {
  const stroke = inverted ? '#0a0a0a' : '#ffffff';
  return (
    <motion.svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none opacity-45 ${className}`}
      animate={{ rotate: [0, 90, 90, 180, 180, 270, 270, 360] }}
      transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path d="M12 2 V22 M2 12 H22" stroke={stroke} strokeWidth="1.5" />
    </motion.svg>
  );
}
