/**
 * Le premier champ de connexion laissé vide, et ce qu'on en dit.
 *
 * « Se connecter » était désactivé tant qu'un champ manquait, sans dire
 * lequel : le bouton sortait de la tabulation et du curseur de la manette, et
 * Entrée ne faisait rien. On tapait « demo » et un mot de passe, on validait,
 * et rien — le champ du prénom était apparu en silence plus bas (audit
 * d'accessibilité du 20 novembre 2026). Le bouton reste donc actif, et une
 * soumission incomplète répond par le nom de ce qui manque.
 *
 * Dans l'ordre de l'écran : c'est le premier trou qu'on comble d'abord.
 */
export type ChampDeConnexion = "identifiant" | "mot-de-passe" | "prenom";

export function champManquant({
  username,
  password,
  isDemo,
  displayName,
}: {
  username: string;
  password: string;
  isDemo: boolean;
  displayName: string;
}): { champ: ChampDeConnexion } | null {
  // Le message est celui du dictionnaire, par champ (`connexion.manque`) :
  // la phrase se dit dans la langue de la personne, pas ici.
  if (!username.trim()) return { champ: "identifiant" };
  if (!password) return { champ: "mot-de-passe" };
  if (isDemo && !displayName.trim()) return { champ: "prenom" };
  return null;
}
