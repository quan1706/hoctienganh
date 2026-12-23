import JSZip from 'jszip';
import type { GrammarQuestion, UnitData, VocabItem } from '../types';

/**
 * Parse Quick Paste vocabulary text:
 *   schedule - lịch trình (n)
 *   confirm - xác nhận (v)
 *   deadline | /ˈdedlaɪn/ | n | hạn chót
 */
export function parseQuickVocab(text: string, prefix = 'custom'): VocabItem[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: VocabItem[] = [];
  lines.forEach((line, idx) => {
    if (line.includes('|')) {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length >= 2) {
        items.push({
          id: `${prefix}-v-${Date.now()}-${idx}`,
          word: parts[0],
          ipa: parts.length >= 4 ? parts[1] : undefined,
          type: parts.length >= 4 ? parts[2] : parts.length === 3 ? parts[1] : 'n',
          meaning: parts[parts.length - 1],
        });
      }
      return;
    }

    const match = line.match(/^([^-–:]+)[-–:]\s*(.+)$/);
    if (match) {
      let word = match[1].trim();
      let meaning = match[2].trim();
      let type = 'n';
      const typeInMeaning = meaning.match(/\((n\.phr|phr\.v|n\/v|n|v|adj|adv|prep)\)/i);
      if (typeInMeaning) {
        type = typeInMeaning[1].toLowerCase();
        meaning = meaning.replace(typeInMeaning[0], '').trim();
      } else {
        const typeInWord = word.match(/\((n\.phr|phr\.v|n\/v|n|v|adj|adv|prep)\)/i);
        if (typeInWord) {
          type = typeInWord[1].toLowerCase();
          word = word.replace(typeInWord[0], '').trim();
        }
      }
      if (word && meaning) {
        items.push({
          id: `${prefix}-v-${Date.now()}-${idx}`,
          word,
          type,
          meaning,
        });
      }
    }
  });

  return items;
}

/**
 * Parse Quick Paste grammar lines:
 *   The meeting was [postponed] until Friday. | postpone, postponing, postpones | Bị động quá khứ đơn
 */
export function parseQuickGrammar(text: string, prefix = 'custom'): GrammarQuestion[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: GrammarQuestion[] = [];
  lines.forEach((line, idx) => {
    const parts = line.split('|').map((p) => p.trim());
    const rawSentence = parts[0];
    const clozeMatch = rawSentence.match(/\[([^\]]+)\]/);
    if (!clozeMatch) return;

    const correctAnswer = clozeMatch[1].trim();
    const sentence = rawSentence.replace(/\[[^\]]+\]/, '-------');
    const distractors = parts[1]
      ? parts[1]
          .split(',')
          .map((d) => d.trim())
          .filter((d) => d && d !== correctAnswer)
      : ['option A', 'option B', 'option C'];

    const explanation = parts[2] || `Đáp án đúng là "${correctAnswer}".`;
    const options = [correctAnswer, ...distractors.slice(0, 3)];
    // Deterministic shuffle based on idx
    const answerIndex = idx % options.length;
    const finalOptions = [...options];
    [finalOptions[0], finalOptions[answerIndex]] = [finalOptions[answerIndex], finalOptions[0]];

    items.push({
      id: `${prefix}-g-${Date.now()}-${idx}`,
      sentence,
      options: finalOptions,
      answerIndex,
      explanation,
      grammarTag: 'Tự nhập',
      kind: 'part5',
    });
  });

  return items;
}

/**
 * Extract vocabulary & Part 5 questions from a TOEIC .docx file directly in the browser.
 */
export async function parseDocxToUnit(file: File): Promise<UnitData> {
  const zip = await JSZip.loadAsync(file);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('Không tìm thấy nội dung word/document.xml trong file .docx');
  }
  const xmlText = await docEntry.async('text');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS(ns, 'p'))
    .map((p) =>
      Array.from(p.getElementsByTagNameNS(ns, 't'))
        .map((t) => t.textContent || '')
        .join('')
        .trim()
    )
    .filter(Boolean);

  const unitId = `custom-${Date.now()}`;
  const vocab: VocabItem[] = [];
  const grammar: GrammarQuestion[] = [];

  // 1. Extract vocabulary from tables (Word | IPA | Type | Meaning) or (No | Word | Class | Meaning)
  const tables = Array.from(xmlDoc.getElementsByTagNameNS(ns, 'tbl'));
  for (const tbl of tables) {
    const rows = Array.from(tbl.getElementsByTagNameNS(ns, 'tr'));
    for (const row of rows) {
      const cells = Array.from(row.getElementsByTagNameNS(ns, 'tc')).map((tc) =>
        Array.from(tc.getElementsByTagNameNS(ns, 't'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      );
      if (cells.length >= 5 && /^\d+$/.test(cells[0]) && cells[2].includes('/')) {
        vocab.push({
          id: `${unitId}-v-${vocab.length + 1}`,
          word: cells[1],
          ipa: cells[2],
          type: cells[3] || 'n',
          meaning: cells[4],
        });
      } else if (cells.length >= 4 && /^\d+$/.test(cells[0]) && /^(n|v|adj|adv|prep|n\/v)/i.test(cells[2])) {
        vocab.push({
          id: `${unitId}-v-${vocab.length + 1}`,
          word: cells[1],
          type: cells[2],
          meaning: cells[3],
        });
      }
    }
  }

  // 2. Also scan "word (type): meaning" lines
  for (const line of paragraphs) {
    const m = line.match(/^([a-zA-Z\s-]{2,35})\s*\((n\.phr|phr\.v|n\/v|n|v|adj|adv|prep)\)\s*:\s*(.+)$/i);
    if (m) {
      const w = m[1].trim();
      if (!vocab.some((v) => v.word.toLowerCase() === w.toLowerCase())) {
        vocab.push({
          id: `${unitId}-v-${vocab.length + 1}`,
          word: w,
          type: m[2].toLowerCase(),
          meaning: m[3].trim(),
        });
      }
    }
  }

  // 3. Extract Part 5 multiple-choice questions
  for (let i = 0; i < paragraphs.length - 1; i++) {
    const qLine = paragraphs[i];
    const optLine = paragraphs[i + 1];
    if (/^\d+\.\s+/.test(qLine) && (qLine.includes('---') || qLine.includes('...'))) {
      const optMatches = Array.from(optLine.matchAll(/(?:\(([A-D])\)|([A-D])\.)\s*([^()]+?)(?=(?:\([A-D]\)|[A-D]\.|$))/g));
      if (optMatches.length >= 4) {
        const options = optMatches.slice(0, 4).map((m) => m[3].trim());
        grammar.push({
          id: `${unitId}-g-${grammar.length + 1}`,
          sentence: qLine.replace(/^\d+\.\s*/, '').replace(/\.{4,}|-{4,}/g, '-------'),
          options,
          answerIndex: 0,
          explanation: 'Bài nhập tự động từ file .docx — bấm chọn đáp án chuẩn A–D bên trên để xác nhận!',
          grammarTag: 'Imported Part 5',
          kind: 'part5',
          needsAnswerReview: true,
        });
      }
    }
  }

  const cleanTitle = file.name.replace(/\.docx$/i, '').replace(/[_-]+/g, ' ');
  return {
    id: unitId,
    title: cleanTitle,
    subtitle: `Nhập từ file .docx (${vocab.length} từ vựng, ${grammar.length} câu ngữ pháp)`,
    badge: 'Tự nhập',
    color: '#A78BFA',
    description: 'Bộ bài được trích xuất tự động từ tài liệu Word của bạn.',
    vocab,
    grammar,
    posItems: vocab
      .filter((v) => /^(n|v|adj|adv)$/i.test(v.type.replace('.', '')))
      .slice(0, 20)
      .map((v, idx) => ({
        id: `${unitId}-p-${idx}`,
        word: v.word,
        partOfSpeech:
          v.type.startsWith('v') ? 'Verb' : v.type.startsWith('adj') ? 'Adjective' : v.type.startsWith('adv') ? 'Adverb' : 'Noun',
        meaning: v.meaning,
      })),
    ipaItems: [],
    grammarNotes: [
      {
        title: 'Mẹo nhập Unit mới',
        summary: 'Nếu file bài tập chưa có đáp án chuẩn, hãy gửi file .docx vào chat để mình tự điền 100% đáp án & giải thích chi tiết nhé!',
      },
    ],
    isCustom: true,
  };
}
