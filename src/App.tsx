import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  Cookie,
  Gamepad2,
  Home,
  PawPrint,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_UNITS } from './data/units';
import type { FishdexMap, MinigameType, PetState, SrsMap, UnitData } from './types';
import { isSfxMuted, setSfxMuted, subscribeMute } from './utils/sound';
import {
  applyXpGain,
  calculateSessionSnacks,
  countDueReviews,
  loadCustomUnits,
  loadFishdex,
  loadPetState,
  loadSrsMap,
  saveCustomUnits,
  saveFishdex,
  savePetState,
  saveSrsMap,
  updateSrsEntry,
} from './utils/storage';
import { PetHome, type PetHomeHandle } from './components/PetHome';
import { MinigameArena } from './components/MinigameArena';
import { StudyManager } from './components/StudyManager';
import { WelcomeIntro } from './components/WelcomeIntro';
import type { FlashcardRating } from './components/FlashcardDeck';
import './App.css';

type TabId = 'home' | 'play' | 'study';

const SELECTED_UNIT_KEY = 'chibi_toeic_selected_unit_v1';

export function App() {
  const [tab, setTab] = useState<TabId>('home');
  const [pet, setPet] = useState<PetState>(() => loadPetState());
  const [srs, setSrs] = useState<SrsMap>(() => loadSrsMap());
  const [customUnits, setCustomUnits] = useState<UnitData[]>(() => loadCustomUnits());
  const [fishdex, setFishdex] = useState<FishdexMap>(() => loadFishdex());
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    try {
      return localStorage.getItem(SELECTED_UNIT_KEY) || 'all';
    } catch {
      return 'all';
    }
  });
  const [weakOnlyLaunch, setWeakOnlyLaunch] = useState(false);
  const [quickGameLaunch, setQuickGameLaunch] = useState<MinigameType | null>(null);
  const [isPlayingGame, setIsPlayingGame] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isSfxMuted());
  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [homeRevealPhase, setHomeRevealPhase] = useState<'pre' | 'revealing' | 'done'>('pre');
  const petHomeRef = useRef<PetHomeHandle | null>(null);

  useEffect(() => {
    return subscribeMute(setMuted);
  }, []);

  useEffect(() => {
    if (homeRevealPhase !== 'revealing') return;
    const timer = window.setTimeout(() => {
      setHomeRevealPhase('done');
    }, 900);
    return () => window.clearTimeout(timer);
  }, [homeRevealPhase]);

  const allUnits = useMemo(() => [...DEFAULT_UNITS, ...customUnits], [customUnits]);

  const dueCount = useMemo(() => {
    const validIds = allUnits.flatMap((u) => [
      ...u.vocab.map((v) => v.id),
      ...u.grammar.map((g) => g.id),
      ...u.posItems.map((p) => p.id),
      ...u.ipaItems.map((i) => i.id),
    ]);
    return countDueReviews(srs, validIds);
  }, [allUnits, srs]);

  useEffect(() => {
    savePetState(pet);
  }, [pet]);

  useEffect(() => {
    saveSrsMap(srs);
  }, [srs]);

  useEffect(() => {
    saveCustomUnits(customUnits);
  }, [customUnits]);

  useEffect(() => {
    saveFishdex(fishdex);
  }, [fishdex]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTED_UNIT_KEY, selectedUnitId);
    } catch {
      // Ignore storage errors
    }
  }, [selectedUnitId]);

  const handleAnswerResult = (itemId: string, isCorrect: boolean, bonusCoins = 0) => {
    setSrs((prev) => updateSrsEntry(prev, itemId, isCorrect));
    setPet((prev) => {
      const { xp, level } = applyXpGain(prev.xp, prev.level, isCorrect ? 12 : 2);
      return {
        ...prev,
        xp,
        level,
        coins: prev.coins + (isCorrect ? 10 + bonusCoins : 0),
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
      };
    });
  };

  const handleSessionComplete = (correct: number, _total: number) => {
    const earnedSnacks = calculateSessionSnacks(correct);
    setPet((prev) => ({
      ...prev,
      snacks: prev.snacks + earnedSnacks,
      hunger: Math.min(100, prev.hunger + 5),
    }));
  };

  const handleFlashcardRate = (vocabId: string, rating: FlashcardRating) => {
    const srsRating = rating === 'forgot' ? 'again' : rating === 'hard' ? 'hard' : 'good';
    setSrs((prev) => updateSrsEntry(prev, vocabId, srsRating));
    if (rating === 'forgot') return;
    const coinGain = rating === 'mastered' ? 5 : 3;
    const xpGain = rating === 'mastered' ? 6 : 4;
    setPet((prev) => {
      const { xp, level } = applyXpGain(prev.xp, prev.level, xpGain);
      return {
        ...prev,
        xp,
        level,
        coins: prev.coins + coinGain,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + 1,
      };
    });
  };

  const isFullStageGame = tab === 'play' && isPlayingGame;

  const navigateTab = (nextTab: TabId) => {
    setTab(nextTab);
    if (nextTab !== 'play') {
      setIsPlayingGame(false);
      setQuickGameLaunch(null);
    }
  };

  const revealClass =
    homeRevealPhase === 'pre'
      ? 'app-shell--welcome-pre'
      : homeRevealPhase === 'revealing'
        ? 'app-shell--welcome-reveal'
        : '';

  const handleReplayWelcome = () => {
    setTab('home');
    setIsPlayingGame(false);
    setQuickGameLaunch(null);
    setHomeRevealPhase('pre');
    setShowWelcome(true);
  };

  return (
    <>
      {showWelcome && (
        <WelcomeIntro
          petName={pet.name}
          petLevel={pet.level}
          dueCount={dueCount}
          streak={pet.streak}
          onRevealStart={() => {
            setHomeRevealPhase('revealing');
            petHomeRef.current?.triggerWelcome();
          }}
          onDone={() => setShowWelcome(false)}
        />
      )}
      <div className={`app-shell ${isFullStageGame ? 'app-shell--playing' : ''} ${revealClass}`}>
      {/* Top Navbar */}
      <header className="top-nav">
        <div
          className="brand"
          onClick={() => navigateTab('home')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigateTab('home');
            }
          }}
          role="button"
          tabIndex={0}
        >
          <span className="brand-logo" aria-hidden="true">
            <PawPrint size={18} strokeWidth={1.75} />
          </span>
          <div>
            <h1>Mochi TOEIC 450</h1>
            <span className="brand-sub">Luyện từ vựng & ngữ pháp</span>
          </div>
        </div>

        <nav className="top-nav-tabs" aria-label="Điều hướng chính">
          <button
            type="button"
            className={tab === 'home' ? 'active' : ''}
            onClick={() => navigateTab('home')}
          >
            <Home size={16} strokeWidth={1.6} />
            <span>Nhà Chibi</span>
          </button>
          <button
            type="button"
            className={tab === 'play' ? 'active' : ''}
            onClick={() => {
              setWeakOnlyLaunch(false);
              setQuickGameLaunch(null);
              setTab('play');
            }}
          >
            <Gamepad2 size={16} strokeWidth={1.6} />
            <span>Minigame</span>
          </button>
          <button
            type="button"
            className={tab === 'study' ? 'active' : ''}
            onClick={() => navigateTab('study')}
          >
            <BookOpen size={16} strokeWidth={1.6} />
            <span>Sổ tay</span>
          </button>
        </nav>

        <div className="top-resources">
          <span className="res-pill coins" title="Xu tích lũy">
            <Coins size={15} strokeWidth={1.6} />
            <span>{pet.coins}</span>
          </span>
          <span className="res-pill snacks" title="Bánh cho thú cưng">
            <Cookie size={15} strokeWidth={1.6} />
            <span>{pet.snacks}</span>
          </span>
          <button
            type="button"
            className="res-pill icon-btn"
            onClick={handleReplayWelcome}
            title="Xem lại màn chào"
            aria-label="Xem lại màn chào"
          >
            <RotateCcw size={15} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            className={`res-pill icon-btn mute-pill ${muted ? 'is-muted' : ''}`}
            onClick={() => setSfxMuted(!muted)}
            title={muted ? 'Bật âm thanh (SFX & phát âm)' : 'Tắt âm thanh toàn cục (SFX & phát âm)'}
            aria-label={muted ? 'Bật âm thanh toàn cục' : 'Tắt âm thanh toàn cục'}
          >
            {muted ? <VolumeX size={15} strokeWidth={1.6} /> : <Volume2 size={15} strokeWidth={1.6} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {tab === 'home' && (
          <PetHome
            ref={petHomeRef}
            pet={pet}
            srs={srs}
            units={allUnits}
            selectedUnitId={selectedUnitId}
            onSelectUnit={setSelectedUnitId}
            onUpdatePet={setPet}
            onGoToPlay={(weakOnly = false) => {
              setWeakOnlyLaunch(weakOnly);
              setQuickGameLaunch(null);
              setTab('play');
            }}
            onQuickPlay={(game) => {
              setWeakOnlyLaunch(false);
              setQuickGameLaunch(game);
              setTab('play');
            }}
          />
        )}

        {tab === 'play' && (
          <MinigameArena
            units={allUnits}
            selectedUnitId={selectedUnitId}
            onSelectUnit={setSelectedUnitId}
            pet={pet}
            srs={srs}
            fishdex={fishdex}
            onUpdateFishdex={setFishdex}
            weakOnlyInitial={weakOnlyLaunch}
            initialGame={quickGameLaunch}
            onActiveGameChange={setIsPlayingGame}
            onAnswerResult={handleAnswerResult}
            onSessionComplete={handleSessionComplete}
          />
        )}

        {tab === 'study' && (
          <StudyManager
            units={allUnits}
            srs={srs}
            pet={pet}
            customUnits={customUnits}
            fishdex={fishdex}
            onFlashcardRate={handleFlashcardRate}
            onAddCustomUnit={(u) => setCustomUnits((prev) => [...prev, u])}
            onUpdateCustomUnit={(updated) =>
              setCustomUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
            }
            onDeleteCustomUnit={(id) => setCustomUnits((prev) => prev.filter((u) => u.id !== id))}
            onRestoreBackup={(data) => {
              if (data.pet) setPet(data.pet);
              if (data.srs) setSrs(data.srs);
              if (data.customUnits) setCustomUnits(data.customUnits);
              if (data.fishdex) setFishdex(data.fishdex);
            }}
          />
        )}
      </main>

      {/* Bottom Navigation — hidden completely during active gameplay */}
      {!isFullStageGame && (
        <nav className="bottom-nav" aria-label="Điều hướng chính">
          <button type="button" className={tab === 'home' ? 'active' : ''} onClick={() => navigateTab('home')}>
            <Home size={18} strokeWidth={1.6} />
            <span>Nhà Chibi</span>
          </button>
          <button
            type="button"
            className={tab === 'play' ? 'active' : ''}
            onClick={() => {
              setWeakOnlyLaunch(false);
              setQuickGameLaunch(null);
              setTab('play');
            }}
          >
            <Gamepad2 size={18} strokeWidth={1.6} />
            <span>Minigame</span>
          </button>
          <button type="button" className={tab === 'study' ? 'active' : ''} onClick={() => navigateTab('study')}>
            <BookOpen size={18} strokeWidth={1.6} />
            <span>Sổ tay</span>
          </button>
        </nav>
      )}
      </div>
    </>
  );
}

export default App;
