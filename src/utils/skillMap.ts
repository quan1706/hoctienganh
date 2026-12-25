import type { SrsMap, UnitData } from '../types';
import { isDueForReview } from './storage';

export type SkillTrackId = 'vocab' | 'grammar' | 'pos' | 'ipa';
export type SkillLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface SkillTrackProgress {
  id: SkillTrackId;
  title: string;
  subtitle: string;
  total: number;
  seen: number;
  due: number;
  mastered: number;
  percent: number;
  level: SkillLevel;
  levelLabel: string;
  isFocus: boolean;
}

export interface SkillMapSummary {
  scopeLabel: string;
  overallPercent: number;
  masteredTracks: number;
  tracks: SkillTrackProgress[];
  focusTrack: SkillTrackProgress | null;
}

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  0: 'Chưa bắt đầu',
  1: 'Mới làm quen',
  2: 'Đang nhận diện',
  3: 'Cần ôn củng cố',
  4: 'Tự tin độc lập',
  5: 'Thành thạo vững',
};

const TRACK_META: Array<{
  id: SkillTrackId;
  title: string;
  subtitle: string;
  getIds: (unit: UnitData) => string[];
}> = [
  {
    id: 'vocab',
    title: 'Từ vựng',
    subtitle: 'Nghĩa, cụm từ & ghi nhớ',
    getIds: (u) => u.vocab.map((v) => v.id),
  },
  {
    id: 'grammar',
    title: 'Ngữ pháp',
    subtitle: 'Part 5, Part 6 & chia động từ',
    getIds: (u) => u.grammar.map((g) => g.id),
  },
  {
    id: 'pos',
    title: 'Từ loại',
    subtitle: 'Phân biệt N / V / Adj / Adv',
    getIds: (u) => u.posItems.map((p) => p.id),
  },
  {
    id: 'ipa',
    title: 'IPA & Âm tiết',
    subtitle: 'Phiên âm & trọng âm từ',
    getIds: (u) => u.ipaItems.map((i) => i.id),
  },
];

function scoreToLevel(
  total: number,
  seen: number,
  due: number,
  mastered: number,
  percent: number
): SkillLevel {
  if (total === 0 || seen === 0) return 0;
  if (percent < 20) return 1;
  if (percent < 40) return 2;
  if (percent < 65) return 3;
  if (percent >= 85 && due === 0 && mastered / total >= 0.75) return 5;
  return 4;
}

export function computeSkillMap(
  units: UnitData[],
  selectedUnitId: string,
  srs: SrsMap,
  now = Date.now()
): SkillMapSummary {
  const matched =
    selectedUnitId === 'all' ? units : units.filter((u) => u.id === selectedUnitId);
  const targetUnits = matched.length > 0 ? matched : units;
  const scopeLabel =
    selectedUnitId === 'all'
      ? `Tất cả (${units.length} chương)`
      : targetUnits[0]?.badge || 'Chương đang chọn';

  const tracks: SkillTrackProgress[] = TRACK_META.map((meta) => {
    const uniqueIds = new Set<string>();
    for (const unit of targetUnits) {
      for (const id of meta.getIds(unit)) {
        uniqueIds.add(id);
      }
    }

    const total = uniqueIds.size;
    let seen = 0;
    let due = 0;
    let mastered = 0;
    let scoreSum = 0;

    for (const id of uniqueIds) {
      const entry = srs[id];
      if (!entry) continue;
      if (entry.correct + entry.wrong > 0) seen += 1;
      if (isDueForReview(entry, now)) due += 1;
      if (entry.box >= 4) mastered += 1;

      if (entry.box === 1 && entry.wrong > entry.correct) {
        scoreSum += 0.12;
      } else {
        scoreSum += Math.min(1, entry.box / 5);
      }
    }

    const percent = total > 0 ? Math.round((scoreSum / total) * 100) : 0;
    const level = scoreToLevel(total, seen, due, mastered, percent);

    return {
      id: meta.id,
      title: meta.title,
      subtitle: meta.subtitle,
      total,
      seen,
      due,
      mastered,
      percent,
      level,
      levelLabel: SKILL_LEVEL_LABELS[level],
      isFocus: false,
    };
  });

  const nonEmpty = tracks.filter((t) => t.total > 0);
  const candidates = nonEmpty.filter((t) => t.level < 5);

  let focusTrack: SkillTrackProgress | null = null;
  if (candidates.length > 0) {
    const sorted = [...candidates].sort((a, b) => {
      if (a.level !== b.level) return a.level - b.level;
      if (a.due !== b.due) return b.due - a.due;
      return a.percent - b.percent;
    });
    focusTrack = sorted[0];
    focusTrack.isFocus = true;
  }

  const overallPercent =
    nonEmpty.length > 0
      ? Math.round(nonEmpty.reduce((acc, t) => acc + t.percent, 0) / nonEmpty.length)
      : 0;
  const masteredTracks = nonEmpty.filter((t) => t.level >= 4).length;

  return {
    scopeLabel,
    overallPercent,
    masteredTracks,
    tracks,
    focusTrack,
  };
}
