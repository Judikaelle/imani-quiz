import type { Langue } from "@/lib/i18n/langues";
import { CHANGELOG, type ChangeKind, type Release } from "@/lib/changelog";

/**
 * Trier ce qu'on lit dans le journal.
 *
 * Vingt livraisons et soixante entrées : chercher ce qui a été corrigé
 * demandait de tout relire. Un tamis sur la nature du changement.
 *
 * La logique vit ici et non dans le composant : ce qui décide de ce qu'un
 * joueur voit mérite d'être vérifiable, et le cas qui compte — une livraison
 * dont il ne reste rien à montrer — ne se voit pas à la relecture d'un JSX.
 */
export interface FiltreJournal {
  /** Les natures retenues. **Vide = on ne trie pas par nature.** */
  natures: ReadonlySet<ChangeKind>;
}

/**
 * Le journal réduit à ce qu'on a demandé.
 *
 * UN ENSEMBLE VIDE NE RESTREINT RIEN. On part de tout affiché, et cliquer une
 * pastille resserre — c'est le geste qu'on attend d'un filtre : pour ne voir
 * que les correctifs, on clique « Corrigé », et non les deux autres pour
 * les éteindre. L'inverse demandait de désigner ce qu'on ne veut pas, ce qui
 * fait toujours un détour de plus.
 *
 * Une livraison dont toutes les entrées sont écartées DISPARAÎT : garder sa
 * carte vide donnerait une page de titres sans contenu, et laisserait croire
 * que le filtre est cassé plutôt qu'efficace.
 */
export function filtrerJournal(journal: readonly Release[], filtre: FiltreJournal): Release[] {
  const retient = <T>(choisis: ReadonlySet<T>, valeur: T) => choisis.size === 0 || choisis.has(valeur);
  return journal
    .map((r) => ({ ...r, entries: r.entries.filter((e) => retient(filtre.natures, e.kind)) }))
    .filter((r) => r.entries.length > 0);
}

/**
 * Le journal tel que les joueurs le lisent : sans les entrées de coulisses,
 * et sans les livraisons qui n'en avaient pas d'autres.
 *
 * Décision de Pierre, 10 décembre 2026 : l'écran Nouveautés ne parle qu'aux
 * joueurs. Le fichier garde tout — c'est notre journal de chantier à deux.
 */
export function journalDesJoueurs(journal: readonly Release[], langue: Langue = "fr"): Release[] {
  return journal
    .map((r) => ({
      ...r,
      // En anglais, le texte anglais ; le français ne reste qu'à défaut, et le test l'interdit.
      title: langue === "en" ? (r.titleEn ?? r.title) : r.title,
      entries: r.entries.filter((e) => !e.coulisses).map((e) => (langue === "en" ? { ...e, text: e.en ?? e.text } : e)),
    }))
    .filter((r) => r.entries.length > 0);
}

export const JOURNAL_DES_JOUEURS = journalDesJoueurs(CHANGELOG);

/** Le journal des joueurs, dans chaque langue de l'interface. */
export const JOURNAL_PAR_LANGUE: Record<Langue, Release[]> = { fr: JOURNAL_DES_JOUEURS, en: journalDesJoueurs(CHANGELOG, "en") };

/**
 * La dernière version qui a quelque chose à dire aux joueurs. La pastille du
 * menu s'allume sur elle, et non sur `VERSION` : une livraison toute en
 * coulisses l'aurait allumée sur un écran qui n'a rien de neuf.
 */
export const DERNIERE_NOUVEAUTE = JOURNAL_DES_JOUEURS[0]?.version ?? CHANGELOG[0].version;

/**
 * Combien d'entrées de chaque nature.
 *
 * Affiché sur les pastilles : un tamis qui annonce son rendement avant qu'on
 * l'actionne évite d'en essayer quatre pour tomber sur celui qui donne
 * quelque chose.
 */
export function comptesDuJournal(journal: readonly Release[]): { parNature: Record<ChangeKind, number> } {
  const parNature = { ajout: 0, changement: 0, correctif: 0 } as Record<ChangeKind, number>;
  for (const r of journal) {
    for (const e of r.entries) parNature[e.kind] = (parNature[e.kind] ?? 0) + 1;
  }
  return { parNature };
}
