/**
 * Normalize text for forgiving typing checks:
 * - Lowercase, collapse spaces, strip punctuation
 * - Optional Vietnamese diacritics removal so typing "van phong" matches "văn phòng"
 */
export function normalizeText(str: string, stripDiacritics = false): string {
  let out = str
    .toLowerCase()
    .replace(/[.,!?'"()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripDiacritics) {
    out = out
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }
  return out;
}

/**
 * Check if user's typed English word matches target word.
 */
export function matchEnglishAnswer(input: string, target: string): boolean {
  const a = normalizeText(input, false);
  const b = normalizeText(target, false);
  if (!a || !b) return false;
  return a === b;
}

/**
 * Check if user's typed Vietnamese meaning matches any primary meaning segment.
 * Example target: "có sẵn, rảnh, hoạt động" -> accepts "co san", "có sẵn", "ranh", "hoat dong", etc.
 */
export function matchVietnameseAnswer(input: string, targetMeaning: string): boolean {
  const cleanInput = normalizeText(input, true);
  if (cleanInput.length < 2) return false;

  // Strip parenthetical hints like "(2 âm tiết: OF-fice)" before splitting
  const withoutParens = targetMeaning.replace(/\([^)]*\)/g, '');
  const fullTarget = normalizeText(withoutParens, true);
  if (cleanInput === fullTarget) return true;

  const segments = withoutParens
    .split(/[,;/]/)
    .map((s) => normalizeText(s, true))
    .filter((s) => s.length >= 2);

  for (const seg of segments) {
    if (cleanInput === seg) return true;
    // Allow minor prefix omission like "sự thành công" -> "thành công" or "việc giao hàng" -> "giao hàng"
    const strippedSeg = seg.replace(/^(su |viec |mot cach |nguoi |buoi |tinh )/, '');
    if (strippedSeg.length >= 2 && cleanInput === strippedSeg) return true;
  }

  return false;
}
