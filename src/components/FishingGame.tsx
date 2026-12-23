import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  BookMarked,
  Flame,
  Lightbulb,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { FishdexMap, GrammarQuestion, PetState, SrsMap, VocabItem } from '../types';
import { ChibiPet } from './ChibiPet';
import {
  ChibiFishSvg,
  FISH_SPECIES,
  pickFishByDifficulty,
  type FishSpecies,
} from './fishing/ChibiFishSvg';
import {
  FishingSceneSvg,
  type FishingPhase,
  type FloatingPopup,
} from './fishing/FishingSceneSvg';
import {
  BUFF_CARDS,
  SKILL_LIST,
  buildBossChallenges,
  getHalfFillPrefix,
  pickBossRewardFish,
  pickRandomBoss,
  type BossChallenge,
  type BossProfile,
  type BuffId,
  type SkillId,
} from '../utils/fishingRoguelite';
import {
  isSfxMuted,
  playMusicalKey,
  playSound,
  setSfxMuted,
  speakEnglish,
  subscribeMute,
} from '../utils/sound';
import { matchEnglishAnswer, matchVietnameseAnswer, normalizeText } from '../utils/textMatch';
import { calculateSessionSnacks, isDueForReview } from '../utils/storage';

interface FishingGameProps {
  vocabPool: VocabItem[];
  grammarPool: GrammarQuestion[];
  pet: PetState;
  srs: SrsMap;
  fishdex: FishdexMap;
  onUpdateFishdex: React.Dispatch<React.SetStateAction<FishdexMap>>;
  onAnswerResult: (itemId: string, isCorrect: boolean, bonusCoins?: number) => void;
  onSessionComplete: (correct: number, total: number) => void;
  onExit: () => void;
}

type DirectionMode = 'random' | 'vi-to-en' | 'en-to-vi';

const BOSS_PULL_SECONDS = 24;

export const FishingGame: React.FC<FishingGameProps> = ({
  vocabPool,
  grammarPool,
  pet,
  srs,
  fishdex,
  onUpdateFishdex,
  onAnswerResult,
  onSessionComplete,
  onExit,
}) => {
  const [dirMode, setDirMode] = useState<DirectionMode>('random');
  const [roundSeed, setRoundSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [hintLevel, setHintLevel] = useState(0);
  const [phase, setPhase] = useState<FishingPhase>('casting');
  const [lineDurability, setLineDurability] = useState(3);
  const [lineFlashError, setLineFlashError] = useState(false);

  const [lastCatch, setLastCatch] = useState<FishSpecies | null>(null);
  const [lastCaughtWord, setLastCaughtWord] = useState('');
  const [sessionCatches, setSessionCatches] = useState<{ fish: FishSpecies; word: string }[]>([]);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [answeredTotal, setAnsweredTotal] = useState(0);
  const [answeredCorrect, setAnsweredCorrect] = useState(0);
  const [dueCleared, setDueCleared] = useState(0);
  const [finished, setFinished] = useState(false);

  // Boss, Skills, Roguelite Buffs & Juice states
  const [activeBoss, setActiveBoss] = useState<BossProfile | null>(null);
  const [bossChallenges, setBossChallenges] = useState<BossChallenge[]>([]);
  const [bossStep, setBossStep] = useState(0);
  const [bossHp, setBossHp] = useState(0);
  const [bossPullPct, setBossPullPct] = useState(0);
  const [bossCount, setBossCount] = useState(0);
  const [catchesSinceBoss, setCatchesSinceBoss] = useState(0);

  const [skillEnergy, setSkillEnergy] = useState(2);
  const [freezeSecondsLeft, setFreezeSecondsLeft] = useState(0);
  const [magnetTurnsLeft, setMagnetTurnsLeft] = useState(0);

  const [activeBuffs, setActiveBuffs] = useState<BuffId[]>([]);
  const [shieldAvailable, setShieldAvailable] = useState(false);
  const [showBuffChoice, setShowBuffChoice] = useState(false);
  const [buffStreakTracker, setBuffStreakTracker] = useState(0);

  const [screenShake, setScreenShake] = useState(false);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(() => Date.now());

  const [showFishdex, setShowFishdex] = useState(false);
  const [muted, setMuted] = useState(() => isSfxMuted());

  useEffect(() => {
    return subscribeMute(setMuted);
  }, []);

  const reportAnswer = useCallback(
    (itemId: string, isCorrect: boolean, bonusCoins = 0) => {
      if (isCorrect && isDueForReview(srs[itemId])) {
        setDueCleared((d) => d + 1);
      }
      setAnsweredTotal((t) => t + 1);
      if (isCorrect) {
        setAnsweredCorrect((c) => c + 1);
      }
      onAnswerResult(itemId, isCorrect, bonusCoins);
      setSessionCoins((c) => c + (isCorrect ? 10 + bonusCoins : 0));
      setSessionXp((x) => x + (isCorrect ? 12 : 2));
    },
    [onAnswerResult, srs]
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const popupIdRef = useRef(1);

  const rounds = useMemo(() => {
    const sliced = vocabPool.slice(0, 12);
    return sliced.map((item, idx) => {
      const askEnglish =
        dirMode === 'vi-to-en'
          ? true
          : dirMode === 'en-to-vi'
          ? false
          : (idx + roundSeed) % 2 === 0;
      return { item, askEnglish };
    });
  }, [vocabPool, dirMode, roundSeed]);

  const currentRound = rounds[index];
  const currentBossChallenge = activeBoss ? bossChallenges[bossStep] : null;
  const isFever = combo >= 3;
  const unlockedCount = Object.keys(fishdex).length;

  const triggerShake = useCallback(() => {
    setScreenShake(true);
    window.setTimeout(() => setScreenShake(false), 380);
  }, []);

  const addPopup = useCallback((text: string, tone: FloatingPopup['tone']) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1500);
  }, []);

  const recordFishCatch = useCallback(
    (fish: FishSpecies, word: string, meaning: string) => {
      setSessionCatches((prev) => [...prev, { fish, word }]);
      onUpdateFishdex((prev) => {
        const existing = prev[fish.id];
        return {
          ...prev,
          [fish.id]: {
            count: (existing?.count || 0) + 1,
            lastWord: word,
            lastMeaning: meaning,
            unlockedAt: existing?.unlockedAt || Date.now(),
          },
        };
      });
    },
    [onUpdateFishdex]
  );

  useEffect(() => {
    if (finished || (!currentRound && !activeBoss) || showBuffChoice) return;
    setQuestionStartTime(Date.now());
    if (activeBoss) {
      setPhase('reeling');
      inputRef.current?.focus();
      return;
    }
    setPhase('casting');
    playSound('cast');
    const t1 = window.setTimeout(() => setPhase((p) => (p === 'casting' ? 'waiting' : p)), 260);
    const t2 = window.setTimeout(() => setPhase((p) => (p === 'waiting' ? 'biting' : p)), 620);
    inputRef.current?.focus();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [index, roundSeed, finished, activeBoss, bossStep, showBuffChoice, currentRound]);

  useEffect(() => {
    if (freezeSecondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setFreezeSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [freezeSecondsLeft]);

  useEffect(() => {
    if (
      !activeBoss ||
      phase === 'caught' ||
      phase === 'escaped' ||
      freezeSecondsLeft > 0 ||
      showBuffChoice ||
      showFishdex
    ) {
      return;
    }
    const stepPer100ms = 100 / (BOSS_PULL_SECONDS * 10);
    const timer = window.setInterval(() => {
      setBossPullPct((prev) => {
        const next = prev + stepPer100ms;
        if (next >= 100) {
          setLineDurability((d) => {
            const rem = d - 1;
            if (rem <= 0) {
              setPhase('escaped');
              setCombo(0);
              playSound('snap');
            } else {
              playSound('wrong');
              setLineFlashError(true);
              window.setTimeout(() => setLineFlashError(false), 380);
              addPopup('🐙 Boss giật mạnh! -1 dây', 'boss');
            }
            return Math.max(0, rem);
          });
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeBoss, phase, freezeSecondsLeft, showBuffChoice, showFishdex, addPopup]);

  const activeTargetAnswer = currentBossChallenge
    ? currentBossChallenge.answer
    : currentRound
    ? currentRound.askEnglish
      ? currentRound.item.word
      : currentRound.item.meaning
    : '';

  const isAskingEnglish = currentBossChallenge ? true : Boolean(currentRound?.askEnglish);
  const cleanTarget = activeTargetAnswer.replace(/\([^)]*\)/g, '').split(/[,;/]/)[0].trim();
  const tension =
    phase === 'caught'
      ? 1
      : phase === 'escaped'
      ? 0
      : Math.min(1, input.trim().length / Math.max(3, cleanTarget.length));

  const activateSkill = useCallback(
    (skillId: SkillId) => {
      const meta = SKILL_LIST.find((s) => s.id === skillId);
      if (!meta || skillEnergy < meta.cost || phase === 'caught' || phase === 'escaped') {
        playSound('wrong');
        return;
      }

      if (skillId === 'freeze') {
        setSkillEnergy((e) => e - meta.cost);
        setFreezeSecondsLeft(8);
        setBossPullPct((p) => Math.max(0, p - 25));
        playSound('skillUse');
        addPopup('❄️ ĐÓNG BĂNG 8s!', 'skill');
      } else if (skillId === 'lightning') {
        setSkillEnergy((e) => e - meta.cost);
        const prefix = getHalfFillPrefix(activeTargetAnswer);
        setInput(prefix);
        setPhase('reeling');
        setPulseTrigger((p) => p + 1);
        playSound('skillUse');
        addPopup('⚡ SÉT GỢI Ý 50%!', 'skill');
        inputRef.current?.focus();
      } else if (skillId === 'magnet') {
        setSkillEnergy((e) => e - meta.cost);
        setMagnetTurnsLeft((m) => m + 3);
        playSound('skillUse');
        addPopup('🧲 NAM CHÂM x2 XU (3 lượt)!', 'skill');
      }
    },
    [skillEnergy, phase, activeTargetAnswer, addPopup]
  );

  const spawnSeaBoss = useCallback(() => {
    const boss = pickRandomBoss(bossCount);
    const chs = buildBossChallenges(vocabPool, grammarPool, bossCount + roundSeed + index);
    setActiveBoss(boss);
    setBossChallenges(chs);
    setBossStep(0);
    setBossHp(boss.maxHp);
    setBossPullPct(0);
    setLineDurability(3);
    setInput('');
    setHintLevel(0);
    setPhase('reeling');
    playSound('bossAppear');
    triggerShake();
    addPopup(`🐙 BOSS ${boss.name.toUpperCase()} XUẤT HIỆN!`, 'boss');
  }, [bossCount, vocabPool, grammarPool, roundSeed, index, triggerShake, addPopup]);

  const handleNext = useCallback(() => {
    playSound('pop');

    if (activeBoss) {
      setActiveBoss(null);
      setBossChallenges([]);
      setBossStep(0);
      setBossHp(0);
      setBossPullPct(0);
      setCatchesSinceBoss(0);
    }

    if (index + 1 >= rounds.length) {
      setFinished(true);
      onSessionComplete(score, rounds.length);
      playSound('levelup');
      confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      return;
    }

    if (!activeBoss && catchesSinceBoss >= 4) {
      setIndex((i) => i + 1);
      spawnSeaBoss();
      return;
    }

    setIndex((i) => i + 1);
    setInput('');
    setHintLevel(0);
    setLineDurability(3);
    setLastCatch(null);
  }, [activeBoss, index, rounds.length, score, catchesSinceBoss, onSessionComplete, spawnSeaBoss]);

  const handleChooseBuff = useCallback(
    (buffId: BuffId) => {
      playSound('levelup');
      setActiveBuffs((prev) => (prev.includes(buffId) ? prev : [...prev, buffId]));
      if (buffId === 'grammar-shield') setShieldAvailable(true);
      setShowBuffChoice(false);
      const meta = BUFF_CARDS.find((b) => b.id === buffId);
      if (meta) addPopup(`${meta.emoji} Kích hoạt ${meta.name}!`, 'skill');

      handleNext();
      inputRef.current?.focus();
    },
    [addPopup, handleNext]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showFishdex) return;
      if (showBuffChoice) {
        if (e.key === '1') { e.preventDefault(); handleChooseBuff(BUFF_CARDS[0].id); }
        else if (e.key === '2') { e.preventDefault(); handleChooseBuff(BUFF_CARDS[1].id); }
        else if (e.key === '3') { e.preventDefault(); handleChooseBuff(BUFF_CARDS[2].id); }
        return;
      }
      if (e.key === 'F1' || (e.altKey && e.key === '1')) {
        e.preventDefault();
        activateSkill('freeze');
        return;
      }
      if (e.key === 'F2' || (e.altKey && e.key === '2')) {
        e.preventDefault();
        activateSkill('lightning');
        return;
      }
      if (e.key === 'F3' || (e.altKey && e.key === '3')) {
        e.preventDefault();
        activateSkill('magnet');
        return;
      }
      if ((phase === 'caught' || phase === 'escaped') && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFishdex, showBuffChoice, phase, handleChooseBuff, handleNext, activateSkill]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'F1' || e.key === 'F2' || e.key === 'F3' || (e.altKey && ['1', '2', '3'].includes(e.key))) {
      e.preventDefault();
    }
  };

  const handleInputChange = (val: string) => {
    if (val.length > input.length) {
      const typedNorm = normalizeText(val, !isAskingEnglish);
      const targetNorm = normalizeText(cleanTarget, !isAskingEnglish);
      const isCorrectPrefix = targetNorm.startsWith(typedNorm) && typedNorm.length > 0;
      playMusicalKey(typedNorm.length - 1, isCorrectPrefix);
      if (isCorrectPrefix) {
        // Send glowing energy pulse down the fishing line to the bobber!
        setPulseTrigger((p) => p + 1);
      }
    }

    setInput(val);
    if (phase === 'casting' || phase === 'waiting' || phase === 'biting') {
      if (val.trim().length > 0) setPhase('reeling');
    } else if (phase === 'reeling' && val.trim().length === 0 && !activeBoss) {
      setPhase('biting');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === 'caught' || phase === 'escaped' || showBuffChoice) return;

    const elapsedSec = (Date.now() - questionStartTime) / 1000;
    const isCritFast = elapsedSec < 4.0;
    const hasCoinRain = activeBuffs.includes('coin-rain');
    const hasLightningHook = activeBuffs.includes('lightning-hook');

    if (activeBoss && currentBossChallenge) {
      const ok = matchEnglishAnswer(input, currentBossChallenge.answer);
      if (ok) {
        const nextHp = bossHp - 1;
        setBossHp(nextHp);
        setBossPullPct(0);
        setInput('');
        setHintLevel(0);
        setCombo((c) => c + 1);
        setSkillEnergy((en) => Math.min(6, en + 1));
        triggerShake();
        speakEnglish(currentBossChallenge.speakText);

        if (nextHp <= 0) {
          const bossFish = pickBossRewardFish();
          const mult = (magnetTurnsLeft > 0 ? 2 : 1) * (isCritFast && hasCoinRain ? 3 : 1);
          const bonus = activeBoss.rewardCoins * mult;
          if (magnetTurnsLeft > 0) setMagnetTurnsLeft((m) => m - 1);

          setScore((s) => s + 1);
          setBossCount((bc) => bc + 1);
          setLastCatch(bossFish);
          setLastCaughtWord(currentBossChallenge.answer);
          recordFishCatch(bossFish, currentBossChallenge.answer, currentBossChallenge.explanation);
          setPhase('caught');
          playSound('legendary');
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.5 } });
          addPopup(`🏆 HẠ BOSS! +${bonus + 10} 🪙`, 'crit');
          reportAnswer(currentBossChallenge.sourceId, true, bonus);
        } else {
          playSound('bossHit');
          addPopup(`💥 -1 HP BOSS!${isCritFast ? ' CRIT!' : ''}`, 'boss');
          setBossStep((s) => s + 1);
          setQuestionStartTime(Date.now());
          reportAnswer(currentBossChallenge.sourceId, true, isCritFast ? 10 : 5);
        }
      } else {
        handleWrongAttempt(currentBossChallenge.sourceId);
      }
      return;
    }

    if (!currentRound) return;
    const ok = currentRound.askEnglish
      ? matchEnglishAnswer(input, currentRound.item.word)
      : matchVietnameseAnswer(input, currentRound.item.meaning);

    if (ok) {
      const nextCombo = combo + 1;
      const nextStreakForBuff = buffStreakTracker + 1;
      setCombo(nextCombo);
      setScore((s) => s + 1);
      setCatchesSinceBoss((c) => c + 1);
      setSkillEnergy((en) => Math.min(6, en + 1));

      const pastWrong = srs[currentRound.item.id]?.wrong ?? 0;
      const caught = pickFishByDifficulty(nextCombo, currentRound.item.word.length, pastWrong);

      let totalBonus = caught.bonusCoins;
      if (isCritFast) {
        const critMult = hasCoinRain ? 3 : 2;
        totalBonus = Math.round((totalBonus + 10) * critMult) - 10;
        addPopup(`⚡ CRIT! +${totalBonus + 10} 🪙`, 'crit');
      }
      if (magnetTurnsLeft > 0) {
        totalBonus = (totalBonus + 10) * 2 - 10;
        setMagnetTurnsLeft((m) => m - 1);
        addPopup('🧲 x2 XU!', 'skill');
      }

      setLastCatch(caught);
      setLastCaughtWord(currentRound.item.word);
      recordFishCatch(caught, currentRound.item.word, currentRound.item.meaning);

      if (hasLightningHook && Math.random() < 0.3) {
        const bonusFish = pickFishByDifficulty(nextCombo + 1, currentRound.item.word.length, pastWrong);
        recordFishCatch(bonusFish, currentRound.item.word, currentRound.item.meaning);
        setScore((s) => s + 1);
        addPopup(`⚡ DOUBLE CATCH: ${bonusFish.name}!`, 'crit');
      }

      setPhase('caught');

      if (caught.rarity === 'legendary') {
        playSound('legendary');
        triggerShake();
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.45 } });
      } else {
        playSound('splash');
      }
      speakEnglish(currentRound.item.word);
      reportAnswer(currentRound.item.id, true, totalBonus);

      if (nextStreakForBuff >= 3 && activeBuffs.length < BUFF_CARDS.length) {
        setBuffStreakTracker(0);
        window.setTimeout(() => setShowBuffChoice(true), 420);
      } else {
        setBuffStreakTracker(nextStreakForBuff >= 3 ? 0 : nextStreakForBuff);
      }
    } else {
      handleWrongAttempt(currentRound.item.id);
    }
  };

  const handleWrongAttempt = (itemId: string) => {
    if (shieldAvailable) {
      setShieldAvailable(false);
      playSound('skillUse');
      addPopup('🛡️ KHIÊN NGỮ PHÁP CHẶN LỖI!', 'shield');
      setHintLevel((h) => h + 1);
      inputRef.current?.focus();
      return;
    }

    const nextDurability = lineDurability - 1;
    setLineDurability(nextDurability);
    setLineFlashError(true);
    window.setTimeout(() => setLineFlashError(false), 420);

    if (nextDurability <= 0) {
      setCombo(0);
      setBuffStreakTracker(0);
      setPhase('escaped');
      playSound('snap');
      reportAnswer(itemId, false, 0);
    } else {
      playSound('wrong');
      setHintLevel((h) => h + 1);
      inputRef.current?.focus();
    }
  };

  const handleSkip = () => {
    if (phase === 'caught' || phase === 'escaped') return;
    setCombo(0);
    setBuffStreakTracker(0);
    setLineDurability(0);
    setPhase('escaped');
    playSound('snap');
    if (currentBossChallenge) reportAnswer(currentBossChallenge.sourceId, false, 0);
    else if (currentRound) reportAnswer(currentRound.item.id, false, 0);
  };

  const handleRestart = () => {
    playSound('pop');
    setRoundSeed((s) => s + 1);
    setIndex(0);
    setInput('');
    setHintLevel(0);
    setLineDurability(3);
    setLastCatch(null);
    setSessionCatches([]);
    setCombo(0);
    setScore(0);
    setSessionCoins(0);
    setSessionXp(0);
    setAnsweredTotal(0);
    setAnsweredCorrect(0);
    setDueCleared(0);
    setFinished(false);
    setActiveBoss(null);
    setBossChallenges([]);
    setBossStep(0);
    setBossHp(0);
    setBossPullPct(0);
    setCatchesSinceBoss(0);
    setSkillEnergy(2);
    setFreezeSecondsLeft(0);
    setMagnetTurnsLeft(0);
    setActiveBuffs([]);
    setShieldAvailable(false);
    setShowBuffChoice(false);
    setBuffStreakTracker(0);
  };

  const cycleDirection = () => {
    const order: DirectionMode[] = ['random', 'vi-to-en', 'en-to-vi'];
    const next = order[(order.indexOf(dirMode) + 1) % order.length];
    setDirMode(next);
    setIndex(0);
    setInput('');
    setHintLevel(0);
    setLineDurability(3);
    playSound('pop');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSfxMuted(next);
  };

  if (finished) {
    const earnedSnacks = calculateSessionSnacks(score);
    const accuracy = Math.round((answeredCorrect / Math.max(1, answeredTotal)) * 100);
    return (
      <div className="card result-card">
        <Trophy size={48} className="trophy-icon" />
        <h2>Buổi câu cá bội thu! 🎣</h2>
        <ChibiPet petType={pet.petType} mood="excited" equippedHat={pet.equippedHat} size={150} />
        <p className="result-score">
          Câu được <strong>{score}</strong> con cá • Hạ <strong>{bossCount}</strong> Boss • Accuracy:{' '}
          <strong>{accuracy}%</strong> • Fishdex: <strong>{unlockedCount}/{FISH_SPECIES.length}</strong>
        </p>
        {sessionCatches.length > 0 && (
          <div className="catch-basket">
            {sessionCatches.map((c, i) => (
              <button
                key={i}
                type="button"
                className="catch-chip"
                onClick={() => speakEnglish(c.word)}
                title={`Nghe lại từ "${c.word}"`}
              >
                <ChibiFishSvg speciesId={c.fish.id} size={28} />
                <span>{c.word}</span>
              </button>
            ))}
          </div>
        )}
        <div className="reward-pills">
          <span className="reward-pill">🎯 Accuracy {accuracy}%</span>
          <span className="reward-pill">🔥 Due Review: {dueCleared}</span>
          <span className="reward-pill">🪙 +{sessionCoins} Xu</span>
          <span className="reward-pill">🍪 +{earnedSnacks} Bánh thưởng</span>
          <span className="reward-pill">⭐ +{sessionXp} XP</span>
        </div>
        <div className="result-actions">
          <button className="btn btn-mint" onClick={handleRestart}>
            <RotateCcw size={18} /> Câu tiếp ván mới
          </button>
          <button className="btn btn-purple" onClick={onExit}>
            <ArrowLeft size={18} /> Chọn trò khác
          </button>
        </div>
      </div>
    );
  }

  if (!currentRound && !activeBoss) return null;

  // Build Energy Letter Tiles for the current answer
  const targetChars = cleanTarget.split('');
  const typedChars = input.split('');
  const targetNormForTile = normalizeText(cleanTarget, !isAskingEnglish);
  const typedNormForTile = normalizeText(input, !isAskingEnglish);

  return (
    <div className="full-stage-wrapper">
      <FishingSceneSvg
        pet={pet}
        phase={phase}
        tension={tension}
        isFever={isFever}
        lineFlashError={lineFlashError}
        caughtFish={lastCatch}
        caughtWord={lastCaughtWord}
        catchCount={score}
        activeBoss={activeBoss}
        bossHp={bossHp}
        bossPullPct={bossPullPct}
        freezeSecondsLeft={freezeSecondsLeft}
        screenShake={screenShake}
        popups={popups}
        pulseTrigger={pulseTrigger}
      >
        {/* ================= OVERLAY 1: SLIM FLOATING GLASS HUD ================= */}
        <div className="stage-hud-top">
          <div className="hud-left">
            <button className="hud-icon-btn" onClick={onExit} title="Thoát" aria-label="Thoát">
              <ArrowLeft size={16} />
            </button>

            {/* Visual Boss Progress Track: 4 Fish -> Boss Crown */}
            <div className="boss-visual-track" title={`Tiến độ gặp Boss (${catchesSinceBoss}/4 cá)`}>
              {[0, 1, 2, 3].map((slot) => (
                <span
                  key={slot}
                  className={`track-fish ${slot < catchesSinceBoss || activeBoss ? 'filled' : ''}`}
                >
                  🐟
                </span>
              ))}
              <span className="track-arrow">→</span>
              <span className={`track-crown ${activeBoss ? 'active' : ''}`}>👑</span>
            </div>
          </div>

          <div className="hud-center">
            <span className={`hud-combo ${isFever ? 'fever' : ''}`}>
              <Flame size={14} />
              {isFever ? `FEVER x${combo}!` : `x${combo}`}
            </span>
          </div>

          <div className="hud-right">
            <button className="hud-btn fishdex-btn" onClick={() => setShowFishdex(true)}>
              <BookMarked size={14} />
              <span>{unlockedCount}/{FISH_SPECIES.length}</span>
            </button>
            <button
              className="hud-icon-btn"
              onClick={toggleMute}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>

        {/* ================= OVERLAY 2: FLOATING GLASS PROMPT & ENERGY LETTER TILES ================= */}
        <div className={`stage-prompt-panel ${activeBoss ? 'boss' : isFever ? 'fever' : ''}`}>
          {/* Panel top icons: direction toggle, audio, durability */}
          <div className="panel-meta-row">
            <span className={`prompt-direction-tag ${activeBoss ? 'boss' : ''}`}>
              {currentBossChallenge
                ? currentBossChallenge.kind === 'part5'
                  ? `⚔️ BOSS PART 5 (${bossStep + 1}/3)`
                  : `⚔️ BOSS TỪ VỰNG (${bossStep + 1}/3)`
                : currentRound?.askEnglish
                ? '🇬🇧 Gõ Tiếng Anh'
                : '🇻🇳 Gõ Tiếng Việt'}
            </span>

            <div className="panel-corner-icons">
              {activeBuffs.map((id) => {
                const b = BUFF_CARDS.find((c) => c.id === id);
                return b ? (
                  <span key={id} className="buff-mini-badge" title={b.name}>
                    {b.emoji}
                  </span>
                ) : null;
              })}
              <span className="durability-inline" title="Line Durability — Độ bền dây cước">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`dur-dot ${i < lineDurability ? 'ok' : 'lost'}`}>
                    🧵
                  </span>
                ))}
              </span>
              {!activeBoss && (
                <button
                  type="button"
                  className="circle-icon-btn"
                  onClick={cycleDirection}
                  title={`Đổi chiều (Hiện tại: ${
                    dirMode === 'random' ? 'Ngẫu nhiên Anh ↔ Việt' : dirMode === 'vi-to-en' ? 'Việt → Anh' : 'Anh → Việt'
                  })`}
                >
                  {dirMode === 'random' ? '🎲' : dirMode === 'vi-to-en' ? '🇬🇧' : '🇻🇳'}
                </button>
              )}
              <button
                type="button"
                className="circle-icon-btn audio"
                onClick={() =>
                  speakEnglish(
                    currentBossChallenge ? currentBossChallenge.speakText : currentRound?.item.word || '',
                    'normal'
                  )
                }
                title="Nghe phát âm chuẩn"
                aria-label="Nghe phát âm chuẩn"
              >
                <Volume2 size={15} />
              </button>
              <button
                type="button"
                className="circle-icon-btn slow"
                onClick={() =>
                  speakEnglish(
                    currentBossChallenge ? currentBossChallenge.speakText : currentRound?.item.word || '',
                    'slow'
                  )
                }
                title="Nghe đọc chậm rõ âm"
                aria-label="Nghe đọc chậm"
              >
                🐢
              </button>
            </div>
          </div>

          {/* Prominent Prompt */}
          <h2 className="stage-prompt-word">
            {currentBossChallenge
              ? currentBossChallenge.prompt
              : currentRound?.askEnglish
              ? currentRound.item.meaning
              : currentRound?.item.word}
          </h2>
          <p className="stage-prompt-sub">
            {currentBossChallenge
              ? currentBossChallenge.subPrompt
              : `(${currentRound?.item.type})${currentRound?.item.ipa ? ` • ${currentRound.item.ipa}` : ''}`}
          </p>

          {/* Energy Letter Tiles Input OR Instant Next Strip */}
          {phase !== 'caught' && phase !== 'escaped' ? (
            <form className="tiles-form" onSubmit={handleSubmit}>
              <div
                className={`letter-tiles-stage ${lineFlashError ? 'shake-err' : ''}`}
                onClick={() => inputRef.current?.focus()}
              >
                {/* Transparent native input layered over tiles for 100% native typing + Vietnamese IME */}
                <input
                  ref={inputRef}
                  id="fishing-answer-input"
                  name="fishingAnswer"
                  aria-label="Nhập đáp án để câu cá"
                  className="tiles-hidden-input"
                  value={input}
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => handleInputChange(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />

                {/* Visual Energy Letter Tiles */}
                <div className="tiles-row" aria-hidden="true">
                  {targetChars.map((ch, i) => {
                    if (ch === ' ' || ch === '-') {
                      return (
                        <span key={i} className="tile-space">
                          {ch === '-' ? '-' : ''}
                        </span>
                      );
                    }
                    const typed = typedChars[i];
                    const revealedByHint = hintLevel > 0 && i < hintLevel * 2;
                    const displayChar = typed || (revealedByHint ? ch : '');
                    const isActive = i === typedChars.length;
                    const isMatched =
                      Boolean(typed) &&
                      typedNormForTile[i] !== undefined &&
                      typedNormForTile[i] === targetNormForTile[i];

                    return (
                      <span
                        key={i}
                        className={`energy-tile ${
                          isMatched
                            ? isFever
                              ? 'tile-gold'
                              : 'tile-emerald'
                            : typed
                            ? 'tile-typed'
                            : revealedByHint
                            ? 'tile-hint'
                            : ''
                        } ${isActive ? 'tile-cursor' : ''}`}
                      >
                        {displayChar}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="panel-submit-row">
                <button type="submit" className={`btn btn-sm ${activeBoss ? 'btn-pink' : 'btn-mint'}`}>
                  {activeBoss ? '⚔️ Tung đòn (Enter)' : '🎣 Giật cần (Enter)'}
                </button>
                <button
                  type="button"
                  className="circle-icon-btn"
                  onClick={() => {
                    playSound('pop');
                    setHintLevel((h) => h + 1);
                    inputRef.current?.focus();
                  }}
                  title="Gợi ý thêm chữ cái"
                >
                  <Lightbulb size={15} />
                </button>
                <button
                  type="button"
                  className="circle-icon-btn"
                  onClick={handleSkip}
                  title="Bỏ qua câu này"
                >
                  <SkipForward size={15} />
                </button>
              </div>
            </form>
          ) : (
            <div className={`stage-result-bar ${phase === 'caught' ? 'ok' : 'err'}`}>
              <span className="stage-result-text">
                {currentBossChallenge ? (
                  <>
                    <strong>{currentBossChallenge.answer}</strong> — {currentBossChallenge.explanation}
                  </>
                ) : (
                  <>
                    <strong>{currentRound?.item.word}</strong> ({currentRound?.item.type}) —{' '}
                    {currentRound?.item.meaning}
                  </>
                )}
              </span>
              <button type="button" className="btn btn-sm btn-pink" onClick={handleNext}>
                {index + 1 >= rounds.length && !activeBoss ? 'Tổng kết 🏆' : 'Tiếp (Enter) →'}
              </button>
            </div>
          )}
        </div>

        {/* ================= OVERLAY 3: FLOATING BOTTOM SKILL DOCK ================= */}
        <div className="stage-skill-dock">
          <div
            className={`skill-energy-meter ${skillEnergy >= 6 ? 'full' : ''}`}
            title="Energy / Rage (Nộ) — tích qua mỗi câu đúng, đầy 6/6 phát sáng"
          >
            <div
              className="skill-energy-fill"
              style={{ width: `${Math.min(100, Math.round((skillEnergy / 6) * 100))}%` }}
            />
            <span className="skill-energy-label">
              <Sparkles size={13} /> Energy: {skillEnergy}/6
            </span>
          </div>

          {SKILL_LIST.map((sk) => {
            const ready = skillEnergy >= sk.cost && phase !== 'caught' && phase !== 'escaped';
            const isActiveTag =
              (sk.id === 'freeze' && freezeSecondsLeft > 0) ||
              (sk.id === 'magnet' && magnetTurnsLeft > 0);
            return (
              <button
                key={sk.id}
                type="button"
                className={`skill-pill ${ready ? 'ready' : ''} ${isActiveTag ? 'active-now' : ''}`}
                disabled={!ready}
                onClick={() => activateSkill(sk.id)}
                title={`${sk.name}: ${sk.shortDesc} (Phím tắt ${sk.key} hoặc Alt+${sk.key.slice(1)})`}
              >
                <kbd>{sk.key}</kbd> {sk.emoji} {sk.name}
                {sk.id === 'magnet' && magnetTurnsLeft > 0 && ` (${magnetTurnsLeft})`}
                {sk.id === 'freeze' && freezeSecondsLeft > 0 && ` (${freezeSecondsLeft}s)`}
              </button>
            );
          })}
        </div>
      </FishingSceneSvg>

      {/* Roguelite 1-of-3 Buff Choice Overlay */}
      {showBuffChoice && (
        <div className="modal-backdrop">
          <div className="buff-modal">
            <div className="buff-modal-head">
              <span className="new-game-badge">✨ CHUỖI 3 CÂU ĐÚNG!</span>
              <h3>🃏 Chọn 1 Thẻ Phép Thuật Chibi cho ván này</h3>
              <p className="muted-text">
                Bấm chọn hoặc nhấn nhanh phím <strong>1</strong>, <strong>2</strong>, <strong>3</strong>!
              </p>
            </div>
            <div className="buff-cards-grid">
              {BUFF_CARDS.map((card) => {
                const owned = activeBuffs.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`buff-card ${owned ? 'owned' : ''}`}
                    style={{ borderTop: `5px solid ${card.accent}` }}
                    onClick={() => handleChooseBuff(card.id)}
                  >
                    <span className="buff-key-hint">Phím {card.key}</span>
                    <span className="buff-emoji">{card.emoji}</span>
                    <strong>{card.name}</strong>
                    <p>{card.description}</p>
                    {owned && <span className="buff-owned-tag">Đã sở hữu ✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Fishdex Modal */}
      {showFishdex && (
        <div className="modal-backdrop" onClick={() => setShowFishdex(false)}>
          <div className="fishdex-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fishdex-header">
              <div>
                <h3>📖 Fishdex (Sổ Cá Chibi)</h3>
                <p className="muted-text">
                  Đã sưu tầm <strong>{unlockedCount}/{FISH_SPECIES.length}</strong> loài — bấm vào cá đã mở khóa để nghe lại từ TOEIC!
                </p>
              </div>
              <button className="hud-icon-btn" onClick={() => setShowFishdex(false)} aria-label="Đóng Sổ Cá">
                <X size={18} />
              </button>
            </div>

            <div className="fishdex-grid">
              {FISH_SPECIES.map((sp) => {
                const rec = fishdex[sp.id];
                const unlocked = Boolean(rec);
                return (
                  <button
                    key={sp.id}
                    type="button"
                    className={`fish-sticker ${unlocked ? `unlocked rarity-${sp.rarity}` : 'locked'}`}
                    onClick={() => {
                      if (rec?.lastWord) speakEnglish(rec.lastWord);
                    }}
                  >
                    <span className={`rarity-chip ${sp.rarity}`}>{sp.rarityLabel}</span>
                    <ChibiFishSvg speciesId={sp.id} size={66} silhouette={!unlocked} />
                    <strong className="sticker-name">{unlocked ? sp.name : '???'}</strong>
                    {unlocked ? (
                      <>
                        <span className="sticker-count">Đã câu: x{rec.count}</span>
                        <span className="sticker-word">🔊 {rec.lastWord}</span>
                      </>
                    ) : (
                      <span className="sticker-hint">{sp.unlockHint}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
