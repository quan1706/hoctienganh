import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PawPrint } from 'lucide-react';
import { getWelcomeGreeting, type WelcomeGreeting } from '../utils/welcomeGreeting';

interface WelcomeIntroProps {
  petName: string;
  petLevel: number;
  dueCount: number;
  streak: number;
  onRevealStart: () => void;
  onDone: () => void;
}

export const WelcomeIntro: React.FC<WelcomeIntroProps> = ({
  petName,
  petLevel,
  dueCount,
  streak,
  onRevealStart,
  onDone,
}) => {
  const [phase, setPhase] = useState<'entering' | 'exiting'>('entering');
  const [isVisible, setIsVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [greeting] = useState<WelcomeGreeting>(() =>
    getWelcomeGreeting(petName, dueCount, streak)
  );

  const revealFiredRef = useRef(false);
  const doneTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);
  const onRevealStartRef = useRef(onRevealStart);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
  }, [onRevealStart]);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // Wait until the browser tab is actually visible before counting down
  useEffect(() => {
    if (isVisible) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setIsVisible(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [isVisible]);

  const startExit = useCallback((isSkip: boolean) => {
    if (revealFiredRef.current) return;
    revealFiredRef.current = true;

    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }

    setPhase('exiting');
    onRevealStartRef.current();

    doneTimerRef.current = window.setTimeout(
      () => {
        onDoneRef.current();
      },
      isSkip ? 260 : 400
    );
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    enterTimerRef.current = window.setTimeout(() => {
      startExit(false);
    }, 1350);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startExit(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, [isVisible, startExit]);

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      className="welcome-intro"
      role="dialog"
      aria-label="Chào mừng đến với Mochi TOEIC 450"
      data-phase={phase}
      data-visible={isVisible ? 'true' : 'false'}
      onClick={() => startExit(true)}
    >
      <div className="welcome-card">
        <div className="welcome-mark" aria-hidden="true">
          <PawPrint size={24} strokeWidth={1.6} />
        </div>

        <span className="welcome-meta">
          {greeting.periodLabel} · Mochi TOEIC 450
        </span>

        <h2 className="welcome-title">{petName}</h2>
        <p className="welcome-sub">{greeting.subtitle}</p>

        <div className="welcome-figures">
          <span className="welcome-chip welcome-chip--lvl">Cấp {petLevel}</span>
          <span className="welcome-chip welcome-chip--streak">Chuỗi {streak} ngày</span>
          <span className="welcome-chip welcome-chip--due">
            {dueCount > 0 ? `${dueCount} mục đến hạn` : 'Đã sạch mục ôn'}
          </span>
        </div>

        <div className="welcome-progress-track" aria-hidden="true">
          <div className="welcome-progress-bar" />
        </div>

        <span className="welcome-skip-hint">Nhấn để vào ngay</span>
      </div>
    </div>
  );
};
