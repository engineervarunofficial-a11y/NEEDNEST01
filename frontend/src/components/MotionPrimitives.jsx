import React, { useEffect, useRef, useState } from 'react';

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  return reduced;
}

export function Reveal({ children, delay = 0, className = '', as: Component = 'div' }) {
  const ref = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const hasIO = typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function';
  const [visible, setVisible] = useState(!hasIO || reducedMotion);

  useEffect(() => {
    if (reducedMotion || !hasIO) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasIO, reducedMotion]);

  return (
    <Component
      ref={ref}
      style={!reducedMotion && delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`${visible ? 'reveal-visible' : 'reveal-hidden'} ${className}`}
    >
      {children}
    </Component>
  );
}

export function AnimatedCounter({ value = 0, duration = 700, suffix = '' }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const reducedMotion = usePrefersReducedMotion();
  const hasIO = typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function';
  const ref = useRef(null);
  const [display, setDisplay] = useState(target);
  const hasAnimated = useRef(false);

  useEffect(() => {
    setDisplay(target);
    if (reducedMotion || !hasIO || target <= 0) {
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || hasAnimated.current) return;
        hasAnimated.current = true;
        observer.disconnect();

        const start = performance.now();
        const step = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(eased * target));
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setDisplay(target);
          }
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration, reducedMotion, hasIO]);

  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function PageTransition({ children, className = '' }) {
  return <div className={`animate-fade-in-up ${className}`}>{children}</div>;
}
