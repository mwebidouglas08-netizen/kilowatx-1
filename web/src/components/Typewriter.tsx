'use client';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

interface TypewriterProps {
  phrases: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  className?: string;
}

export function Typewriter({
  phrases,
  typingSpeed = 80,
  deletingSpeed = 40,
  pauseDuration = 2000,
  className = '',
}: TypewriterProps) {
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [maxWidth, setMaxWidth] = useState(0);

  const longestPhrase = useMemo(() => phrases.reduce((a, b) => (a.length > b.length ? a : b)), [phrases]);

  useEffect(() => {
    if (measureRef.current) {
      setMaxWidth(measureRef.current.offsetWidth);
    }
  }, [longestPhrase]);

  const tick = useCallback(() => {
    const currentPhrase = phrases[currentPhraseIndex];

    if (!isDeleting) {
      setCurrentText(currentPhrase.substring(0, currentText.length + 1));

      if (currentText === currentPhrase) {
        setTimeout(() => setIsDeleting(true), pauseDuration);
        return;
      }
    } else {
      setCurrentText(currentPhrase.substring(0, currentText.length - 1));

      if (currentText === '') {
        setIsDeleting(false);
        setCurrentPhraseIndex((prev) => (prev + 1) % phrases.length);
        return;
      }
    }
  }, [currentText, currentPhraseIndex, isDeleting, phrases, pauseDuration]);

  useEffect(() => {
    const speed = isDeleting ? deletingSpeed : typingSpeed;
    const timer = setTimeout(tick, speed);
    return () => clearTimeout(timer);
  }, [tick, isDeleting, typingSpeed, deletingSpeed]);

  return (
    <span className={`inline-block align-bottom ${className}`} style={{ minWidth: maxWidth || undefined }}>
      {/* Hidden measure element for longest phrase */}
      <span ref={measureRef} className="invisible absolute whitespace-nowrap" aria-hidden="true">
        {longestPhrase}
      </span>
      {/* Visible text - positioned to avoid layout shift */}
      <span className="relative inline">
        {currentText}
        <span className="animate-blink ml-0.5 inline-block w-[3px] h-[1em] bg-current align-middle" />
      </span>
    </span>
  );
}
