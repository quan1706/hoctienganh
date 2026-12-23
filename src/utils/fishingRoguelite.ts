import type { GrammarQuestion, VocabItem } from '../types';
import { FISH_SPECIES, type FishSpecies } from './../components/fishing/ChibiFishSvg';

export type SkillId = 'freeze' | 'lightning' | 'magnet';
export type BuffId = 'lightning-hook' | 'grammar-shield' | 'coin-rain';

export interface SkillMeta {
  id: SkillId;
  key: 'F1' | 'F2' | 'F3';
  emoji: string;
  name: string;
  shortDesc: string;
  cost: number; // skill energy cost
}

export interface BuffMeta {
  id: BuffId;
  key: '1' | '2' | '3';
  emoji: string;
  name: string;
  description: string;
  accent: string;
}

export interface BossProfile {
  id: 'grammar-kraken' | 'toeic-shark';
  name: string;
  subtitle: string;
  maxHp: number;
  rewardCoins: number;
}

export interface BossChallenge {
  id: string;
  sourceId: string; // Original vocab/grammar item ID for SRS tracking
  kind: 'vocab' | 'part5';
  prompt: string;
  subPrompt: string;
  answer: string;
  speakText: string;
  explanation: string;
}

export const SKILL_LIST: SkillMeta[] = [
  {
    id: 'freeze',
    key: 'F1',
    emoji: '❄️',
    name: 'Đóng Băng',
    shortDesc: 'Ngưng Boss 8s',
    cost: 2,
  },
  {
    id: 'lightning',
    key: 'F2',
    emoji: '⚡',
    name: 'Sét Gợi Ý',
    shortDesc: 'Điền 50% từ',
    cost: 2,
  },
  {
    id: 'magnet',
    key: 'F3',
    emoji: '🧲',
    name: 'Nam Châm Xu',
    shortDesc: 'x2 Xu (3 lượt)',
    cost: 2,
  },
];

export const BUFF_CARDS: BuffMeta[] = [
  {
    id: 'lightning-hook',
    key: '1',
    emoji: '⚡',
    name: 'Lưỡi Câu Sét',
    description: '30% tỉ lệ câu 1 phát dính liền 2 con cá & mở khóa gấp đôi!',
    accent: '#38BDF8',
  },
  {
    id: 'grammar-shield',
    key: '2',
    emoji: '🛡️',
    name: 'Khiên Ngữ Pháp',
    description: 'Chặn 1 lần gõ sai đầu tiên không mất độ bền dây & không mất Combo.',
    accent: '#A78BFA',
  },
  {
    id: 'coin-rain',
    key: '3',
    emoji: '💰',
    name: 'Cơn Mưa Xu',
    description: 'Trả lời đúng dưới 4 giây thưởng x3 Xu + hiệu ứng CRIT!',
    accent: '#F59E0B',
  },
];

export const BOSS_ROSTER: BossProfile[] = [
  {
    id: 'grammar-kraken',
    name: 'Bạch Tuộc Ngữ Pháp',
    subtitle: 'Boss Hải Vương • 3 HP',
    maxHp: 3,
    rewardCoins: 100,
  },
  {
    id: 'toeic-shark',
    name: 'Cá Mập TOEIC 450',
    subtitle: 'Boss Hải Vương • 3 HP',
    maxHp: 3,
    rewardCoins: 100,
  },
];

export function pickRandomBoss(bossCount: number): BossProfile {
  return BOSS_ROSTER[bossCount % BOSS_ROSTER.length];
}

/**
 * Build 3 consecutive rapid challenges (mix of Vocab typing + single-word TOEIC Part 5)
 * to defeat a 3-HP Sea Boss.
 */
export function buildBossChallenges(
  vocabPool: VocabItem[],
  grammarPool: GrammarQuestion[],
  seed: number
): BossChallenge[] {
  const validPart5 = grammarPool.filter((g) => {
    const ans = g.options[g.answerIndex] || '';
    return ans.length >= 2 && ans.length <= 15 && !ans.includes('/') && !ans.includes(' ');
  });

  const challenges: BossChallenge[] = [];

  // Hit 1: Vocabulary English typing
  const v1 = vocabPool[(seed * 3) % Math.max(1, vocabPool.length)];
  if (v1) {
    challenges.push({
      id: `boss-${v1.id}`,
      sourceId: v1.id,
      kind: 'vocab',
      prompt: `Gõ từ tiếng Anh: "${v1.meaning}"`,
      subPrompt: `(${v1.type})${v1.ipa ? ` • ${v1.ipa}` : ''}`,
      answer: v1.word,
      speakText: v1.word,
      explanation: `${v1.word} (${v1.type}): ${v1.meaning}`,
    });
  }

  // Hit 2: TOEIC Part 5 Fill-in-the-blank (if available, otherwise vocab)
  const g1 = validPart5[seed % Math.max(1, validPart5.length)];
  if (g1) {
    const ans = g1.options[g1.answerIndex];
    challenges.push({
      id: `boss-${g1.id}`,
      sourceId: g1.id,
      kind: 'part5',
      prompt: g1.sentence,
      subPrompt: `Part 5 • Chọn gõ 1 trong: ${g1.options.join(' / ')}`,
      answer: ans,
      speakText: ans,
      explanation: g1.explanation,
    });
  } else {
    const vFallback = vocabPool[(seed * 3 + 1) % Math.max(1, vocabPool.length)];
    if (vFallback) {
      challenges.push({
        id: `boss-${vFallback.id}`,
        sourceId: vFallback.id,
        kind: 'vocab',
        prompt: `Gõ từ tiếng Anh: "${vFallback.meaning}"`,
        subPrompt: `(${vFallback.type})${vFallback.ipa ? ` • ${vFallback.ipa}` : ''}`,
        answer: vFallback.word,
        speakText: vFallback.word,
        explanation: `${vFallback.word} (${vFallback.type}): ${vFallback.meaning}`,
      });
    }
  }

  // Hit 3: Final Boss Blow (Part 5 or Vocab)
  const g2 = validPart5[(seed + 1) % Math.max(1, validPart5.length)];
  if (g2 && g2.id !== g1?.id) {
    const ans = g2.options[g2.answerIndex];
    challenges.push({
      id: `boss-${g2.id}`,
      sourceId: g2.id,
      kind: 'part5',
      prompt: g2.sentence,
      subPrompt: `Đòn kết liễu Part 5 • ${g2.options.join(' / ')}`,
      answer: ans,
      speakText: ans,
      explanation: g2.explanation,
    });
  } else {
    const v3 = vocabPool[(seed * 3 + 2) % Math.max(1, vocabPool.length)];
    if (v3) {
      challenges.push({
        id: `boss-${v3.id}`,
        sourceId: v3.id,
        kind: 'vocab',
        prompt: `Đòn kết liễu! Gõ từ: "${v3.meaning}"`,
        subPrompt: `(${v3.type})${v3.ipa ? ` • ${v3.ipa}` : ''}`,
        answer: v3.word,
        speakText: v3.word,
        explanation: `${v3.word} (${v3.type}): ${v3.meaning}`,
      });
    }
  }

  return challenges;
}

/**
 * Guaranteed Rare or Legendary fish drop for defeating a Sea Boss!
 */
export function pickBossRewardFish(): FishSpecies {
  const highTier = FISH_SPECIES.filter((f) => f.rarity === 'rare' || f.rarity === 'legendary');
  return highTier[Math.floor(Math.random() * highTier.length)];
}

/**
 * Reveal 50% prefix of target string for the [2] Lightning Hint skill.
 */
export function getHalfFillPrefix(target: string): string {
  const clean = target.replace(/\([^)]*\)/g, '').split(/[,;/]/)[0].trim();
  const halfLen = Math.max(2, Math.ceil(clean.length * 0.5));
  return clean.slice(0, halfLen);
}
