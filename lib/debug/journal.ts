import type { ChangeKind, Release } from "@/lib/changelog";
import { filtrerJournal } from "@/lib/changelog-filtre";

/**
 * Debug › Journal : le journal tel que nous l'écrivons, coulisses comprises —
 * l'écran des joueurs, lui, les tait (lib/changelog-filtre.ts).
 *
 * Masquer les coulisses retire leurs entrées, puis les livraisons qui n'en
 * avaient pas d'autres ; le tri par nature s'applique ensuite, avec la même
 * règle que celui des joueurs : un ensemble vide ne restreint rien.
 */
export function journalDuChantier(
  journal: readonly Release[],
  filtre: { natures: ReadonlySet<ChangeKind>; coulisses: boolean },
): Release[] {
  const tamise = filtre.coulisses
    ? journal
    : journal.map((r) => ({ ...r, entries: r.entries.filter((e) => !e.coulisses) })).filter((r) => r.entries.length > 0);
  return filtrerJournal(tamise, { natures: filtre.natures });
}
