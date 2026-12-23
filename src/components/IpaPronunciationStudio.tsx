import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  COMPOUND_NOUN_EXAMPLES,
  CONFUSING_IPA_PAIRS,
  ELISION_EXAMPLES,
  IPA_SYMBOLS,
  LINKING_EXAMPLES,
  MINI_IPA_QUIZ,
  SYLLABLE_WORD_GUIDES,
  type IpaGroupKey,
  type SyllableWordGuide,
} from '../data/ipaGuideData';
import { playSound } from '../utils/sound';
import { VocalTractDiagram } from './VocalTractDiagram';

interface IpaPronunciationStudioProps {
  variant?: 'full' | 'modal';
}

type GroupFilter = 'all' | IpaGroupKey;
type ModalSubTab = 'chart' | 'pairs' | 'blending';

const GROUP_META: { id: GroupFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả (27)' },
  { id: 'marks', label: '2 Dấu Nhịp (ˈ ː)' },
  { id: 'monophthongs', label: 'Nguyên âm đơn (12)' },
  { id: 'diphthongs', label: 'Nguyên âm đôi (7)' },
  { id: 'consonants', label: '6 Phụ âm lạ mắt' },
];

export const IpaPronunciationStudio: React.FC<IpaPronunciationStudioProps> = ({
  variant = 'full',
}) => {
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [selectedSymbolId, setSelectedSymbolId] = useState<string>('v-schwa');
  const [activeExampleIdx, setActiveExampleIdx] = useState<0 | 1>(0);
  const [selectedWordId, setSelectedWordId] = useState<string>(SYLLABLE_WORD_GUIDES[0].id);
  const [blendingStepIdx, setBlendingStepIdx] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [modalTab, setModalTab] = useState<ModalSubTab>('chart');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const blendTimersRef = useRef<number[]>([]);

  const clearBlendTimers = useCallback(() => {
    for (const t of blendTimersRef.current) {
      window.clearTimeout(t);
    }
    blendTimersRef.current = [];
    setBlendingStepIdx(null);
  }, []);

  useEffect(() => {
    return () => {
      clearBlendTimers();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearBlendTimers]);

  const speakSample = useCallback(
    (rawText: string, speed: 'normal' | 'slow' = 'normal') => {
      const clean = rawText.replace(/\([^)]*\)/g, '').trim();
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
        utter.rate = speed === 'slow' ? 0.58 : 0.88;
        window.speechSynthesis.speak(utter);
        if (speechNotice) setSpeechNotice(null);
      } catch {
        setSpeechNotice('Không thể phát âm trên trình duyệt này.');
      }
    },
    [speechNotice]
  );

  const activeSymbol =
    IPA_SYMBOLS.find((s) => s.id === selectedSymbolId) || IPA_SYMBOLS[0];

  // Keyboard shortcuts H (Normal) & G (Slow) for the currently selected IPA symbol example
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const targetWord = activeSymbol.examples[activeExampleIdx]?.word;
      if (!targetWord) return;

      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        speakSample(targetWord, 'normal');
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        speakSample(targetWord, 'slow');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSymbol, activeExampleIdx, speakSample]);

  const handlePlaySyllableSequence = (guide: SyllableWordGuide) => {
    clearBlendTimers();
    const stepDurationMs = 760;

    guide.parts.forEach((part, idx) => {
      const timer = window.setTimeout(() => {
        setBlendingStepIdx(idx);
        speakSample(part.speakChunk, 'slow');
      }, idx * stepDurationMs);
      blendTimersRef.current.push(timer);
    });

    const finalTimer = window.setTimeout(() => {
      setBlendingStepIdx(guide.parts.length);
      speakSample(guide.word, 'normal');
    }, guide.parts.length * stepDurationMs + 160);

    const endTimer = window.setTimeout(() => {
      setBlendingStepIdx(null);
    }, (guide.parts.length + 1) * stepDurationMs + 450);

    blendTimersRef.current.push(finalTimer, endTimer);
  };

  const filteredSymbols =
    groupFilter === 'all'
      ? IPA_SYMBOLS
      : IPA_SYMBOLS.filter((s) => s.group === groupFilter);

  const activeWordGuide =
    SYLLABLE_WORD_GUIDES.find((w) => w.id === selectedWordId) || SYLLABLE_WORD_GUIDES[0];

  // =========================================================================
  // SECTION 1: INTERACTIVE IPA CHART
  // =========================================================================
  const renderInteractiveChart = () => (
    <section id="ipa-sec-chart" className="card ipa-frame-card">
      <header className="vg-card-header">
        {variant === 'full' && <div className="vg-frame-badge">Phần 1 / 5</div>}
        <h3 className="vg-card-title">1. Bảng IPA Tương Tác Bấm Nghe</h3>
        <p className="vg-card-summary">
          Các ô gắn sao <span className="ipa-star-inline">★ Lạ mắt</span> là 13 ký hiệu người Việt
          cần chú ý nhất — bấm vào ô bất kỳ để xem khẩu hình và nghe mẫu (phím{' '}
          <kbd>H</kbd> chuẩn • <kbd>G</kbd> chậm).
        </p>
      </header>

      {/* Group Filter Pills */}
      <div className="ipa-filter-tabs" role="tablist" aria-label="Nhóm ký hiệu IPA">
        {GROUP_META.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={groupFilter === g.id}
            className={`ipa-filter-pill ${groupFilter === g.id ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setGroupFilter(g.id);
            }}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* IPA Tiles Grid */}
      <div className="ipa-tiles-grid">
        {filteredSymbols.map((sym) => {
          const isSelected = sym.id === activeSymbol.id;
          return (
            <button
              key={sym.id}
              type="button"
              className={`ipa-tile ${isSelected ? 'is-selected' : ''} ${
                sym.isUnfamiliar ? 'is-unfamiliar' : ''
              }`}
              onClick={() => {
                setSelectedSymbolId(sym.id);
                setActiveExampleIdx(0);
                speakSample(sym.examples[0].word, 'normal');
              }}
            >
              {sym.isUnfamiliar && (
                <span className="ipa-tile-star" title="Ký hiệu lạ mắt cần nhớ">
                  ★
                </span>
              )}
              <span className="ipa-tile-symbol">{sym.symbol}</span>
              <span className="ipa-tile-ex">{sym.examples[0].word}</span>
            </button>
          );
        })}
      </div>

      {/* Active Symbol Detail Inspector */}
      <div className="ipa-inspector-card">
        <div className="ipa-inspector-header">
          <div className="ipa-inspector-symbol-box">{activeSymbol.symbol}</div>
          <div className="ipa-inspector-meta">
            <div className="ipa-inspector-title-row">
              <h4 className="ipa-inspector-name">{activeSymbol.name}</h4>
              <span className="ipa-vi-approx-pill">🇻🇳 {activeSymbol.viApprox}</span>
            </div>
            <p className="ipa-mouth-tip">
              <strong>👄 Tóm tắt nhanh:</strong> {activeSymbol.mouthTip}
            </p>
          </div>
        </div>

        {/* Anatomical Midsagittal Tongue & Frontal Lip Visualizer */}
        <VocalTractDiagram symbol={activeSymbol.symbol} />

        <div className="ipa-examples-grid">
          {activeSymbol.examples.map((ex, idx) => {
            const idx01 = idx as 0 | 1;
            const isFocused = activeExampleIdx === idx01;
            return (
              <div
                key={ex.word}
                className={`ipa-example-card ${isFocused ? 'is-focused' : ''}`}
                onClick={() => setActiveExampleIdx(idx01)}
              >
                <div className="ipa-example-word-info">
                  <div className="ipa-example-top">
                    <strong className="ipa-example-word">{ex.word}</strong>
                    <span className="ipa-example-phonetic">{ex.ipa}</span>
                  </div>
                  <span className="ipa-example-meaning">{ex.meaning}</span>
                </div>

                <div className="ipa-dual-audio">
                  <button
                    type="button"
                    className="ipa-btn-audio normal"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveExampleIdx(idx01);
                      speakSample(ex.word, 'normal');
                    }}
                    title="Nghe tốc độ chuẩn (Phím H)"
                  >
                    <Volume2 size={15} /> Chuẩn {isFocused && <kbd>H</kbd>}
                  </button>
                  <button
                    type="button"
                    className="ipa-btn-audio slow"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveExampleIdx(idx01);
                      speakSample(ex.word, 'slow');
                    }}
                    title="Nghe đọc chậm rõ âm (Phím G)"
                  >
                    🐢 Chậm {isFocused && <kbd>G</kbd>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  // =========================================================================
  // SECTION 2: CONFUSING PAIRS FOR VIETNAMESE LEARNERS
  // =========================================================================
  const renderConfusingPairs = () => (
    <section id="ipa-sec-pairs" className="card ipa-frame-card">
      <header className="vg-card-header">
        {variant === 'full' && <div className="vg-frame-badge">Phần 2 / 5</div>}
        <h3 className="vg-card-title">2. Bốn Cặp Âm Người Việt Dễ Nhầm Nhất</h3>
        <p className="vg-card-summary">
          Bấm nghe luân phiên trái – phải để tai nhận ra ngay sự khác biệt về độ căng môi, độ mở hàm và độ rung cổ họng:
        </p>
      </header>

      <div className="ipa-pairs-stack">
        {CONFUSING_IPA_PAIRS.map((pair) => (
          <div key={pair.id} className="ipa-pair-block">
            <div className="ipa-pair-head">
              <strong>{pair.title}</strong>
              <span>💡 {pair.tip}</span>
            </div>

            <div className="ipa-pair-sides">
              {[pair.left, pair.right].map((side, sIdx) => (
                <div
                  key={side.symbol}
                  className={`ipa-pair-side ${sIdx === 0 ? 'side-left' : 'side-right'}`}
                >
                  <div className="ipa-pair-side-top">
                    <span className="ipa-pair-sym">{side.symbol}</span>
                    <div className="ipa-pair-word-wrap">
                      <strong>{side.word}</strong>
                      <span className="ipa-example-phonetic">{side.ipa}</span>
                      <small>{side.meaning}</small>
                    </div>
                  </div>

                  {/* Side-by-side Mini Tongue Cross-Section Comparison */}
                  <VocalTractDiagram symbol={side.symbol} compact />

                  <div className="ipa-pair-side-bottom">
                    <span className="ipa-cue-tag">👄 {side.cue}</span>
                    <div className="ipa-dual-audio">
                      <button
                        type="button"
                        className="ipa-btn-audio normal"
                        onClick={() => speakSample(side.word, 'normal')}
                      >
                        <Volume2 size={14} /> Chuẩn
                      </button>
                      <button
                        type="button"
                        className="ipa-btn-audio slow"
                        onClick={() => speakSample(side.word, 'slow')}
                      >
                        🐢 Chậm
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  // =========================================================================
  // SECTION 3: SYLLABLE SLICING & WORD STRESS GUIDE
  // =========================================================================
  const renderSyllableGuide = () => (
    <section id="ipa-sec-syllables" className="card ipa-frame-card">
      <header className="vg-card-header">
        {variant === 'full' && <div className="vg-frame-badge">Phần 3 / 5</div>}
        <h3 className="vg-card-title">3. Cách Cắt Khúc &amp; Ghép Vần Chuỗi IPA Dài</h3>
        <p className="vg-card-summary">
          Gặp từ dài đừng đọc cả cục! Hãy chặt nhỏ mỗi nguyên âm thành 1 khúc theo công thức dưới đây rồi lên giọng đúng khúc có dấu <strong>/ˈ/</strong>:
        </p>
      </header>

      {/* Formula Strip */}
      <div className="ipa-slicer-formula">
        <span className="slicer-f-chip onset">[Phụ âm đầu]</span>
        <span className="slicer-f-plus">+</span>
        <span className="slicer-f-chip vowel">[Nguyên âm]</span>
        <span className="slicer-f-plus">+</span>
        <span className="slicer-f-chip coda">(Âm đuôi bật nhẹ)</span>
        <span className="slicer-f-stress">
          <Flame size={15} /> Khúc có <strong>ˈ</strong> → Đọc TO &amp; CAO!
        </span>
      </div>

      {/* 5 Long TOEIC Word Selector Tabs */}
      <div className="ipa-word-tabs" role="tablist" aria-label="Chọn từ mẫu để tập cắt vần">
        {SYLLABLE_WORD_GUIDES.map((w) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            aria-selected={w.id === activeWordGuide.id}
            className={`ipa-word-tab ${w.id === activeWordGuide.id ? 'active' : ''}`}
            onClick={() => {
              clearBlendTimers();
              playSound('pop');
              setSelectedWordId(w.id);
            }}
          >
            {w.word}
          </button>
        ))}
      </div>

      {/* Active Word Syllable Breakdown Stage */}
      <div className="ipa-slicer-stage">
        <div className="ipa-slicer-top-bar">
          <div>
            <div className="ipa-slicer-word-line">
              <strong className="ipa-slicer-main-word">{activeWordGuide.word}</strong>
              <span className="ipa-slicer-ipa">{activeWordGuide.ipa}</span>
              <span className="ipa-slicer-pattern">{activeWordGuide.stressPattern}</span>
            </div>
            <span className="ipa-slicer-meaning">{activeWordGuide.meaning}</span>
          </div>

          <div className="ipa-slicer-actions">
            <button
              type="button"
              className="btn btn-mint ipa-blend-btn"
              onClick={() => handlePlaySyllableSequence(activeWordGuide)}
            >
              <Play size={15} fill="currentColor" /> Nghe từng khúc → Ghép từ
            </button>
            <button
              type="button"
              className="ipa-btn-audio normal"
              onClick={() => {
                clearBlendTimers();
                speakSample(activeWordGuide.word, 'normal');
              }}
            >
              <Volume2 size={15} /> Cả từ (Chuẩn)
            </button>
            <button
              type="button"
              className="ipa-btn-audio slow"
              onClick={() => {
                clearBlendTimers();
                speakSample(activeWordGuide.word, 'slow');
              }}
            >
              🐢 Đọc chậm
            </button>
          </div>
        </div>

        {/* Clickable Individual Syllable Blocks */}
        <div className="ipa-syllables-row">
          {activeWordGuide.parts.map((part, idx) => {
            const isPlaying = blendingStepIdx === idx || blendingStepIdx === activeWordGuide.parts.length;
            return (
              <React.Fragment key={`${activeWordGuide.id}-${idx}`}>
                {idx > 0 && <span className="ipa-syl-dash">+</span>}
                <button
                  type="button"
                  className={`ipa-syl-block ${part.stressed ? 'is-stressed' : ''} ${
                    isPlaying ? 'is-playing' : ''
                  }`}
                  onClick={() => {
                    clearBlendTimers();
                    speakSample(part.speakChunk, 'slow');
                  }}
                  title="Bấm để nghe riêng âm tiết này"
                >
                  {part.stressed && (
                    <span className="ipa-stress-crown">🔥 TRỌNG ÂM ˈ</span>
                  )}
                  <span className="ipa-syl-letters">{part.text}</span>
                  <span className="ipa-syl-phonetic">{part.ipa}</span>
                  <div className="ipa-syl-anatomy">
                    <span title="Phụ âm đầu">Đầu: {part.onset}</span>
                    <span title="Nguyên âm">Âm: {part.vowel}</span>
                    <span title="Âm đuôi">Đuôi: {part.coda}</span>
                  </div>
                  <span className="ipa-syl-vi">🗣️ {part.viHint}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <p className="ipa-slicer-tip">💡 {activeWordGuide.ruleTip}</p>
      </div>
    </section>
  );

  // =========================================================================
  // SECTION 4: COMPOUND NOUNS & CONNECTED SPEECH
  // =========================================================================
  const renderConnectedSpeech = () => (
    <section id="ipa-sec-connected" className="card ipa-frame-card">
      <header className="vg-card-header">
        {variant === 'full' && <div className="vg-frame-badge">Phần 4 / 5</div>}
        <h3 className="vg-card-title">4. Ba Quy Tắc Đọc Từ Ghép &amp; Nối Âm TOEIC</h3>
        <p className="vg-card-summary">
          Bí quyết nghe hiểu băng TOEIC Listening &amp; đọc trôi chảy tự nhiên như người bản xứ:
        </p>
      </header>

      <div className="ipa-connected-stack">
        {/* Rule 1: Compound Nouns */}
        <div className="ipa-rule-box rule-compound">
          <div className="ipa-rule-head">
            <span className="ipa-rule-badge badge-amber">Quy tắc 1 • Danh từ ghép</span>
            <strong>Nhấn giọng mạnh vào TỪ ĐẦU TIÊN, hạ nhẹ từ thứ hai</strong>
          </div>
          <div className="ipa-connected-grid">
            {COMPOUND_NOUN_EXAMPLES.map((item) => (
              <div key={item.id} className="ipa-conn-card">
                <div className="ipa-conn-visual">
                  <span className="conn-word-strong">{item.displayParts[0]}</span>
                  <span className="conn-word-soft">{item.displayParts[1]}</span>
                </div>
                <span className="ipa-conn-phonetic">
                  {item.ipaHint} → <strong>{item.viSound}</strong>
                </span>
                <span className="ipa-conn-meaning">{item.meaning}</span>
                <div className="ipa-dual-audio">
                  <button
                    type="button"
                    className="ipa-btn-audio slow"
                    onClick={() => speakSample(item.speakText, 'slow')}
                  >
                    🐢 Chậm
                  </button>
                  <button
                    type="button"
                    className="ipa-btn-audio normal"
                    onClick={() => speakSample(item.speakText, 'normal')}
                  >
                    <Volume2 size={14} /> Chuẩn
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rule 2: Consonant-Vowel Linking */}
        <div className="ipa-rule-box rule-linking">
          <div className="ipa-rule-head">
            <span className="ipa-rule-badge badge-mint">Quy tắc 2 • Nối âm (Linking ‿)</span>
            <strong>Phụ âm cuối từ trước kéo nối thẳng sang Nguyên âm đầu từ sau</strong>
          </div>
          <div className="ipa-connected-grid">
            {LINKING_EXAMPLES.map((item) => (
              <div key={item.id} className="ipa-conn-card">
                <div className="ipa-conn-visual">
                  <span className="conn-link-left">{item.displayParts[0]}</span>
                  <span className="conn-link-arc" title={item.connectorLabel}>
                    ‿
                  </span>
                  <span className="conn-link-right">{item.displayParts[1]}</span>
                </div>
                <span className="ipa-conn-phonetic">
                  {item.ipaHint} → <strong>{item.viSound}</strong>
                </span>
                <span className="ipa-conn-meaning">{item.meaning}</span>
                <div className="ipa-dual-audio">
                  <button
                    type="button"
                    className="ipa-btn-audio slow"
                    onClick={() => speakSample(item.speakText, 'slow')}
                  >
                    🐢 Chậm
                  </button>
                  <button
                    type="button"
                    className="ipa-btn-audio normal"
                    onClick={() => speakSample(item.speakText, 'normal')}
                  >
                    <Volume2 size={14} /> Chuẩn
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rule 3: Elision / Stop Hold */}
        <div className="ipa-rule-box rule-elision">
          <div className="ipa-rule-head">
            <span className="ipa-rule-badge badge-purple">Quy tắc 3 • Ngậm âm chặn</span>
            <strong>Âm /t, d, p, k/ đụng phụ âm từ sau → Ngậm mờ đi, không bật thành "tờ/đờ"!</strong>
          </div>
          <div className="ipa-connected-grid">
            {ELISION_EXAMPLES.map((item) => (
              <div key={item.id} className="ipa-conn-card">
                <div className="ipa-conn-visual">
                  <span className="conn-elide-word">
                    {item.displayParts[0]}
                    {item.hiddenChar && (
                      <span className="conn-muted-char" title="Âm ngậm mờ không bật hơi">
                        ({item.hiddenChar})
                      </span>
                    )}
                  </span>
                  <span className="conn-elide-next">{item.displayParts[1]}</span>
                </div>
                <span className="ipa-conn-phonetic">
                  {item.ipaHint} → <strong>{item.viSound}</strong>
                </span>
                <span className="ipa-conn-meaning">{item.meaning}</span>
                <div className="ipa-dual-audio">
                  <button
                    type="button"
                    className="ipa-btn-audio slow"
                    onClick={() => speakSample(item.speakText, 'slow')}
                  >
                    🐢 Chậm
                  </button>
                  <button
                    type="button"
                    className="ipa-btn-audio normal"
                    onClick={() => speakSample(item.speakText, 'normal')}
                  >
                    <Volume2 size={14} /> Chuẩn
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );

  // =========================================================================
  // SECTION 5: MINI REFLEX PRACTICE
  // =========================================================================
  const renderMiniPractice = () => {
    const answeredCount = Object.keys(quizAnswers).length;
    const correctCount = MINI_IPA_QUIZ.filter(
      (q) => quizAnswers[q.id] === q.answerIndex
    ).length;

    return (
      <section id="ipa-sec-practice" className="card ipa-frame-card">
        <header className="vg-card-header">
          <div className="ipa-practice-head-row">
            <div className="vg-frame-badge">Phần 5 / 5 • Mini Practice</div>
            {answeredCount > 0 && (
              <div className="ipa-practice-score">
                <Sparkles size={15} /> Đúng{' '}
                <strong>
                  {correctCount}/{MINI_IPA_QUIZ.length}
                </strong>
                <button
                  type="button"
                  className="vg-quiz-reset"
                  onClick={() => {
                    playSound('pop');
                    setQuizAnswers({});
                  }}
                >
                  <RotateCcw size={12} /> Làm lại
                </button>
              </div>
            )}
          </div>
          <h3 className="vg-card-title">5. Bài Tập Phản Xạ Phát Âm &amp; Nhìn IPA (5 câu)</h3>
          <p className="vg-card-summary">
            Kiểm tra nhanh tai nghe âm, mắt đọc ký hiệu IPA và xác định dấu trọng âm <strong>/ˈ/</strong>:
          </p>
        </header>

        <div className="ipa-mini-quiz-list">
          {MINI_IPA_QUIZ.map((q, qIdx) => {
            const picked = quizAnswers[q.id];
            const isSolved = picked !== undefined;

            return (
              <div key={q.id} className="ipa-mini-q-card">
                <div className="ipa-mini-q-top">
                  <span className="grammar-q-num">Câu {qIdx + 1}</span>
                  <p className="ipa-mini-q-prompt">{q.prompt}</p>
                  {q.ipaPrompt && (
                    <span className="ipa-prompt-badge">{q.ipaPrompt}</span>
                  )}
                  {q.audioWord && (
                    <div className="ipa-dual-audio">
                      <button
                        type="button"
                        className="ipa-btn-audio normal"
                        onClick={() => speakSample(q.audioWord!, 'normal')}
                      >
                        <Volume2 size={14} /> Nghe chuẩn
                      </button>
                      <button
                        type="button"
                        className="ipa-btn-audio slow"
                        onClick={() => speakSample(q.audioWord!, 'slow')}
                      >
                        🐢 Nghe chậm
                      </button>
                    </div>
                  )}
                </div>

                <div className="ipa-mini-q-options">
                  {q.options.map((opt, optIdx) => {
                    const isAns = optIdx === q.answerIndex;
                    const isPicked = picked === optIdx;
                    const cls = isSolved
                      ? isAns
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
                        className={`vg-quiz-opt ${cls}`}
                        onClick={() => {
                          playSound(isAns ? 'correct' : 'wrong');
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        }}
                      >
                        <span>
                          <strong>{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                        </span>
                        {isSolved && isAns && <CheckCircle2 size={16} />}
                        {isSolved && isPicked && !isAns && <XCircle size={16} />}
                      </button>
                    );
                  })}
                </div>

                {isSolved && <p className="vg-quiz-why">💡 {q.explanation}</p>}
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  // =========================================================================
  // MODAL COMPACT QUICK-LOOKUP VIEW (inside FlashcardDeck)
  // =========================================================================
  if (variant === 'modal') {
    return (
      <div className="ipa-studio ipa-studio--modal">
        {speechNotice && (
          <div className="vg-speech-fallback" role="status">
            <AlertCircle size={15} />
            <span>{speechNotice}</span>
          </div>
        )}

        <div className="ipa-modal-subtabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'chart'}
            className={`ipa-modal-subtab ${modalTab === 'chart' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setModalTab('chart');
            }}
          >
            🔤 Bảng IPA Bấm Nghe
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'pairs'}
            className={`ipa-modal-subtab ${modalTab === 'pairs' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setModalTab('pairs');
            }}
          >
            ⚖️ Cặp Âm Dễ Nhầm
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'blending'}
            className={`ipa-modal-subtab ${modalTab === 'blending' ? 'active' : ''}`}
            onClick={() => {
              playSound('pop');
              setModalTab('blending');
            }}
          >
            ✂️ Cắt Vần &amp; Nối Âm
          </button>
        </div>

        {modalTab === 'chart' && renderInteractiveChart()}
        {modalTab === 'pairs' && renderConfusingPairs()}
        {modalTab === 'blending' && (
          <div className="vg-frames-stack">
            {renderSyllableGuide()}
            {renderConnectedSpeech()}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // FULL STUDIO VIEW (inside Handout 1: Nền tảng Alphabet, IPA & Syllables)
  // =========================================================================
  return (
    <div className="ipa-studio">
      {speechNotice && (
        <div className="vg-speech-fallback" role="status">
          <AlertCircle size={16} />
          <span>{speechNotice}</span>
        </div>
      )}

      <nav className="vg-toc-bar" aria-label="Mục lục học phát âm IPA">
        <a href="#ipa-sec-chart" className="vg-toc-pill" onClick={() => playSound('pop')}>
          1. Bảng IPA Bấm Nghe
        </a>
        <a href="#ipa-sec-pairs" className="vg-toc-pill" onClick={() => playSound('pop')}>
          2. Cặp Âm Dễ Nhầm
        </a>
        <a href="#ipa-sec-syllables" className="vg-toc-pill" onClick={() => playSound('pop')}>
          3. Cắt &amp; Ghép Vần
        </a>
        <a href="#ipa-sec-connected" className="vg-toc-pill" onClick={() => playSound('pop')}>
          4. Từ Ghép &amp; Nối Âm
        </a>
        <a href="#ipa-sec-practice" className="vg-toc-pill" onClick={() => playSound('pop')}>
          5. Phản Xạ Nhanh
        </a>
      </nav>

      <div className="vg-frames-stack">
        {renderInteractiveChart()}
        {renderConfusingPairs()}
        {renderSyllableGuide()}
        {renderConnectedSpeech()}
        {renderMiniPractice()}
      </div>
    </div>
  );
};
