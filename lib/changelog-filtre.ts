import type { ChangeKind, Pousseur, Release } from "@/lib/changelog";

/**
 * Trier ce qu'on lit dans le journal.
 *
 * Vingt livraisons et soixante entrées : chercher « qu'est-ce que Pierre a
 * corrigé la semaine dernière » demandait de tout relire. Deux tamis, l'un sur
 * qui a livré, l'autre sur la nature du changement.
 *
 * La logique vit ici et non dans le composant : ce qui décide de ce qu'un
 * joueur voit mérite d'être vérifiable, et le cas qui compte — une livraison
 * dont il ne reste rien à montrer — ne se voit pas à la relecture d'un JSX.
 */
export interface FiltreJournal {
  /** Les personnes retenues. Une livraison d'un autre ne paraît pas. */
  pousseurs: ReadonlySet<Pousseur>;
  /** Les natures retenues. Les autres entrées disparaissent de chaque livraison. */
  natures: ReadonlySet<ChangeKind>;
}

/**
 * Le journal réduit à ce qu'on a demandé.
 *
 * Une livraison dont toutes les entrées sont écartées DISPARAÎT : garder sa
 * carte vide donnerait une page de titres sans contenu, et laisserait croire
 * que le filtre est cassé plutôt qu'efficace.
 *
 * Un ensemble vide ne veut pas dire « tout » : il veut dire « rien », et
 * l'écran l'annonce. C'est ce que montrent les pastilles — toutes éteintes,
 * on ne demande rien.
 */
export function filtrerJournal(journal: readonly Release[], filtre: FiltreJournal): Release[] {
  return journal
    .filter((r) => filtre.pousseurs.has(r.pousseur))
    .map((r) => ({ ...r, entries: r.entries.filter((e) => filtre.natures.has(e.kind)) }))
    .filter((r) => r.entries.length > 0);
}

/**
 * Combien d'entrées de chaque nature, et combien de livraisons de chacun.
 *
 * Affiché sur les pastilles : un tamis qui annonce son rendement avant qu'on
 * l'actionne évite d'en essayer quatre pour tomber sur celui qui donne
 * quelque chose.
 */
export function comptesDuJournal(journal: readonly Release[]): {
  parNature: Record<ChangeKind, number>;
  parPousseur: Record<Pousseur, number>;
} {
  const parNature = { ajout: 0, changement: 0, correctif: 0 } as Record<ChangeKind, number>;
  const parPousseur = { Tony: 0, Pierre: 0 } as Record<Pousseur, number>;
  for (const r of journal) {
    parPousseur[r.pousseur] = (parPousseur[r.pousseur] ?? 0) + 1;
    for (const e of r.entries) parNature[e.kind] = (parNature[e.kind] ?? 0) + 1;
  }
  return { parNature, parPousseur };
}
