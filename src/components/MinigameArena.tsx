import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Gauge,
  RotateCcw,
  Settings2,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { FishdexMap, MinigameType, PartOfSpeech, PetMood, PetState, SrsMap, UnitData } from '../types';
import { DEFAULT_UNITS } from '../data/units';
import { ChibiPet } from './ChibiPet';
import { FishingGame } from './FishingGame';
import { PlaneGame } from './PlaneGame';
import { playSound, speakEnglish } from '../utils/sound';
import { calculateSessionSnacks, countDueReviews, isDueForReview } from '../utils/storage';

interface MinigameArenaProps {
  units: UnitData[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
  pet: PetState;
  srs: SrsMap;
  fishdex: FishdexMap;
  onUpdateFishdex: React.Dispatch<React.SetStateAction<FishdexMap>>;
  weakOnlyInitial?: boolean;
  initialGame?: MinigameType | null;
  onActiveGameChange?: (isPlaying: boolean) => void;
  onAnswerResult: (itemId: string, isCorrect: boolean, bonusCoins?: number) => void;
  onSessionComplete: (correct: number, total: number) => void;
}

type QuizLimit = 10 | 20 | 'all';
const QUIZ_LIMIT_KEY = 'chibi_toeic_quiz_limit_v1';

function loadQuizLimit(): QuizLimit {
  try {
    const raw = localStorage.getItem(QUIZ_LIMIT_KEY);
    if (raw === '20') return 20;
    if (raw === 'all') return 'all';
    return 10;
  } catch {
    return 10;
  }
}

interface QuestionCard {
  id: string;
  prompt: string;
  subPrompt?: string;
  speakText?: string;
  hideAudioBeforeAnswer?: boolean;
  tag: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const GAME_META: {
  id: MinigameType;
  title: string;
  subtitle: string;
  emoji: string;
  color: string;
  badgeText?: string;
}[] = [
  {
    id: 'fishing',
    title: 'Câu Cá Từ Vựng (Gõ Phím)',
    subtitle: 'Ngẫu nhiên Anh ↔ Việt, nhập đúng để giật cần câu cá hiếm!',
    emoji: '🎣',
    color: '#38BDF8',
    badgeText: 'Mới • Nhập tay',
  },
  {
    id: 'plane',
    title: 'Bay Máy Bay Bắn Chữ (60fps)',
    subtitle: 'ZType Chibi: Khóa mục tiêu & bắn laser từng chữ cái!',
    emoji: '🚀',
    color: '#FB7185',
    badgeText: 'Mới • Canvas 60fps',
  },
  {
    id: 'vocab',
    title: 'Cho Chibi Ăn Bánh',
    subtitle: 'Trắc nghiệm Từ vựng + IPA + Phát âm',
    emoji: '🍪',
    color: '#FF8BA7',
  },
  {
    id: 'grammar',
    title: 'Bắt Sâu Ngữ Pháp',
    subtitle: 'TOEIC Part 5, Part 6 & Chia động từ',
    emoji: '🐛',
    color: '#4ECDC4',
  },
  {
    id: 'pos',
    title: 'Rương Kho Báu Từ Loại',
    subtitle: 'Phân loại N / V / Adj / Adv & Hậu tố',
    emoji: '💎',
    color: '#6C9BFF',
  },
  {
    id: 'ipa',
    title: 'Nhịp Điệu IPA & Âm Tiết',
    subtitle: 'Đọc phiên âm IPA & Đếm số âm tiết',
    emoji: '🎵',
    color: '#A78BFA',
  },
];

function prioritizeItemsBySrs<T extends { id: string }>(
  items: T[],
  srs: SrsMap,
  weakOnly: boolean
): T[] {
  const now = Date.now();
  const filtered = weakOnly
    ? items.filter((item) => isDueForReview(srs[item.id], now))
    : items;
  const pool = filtered.length > 0 ? filtered : items;

  const getPriorityTier = (id: string): number => {
    const rec = srs[id];
    if (!rec) return 2; // 3. New / unseen item
    if (rec.box === 1 && rec.wrong > 0) return 0; // 1. Recently wrong
    if (isDueForReview(rec, now)) return 1; // 2. Due for review (nextReview <= now)
    if (rec.box >= 4) return 4; // 4. Mastered & not due
    return 3; // In-progress (box 2-3), not yet due
  };

  return shuffle(pool).sort((a, b) => {
    const tierDiff = getPriorityTier(a.id) - getPriorityTier(b.id);
    if (tierDiff !== 0) return tierDiff;
    const boxA = srs[a.id]?.box ?? 1;
    const boxB = srs[b.id]?.box ?? 1;
    return boxA - boxB;
  });
}

function buildQuizQuestions(
  game: MinigameType,
  targetUnits: UnitData[],
  limit: QuizLimit,
  srs: SrsMap,
  weakOnly: boolean
): QuestionCard[] {
  const allVocab = targetUnits.flatMap((u) => u.vocab);
  const allGrammar = targetUnits.flatMap((u) => u.grammar);
  const allPos = targetUnits.flatMap((u) => u.posItems);
  const allIpa = targetUnits.flatMap((u) => u.ipaItems);
  const sliceByLimit = <T,>(items: T[]): T[] => (limit === 'all' ? items : items.slice(0, limit));

  if (game === 'vocab') {
    const pool = sliceByLimit(prioritizeItemsBySrs(allVocab, srs, weakOnly));
    const fallbackVocab = DEFAULT_UNITS.flatMap((u) => u.vocab);
    return pool.map((item) => {
      const usedWords = new Set([item.word.toLowerCase()]);
      const distractors: string[] = [];
      for (const candidate of shuffle(allVocab.filter((v) => v.id !== item.id))) {
        const lower = candidate.word.toLowerCase();
        if (!usedWords.has(lower)) {
          usedWords.add(lower);
          distractors.push(candidate.word);
          if (distractors.length === 3) break;
        }
      }
      if (distractors.length < 3) {
        for (const candidate of shuffle(fallbackVocab)) {
          const lower = candidate.word.toLowerCase();
          if (!usedWords.has(lower)) {
            usedWords.add(lower);
            distractors.push(candidate.word);
            if (distractors.length === 3) break;
          }
        }
      }
      const options = shuffle([item.word, ...distractors]);
      return {
        id: item.id,
        prompt: item.meaning,
        subPrompt: item.type ? `(${item.type})` : undefined,
        speakText: item.word,
        hideAudioBeforeAnswer: true,
        tag: 'Từ vựng TOEIC',
        options,
        answerIndex: options.indexOf(item.word),
        explanation: `${item.word} ${item.ipa || ''} (${item.type}): ${item.meaning}${item.collocation ? ` — Cụm hay gặp: "${item.collocation}"` : ''}`,
      };
    });
  }

  if (game === 'grammar') {
    const pool = sliceByLimit(prioritizeItemsBySrs(allGrammar, srs, weakOnly));
    return pool.map((q) => ({
      id: q.id,
      prompt: q.sentence,
      tag: q.grammarTag,
      options: q.options,
      answerIndex: q.answerIndex,
      explanation: q.explanation,
    }));
  }

  if (game === 'pos') {
    const pool = sliceByLimit(prioritizeItemsBySrs(allPos, srs, weakOnly));
    const posChoices: PartOfSpeech[] = ['Noun', 'Verb', 'Adjective', 'Adverb'];
    return pool.map((p) => ({
      id: p.id,
      prompt: p.word,
      subPrompt: p.suffix ? `Gợi ý hậu tố: ${p.suffix}` : 'Chọn đúng từ loại (Part of Speech)',
      speakText: p.word,
      tag: 'Từ loại & Hậu tố',
      options: posChoices,
      answerIndex: posChoices.indexOf(p.partOfSpeech),
      explanation: `"${p.word}" là ${p.partOfSpeech} (${p.meaning})${p.suffix ? ` — Hậu tố ${p.suffix}` : ''}.`,
    }));
  }

  const pool = sliceByLimit(prioritizeItemsBySrs(allIpa, srs, weakOnly));
  return pool.map((item, idx) => {
    if (idx % 2 === 0) {
      const options = shuffle([item.word, ...item.distractors.slice(0, 3)]);
      return {
        id: item.id,
        prompt: `Phiên âm ${item.ipa} là từ nào?`,
        subPrompt: item.meaning ? `Nghĩa gợi ý: ${item.meaning}` : undefined,
        speakText: item.word,
        tag: 'Nhận diện IPA',
        options,
        answerIndex: options.indexOf(item.word),
        explanation: `${item.word} đọc là ${item.ipa} (${item.syllables} âm tiết, trọng âm: ${item.stress}).`,
      };
    }
    const sylOptions = ['1 âm tiết', '2 âm tiết', '3 âm tiết', '4 âm tiết'];
    return {
      id: item.id,
      prompt: `Từ "${item.word}" (${item.ipa}) có mấy âm tiết?`,
      subPrompt: `Nghe và vỗ nhịp theo âm tiết nhé!`,
      speakText: item.word,
      tag: 'Đếm âm tiết',
      options: sylOptions,
      answerIndex: Math.min(3, Math.max(0, item.syllables - 1)),
      explanation: `"${item.word}" có ${item.syllables} âm tiết — Trọng âm: ${item.stress}.`,
    };
  });
}

export const MinigameArena: React.FC<MinigameArenaProps> = ({
  units,
  selectedUnitId,
  onSelectUnit,
  pet,
  srs,
  fishdex,
  onUpdateFishdex,
  weakOnlyInitial = false,
  initialGame = null,
  onActiveGameChange,
  onAnswerResult,
  onSessionComplete,
}) => {
  const [quizLimit, setQuizLimit] = useState<QuizLimit>(() => loadQuizLimit());
  const [weakOnly, setWeakOnly] = useState(weakOnlyInitial);

  const [initialLaunch] = useState(() => {
    if (!initialGame) {
      return {
        activeGame: null as MinigameType | null,
        questions: [] as QuestionCard[],
        sessionVocab: [] as UnitData['vocab'],
        sessionGrammar: [] as UnitData['grammar'],
      };
    }
    const targetUnits =
      selectedUnitId === 'all' ? units : units.filter((u) => u.id === selectedUnitId);
    const resolved = targetUnits.length > 0 ? targetUnits : units;
    if (initialGame === 'fishing' || initialGame === 'plane') {
      const vocab = prioritizeItemsBySrs(resolved.flatMap((u) => u.vocab), srs, weakOnlyInitial);
      return {
        activeGame: vocab.length > 0 ? initialGame : null,
        questions: [] as QuestionCard[],
        sessionVocab: vocab,
        sessionGrammar: prioritizeItemsBySrs(
          resolved.flatMap((u) => u.grammar),
          srs,
          weakOnlyInitial
        ),
      };
    }
    const qs = buildQuizQuestions(initialGame, resolved, quizLimit, srs, weakOnlyInitial);
    return {
      activeGame: qs.length > 0 ? initialGame : null,
      questions: qs,
      sessionVocab: [] as UnitData['vocab'],
      sessionGrammar: [] as UnitData['grammar'],
    };
  });

  const [activeGame, setActiveGame] = useState<MinigameType | null>(initialLaunch.activeGame);
  const [questions, setQuestions] = useState<QuestionCard[]>(initialLaunch.questions);
  const [sessionVocab, setSessionVocab] = useState<UnitData['vocab']>(initialLaunch.sessionVocab);
  const [sessionGrammar, setSessionGrammar] = useState<UnitData['grammar']>(
    initialLaunch.sessionGrammar
  );
  const [index, setIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [dueCleared, setDueCleared] = useState(0);
  const [petMood, setPetMood] = useState<PetMood>(initialLaunch.activeGame ? 'thinking' : 'happy');
  const [finished, setFinished] = useState(false);
  const [showQuizSettings, setShowQuizSettings] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showQuizSettings) return;
    const onPointerDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowQuizSettings(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQuizSettings(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showQuizSettings]);

  useEffect(() => {
    onActiveGameChange?.(activeGame !== null);
  }, [activeGame, onActiveGameChange]);

  useEffect(() => {
    return () => {
      onActiveGameChange?.(false);
    };
  }, [onActiveGameChange]);

  const resolveUnitsById = (unitId: string): UnitData[] => {
    if (unitId === 'all') return units;
    const found = units.find((u) => u.id === unitId);
    return found ? [found] : units;
  };

  const selectedUnits = useMemo(() => {
    if (selectedUnitId === 'all') return units;
    const found = units.find((u) => u.id === selectedUnitId);
    return found ? [found] : units;
  }, [units, selectedUnitId]);

  const prioritizeBySrs = <T extends { id: string }>(items: T[]): T[] =>
    prioritizeItemsBySrs(items, srs, weakOnly);

  const buildQuestions = (
    game: MinigameType,
    targetUnits: UnitData[] = selectedUnits,
    limit: QuizLimit = quizLimit
  ): QuestionCard[] => buildQuizQuestions(game, targetUnits, limit, srs, weakOnly);

  const startGame = (game: MinigameType, overrideUnitId?: string, overrideLimit?: QuizLimit) => {
    const targetUnits = overrideUnitId ? resolveUnitsById(overrideUnitId) : selectedUnits;
    const targetLimit = overrideLimit ?? quizLimit;
    if (game === 'fishing' || game === 'plane') {
      const vocab = prioritizeBySrs(targetUnits.flatMap((u) => u.vocab));
      if (vocab.length === 0) {
        playSound('wrong');
        return;
      }
      playSound('pop');
      setSessionVocab(vocab);
      setSessionGrammar(prioritizeBySrs(targetUnits.flatMap((u) => u.grammar)));
      setActiveGame(game);
      return;
    }
    const qs = buildQuestions(game, targetUnits, targetLimit);
    if (qs.length === 0) {
      playSound('wrong');
      return;
    }
    playSound('pop');
    setActiveGame(game);
    setQuestions(qs);
    setIndex(0);
    setSelectedOpt(null);
    setCombo(0);
    setScore(0);
    setSessionCoins(0);
    setSessionXp(0);
    setDueCleared(0);
    setFinished(false);
    setPetMood('thinking');
  };

  const handleSelectQuizLimit = (nextLimit: QuizLimit) => {
    playSound('pop');
    setQuizLimit(nextLimit);
    try {
      localStorage.setItem(QUIZ_LIMIT_KEY, String(nextLimit));
    } catch {
      // Ignore storage errors
    }
    if (activeGame && activeGame !== 'fishing' && activeGame !== 'plane') {
      startGame(activeGame, undefined, nextLimit);
    }
  };

  const handleSwitchUnitInGame = (nextUnitId: string) => {
    onSelectUnit(nextUnitId);
    if (activeGame) {
      startGame(activeGame, nextUnitId);
    }
  };

  const renderUnitOptions = () => (
    <>
      <option value="all">Tất cả ({units.length} chương)</option>
      {units.map((u) => (
        <option key={u.id} value={u.id}>
          {u.badge}: {u.title.split(':')[1]?.trim() || u.title}
        </option>
      ))}
    </>
  );

  const handleChoose = useCallback(
    (optIdx: number) => {
      if (selectedOpt !== null) return;
      const current = questions[index];
      if (!current || optIdx < 0 || optIdx >= current.options.length) return;
      const isCorrect = optIdx === current.answerIndex;
      setSelectedOpt(optIdx);

      if (isCorrect) {
        const nextCombo = combo + 1;
        const bonus = nextCombo >= 3 ? 5 : 0;
        if (isDueForReview(srs[current.id])) {
          setDueCleared((d) => d + 1);
        }
        setCombo(nextCombo);
        setScore((s) => s + 1);
        setSessionCoins((c) => c + 10 + bonus);
        setSessionXp((x) => x + 12);
        setPetMood('excited');
        playSound(nextCombo >= 3 ? 'combo' : 'correct');
        onAnswerResult(current.id, true, bonus);
        if (current.speakText) speakEnglish(current.speakText);
      } else {
        setCombo(0);
        setSessionXp((x) => x + 2);
        setPetMood('hungry');
        playSound('wrong');
        onAnswerResult(current.id, false, 0);
      }
    },
    [selectedOpt, questions, index, combo, srs, onAnswerResult]
  );

  const handleNext = useCallback(() => {
    playSound('pop');
    if (index + 1 >= questions.length) {
      setFinished(true);
      setPetMood('excited');
      onSessionComplete(score, questions.length);
      playSound('levelup');
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    } else {
      setIndex((i) => i + 1);
      setSelectedOpt(null);
      setPetMood('thinking');
    }
  }, [index, questions.length, onSessionComplete, score]);

  // Keyboard shortcuts for multiple-choice minigames: 1-4 = choose, Enter = next, H/G = audio
  useEffect(() => {
    if (!activeGame || activeGame === 'fishing' || activeGame === 'plane') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (showQuizSettings) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (finished) {
        if (e.key === 'Enter') {
          e.preventDefault();
          startGame(activeGame);
        }
        return;
      }

      if (e.key >= '1' && e.key <= '4' && selectedOpt === null) {
        e.preventDefault();
        handleChoose(Number(e.key) - 1);
        return;
      }

      if (e.key === 'Enter' && selectedOpt !== null) {
        e.preventDefault();
        handleNext();
        return;
      }

      const currentQ = questions[index];
      const canSpeakNow =
        Boolean(currentQ?.speakText) && (!currentQ?.hideAudioBeforeAnswer || selectedOpt !== null);
      if (canSpeakNow && currentQ?.speakText) {
        if (e.key.toLowerCase() === 'h') {
          e.preventDefault();
          speakEnglish(currentQ.speakText, 'normal');
        } else if (e.key.toLowerCase() === 'g') {
          e.preventDefault();
          speakEnglish(currentQ.speakText, 'slow');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Hub View (Choose Unit & Minigame)
  if (!activeGame) {
    const vocabCount = selectedUnits.reduce((sum, u) => sum + u.vocab.length, 0);
    const grammarCount = selectedUnits.reduce((sum, u) => sum + u.grammar.length, 0);
    const selectedItemIds = selectedUnits.flatMap((u) => [
      ...u.vocab.map((v) => v.id),
      ...u.grammar.map((g) => g.id),
      ...u.posItems.map((p) => p.id),
      ...u.ipaItems.map((i) => i.id),
    ]);
    const dueCount = countDueReviews(srs, selectedItemIds);
    const counts: Record<MinigameType, number> = {
      fishing: vocabCount,
      plane: vocabCount,
      vocab: vocabCount,
      grammar: grammarCount,
      pos: selectedUnits.reduce((sum, u) => sum + u.posItems.length, 0),
      ipa: selectedUnits.reduce((sum, u) => sum + u.ipaItems.length, 0),
    };

    return (
      <div className="minigame-hub">
        <div className="card unit-bar">
          <div className="unit-bar-top">
            <div>
              <h2 className="section-title">🎯 Chọn chương TOEIC 450 muốn ôn</h2>
              <p className="muted-text">
                Tự ưu tiên từ sai gần đây → Due Review → từ mới → Mastery.
                {dueCount > 0 && (
                  <strong style={{ color: '#d97706' }}> • Due Review hôm nay: {dueCount} mục</strong>
                )}
              </p>
            </div>
            <div className="unit-bar-controls">
              <div className="quiz-limit-group" role="group" aria-label="Số lượng câu kiểm tra">
                <span className="quiz-limit-label">Số câu:</span>
                {([10, 20, 'all'] as QuizLimit[]).map((lim) => (
                  <button
                    key={String(lim)}
                    type="button"
                    className={`quiz-limit-pill ${quizLimit === lim ? 'active' : ''}`}
                    onClick={() => handleSelectQuizLimit(lim)}
                  >
                    {lim === 'all' ? 'Full' : lim}
                  </button>
                ))}
              </div>
              <label className="toggle-weak">
                <input type="checkbox" checked={weakOnly} onChange={(e) => setWeakOnly(e.target.checked)} />
                <span>Chỉ ôn Due Review ({dueCount})</span>
              </label>
            </div>
          </div>

          <div className="unit-pills">
            <button
              className={`unit-pill ${selectedUnitId === 'all' ? 'active' : ''}`}
              onClick={() => onSelectUnit('all')}
            >
              🌟 Tất cả ({units.length} chương)
            </button>
            {units.map((u) => (
              <button
                key={u.id}
                className={`unit-pill ${selectedUnitId === u.id ? 'active' : ''}`}
                onClick={() => onSelectUnit(u.id)}
              >
                <span className="dot" style={{ background: u.color }} />
                {u.badge}: {u.title.split(':')[1]?.trim() || u.title}
              </button>
            ))}
          </div>
        </div>

        <div className="games-grid">
          {GAME_META.map((g) => {
            const count = counts[g.id];
            return (
              <div
                key={g.id}
                className={`game-card ${count === 0 ? 'is-disabled' : ''}`}
                role="button"
                tabIndex={count === 0 ? -1 : 0}
                aria-disabled={count === 0}
                onClick={() => {
                  if (count > 0) startGame(g.id);
                }}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && count > 0) {
                    e.preventDefault();
                    startGame(g.id);
                  }
                }}
                style={{ borderTop: `5px solid ${g.color}` }}
              >
                <div className="game-card-top">
                  <div className="game-card-emoji">{g.emoji}</div>
                  {g.badgeText && <span className="new-game-badge">{g.badgeText}</span>}
                </div>
                <h3>{g.title}</h3>
                <p>{g.subtitle}</p>
                <div className="game-card-footer">
                  <span className="game-count-badge">
                    {count > 0 ? `Sẵn sàng • ${count} câu/từ` : 'Chưa có dữ liệu ở chương này'}
                  </span>
                  <select
                    className="unit-scope-select unit-scope-select--card"
                    value={selectedUnitId}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      playSound('pop');
                      onSelectUnit(e.target.value);
                    }}
                    aria-label={`Chọn chương cho ${g.title}`}
                    title="Chọn Unit riêng hoặc chọn Tất cả"
                  >
                    {renderUnitOptions()}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Dedicated Typing Minigames (uses frozen session pools so SRS updates never reshuffle mid-round)
  if (activeGame === 'fishing') {
    return (
      <div className="ingame-wrap">
        <div className="ingame-unit-bar">
          <span className="ingame-unit-label">📘 Phạm vi câu cá ({sessionVocab.length} từ):</span>
          <select
            className="unit-scope-select"
            value={selectedUnitId}
            onChange={(e) => handleSwitchUnitInGame(e.target.value)}
            aria-label="Đổi chương đang ôn trong Câu Cá"
          >
            {renderUnitOptions()}
          </select>
        </div>
        <FishingGame
          key={`fishing-${selectedUnitId}`}
          vocabPool={sessionVocab}
          grammarPool={sessionGrammar}
          pet={pet}
          srs={srs}
          fishdex={fishdex}
          onUpdateFishdex={onUpdateFishdex}
          onAnswerResult={onAnswerResult}
          onSessionComplete={onSessionComplete}
          onExit={() => setActiveGame(null)}
        />
      </div>
    );
  }

  if (activeGame === 'plane') {
    return (
      <div className="ingame-wrap">
        <div className="ingame-unit-bar">
          <span className="ingame-unit-label">📘 Phạm vi bắn chữ ({sessionVocab.length} từ):</span>
          <select
            className="unit-scope-select"
            value={selectedUnitId}
            onChange={(e) => handleSwitchUnitInGame(e.target.value)}
            aria-label="Đổi chương đang ôn trong Bay Máy Bay"
          >
            {renderUnitOptions()}
          </select>
        </div>
        <PlaneGame
          key={`plane-${selectedUnitId}`}
          vocabPool={sessionVocab}
          pet={pet}
          srs={srs}
          onAnswerResult={onAnswerResult}
          onSessionComplete={onSessionComplete}
          onExit={() => setActiveGame(null)}
        />
      </div>
    );
  }

  // Finished Summary View
  if (finished) {
    const accuracy = Math.round((score / Math.max(1, questions.length)) * 100);
    const earnedSnacks = calculateSessionSnacks(score);
    return (
      <div className="card result-card">
        <Trophy size={48} className="trophy-icon" />
        <h2>Hoàn thành màn chơi! 🎉</h2>
        <ChibiPet petType={pet.petType} mood="excited" equippedHat={pet.equippedHat} size={170} />
        <p className="result-score">
          Đúng <strong>{score}/{questions.length}</strong> câu • Accuracy: <strong>{accuracy}%</strong>
          {dueCleared > 0 && (
            <> • Due Review đã cứu: <strong>{dueCleared}</strong> mục</>
          )}
        </p>
        <div className="reward-pills">
          <span className="reward-pill">🎯 Accuracy {accuracy}%</span>
          <span className="reward-pill">🔥 Due Review: {dueCleared}</span>
          <span className="reward-pill">🪙 +{sessionCoins} Xu</span>
          <span className="reward-pill">🍪 +{earnedSnacks} Bánh thưởng</span>
          <span className="reward-pill">⭐ +{sessionXp} XP</span>
        </div>
        <div className="result-actions">
          <button className="btn btn-mint" onClick={() => startGame(activeGame)}>
            <RotateCcw size={18} /> Chơi ván nữa <kbd className="btn-kbd kbd-desktop">Enter</kbd>
          </button>
          <button className="btn btn-purple" onClick={() => setActiveGame(null)}>
            <ArrowLeft size={18} /> Chọn trò khác
          </button>
        </div>
      </div>
    );
  }

  // Active Question View
  const q = questions[index];
  const progressPct = Math.round(((index + (selectedOpt !== null ? 1 : 0)) / questions.length) * 100);

  return (
    <div className="arena-container">
      <div className="arena-top">
        <button
          type="button"
          className="btn-ghost arena-exit-btn"
          onClick={() => {
            setShowQuizSettings(false);
            setActiveGame(null);
          }}
        >
          <ArrowLeft size={16} />
          <span>Thoát</span>
        </button>

        <div className="progress-wrap">
          <div className="bar-track">
            <div className="bar-fill xp-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="progress-text">
            {index + 1}/{questions.length}
          </span>
        </div>

        {combo >= 2 && (
          <span className="combo-badge">
            <Sparkles size={13} /> x{combo}
          </span>
        )}

        <div className="arena-settings-wrap" ref={settingsRef}>
          <button
            type="button"
            className={`arena-settings-btn ${showQuizSettings ? 'is-open' : ''}`}
            aria-label="Tùy chọn bài làm"
            aria-expanded={showQuizSettings}
            onClick={() => {
              playSound('pop');
              setShowQuizSettings((s) => !s);
            }}
          >
            <Settings2 size={16} />
          </button>

          {showQuizSettings && (
            <div className="arena-settings-popover" role="dialog" aria-label="Tùy chọn bài làm">
              <div className="arena-pop-section">
                <label className="arena-pop-label" htmlFor="arena-unit-select">
                  Phạm vi chương
                </label>
                <select
                  id="arena-unit-select"
                  className="unit-scope-select arena-pop-select"
                  value={selectedUnitId}
                  onChange={(e) => {
                    setShowQuizSettings(false);
                    handleSwitchUnitInGame(e.target.value);
                  }}
                >
                  {renderUnitOptions()}
                </select>
              </div>
              <div className="arena-pop-section">
                <span className="arena-pop-label">Số lượng câu</span>
                <div className="quiz-limit-group" role="group" aria-label="Số lượng câu">
                  {([10, 20, 'all'] as QuizLimit[]).map((lim) => (
                    <button
                      key={String(lim)}
                      type="button"
                      className={`quiz-limit-pill ${quizLimit === lim ? 'active' : ''}`}
                      onClick={() => {
                        setShowQuizSettings(false);
                        handleSelectQuizLimit(lim);
                      }}
                    >
                      {lim === 'all' ? 'Full' : `${lim} câu`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card question-card">
        <div className="question-header">
          <span className="tag-badge">{q.tag}</span>
          {q.speakText && (!q.hideAudioBeforeAnswer || selectedOpt !== null) && (
            <div className="fc-audio-group">
              <button
                type="button"
                className="btn-audio"
                onClick={() => speakEnglish(q.speakText!, 'normal')}
                title="Nghe chuẩn (Phím H)"
              >
                <Volume2 size={16} />
                <span>Nghe</span>
                <kbd className="kbd-desktop">H</kbd>
              </button>
              <button
                type="button"
                className="btn-audio slow"
                onClick={() => speakEnglish(q.speakText!, 'slow')}
                title="Đọc chậm (Phím G)"
              >
                <Gauge size={16} />
                <span>Chậm</span>
                <kbd className="kbd-desktop">G</kbd>
              </button>
            </div>
          )}
        </div>

        <div className="question-body-row">
          <div className="question-text-area">
            <h2 className="question-prompt">{q.prompt}</h2>
            {q.subPrompt && <p className="question-sub">{q.subPrompt}</p>}
          </div>
          <div className="arena-pet">
            <ChibiPet petType={pet.petType} mood={petMood} equippedHat={pet.equippedHat} size={115} />
          </div>
        </div>

        <div className="options-grid">
          {q.options.map((opt, idx) => {
            let stateClass = '';
            if (selectedOpt !== null) {
              if (idx === q.answerIndex) stateClass = 'correct';
              else if (idx === selectedOpt) stateClass = 'wrong';
            }
            return (
              <button
                key={idx}
                className={`option-btn ${stateClass}`}
                onClick={() => handleChoose(idx)}
                disabled={selectedOpt !== null}
              >
                <span className="opt-letter">{idx + 1}</span>
                <span className="opt-label">{opt}</span>
              </button>
            );
          })}
        </div>

        {selectedOpt !== null && (
          <div className={`feedback-box ${selectedOpt === q.answerIndex ? 'ok' : 'err'}`}>
            <div className="feedback-title">
              {selectedOpt === q.answerIndex ? (
                <><CheckCircle2 size={18} /> Chính xác</>
              ) : (
                <><XCircle size={18} /> Chưa đúng — xem mẹo ghi nhớ</>
              )}
            </div>
            <p className="feedback-text">{q.explanation}</p>
            <button type="button" className="btn btn-pink feedback-next-btn" onClick={handleNext}>
              <span>{index + 1 >= questions.length ? 'Xem phần thưởng' : 'Câu tiếp theo →'}</span>
              <kbd className="btn-kbd kbd-desktop">Enter</kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
