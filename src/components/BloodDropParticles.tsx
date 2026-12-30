import React from 'react';

interface DropSpec {
  left: string;
  size: number;
  delay: string;
  duration: string;
  opacity: number;
  drift: string;
}

const COMPACT_DROPS: DropSpec[] = [
  { left: '6%', size: 12, delay: '0s', duration: '5.8s', opacity: 0.3, drift: '6px' },
  { left: '16%', size: 8, delay: '1.9s', duration: '6.8s', opacity: 0.22, drift: '-5px' },
  { left: '31%', size: 10, delay: '3.1s', duration: '6.2s', opacity: 0.25, drift: '4px' },
  { left: '47%', size: 13, delay: '0.7s', duration: '5.4s', opacity: 0.32, drift: '-6px' },
  { left: '63%', size: 9, delay: '2.4s', duration: '6.5s', opacity: 0.24, drift: '5px' },
  { left: '77%', size: 14, delay: '1.2s', duration: '5.6s', opacity: 0.3, drift: '-4px' },
  { left: '89%', size: 10, delay: '3.7s', duration: '6.4s', opacity: 0.26, drift: '6px' },
  { left: '95%', size: 8, delay: '0.3s', duration: '7.1s', opacity: 0.2, drift: '-5px' },
];

const TALL_DROPS: DropSpec[] = [
  ...COMPACT_DROPS,
  { left: '12%', size: 15, delay: '2.8s', duration: '7.8s', opacity: 0.24, drift: '8px' },
  { left: '39%', size: 11, delay: '4.4s', duration: '8.4s', opacity: 0.22, drift: '-7px' },
  { left: '71%', size: 12, delay: '3.9s', duration: '8.0s', opacity: 0.26, drift: '7px' },
  { left: '84%', size: 16, delay: '5.1s', duration: '7.5s', opacity: 0.22, drift: '-6px' },
];

interface BloodDropParticlesProps {
  /** Use longer fall distance for full-height hero panels (e.g. Login screen). */
  tall?: boolean;
}

/**
 * Subtle decorative downward-falling glossy blood droplets for hero banners.
 * Pure CSS transform/opacity animations, hidden from screen readers,
 * and disabled automatically under prefers-reduced-motion.
 */
export const BloodDropParticles: React.FC<BloodDropParticlesProps> = ({ tall = false }) => {
  const drops = tall ? TALL_DROPS : COMPACT_DROPS;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[2]"
    >
      {drops.map((drop, i) => (
        <svg
          key={i}
          viewBox="0 0 24 32"
          width={drop.size}
          height={Math.round((drop.size * 32) / 24)}
          style={
            {
              left: drop.left,
              animationDelay: drop.delay,
              animationDuration: drop.duration,
              '--drop-peak-opacity': drop.opacity,
              '--drop-fall': tall ? '820px' : '320px',
              '--drop-drift': drop.drift,
            } as React.CSSProperties
          }
          className="absolute -top-9 animate-blood-drop-fall will-change-transform"
        >
          <path
            d="M12 1C12 1 2 13 2 20.5C2 26.299 6.477 31 12 31C17.523 31 22 26.299 22 20.5C22 13 12 1 12 1Z"
            fill="rgba(255, 232, 234, 0.92)"
          />
          {/* Subtle specular highlight for a glossy liquid drop look */}
          <path
            d="M8.5 14.5C7 17 6.5 19.3 6.8 21.8C7.1 23.6 8.3 25.1 9.8 25.8"
            stroke="rgba(255, 255, 255, 0.95)"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      ))}
    </div>
  );
};
