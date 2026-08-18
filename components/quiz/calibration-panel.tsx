import type { DuelCalibrationBucket as CalibrationBucket } from "@/lib/duel/queries";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";

const LABELS = Object.fromEntries(CONFIDENCE_OPTIONS.map((o) => [o.value, o])) as Record<
  CalibrationBucket["confidence"],
  (typeof CONFIDENCE_OPTIONS)[number]
>;

// Below this gap, "sûr de moi" barely beats "pas sûr" — confidence isn't
// tracking accuracy, which is the whole point of measuring this at all.
const MISCALIBRATION_GAP = 0.15;

export function CalibrationPanel({ buckets }: { buckets: CalibrationBucket[] }) {
  const withData = buckets.filter((b) => b.accuracy !== null);
  if (withData.length < 2) return null; // not enough confidence-rated answers yet to say anything meaningful

  const high = buckets.find((b) => b.confidence === "high");
  const low = buckets.find((b) => b.confidence === "low");
  const miscalibrated =
    high?.accuracy != null && low?.accuracy != null && high.accuracy - low.accuracy < MISCALIBRATION_GAP;

  return (
    <div className="mb-8 rounded-lg border border-border p-4">
      <h2 className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Calibration</h2>
      <p className="mb-3 text-xs text-muted-foreground">Quand tu dis être sûr de toi, tu as raison combien de fois en vrai ?</p>
      <ul className="space-y-2">
        {buckets.map((b) => {
          const { emoji, label } = LABELS[b.confidence];
          return (
            <li key={b.confidence} className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-sm">
                {emoji} {label}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-accent">
                {b.accuracy !== null && <div className="h-full bg-foreground" style={{ width: `${b.accuracy * 100}%` }} />}
              </div>
              <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
                {b.accuracy !== null ? `${Math.round(b.accuracy * 100)}% (${b.total})` : `${b.total} réponse${b.total > 1 ? "s" : ""}`}
              </span>
            </li>
          );
        })}
      </ul>
      {miscalibrated && (
        <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
          ⚠ Ta confiance ne prédit pas bien ta réussite en ce moment — être « sûr de toi » n&apos;améliore presque pas tes chances par
          rapport à « pas sûr ».
        </p>
      )}
    </div>
  );
}
