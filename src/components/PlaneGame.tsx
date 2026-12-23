import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PetState, SrsMap, VocabItem } from '../types';
import { ChibiPet } from './ChibiPet';
import {
  isSfxMuted,
  playMusicalKey,
  playSound,
  setSfxMuted,
  speakEnglish,
  subscribeMute,
} from '../utils/sound';
import { calculateSessionSnacks, isDueForReview } from '../utils/storage';

interface PlaneGameProps {
  vocabPool: VocabItem[];
  pet: PetState;
  srs: SrsMap;
  onAnswerResult: (itemId: string, isCorrect: boolean, bonusCoins?: number) => void;
  onSessionComplete: (correct: number, total: number) => void;
  onExit: () => void;
}

function splitDisplayByTypedCount(
  displayWord: string,
  typedCount: number
): { typed: string; remaining: string } {
  let lettersSeen = 0;
  let splitIdx = 0;
  for (let i = 0; i < displayWord.length; i++) {
    if (lettersSeen >= typedCount) break;
    if (/[a-zA-Z]/.test(displayWord[i])) {
      lettersSeen += 1;
    }
    splitIdx = i + 1;
  }
  return {
    typed: displayWord.slice(0, splitIdx),
    remaining: displayWord.slice(splitIdx),
  };
}

type EnemyKind = 'candy' | 'ufo' | 'pirate';

interface Enemy {
  uid: number;
  vocabId: string;
  word: string; // clean lowercase target (spaces stripped for smooth typing)
  displayWord: string;
  meaning: string;
  typedCount: number;
  x: number;
  y: number;
  vy: number;
  kind: EnemyKind;
  wobblePhase: number;
  hitFlash: number;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number; // 1 -> 0
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
}

interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface BgCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  layer: 0 | 1;
}

const LOGICAL_W = 800;
const LOGICAL_H = 520;
const TARGET_KILLS = 18;

export const PlaneGame: React.FC<PlaneGameProps> = ({
  vocabPool,
  pet,
  srs,
  onAnswerResult,
  onSessionComplete,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const srsRef = useRef<SrsMap>(srs);

  const [hearts, setHearts] = useState(3);
  const [kills, setKills] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wave, setWave] = useState(1);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [dueCleared, setDueCleared] = useState(0);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);
  const [muted, setMuted] = useState(() => isSfxMuted());

  useEffect(() => {
    srsRef.current = srs;
  }, [srs]);

  useEffect(() => {
    return subscribeMute(setMuted);
  }, []);
  const [lockedPreview, setLockedPreview] = useState<{
    displayWord: string;
    typedCount: number;
    meaning: string;
  } | null>(null);
  const [mobileInputVal, setMobileInputVal] = useState('');

  // Clean vocabulary list (keep original spaces in displayWord while allowing smooth space-free typing)
  const wordBank = useMemo(() => {
    const cleaned = vocabPool
      .map((v) => ({
        id: v.id,
        raw: v.word.trim(),
        clean: v.word.toLowerCase().replace(/[^a-z]/g, ''),
        meaning: v.meaning.replace(/\([^)]*\)/g, '').trim(),
      }))
      .filter((v) => v.clean.length >= 3 && v.clean.length <= 20);
    return cleaned.length > 0
      ? cleaned
      : [{ id: 'fallback-1', raw: 'office', clean: 'office', meaning: 'văn phòng' }];
  }, [vocabPool]);

  // Mutable 60fps simulation state (kept in ref so React never re-renders 60 times/sec)
  const simRef = useRef({
    enemies: [] as Enemy[],
    lasers: [] as LaserBeam[],
    particles: [] as Particle[],
    floats: [] as FloatingScore[],
    clouds: Array.from({ length: 10 }, (_, i): BgCloud => ({
      x: Math.random() * LOGICAL_W,
      y: (i / 10) * LOGICAL_H,
      scale: 0.65 + (i % 3) * 0.35,
      speed: i % 2 === 0 ? 22 : 44,
      layer: (i % 2) as 0 | 1,
    })),
    stars: Array.from({ length: 34 }, () => ({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      r: 1 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    })),
    lockedUid: null as number | null,
    nextUid: 1,
    spawnTimer: 0.4,
    wordCursor: 0,
    shipAngle: 0,
    shakeTime: 0,
    hearts: 3,
    kills: 0,
    missed: 0,
    dueCleared: 0,
    combo: 0,
    wave: 1,
    coins: 0,
    xp: 0,
    paused: false,
    finished: false,
  });

  const syncLockedPreview = useCallback(() => {
    const s = simRef.current;
    const target = s.enemies.find((e) => e.uid === s.lockedUid);
    if (target) {
      setLockedPreview({
        displayWord: target.displayWord,
        typedCount: target.typedCount,
        meaning: target.meaning,
      });
    } else {
      setLockedPreview(null);
    }
  }, []);

  const spawnEnemy = useCallback(() => {
    const s = simRef.current;
    if (s.enemies.length >= 5) return;

    // Avoid duplicate starting letters on screen so target locking is always unambiguous
    const activeFirstChars = new Set(s.enemies.map((e) => e.word[0]));
    let picked = wordBank[s.wordCursor % wordBank.length];
    for (let tries = 0; tries < wordBank.length; tries++) {
      const cand = wordBank[(s.wordCursor + tries) % wordBank.length];
      if (!activeFirstChars.has(cand.clean[0])) {
        picked = cand;
        s.wordCursor = (s.wordCursor + tries + 1) % wordBank.length;
        break;
      }
    }

    const kinds: EnemyKind[] = ['candy', 'ufo', 'pirate'];
    const kind = kinds[s.nextUid % kinds.length];
    const margin = 96;
    const x = margin + Math.random() * (LOGICAL_W - margin * 2);
    const baseSpeed = 24 + (s.wave - 1) * 7 + Math.random() * 8;

    s.enemies.push({
      uid: s.nextUid++,
      vocabId: picked.id,
      word: picked.clean,
      displayWord: picked.raw,
      meaning: picked.meaning,
      typedCount: 0,
      x,
      y: -36,
      vy: baseSpeed,
      kind,
      wobblePhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
    });
  }, [wordBank]);

  const spawnExplosion = (x: number, y: number, count: number, palette: string[]) => {
    const s = simRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 190;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 1,
      });
    }
  };

  const handleTypedChar = useCallback(
    (rawChar: string) => {
      const s = simRef.current;
      if (s.paused || s.finished) return;
      const ch = rawChar.toLowerCase();
      if (!/^[a-z]$/.test(ch)) return;

      const shipX = LOGICAL_W * 0.5;
      const shipY = LOGICAL_H - 104;

      let target = s.enemies.find((e) => e.uid === s.lockedUid);

      // Auto Target Lock: pick the lowest enemy whose first letter matches
      if (!target) {
        const candidates = s.enemies
          .filter((e) => e.word[0] === ch)
          .sort((a, b) => b.y - a.y);
        if (candidates.length > 0) {
          target = candidates[0];
          s.lockedUid = target.uid;
        }
      }

      if (!target) {
        playMusicalKey(0, false);
        return;
      }

      const expected = target.word[target.typedCount];
      if (ch === expected) {
        playMusicalKey(target.typedCount, true);
        target.typedCount += 1;
        target.hitFlash = 1;
        target.y = Math.max(24, target.y - 11); // Gentle knockback!

        // Aim Chibi ship toward enemy & fire glowing laser
        s.shipAngle = Math.atan2(target.x - shipX, shipY - target.y);
        s.lasers.push({
          x1: shipX,
          y1: shipY - 22,
          x2: target.x,
          y2: target.y,
          life: 1,
          color: s.combo >= 5 ? '#FDE047' : '#38BDF8',
        });

        // Spark particles on hit
        spawnExplosion(target.x, target.y, 6, ['#FEF08A', '#38BDF8', '#FFFFFF']);

        // Word completely destroyed!
        if (target.typedCount >= target.word.length) {
          spawnExplosion(target.x, target.y, 24, ['#FF7AA2', '#FDE047', '#38BDF8', '#A78BFA', '#34D399']);
          s.shakeTime = 0.24;
          s.combo += 1;
          s.kills += 1;
          const nextWave = Math.min(4, 1 + Math.floor(s.kills / 5));
          s.wave = nextWave;

          const bonus = s.combo >= 4 ? 8 : 3;
          s.coins += 10 + bonus;
          s.xp += 12;
          if (isDueForReview(srsRef.current[target.vocabId])) {
            s.dueCleared += 1;
          }
          s.floats.push({
            x: target.x,
            y: target.y - 10,
            text: s.combo >= 4 ? `💥 CRIT! +${10 + bonus} 🪙` : `+${10 + bonus} 🪙`,
            color: s.combo >= 4 ? '#FDE047' : '#6EE7B7',
            life: 1,
          });

          speakEnglish(target.displayWord);
          onAnswerResult(target.vocabId, true, bonus);

          s.enemies = s.enemies.filter((e) => e.uid !== target!.uid);
          s.lockedUid = null;

          setKills(s.kills);
          setCombo(s.combo);
          setWave(s.wave);

          if (s.kills >= TARGET_KILLS) {
            s.finished = true;
            setSessionCoins(s.coins);
            setSessionXp(s.xp);
            setMissedCount(s.missed);
            setDueCleared(s.dueCleared);
            setWon(true);
            setFinished(true);
            onSessionComplete(s.kills, TARGET_KILLS);
            playSound('levelup');
            confetti({ particleCount: 90, spread: 75, origin: { y: 0.55 } });
          } else {
            playSound(s.combo >= 3 ? 'combo' : 'correct');
          }
        }
        syncLockedPreview();
      } else {
        // Mismatched letter on locked target
        playMusicalKey(0, false);
        s.combo = 0;
        setCombo(0);
      }
    },
    [onAnswerResult, onSessionComplete, syncLockedPreview]
  );

  // Keyboard listener (Tab/Esc cancels Target Lock; a-z fires directly!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (s.finished) return;
      if (e.key === 'Tab' || e.key === 'Escape') {
        e.preventDefault();
        if (s.lockedUid !== null) {
          s.lockedUid = null;
          playSound('pop');
          syncLockedPreview();
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // If hidden input is NOT focused, handle typing globally
      if (document.activeElement !== inputRef.current && /^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleTypedChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTypedChar, syncLockedPreview]);

  // Main 60fps HTML5 Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;

    let lastTime = performance.now();
    let rafId = 0;

    const drawEnemySprite = (e: Enemy, nowSec: number) => {
      ctx.save();
      ctx.translate(e.x, e.y);

      const isLocked = simRef.current.lockedUid === e.uid;

      // Pulsing golden targeting reticle when locked
      if (isLocked) {
        ctx.save();
        ctx.rotate(nowSec * 2.4);
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 34 + Math.sin(nowSec * 8) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (e.kind === 'candy') {
        // Pastel Candy Meteor
        const grad = ctx.createRadialGradient(-6, -8, 4, 0, 0, 24);
        grad.addColorStop(0, e.hitFlash > 0.2 ? '#FFFFFF' : '#FBCFE8');
        grad.addColorStop(0.6, '#F472B6');
        grad.addColorStop(1, '#BE185D');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#831843';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Cute swirl + eyes
        ctx.fillStyle = '#1E1B2E';
        ctx.beginPath();
        ctx.arc(-7, -2, 3, 0, Math.PI * 2);
        ctx.arc(7, -2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-8, -3, 1.1, 0, Math.PI * 2);
        ctx.arc(6, -3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'ufo') {
        // Chibi Cat UFO
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        ctx.arc(0, -6, 14, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#0369A1';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Saucer body
        const uGrad = ctx.createLinearGradient(0, -4, 0, 12);
        uGrad.addColorStop(0, e.hitFlash > 0.2 ? '#FFFFFF' : '#DDD6FE');
        uGrad.addColorStop(1, '#7C3AED');
        ctx.fillStyle = uGrad;
        ctx.beginPath();
        ctx.ellipse(0, 4, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4C1D95';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Lights
        ctx.fillStyle = '#FDE047';
        [-14, 0, 14].forEach((lx) => {
          ctx.beginPath();
          ctx.arc(lx, 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Chibi Sky Pirate Ship
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.quadraticCurveTo(16, -12, 12, 2);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Hull
        ctx.fillStyle = e.hitFlash > 0.2 ? '#FFFFFF' : '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(-22, 2);
        ctx.lineTo(22, 2);
        ctx.quadraticCurveTo(16, 18, 0, 18);
        ctx.quadraticCurveTo(-16, 18, -22, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Word Pill Badge below enemy (preserves spaces in multi-word phrases)
      const { typed, remaining } = splitDisplayByTypedCount(e.displayWord, e.typedCount);
      ctx.font = '800 16px Nunito, sans-serif';
      const fullW = Math.max(76, ctx.measureText(e.displayWord).width + 26);

      ctx.fillStyle = isLocked ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.roundRect(-fullW / 2, 24, fullW, 28, 12);
      ctx.fill();
      ctx.strokeStyle = isLocked ? '#FDE047' : '#94A3B8';
      ctx.lineWidth = isLocked ? 2.5 : 1.5;
      ctx.stroke();

      // Draw typed (glowing green/gold) + remaining letters
      const startTextX = -ctx.measureText(e.displayWord).width / 2;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (typed) {
        ctx.fillStyle = '#34D399';
        ctx.fillText(typed, startTextX, 38);
      }
      ctx.fillStyle = isLocked ? '#FEF08A' : '#0F172A';
      ctx.fillText(remaining, startTextX + ctx.measureText(typed).width, 38);

      // Subtle Vietnamese meaning tag underneath
      ctx.font = '700 11px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      const shortMeaning = e.meaning.length > 26 ? `${e.meaning.slice(0, 25)}…` : e.meaning;
      ctx.fillText(shortMeaning, 0, 62);

      ctx.restore();
    };

    const drawChibiShip = (angle: number, nowSec: number) => {
      ctx.save();
      ctx.translate(LOGICAL_W * 0.5, LOGICAL_H - 102);
      ctx.rotate(angle * 0.35);

      // Thruster flame
      const flameH = 14 + Math.sin(nowSec * 36) * 5;
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.moveTo(-8, 18);
      ctx.lineTo(0, 18 + flameH);
      ctx.lineTo(8, 18);
      ctx.closePath();
      ctx.fill();

      // Pastel wings
      ctx.fillStyle = '#FF7AA2';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(30, 14);
      ctx.lineTo(12, 18);
      ctx.lineTo(-12, 18);
      ctx.lineTo(-30, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute Mochi cockpit fuselage
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cockpit glass + tiny cat ears
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now * 0.001;
      const s = simRef.current;

      // Update simulation
      if (!s.paused && !s.finished) {
        // Parallax clouds
        for (const c of s.clouds) {
          c.y += c.speed * dt;
          if (c.y > LOGICAL_H + 60) {
            c.y = -60;
            c.x = Math.random() * LOGICAL_W;
          }
        }

        // Spawn enemies
        s.spawnTimer -= dt;
        const spawnInterval = Math.max(1.35, 2.7 - (s.wave - 1) * 0.35);
        if (s.spawnTimer <= 0 || s.enemies.length === 0) {
          spawnEnemy();
          s.spawnTimer = spawnInterval;
        }

        // Move enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          e.y += e.vy * dt;
          e.x += Math.sin(nowSec * 2 + e.wobblePhase) * 14 * dt;
          e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

          if (e.y >= LOGICAL_H - 136) {
            // Reached ship danger line! Lose 1 heart
            spawnExplosion(e.x, LOGICAL_H - 122, 16, ['#EF4444', '#FCA5A5', '#FFFFFF']);
            s.shakeTime = 0.32;
            s.hearts -= 1;
            s.missed += 1;
            s.combo = 0;
            s.xp += 2;
            if (s.lockedUid === e.uid) s.lockedUid = null;
            onAnswerResult(e.vocabId, false, 0);
            s.enemies.splice(i, 1);

            setHearts(s.hearts);
            setCombo(0);
            syncLockedPreview();
            playSound('wrong');

            if (s.hearts <= 0) {
              s.finished = true;
              setSessionCoins(s.coins);
              setSessionXp(s.xp);
              setMissedCount(s.missed);
              setDueCleared(s.dueCleared);
              setWon(false);
              setFinished(true);
              onSessionComplete(s.kills, TARGET_KILLS);
            }
          }
        }

        // Lasers, particles & floating text
        for (let i = s.lasers.length - 1; i >= 0; i--) {
          s.lasers[i].life -= dt * 6;
          if (s.lasers[i].life <= 0) s.lasers.splice(i, 1);
        }
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt * 2.1;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
        for (let i = s.floats.length - 1; i >= 0; i--) {
          const f = s.floats[i];
          f.y -= 42 * dt;
          f.life -= dt * 1.1;
          if (f.life <= 0) s.floats.splice(i, 1);
        }
        s.shakeTime = Math.max(0, s.shakeTime - dt);
        s.shipAngle *= 0.92;
      }

      // Render 60fps Canvas
      ctx.save();
      ctx.scale(dpr, dpr);

      if (s.shakeTime > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // Dynamic Sky Gradient based on Wave
      const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      if (s.wave >= 3) {
        sky.addColorStop(0, '#1E1B4B');
        sky.addColorStop(0.55, '#4C1D95');
        sky.addColorStop(1, '#BE185D');
      } else if (s.wave === 2) {
        sky.addColorStop(0, '#312E81');
        sky.addColorStop(0.6, '#6366F1');
        sky.addColorStop(1, '#F472B6');
      } else {
        sky.addColorStop(0, '#0284C7');
        sky.addColorStop(0.55, '#38BDF8');
        sky.addColorStop(1, '#BAE6FD');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Twinkling stars
      for (const st of s.stars) {
        ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.sin(nowSec * 3 + st.phase) * 0.35})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax fluffy clouds
      for (const c of s.clouds) {
        ctx.fillStyle = c.layer === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.38)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 24 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x + 20 * c.scale, c.y + 4, 18 * c.scale, 0, Math.PI * 2);
        ctx.arc(c.x - 20 * c.scale, c.y + 6, 16 * c.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Danger horizon line right above ship
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H - 138);
      ctx.lineTo(LOGICAL_W, LOGICAL_H - 138);
      ctx.stroke();
      ctx.setLineDash([]);

      // Laser beams
      for (const l of s.lasers) {
        ctx.strokeStyle = l.color;
        ctx.globalAlpha = l.life;
        ctx.lineWidth = 5 * l.life;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Enemies
      for (const e of s.enemies) {
        drawEnemySprite(e, nowSec);
      }

      // Particles
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating Score Text
      for (const f of s.floats) {
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = '900 17px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // Chibi Pilot Ship
      drawChibiShip(s.shipAngle, nowSec);

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    inputRef.current?.focus();
    return () => cancelAnimationFrame(rafId);
  }, [spawnEnemy, onAnswerResult, onSessionComplete, syncLockedPreview]);

  const handleRestart = () => {
    const s = simRef.current;
    s.enemies = [];
    s.lasers = [];
    s.particles = [];
    s.floats = [];
    s.lockedUid = null;
    s.hearts = 3;
    s.kills = 0;
    s.missed = 0;
    s.dueCleared = 0;
    s.combo = 0;
    s.wave = 1;
    s.coins = 0;
    s.xp = 0;
    s.paused = false;
    s.finished = false;
    s.spawnTimer = 0.2;
    setHearts(3);
    setKills(0);
    setMissedCount(0);
    setDueCleared(0);
    setCombo(0);
    setWave(1);
    setSessionCoins(0);
    setSessionXp(0);
    setPaused(false);
    setFinished(false);
    setWon(false);
    setLockedPreview(null);
    playSound('pop');
    inputRef.current?.focus();
  };

  if (finished) {
    const earnedSnacks = calculateSessionSnacks(kills);
    const accuracy = Math.round((kills / Math.max(1, kills + missedCount)) * 100);
    return (
      <div className="card result-card">
        <Trophy size={48} className="trophy-icon" />
        <h2>{won ? 'Phi công Chibi chiến thắng rực rỡ! 🚀' : 'Tàu hết năng lượng rồi! Bay tiếp nhé! 💪'}</h2>
        <ChibiPet petType={pet.petType} mood={won ? 'excited' : 'hungry'} equippedHat={pet.equippedHat} size={155} />
        <p className="result-score">
          Bắn hạ <strong>{kills}/{TARGET_KILLS}</strong> mục tiêu • <strong>Wave {wave}</strong> • Accuracy:{' '}
          <strong>{accuracy}%</strong>
        </p>
        <div className="reward-pills">
          <span className="reward-pill">🎯 Accuracy {accuracy}%</span>
          <span className="reward-pill">🔥 Due Review: {dueCleared}</span>
          <span className="reward-pill">🪙 +{sessionCoins} Xu</span>
          <span className="reward-pill">🍪 +{earnedSnacks} Bánh thưởng</span>
          <span className="reward-pill">⭐ +{sessionXp} XP</span>
        </div>
        <div className="result-actions">
          <button className="btn btn-mint" onClick={handleRestart}>
            <RotateCcw size={18} /> Bay ván mới
          </button>
          <button className="btn btn-purple" onClick={onExit}>
            <ArrowLeft size={18} /> Chọn trò khác
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ztype-stage-wrap">
      {/* Top Floating Glass HUD */}
      <div className="stage-hud-top">
        <div className="hud-left">
          <button className="hud-icon-btn" onClick={onExit} title="Thoát" aria-label="Thoát">
            <ArrowLeft size={16} />
          </button>
          <div className="hearts-row" aria-label={`Còn ${hearts} tim`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={18}
                fill={i < hearts ? '#ff5d8f' : '#cbd5e1'}
                color={i < hearts ? '#ff5d8f' : '#94a3b8'}
              />
            ))}
          </div>
          <span className="hud-progress">
            Wave <strong>{wave}</strong> • Hạ <strong>{kills}/{TARGET_KILLS}</strong>
          </span>
        </div>

        <div className="hud-center">
          <span className={`hud-combo ${combo >= 4 ? 'fever' : ''}`}>
            <Flame size={14} /> Combo x{combo}
          </span>
        </div>

        <div className="hud-right">
          <button
            className="hud-icon-btn"
            onClick={() => {
              const next = !paused;
              simRef.current.paused = next;
              setPaused(next);
            }}
            title={paused ? 'Tiếp tục' : 'Tạm dừng'}
            aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <button
            className="hud-icon-btn"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              setSfxMuted(next);
            }}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </div>

      {/* 60fps HTML5 Canvas */}
      <canvas
        ref={canvasRef}
        className="ztype-canvas"
        onClick={() => inputRef.current?.focus()}
      />

      {/* Hidden mobile/desktop input + Target Lock HUD Bar at bottom */}
      <div className="ztype-bottom-bar" onClick={() => inputRef.current?.focus()}>
        <input
          ref={inputRef}
          id="ztype-hidden-input"
          name="ztypeInput"
          aria-label="Gõ từng chữ cái để bắn laser"
          className="ztype-hidden-input"
          value={mobileInputVal}
          onChange={(e) => {
            const v = e.target.value;
            const lastChar = v.slice(-1);
            if (lastChar) handleTypedChar(lastChar);
            setMobileInputVal('');
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />

        <div className="ztype-lock-display">
          <Target size={16} className={lockedPreview ? 'lock-active-icon' : ''} />
          {lockedPreview ? (() => {
            const parts = splitDisplayByTypedCount(lockedPreview.displayWord, lockedPreview.typedCount);
            return (
              <span>
                Đang khóa:{' '}
                <strong className="ztype-typed">{parts.typed}</strong>
                <strong className="ztype-rem">{parts.remaining}</strong>
                <span className="ztype-meaning"> ({lockedPreview.meaning})</span>
              </span>
            );
          })() : (
            <span>Gõ chữ cái đầu của từ đang rơi để khóa mục tiêu & bắn laser!</span>
          )}
        </div>

        <button
          type="button"
          className="hud-btn"
          onClick={(e) => {
            e.stopPropagation();
            simRef.current.lockedUid = null;
            setLockedPreview(null);
            playSound('pop');
            inputRef.current?.focus();
          }}
          title="Hủy khóa mục tiêu (Phím Tab hoặc Esc)"
        >
          Tab/Esc Hủy khóa
        </button>
      </div>
    </div>
  );
};
