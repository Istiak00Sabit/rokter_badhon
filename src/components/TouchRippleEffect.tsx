import React, { useEffect } from 'react';

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), a[href], [role="button"], .surface-card-interactive, .blood-hover-btn';

const DARK_SURFACE_CLASS_HINT = /crimson-hero-bg|bg-\[#C81E2B\]|bg-\[#E53935\]|bg-\[#8F111B\]|bg-\[#9E1420\]/;

/**
 * Lightweight global touch & press ripple effect so Android and mobile users
 * get immediate, tactile crimson/glass feedback under their thumb on every tap,
 * without adding stuck hover states. Respects prefers-reduced-motion.
 */
export const TouchRippleEffect: React.FC = () => {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const reducedMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (reducedMq?.matches) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (reducedMq?.matches) return;
      if (event.button > 0) return;

      const rawTarget = event.target as HTMLElement | null;
      const target = rawTarget?.closest?.(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!target) return;

      const rect = target.getBoundingClientRect();
      if (rect.width < 12 || rect.height < 12) return;

      // Ensure host can clip the expanding ripple cleanly
      const computed = window.getComputedStyle(target);
      const restorePosition = computed.position === 'static';
      const restoreOverflow = computed.overflow === 'visible';

      if (restorePosition) target.style.position = 'relative';
      if (restoreOverflow) target.style.overflow = 'hidden';

      const size = Math.max(rect.width, rect.height) * 1.45;
      const x = event.clientX - rect.left - size / 2;
      const y = event.clientY - rect.top - size / 2;

      const isDark = DARK_SURFACE_CLASS_HINT.test(target.className || '');
      const ripple = document.createElement('span');
      ripple.className = isDark ? 'rb-ripple rb-ripple-light' : 'rb-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.setAttribute('aria-hidden', 'true');

      target.appendChild(ripple);
      target.classList.add('is-touch-active');

      let cleaned = false;
      const cleanupActive = () => {
        target.classList.remove('is-touch-active');
      };

      const releaseTimer = window.setTimeout(cleanupActive, 240);
      const removeRipple = () => {
        if (cleaned) return;
        cleaned = true;
        window.clearTimeout(releaseTimer);
        cleanupActive();
        ripple.remove();
        if (restorePosition && !target.querySelector('.rb-ripple')) {
          target.style.position = '';
        }
        if (restoreOverflow && !target.querySelector('.rb-ripple')) {
          target.style.overflow = '';
        }
      };

      ripple.addEventListener('animationend', removeRipple, { once: true });
      window.setTimeout(removeRipple, 650);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return null;
};
