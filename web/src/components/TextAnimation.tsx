'use client';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Typewriter } from './Typewriter';

/* ─── FadeInText ─── */
interface FadeInTextProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export function FadeInText({ children, delay = 0, duration = 600, className = '', as: Tag = 'div' }: FadeInTextProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <Tag
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${duration}ms ease-out`,
      }}
    >
      {children}
    </Tag>
  );
}

/* ─── SlideUpText ─── */
interface SlideUpTextProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
}

export function SlideUpText({ children, delay = 0, duration = 600, distance = 30, className = '', as: Tag = 'div' }: SlideUpTextProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <Tag
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : `translateY(${distance}px)`,
        transition: `opacity ${duration}ms ease-out, transform ${duration}ms ease-out`,
      }}
    >
      {children}
    </Tag>
  );
}

/* ─── CountUp ─── */
interface CountUpProps {
  end: number;
  start?: number;
  duration?: number;
  delay?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
  separator?: boolean;
}

export function CountUp({
  end,
  start = 0,
  duration = 2000,
  delay = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
  separator = true,
}: CountUpProps) {
  const [value, setValue] = useState(start);
  const [started, setStarted] = useState(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    const startTime = performance.now();
    const diff = end - start;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = start + diff * eased;
      setValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [started, end, start, duration]);

  const formatted = useMemo(() => {
    const v = value.toFixed(decimals);
    if (!separator) return `${prefix}${v}${suffix}`;
    const parts = v.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${prefix}${parts.join('.')}${suffix}`;
  }, [value, decimals, prefix, suffix, separator]);

  return <span className={className}>{formatted}</span>;
}

/* ─── StaggerReveal ─── */
interface StaggerRevealProps {
  children: React.ReactNode[];
  delay?: number;
  staggerDelay?: number;
  duration?: number;
  className?: string;
  itemClassName?: string;
}

export function StaggerReveal({
  children,
  delay = 0,
  staggerDelay = 100,
  duration = 500,
  className = '',
  itemClassName = '',
}: StaggerRevealProps) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const totalDelay = delay + children.length * staggerDelay;
    const timers: NodeJS.Timeout[] = [];

    for (let i = 0; i < children.length; i++) {
      timers.push(
        setTimeout(() => {
          setVisibleCount((prev) => Math.max(prev, i + 1));
        }, delay + i * staggerDelay)
      );
    }

    return () => timers.forEach(clearTimeout);
  }, [children.length, delay, staggerDelay]);

  return (
    <div className={className}>
      {children.map((child, i) => (
        <div
          key={i}
          className={itemClassName}
          style={{
            opacity: i < visibleCount ? 1 : 0,
            transform: i < visibleCount ? 'translateY(0)' : 'translateY(20px)',
            transition: `opacity ${duration}ms ease-out, transform ${duration}ms ease-out`,
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

/* ─── GradientReveal ─── */
interface GradientRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  gradientFrom?: string;
  gradientTo?: string;
}

export function GradientReveal({
  children,
  delay = 0,
  duration = 1200,
  className = '',
  gradientFrom = '#3b82f6',
  gradientTo = '#10b981',
}: GradientRevealProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <span
      className={className}
      style={{
        background: `linear-gradient(90deg, ${gradientFrom}, ${gradientTo})`,
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        backgroundSize: revealed ? '200% 100%' : '100% 100%',
        backgroundPosition: revealed ? '0% 0%' : '-100% 0%',
        transition: `background-size ${duration}ms ease-out, background-position ${duration}ms ease-out`,
      }}
    >
      {children}
    </span>
  );
}

/* ─── Re-export Typewriter ─── */
export { Typewriter } from './Typewriter';

/* ─── Combined hook for sequenced animations ─── */
export function useStaggeredReveal(count: number, baseDelay = 0, staggerDelay = 100) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];
    for (let i = 0; i < count; i++) {
      timers.push(
        setTimeout(() => setVisibleCount(i + 1), baseDelay + i * staggerDelay)
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [count, baseDelay, staggerDelay]);

  const isVisible = useCallback((index: number) => index < visibleCount, [visibleCount]);
  return { isVisible, visibleCount };
}
