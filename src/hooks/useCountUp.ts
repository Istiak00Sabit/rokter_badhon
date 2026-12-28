import { useEffect, useState } from 'react';

/**
 * Smoothly animates a displayed integer from 0 to `target` using cubic ease-out.
 * Immediately returns `target` when prefers-reduced-motion is enabled.
 */
export function useCountUp(target: number, durationMs = 520): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      target <= 0
    ) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}
