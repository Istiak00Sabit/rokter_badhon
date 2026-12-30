import React, { useCallback, useEffect, useRef, useState } from 'react';

interface InteractiveTiltCardProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Maximum tilt angle in degrees (subtle by default for tactile polish). */
  maxTilt?: number;
  /** Optional layout classes for the spotlight-elevated inner content wrapper. */
  innerClassName?: string;
  children: React.ReactNode;
}

/**
 * Interactive 3D perspective tilt card for laptop mouse hover + rich tactile
 * press spotlight, drop-pulse ring, and spring feedback for Android/touch.
 * Respects prefers-reduced-motion.
 */
export const InteractiveTiltCard: React.FC<InteractiveTiltCardProps> = ({
  maxTilt = 7,
  innerClassName = 'flex flex-col justify-between',
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  type = 'button',
  style,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const releaseTimerRef = useRef<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener?.('change', handler);
    return () => {
      mq.removeEventListener?.('change', handler);
      if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
    };
  }, []);

  const resetTransform = useCallback((delayReleaseMs = 0) => {
    const el = ref.current;
    if (!el) return;
    el.style.transition =
      'transform 380ms cubic-bezier(0.22, 1.35, 0.36, 1), box-shadow 240ms ease, border-color 220ms ease, background-color 220ms ease';
    el.style.transform = 'perspective(850px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
    if (delayReleaseMs > 0) {
      releaseTimerRef.current = window.setTimeout(() => {
        el.classList.remove('is-pressed');
      }, delayReleaseMs);
    } else {
      el.classList.remove('is-pressed');
    }
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(e);
      if (reducedMotion || e.pointerType !== 'mouse') return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;

      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.style.transition = 'transform 80ms linear, box-shadow 220ms ease, border-color 180ms ease';
      el.style.transform = `perspective(850px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px) scale3d(1.01, 1.01, 1)`;
    },
    [maxTilt, onPointerMove, reducedMotion],
  );

  const handlePointerLeave = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      if (!reducedMotion) resetTransform(0);
    },
    [onPointerLeave, reducedMotion, resetTransform],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(e);
      if (reducedMotion) return;
      const el = ref.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width && rect.height) {
        const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      }

      if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
      el.classList.add('is-pressed');
      el.style.transition =
        'transform 120ms cubic-bezier(0.2, 0, 0, 1), box-shadow 120ms ease, border-color 120ms ease';
      el.style.transform =
        e.pointerType === 'touch'
          ? 'perspective(850px) rotateX(0deg) rotateY(0deg) scale3d(0.955, 0.955, 1)'
          : 'perspective(850px) rotateX(0deg) rotateY(0deg) scale3d(0.975, 0.975, 1)';

      // Subtle tactile feedback on supported Android browsers
      if (e.pointerType === 'touch' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(8);
        } catch {
          // ignore if blocked by browser policy
        }
      }
    },
    [onPointerDown, reducedMotion],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerUp?.(e);
      if (!reducedMotion) resetTransform(e.pointerType === 'touch' ? 260 : 120);
    },
    [onPointerUp, reducedMotion, resetTransform],
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerCancel?.(e);
      if (!reducedMotion) resetTransform(0);
    },
    [onPointerCancel, reducedMotion, resetTransform],
  );

  return (
    <button
      ref={ref}
      type={type}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={`tilt-spotlight will-change-transform ${className}`}
      {...rest}
    >
      <div className={`relative z-[2] w-full h-full ${innerClassName}`}>
        {children}
      </div>
    </button>
  );
};
