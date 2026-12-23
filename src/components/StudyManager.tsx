import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Layers,
  MoreVertical,
  Pencil,
  PlusCircle,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { FishdexMap, GrammarPassage, GrammarQuestion, PetState, SrsMap, UnitData } from '../types';
import { parseDocxToUnit, parseQuickGrammar, parseQuickVocab } from '../utils/docxParser';
import { playSound, speakEnglish } from '../utils/sound';
import { exportBackupJson } from '../utils/storage';
import { FlashcardDeck, type FlashcardRating } from './FlashcardDeck';
import { IpaPronunciationStudio } from './IpaPronunciationStudio';
import { VisualGrammarDeck } from './VisualGrammarDeck';

interface StudyManagerProps {
  units: UnitData[];
  srs: SrsMap;
  pet: PetState;
  customUnits: UnitData[];
  fishdex: FishdexMap;
  onFlashcardRate: (vocabId: string, rating: FlashcardRating) => void;
  onAddCustomUnit: (unit: UnitData) => void;
  onUpdateCustomUnit: (unit: UnitData) => void;
  onDeleteCustomUnit: (id: string) => void;
  onRestoreBackup: (data: {
    pet?: PetState;
    srs?: SrsMap;
    customUnits?: UnitData[];
    fishdex?: FishdexMap;
  }) => void;
}

export const StudyManager: React.FC<StudyManagerProps> = ({
  units,
  srs,
  pet,
  customUnits,
  fishdex,
  onFlashcardRate,
  onAddCustomUnit,
  onUpdateCustomUnit,
  onDeleteCustomUnit,
  onRestoreBackup,
}) => {
  const [activeUnitId, setActiveUnitId] = useState(units[0]?.id || 'unit-1');
  const [subTab, setSubTab] = useState<'ipa' | 'flashcards' | 'vocab' | 'notes' | 'add'>('flashcards');
  const [showStudyMenu, setShowStudyMenu] = useState(false);
  const studyMenuRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState('');
  const [showQuestions, setShowQuestions] = useState(false);

  // Close header settings popover on outside click or Escape
  useEffect(() => {
    if (!showStudyMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (studyMenuRef.current && !studyMenuRef.current.contains(e.target as Node)) {
        setShowStudyMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowStudyMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showStudyMenu]);

  // Interactive grammar practice states (default: hidden answers so learner can solve)
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [fillInputs, setFillInputs] = useState<Record<string, string[]>>({});
  const [fillChecked, setFillChecked] = useState<Record<string, boolean>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [editAnswersMode, setEditAnswersMode] = useState(false);

  // Quick manual add states
  const [newTitle, setNewTitle] = useState('');
  const [vocabText, setVocabText] = useState('');
  const [grammarText, setGrammarText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activeUnit = units.find((u) => u.id === activeUnitId) || units[0];

  const normalizeFill = (raw: string) =>
    raw
      .trim()
      .replace(/[’`]/g, "'")
      .replace(/\s+/g, ' ')
      .toLowerCase();

  const isBlankCorrect = (q: GrammarQuestion, blankIdx: number, val: string) => {
    const accepted = q.acceptedAnswers?.[blankIdx] || [];
    const norm = normalizeFill(val);
    if (!norm) return false;
    return accepted.some((ans) => normalizeFill(ans) === norm);
  };

  const isFillQuestionCorrect = (q: GrammarQuestion, values?: string[]) => {
    if (!q.acceptedAnswers || q.acceptedAnswers.length === 0) return false;
    return q.acceptedAnswers.every((_, idx) => isBlankCorrect(q, idx, values?.[idx] || ''));
  };

  const handleSelectGrammarOption = (questionId: string, optIdx: number, correctIndex: number) => {
    if (userAnswers[questionId] !== undefined) return;
    playSound(optIdx === correctIndex ? 'correct' : 'wrong');
    setUserAnswers((prev) => ({ ...prev, [questionId]: optIdx }));
  };

  const handleFillInputChange = (questionId: string, blankIdx: number, blankCount: number, value: string) => {
    setFillInputs((prev) => {
      const curr = prev[questionId] ? [...prev[questionId]] : Array(blankCount).fill('');
      curr[blankIdx] = value;
      return { ...prev, [questionId]: curr };
    });
  };

  const handleCheckFillQuestion = (q: GrammarQuestion) => {
    const blankCount = q.acceptedAnswers?.length || 1;
    const vals = fillInputs[q.id] || Array(blankCount).fill('');
    if (vals.every((v) => !v.trim())) return;
    const ok = isFillQuestionCorrect(q, vals);
    playSound(ok ? 'correct' : 'wrong');
    setFillChecked((prev) => ({ ...prev, [q.id]: true }));
  };

  const handleToggleRevealQuestion = (questionId: string) => {
    playSound('pop');
    setRevealedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleResetPractice = () => {
    playSound('pop');
    setUserAnswers({});
    setFillInputs({});
    setFillChecked({});
    setRevealedIds({});
    setShowAllAnswers(false);
  };

  const filteredVocab = activeUnit.vocab.filter(
    (v) =>
      v.word.toLowerCase().includes(search.toLowerCase()) ||
      v.meaning.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateManualUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const vocab = parseQuickVocab(vocabText, 'manual');
    const grammar = parseQuickGrammar(grammarText, 'manual');
    if (!newTitle.trim() || (vocab.length === 0 && grammar.length === 0)) {
      setStatusMsg('⚠️ Hãy nhập tên bài và ít nhất 1 từ vựng hoặc 1 câu ngữ pháp!');
      return;
    }
    const unit: UnitData = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: `Tự nhập tay (${vocab.length} từ, ${grammar.length} câu ngữ pháp)`,
      badge: 'Tự nhập',
      color: '#F59E0B',
      description: 'Bài học bạn tự thêm theo lộ trình TOEIC 450.',
      vocab,
      grammar,
      posItems: vocab
        .filter((v) => /^(n|v|adj|adv)$/i.test(v.type))
        .map((v, i) => ({
          id: `manual-p-${Date.now()}-${i}`,
          word: v.word,
          partOfSpeech:
            v.type === 'v' ? 'Verb' : v.type === 'adj' ? 'Adjective' : v.type === 'adv' ? 'Adverb' : 'Noun',
          meaning: v.meaning,
        })),
      ipaItems: [],
      grammarNotes: [],
      isCustom: true,
    };
    onAddCustomUnit(unit);
    setActiveUnitId(unit.id);
    setNewTitle('');
    setVocabText('');
    setGrammarText('');
    setSubTab('vocab');
    playSound('levelup');
    setStatusMsg(`✅ Đã thêm "${unit.title}" với ${vocab.length} từ vựng và ${grammar.length} câu ngữ pháp!`);
  };

  const handleUpdateGrammarAnswer = (questionId: string, newAnswerIndex: number) => {
    if (!activeUnit.isCustom) return;
    const updatedUnit: UnitData = {
      ...activeUnit,
      grammar: activeUnit.grammar.map((q) =>
        q.id === questionId
          ? {
              ...q,
              answerIndex: newAnswerIndex,
              needsAnswerReview: false,
            }
          : q
      ),
    };
    onUpdateCustomUnit(updatedUnit);
    playSound('pop');
  };

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsedUnit = await parseDocxToUnit(file);
      onAddCustomUnit(parsedUnit);
      setActiveUnitId(parsedUnit.id);
      if (parsedUnit.vocab.length === 0 && parsedUnit.grammar.length > 0) {
        setSubTab('notes');
        setShowQuestions(true);
      } else {
        setSubTab('vocab');
      }
      playSound('levelup');
      setStatusMsg(
        `✅ Đã đọc file "${file.name}": trích xuất ${parsedUnit.vocab.length} từ vựng & ${parsedUnit.grammar.length} câu Part 5!${
          parsedUnit.grammar.length > 0 ? ' Vào tab "Mẹo Ngữ pháp & Câu hỏi" để xác nhận đáp án A–D nhé.' : ''
        }`
      );
    } catch (err) {
      setStatusMsg(`❌ Lỗi đọc file .docx: ${(err as Error).message}`);
    }
    e.target.value = '';
  };

  const handleExportBackup = () => {
    const json = exportBackupJson(pet, srs, customUnits, fishdex);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chibi-toeic-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSound('pop');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onRestoreBackup(parsed);
      playSound('levelup');
      setStatusMsg('✅ Đã khôi phục dữ liệu sao lưu thành công!');
    } catch {
      setStatusMsg('❌ File sao lưu JSON không hợp lệ.');
    }
    e.target.value = '';
  };

  return (
    <div className="study-manager">
      <div className="card study-top-card">
        <div className="manager-header">
          <div className="manager-header-title">
            <h2 className="section-title">📚 Sổ Tay Kiến Thức</h2>
            <p className="muted-text manager-header-desc">
              Tra cứu từ vựng, nghe phát âm, xem mẹo ngữ pháp, tự thêm bài mới hoặc nhập file <code>.docx</code>.
            </p>
          </div>

          <div className="study-menu-wrap" ref={studyMenuRef}>
            <button
              type="button"
              className={`study-menu-trigger ${showStudyMenu ? 'active' : ''}`}
              onClick={() => {
                playSound('pop');
                setShowStudyMenu((v) => !v);
              }}
              aria-haspopup="menu"
              aria-expanded={showStudyMenu}
              aria-label="Mở menu sao lưu, khôi phục & nhập bài"
              title="Sao lưu, khôi phục & thêm bài"
            >
              <MoreVertical size={18} />
            </button>

            {showStudyMenu && (
              <div className="study-menu-popover" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="study-menu-item"
                  onClick={() => {
                    setShowStudyMenu(false);
                    setSubTab('add');
                  }}
                >
                  <PlusCircle size={16} />
                  <span>Thêm bài mới / Nhập .docx</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="study-menu-item"
                  onClick={() => {
                    setShowStudyMenu(false);
                    handleExportBackup();
                  }}
                >
                  <Download size={16} />
                  <span>Sao lưu (.json)</span>
                </button>
                <label className="study-menu-item" role="menuitem" style={{ cursor: 'pointer' }}>
                  <Upload size={16} />
                  <span>Khôi phục (.json)</span>
                  <input
                    type="file"
                    accept=".json"
                    hidden
                    onChange={(e) => {
                      setShowStudyMenu(false);
                      handleImportBackup(e);
                    }}
                  />
                </label>
                {activeUnit.isCustom && (
                  <button
                    type="button"
                    role="menuitem"
                    className="study-menu-item danger"
                    onClick={() => {
                      setShowStudyMenu(false);
                      onDeleteCustomUnit(activeUnit.id);
                      setActiveUnitId(units[0].id);
                      setSubTab('flashcards');
                    }}
                  >
                    <Trash2 size={16} />
                    <span>Xóa bài tự nhập</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {statusMsg && <div className="status-banner">{statusMsg}</div>}

        {/* Compact Unit Dropdown (zero truncation, zero horizontal scroll) */}
        <div className="study-unit-select-wrap">
          <span
            className="study-unit-dot"
            style={{ background: activeUnit.color }}
            aria-hidden="true"
          />
          <select
            id="study-unit-select"
            className="study-unit-select"
            aria-label="Chọn bài học TOEIC"
            value={subTab === 'add' ? '__add__' : activeUnit.id}
            onChange={(e) => {
              const val = e.target.value;
              playSound('pop');
              if (val === '__add__') {
                setSubTab('add');
                return;
              }
              setActiveUnitId(val);
              if (subTab === 'add') {
                setSubTab('flashcards');
              } else if (val !== 'handout-1' && subTab === 'ipa') {
                setSubTab('notes');
              }
            }}
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.badge}: {u.title.split(':')[1]?.trim() || u.title}
              </option>
            ))}
            <option value="__add__">➕ Thêm bài mới / Nhập .docx</option>
          </select>
          <ChevronDown size={16} className="study-unit-chevron" aria-hidden="true" />
        </div>

        {/* Clean 2-tab 100%-width switcher (no horizontal scroll!) */}
        {subTab !== 'add' ? (
          <div className="sub-tabs-grid" role="tablist" aria-label="Phần nội dung bài học">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'flashcards' || subTab === 'vocab'}
              className={subTab === 'flashcards' || subTab === 'vocab' ? 'active' : ''}
              onClick={() => {
                playSound('pop');
                if (subTab !== 'flashcards' && subTab !== 'vocab') {
                  setSubTab('flashcards');
                }
              }}
            >
              <Layers size={15} />
              <span>Từ vựng ({activeUnit.vocab.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'notes' || subTab === 'ipa'}
              className={subTab === 'notes' || subTab === 'ipa' ? 'active' : ''}
              onClick={() => {
                playSound('pop');
                if (subTab !== 'notes' && subTab !== 'ipa') {
                  setSubTab(activeUnit.id === 'handout-1' ? 'ipa' : 'notes');
                }
              }}
            >
              <BookOpen size={15} />
              <span>Ngữ pháp &amp; Bài tập</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-soft study-back-btn"
            onClick={() => {
              playSound('pop');
              setSubTab('flashcards');
            }}
          >
            <ArrowLeft size={15} /> Quay lại bài học
          </button>
        )}
      </div>

      {/* Handout 1 inner toggle between Interactive IPA Chart & Grammar Notes/Questions */}
      {activeUnit.id === 'handout-1' && (subTab === 'ipa' || subTab === 'notes') && (
        <div className="study-inner-switch" role="tablist" aria-label="Nội dung nền tảng">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'ipa'}
            className={subTab === 'ipa' ? 'active' : ''}
            onClick={() => {
              playSound('pop');
              setSubTab('ipa');
            }}
          >
            <Volume2 size={15} /> Bảng IPA &amp; Ghép Vần
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'notes'}
            className={subTab === 'notes' ? 'active' : ''}
            onClick={() => {
              playSound('pop');
              setSubTab('notes');
            }}
          >
            <BookOpen size={15} /> Ngữ pháp &amp; Bài tập
          </button>
        </div>
      )}

      {/* Interactive IPA & Pronunciation Studio (Handout 1) */}
      {subTab === 'ipa' && activeUnit.id === 'handout-1' && (
        <IpaPronunciationStudio variant="full" />
      )}

      {/* 3D Flip Flashcards Deck */}
      {subTab === 'flashcards' && (
        <FlashcardDeck
          unit={activeUnit}
          srs={srs}
          pet={pet}
          onRateCard={onFlashcardRate}
          onOpenVocabList={() => {
            playSound('pop');
            setSubTab('vocab');
          }}
        />
      )}

      {/* Vocabulary List */}
      {subTab === 'vocab' && (
        <div className="card">
          <div className="vocab-list-topbar">
            <button
              type="button"
              className="btn btn-soft vocab-back-fc-btn"
              onClick={() => {
                playSound('pop');
                setSubTab('flashcards');
              }}
            >
              <ArrowLeft size={15} /> Xem Thẻ
            </button>
            <input
              id="vocab-search"
              name="vocabSearch"
              aria-label="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt"
              className="search-input"
              placeholder="🔍 Tìm từ tiếng Anh hoặc nghĩa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="vocab-list">
            {filteredVocab.map((v) => {
              const srsBox = srs[v.id]?.box || 0;
              return (
                <div key={v.id} className="vocab-row">
                  <button className="btn-icon-audio" onClick={() => speakEnglish(v.word)} title="Nghe phát âm">
                    <Volume2 size={17} />
                  </button>
                  <div className="vocab-main">
                    <div className="vocab-top">
                      <strong>{v.word}</strong>
                      <span className="vocab-type">({v.type})</span>
                      {v.ipa && <span className="vocab-ipa">{v.ipa}</span>}
                    </div>
                    <p className="vocab-meaning">{v.meaning}</p>
                    {v.collocation && <p className="vocab-colloc">💡 Cụm từ: {v.collocation}</p>}
                  </div>
                  <div className="srs-stars" title={`Cấp độ ghi nhớ SRS: ${srsBox}/5`}>
                    {'★'.repeat(srsBox)}
                    {'☆'.repeat(5 - srsBox)}
                  </div>
                </div>
              );
            })}
            {filteredVocab.length === 0 && <p className="muted-text">Không tìm thấy từ nào khớp.</p>}
          </div>
        </div>
      )}

      {/* Grammar Notes & Part 5 Questions */}
      {subTab === 'notes' && (
        <div className="notes-section-stack">
          {activeUnit.grammarNotes.length > 0 && (
            <VisualGrammarDeck
              key={activeUnit.id}
              unitId={activeUnit.id}
              notes={activeUnit.grammarNotes}
            />
          )}

          <div className="card grammar-bank-card">
            {(() => {
              const unconfirmedCount = activeUnit.grammar.filter((g) => g.needsAnswerReview).length;
              return (
                <>
                  <button
                    type="button"
                    className="grammar-bank-toggle"
                    onClick={() => setShowQuestions((s) => !s)}
                  >
                    <div className="grammar-bank-title">
                      <h3 className="section-title" style={{ marginBottom: 0 }}>
                        📋 Danh sách câu hỏi Part 5 & Ngữ pháp ({activeUnit.grammar.length})
                      </h3>
                      {unconfirmedCount > 0 && (
                        <span className="review-warn-badge">
                          <AlertTriangle size={13} /> {unconfirmedCount} câu chưa xác nhận đáp án
                        </span>
                      )}
                    </div>
                    <span className="grammar-toggle-label">
                      {showQuestions ? (
                        <>Thu gọn <ChevronUp size={17} /></>
                      ) : (
                        <>Mở xem &amp; kiểm tra <ChevronDown size={17} /></>
                      )}
                    </span>
                  </button>

                  {showQuestions && (
                    <div className="grammar-bank-list">
                      {activeUnit.grammar.length > 0 && (() => {
                        const unitIds = new Set(activeUnit.grammar.map((g) => g.id));
                        const answeredInUnit = activeUnit.grammar.filter((g) =>
                          g.fillTemplate ? Boolean(fillChecked[g.id]) : userAnswers[g.id] !== undefined
                        );
                        const correctInUnit = answeredInUnit.filter((g) =>
                          g.fillTemplate
                            ? isFillQuestionCorrect(g, fillInputs[g.id])
                            : userAnswers[g.id] === g.answerIndex
                        ).length;
                        const hasProgress =
                          answeredInUnit.length > 0 ||
                          Object.entries(fillInputs).some(
                            ([id, arr]) => unitIds.has(id) && arr.some((v) => v.trim().length > 0)
                          ) ||
                          Object.entries(revealedIds).some(([id, v]) => v && unitIds.has(id));

                        return (
                          <div className="grammar-practice-bar">
                            <div className="grammar-practice-stats">
                              {editAnswersMode && activeUnit.isCustom ? (
                                <span className="grammar-mode-chip edit">
                                  ✏️ Đang sửa đáp án chuẩn (bấm A/B/C/D để đổi)
                                </span>
                              ) : (
                                <span className="grammar-mode-chip">
                                  ✍️ Tự giải: <strong>{answeredInUnit.length}/{activeUnit.grammar.length}</strong> câu
                                  {answeredInUnit.length > 0 && (
                                    <> • Đúng <strong>{correctInUnit}</strong></>
                                  )}
                                </span>
                              )}
                            </div>

                            <div className="grammar-practice-actions">
                              {!(editAnswersMode && activeUnit.isCustom) && (
                                <button
                                  type="button"
                                  className={`grammar-ctrl-btn ${showAllAnswers ? 'active' : ''}`}
                                  onClick={() => {
                                    playSound('pop');
                                    setShowAllAnswers((v) => !v);
                                  }}
                                >
                                  {showAllAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
                                  {showAllAnswers ? 'Ẩn đáp án (Tự giải)' : 'Hiện tất cả đáp án'}
                                </button>
                              )}

                              {hasProgress && !(editAnswersMode && activeUnit.isCustom) && (
                                <button
                                  type="button"
                                  className="grammar-ctrl-btn"
                                  onClick={handleResetPractice}
                                  title="Xóa bài đã chọn để làm lại từ đầu"
                                >
                                  <RotateCcw size={14} /> Làm lại
                                </button>
                              )}

                              {activeUnit.isCustom && (
                                <button
                                  type="button"
                                  className={`grammar-ctrl-btn ${editAnswersMode ? 'active-edit' : ''}`}
                                  onClick={() => {
                                    playSound('pop');
                                    setEditAnswersMode((v) => !v);
                                  }}
                                >
                                  <Pencil size={14} />
                                  {editAnswersMode ? 'Xong sửa đáp án' : 'Sửa đáp án'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {activeUnit.grammar.length === 0 ? (
                        <p className="muted-text">Chương này chưa có câu hỏi ngữ pháp nào.</p>
                      ) : (() => {
                        const passageMap = new Map<string, GrammarPassage>(
                          (activeUnit.grammarPassages || []).map((p) => [p.id, p])
                        );

                        type RenderBlock =
                          | {
                              type: 'passage-group';
                              passage: GrammarPassage;
                              items: Array<{ q: GrammarQuestion; qIdx: number }>;
                            }
                          | {
                              type: 'single';
                              q: GrammarQuestion;
                              qIdx: number;
                              showVerbSectionHeader: boolean;
                            };

                        const blocks: RenderBlock[] = [];
                        let sawVerbFormSection = false;

                        activeUnit.grammar.forEach((q, qIdx) => {
                          if (q.passageId && passageMap.has(q.passageId)) {
                            const last = blocks[blocks.length - 1];
                            if (last && last.type === 'passage-group' && last.passage.id === q.passageId) {
                              last.items.push({ q, qIdx });
                            } else {
                              blocks.push({
                                type: 'passage-group',
                                passage: passageMap.get(q.passageId)!,
                                items: [{ q, qIdx }],
                              });
                            }
                          } else {
                            const isFill = Boolean(q.fillTemplate && q.acceptedAnswers);
                            const showVerbSectionHeader = isFill && !sawVerbFormSection;
                            if (isFill) sawVerbFormSection = true;
                            blocks.push({ type: 'single', q, qIdx, showVerbSectionHeader });
                          }
                        });

                        const renderPassageParagraph = (
                          text: string,
                          items: Array<{ q: GrammarQuestion; qIdx: number }>
                        ) => {
                          const byNum = new Map<number, GrammarQuestion>();
                          items.forEach(({ q, qIdx }) => {
                            byNum.set(q.blankNumber ?? qIdx + 1, q);
                          });
                          const parts = text.split(/(\(\d+\)\s*-{3,})/g);
                          return parts.map((part, pIdx) => {
                            const match = part.match(/^\((\d+)\)\s*-{3,}$/);
                            if (!match) return <React.Fragment key={pIdx}>{part}</React.Fragment>;
                            const num = Number(match[1]);
                            const q = byNum.get(num);
                            if (!q) return <span key={pIdx} className="part6-blank-slot">{part}</span>;
                            const picked = userAnswers[q.id];
                            const isAnswered = picked !== undefined;
                            const isRevealed = showAllAnswers || Boolean(revealedIds[q.id]);
                            const showSolution = isAnswered || isRevealed;

                            if (showSolution) {
                              const displayIdx = isAnswered ? picked : q.answerIndex;
                              const isCorrect = displayIdx === q.answerIndex;
                              return (
                                <span
                                  key={pIdx}
                                  className={`part6-blank-slot ${isCorrect ? 'is-correct' : 'is-wrong'}`}
                                >
                                  ({num}) {q.options[displayIdx]}
                                </span>
                              );
                            }
                            return (
                              <span key={pIdx} className="part6-blank-slot">
                                ({num}) -------
                              </span>
                            );
                          });
                        };

                        const renderMcqQuestion = (q: GrammarQuestion, qIdx: number, inPassage: boolean) => {
                          const isEditingKey = Boolean(activeUnit.isCustom && editAnswersMode);
                          const picked = userAnswers[q.id];
                          const isAnswered = picked !== undefined;
                          const isRevealed = isEditingKey || showAllAnswers || Boolean(revealedIds[q.id]);
                          const showSolution = isAnswered || isRevealed;
                          const hasLongOptions = q.options.some((opt) => opt.length > 32);

                          return (
                            <div
                              key={q.id}
                              className={`grammar-q-item ${inPassage ? 'in-passage' : ''} ${
                                q.needsAnswerReview ? 'needs-review' : ''
                              }`}
                            >
                              <div className="grammar-q-head">
                                <div className="grammar-q-head-left">
                                  <span className="grammar-q-num">Câu {q.blankNumber ?? qIdx + 1}</span>
                                  <span className="tag-badge">{q.grammarTag}</span>
                                  {q.needsAnswerReview && (
                                    <span className="review-warn-badge">
                                      <AlertTriangle size={12} /> Chưa xác nhận đáp án chuẩn
                                    </span>
                                  )}
                                </div>

                                {!isEditingKey && !showAllAnswers && (
                                  <div className="grammar-q-head-actions">
                                    {isAnswered ? (
                                      <button
                                        type="button"
                                        className="grammar-mini-btn"
                                        onClick={() => {
                                          playSound('pop');
                                          setUserAnswers((prev) => {
                                            const next = { ...prev };
                                            delete next[q.id];
                                            return next;
                                          });
                                          setRevealedIds((prev) => ({ ...prev, [q.id]: false }));
                                        }}
                                      >
                                        <RotateCcw size={12} /> Làm lại
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className={`grammar-mini-btn ${revealedIds[q.id] ? 'is-open' : ''}`}
                                        onClick={() => handleToggleRevealQuestion(q.id)}
                                      >
                                        {revealedIds[q.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                                        {revealedIds[q.id] ? 'Ẩn đáp án' : 'Xem đáp án & giải thích'}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {!inPassage && <p className="grammar-q-sentence">{q.sentence}</p>}

                              <div className={`grammar-q-options ${hasLongOptions ? 'single-col' : ''}`}>
                                {q.options.map((opt, optIdx) => {
                                  const isAns = optIdx === q.answerIndex;
                                  const isPicked = picked === optIdx;
                                  const letter = String.fromCharCode(65 + optIdx);

                                  if (isEditingKey) {
                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        className={`grammar-opt-pill editable ${isAns ? 'is-answer' : ''}`}
                                        onClick={() => handleUpdateGrammarAnswer(q.id, optIdx)}
                                        title="Bấm để đặt làm đáp án đúng"
                                      >
                                        <strong>{letter}.</strong> {opt}
                                        {isAns && <CheckCircle2 size={14} />}
                                      </button>
                                    );
                                  }

                                  const optClass = showSolution
                                    ? isAns
                                      ? 'is-answer'
                                      : isPicked
                                      ? 'is-wrong'
                                      : ''
                                    : '';

                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      className={`grammar-opt-pill interactive ${optClass}`}
                                      disabled={isAnswered}
                                      onClick={() => handleSelectGrammarOption(q.id, optIdx, q.answerIndex)}
                                    >
                                      <strong>{letter}.</strong> {opt}
                                      {showSolution && isAns && <CheckCircle2 size={14} />}
                                      {showSolution && isPicked && !isAns && <XCircle size={14} />}
                                    </button>
                                  );
                                })}
                              </div>

                              {showSolution && (
                                <p className="grammar-q-exp">💡 {q.explanation}</p>
                              )}
                            </div>
                          );
                        };

                        const renderFillQuestion = (q: GrammarQuestion, qIdx: number) => {
                          const template = q.fillTemplate || '';
                          const segments = template.split('___');
                          const blankCount = segments.length - 1;
                          const vals = fillInputs[q.id] || Array(blankCount).fill('');
                          const isChecked = Boolean(fillChecked[q.id]);
                          const isRevealed = showAllAnswers || Boolean(revealedIds[q.id]);
                          const showSolution = isChecked || isRevealed;
                          const allRight = isChecked && isFillQuestionCorrect(q, vals);
                          const hasTyped = vals.some((v) => v.trim().length > 0);
                          const answerDisplay = (q.acceptedAnswers || [])
                            .map((opts) => opts.join(' / '))
                            .join(' ... ');

                          return (
                            <div key={q.id} className="grammar-q-item fill-q-item">
                              <div className="grammar-q-head">
                                <div className="grammar-q-head-left">
                                  <span className="grammar-q-num">Câu {qIdx + 1}</span>
                                  <span className="tag-badge">{q.grammarTag}</span>
                                  {isChecked && (
                                    <span className={`fill-status-pill ${allRight ? 'is-correct' : 'is-wrong'}`}>
                                      {allRight ? (
                                        <><CheckCircle2 size={13} /> Chính xác</>
                                      ) : (
                                        <><XCircle size={13} /> Chưa đúng</>
                                      )}
                                    </span>
                                  )}
                                </div>

                                {!showAllAnswers && (
                                  <div className="grammar-q-head-actions">
                                    {isChecked ? (
                                      <button
                                        type="button"
                                        className="grammar-mini-btn"
                                        onClick={() => {
                                          playSound('pop');
                                          setFillChecked((prev) => ({ ...prev, [q.id]: false }));
                                          setFillInputs((prev) => {
                                            const next = { ...prev };
                                            delete next[q.id];
                                            return next;
                                          });
                                          setRevealedIds((prev) => ({ ...prev, [q.id]: false }));
                                        }}
                                      >
                                        <RotateCcw size={12} /> Làm lại
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className={`grammar-mini-btn ${revealedIds[q.id] ? 'is-open' : ''}`}
                                        onClick={() => handleToggleRevealQuestion(q.id)}
                                      >
                                        {revealedIds[q.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                                        {revealedIds[q.id] ? 'Ẩn đáp án' : 'Xem đáp án & giải thích'}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="fill-sentence-line">
                                {segments.map((seg, sIdx) => (
                                  <React.Fragment key={sIdx}>
                                    <span>{seg}</span>
                                    {sIdx < blankCount && (() => {
                                      const val = vals[sIdx] || '';
                                      const blankOk = isChecked && isBlankCorrect(q, sIdx, val);
                                      const inputClass = isChecked
                                        ? blankOk
                                          ? 'is-correct'
                                          : 'is-wrong'
                                        : '';
                                      const placeholder =
                                        isRevealed && !isChecked
                                          ? q.acceptedAnswers?.[sIdx]?.[0] || '...'
                                          : '...';
                                      return (
                                        <input
                                          type="text"
                                          className={`fill-blank-input ${inputClass}`}
                                          value={val}
                                          disabled={isChecked}
                                          placeholder={placeholder}
                                          aria-label={`Câu ${qIdx + 1} chỗ trống ${sIdx + 1}`}
                                          onChange={(e) =>
                                            handleFillInputChange(q.id, sIdx, blankCount, e.target.value)
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !isChecked) {
                                              e.preventDefault();
                                              handleCheckFillQuestion(q);
                                            }
                                          }}
                                        />
                                      );
                                    })()}
                                  </React.Fragment>
                                ))}
                                {q.fillPrompt && <span className="fill-prompt">{q.fillPrompt}</span>}
                              </div>

                              {!isChecked && (
                                <div className="fill-action-row">
                                  <button
                                    type="button"
                                    className="grammar-ctrl-btn fill-check-btn"
                                    disabled={!hasTyped}
                                    onClick={() => handleCheckFillQuestion(q)}
                                  >
                                    <CheckCircle2 size={14} /> Kiểm tra
                                  </button>
                                  <span className="fill-hint-text">
                                    Nhấn Enter để kiểm tra nhanh (chấp nhận cả dạng đầy đủ &amp; viết tắt)
                                  </span>
                                </div>
                              )}

                              {showSolution && (
                                <div className="fill-solution-box">
                                  <p className="fill-answer-line">
                                    ✅ Đáp án đúng: <strong>{answerDisplay}</strong>
                                  </p>
                                  <p className="grammar-q-exp">💡 {q.explanation}</p>
                                </div>
                              )}
                            </div>
                          );
                        };

                        return blocks.map((block, bIdx) => {
                          if (block.type === 'passage-group') {
                            const { passage, items } = block;
                            return (
                              <div key={passage.id} className="part6-block-wrapper">
                                {passage.sectionTitle && (
                                  <div className="grammar-section-banner">
                                    <h4>{passage.sectionTitle}</h4>
                                    {passage.directions && <p>{passage.directions}</p>}
                                  </div>
                                )}

                                <div className="part6-passage-card">
                                  <p className="part6-lead-in">{passage.leadIn}</p>

                                  <div className="part6-passage-box">
                                    {passage.headerLines && passage.headerLines.length > 0 && (
                                      <div className="part6-passage-header">
                                        {passage.headerLines.map((line, lIdx) => (
                                          <div key={lIdx}>{line}</div>
                                        ))}
                                      </div>
                                    )}
                                    <div className="part6-passage-body">
                                      {passage.paragraphs.map((para, pIdx) => (
                                        <p key={pIdx}>{renderPassageParagraph(para, items)}</p>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="part6-questions-stack">
                                    {items.map(({ q, qIdx }) => renderMcqQuestion(q, qIdx, true))}
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          const { q, qIdx, showVerbSectionHeader } = block;
                          return (
                            <React.Fragment key={q.id || bIdx}>
                              {showVerbSectionHeader && (
                                <div className="grammar-section-banner verb-banner">
                                  <h4>{activeUnit.extensionTitle || 'EXTENSION. VERB FORM COMPLETION'}</h4>
                                  <p>
                                    {activeUnit.extensionDirections ||
                                      'Directions: Complete each sentence with the correct form of the verb in brackets. Use the present simple. Use full forms or contractions for negative forms.'}
                                  </p>
                                </div>
                              )}
                              {q.fillTemplate && q.acceptedAnswers
                                ? renderFillQuestion(q, qIdx)
                                : renderMcqQuestion(q, qIdx, false)}
                            </React.Fragment>
                          );
                        });
                      })()}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Add Manual / Import DOCX */}
      {subTab === 'add' && (
        <div className="add-grid">
          <div className="card">
            <h3 className="section-title">📄 Cách 1: Tải file .docx lên trực tiếp</h3>
            <p className="muted-text" style={{ marginBottom: 12 }}>
              Chọn file bài học TOEIC (.docx) để tự động tách bảng từ vựng và câu trắc nghiệm Part 5 vào game ngay.
            </p>
            <label className="upload-dropzone">
              <FileUp size={28} />
              <span>Bấm để chọn file .docx từ máy của bạn</span>
              <input type="file" accept=".docx" hidden onChange={handleDocxUpload} />
            </label>
          </div>

          <form className="card" onSubmit={handleCreateManualUnit}>
            <h3 className="section-title">✍️ Cách 2: Nhập tay / Dán hàng loạt siêu nhanh</h3>
            <label className="form-label" htmlFor="unit-title-input">Tên Unit / Bài học</label>
            <input
              id="unit-title-input"
              name="unitTitle"
              className="form-input"
              placeholder="VD: Unit 3: Present Continuous & Office Emails"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />

            <label className="form-label" htmlFor="unit-vocab-input">Từ vựng (mỗi dòng 1 từ theo mẫu: từ - nghĩa (loại từ))</label>
            <textarea
              id="unit-vocab-input"
              name="unitVocab"
              className="form-textarea"
              rows={5}
              placeholder={'schedule - lịch trình (n)\nconfirm - xác nhận (v)\ndeadline - hạn chót (n)'}
              value={vocabText}
              onChange={(e) => setVocabText(e.target.value)}
            />

            <label className="form-label" htmlFor="unit-grammar-input">
              Câu ngữ pháp (bọc từ đúng trong [ngoặc vuông] | đáp án nhiễu | mẹo nhớ)
            </label>
            <textarea
              id="unit-grammar-input"
              name="unitGrammar"
              className="form-textarea"
              rows={4}
              placeholder="The meeting was [postponed] until Friday. | postpone, postponing, postpones | Bị động quá khứ đơn (was + V3/ed)"
              value={grammarText}
              onChange={(e) => setGrammarText(e.target.value)}
            />

            <button type="submit" className="btn btn-mint" style={{ marginTop: 12 }}>
              <PlusCircle size={18} /> Lưu thành bài học mới
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
