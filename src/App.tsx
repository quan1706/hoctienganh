import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Gamepad2, Home, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_UNITS } from './data/units';
import type { FishdexMap, MinigameType, PetState, SrsMap, UnitData } from './types';
import { isSfxMuted, setSfxMuted, subscribeMute } from './utils/sound';
import {
  applyXpGain,
  calculateSessionSnacks,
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
import { PetHome } from './components/PetHome';
import { MinigameArena } from './components/MinigameArena';
import { StudyManager } from './components/StudyManager';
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

  useEffect(() => {
    return subscribeMute(setMuted);
  }, []);

  const allUnits = useMemo(() => [...DEFAULT_UNITS, ...customUnits], [customUnits]);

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

  return (
    <div className={`app-shell ${isFullStageGame ? 'app-shell--playing' : ''}`}>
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
          <span className="brand-logo">🐾</span>
          <div>
            <h1>Mochi TOEIC 450</h1>
            <span className="brand-sub">Làng Chibi Học Từ & Ngữ Pháp</span>
          </div>
        </div>

        <nav className="top-nav-tabs" aria-label="Điều hướng chính">
          <button type="button" className={tab === 'home' ? 'active' : ''} onClick={() => navigateTab('home')}>
            <Home size={17} />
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
            <Gamepad2 size={17} />
            <span>Minigame</span>
          </button>
          <button type="button" className={tab === 'study' ? 'active' : ''} onClick={() => navigateTab('study')}>
            <BookOpen size={17} />
            <span>Sổ tay & Nhập bài</span>
          </button>
        </nav>

        <div className="top-resources">
          <span className="res-pill coins" title="Xu tích lũy">🪙 {pet.coins}</span>
          <span className="res-pill snacks" title="Bánh cho thú cưng">🍪 {pet.snacks}</span>
          <button
            type="button"
            className={`res-pill mute-pill ${muted ? 'is-muted' : ''}`}
            onClick={() => setSfxMuted(!muted)}
            title={muted ? 'Bật âm thanh (SFX & phát âm)' : 'Tắt âm thanh toàn cục (SFX & phát âm)'}
            aria-label={muted ? 'Bật âm thanh toàn cục' : 'Tắt âm thanh toàn cục'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {tab === 'home' && (
          <PetHome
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
            <Home size={19} />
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
            <Gamepad2 size={19} />
            <span>Minigame</span>
          </button>
          <button type="button" className={tab === 'study' ? 'active' : ''} onClick={() => navigateTab('study')}>
            <BookOpen size={19} />
            <span>Sổ tay & Nhập bài</span>
          </button>
        </nav>
      )}
    </div>
  );
}

export default App;
