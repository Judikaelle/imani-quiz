/**
 * Le nom d'un profil, ramené à ce qui peut devenir un nom de fichier.
 *
 * Ce nom vient du navigateur et sert à composer un chemin sur le disque : sans
 * cette réduction, « ../../.env » écrirait ailleurs que dans profils-reveal/.
 * La liste blanche — lettres sans accent, chiffres, traits d'union — vaut
 * mieux qu'une liste noire de ce qu'on interdit, qui oublie toujours un cas.
 *
 * Dans lib/ et non dans l'action serveur qui l'emploie : un fichier
 * « use server » ne peut exporter que des fonctions asynchrones, et une garde
 * qu'on ne peut pas tester est une garde qu'on croit sur parole.
 */
export const NOM_MAX = 40;

export function nomDeProfil(nom: string): string {
  return nom
    .normalize("NFD")
    // Les diacritiques que la décomposition vient de détacher.
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, NOM_MAX)
    .replace(/-+$/g, "");
}
