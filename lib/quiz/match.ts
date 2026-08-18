import { isCloseEnough, normalizeForComparison } from "@/lib/text/similarity";

/**
 * Some correct answers have more than one valid written form ("3" vs
 * "trois") that no amount of typo-tolerance on a single string will bridge —
 * those are authored explicitly per question as `acceptedAnswers` rather
 * than guessed at via numeral/word conversion, which is what this checks
 * against too, alongside the primary answer.
 */
export function answerMatches(input: string, answer: string, acceptedAnswers?: string[] | null): boolean {
  return [answer, ...(acceptedAnswers ?? [])].some((candidate) => isCloseEnough(input, candidate));
}

/**
 * Same tolerance as `answerMatches`, but distinguishes an exact spelling
 * from a forgiven typo — the free-text quiz mode uses this to still mark a
 * near-miss correct while telling you how it's actually spelled, instead of
 * silently letting the typo slide.
 */
export function gradeAnswer(
  input: string,
  answer: string,
  acceptedAnswers?: string[] | null,
): "exact" | "typo" | "wrong" {
  const candidates = [answer, ...(acceptedAnswers ?? [])];
  const normalizedInput = normalizeForComparison(input);
  if (candidates.some((c) => normalizeForComparison(c) === normalizedInput)) return "exact";
  if (candidates.some((c) => isCloseEnough(input, c))) return "typo";
  return "wrong";
}
