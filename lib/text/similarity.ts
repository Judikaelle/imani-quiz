/**
 * Generic string-similarity helpers — not quiz-specific despite originating
 * there (lib/quiz/match.ts still owns answerMatches/gradeAnswer, the actual
 * quiz-grading policy built on top of this). Search's typo-tolerant fallback
 * reuses these directly rather than re-implementing Levenshtein a second time.
 */
export function normalizeForComparison(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents — typing "eleve" for "élève" shouldn't count as wrong
    .replace(/^(le|la|les)\s+|^l['’]\s*/, ""); // stored answers/titles are authored with their article ("Le Bangladesh") — typing just "Bangladesh" is exactly correct, not a near-miss
}

export function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => [i, ...Array(cols - 1).fill(0)]);
  for (let j = 0; j < cols; j++) d[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  return d[rows - 1][cols - 1];
}

/**
 * Whether `input` is close enough to `expected` to count as the same word —
 * one wrong/missing/extra letter shouldn't fail a match when the intent is
 * clear. The threshold scales with word length so it stays meaningful on
 * both short words ("anomie") and longer ones.
 */
export function isCloseEnough(input: string, expected: string): boolean {
  const a = normalizeForComparison(input);
  const b = normalizeForComparison(expected);
  if (!a) return false;
  if (a === b) return true;
  const maxDistance = b.length <= 4 ? 1 : b.length <= 9 ? 2 : 3;
  return levenshtein(a, b) <= maxDistance;
}
