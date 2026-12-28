import React from 'react';

interface DropSpec {
  left: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
}

const DROPS: DropSpec[] = [
  { left: '8%', size: 12, delay: '0s', duration: '7.5s', opacity: 0.22 },
  { left: '22%', size: 8, delay: '1.8s', duration: '9s', opacity: 0.16 },
  { left: '46%', size: 10, delay: '3.2s', duration: '8.2s', opacity: 0.18 },
  { left: '68%', size: 14, delay: '0.9s', duration: '7s', opacity: 0.24 },
  { left: '84%', size: 9, delay: '2.5s', duration: '8.8s', opacity: 0.19 },
  { left: '93%', size: 11, delay: '4.1s', duration: '7.8s', opacity: 0.16 },
];

/**
 * Subtle decorative rising blood-drop accents for hero banners.
 * Pure CSS transform/opacity animations, hidden from screen readers,
 * and disabled automatically under prefers-reduced-motion.
 */
export const BloodDropParticles: React.FC = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[2]"
  >
    {DROPS.map((drop, i) => (
      <svg
        key={i}
        viewBox="0 0 24 32"
        width={drop.size}
        height={Math.round((drop.size * 32) / 24)}
        style={{
          left: drop.left,
          opacity: drop.opacity,
          animationDelay: drop.delay,
          animationDuration: drop.duration,
        }}
        className="absolute -bottom-6 animate-blood-drop-float"
      >
        <path
          d="M12 1C12 1 2 13 2 20.5C2 26.299 6.477 31 12 31C17.523 31 22 26.299 22 20.5C22 13 12 1 12 1Z"
          fill="#FFFFFF"
        />
      </svg>
    ))}
  </div>
);
