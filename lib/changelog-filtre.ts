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
  /** Les personnes retenues. **Vide = on ne trie pas par personne.** */
  pousseurs: ReadonlySet<Pousseur>;
  /** Les natures retenues. **Vide = on ne trie pas par nature.** */
  natures: ReadonlySet<ChangeKind>;
}

/**
 * Le journal réduit à ce qu'on a demandé.
 *
 * UN ENSEMBLE VIDE NE RESTREINT RIEN. On part de tout affiché, et cliquer une
 * pastille resserre — c'est le geste qu'on attend d'un filtre : pour ne voir
 * que les livraisons de Pierre, on clique « Pierre », et non « Tony » pour
 * l'éteindre. L'inverse demandait de désigner ce qu'on ne veut pas, ce qui
 * fait toujours un détour de plus.
 *
 * Une livraison dont toutes les entrées sont écartées DISPARAÎT : garder sa
 * carte vide donnerait une page de titres sans contenu, et laisserait croire
 * que le filtre est cassé plutôt qu'efficace.
 */
export function filtrerJournal(journal: readonly Release[], filtre: FiltreJournal): Release[] {
  const retient = <T>(choisis: ReadonlySet<T>, valeur: T) => choisis.size === 0 || choisis.has(valeur);
  return journal
    .filter((r) => retient(filtre.pousseurs, r.pousseur))
    .map((r) => ({ ...r, entries: r.entries.filter((e) => retient(filtre.natures, e.kind)) }))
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
