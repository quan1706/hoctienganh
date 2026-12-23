import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  GrammarNote,
  GrammarVisualConfig,
  VisualBucketsBlock,
  VisualContrastBlock,
  VisualMatrix2x2Block,
  VisualShelfToggleBlock,
  VisualSoundPairsBlock,
} from '../types';
import { playSound } from '../utils/sound';

interface VisualGrammarDeckProps {
  unitId: string;
  notes: GrammarNote[];
}

/**
 * Large, clear SVG battery/level gauge for Matrix 2x2 rows
 */
const LevelGaugeSvg: React.FC<{ pct: number; tone: 'mint' | 'rose' | 'amber' }> = ({
  pct,
  tone,
}) => {
  const clamped = Math.max(6, Math.min(100, pct));
  const fillWidth = Math.round((clamped / 100) * 62);
  const fillHex =
    tone === 'mint' ? '#10B981' : tone === 'amber' ? '#F59E0B' : '#F43F5E';
  const trackHex =
    tone === 'mint' ? '#D1FAE5' : tone === 'amber' ? '#FEF3C7' : '#FFE4E6';

  return (
    <svg
      width="76"
      height="26"
      viewBox="0 0 76 26"
      aria-hidden="true"
      className="vg-gauge-svg"
    >
      <rect
        x="1.5"
        y="2.5"
        width="68"
        height="21"
        rx="7"
        fill={trackHex}
        stroke={fillHex}
        strokeWidth="2"
      />
      <rect x="4.5" y="5.5" width={fillWidth} height="15" rx="4.5" fill={fillHex} />
      <rect x="71.5" y="8.5" width="3" height="9" rx="1.5" fill={fillHex} />
    </svg>
  );
};

/**
 * Highlights only the bracketed keyword `[word]` inside Wrong/Right contrast sentences
 * so learners spot the exact 1-word trap immediately without unreadable full-line strikethroughs.
 */
function renderDiffSentence(text: string, kind: 'wrong' | 'right'): React.ReactNode {
  const parts = text.split(/(\[[^\]]+\])/g);
  if (parts.length === 1) {
    return <span className="vg-diff-plain">{text}</span>;
  }
  return parts.map((part, i) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      const inner = part.slice(1, -1);
      return (
        <mark
          key={i}
          className={kind === 'wrong' ? 'vg-mark-wrong' : 'vg-mark-right'}
        >
          {inner}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const VisualGrammarDeck: React.FC<VisualGrammarDeckProps> = ({ unitId, notes }) => {
  const [selectedChipByCard, setSelectedChipByCard] = useState<Record<string, number>>({});
  const [scenarioIdxByCard, setScenarioIdxByCard] = useState<Record<string, number>>({});
  const [openQuizByCard, setOpenQuizByCard] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, 0 | 1>>({});
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = (rawText: string) => {
    const clean = rawText
      .replace(/\[|\]/g, '')
      .replace(/\([^)]*\)/g, '')
      .trim();
    if (!clean) return;

    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      setSpeechNotice('Trình duyệt hiện tại chưa hỗ trợ đọc phát âm (Web Speech API).');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new window.SpeechSynthesisUtterance(clean);
      utter.lang = 'en-US';
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
      if (speechNotice) setSpeechNotice(null);
    } catch {
      setSpeechNotice('Không thể phát âm trên trình duyệt này.');
    }
  };

  if (notes.length === 0) return null;

  const hasAnyVisual = notes.some(
    (n) => Boolean(n.visual) || Boolean(n.contrasts?.length) || Boolean(n.quickChecks?.length)
  );

  // Backward-compatible fallback for legacy units & user-uploaded .docx units
  if (!hasAnyVisual) {
    return (
      <div className="notes-grid">
        {notes.map((note, idx) => (
          <div key={`${unitId}-plain-${idx}`} className="card note-card">
            <h3>{note.title}</h3>
            <p>{note.summary}</p>
            {note.examples && (
              <ul>
                {note.examples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    );
  }

  const renderBuckets = (block: VisualBucketsBlock, cardKey: string) => {
    const chips = block.interactiveChips || [];
    const activeChipIdx = selectedChipByCard[cardKey] ?? 0;
    const activeChip = chips[activeChipIdx] ?? chips[0];

    return (
      <div className="vg-visual-stack">
        <div className="vg-buckets-grid">
          {block.columns.map((col, cIdx) => (
            <div key={cIdx} className={`vg-bucket vg-tone-${col.tone}`}>
              <div className="vg-bucket-head">
                <span className="vg-bucket-badge">{col.badge}</span>
                <strong className="vg-bucket-title">{col.label}</strong>
              </div>
              <div className="vg-bucket-rules">
                {col.rules.map((r, rIdx) => (
                  <span key={rIdx} className="vg-rule-pill">
                    {r}
                  </span>
                ))}
              </div>
              <div className="vg-bucket-samples">
                {col.samples.map((s, sIdx) => (
                  <span key={sIdx} className="vg-sample-tag">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {block.formulaBanner && (
          <div className="vg-formula-banner">
            <span className="vg-formula-icon">{block.formulaBanner.icon}</span>
            <div className="vg-formula-body">
              <div className="vg-formula-parts">
                {block.formulaBanner.parts.map((part, pIdx) => (
                  <React.Fragment key={pIdx}>
                    {pIdx > 0 && <span className="vg-formula-plus">+</span>}
                    <span className="vg-formula-box">{part}</span>
                  </React.Fragment>
                ))}
              </div>
              <span className="vg-formula-caption">{block.formulaBanner.caption}</span>
            </div>
          </div>
        )}

        {chips.length > 0 && activeChip && (
          <div className="vg-chip-sandbox">
            <div className="vg-chip-bar">
              <span className="vg-sandbox-label">👆 Bấm chọn từ hay ra thi để xem ví dụ:</span>
              <div className="vg-chip-list" role="tablist">
                {chips.map((c, idx) => (
                  <button
                    key={c.word}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeChipIdx}
                    className={`vg-word-chip ${idx === activeChipIdx ? 'active' : ''}`}
                    onClick={() => {
                      playSound('pop');
                      setSelectedChipByCard((prev) => ({ ...prev, [cardKey]: idx }));
                    }}
                  >
                    <span>{c.icon}</span>
                    <span>{c.word}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="vg-chip-inspector">
              <div className="vg-chip-inspector-top">
                <div className="vg-chip-word-group">
                  <span className="vg-chip-big-icon">{activeChip.icon}</span>
                  <strong className="vg-chip-word-title">{activeChip.word}</strong>
                  <span className="vg-chip-type-tag">{activeChip.tag}</span>
                </div>
                <button
                  type="button"
                  className="vg-audio-btn"
                  onClick={() => handleSpeak(activeChip.speakText || activeChip.right)}
                  title="Nghe phát âm mẫu"
                >
                  <Volume2 size={15} />
                  <span>Nghe mẫu</span>
                </button>
              </div>
              <div className="vg-chip-compare">
                <span className="vg-inline-wrong">❌ {activeChip.wrong}</span>
                <ArrowRight size={16} className="vg-arrow-muted" />
                <span className="vg-inline-right">✅ {activeChip.right}</span>
              </div>
              <p className="vg-chip-note">💡 {activeChip.note}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSoundPairs = (block: VisualSoundPairsBlock) => (
    <div className="vg-visual-stack">
      {block.ruleHeadline && (
        <div className="vg-sound-headline">{block.ruleHeadline}</div>
      )}

      {block.items && block.items.length > 0 && (
        <div className="vg-sound-grid">
          {block.items.map((item, idx) => (
            <div key={idx} className={`vg-sound-card vg-tone-${item.tone}`}>
              <div className="vg-sound-top">
                <strong className="vg-sound-phrase">{item.phrase}</strong>
                <button
                  type="button"
                  className="vg-audio-btn"
                  onClick={() => handleSpeak(item.speakText)}
                  title={`Nghe phát âm: ${item.speakText}`}
                >
                  <Volume2 size={15} />
                  <span>Nghe</span>
                </button>
              </div>
              <div className="vg-ear-eye-row">
                <span className="vg-eye-trap">👁️❌ {item.eyeSees}</span>
                <span className="vg-ear-win">👂✅ {item.earHears}</span>
              </div>
              <div className="vg-sound-verdict">{item.verdict}</div>
            </div>
          ))}
        </div>
      )}

      {block.steps && block.steps.length > 0 && (
        <div className="vg-timeline-strip">
          {block.steps.map((st, idx) => (
            <div
              key={idx}
              className={`vg-timeline-step ${st.tone ? `vg-tone-${st.tone}` : ''}`}
            >
              <div className="vg-timeline-top">
                <span className="vg-timeline-big-icon">{st.icon}</span>
                {st.speakText && (
                  <button
                    type="button"
                    className="vg-audio-btn"
                    onClick={() => handleSpeak(st.speakText!)}
                  >
                    <Volume2 size={14} />
                    <span>Nghe</span>
                  </button>
                )}
              </div>
              <span className="vg-timeline-badge">{st.badge}</span>
              <p className="vg-timeline-example">{st.example}</p>
              <span className="vg-timeline-caption">{st.caption}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderMatrix2x2 = (block: VisualMatrix2x2Block) => (
    <div className="vg-visual-stack">
      {block.colHeaders && block.rows && block.rows.length > 0 && (
        <div className="vg-matrix-table">
          <div className="vg-matrix-header">
            <div className="vg-matrix-corner">Mức lượng</div>
            <div className="vg-matrix-col-head">{block.colHeaders[0]}</div>
            <div className="vg-matrix-col-head">{block.colHeaders[1]}</div>
          </div>

          {block.rows.map((row, rIdx) => (
            <div key={rIdx} className="vg-matrix-row">
              <div className="vg-matrix-row-label">
                <div className="vg-gauge-wrap">
                  <span className="vg-gauge-emoji">{row.moodIcon}</span>
                  <LevelGaugeSvg pct={row.levelPct} tone={row.gaugeTone} />
                </div>
                <span className="vg-row-title">{row.rowLabel}</span>
              </div>

              {row.cells.map((cell, cIdx) => (
                <div key={cIdx} className="vg-matrix-cell">
                  <div className="vg-matrix-cell-top">
                    <strong className="vg-matrix-kw">{cell.keyword}</strong>
                    {cell.speakText && (
                      <button
                        type="button"
                        className="vg-audio-icon-btn"
                        onClick={() => handleSpeak(cell.speakText!)}
                        title={`Nghe: ${cell.speakText}`}
                        aria-label={`Nghe ví dụ ${cell.keyword}`}
                      >
                        <Volume2 size={14} />
                      </button>
                    )}
                  </div>
                  <span className="vg-matrix-ex">{cell.example}</span>
                  {cell.subnote && <small className="vg-matrix-sub">{cell.subnote}</small>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {block.spotlights && block.spotlights.length > 0 && (
        <div className="vg-spotlights-grid">
          {block.spotlights.map((sp, idx) => (
            <div key={idx} className={`vg-spotlight-card vg-tone-${sp.tone}`}>
              <div className="vg-spotlight-top">
                <span className="vg-spotlight-icon">{sp.icon}</span>
                {sp.badge && <span className="vg-spotlight-badge">{sp.badge}</span>}
                {sp.speakText && (
                  <button
                    type="button"
                    className="vg-audio-btn"
                    onClick={() => handleSpeak(sp.speakText!)}
                  >
                    <Volume2 size={14} />
                    <span>Nghe</span>
                  </button>
                )}
              </div>
              <div className="vg-spotlight-formula">
                <span className="vg-sp-prefix">{sp.prefix}</span>
                <span className="vg-sp-focus">{sp.focusWord}</span>
                <ArrowRight size={16} className="vg-arrow-muted" />
                <span className="vg-sp-verb">{sp.verb}</span>
              </div>
              {sp.example && <p className="vg-spotlight-ex">“{sp.example}”</p>}
              <span className="vg-spotlight-meaning">{sp.meaning}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderShelfToggle = (block: VisualShelfToggleBlock, cardKey: string) => {
    const scenarios = block.scenarios || [];
    const activeIdx = scenarioIdxByCard[cardKey] ?? 0;
    const scenario = scenarios[activeIdx] ?? scenarios[0];

    return (
      <div className="vg-visual-stack">
        {scenarios.length > 1 && (
          <div className="vg-shelf-tabs" role="tablist">
            {scenarios.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                className={`vg-shelf-tab ${idx === activeIdx ? 'active' : ''}`}
                onClick={() => {
                  playSound('pop');
                  setScenarioIdxByCard((prev) => ({ ...prev, [cardKey]: idx }));
                }}
              >
                {sc.tabLabel}
              </button>
            ))}
          </div>
        )}

        {scenario && (
          <div className="vg-shelf-stage">
            <p className="vg-shelf-context">{scenario.contextDesc}</p>

            <div className={`vg-shelf-tokens ${scenario.framedBox ? 'is-framed' : 'is-open'}`}>
              {scenario.framedBox && (
                <span className="vg-frame-lock-badge">🔒 Tổng chỉ có 2</span>
              )}
              {scenario.tokens.map((tk, tIdx) => (
                <div key={tIdx} className={`vg-token vg-token--${tk.status}`}>
                  <span className="vg-token-icon">{tk.icon}</span>
                  <span className="vg-token-lbl">{tk.label}</span>
                </div>
              ))}
              {!scenario.framedBox && <span className="vg-open-dots">••• còn nhiều</span>}
            </div>

            <div className="vg-shelf-rules">
              {scenario.rules.map((r, rIdx) => (
                <div key={rIdx} className="vg-shelf-rule-row">
                  <div className="vg-shelf-rule-left">
                    <span className="vg-kw-pill">{r.keyword}</span>
                    <span className="vg-pattern-text">{r.pattern}</span>
                  </div>
                  <div className="vg-shelf-rule-right">
                    <span className="vg-shelf-example">“{r.example}”</span>
                    {r.speakText && (
                      <button
                        type="button"
                        className="vg-audio-icon-btn"
                        onClick={() => handleSpeak(r.speakText!)}
                        title={`Nghe: ${r.speakText}`}
                        aria-label={`Nghe ${r.keyword}`}
                      >
                        <Volume2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {block.equations && block.equations.length > 0 && (
          <div className="vg-equations-strip">
            {block.equations.map((eq, idx) => (
              <div key={idx} className="vg-equation-card">
                <div className="vg-equation-top">
                  {eq.badge && <span className="vg-eq-badge">{eq.badge}</span>}
                  {eq.speakText && (
                    <button
                      type="button"
                      className="vg-audio-btn"
                      onClick={() => handleSpeak(eq.speakText!)}
                    >
                      <Volume2 size={14} />
                      <span>Nghe</span>
                    </button>
                  )}
                </div>
                <div className="vg-eq-math">
                  <span className="vg-eq-box">{eq.left}</span>
                  <span className="vg-eq-op">+</span>
                  <span className="vg-eq-box">{eq.plus}</span>
                  <span className="vg-eq-op">=</span>
                  <span className="vg-eq-result">{eq.result}</span>
                </div>
                <p className="vg-eq-example">{eq.example}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderContrastBlock = (block: VisualContrastBlock) => (
    <div className="vg-contrast-pills">
      {block.pills.map((p, idx) => (
        <div key={idx} className="vg-contrast-pill-card">
          <div className="vg-cp-head">
            <span className="vg-cp-icon">{p.icon}</span>
            <strong>{p.label}</strong>
          </div>
          <code className="vg-cp-formula">{p.formula}</code>
          <span className="vg-cp-ex">{p.example}</span>
        </div>
      ))}
    </div>
  );

  const renderTier1Visual = (visual: GrammarVisualConfig, cardKey: string) => {
    switch (visual.visualType) {
      case 'buckets':
        return renderBuckets(visual, cardKey);
      case 'sound-pairs':
        return renderSoundPairs(visual);
      case 'matrix-2x2':
        return renderMatrix2x2(visual);
      case 'shelf-toggle':
        return renderShelfToggle(visual, cardKey);
      case 'contrast':
        return renderContrastBlock(visual);
    }
  };

  return (
    <div className="vg-deck">
      {speechNotice && (
        <div className="vg-speech-fallback" role="status">
          <AlertCircle size={16} />
          <span>{speechNotice}</span>
        </div>
      )}

      {/* Quick-jump TOC strip so each single-concept frame is 1 click away */}
      {notes.length > 1 && (
        <nav className="vg-toc-bar" aria-label="Mục lục khung kiến thức">
          {notes.map((n, idx) => (
            <a
              key={idx}
              href={`#${unitId}-frame-${idx}`}
              className="vg-toc-pill"
              onClick={() => playSound('pop')}
            >
              {n.title}
            </a>
          ))}
        </nav>
      )}

      <div className="vg-frames-stack">
        {notes.map((note, idx) => {
          const cardKey = `${unitId}-vg-${idx}`;
          const frameAnchor = `${unitId}-frame-${idx}`;
          const checks = note.quickChecks || [];
          const isQuizOpen = Boolean(openQuizByCard[cardKey]);
          const answeredCount = checks.filter(
            (chk) => quizAnswers[`${unitId}-${chk.id}`] !== undefined
          ).length;
          const correctCount = checks.filter(
            (chk) => quizAnswers[`${unitId}-${chk.id}`] === chk.answerIndex
          ).length;

          if (!note.visual && !note.contrasts?.length && !checks.length) {
            return (
              <div key={cardKey} id={frameAnchor} className="card note-card">
                <h3>{note.title}</h3>
                <p>{note.summary}</p>
                {note.examples && (
                  <ul>
                    {note.examples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          }

          return (
            <article key={cardKey} id={frameAnchor} className="card vg-card">
              <header className="vg-card-header">
                <div className="vg-frame-badge">Khung {idx + 1} / {notes.length}</div>
                <h3 className="vg-card-title">{note.title}</h3>
                <p className="vg-card-summary">{note.summary}</p>
              </header>

              {/* TIER 1: Focused Single-Concept Visual */}
              {note.visual && (
                <section className="vg-tier1" aria-label="Sơ đồ trực quan">
                  {renderTier1Visual(note.visual, cardKey)}
                </section>
              )}

              {/* TIER 2: Crisp Wrong ❌ vs Right ✅ Comparison */}
              {note.contrasts && note.contrasts.length > 0 && (
                <section className="vg-tier2" aria-label="Đối chiếu bẫy sai và câu đúng">
                  <div className="vg-contrasts-list">
                    {note.contrasts.map((pair, pIdx) => (
                      <div key={pIdx} className="vg-contrast-row">
                        <div className="vg-contrast-pair">
                          <div className="vg-bad-pill">
                            <XCircle size={16} className="vg-diff-icon" />
                            <span>{renderDiffSentence(pair.wrong, 'wrong')}</span>
                          </div>
                          <div className="vg-good-pill">
                            <CheckCircle2 size={16} className="vg-diff-icon" />
                            <span>{renderDiffSentence(pair.right, 'right')}</span>
                          </div>
                        </div>
                        {pair.tip && <span className="vg-contrast-tip">👉 {pair.tip}</span>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* TIER 3: Collapsible 5-Second Reflex Check Accordion */}
              {checks.length > 0 && (
                <section className="vg-tier3">
                  <button
                    type="button"
                    className={`vg-quiz-toggle ${isQuizOpen ? 'is-open' : ''}`}
                    aria-expanded={isQuizOpen}
                    onClick={() => {
                      playSound('pop');
                      setOpenQuizByCard((prev) => ({
                        ...prev,
                        [cardKey]: !prev[cardKey],
                      }));
                    }}
                  >
                    <span className="vg-quiz-toggle-left">
                      <Zap size={16} />
                      <span>Thử phản xạ 5 giây ⚡ ({checks.length} câu)</span>
                      {answeredCount > 0 && (
                        <span
                          className={`vg-quiz-score-pill ${
                            correctCount === checks.length ? 'all-good' : ''
                          }`}
                        >
                          {correctCount}/{checks.length} đúng
                        </span>
                      )}
                    </span>
                    {isQuizOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>

                  {isQuizOpen && (
                    <div className="vg-quiz-body">
                      {checks.map((chk) => {
                        const ansKey = `${unitId}-${chk.id}`;
                        const picked = quizAnswers[ansKey];
                        const isSolved = picked !== undefined;

                        return (
                          <div key={chk.id} className="vg-quiz-item">
                            <p className="vg-quiz-prompt">{chk.prompt}</p>
                            <div className="vg-quiz-opts">
                              {chk.options.map((opt, optIdx) => {
                                const idx01 = optIdx as 0 | 1;
                                const isRightOpt = idx01 === chk.answerIndex;
                                const isPicked = picked === idx01;
                                const stateCls = isSolved
                                  ? isRightOpt
                                    ? 'is-correct'
                                    : isPicked
                                    ? 'is-wrong'
                                    : ''
                                  : '';

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={isSolved}
                                    className={`vg-quiz-opt ${stateCls}`}
                                    onClick={() => {
                                      playSound(isRightOpt ? 'correct' : 'wrong');
                                      setQuizAnswers((prev) => ({
                                        ...prev,
                                        [ansKey]: idx01,
                                      }));
                                    }}
                                  >
                                    <span>{opt}</span>
                                    {isSolved && isRightOpt && <CheckCircle2 size={16} />}
                                    {isSolved && isPicked && !isRightOpt && <XCircle size={16} />}
                                  </button>
                                );
                              })}
                            </div>
                            {isSolved && <p className="vg-quiz-why">💡 {chk.why}</p>}
                          </div>
                        );
                      })}

                      {answeredCount > 0 && (
                        <button
                          type="button"
                          className="vg-quiz-reset"
                          onClick={() => {
                            playSound('pop');
                            setQuizAnswers((prev) => {
                              const next = { ...prev };
                              for (const chk of checks) {
                                delete next[`${unitId}-${chk.id}`];
                              }
                              return next;
                            });
                          }}
                        >
                          <RotateCcw size={13} /> Làm lại phản xạ
                        </button>
                      )}
                    </div>
                  )}
                </section>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
