import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Check,
  Cookie,
  Fish,
  Flame,
  Heart,
  Plane,
  Play,
  ShoppingBag,
  Star,
  Trophy,
} from 'lucide-react';
import type {
  EquippedItemsMap,
  MinigameType,
  PetMood,
  PetState,
  ShopItem,
  SrsMap,
  UnitData,
} from '../types';
import {
  applyXpGain,
  countDueReviews,
  getEvolutionTitle,
  normalizeEquippedItems,
  xpForNextLevel,
} from '../utils/storage';
import { playSound } from '../utils/sound';
import { PetStage3D, type PetStage3DHandle } from './pet3d/PetStage3D';
import { ShopUI } from './pet3d/ShopUI';
import { SocraticSkillMap } from './SocraticSkillMap';
import { getWelcomeGreeting } from '../utils/welcomeGreeting';
import type { PetInteractionZone } from './pet3d/PetController';

export interface PetHomeHandle {
  triggerWelcome: () => void;
}

interface PetHomeProps {
  pet: PetState;
  srs: SrsMap;
  units: UnitData[];
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  onUpdatePet: (updater: (prev: PetState) => PetState) => void;
  onGoToPlay: (weakOnly?: boolean) => void;
  onQuickPlay: (game: MinigameType) => void;
}

export const PetHome = React.forwardRef<PetHomeHandle, PetHomeProps>(
  (
    {
      pet,
      srs,
      units,
      selectedUnitId,
      onSelectUnit,
      onUpdatePet,
      onGoToPlay,
      onQuickPlay,
    },
    ref
  ) => {
  const [reactionMood, setReactionMood] = useState<PetMood | null>(null);
  const [floatingText, setFloatingText] = useState<string | null>(null);
  const [showShop, setShowShop] = useState(false);
  const [previewItem, setPreviewItem] = useState<ShopItem | null>(null);
  const stageRef = useRef<PetStage3DHandle | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);

  const mood: PetMood = reactionMood ?? (pet.hunger < 40 ? 'hungry' : 'happy');

  const nextXp = xpForNextLevel(pet.level);
  const xpPct = Math.min(100, Math.round((pet.xp / nextXp) * 100));

  const validIds = useMemo(
    () =>
      units.flatMap((u) => [
        ...u.vocab.map((v) => v.id),
        ...u.grammar.map((g) => g.id),
        ...u.posItems.map((p) => p.id),
        ...u.ipaItems.map((i) => i.id),
      ]),
    [units]
  );
  const dueCount = countDueReviews(srs, validIds);
  const masteredCount = Object.values(srs).filter((e) => e.box >= 4).length;

  // Base equipped items + live Try-on preview overlay
  const baseEquipped = useMemo<EquippedItemsMap>(
    () => normalizeEquippedItems(pet.equippedItems, pet.equippedHat),
    [pet.equippedItems, pet.equippedHat]
  );

  const displayEquipped = useMemo<EquippedItemsMap>(() => {
    if (!previewItem) return baseEquipped;
    return {
      ...baseEquipped,
      [previewItem.socket]: previewItem.id,
    };
  }, [baseEquipped, previewItem]);

  // Clear preview on Escape
  useEffect(() => {
    if (!showShop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewItem) {
          setPreviewItem(null);
        } else {
          setShowShop(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showShop, previewItem]);

  const triggerBubble = (msg: string, nextMood: PetMood = 'excited', durationMs = 1900) => {
    if (bubbleTimerRef.current) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    setReactionMood(nextMood);
    setFloatingText(msg);
    bubbleTimerRef.current = window.setTimeout(() => {
      setFloatingText(null);
      setReactionMood(null);
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) {
        window.clearTimeout(bubbleTimerRef.current);
      }
    };
  }, []);

  useImperativeHandle(ref, () => ({
    triggerWelcome: () => {
      const latestGreeting = getWelcomeGreeting(pet.name, dueCount, pet.streak);
      stageRef.current?.triggerWelcome();
      triggerBubble(latestGreeting.bubbleText, 'excited', 4500);
    },
  }));

  const handleFeed = () => {
    if (pet.snacks <= 0) {
      playSound('wrong');
      triggerBubble('Hết bánh rồi. Chơi minigame để nhận thêm bánh', 'hungry');
      return;
    }
    playSound('eat');
    stageRef.current?.triggerFeed();
    onUpdatePet((prev) => {
      const { xp: newXp, level: newLevel, leveledUp } = applyXpGain(prev.xp, prev.level, 25);
      if (leveledUp) {
        playSound('levelup');
      }
      return {
        ...prev,
        snacks: prev.snacks - 1,
        hunger: Math.min(100, prev.hunger + 22),
        xp: newXp,
        level: newLevel,
      };
    });
    triggerBubble('Ngon quá · +25 XP', 'excited');
  };

  const handlePet3DInteract = (zone: PetInteractionZone) => {
    playSound('pop');
    if (zone === 'head') {
      const patQuotes = [
        'Thích được xoa đầu quá',
        'Ôn thêm 5 từ TOEIC cùng mình nhé',
        'Mẹo nhỏ: the + Noun + of',
        'Giữ vững chuỗi học hôm nay nhé',
      ];
      triggerBubble(patQuotes[Math.floor(Math.random() * patQuotes.length)], 'excited');
    } else {
      const pokeQuotes = [
        'Giật cả mình, nhột quá đi',
        'Khởi động chút rồi giải Part 5 nào',
        'Vào Câu cá từ vựng để kiếm xu nhé',
        'Sẵn sàng cho phiên học mới',
      ];
      triggerBubble(pokeQuotes[Math.floor(Math.random() * pokeQuotes.length)], 'thinking');
    }
  };

  const handleToggleEquip = (item: ShopItem) => {
    playSound('pop');
    onUpdatePet((prev) => {
      const currentMap = normalizeEquippedItems(prev.equippedItems, prev.equippedHat);
      const nextVal = currentMap[item.socket] === item.id ? null : item.id;
      const nextMap: EquippedItemsMap = {
        ...currentMap,
        [item.socket]: nextVal,
      };
      return {
        ...prev,
        equippedItems: nextMap,
        equippedHat: nextMap.socketHeadTop || nextMap.socketFace || null,
      };
    });
  };

  const handleConfirmBuy = (item: ShopItem) => {
    if (pet.ownedItems.includes(item.id)) {
      setPreviewItem(null);
      handleToggleEquip(item);
      return;
    }
    if (pet.coins < item.price) {
      playSound('wrong');
      triggerBubble(`Cần thêm ${item.price - pet.coins} xu nữa để mua ${item.name}`, 'thinking');
      return;
    }
    playSound('levelup');
    stageRef.current?.triggerFeed();
    setPreviewItem(null);
    onUpdatePet((prev) => {
      const currentMap = normalizeEquippedItems(prev.equippedItems, prev.equippedHat);
      const nextMap: EquippedItemsMap = {
        ...currentMap,
        [item.socket]: item.id,
      };
      return {
        ...prev,
        coins: prev.coins - item.price,
        ownedItems: [...prev.ownedItems, item.id],
        equippedItems: nextMap,
        equippedHat: nextMap.socketHeadTop || nextMap.socketFace || null,
      };
    });
    triggerBubble(`Đã sắm và mặc "${item.name}"`, 'excited');
  };

  return (
    <div className={`pet-home ${showShop ? 'pet-home--shop-open' : ''}`}>
      {/* Left: Interactive 3D Chibi Room Stage Card */}
      <section className="chibi-room-card" aria-label="Phòng thú cưng Chibi 3D">
        <div className="room-header">
          <div className="room-header-top">
            <div className="pet-identity">
              <span className="level-pill">Lv.{pet.level}</span>
              <div>
                <h2 className="pet-name">{pet.name}</h2>
                <p className="pet-title">{getEvolutionTitle(pet.level)}</p>
              </div>
            </div>
            <div className="streak-pill" title="Chuỗi ngày học liên tiếp">
              <Flame size={15} strokeWidth={1.6} />
              <span>Chuỗi {pet.streak} ngày</span>
            </div>
          </div>

          <div className="room-xp-strip" title={`Kinh nghiệm: ${pet.xp} / ${nextXp} XP`}>
            <span className="room-xp-label">
              <Star size={14} strokeWidth={1.6} />
              XP
            </span>
            <div className="bar-track bar-track--slim">
              <div className="bar-fill xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <span className="room-xp-val">
              {pet.xp}/{nextXp}
            </span>
          </div>
        </div>

        {/* Interactive 3D Chibi Pet Stage */}
        <PetStage3D
          ref={stageRef}
          petType={pet.petType}
          mood={mood}
          equippedItems={displayEquipped}
          floatingText={floatingText}
          tryingItemName={previewItem?.name ?? null}
          onInteract={handlePet3DInteract}
        />

        {/* Compact Room Footer: Hunger + Actions */}
        <div className="room-footer">
          <div className="hunger-inline">
            <span className="hunger-label">
              <Heart size={14} strokeWidth={1.6} />
              Độ no & vui vẻ
            </span>
            <div className="bar-track bar-track--slim">
              <div className="bar-fill hunger-fill" style={{ width: `${pet.hunger}%` }} />
            </div>
            <span className="hunger-val">{pet.hunger}%</span>
          </div>

          <div className="pet-actions">
            <button type="button" className="btn btn-soft-pink" onClick={handleFeed}>
              <Cookie size={16} strokeWidth={1.6} />
              <span>Cho ăn bánh ({pet.snacks})</span>
            </button>
            <button
              type="button"
              className={`btn btn-soft-purple ${showShop ? 'is-open-shop' : ''}`}
              onClick={() => {
                playSound('pop');
                if (showShop) setPreviewItem(null);
                setShowShop((s) => !s);
              }}
            >
              <ShoppingBag size={16} strokeWidth={1.6} />
              <span>{showShop ? 'Đóng cửa hàng' : 'Cửa hàng 3D'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right: Non-obscuring Glassmorphism Shop Drawer OR Game Loop Panel */}
      <aside className="home-side-panel">
        {showShop ? (
          <ShopUI
            coins={pet.coins}
            petType={pet.petType}
            ownedItems={pet.ownedItems}
            equippedItems={baseEquipped}
            previewItem={previewItem}
            onTryItem={setPreviewItem}
            onConfirmBuy={handleConfirmBuy}
            onToggleEquip={handleToggleEquip}
            onSelectPetType={(nextType, nextName) => {
              onUpdatePet((prev) => ({
                ...prev,
                petType: nextType,
                name: nextName,
              }));
            }}
            onClose={() => {
              setPreviewItem(null);
              setShowShop(false);
            }}
          />
        ) : (
          <>
            {/* Hero Card: Due Review & Single Primary CTA */}
            <div className="card home-hero-card">
              <div className="hero-content">
                <span className="hero-kicker">
                  {dueCount > 0 ? 'Ôn tập đến hạn' : 'Trạng thái ôn tập'}
                </span>
                <h3 className="hero-title">
                  {dueCount > 0 ? (
                    <>
                      <span className="hero-due-count">{dueCount}</span> mục cần ôn hôm nay
                    </>
                  ) : (
                    'Đã hoàn thành mục đến hạn'
                  )}
                </h3>
                <p className="hero-desc">
                  {dueCount > 0
                    ? 'Lịch SRS ưu tiên từ dễ quên giúp nhớ lâu và nhận thêm bánh thưởng'
                    : 'Học thêm từ mới hoặc chơi minigame để tích xu mua phụ kiện 3D'}
                </p>
              </div>

              <button
                type="button"
                className="btn btn-primary-cta full-width"
                onClick={() => onGoToPlay(dueCount > 0)}
              >
                <Play size={16} strokeWidth={1.8} fill="currentColor" />
                <span>{dueCount > 0 ? 'Bắt đầu ôn tập' : 'Luyện tập ngay'}</span>
              </button>

              {/* Compact Mini Stats Strip */}
              <div className="mini-stats-strip">
                <div className="mini-stat">
                  <Check size={15} strokeWidth={1.6} className="mini-stat-icon ok" />
                  <span>Câu đúng</span>
                  <strong>{pet.totalCorrect}</strong>
                </div>
                <span className="mini-stat-divider" aria-hidden="true" />
                <div className="mini-stat">
                  <Trophy size={15} strokeWidth={1.6} className="mini-stat-icon mastery" />
                  <span>Thành thạo</span>
                  <strong>{masteredCount}</strong>
                </div>
              </div>
            </div>

            {/* Quick Play Card: 1-Click Direct Launch */}
            <div className="card quick-play-card">
              <div className="quick-play-header">
                <h3 className="section-title">Chơi nhanh</h3>
                <select
                  className="unit-scope-select"
                  value={selectedUnitId}
                  onChange={(e) => {
                    playSound('pop');
                    onSelectUnit(e.target.value);
                  }}
                  aria-label="Chọn chương cho Chơi nhanh"
                  title="Chọn Unit muốn ôn hoặc chọn Tất cả"
                >
                  <option value="all">Tất cả ({units.length} chương)</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.badge}: {u.title.split(':')[1]?.trim() || u.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="quick-play-grid">
                <button
                  type="button"
                  className="quick-play-btn quick-play-btn--fishing"
                  onClick={() => onQuickPlay('fishing')}
                >
                  <span className="quick-play-icon" aria-hidden="true">
                    <Fish size={18} strokeWidth={1.6} />
                  </span>
                  <span className="quick-play-info">
                    <strong>Câu cá từ vựng</strong>
                    <span>Gõ từ · Sưu tầm cá hiếm</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="quick-play-btn quick-play-btn--plane"
                  onClick={() => onQuickPlay('plane')}
                >
                  <span className="quick-play-icon" aria-hidden="true">
                    <Plane size={18} strokeWidth={1.6} />
                  </span>
                  <span className="quick-play-info">
                    <strong>Bay máy bay bắn chữ</strong>
                    <span>Bắn chữ 60fps · Phản xạ nhanh</span>
                  </span>
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* Full-width Socratic Skill Map (0–5) synced with SRS & selected Unit */}
      <SocraticSkillMap
        units={units}
        selectedUnitId={selectedUnitId}
        srs={srs}
        onPracticeSkill={(skill) => onQuickPlay(skill)}
      />
    </div>
  );
});

PetHome.displayName = 'PetHome';
