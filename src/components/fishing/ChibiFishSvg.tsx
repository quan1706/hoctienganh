import React from 'react';

export type FishRarity = 'common' | 'cute' | 'rare' | 'legendary';

export interface FishSpecies {
  id: string;
  name: string;
  rarity: FishRarity;
  rarityLabel: string;
  color: string;
  unlockHint: string;
  bonusCoins: number;
}

export const FISH_SPECIES: FishSpecies[] = [
  {
    id: 'mochi-carp',
    name: 'Cá Chép Mochi',
    rarity: 'common',
    rarityLabel: 'Thường',
    color: '#60A5FA',
    unlockHint: 'Xuất hiện quanh năm ở hồ xanh',
    bonusCoins: 2,
  },
  {
    id: 'clown-fish',
    name: 'Cá Hề Cam',
    rarity: 'common',
    rarityLabel: 'Thường',
    color: '#FB923C',
    unlockHint: 'Thích các từ vựng văn phòng quen thuộc',
    bonusCoins: 2,
  },
  {
    id: 'puffer',
    name: 'Cá Nóc Phồng Má',
    rarity: 'cute',
    rarityLabel: 'Xinh xắn',
    color: '#FBBF24',
    unlockHint: 'Dễ gặp khi đạt Combo x2 trở lên',
    bonusCoins: 4,
  },
  {
    id: 'pink-star',
    name: 'Sao Biển Hồng',
    rarity: 'cute',
    rarityLabel: 'Xinh xắn',
    color: '#F472B6',
    unlockHint: 'Hay xuất hiện cùng từ dài 7+ ký tự',
    bonusCoins: 4,
  },
  {
    id: 'purple-octo',
    name: 'Bạch Tuộc Mực Tím',
    rarity: 'rare',
    rarityLabel: 'Hiếm',
    color: '#A78BFA',
    unlockHint: 'Xuất hiện khi Combo x3 hoặc từ từng làm sai',
    bonusCoins: 7,
  },
  {
    id: 'sword-fish',
    name: 'Cá Kiếm Tốc Độ',
    rarity: 'rare',
    rarityLabel: 'Hiếm',
    color: '#2DD4BF',
    unlockHint: 'Thích người chơi gõ nhanh ở Hồ Hoàng Hôn',
    bonusCoins: 7,
  },
  {
    id: 'toeic-whale',
    name: 'Cá Voi TOEIC',
    rarity: 'legendary',
    rarityLabel: 'Huyền thoại',
    color: '#38BDF8',
    unlockHint: 'Xuất hiện ở Hồ Hoàng Hôn (Combo x3+ & từ khó)',
    bonusCoins: 14,
  },
  {
    id: 'golden-turtle',
    name: 'Rùa Vàng Vương Miện',
    rarity: 'legendary',
    rarityLabel: 'Huyền thoại',
    color: '#F59E0B',
    unlockHint: 'Huyền thoại xuất hiện khi chinh phục từ khó/SRS yếu!',
    bonusCoins: 16,
  },
];

/**
 * Smart drop rate tied to Combo + Word Difficulty (length) + SRS past mistakes.
 */
export function pickFishByDifficulty(
  combo: number,
  wordLength: number,
  pastWrongCount: number
): FishSpecies {
  const difficultyScore =
    combo * 14 +
    Math.max(0, wordLength - 5) * 6 +
    Math.min(3, pastWrongCount) * 18 +
    Math.random() * 45;

  if (difficultyScore >= 92) {
    const legs = FISH_SPECIES.filter((f) => f.rarity === 'legendary');
    return legs[Math.floor(Math.random() * legs.length)];
  }
  if (difficultyScore >= 64) {
    const rares = FISH_SPECIES.filter((f) => f.rarity === 'rare');
    return rares[Math.floor(Math.random() * rares.length)];
  }
  if (difficultyScore >= 38) {
    const cutes = FISH_SPECIES.filter((f) => f.rarity === 'cute');
    return cutes[Math.floor(Math.random() * cutes.length)];
  }
  const commons = FISH_SPECIES.filter((f) => f.rarity === 'common');
  return commons[Math.floor(Math.random() * commons.length)];
}

/** Multi-layer Chibi sparkle eye (dark iris + lower iris sheen + 2 white highlights) */
const SparkleEye: React.FC<{ cx: number; cy: number; r?: number; tint?: string }> = ({
  cx,
  cy,
  r = 5.4,
  tint = '#60A5FA',
}) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#1E1B2E" />
    <path
      d={`M ${cx - r * 0.55} ${cy + r * 0.35} Q ${cx} ${cy + r * 0.9} ${cx + r * 0.55} ${cy + r * 0.35}`}
      fill="none"
      stroke={tint}
      strokeWidth={r * 0.32}
      strokeLinecap="round"
      opacity="0.75"
    />
    <circle cx={cx - r * 0.32} cy={cy - r * 0.34} r={r * 0.36} fill="#FFFFFF" />
    <circle cx={cx + r * 0.34} cy={cy + r * 0.24} r={r * 0.17} fill="#FFFFFF" opacity="0.9" />
  </g>
);

interface ChibiFishSvgProps {
  speciesId: string;
  size?: number;
  silhouette?: boolean;
}

export const ChibiFishSvg: React.FC<ChibiFishSvgProps> = ({
  speciesId,
  size = 64,
  silhouette = false,
}) => {
  const style: React.CSSProperties = silhouette
    ? { filter: 'brightness(0.18) saturate(0)', opacity: 0.4 }
    : { filter: 'drop-shadow(0 3px 4px rgba(15, 23, 42, 0.14))' };

  return (
    <svg
      viewBox="0 0 100 80"
      width={size}
      height={Math.round(size * 0.8)}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="blushSoft" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FB7185" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FB7185" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="carpBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="55%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="clownBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="55%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <radialGradient id="pufferBody" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="58%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id="starBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="55%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <radialGradient id="octoBody" cx="38%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="55%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#7C3AED" />
        </radialGradient>
        <linearGradient id="swordBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#99F6E4" />
          <stop offset="55%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="whaleBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <radialGradient id="turtleShell" cx="42%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>

      {speciesId === 'mochi-carp' && (
        <g>
          {/* Flowing organic tail */}
          <path d="M 70 40 C 80 28 92 20 94 26 C 90 36 90 44 94 54 C 92 60 80 52 70 40 Z" fill="#93C5FD" stroke="#1E3A8A" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Curved dorsal fin */}
          <path d="M 38 22 C 45 9 59 9 62 23 C 54 21 44 21 38 22 Z" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Plump organic body */}
          <path d="M 18 42 C 18 22 44 17 62 23 C 76 28 78 40 74 50 C 66 64 20 64 18 42 Z" fill="url(#carpBody)" stroke="#1E3A8A" strokeWidth="3" />
          {/* Glossy back highlight */}
          <path d="M 28 28 C 38 23 52 23 60 27" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          {/* Soft cream tummy */}
          <path d="M 24 49 C 34 59 56 59 64 51 C 52 54 34 54 24 49 Z" fill="#EFF6FF" opacity="0.9" />
          {/* Little pectoral fin */}
          <path d="M 45 45 C 51 42 57 47 54 53 C 50 56 44 51 45 45 Z" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth="2.2" />
          <SparkleEye cx={32} cy={37} r={5.3} tint="#93C5FD" />
          <ellipse cx="26" cy="45" rx="6.5" ry="4" fill="url(#blushSoft)" />
          <path d="M 20 45 Q 24 49 28 46" fill="none" stroke="#1E3A8A" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'clown-fish' && (
        <g>
          <path d="M 70 40 C 82 28 92 22 94 28 C 90 38 90 44 94 52 C 92 58 82 52 70 40 Z" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M 38 22 C 46 11 58 12 61 23 Z" fill="#FDBA74" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M 18 42 C 18 22 44 17 62 24 C 75 29 77 41 72 51 C 63 64 20 64 18 42 Z" fill="url(#clownBody)" stroke="#7C2D12" strokeWidth="3" />
          <path d="M 41 21 C 46 36 46 48 41 62 L 51 62 C 56 48 56 36 51 21 Z" fill="#FFF7ED" />
          <path d="M 60 25 C 64 36 64 46 60 58 L 67 55 C 71 45 71 36 67 28 Z" fill="#FFF7ED" />
          <path d="M 27 28 C 36 24 44 23 50 25" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.5" />
          <SparkleEye cx={31} cy={37} r={5.2} tint="#FDBA74" />
          <ellipse cx="25" cy="45" rx="6" ry="3.8" fill="url(#blushSoft)" />
          <path d="M 20 44 Q 24 48 28 45" fill="none" stroke="#7C2D12" strokeWidth="2.3" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'puffer' && (
        <g>
          <path d="M 73 41 C 82 32 90 30 91 36 C 89 40 89 43 91 48 C 90 53 82 50 73 41 Z" fill="#FDE68A" stroke="#78350F" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Cute round spikes */}
          <path d="M 47 12 L 49 17 M 28 19 L 32 23 M 67 19 L 63 23 M 47 72 L 47 67 M 22 42 L 17 42" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <path d="M 21 42 C 21 24 34 15 48 15 C 63 15 76 25 76 42 C 76 59 63 69 48 69 C 33 69 21 59 21 42 Z" fill="url(#pufferBody)" stroke="#78350F" strokeWidth="3" />
          <path d="M 30 24 C 38 19 52 19 60 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          <path d="M 29 52 C 37 64 59 64 67 52 C 56 56 40 56 29 52 Z" fill="#FEFCE8" opacity="0.92" />
          <SparkleEye cx={36} cy={38} r={5.2} tint="#FDE047" />
          <SparkleEye cx={58} cy={38} r={5.2} tint="#FDE047" />
          <ellipse cx="28" cy="46" rx="6.5" ry="4" fill="url(#blushSoft)" />
          <ellipse cx="66" cy="46" rx="6.5" ry="4" fill="url(#blushSoft)" />
          <circle cx="47" cy="46" r="3.4" fill="#FB7185" stroke="#78350F" strokeWidth="2" />
        </g>
      )}

      {speciesId === 'pink-star' && (
        <g>
          <path
            d="M 50 9 C 54 9 59 23 62 27 C 66 29 83 28 85 33 C 86 37 72 45 69 49 C 68 53 75 68 71 71 C 67 74 55 63 50 62 C 45 63 33 74 29 71 C 25 68 32 53 31 49 C 28 45 14 37 15 33 C 17 28 34 29 38 27 C 41 23 46 9 50 9 Z"
            fill="url(#starBody)"
            stroke="#831843"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M 46 18 C 48 15 52 15 54 18" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.6" />
          <SparkleEye cx={41} cy={40} r={4.8} tint="#FBCFE8" />
          <SparkleEye cx={59} cy={40} r={4.8} tint="#FBCFE8" />
          <ellipse cx="33" cy="47" rx="5.5" ry="3.4" fill="url(#blushSoft)" />
          <ellipse cx="67" cy="47" rx="5.5" ry="3.4" fill="url(#blushSoft)" />
          <path d="M 45 48 Q 50 53 55 48" fill="none" stroke="#831843" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'purple-octo' && (
        <g>
          <path d="M 28 53 C 19 62 22 71 30 69 C 35 67 36 60 36 56" fill="none" stroke="#7C3AED" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M 42 56 C 40 67 45 72 50 69" fill="none" stroke="#7C3AED" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M 56 56 C 58 68 65 72 68 68" fill="none" stroke="#7C3AED" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M 69 52 C 79 60 79 69 71 69" fill="none" stroke="#7C3AED" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M 24 38 C 24 18 36 12 50 12 C 64 12 76 18 76 38 C 76 54 64 59 50 59 C 36 59 24 54 24 38 Z" fill="url(#octoBody)" stroke="#4C1D95" strokeWidth="3" />
          <path d="M 35 20 C 44 16 56 16 64 20" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
          <SparkleEye cx={39} cy={37} r={5.2} tint="#DDD6FE" />
          <SparkleEye cx={61} cy={37} r={5.2} tint="#DDD6FE" />
          <ellipse cx="30" cy="45" rx="6" ry="3.6" fill="url(#blushSoft)" />
          <ellipse cx="70" cy="45" rx="6" ry="3.6" fill="url(#blushSoft)" />
          <path d="M 46 46 Q 50 50 54 46" fill="none" stroke="#4C1D95" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'sword-fish' && (
        <g>
          <path d="M 25 41 L 4 38 L 25 35 Z" fill="#CCFBF1" stroke="#115E59" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M 74 40 C 84 26 94 20 96 24 C 89 35 89 45 96 56 C 94 60 84 54 74 40 Z" fill="#2DD4BF" stroke="#115E59" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M 38 24 C 46 9 57 9 62 24 Z" fill="#5EEAD4" stroke="#115E59" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M 22 40 C 24 23 48 20 66 26 C 78 30 80 41 75 49 C 66 60 24 59 22 40 Z" fill="url(#swordBody)" stroke="#115E59" strokeWidth="3" />
          <path d="M 32 28 C 44 24 58 24 66 28" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.55" />
          <SparkleEye cx={36} cy={37} r={4.9} tint="#99F6E4" />
          <ellipse cx="30" cy="44" rx="5.5" ry="3.2" fill="url(#blushSoft)" />
          <path d="M 27 45 Q 31 49 36 46" fill="none" stroke="#115E59" strokeWidth="2.3" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'toeic-whale' && (
        <g>
          {/* Cute water spout */}
          <path d="M 42 17 C 39 9 32 8 29 12 M 44 17 C 47 8 54 7 58 12" fill="none" stroke="#BAE6FD" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 74 44 C 85 32 95 30 96 37 C 90 43 90 48 95 55 C 86 58 78 53 74 46 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M 15 47 C 15 21 40 16 62 22 C 77 26 82 39 78 52 C 73 65 18 67 15 47 Z" fill="url(#whaleBody)" stroke="#0C4A6E" strokeWidth="3" />
          <path d="M 26 26 C 40 20 56 21 66 26" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.55" />
          <path d="M 17 50 C 34 61 58 61 73 52 C 54 66 24 64 17 50 Z" fill="#F0F9FF" />
          <SparkleEye cx={32} cy={40} r={5.3} tint="#7DD3FC" />
          <ellipse cx="24" cy="48" rx="6.2" ry="3.8" fill="url(#blushSoft)" />
          <path d="M 21 51 Q 29 56 36 52" fill="none" stroke="#0C4A6E" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {speciesId === 'golden-turtle' && (
        <g>
          <path d="M 19 54 C 18 61 28 63 34 57 C 32 52 22 50 19 54 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="2.6" />
          <path d="M 57 57 C 62 63 72 61 72 54 C 69 50 59 52 57 57 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="2.6" />
          <path d="M 10 43 C 10 34 18 30 26 32 C 33 35 33 48 25 52 C 17 54 10 50 10 43 Z" fill="#FEF08A" stroke="#92400E" strokeWidth="2.8" />
          <path d="M 27 49 C 28 22 72 22 76 49 C 62 54 40 54 27 49 Z" fill="url(#turtleShell)" stroke="#92400E" strokeWidth="3" />
          <path d="M 38 30 C 48 26 58 26 64 31" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.5" />
          <path d="M 41 33 L 52 41 L 63 33 M 37 46 L 67 46" fill="none" stroke="#FEF3C7" strokeWidth="2.4" strokeLinecap="round" />
          {/* Golden Crown */}
          <path d="M 42 25 L 40 13 L 48 18 L 52 10 L 56 18 L 64 13 L 62 25 Z" fill="#FDE047" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="52" cy="20" r="2.2" fill="#FB7185" />
          <SparkleEye cx={18} cy={40} r={4} tint="#FDE047" />
          <ellipse cx="14" cy="46" rx="4.5" ry="2.8" fill="url(#blushSoft)" />
          <path d="M 15 47 Q 19 50 23 47" fill="none" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
