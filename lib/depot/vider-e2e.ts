/**
 * Les fichiers d'une base de parcours à effacer avant de lever un serveur neuf.
 *
 * La base des parcours n'était jamais remise à zéro. Depuis la fin de
 * l'intégration continue, elle cumulait les parties de chaque poussée sous les
 * mêmes comptes, et trois parcours passaient sur l'historique plutôt que sur
 * ce qu'ils venaient de jouer : « Sur 24 questions rencontrées » s'affichait
 * même si l'Entraînement n'écrivait plus rien, « Mes erreurs » montrait les
 * « J'y crois » des jours d'avant. Un test qui ne peut pas échouer.
 *
 * On n'efface qu'un fichier local dont le nom dit qu'il appartient aux
 * parcours (`e2e-….db`) : une variable du shell qui viserait une autre base
 * — celle de développement, ou une base distante — ferait échouer la commande
 * au lieu de la vider.
 */
export function fichiersDeLaBaseDeParcours(url: string | undefined): string[] {
  if (!url) return [];
  if (!url.startsWith("file:")) {
    throw new Error(`Base de parcours distante (${url.split("?")[0]}) : on n'efface que des fichiers locaux.`);
  }
  const chemin = url.slice("file:".length);
  if (!/(^|\/)e2e-[^/]+\.db$/.test(chemin)) {
    throw new Error(`${chemin} n'est pas une base de parcours (data/e2e-….db) : on ne l'efface pas.`);
  }
  // SQLite écrit à côté du fichier : sans eux, une base effacée renaîtrait de
  // son journal à la prochaine ouverture.
  return ["", "-wal", "-shm", "-journal"].map((suffixe) => chemin + suffixe);
}
