import React, { useMemo } from 'react';
import {
  AudioLines,
  BookMarked,
  Play,
  ScrollText,
  Tags,
  Target,
} from 'lucide-react';
import type { SrsMap, UnitData } from '../types';
import { computeSkillMap, type SkillTrackId } from '../utils/skillMap';
import { playSound } from '../utils/sound';

interface SocraticSkillMapProps {
  units: UnitData[];
  selectedUnitId: string;
  srs: SrsMap;
  onPracticeSkill: (skill: SkillTrackId) => void;
}

const TRACK_ICONS: Record<SkillTrackId, React.ReactNode> = {
  vocab: <BookMarked size={17} strokeWidth={1.75} />,
  grammar: <ScrollText size={17} strokeWidth={1.75} />,
  pos: <Tags size={17} strokeWidth={1.75} />,
  ipa: <AudioLines size={17} strokeWidth={1.75} />,
};

export const SocraticSkillMap: React.FC<SocraticSkillMapProps> = ({
  units,
  selectedUnitId,
  srs,
  onPracticeSkill,
}) => {
  const summary = useMemo(
    () => computeSkillMap(units, selectedUnitId, srs),
    [units, selectedUnitId, srs]
  );

  const handleLaunch = (skill: SkillTrackId) => {
    playSound('pop');
    onPracticeSkill(skill);
  };

  return (
    <section className="card skill-map-card" aria-label="Bản đồ kỹ năng TOEIC từ 0 đến 5">
      <div className="skill-map-header">
        <div className="skill-map-title-group">
          <span className="skill-map-title-icon" aria-hidden="true">
            <Target size={18} strokeWidth={1.8} />
          </span>
          <div>
            <h3 className="section-title">Bản đồ kỹ năng (0–5)</h3>
            <p className="skill-map-meta">
              {summary.scopeLabel} · Tổng quan <strong>{summary.overallPercent}%</strong> ·{' '}
              {summary.masteredTracks}/{summary.tracks.filter((t) => t.total > 0).length} mảng đạt
              mức 4+
            </p>
          </div>
        </div>

        {summary.focusTrack && (
          <button
            type="button"
            className="btn skill-focus-cta"
            onClick={() => handleLaunch(summary.focusTrack!.id)}
          >
            <Play size={14} fill="currentColor" />
            <span>Luyện mảng yếu: {summary.focusTrack.title}</span>
          </button>
        )}
      </div>

      <div className="skill-overall-bar" aria-label={`Tiến độ tổng quan ${summary.overallPercent}%`}>
        <div
          className="skill-overall-fill"
          style={{ width: `${summary.overallPercent}%` }}
        />
      </div>

      <div className="skill-map-grid">
        {summary.tracks.map((track) => (
          <div
            key={track.id}
            className={`skill-tile skill-tile--${track.id} ${track.isFocus ? 'is-focus' : ''}`}
          >
            <div className="skill-tile-top">
              <div className="skill-tile-identity">
                <span className="skill-tile-icon" aria-hidden="true">
                  {TRACK_ICONS[track.id]}
                </span>
                <div>
                  <div className="skill-tile-title-row">
                    <strong>{track.title}</strong>
                    {track.isFocus && <span className="skill-priority-badge">Ưu tiên</span>}
                  </div>
                  <span className="skill-tile-sub">{track.subtitle}</span>
                </div>
              </div>

              <div className="skill-tile-level">
                <span className="skill-level-num">Lv.{track.level}/5</span>
                <span className="skill-level-label">{track.levelLabel}</span>
              </div>
            </div>

            <div
              className="skill-segments"
              role="img"
              aria-label={`${track.title}: mức ${track.level} trên 5`}
            >
              {[0, 1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={`skill-segment ${step < track.level ? 'is-filled' : ''}`}
                />
              ))}
            </div>

            <div className="skill-tile-footer">
              <span className="skill-tile-stats">
                {track.seen}/{track.total} đã ôn
                {track.due > 0 ? ` · ${track.due} đến hạn` : ''}
              </span>
              <button
                type="button"
                className="skill-tile-btn"
                disabled={track.total === 0}
                onClick={() => handleLaunch(track.id)}
              >
                Luyện
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
