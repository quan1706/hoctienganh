import type {
  EquippedItemsMap,
  FishdexMap,
  PetState,
  ShopItem,
  SrsEntry,
  SrsMap,
  SrsRating,
  UnitData,
} from '../types';

const PET_KEY = 'chibi_toeic_pet_v1';
const SRS_KEY = 'chibi_toeic_srs_v1';
const CUSTOM_UNITS_KEY = 'chibi_toeic_custom_units_v1';
const FISHDEX_KEY = 'chibi_toeic_fishdex_v1';

export const SHOP_ITEMS: ShopItem[] = [
  // Head & Face (socketHeadTop, socketFace)
  {
    id: 'bow',
    name: 'Nơ Cài Tai Pastel',
    price: 40,
    emoji: '🎀',
    description: 'Nơ ruy-băng hồng dâu đính ngọc trai nhỏ xinh bên tai',
    category: 'head_face',
    socket: 'socketHeadTop',
    rarity: 'common',
    accentColor: '#FF85A1',
  },
  {
    id: 'mini_cap',
    name: 'Mũ Lưỡi Trai Mini',
    price: 45,
    emoji: '🧢',
    description: 'Mũ lưỡi trai năng động có vành cong và cúc đỉnh',
    category: 'head_face',
    socket: 'socketHeadTop',
    rarity: 'common',
    accentColor: '#60A5FA',
  },
  {
    id: 'shades',
    name: 'Kính Râm Cool Ngầu',
    price: 55,
    emoji: '🕶️',
    description: 'Gọng đen thanh lịch, tròng kính bán trong suốt cực ngầu',
    category: 'head_face',
    socket: 'socketFace',
    rarity: 'rare',
    accentColor: '#475569',
  },
  {
    id: 'scholar_glasses',
    name: 'Kính Tròn Học Giả',
    price: 65,
    emoji: '👓',
    description: 'Gọng vàng mảnh chuẩn học bá TOEIC 450+',
    category: 'head_face',
    socket: 'socketFace',
    rarity: 'rare',
    accentColor: '#F59E0B',
  },
  {
    id: 'crown',
    name: 'Vương Miện Vàng',
    price: 110,
    emoji: '👑',
    description: 'Vương miện hoàng gia nạm ngọc hồng & ngọc lục bảo',
    category: 'head_face',
    socket: 'socketHeadTop',
    rarity: 'epic',
    accentColor: '#FBBF24',
  },

  // Neck & Scarf (socketNeck)
  {
    id: 'bell_collar',
    name: 'Vòng Cổ Chuông Vàng',
    price: 50,
    emoji: '🔔',
    description: 'Vòng cổ ruy-băng đỏ dâu kèm lục lạc vàng leng keng',
    category: 'neck',
    socket: 'socketNeck',
    rarity: 'common',
    accentColor: '#F43F5E',
  },
  {
    id: 'winter_scarf',
    name: 'Khăn Choàng Len Ấm',
    price: 75,
    emoji: '🧣',
    description: 'Khăn len đan mềm mại với 2 dải khăn rủ ấm áp trước ngực',
    category: 'neck',
    socket: 'socketNeck',
    rarity: 'rare',
    accentColor: '#FB7185',
  },

  // Outfits & Back Accessories (socketBack)
  {
    id: 'cute_backpack',
    name: 'Ba Lô Nhỏ Dễ Thương',
    price: 85,
    emoji: '🎒',
    description: 'Ba lô đi học pastel có nắp gài khóa vàng & quai đeo đôi',
    category: 'outfit_back',
    socket: 'socketBack',
    rarity: 'rare',
    accentColor: '#34D399',
  },
  {
    id: 'hero_cape',
    name: 'Áo Choàng Siêu Nhân',
    price: 120,
    emoji: '🦸',
    description: 'Áo choàng đỏ ánh sao bay phấp phới theo từng nhịp thở',
    category: 'outfit_back',
    socket: 'socketBack',
    rarity: 'epic',
    accentColor: '#EF4444',
  },
  {
    id: 'angel_wings',
    name: 'Đôi Cánh Thiên Thần',
    price: 140,
    emoji: '👼',
    description: 'Đôi cánh lông vũ trắng hồng vỗ nhẹ nhàng siêu đáng yêu',
    category: 'outfit_back',
    socket: 'socketBack',
    rarity: 'epic',
    accentColor: '#A78BFA',
  },
  {
    id: 'demon_wings',
    name: 'Cánh Tiểu Ác Quỷ',
    price: 135,
    emoji: '😈',
    description: 'Đôi cánh dơi tím pastel tinh nghịch biết vỗ nhẹ liên tục',
    category: 'outfit_back',
    socket: 'socketBack',
    rarity: 'epic',
    accentColor: '#8B5CF6',
  },
];

export const DEFAULT_PET: PetState = {
  petType: 'mochi',
  name: 'Bé Mochi',
  xp: 0,
  level: 1,
  coins: 50,
  snacks: 3,
  hunger: 75,
  streak: 1,
  lastPlayedDate: new Date().toISOString().slice(0, 10),
  equippedHat: null,
  equippedItems: {},
  ownedItems: [],
  totalAnswered: 0,
  totalCorrect: 0,
};

export function xpForNextLevel(level: number): number {
  return 100 + (level - 1) * 60;
}

export function applyXpGain(
  currentXp: number,
  currentLevel: number,
  xpGain: number
): { xp: number; level: number; leveledUp: boolean } {
  let xp = currentXp + xpGain;
  let level = currentLevel;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }
  return { xp, level, leveledUp: level > currentLevel };
}

export function calculateSessionSnacks(correct: number): number {
  return Math.max(1, Math.floor(correct / 3));
}

export function getEvolutionTitle(level: number): string {
  if (level >= 6) return 'Chiến Thần TOEIC 450+ ✨';
  if (level >= 4) return 'Chibi Học Giả 🎓';
  if (level >= 2) return 'Chibi Chăm Chỉ 🌟';
  return 'Chibi Tập Sự 🐣';
}

export function normalizeEquippedItems(
  equippedItems: EquippedItemsMap | undefined,
  legacyHat: string | null
): EquippedItemsMap {
  const map: EquippedItemsMap = { ...(equippedItems || {}) };
  // Map legacy item IDs if present
  const migrateId = (id: string | null | undefined): string | null => {
    if (!id) return null;
    if (id === 'halo') return 'angel_wings';
    if (id === 'wizard' || id === 'grad') return 'mini_cap';
    return SHOP_ITEMS.some((it) => it.id === id) ? id : null;
  };

  for (const key of Object.keys(map) as Array<keyof EquippedItemsMap>) {
    map[key] = migrateId(map[key]);
  }

  if (Object.values(map).every((v) => !v) && legacyHat) {
    const migrated = migrateId(legacyHat);
    const found = SHOP_ITEMS.find((it) => it.id === migrated);
    if (found) {
      map[found.socket] = found.id;
    }
  }
  return map;
}

export function loadPetState(): PetState {
  try {
    const raw = localStorage.getItem(PET_KEY);
    if (!raw) return DEFAULT_PET;
    const parsed = JSON.parse(raw) as Partial<PetState>;
    const today = new Date().toISOString().slice(0, 10);
    const merged: PetState = { ...DEFAULT_PET, ...parsed };

    // Migrate legacy owned item IDs gracefully so existing players never lose purchases
    const migratedOwned = new Set<string>();
    for (const id of merged.ownedItems || []) {
      if (id === 'halo') migratedOwned.add('angel_wings');
      else if (id === 'wizard' || id === 'grad') migratedOwned.add('mini_cap');
      else if (SHOP_ITEMS.some((it) => it.id === id)) migratedOwned.add(id);
    }
    merged.ownedItems = Array.from(migratedOwned);
    merged.equippedItems = normalizeEquippedItems(merged.equippedItems, merged.equippedHat);
    merged.equippedHat =
      merged.equippedItems.socketHeadTop || merged.equippedItems.socketFace || null;

    // Update streak if new day
    if (merged.lastPlayedDate !== today) {
      const last = new Date(merged.lastPlayedDate);
      const now = new Date(today);
      const diffDays = Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        merged.streak += 1;
      } else if (diffDays > 1) {
        merged.streak = 1;
        merged.hunger = Math.max(25, merged.hunger - diffDays * 15);
      }
      merged.lastPlayedDate = today;
    }
    return merged;
  } catch {
    return DEFAULT_PET;
  }
}

export function savePetState(pet: PetState) {
  try {
    localStorage.setItem(PET_KEY, JSON.stringify(pet));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSrsMap(): SrsMap {
  try {
    const raw = localStorage.getItem(SRS_KEY);
    return raw ? (JSON.parse(raw) as SrsMap) : {};
  } catch {
    return {};
  }
}

export function saveSrsMap(srs: SrsMap) {
  try {
    localStorage.setItem(SRS_KEY, JSON.stringify(srs));
  } catch {
    // ignore
  }
}

const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
const DAY_MS = 24 * 60 * 60 * 1000;
const HARD_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function isDueForReview(entry: SrsEntry | undefined, now = Date.now()): boolean {
  if (!entry) return false;
  if (entry.box === 1 && entry.wrong > 0) return true;
  return entry.nextReview > 0 && entry.nextReview <= now;
}

export function countDueReviews(srs: SrsMap, validIds?: Iterable<string>, now = Date.now()): number {
  if (validIds) {
    const seen = new Set<string>();
    let count = 0;
    for (const id of validIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (isDueForReview(srs[id], now)) count += 1;
    }
    return count;
  }
  return Object.values(srs).filter((entry) => isDueForReview(entry, now)).length;
}

export function updateSrsEntry(
  srs: SrsMap,
  itemId: string,
  isCorrectOrRating: boolean | SrsRating
): SrsMap {
  const prev = srs[itemId] || { box: 1, correct: 0, wrong: 0, lastReviewed: 0, nextReview: 0 };
  const rating: SrsRating =
    typeof isCorrectOrRating === 'boolean'
      ? isCorrectOrRating
        ? 'good'
        : 'again'
      : isCorrectOrRating;

  const now = Date.now();
  let nextBox = prev.box;
  let nextReview = now;
  let correctDelta = 0;
  let wrongDelta = 0;

  if (rating === 'again') {
    nextBox = 1;
    nextReview = now; // Due immediately for review today
    wrongDelta = 1;
  } else if (rating === 'hard') {
    // Keep current box, schedule shorter 12h review interval
    nextBox = Math.max(1, prev.box);
    nextReview = now + HARD_INTERVAL_MS;
    correctDelta = 1;
  } else {
    nextBox = Math.min(5, prev.box + 1);
    nextReview = now + BOX_INTERVAL_DAYS[nextBox] * DAY_MS;
    correctDelta = 1;
  }

  return {
    ...srs,
    [itemId]: {
      box: nextBox,
      correct: prev.correct + correctDelta,
      wrong: prev.wrong + wrongDelta,
      lastReviewed: now,
      nextReview,
    },
  };
}

export function loadCustomUnits(): UnitData[] {
  try {
    const raw = localStorage.getItem(CUSTOM_UNITS_KEY);
    return raw ? (JSON.parse(raw) as UnitData[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomUnits(units: UnitData[]) {
  try {
    localStorage.setItem(CUSTOM_UNITS_KEY, JSON.stringify(units));
  } catch {
    // ignore
  }
}

export function loadFishdex(): FishdexMap {
  try {
    const raw = localStorage.getItem(FISHDEX_KEY);
    return raw ? (JSON.parse(raw) as FishdexMap) : {};
  } catch {
    return {};
  }
}

export function saveFishdex(dex: FishdexMap) {
  try {
    localStorage.setItem(FISHDEX_KEY, JSON.stringify(dex));
  } catch {
    // ignore
  }
}

export function exportBackupJson(
  pet: PetState,
  srs: SrsMap,
  customUnits: UnitData[],
  fishdex: FishdexMap = {}
): string {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      pet,
      srs,
      customUnits,
      fishdex,
    },
    null,
    2
  );
}
