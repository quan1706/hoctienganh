import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Keyboard,
  Layers,
  Lightbulb,
  List,
  RotateCcw,
  Search,
  Settings2,
  Shuffle,
  Trophy,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type { PetMood, PetState, SrsMap, UnitData, VocabItem } from '../types';
import { ChibiPet } from './ChibiPet';
import { IpaPronunciationStudio } from './IpaPronunciationStudio';
import { playSound, speakEnglish } from '../utils/sound';
import { matchEnglishAnswer, matchVietnameseAnswer } from '../utils/textMatch';

export type FlashcardRating = 'forgot' | 'hard' | 'mastered';

interface FlashcardDeckProps {
  unit: UnitData;
  srs: SrsMap;
  pet: PetState;
  onRateCard: (vocabId: string, rating: FlashcardRating) => void;
  onOpenVocabList?: () => void;
}

function shuffleList<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const FC_PROGRESS_STORAGE_KEY = 'chibi_toeic_fc_progress_v1';
const CHUNK_SIZE = 20;

interface SavedFcPosition {
  index: number;
  cardId?: string;
}

function loadSavedPositions(): Record<string, SavedFcPosition> {
  try {
    const raw = localStorage.getItem(FC_PROGRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SavedFcPosition>) : {};
  } catch {
    return {};
  }
}

function saveUnitPosition(unitId: string, index: number, cardId?: string): void {
  try {
    const all = loadSavedPositions();
    all[unitId] = { index, cardId };
    localStorage.setItem(FC_PROGRESS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function resolveRestoredIndex(unitId: string, cards: VocabItem[]): number {
  if (cards.length === 0) return 0;
  const saved = loadSavedPositions()[unitId];
  if (!saved) return 0;
  if (saved.cardId) {
    const byId = cards.findIndex((c) => c.id === saved.cardId);
    if (byId >= 0) return byId;
  }
  return Math.max(0, Math.min(cards.length - 1, saved.index ?? 0));
}

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({
  unit,
  srs,
  pet,
  onRateCard,
  onOpenVocabList,
}) => {
  const [practiceMode, setPracticeMode] = useState<'flip' | 'type'>('flip');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [reverseSide, setReverseSide] = useState(false); // false: EN -> VI, true: VI -> EN
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [showIndexModal, setShowIndexModal] = useState(false);
  const [showIpaModal, setShowIpaModal] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChunk, setSelectedChunk] = useState<number | 'all'>('all');

  // Typing practice states
  const [typedInput, setTypedInput] = useState('');
  const [typeStatus, setTypeStatus] = useState<'idle' | 'correct' | 'wrong' | 'revealed'>('idle');
  const [hintLevel, setHintLevel] = useState(0);
  const typingInputRef = useRef<HTMLInputElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleCardTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleCardTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    if (!t) return;

    const deltaX = t.clientX - start.x;
    const deltaY = t.clientY - start.y;

    // Only swipe card when clearly horizontal (|deltaX| > 60px & > |deltaY| * 1.5)
    if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      if (deltaX < 0 && index + 1 < queue.length) {
        playSound('pop');
        setFlipped(false);
        setIndex((i) => i + 1);
      } else if (deltaX > 0 && index > 0) {
        playSound('pop');
        setFlipped(false);
        setIndex((i) => i - 1);
      }
    }
  };

  const initialCards = useMemo(() => {
    const base = unmasteredOnly
      ? unit.vocab.filter((v) => (srs[v.id]?.box ?? 0) < 4)
      : unit.vocab;
    const pool = base.length > 0 ? base : unit.vocab;
    return shuffleSeed > 0 ? shuffleList(pool) : pool;
    // Intentionally rebuild only when switching unit, filter, or clicking Shuffle (not mid-session SRS updates)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id, unmasteredOnly, shuffleSeed]);

  const canPersistPosition = !unmasteredOnly && shuffleSeed === 0;

  const [queue, setQueue] = useState<VocabItem[]>(initialCards);
  const [index, setIndex] = useState<number>(() =>
    canPersistPosition ? resolveRestoredIndex(unit.id, initialCards) : 0
  );
  const [flipped, setFlipped] = useState(false);
  const [sessionStats, setSessionStats] = useState({ mastered: 0, hard: 0, forgot: 0 });
  const [petMood, setPetMood] = useState<PetMood>('happy');
  const [finished, setFinished] = useState(false);

  // Reset queue whenever unit / filter / shuffle changes (restoring saved position for default unit view)
  useEffect(() => {
    setQueue(initialCards);
    setIndex(canPersistPosition ? resolveRestoredIndex(unit.id, initialCards) : 0);
    setFlipped(false);
    setSessionStats({ mastered: 0, hard: 0, forgot: 0 });
    setFinished(false);
    setPetMood('happy');
    setShowIndexModal(false);
  }, [initialCards, canPersistPosition, unit.id]);

  const current = queue[index];

  // Auto-save current card position per unit so reload resumes where the learner left off
  useEffect(() => {
    if (!canPersistPosition || finished || !current) return;
    saveUnitPosition(unit.id, index, current.id);
  }, [canPersistPosition, finished, unit.id, index, current]);

  // Close index, IPA modal or settings popover on Escape / outside click
  useEffect(() => {
    if (!showIndexModal && !showIpaModal && !showSettingsMenu) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIndexModal(false);
        setShowIpaModal(false);
        setShowSettingsMenu(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        showSettingsMenu &&
        settingsMenuRef.current &&
        !settingsMenuRef.current.contains(e.target as Node)
      ) {
        setShowSettingsMenu(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onEsc);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [showIndexModal, showIpaModal, showSettingsMenu]);

  // Reset typing state whenever card, direction, or mode changes
  useEffect(() => {
    setTypedInput('');
    setTypeStatus('idle');
    setHintLevel(0);
  }, [index, unit.id, reverseSide, practiceMode, queue]);

  // Auto-focus typing input when in typing mode and ready for input
  useEffect(() => {
    if (practiceMode === 'type' && typeStatus === 'idle' && !finished && !showIndexModal) {
      typingInputRef.current?.focus();
    }
  }, [practiceMode, typeStatus, finished, showIndexModal, index, reverseSide]);

  // Auto-speak English word when moving to a new card (if enabled & front shows English)
  useEffect(() => {
    if (!current || finished || !autoSpeak) return;
    if (!reverseSide) {
      speakEnglish(current.word);
    }
  }, [index, current, finished, autoSpeak, reverseSide]);

  const handleCheckTyping = useCallback(() => {
    if (!current || typeStatus !== 'idle') return;
    if (!typedInput.trim()) return;
    const isOk = reverseSide
      ? matchEnglishAnswer(typedInput, current.word)
      : matchVietnameseAnswer(typedInput, current.meaning);
    if (isOk) {
      setTypeStatus('correct');
      playSound('correct');
      setPetMood('excited');
    } else {
      setTypeStatus('wrong');
      playSound('wrong');
      setPetMood('hungry');
    }
    if (reverseSide && autoSpeak) {
      speakEnglish(current.word);
    }
  }, [current, typeStatus, typedInput, reverseSide, autoSpeak]);

  const handleRevealTyping = useCallback(() => {
    if (!current || typeStatus !== 'idle') return;
    setTypeStatus('revealed');
    playSound('pop');
    setPetMood('thinking');
    if (reverseSide && autoSpeak) {
      speakEnglish(current.word);
    }
  }, [current, typeStatus, reverseSide, autoSpeak]);

  const handleRetryTyping = useCallback(() => {
    playSound('pop');
    setTypedInput('');
    setTypeStatus('idle');
    setTimeout(() => typingInputRef.current?.focus(), 0);
  }, []);

  const buildTypingHint = useCallback((item: VocabItem, isViToEn: boolean, level: number) => {
    if (level <= 0) return null;
    if (isViToEn) {
      const words = item.word.split(' ');
      const masked = words
        .map((w) => {
          const reveal = Math.min(w.length, level);
          const head = w.slice(0, reveal);
          const tail = w
            .slice(reveal)
            .split('')
            .map((ch) => (/[a-zA-Z]/.test(ch) ? '_' : ch))
            .join(' ');
          return tail ? `${head.split('').join(' ')} ${tail}` : head.split('').join(' ');
        })
        .join('   ');
      const ipaExtra = level >= 2 && item.ipa ? ` • ${item.ipa}` : '';
      return `${masked} (${item.word.replace(/\s+/g, '').length} chữ cái)${ipaExtra}`;
    } else {
      const cleanMeaning = item.meaning.replace(/\([^)]*\)/g, '').trim();
      const firstSegment = cleanMeaning.split(/[,;/]/)[0].trim();
      const words = firstSegment.split(/\s+/);
      const reveal = Math.min(words.length, level);
      const shown = words.slice(0, reveal).join(' ');
      return reveal < words.length ? `${shown} ... (${words.length} từ)` : shown;
    }
  }, []);

  const handleFlip = useCallback(() => {
    playSound('pop');
    setFlipped((f) => {
      const next = !f;
      if (next && reverseSide && current && autoSpeak) {
        speakEnglish(current.word);
      }
      return next;
    });
  }, [reverseSide, current, autoSpeak]);

  const handleRate = useCallback(
    (rating: FlashcardRating) => {
      if (!current) return;
      onRateCard(current.id, rating);

      setSessionStats((prev) => ({
        ...prev,
        [rating]: prev[rating] + 1,
      }));

      if (rating === 'mastered') {
        playSound('correct');
        setPetMood('excited');
      } else if (rating === 'hard') {
        playSound('pop');
        setPetMood('thinking');
      } else {
        playSound('wrong');
        setPetMood('hungry');
      }

      // If "Chưa nhớ", re-queue the card at the end of the session to practice again!
      let nextQueue = queue;
      if (rating === 'forgot') {
        nextQueue = [...queue, current];
        setQueue(nextQueue);
      }

      if (index + 1 >= nextQueue.length) {
        setFinished(true);
        setPetMood('excited');
        playSound('levelup');
        confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
      } else {
        setFlipped(false);
        setIndex((i) => i + 1);
      }
    },
    [current, onRateCard, queue, index]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished || showIndexModal || showIpaModal) return;

      // Typing mode keyboard shortcuts (100% mouse-free flow)
      if (practiceMode === 'type') {
        const isInputFocused = (e.target as HTMLElement)?.tagName === 'INPUT';

        if (typeStatus === 'idle') {
          // ArrowLeft / ArrowRight: skip to prev/next card when input is empty (or anytime with Ctrl/Alt)
          if (e.key === 'ArrowLeft' && index > 0 && (!isInputFocused || !typedInput || e.ctrlKey || e.altKey)) {
            e.preventDefault();
            playSound('pop');
            setIndex((i) => i - 1);
          } else if (
            e.key === 'ArrowRight' &&
            index + 1 < queue.length &&
            (!isInputFocused || !typedInput || e.ctrlKey || e.altKey)
          ) {
            e.preventDefault();
            playSound('pop');
            setIndex((i) => i + 1);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            playSound('pop');
            setHintLevel((h) => h + 1);
            typingInputRef.current?.focus();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            handleRevealTyping();
          } else if (e.altKey && e.key.toLowerCase() === 'h' && current) {
            e.preventDefault();
            speakEnglish(current.word, 'normal');
          } else if (e.altKey && e.key.toLowerCase() === 'g' && current) {
            e.preventDefault();
            speakEnglish(current.word, 'slow');
          }
          return;
        }

        // Result screen (typeStatus !== 'idle')
        if (e.key === 'Enter') {
          e.preventDefault();
          if (typeStatus === 'correct') {
            handleRate(hintLevel > 0 ? 'hard' : 'mastered');
          } else {
            handleRate('forgot');
          }
        } else if (e.key.toLowerCase() === 'r' && typeStatus !== 'correct') {
          e.preventDefault();
          handleRetryTyping();
        } else if (e.key === '1') {
          e.preventDefault();
          handleRate('forgot');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('hard');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('mastered');
        } else if (e.key.toLowerCase() === 'h' && current) {
          e.preventDefault();
          speakEnglish(current.word, 'normal');
        } else if (e.key.toLowerCase() === 'g' && current) {
          e.preventDefault();
          speakEnglish(current.word, 'slow');
        } else if (e.key === 'ArrowLeft' && index > 0) {
          e.preventDefault();
          playSound('pop');
          setIndex((i) => i - 1);
        } else if (e.key === 'ArrowRight' && index + 1 < queue.length) {
          e.preventDefault();
          playSound('pop');
          setIndex((i) => i + 1);
        }
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key.toLowerCase() === 'h' && current) {
        e.preventDefault();
        speakEnglish(current.word, 'normal');
      } else if (e.key.toLowerCase() === 'g' && current) {
        e.preventDefault();
        speakEnglish(current.word, 'slow');
      } else if (e.key === '1') {
        e.preventDefault();
        handleRate('forgot');
      } else if (e.key === '2') {
        e.preventDefault();
        handleRate('hard');
      } else if (e.key === '3') {
        e.preventDefault();
        handleRate('mastered');
      } else if (e.key === 'ArrowLeft' && index > 0) {
        e.preventDefault();
        setFlipped(false);
        setIndex((i) => i - 1);
      } else if (e.key === 'ArrowRight' && index + 1 < queue.length) {
        e.preventDefault();
        setFlipped(false);
        setIndex((i) => i + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    finished,
    showIndexModal,
    showIpaModal,
    practiceMode,
    typeStatus,
    typedInput,
    hintLevel,
    handleFlip,
    handleRate,
    handleRevealTyping,
    handleRetryTyping,
    index,
    queue.length,
    current,
  ]);

  const jumpToCard = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(queue.length - 1, targetIdx));
    playSound('pop');
    setIndex(clamped);
    setFlipped(false);
    setShowIndexModal(false);
  };

  const openIndexModal = () => {
    playSound('pop');
    setSearchQuery('');
    setSelectedChunk(queue.length > CHUNK_SIZE ? Math.floor(index / CHUNK_SIZE) : 'all');
    setShowIndexModal(true);
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (queue.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / rect.width));
    jumpToCard(Math.floor(ratio * queue.length));
  };

  const handleRestart = () => {
    playSound('pop');
    if (canPersistPosition) {
      saveUnitPosition(unit.id, 0, initialCards[0]?.id);
    }
    setQueue(initialCards);
    setIndex(0);
    setFlipped(false);
    setSessionStats({ mastered: 0, hard: 0, forgot: 0 });
    setFinished(false);
    setPetMood('happy');
  };

  if (unit.vocab.length === 0) {
    return (
      <div className="card">
        <p className="muted-text">Chương này chưa có từ vựng nào để tạo thẻ ghi nhớ.</p>
      </div>
    );
  }

  if (finished) {
    const earnedCoins = sessionStats.mastered * 5 + sessionStats.hard * 3;
    return (
      <div className="card result-card">
        <Trophy size={48} className="trophy-icon" />
        <h2>Hoàn thành bộ Thẻ Ghi Nhớ! 🃏</h2>
        <ChibiPet petType={pet.petType} mood="excited" equippedHat={pet.equippedHat} size={150} />
        <p className="result-score">
          😎 Đã thuộc: <strong>{sessionStats.mastered}</strong> • 🤔 Hơi nhớ:{' '}
          <strong>{sessionStats.hard}</strong> • 😵 Ôn lại: <strong>{sessionStats.forgot}</strong>
        </p>
        <div className="reward-pills">
          <span className="reward-pill">🪙 +{earnedCoins} Xu</span>
          <span className="reward-pill">⭐ +{sessionStats.mastered * 6 + sessionStats.hard * 4} XP</span>
        </div>
        <div className="result-actions">
          <button className="btn btn-mint" onClick={handleRestart}>
            <RotateCcw size={17} /> Học lại bộ thẻ
          </button>
          <button
            className="btn btn-purple"
            onClick={() => {
              playSound('pop');
              setShuffleSeed((s) => s + 1);
            }}
          >
            <Shuffle size={17} /> Xáo trộn & học lại
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const srsBox = srs[current.id]?.box ?? 0;
  const progressPct = Math.round(((index + 1) / queue.length) * 100);
  const chunkCount = Math.ceil(queue.length / CHUNK_SIZE);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const numericQuery = /^\d+$/.test(normalizedQuery) ? parseInt(normalizedQuery, 10) : null;

  const indexedCards = queue.map((item, idx) => ({ item, idx }));
  const filteredIndexCards = indexedCards.filter(({ item, idx }) => {
    if (normalizedQuery) {
      if (numericQuery !== null) {
        return String(idx + 1).includes(normalizedQuery);
      }
      return (
        item.word.toLowerCase().includes(normalizedQuery) ||
        item.meaning.toLowerCase().includes(normalizedQuery)
      );
    }
    if (selectedChunk === 'all' || chunkCount <= 1) return true;
    const start = selectedChunk * CHUNK_SIZE;
    return idx >= start && idx < start + CHUNK_SIZE;
  });

  return (
    <div className="flashcard-wrap">
      {/* Strictly 1-Row Compact Flashcard Control Bar */}
      <div className="card flashcard-toolbar fc-toolbar-single">
        <div className="fc-mode-switch" role="tablist" aria-label="Chế độ học thẻ">
          <button
            type="button"
            role="tab"
            aria-selected={practiceMode === 'flip'}
            className={`fc-mode-btn ${practiceMode === 'flip' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setPracticeMode('flip');
            }}
          >
            <Layers size={14} /> Lật thẻ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={practiceMode === 'type'}
            className={`fc-mode-btn ${practiceMode === 'type' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setPracticeMode('type');
              setFlipped(false);
            }}
          >
            <Keyboard size={14} /> Luyện gõ
          </button>
        </div>

        <div className="fc-toolbar-icons">
          <button
            type="button"
            className={`fc-tool-icon-btn ${reverseSide ? 'is-active' : ''}`}
            onClick={() => {
              playSound('pop');
              setReverseSide((r) => !r);
              setFlipped(false);
            }}
            aria-label={reverseSide ? 'Đang: Việt sang Anh (bấm để đảo)' : 'Đang: Anh sang Việt (bấm để đảo)'}
            title={reverseSide ? 'Đang: Việt → Anh (bấm đảo lại)' : 'Đảo chiều Anh → Việt / Việt → Anh'}
          >
            <ArrowLeftRight size={16} />
          </button>

          <button
            type="button"
            className="fc-tool-icon-btn"
            onClick={() => {
              playSound('pop');
              setShuffleSeed((s) => s + 1);
            }}
            aria-label="Xáo trộn thứ tự thẻ"
            title="Xáo trộn bài"
          >
            <Shuffle size={16} />
          </button>

          <div className="fc-settings-wrap" ref={settingsMenuRef}>
            <button
              type="button"
              className={`fc-tool-icon-btn ${showSettingsMenu || unmasteredOnly ? 'is-active' : ''}`}
              onClick={() => {
                playSound('pop');
                setShowSettingsMenu((v) => !v);
              }}
              aria-haspopup="menu"
              aria-expanded={showSettingsMenu}
              aria-label="Cài đặt thẻ ghi nhớ"
              title="Cài đặt: Tự đọc, Chưa thuộc, Bảng IPA & Danh sách từ"
            >
              <Settings2 size={16} />
              {unmasteredOnly && <span className="fc-active-dot" aria-hidden="true" />}
            </button>

            {showSettingsMenu && (
              <div className="fc-settings-popover" role="menu">
                <label className="fc-pop-toggle">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                  />
                  <Volume2 size={15} />
                  <span>Tự đọc phát âm</span>
                </label>
                <label className="fc-pop-toggle">
                  <input
                    type="checkbox"
                    checked={unmasteredOnly}
                    onChange={(e) => setUnmasteredOnly(e.target.checked)}
                  />
                  <span>🎯 Chỉ từ chưa thuộc</span>
                </label>
                <div className="fc-pop-divider" />
                <button
                  type="button"
                  role="menuitem"
                  className="fc-pop-action"
                  onClick={() => {
                    playSound('pop');
                    setShowSettingsMenu(false);
                    setShowIpaModal(true);
                  }}
                >
                  <BookOpen size={15} />
                  <span>Tra nhanh Bảng IPA</span>
                </button>
                {onOpenVocabList && (
                  <button
                    type="button"
                    role="menuitem"
                    className="fc-pop-action"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      onOpenVocabList();
                    }}
                  >
                    <List size={15} />
                    <span>Danh sách từ ({unit.vocab.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress Row */}
      <div className="fc-progress-row">
        <button
          type="button"
          className="hud-icon-btn"
          disabled={index === 0}
          onClick={() => {
            setFlipped(false);
            setIndex((i) => Math.max(0, i - 1));
          }}
          aria-label="Thẻ trước"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="progress-wrap">
          <div
            className="bar-track bar-track--clickable"
            onClick={handleProgressBarClick}
            title="Bấm vào thanh tiến độ để tua nhanh tới vị trí thẻ"
          >
            <div className="bar-fill xp-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <button
            type="button"
            className="fc-jump-btn"
            onClick={openIndexModal}
            title="Mở mục lục để chọn nhanh vị trí thẻ ghi nhớ"
          >
            <span>
              Thẻ {index + 1} / {queue.length}
            </span>
            <ChevronDown size={15} />
          </button>
        </div>

        <button
          type="button"
          className="hud-icon-btn"
          disabled={index + 1 >= queue.length}
          onClick={() => {
            setFlipped(false);
            setIndex((i) => Math.min(queue.length - 1, i + 1));
          }}
          aria-label="Thẻ sau"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {practiceMode === 'type' ? (
        /* Typing Practice Card */
        <div
          className={`fc-typing-card ${typeStatus !== 'idle' ? `status-${typeStatus}` : ''}`}
          onTouchStart={handleCardTouchStart}
          onTouchEnd={handleCardTouchEnd}
        >
          <div className="fc-face-top">
            <span className="tag-badge">
              {reverseSide
                ? '⌨️ Nhìn Việt → Gõ tiếng Anh'
                : '⌨️ Nhìn Anh → Gõ nghĩa tiếng Việt'}
            </span>
            <span className="srs-stars" title={`Cấp độ ghi nhớ SRS: ${srsBox}/5`}>
              {'★'.repeat(srsBox)}
              {'☆'.repeat(5 - srsBox)}
            </span>
          </div>

          <div className="fc-typing-prompt">
            <h2 className="fc-main-word">
              {reverseSide ? current.meaning : current.word}
            </h2>
            <p className="fc-sub-meta">
              ({current.type})
              {!reverseSide && current.ipa ? ` • ${current.ipa}` : ''}
            </p>

            {(!reverseSide || typeStatus !== 'idle') && (
              <div className="fc-audio-group">
                <button
                  type="button"
                  className="btn-audio"
                  onClick={() => speakEnglish(current.word, 'normal')}
                >
                  <Volume2 size={16} /> Nghe chuẩn
                </button>
                <button
                  type="button"
                  className="btn-audio slow"
                  onClick={() => speakEnglish(current.word, 'slow')}
                >
                  🐢 Đọc chậm
                </button>
              </div>
            )}
          </div>

          {hintLevel > 0 && typeStatus === 'idle' && (
            <div className="fc-typing-hint-banner">
              <Lightbulb size={15} />
              <span>
                Gợi ý: <strong>{buildTypingHint(current, reverseSide, hintLevel)}</strong>
              </span>
            </div>
          )}

          {typeStatus === 'idle' ? (
            <form
              className="fc-typing-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckTyping();
              }}
            >
              <input
                ref={typingInputRef}
                type="text"
                className="fc-typing-input"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={
                  reverseSide
                    ? 'Gõ từ tiếng Anh rồi nhấn Enter...'
                    : 'Gõ nghĩa tiếng Việt (có dấu hoặc không dấu) rồi nhấn Enter...'
                }
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />

              <div className="fc-typing-actions">
                <button
                  type="submit"
                  className="btn btn-mint"
                  disabled={!typedInput.trim()}
                >
                  <CheckCircle2 size={17} /> Kiểm tra <kbd>Enter</kbd>
                </button>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => {
                    playSound('pop');
                    setHintLevel((h) => h + 1);
                    typingInputRef.current?.focus();
                  }}
                >
                  <Lightbulb size={16} /> Gợi ý <kbd>↑</kbd>
                </button>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={handleRevealTyping}
                >
                  <Eye size={16} /> Xem đáp án <kbd>↓</kbd>
                </button>
              </div>
              <div className="fc-face-footer">
                <span>
                  <kbd>←</kbd> <kbd>→</kbd> chuyển thẻ khi ô trống • <kbd>↑</kbd> gợi ý • <kbd>↓</kbd> xem đáp án • <kbd>Enter</kbd> kiểm tra
                </span>
              </div>
            </form>
          ) : (
            <div className="fc-typing-result">
              <div className={`fc-typing-banner ${typeStatus === 'correct' ? 'is-correct' : 'is-wrong'}`}>
                <div className="fc-typing-banner-left">
                  {typeStatus === 'correct' ? (
                    <span className="fc-typing-verdict">
                      <CheckCircle2 size={18} /> Chính xác!
                    </span>
                  ) : typeStatus === 'revealed' ? (
                    <span className="fc-typing-verdict">
                      <Eye size={18} /> Đáp án thẻ này:
                    </span>
                  ) : (
                    <span className="fc-typing-verdict">
                      <XCircle size={18} /> Chưa khớp — Bạn gõ: “{typedInput}”
                    </span>
                  )}

                  <div className="fc-typing-answer-detail">
                    <p className="fc-typing-correct-main">
                      <strong>{current.word}</strong>{' '}
                      {current.ipa && <span className="vocab-ipa">{current.ipa}</span>}{' '}
                      <span className="vocab-type">({current.type})</span>
                    </p>
                    <p className="fc-typing-correct-meaning">👉 {current.meaning}</p>
                    {current.collocation && (
                      <p className="fc-extra-chip">
                        💡 Cụm từ: <strong>{current.collocation}</strong>
                      </p>
                    )}
                    {current.example && <p className="fc-example">“{current.example}”</p>}
                  </div>
                </div>

                <div className="fc-chibi-side">
                  <ChibiPet
                    petType={pet.petType}
                    mood={petMood}
                    equippedHat={pet.equippedHat}
                    size={90}
                  />
                </div>
              </div>

              <div className="fc-typing-next-row">
                {typeStatus === 'correct' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-mint"
                      onClick={() => handleRate(hintLevel > 0 ? 'hard' : 'mastered')}
                    >
                      {hintLevel > 0
                        ? 'Tiếp tục (Hơi nhớ +3 🪙)'
                        : 'Tiếp tục (Đã thuộc +5 🪙)'}{' '}
                      <kbd>Enter</kbd>
                    </button>
                    {hintLevel === 0 && (
                      <button
                        type="button"
                        className="btn btn-soft"
                        onClick={() => handleRate('hard')}
                      >
                        🤔 Hơi nhớ (+3 🪙) <kbd>2</kbd>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={handleRetryTyping}
                    >
                      <RotateCcw size={15} /> Gõ lại <kbd>R</kbd>
                    </button>
                    <button
                      type="button"
                      className="btn fc-typing-forgot-btn"
                      onClick={() => handleRate('forgot')}
                    >
                      😵 Chưa nhớ • Thẻ tiếp <kbd>Enter</kbd>
                    </button>
                    {typeStatus === 'wrong' && (
                      <button
                        type="button"
                        className="btn btn-soft"
                        onClick={() => handleRate('mastered')}
                        title="Dùng nếu bạn gõ nghĩa đồng nghĩa đúng"
                      >
                        ✅ Vẫn tính đúng <kbd>3</kbd>
                      </button>
                    )}
                  </>
                )}
              </div>
              <div className="fc-face-footer">
                <span>
                  <kbd>Enter</kbd> tiếp tục • <kbd>←</kbd> <kbd>→</kbd> chuyển thẻ • <kbd>H</kbd> nghe chuẩn • <kbd>G</kbd> đọc chậm • <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> đánh giá
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 3D Flip Flashcard Stage */}
          <div
            className="fc-scene"
            onClick={handleFlip}
            onTouchStart={handleCardTouchStart}
            onTouchEnd={handleCardTouchEnd}
            role="button"
            tabIndex={0}
          >
            <div className={`fc-card-3d ${flipped ? 'is-flipped' : ''}`}>
              {/* FRONT FACE */}
              <div className="fc-face fc-front">
                <div className="fc-face-top">
                  <span className="tag-badge">
                    {reverseSide ? '🇻🇳 Mặt trước (Nghĩa)' : '🇬🇧 Mặt trước (Từ vựng)'}
                  </span>
                  <span className="srs-stars" title={`Cấp độ ghi nhớ SRS: ${srsBox}/5`}>
                    {'★'.repeat(srsBox)}
                    {'☆'.repeat(5 - srsBox)}
                  </span>
                </div>

                <div className="fc-face-body">
                  <h2 className="fc-main-word">
                    {reverseSide ? current.meaning : current.word}
                  </h2>
                  <p className="fc-sub-meta">
                    ({current.type})
                    {!reverseSide && current.ipa ? ` • ${current.ipa}` : ''}
                  </p>

                  {!reverseSide && (
                    <div className="fc-audio-group">
                      <button
                        type="button"
                        className="btn-audio"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakEnglish(current.word, 'normal');
                        }}
                        title="Nghe tốc độ chuẩn (Phím H)"
                      >
                        <Volume2 size={17} /> Nghe chuẩn <kbd>H</kbd>
                      </button>
                      <button
                        type="button"
                        className="btn-audio slow"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakEnglish(current.word, 'slow');
                        }}
                        title="Nghe đọc chậm rõ âm (Phím G)"
                      >
                        🐢 Đọc chậm <kbd>G</kbd>
                      </button>
                    </div>
                  )}
                </div>

                <div className="fc-face-footer">
                  <span>
                    Bấm <kbd>Space</kbd> lật thẻ • <kbd>H</kbd> nghe chuẩn • <kbd>G</kbd> đọc chậm
                  </span>
                </div>
              </div>

              {/* BACK FACE */}
              <div className="fc-face fc-back">
                <div className="fc-face-top">
                  <span className="tag-badge" style={{ background: '#dcfce7', color: '#166534' }}>
                    ✨ Mặt sau (Đáp án)
                  </span>
                  <div className="fc-audio-group">
                    <button
                      type="button"
                      className="btn-audio"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakEnglish(current.word, 'normal');
                      }}
                      title="Nghe tốc độ chuẩn (Phím H)"
                    >
                      <Volume2 size={16} /> Chuẩn <kbd>H</kbd>
                    </button>
                    <button
                      type="button"
                      className="btn-audio slow"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakEnglish(current.word, 'slow');
                      }}
                      title="Nghe đọc chậm (Phím G)"
                    >
                      🐢 Chậm <kbd>G</kbd>
                    </button>
                  </div>
                </div>

                <div className="fc-face-body back-body">
                  <div className="fc-back-text">
                    <h2 className="fc-main-word">
                      {reverseSide ? current.word : current.meaning}
                    </h2>
                    <p className="fc-sub-meta">
                      <strong>{current.word}</strong> {current.ipa || ''} ({current.type})
                    </p>
                    {current.collocation && (
                      <p className="fc-extra-chip">💡 Cụm từ: <strong>{current.collocation}</strong></p>
                    )}
                    {current.example && (
                      <p className="fc-example">“{current.example}”</p>
                    )}
                  </div>
                  <div className="fc-chibi-side">
                    <ChibiPet
                      petType={pet.petType}
                      mood={petMood}
                      equippedHat={pet.equippedHat}
                      size={100}
                    />
                  </div>
                </div>

                <div className="fc-face-footer">
                  <span>Đánh giá độ nhớ bên dưới (hoặc phím <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd>)</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Anki-style SRS Rating Buttons */}
          <div className="fc-rating-bar">
            <button
              type="button"
              className="btn fc-rate-btn rate-forgot"
              onClick={() => handleRate('forgot')}
            >
              <kbd>1</kbd> 😵 Chưa nhớ
              <small>Về hộp 1 • Lặp lại cuối bộ</small>
            </button>
            <button
              type="button"
              className="btn fc-rate-btn rate-hard"
              onClick={() => handleRate('hard')}
            >
              <kbd>2</kbd> 🤔 Hơi nhớ
              <small>Giữ hộp • Nhắc sau 12h (+3 🪙)</small>
            </button>
            <button
              type="button"
              className="btn fc-rate-btn rate-mastered"
              onClick={() => handleRate('mastered')}
            >
              <kbd>3</kbd> 😎 Đã thuộc!
              <small>Tăng hộp SRS (+5 🪙 • +6 XP)</small>
            </button>
          </div>
        </>
      )}

      {/* Card Directory / Quick Jump Modal */}
      {showIndexModal && (
        <div
          className="wardrobe-modal-backdrop"
          onClick={() => setShowIndexModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mục lục chọn vị trí thẻ ghi nhớ"
        >
          <div className="wardrobe-modal fc-index-modal" onClick={(e) => e.stopPropagation()}>
            <div className="wardrobe-modal-header">
              <div>
                <h3 className="wardrobe-modal-title">📑 Mục lục Thẻ Ghi Nhớ ({queue.length} thẻ)</h3>
                <p className="wardrobe-modal-sub">
                  Vị trí đang học được tự động lưu • Chọn nhanh thẻ bất kỳ để tiếp tục
                </p>
              </div>
              <div className="wardrobe-modal-right">
                {index > 0 && (
                  <button
                    type="button"
                    className="fc-reset-pos-btn"
                    onClick={() => jumpToCard(0)}
                    title="Quay lại thẻ đầu tiên"
                  >
                    Về thẻ 1
                  </button>
                )}
                <button
                  type="button"
                  className="wardrobe-close-btn"
                  onClick={() => setShowIndexModal(false)}
                  aria-label="Đóng mục lục"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Search or direct number jump */}
            <div className="fc-index-search">
              <Search size={16} className="fc-index-search-icon" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && numericQuery !== null && numericQuery >= 1 && numericQuery <= queue.length) {
                    e.preventDefault();
                    jumpToCard(numericQuery - 1);
                  }
                }}
                placeholder={`Nhập số thẻ (1–${queue.length}) rồi Enter, hoặc tìm từ / nghĩa...`}
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  className="fc-index-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Chunk jump pills (1-20, 21-40, ...) */}
            {chunkCount > 1 && !normalizedQuery && (
              <div className="fc-chunk-pills" role="tablist" aria-label="Chia cụm thẻ">
                <button
                  type="button"
                  className={`fc-chunk-pill ${selectedChunk === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedChunk('all')}
                >
                  Tất cả ({queue.length})
                </button>
                {Array.from({ length: chunkCount }, (_, cIdx) => {
                  const start = cIdx * CHUNK_SIZE;
                  const end = Math.min(queue.length, start + CHUNK_SIZE);
                  const masteredInChunk = queue
                    .slice(start, end)
                    .filter((v) => (srs[v.id]?.box ?? 0) >= 4).length;
                  const hasActive = index >= start && index < end;
                  return (
                    <button
                      type="button"
                      key={cIdx}
                      className={`fc-chunk-pill ${selectedChunk === cIdx ? 'active' : ''} ${hasActive ? 'has-current' : ''}`}
                      onClick={() => setSelectedChunk(cIdx)}
                    >
                      <span>
                        {start + 1}–{end}
                      </span>
                      <small>
                        {masteredInChunk}/{end - start}
                      </small>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SRS Legend */}
            <div className="fc-index-legend">
              <span>
                <i className="fc-dot mastered" /> Đã thuộc
              </span>
              <span>
                <i className="fc-dot learning" /> Đang ôn
              </span>
              <span>
                <i className="fc-dot unseen" /> Chưa học
              </span>
              <span>
                <i className="fc-dot current" /> Đang đứng (#{index + 1})
              </span>
            </div>

            {/* Cards Grid */}
            <div className="fc-index-grid">
              {filteredIndexCards.length === 0 ? (
                <p className="fc-index-empty">Không tìm thấy thẻ phù hợp với “{searchQuery}”.</p>
              ) : (
                filteredIndexCards.map(({ item, idx }) => {
                  const box = srs[item.id]?.box ?? 0;
                  const statusClass = box >= 4 ? 'mastered' : box >= 1 ? 'learning' : 'unseen';
                  const isCurrent = idx === index;
                  return (
                    <button
                      type="button"
                      key={`${item.id}-${idx}`}
                      className={`fc-index-item ${statusClass} ${isCurrent ? 'is-current' : ''}`}
                      onClick={() => jumpToCard(idx)}
                    >
                      <span className="fc-index-num">#{idx + 1}</span>
                      <span className="fc-index-text">
                        <strong>{item.word}</strong>
                        <small>{item.meaning}</small>
                      </span>
                      <span className={`fc-dot ${statusClass}`} aria-hidden="true" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick IPA Chart & Blending Lookup Modal */}
      {showIpaModal && (
        <div
          className="wardrobe-modal-backdrop"
          onClick={() => setShowIpaModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Bảng tra nhanh phiên âm IPA"
        >
          <div
            className="wardrobe-modal fc-ipa-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="wardrobe-modal-header">
              <div>
                <h3 className="wardrobe-modal-title">🔤 Bảng IPA Bấm Nghe &amp; Mẹo Ghép Vần</h3>
                <p className="wardrobe-modal-sub">
                  Tra nhanh ký hiệu quên • Đóng lại sẽ quay về đúng thẻ #{index + 1} đang học
                </p>
              </div>
              <button
                type="button"
                className="wardrobe-close-btn"
                onClick={() => setShowIpaModal(false)}
                aria-label="Đóng bảng IPA"
              >
                <X size={18} />
              </button>
            </div>

            <IpaPronunciationStudio variant="modal" />
          </div>
        </div>
      )}
    </div>
  );
};
