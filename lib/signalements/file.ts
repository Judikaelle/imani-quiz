/**
 * La fenêtre des signalements les montre un par un, et passe au suivant
 * après chaque envoi.
 *
 * Elle les montrait tous à la fois, avec un seul « Envoyer » en bas : le
 * « Merci » s'affichait à côté du bouton, la fenêtre restait ouverte avec
 * les mêmes champs remplis, et rien ne disait si c'était parti ni s'il
 * fallait faire autre chose (Tony, 11 décembre 2026).
 *
 * Ce qui est envoyé se tient côté navigateur : c'est ce que la fenêtre a
 * confirmé, quoi que le serveur ait déjà gardé d'une séance précédente.
 */

/**
 * Le signalement à montrer : celui qu'on regarde s'il n'est pas parti, sinon
 * le premier pas encore envoyé qui vient après lui, en revenant au début de
 * la liste. `null` quand tout est parti.
 */
export function signalementSuivant(
  ids: readonly string[],
  envoyes: ReadonlySet<string>,
  courant: string | null,
): string | null {
  const depart = courant === null ? 0 : Math.max(0, ids.indexOf(courant));
  for (let pas = 0; pas < ids.length; pas++) {
    const id = ids[(depart + pas) % ids.length];
    if (!envoyes.has(id)) return id;
  }
  return null;
}
