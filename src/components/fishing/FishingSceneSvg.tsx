import React, { useEffect, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import type { PetMood, PetState } from '../../types';
import { ChibiPet } from '../ChibiPet';
import { ChibiFishSvg, type FishSpecies } from './ChibiFishSvg';
import type { BossProfile } from '../../utils/fishingRoguelite';
import { speakEnglish } from '../../utils/sound';

export type FishingPhase = 'casting' | 'waiting' | 'biting' | 'reeling' | 'caught' | 'escaped';

export interface FloatingPopup {
  id: number;
  text: string;
  tone: 'crit' | 'boss' | 'shield' | 'skill';
}

interface FishingSceneSvgProps {
  pet: PetState;
  phase: FishingPhase;
  tension: number; // 0 to 1
  isFever: boolean;
  lineFlashError: boolean;
  caughtFish: FishSpecies | null;
  caughtWord: string;
  catchCount: number;
  activeBoss: BossProfile | null;
  bossHp: number;
  bossPullPct: number;
  freezeSecondsLeft: number;
  screenShake: boolean;
  popups: FloatingPopup[];
  pulseTrigger: number; // increments each time user types a correct character
  children?: React.ReactNode; // Full-stage HUD, floating prompt & skill dock overlays
}

const WATER_Y = 278;
const ROD_BASE_X = 186;
const ROD_BASE_Y = 248;

export const FishingSceneSvg: React.FC<FishingSceneSvgProps> = ({
  pet,
  phase,
  tension,
  isFever,
  lineFlashError,
  caughtFish,
  caughtWord,
  catchCount,
  activeBoss,
  bossHp,
  bossPullPct,
  freezeSecondsLeft,
  screenShake,
  popups,
  pulseTrigger,
  children,
}) => {
  const isBossActive = Boolean(activeBoss);
  const isFrozen = freezeSecondsLeft > 0;

  // Keep latest reactive values in a ref so the 60fps rAF loop never triggers React re-renders
  const stateRef = useRef({
    phase,
    tension,
    isBossActive,
    isFrozen,
    hasCaughtFish: Boolean(caughtFish),
  });
  useEffect(() => {
    stateRef.current = {
      phase,
      tension,
      isBossActive,
      isFrozen,
      hasCaughtFish: Boolean(caughtFish),
    };
  }, [phase, tension, isBossActive, isFrozen, caughtFish]);

  // Animation timers stored in refs (no setState during rAF)
  const pulseStartRef = useRef<number | null>(null);
  const flyFishStartRef = useRef<number | null>(null);
  const flyFishBouncedRef = useRef(false);
  const basketTimeoutRef = useRef<number | null>(null);

  // Direct DOM/SVG element refs for 60fps attribute updates
  const starsRef = useRef<SVGGElement>(null);
  const cloudsRef = useRef<SVGGElement>(null);
  const bird1Ref = useRef<SVGPathElement>(null);
  const bird2Ref = useRef<SVGPathElement>(null);
  const causticsRef = useRef<SVGGElement>(null);
  const fish1Ref = useRef<SVGGElement>(null);
  const fish2Ref = useRef<SVGGElement>(null);
  const fish3Ref = useRef<SVGGElement>(null);
  const bubble1Ref = useRef<SVGCircleElement>(null);
  const bubble2Ref = useRef<SVGCircleElement>(null);
  const bubble3Ref = useRef<SVGCircleElement>(null);
  const bubble4Ref = useRef<SVGCircleElement>(null);
  const waveRef = useRef<SVGPathElement>(null);
  const lilyRef = useRef<SVGGElement>(null);
  const reed1Ref = useRef<SVGPathElement>(null);
  const reed2Ref = useRef<SVGPathElement>(null);
  const reed3Ref = useRef<SVGPathElement>(null);
  const cattail1Ref = useRef<SVGEllipseElement>(null);
  const cattail2Ref = useRef<SVGEllipseElement>(null);
  const lanternRef = useRef<SVGGElement>(null);
  const basketRef = useRef<SVGGElement>(null);
  const bossGroupRef = useRef<SVGGElement>(null);
  const rippleRef = useRef<SVGEllipseElement>(null);
  const rodMainRef = useRef<SVGPathElement>(null);
  const rodHighlightRef = useRef<SVGPathElement>(null);
  const rodTipRef = useRef<SVGCircleElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const pulseGroupRef = useRef<SVGGElement>(null);
  const pulseOuterRef = useRef<SVGCircleElement>(null);
  const pulseInnerRef = useRef<SVGCircleElement>(null);
  const bobberRef = useRef<SVGGElement>(null);
  const biteAlertRef = useRef<SVGGElement>(null);
  const splashGroupRef = useRef<SVGGElement>(null);
  const flyFishRef = useRef<HTMLDivElement>(null);

  // Trigger parabolic fish-to-basket leap when catching a fish
  useEffect(() => {
    if (phase === 'caught' && caughtFish) {
      flyFishStartRef.current = performance.now();
      flyFishBouncedRef.current = false;
    } else {
      flyFishStartRef.current = null;
      if (flyFishRef.current) {
        flyFishRef.current.style.display = 'none';
      }
    }
  }, [phase, caughtFish, catchCount]);

  // Trigger glowing energy pulse along the fishing line on each correct letter
  useEffect(() => {
    if (pulseTrigger > 0) {
      pulseStartRef.current = performance.now();
    }
  }, [pulseTrigger]);

  // Single 60fps requestAnimationFrame loop manipulating SVG/DOM refs directly (0 React re-renders)
  useEffect(() => {
    let rafId = 0;

    const loop = (now: number) => {
      const tick = now * 0.001;
      const st = stateRef.current;

      // 1. Rod bend, tip & bobber coordinates
      const bend =
        st.phase === 'caught'
          ? -26
          : st.isBossActive
          ? 26 + st.tension * 20 + (st.isFrozen ? 0 : Math.sin(tick * 22) * 5)
          : st.phase === 'reeling'
          ? 16 + st.tension * 24 + Math.sin(tick * 24) * 3.5
          : st.phase === 'biting'
          ? 12 + Math.sin(tick * 16) * 4.5
          : st.phase === 'casting'
          ? -12
          : Math.sin(tick * 2.1) * 2.5;

      const rodTipX = 365 - (st.phase === 'caught' ? 30 : st.tension * 16);
      const rodTipY = 172 + bend;

      const bobberBaseX = st.phase === 'casting' ? 470 : st.isBossActive ? 540 : 565;
      const bobberX =
        bobberBaseX +
        (st.phase === 'reeling' || st.isBossActive
          ? -st.tension * 26 + (st.isFrozen ? 0 : Math.sin(tick * 18) * 4.5)
          : Math.sin(tick * 1.8) * 6);
      const bobberY =
        st.phase === 'caught'
          ? WATER_Y - 28
          : WATER_Y +
            (st.phase === 'biting' || st.isBossActive
              ? 10 + (st.isFrozen ? 0 : Math.sin(tick * 15) * 6.5)
              : st.phase === 'reeling'
              ? 8 + Math.sin(tick * 20) * 5
              : Math.sin(tick * 3.0) * 4);

      const lineMidX = (rodTipX + bobberX) * 0.5;
      const sag = st.phase === 'reeling' || st.phase === 'caught' || st.isBossActive ? 6 : 32;
      const lineMidY = (rodTipY + bobberY) * 0.5 + sag;

      // 2. Sky & ambient elements
      if (starsRef.current) {
        starsRef.current.setAttribute('opacity', String(0.65 + Math.sin(tick * 4) * 0.35));
      }
      if (cloudsRef.current) {
        cloudsRef.current.setAttribute('transform', `translate(${((tick * 6.5) % 160) - 60}, 0)`);
      }

      const bird1X = ((tick * 24) % 920) - 60;
      const bird2X = ((tick * 18 + 340) % 920) - 60;
      if (bird1Ref.current) {
        const b1y = 94 + Math.sin(tick * 4) * 4;
        const b1wing = 86 + Math.sin(tick * 7) * 5;
        bird1Ref.current.setAttribute(
          'd',
          `M ${bird1X} ${b1y} Q ${bird1X + 7} ${b1wing} ${bird1X + 14} 94 Q ${bird1X + 21} ${b1wing} ${bird1X + 28} ${b1y}`
        );
      }
      if (bird2Ref.current) {
        const b2y = 128 + Math.cos(tick * 3.5) * 3;
        const b2wing = 122 + Math.cos(tick * 6) * 4;
        bird2Ref.current.setAttribute(
          'd',
          `M ${bird2X} ${b2y} Q ${bird2X + 5} ${b2wing} ${bird2X + 10} 128 Q ${bird2X + 15} ${b2wing} ${bird2X + 20} ${b2y}`
        );
      }

      // 3. Water caustics, depth fish, bubbles, wave & lily pad
      if (causticsRef.current) {
        causticsRef.current.setAttribute('opacity', String(0.75 + Math.sin(tick * 1.4) * 0.2));
      }
      if (fish1Ref.current) {
        fish1Ref.current.setAttribute('transform', `translate(${290 + ((tick * 30) % 480)}, 340)`);
      }
      if (fish2Ref.current) {
        fish2Ref.current.setAttribute('transform', `translate(${760 - ((tick * 22) % 470)}, 386) scale(-1, 1)`);
      }
      if (fish3Ref.current) {
        fish3Ref.current.setAttribute('transform', `translate(${430 + Math.sin(tick * 0.85) * 160}, 312)`);
      }
      if (bubble1Ref.current) bubble1Ref.current.setAttribute('cy', String(440 - ((tick * 34) % 145)));
      if (bubble2Ref.current) bubble2Ref.current.setAttribute('cy', String(445 - ((tick * 42 + 40) % 145)));
      if (bubble3Ref.current) bubble3Ref.current.setAttribute('cy', String(440 - ((tick * 28 + 80) % 145)));
      if (bubble4Ref.current) bubble4Ref.current.setAttribute('cy', String(445 - ((tick * 36 + 20) % 145)));

      if (waveRef.current) {
        const wx = -60 + ((tick * 22) % 60);
        waveRef.current.setAttribute(
          'd',
          `M ${wx} ${WATER_Y + 5} Q 60 ${WATER_Y - 4} 120 ${WATER_Y + 5} T 240 ${WATER_Y + 5} T 360 ${WATER_Y + 5} T 480 ${WATER_Y + 5} T 600 ${WATER_Y + 5} T 720 ${WATER_Y + 5} T 840 ${WATER_Y + 5}`
        );
      }
      if (lilyRef.current) {
        lilyRef.current.setAttribute('transform', `translate(375, ${WATER_Y + 34 + Math.sin(tick * 2) * 2.5})`);
      }

      // 4. Reeds & hanging lantern
      const reedSway = Math.sin(tick * 2.2) * 6;
      if (reed1Ref.current) {
        reed1Ref.current.setAttribute('d', `M 24 315 Q ${16 + reedSway} 245 ${10 + reedSway * 1.4} 186`);
      }
      if (reed2Ref.current) {
        reed2Ref.current.setAttribute('d', `M 42 320 Q ${38 + reedSway * 0.8} 255 ${34 + reedSway * 1.2} 202`);
      }
      if (reed3Ref.current) {
        reed3Ref.current.setAttribute('d', `M 58 318 Q ${64 + reedSway * 0.7} 262 ${70 + reedSway} 214`);
      }
      if (cattail1Ref.current) {
        const cx1 = 10 + reedSway * 1.4;
        cattail1Ref.current.setAttribute('cx', String(cx1));
        cattail1Ref.current.setAttribute('transform', `rotate(${reedSway * 0.8} ${cx1} 192)`);
      }
      if (cattail2Ref.current) {
        const cx2 = 34 + reedSway * 1.2;
        cattail2Ref.current.setAttribute('cx', String(cx2));
        cattail2Ref.current.setAttribute('transform', `rotate(${reedSway * 0.6} ${cx2} 208)`);
      }
      if (lanternRef.current) {
        lanternRef.current.setAttribute('transform', `translate(254, 218) rotate(${Math.sin(tick * 2.5) * 4})`);
      }

      // 5. Boss bobbing
      if (bossGroupRef.current) {
        const bossBobY = st.isFrozen ? 0 : Math.sin(tick * 5.2) * 5.5;
        bossGroupRef.current.setAttribute('transform', `translate(565, ${264 + bossBobY})`);
      }

      // 6. Ripple, rod, line, bobber, bite alert & splash
      if (rippleRef.current) {
        const rx = 20 + ((tick * 26) % 34);
        const ry = 5.5 + ((tick * 8) % 10);
        const op = Math.max(0, 0.74 - ((tick * 26) % 34) / 46);
        rippleRef.current.setAttribute('cx', String(bobberX));
        rippleRef.current.setAttribute('rx', String(rx));
        rippleRef.current.setAttribute('ry', String(ry));
        rippleRef.current.setAttribute('opacity', String(op));
      }

      const rodCtrlX = (ROD_BASE_X + rodTipX) * 0.52;
      const rodCtrlY = ROD_BASE_Y - 64 + bend * 0.4;
      if (rodMainRef.current) {
        rodMainRef.current.setAttribute('d', `M ${ROD_BASE_X} ${ROD_BASE_Y} Q ${rodCtrlX} ${rodCtrlY} ${rodTipX} ${rodTipY}`);
      }
      if (rodHighlightRef.current) {
        rodHighlightRef.current.setAttribute(
          'd',
          `M ${ROD_BASE_X + 4} ${ROD_BASE_Y - 2} Q ${rodCtrlX} ${rodCtrlY - 2} ${rodTipX} ${rodTipY}`
        );
      }
      if (rodTipRef.current) {
        rodTipRef.current.setAttribute('cx', String(rodTipX));
        rodTipRef.current.setAttribute('cy', String(rodTipY));
      }
      if (lineRef.current) {
        lineRef.current.setAttribute('d', `M ${rodTipX} ${rodTipY} Q ${lineMidX} ${lineMidY} ${bobberX} ${bobberY}`);
      }
      if (bobberRef.current) {
        bobberRef.current.setAttribute('transform', `translate(${bobberX}, ${bobberY})`);
      }
      if (biteAlertRef.current) {
        biteAlertRef.current.setAttribute('transform', `translate(${bobberX + 22}, ${bobberY - 26})`);
      }
      if (splashGroupRef.current) {
        splashGroupRef.current.setAttribute('transform', `translate(${bobberX}, ${WATER_Y})`);
      }

      // 7. Energy pulse traveling down the Bézier line
      if (pulseGroupRef.current) {
        if (pulseStartRef.current !== null) {
          const t = (now - pulseStartRef.current) / 280;
          if (t < 1) {
            const inv = 1 - t;
            const px = inv * inv * rodTipX + 2 * inv * t * lineMidX + t * t * bobberX;
            const py = inv * inv * rodTipY + 2 * inv * t * lineMidY + t * t * bobberY;
            pulseGroupRef.current.style.display = '';
            pulseOuterRef.current?.setAttribute('cx', String(px));
            pulseOuterRef.current?.setAttribute('cy', String(py));
            pulseInnerRef.current?.setAttribute('cx', String(px));
            pulseInnerRef.current?.setAttribute('cy', String(py));
          } else {
            pulseStartRef.current = null;
            pulseGroupRef.current.style.display = 'none';
          }
        } else {
          pulseGroupRef.current.style.display = 'none';
        }
      }

      // 8. Parabolic caught fish arc -> wicker basket (75, 236)
      if (flyFishRef.current) {
        if (flyFishStartRef.current !== null && st.phase === 'caught' && st.hasCaughtFish) {
          const t = Math.min(1, (now - flyFishStartRef.current) / 500);
          const inv = 1 - t;
          const startX = bobberX;
          const startY = WATER_Y;
          const ctrlX = (startX + 75) * 0.5;
          const ctrlY = 76;
          const endX = 75;
          const endY = 236;
          const fx = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
          const fy = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
          const fScale = 1.05 - t * 0.55;
          const fRot = -25 - t * 35;

          flyFishRef.current.style.display = '';
          flyFishRef.current.style.left = `${(fx / 800) * 100}%`;
          flyFishRef.current.style.top = `${(fy / 480) * 100}%`;
          flyFishRef.current.style.transform = `translate(-50%, -50%) scale(${fScale}) rotate(${fRot}deg)`;

          if (t >= 0.92 && !flyFishBouncedRef.current) {
            flyFishBouncedRef.current = true;
            if (basketRef.current) {
              basketRef.current.classList.remove('basket-pop');
              // Trigger reflow so repeated catches replay animation
              void basketRef.current.getBoundingClientRect();
              basketRef.current.classList.add('basket-pop');
              if (basketTimeoutRef.current !== null) {
                window.clearTimeout(basketTimeoutRef.current);
              }
              basketTimeoutRef.current = window.setTimeout(() => {
                basketRef.current?.classList.remove('basket-pop');
              }, 320);
            }
          }
          if (t >= 1) {
            flyFishStartRef.current = null;
            flyFishRef.current.style.display = 'none';
          }
        } else {
          flyFishRef.current.style.display = 'none';
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      if (basketTimeoutRef.current !== null) {
        window.clearTimeout(basketTimeoutRef.current);
      }
    };
  }, []);

  const petMood: PetMood =
    phase === 'caught'
      ? 'excited'
      : phase === 'escaped' || lineFlashError
      ? 'hungry'
      : phase === 'reeling' || phase === 'biting' || isBossActive
      ? 'thinking'
      : 'happy';

  return (
    <div
      className={`full-stage-pond ${isFever ? 'fever' : ''} ${isBossActive ? 'boss-mode' : ''} ${
        screenShake ? 'screen-shake' : ''
      }`}
    >
      {/* Floating Juice Popups */}
      <div className="floating-popups-layer" aria-hidden="true">
        {popups.map((p) => (
          <span key={p.id} className={`float-popup tone-${p.tone}`}>
            {p.text}
          </span>
        ))}
      </div>

      {/* Boss Status Overlay (Lower-Right above water) */}
      {activeBoss && (
        <div className={`boss-hud-overlay full-stage-boss-hud ${isFrozen ? 'frozen' : ''}`}>
          <div className="boss-hud-title">
            <span>{activeBoss.id === 'grammar-kraken' ? '🐙' : '🦈'} {activeBoss.name}</span>
            <span className="boss-hp-hearts">
              {Array.from({ length: activeBoss.maxHp }).map((_, i) => (
                <span key={i} className={i < bossHp ? 'hp-on' : 'hp-off'}>❤️</span>
              ))}
            </span>
          </div>
          <div className="boss-pull-track" title="Áp lực kéo ngược của Boss">
            <div
              className={`boss-pull-fill ${isFrozen ? 'frozen' : ''}`}
              style={{ width: `${Math.min(100, Math.round(bossPullPct))}%` }}
            />
          </div>
          <span className="boss-hud-sub">
            {isFrozen ? `❄️ Đang đóng băng (${freezeSecondsLeft}s)` : 'Hạ Boss thưởng +100 🪙 & Cá Hiếm!'}
          </span>
        </div>
      )}

      {/* Non-blocking Catch Toast */}
      {!activeBoss && phase === 'caught' && caughtFish && (
        <div className={`catch-toast full-stage-toast rarity-${caughtFish.rarity}`} role="status">
          <div className="catch-toast-fish">
            <ChibiFishSvg speciesId={caughtFish.id} size={48} />
          </div>
          <div className="catch-toast-info">
            <span className={`rarity-chip ${caughtFish.rarity}`}>{caughtFish.rarityLabel}</span>
            <strong>{caughtFish.name}</strong>
            <span className="catch-toast-word">+{caughtFish.bonusCoins + 10} 🪙 • {caughtWord}</span>
          </div>
          <button
            type="button"
            className="btn-toast-audio"
            onClick={() => speakEnglish(caughtWord)}
            title="Nghe lại từ vựng"
          >
            <Volume2 size={15} />
          </button>
        </div>
      )}

      {/* Flying Caught Chibi Fish arcing from bobber -> wicker basket in 0.5s (DOM-ref animated) */}
      <div
        ref={flyFishRef}
        className="flying-fish-arc"
        style={{ display: 'none' }}
        aria-hidden="true"
      >
        {caughtFish && <ChibiFishSvg speciesId={caughtFish.id} size={64} />}
      </div>

      {/* Chibi Pet sitting on left pier with lively breathing & sweat drop on miss */}
      <div
        className={`stage-pet-layer ${
          phase === 'reeling' || isBossActive ? 'pulling' : phase === 'biting' ? 'alert' : 'breathing'
        }`}
      >
        {(phase === 'escaped' || lineFlashError) && (
          <span className="pet-sweat-drop" aria-hidden="true">💧</span>
        )}
        <ChibiPet petType={pet.petType} mood={petMood} equippedHat={pet.equippedHat} size={112} />
      </div>

      {/* Main 4-Layer Cozy Chibi 2D Full-Stage SVG World */}
      <svg
        viewBox="0 0 800 480"
        preserveAspectRatio="xMidYMid slice"
        className="pond-svg"
        role="img"
        aria-label="Thế giới hồ câu cá Chibi"
      >
        <defs>
          <linearGradient id="skyFull" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBossActive ? '#1E1B4B' : isFever ? '#FB923C' : '#7DD3FC'} />
            <stop offset="52%" stopColor={isBossActive ? '#5B21B6' : isFever ? '#F472B6' : '#DBEAFE'} />
            <stop offset="100%" stopColor={isBossActive ? '#A855F7' : isFever ? '#FEF08A' : '#F0F9FF'} />
          </linearGradient>

          <radialGradient id="sunOrbFull" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor={isFever ? '#FEF08A' : '#FDE047'} />
            <stop offset="100%" stopColor={isFever ? '#FB923C' : '#F59E0B'} stopOpacity="0.92" />
          </radialGradient>

          <radialGradient id="sunHaloFull" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isFever ? '#FDBA74' : '#FEF08A'} stopOpacity="0.58" />
            <stop offset="100%" stopColor={isFever ? '#F472B6' : '#FEF08A'} stopOpacity="0" />
          </radialGradient>

          <linearGradient id="skySunbeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity={isBossActive ? '0.08' : '0.28'} />
            <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="waterFull" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBossActive ? '#6366F1' : isFever ? '#FB7185' : '#67E8F9'} />
            <stop offset="28%" stopColor={isBossActive ? '#4338CA' : isFever ? '#C084FC' : '#38BDF8'} />
            <stop offset="72%" stopColor={isBossActive ? '#312E81' : isFever ? '#6D28D9' : '#0284C7'} />
            <stop offset="100%" stopColor={isBossActive ? '#1E1B4B' : isFever ? '#4C1D95' : '#075985'} />
          </linearGradient>

          <linearGradient id="causticBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isBossActive ? '0.14' : '0.3'} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="woodDeck" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="55%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          <linearGradient id="woodPost" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#78350F" />
            <stop offset="50%" stopColor="#A16207" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>

          <radialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE047" stopOpacity={isFever || isBossActive ? '0.95' : '0.45'} />
            <stop offset="50%" stopColor="#FB923C" stopOpacity={isFever || isBossActive ? '0.48' : '0.15'} />
            <stop offset="100%" stopColor="#FB923C" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="bobberRedFull" cx="35%" cy="28%" r="65%">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="45%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </radialGradient>
          <radialGradient id="bobberWhiteFull" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </radialGradient>

          <linearGradient id="fgGrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBossActive ? '#6366F1' : isFever ? '#F59E0B' : '#4ADE80'} />
            <stop offset="100%" stopColor={isBossActive ? '#1E1B4B' : isFever ? '#92400E' : '#15803D'} />
          </linearGradient>

          <radialGradient id="krakenFull" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#E9D5FF" />
            <stop offset="50%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#581C87" />
          </radialGradient>
          <radialGradient id="sharkFull" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="50%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </radialGradient>
        </defs>

        {/* ================= LAYER 1: BACKGROUND SKY, SUNBEAMS, BIRDS, HILLS ================= */}
        <rect x="0" y="0" width="800" height={WATER_Y + 14} fill="url(#skyFull)" />

        {/* Diagonal Sky Sunbeams */}
        <polygon points="160,0 260,0 130,280 10,280" fill="url(#skySunbeam)" />
        <polygon points="310,0 390,0 270,280 180,280" fill="url(#skySunbeam)" />

        {/* Sun / Sunset Orb */}
        <circle cx={isFever ? 210 : 185} cy={isFever ? 168 : 96} r={isFever ? 86 : 64} fill="url(#sunHaloFull)" />
        <circle cx={isFever ? 210 : 185} cy={isFever ? 168 : 96} r={isFever ? 40 : 28} fill="url(#sunOrbFull)" />

        {/* Twinkling Stars in Fever / Boss Mode */}
        {(isFever || isBossActive) && (
          <g ref={starsRef} fill="#FFFBEB" opacity="0.8">
            <text x="90" y="75" fontSize="16">✨</text>
            <text x="315" y="65" fontSize="14">⭐</text>
            <text x="450" y="92" fontSize="15">✨</text>
          </g>
        )}

        {/* Drifting Fluffy Clouds */}
        <g ref={cloudsRef} opacity={isBossActive ? 0.25 : isFever ? 0.65 : 0.9} transform="translate(0, 0)">
          <path d="M 88 128 C 88 116 102 109 114 113 C 122 100 146 100 154 113 C 168 111 178 119 175 128 Z" fill="#FFFFFF" />
          <path d="M 320 96 C 320 86 332 80 342 83 C 349 72 368 72 374 83 C 386 82 394 88 392 96 Z" fill="#FFFFFF" opacity="0.82" />
        </g>

        {/* 2 Gentle Gliding Silhouette Birds */}
        <g fill="none" stroke={isBossActive ? '#E9D5FF' : '#475569'} strokeWidth="2.2" strokeLinecap="round" opacity="0.5">
          <path ref={bird1Ref} d="M 100 94 Q 107 86 114 94 Q 121 86 128 94" />
          <path ref={bird2Ref} d="M 340 128 Q 345 122 350 128 Q 355 122 360 128" />
        </g>

        {/* Distant Misty Mountain Range */}
        <path
          d="M 0 278 C 110 185 210 212 315 256 C 425 190 545 178 660 232 C 725 206 765 215 800 234 L 800 282 L 0 282 Z"
          fill={isBossActive ? '#4C1D95' : isFever ? '#F472B6' : '#BAE6FD'}
          opacity="0.45"
        />

        {/* Mid-ground Rolling Pastel Hills */}
        <path
          d="M 0 280 C 120 226 235 246 348 274 C 480 232 610 238 800 272 L 800 286 L 0 286 Z"
          fill={isBossActive ? '#4338CA' : isFever ? '#C084FC' : '#A7F3D0'}
          opacity="0.7"
        />

        {/* ================= LAYER 2: DEEP LAKE, CAUSTICS, SWAYING REEDS & CHIBI PIER ================= */}
        <rect x="0" y={WATER_Y} width="800" height={480 - WATER_Y} fill="url(#waterFull)" />

        {/* Underwater Caustics / Sunbeams */}
        <g ref={causticsRef} opacity="0.75">
          <polygon points="360,278 415,278 345,465 280,465" fill="url(#causticBeam)" />
          <polygon points="515,278 580,278 495,465 425,465" fill="url(#causticBeam)" />
          <polygon points="660,278 715,278 640,465 585,465" fill="url(#causticBeam)" />
        </g>

        {/* 3 Depth Fish Silhouettes */}
        <g fill={isFever || isBossActive ? '#1E1B4B' : '#075985'} opacity="0.22">
          <g ref={fish1Ref} transform="translate(320, 340)">
            <path d="M -16 0 C -9 -9 9 -9 17 0 C 9 9 -9 9 -16 0 Z M -15 0 L -26 -7 C -23 0 -23 0 -26 7 Z" />
          </g>
          <g ref={fish2Ref} transform="translate(680, 386) scale(-1, 1)">
            <path d="M -20 0 C -11 -10 11 -10 21 0 C 11 10 -11 10 -20 0 Z M -18 0 L -31 -8 C -27 0 -27 0 -31 8 Z" />
          </g>
          <g ref={fish3Ref} transform="translate(430, 312)">
            <path d="M -12 0 C -7 -6 7 -6 13 0 C 7 6 -7 6 -12 0 Z M -11 0 L -19 -5 L -19 5 Z" />
          </g>
        </g>

        {/* Rising Underwater Bubbles */}
        <g fill="#FFFFFF" opacity="0.42">
          <circle ref={bubble1Ref} cx="425" cy="400" r="4" />
          <circle ref={bubble2Ref} cx="555" cy="360" r="3.2" />
          <circle ref={bubble3Ref} cx="655" cy="380" r="4.5" />
          <circle ref={bubble4Ref} cx="725" cy="420" r="3" />
        </g>

        {/* Soft Counter-moving Wave Highlight */}
        <path
          ref={waveRef}
          d={`M -30 ${WATER_Y + 5} Q 60 ${WATER_Y - 4} 120 ${WATER_Y + 5} T 240 ${WATER_Y + 5} T 360 ${WATER_Y + 5} T 480 ${WATER_Y + 5} T 600 ${WATER_Y + 5} T 720 ${WATER_Y + 5} T 840 ${WATER_Y + 5}`}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          opacity="0.45"
        />

        {/* Organic Lily Pad + Pink Lotus */}
        <g ref={lilyRef} transform={`translate(375, ${WATER_Y + 34})`}>
          <path d="M -26 0 C -26 -10 10 -12 24 -3 L 6 0 L 23 6 C 10 12 -26 10 -26 0 Z" fill="#34D399" stroke="#047857" strokeWidth="2.2" />
          <path d="M -12 -3 C -15 -13 -5 -16 -2 -7 C 0 -16 10 -13 7 -3 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.6" />
          <circle cx="-2" cy="-6" r="2.5" fill="#FEF08A" />
        </g>

        {/* Swaying Reeds & Cattails on Left Bank */}
        <g stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path ref={reed1Ref} d="M 24 315 Q 16 245 10 186" />
          <path ref={reed2Ref} d="M 42 320 Q 38 255 34 202" />
          <path ref={reed3Ref} d="M 58 318 Q 64 262 70 214" />
        </g>
        <g fill="#78350F">
          <ellipse ref={cattail1Ref} cx="10" cy="192" rx="4.5" ry="12" />
          <ellipse ref={cattail2Ref} cx="34" cy="208" rx="4" ry="10" />
        </g>

        {/* Upgraded Chibi Wooden Pier + Rope Bollard + Glowing Hanging Lantern */}
        <g>
          {/* Shaded wooden pilings */}
          <path d="M 48 265 L 64 265 L 66 375 C 66 380 46 380 46 375 Z" fill="url(#woodPost)" />
          <path d="M 192 265 L 208 265 L 210 375 C 210 380 190 380 190 375 Z" fill="url(#woodPost)" />

          {/* Tall Timber Bollard with Rope + Lantern Arm */}
          <path d="M 214 196 C 214 190 232 190 232 196 L 234 375 C 234 380 212 380 212 375 Z" fill="url(#woodPost)" stroke="#451A03" strokeWidth="2.2" />
          {/* Wrapped Rope around Bollard */}
          <path d="M 213 242 Q 223 246 233 242 M 213 248 Q 223 252 233 248 M 213 254 Q 223 258 233 254" fill="none" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />

          {/* Hanging Paper Lantern on Pier Post */}
          <path d="M 226 204 L 254 204 L 254 218" fill="none" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="254" cy="232" r={isFever || isBossActive ? 42 : 24} fill="url(#lanternGlow)" />
          <g ref={lanternRef} transform="translate(254, 218)">
            <rect x="-9" y="2" width="18" height="22" rx="8" fill={isFever || isBossActive ? '#FB923C' : '#FDE68A'} stroke="#92400E" strokeWidth="2.2" />
            <line x1="-6" y1="2" x2="6" y2="2" stroke="#78350F" strokeWidth="3" />
            <line x1="-6" y1="24" x2="6" y2="24" stroke="#78350F" strokeWidth="3" />
            <circle cx="0" cy="13" r="4" fill="#FFFBEB" opacity={isFever ? '0.95' : '0.6'} />
          </g>

          {/* Rounded Wooden Pier Deck */}
          <path
            d="M -6 254 L 232 254 C 242 254 246 263 244 272 C 242 278 236 280 228 280 L -6 280 Z"
            fill="url(#woodDeck)"
            stroke="#78350F"
            strokeWidth="3"
          />
          <path d="M 54 255 L 54 279 M 112 255 L 112 279 M 170 255 L 170 279" stroke="#78350F" strokeWidth="2" opacity="0.7" />
          <path d="M 14 263 Q 32 260 48 264 M 64 270 Q 86 267 104 271 M 122 262 Q 144 260 162 263" fill="none" stroke="#FEF3C7" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />

          {/* Woven Wicker Fish Basket */}
          <g transform="translate(54, 220)">
            <g ref={basketRef}>
              <path d="M 4 10 C 4 6 38 6 38 10 L 42 32 C 42 38 0 38 0 32 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="2.5" />
              <path d="M 3 17 Q 21 21 39 17 M 2 25 Q 21 29 40 25" fill="none" stroke="#D97706" strokeWidth="1.8" />
              <text x="21" y="31" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#78350F">
                🐟{catchCount}
              </text>
            </g>
          </g>
        </g>

        {/* ================= LAYER 3: SEA BOSS, FISHING ROD, LINE PULSE & BOBBER ================= */}
        {activeBoss && (
          <g ref={bossGroupRef} transform="translate(565, 264)">
            <ellipse cx="0" cy="24" rx="76" ry="14" fill="none" stroke={isFrozen ? '#BAE6FD' : '#F472B6'} strokeWidth="3.5" opacity="0.82" />
            {activeBoss.id === 'grammar-kraken' ? (
              <g>
                <path d="M -46 16 C -68 4 -68 -10 -50 -15 C -42 -17 -40 -4 -46 4" fill="none" stroke="#7E22CE" strokeWidth="11" strokeLinecap="round" />
                <path d="M 46 16 C 68 4 68 -10 50 -15 C 42 -17 40 -4 46 4" fill="none" stroke="#7E22CE" strokeWidth="11" strokeLinecap="round" />
                <path d="M -44 -4 C -44 -38 -24 -48 0 -48 C 24 -48 44 -38 44 -4 C 44 24 25 32 0 32 C -25 32 -44 24 -44 -4 Z" fill="url(#krakenFull)" stroke="#3B0764" strokeWidth="4" />
                <path d="M -18 -44 L -23 -62 L -6 -51 L 0 -66 L 6 -51 L 23 -62 L 18 -44 Z" fill="#FDE047" stroke="#854D0E" strokeWidth="2.8" strokeLinejoin="round" />
                <circle cx="-16" cy="-8" r="7.5" fill="#FEF08A" stroke="#3B0764" strokeWidth="2.4" />
                <circle cx="-16" cy="-8" r="3.4" fill="#1E1B4B" />
                <circle cx="-18" cy="-10" r="1.4" fill="#FFF" />
                <circle cx="16" cy="-8" r="7.5" fill="#FEF08A" stroke="#3B0764" strokeWidth="2.4" />
                <circle cx="16" cy="-8" r="3.4" fill="#1E1B4B" />
                <circle cx="14" cy="-10" r="1.4" fill="#FFF" />
                <path d="M -26 -19 L -7 -13 M 26 -19 L 7 -13" stroke="#3B0764" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M -13 10 Q 0 2 13 10" fill="none" stroke="#3B0764" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <path d="M -10 -42 C -2 -68 12 -72 24 -40 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="3.4" strokeLinejoin="round" />
                <path d="M -54 -2 C -54 -36 -26 -46 0 -46 C 28 -46 54 -36 54 -2 C 54 25 30 32 0 32 C -30 32 -54 25 -54 -2 Z" fill="url(#sharkFull)" stroke="#0C4A6E" strokeWidth="4" />
                <path d="M -40 8 C -20 27 20 27 40 8 C 22 14 -22 14 -40 8 Z" fill="#F0F9FF" />
                <circle cx="-18" cy="-12" r="7" fill="#1E293B" />
                <circle cx="-20" cy="-14" r="2.3" fill="#FFF" />
                <circle cx="18" cy="-12" r="7" fill="#1E293B" />
                <circle cx="16" cy="-14" r="2.3" fill="#FFF" />
                <path d="M -24 6 L -14 14 L -4 6 L 6 14 L 16 6 L 24 12" fill="none" stroke="#0C4A6E" strokeWidth="3.2" strokeLinejoin="round" />
              </g>
            )}
            {isFrozen && (
              <path d="M -58 -54 C -58 -60 58 -60 58 -54 L 58 26 C 58 32 -58 32 -58 26 Z" fill="#BAE6FD" opacity="0.38" stroke="#E0F2FE" strokeWidth="3" />
            )}
          </g>
        )}

        {/* Water Ripples around Bobber */}
        <ellipse
          ref={rippleRef}
          cx="565"
          cy={WATER_Y + 5}
          rx="26"
          ry="8"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          opacity="0.5"
        />

        {/* Curved Wooden Fishing Rod */}
        <path
          ref={rodMainRef}
          d={`M ${ROD_BASE_X} ${ROD_BASE_Y} Q 286 184 365 172`}
          fill="none"
          stroke="#78350F"
          strokeWidth="5.6"
          strokeLinecap="round"
        />
        <path
          ref={rodHighlightRef}
          d={`M ${ROD_BASE_X + 4} ${ROD_BASE_Y - 2} Q 286 182 365 172`}
          fill="none"
          stroke="#FDE68A"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.55"
        />
        <circle ref={rodTipRef} cx="365" cy="172" r="4" fill="#FDE047" stroke="#92400E" strokeWidth="1.3" />

        {/* rAF-Synced Quadratic Bézier Fishing Line */}
        <path
          ref={lineRef}
          d={`M 365 172 Q 465 250 565 ${WATER_Y}`}
          fill="none"
          stroke={lineFlashError ? '#EF4444' : isFrozen ? '#93C5FD' : phase === 'reeling' || isBossActive ? '#FEF08A' : '#FFFFFF'}
          strokeWidth={lineFlashError ? 3.5 : isBossActive ? 3 : 2.4}
          strokeDasharray={lineFlashError ? '5 4' : undefined}
          opacity="0.96"
        />

        {/* Glowing Energy Pulse Orb traveling along Fishing Line on each correct letter */}
        <g ref={pulseGroupRef} style={{ display: 'none' }}>
          <circle ref={pulseOuterRef} cx="365" cy="172" r="10" fill={isFever ? '#FDE047' : '#34D399'} opacity="0.4" />
          <circle ref={pulseInnerRef} cx="365" cy="172" r="5" fill="#FFFFFF" stroke={isFever ? '#F59E0B' : '#10B981'} strokeWidth="2" />
        </g>

        {/* 3D Glossy Bobber */}
        <g ref={bobberRef} transform={`translate(565, ${WATER_Y})`}>
          <circle cx="0" cy="0" r="10" fill="url(#bobberWhiteFull)" stroke="#1E293B" strokeWidth="2.3" />
          <path d="M -10 0 A 10 10 0 0 1 10 0 Z" fill="url(#bobberRedFull)" stroke="#1E293B" strokeWidth="2.1" />
          <ellipse cx="-3.5" cy="-4" rx="3" ry="1.6" fill="#FFFFFF" opacity="0.72" transform="rotate(-20 -3.5 -4)" />
          <line x1="0" y1="-10" x2="0" y2="-18" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Bite Alert "!" */}
        {(phase === 'biting' || phase === 'reeling') && !isBossActive && (
          <g ref={biteAlertRef} transform={`translate(587, ${WATER_Y - 26})`}>
            <circle cx="0" cy="0" r="13.5" fill="#FEF08A" stroke="#D97706" strokeWidth="2.6" />
            <text x="0" y="5" textAnchor="middle" fontSize="16" fontWeight="900" fill="#B45309">!</text>
          </g>
        )}

        {/* Parabolic Splash on Catch */}
        {phase === 'caught' && (
          <g ref={splashGroupRef} transform={`translate(565, ${WATER_Y})`}>
            <g fill="#E0F2FE">
              <circle cx="-28" cy="-14" r="5" />
              <circle cx="26" cy="-18" r="5.5" />
              <circle cx="-12" cy="-30" r="4" />
              <circle cx="14" cy="-34" r="4.5" />
            </g>
            <text x="0" y="-42" textAnchor="middle" fontSize="24">💦✨</text>
          </g>
        )}

        {/* ================= LAYER 4: FOREGROUND GRASS, PEBBLES & WILDFLOWERS ================= */}
        <path
          d="M 0 444 C 95 424 190 450 295 436 C 415 420 530 448 650 434 C 720 426 765 436 800 428 L 800 480 L 0 480 Z"
          fill="url(#fgGrass)"
        />
        {/* Smooth River Pebbles */}
        <g opacity="0.88">
          <ellipse cx="64" cy="462" rx="18" ry="8" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <ellipse cx="92" cy="466" rx="11" ry="5.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
          <ellipse cx="718" cy="458" rx="20" ry="9" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <ellipse cx="748" cy="464" rx="12" ry="6" fill="#94A3B8" stroke="#475569" strokeWidth="1.4" />
        </g>
        {/* Tiny Pastel Wildflowers */}
        <g>
          <circle cx="148" cy="448" r="4.5" fill="#FBCFE8" />
          <circle cx="148" cy="448" r="2" fill="#FDE047" />
          <circle cx="242" cy="454" r="4" fill="#FEF08A" />
          <circle cx="242" cy="454" r="1.8" fill="#FB923C" />
          <circle cx="646" cy="448" r="4.5" fill="#FFFFFF" />
          <circle cx="646" cy="448" r="2" fill="#FDE047" />
        </g>
      </svg>

      {/* Full-Stage Floating UI Overlays (HUD + Prompt/Letter Tiles + Bottom Skill Dock) */}
      {children}
    </div>
  );
};
