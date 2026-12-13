/**
 * L'adresse qui signe un commit décide si le jeu se déploie.
 *
 * Vercel refuse de construire un commit dont l'adresse d'auteur ne correspond
 * à aucun compte GitHub — c'est une protection, pas un caprice : elle empêche
 * qu'un commit signé de n'importe qui parte en production. Le refus se voit
 * mal : l'intégration continue passe au vert, `vercel deploy` attend un
 * déploiement qui ne démarrera jamais, et le job reste en cours pendant des
 * heures. On croit à une lenteur.
 *
 * C'est arrivé : huit commits ont été écrits avec une adresse voisine, d'un
 * caractère près, de celle du dépôt — une adresse que le compte GitHub ne
 * porte pas. Rien ne l'a dit avant le tableau de bord de Vercel.
 *
 * Depuis que le dépôt est public (13 décembre 2026), ce sont les adresses
 * masquées de GitHub : aucune adresse personnelle n'y signe plus rien, et
 * l'historique a été réécrit pour qu'aucune n'y reste.
 *
 * D'où cette liste, et le garde qui la lit avant chaque poussée. Ajouter une
 * adresse ici est un geste délibéré : il faut qu'elle soit d'abord déclarée
 * sur le compte GitHub correspondant.
 */
export const ADRESSES_CONNUES = ["42570219+Judikaelle@users.noreply.github.com", "280018317+BiasedMonkey@users.noreply.github.com"] as const;

/**
 * Les adresses que Vercel relie au compte qui déploie : celles qui peuvent
 * signer le commit de tête d'un déploiement.
 *
 * Plus étroite qu'ADRESSES_CONNUES, et c'est la forme du compte, pas un
 * réglage : l'offre gratuite n'admet qu'une personne. Un commit de Tony est
 * bon pour le dépôt, et bloque le déploiement s'il est en tête — voir
 * AGENTS.md, « L'identité qui signe un commit », et l'incident du
 * 19 septembre.
 */
export const ADRESSES_DU_DEPLOIEMENT = ["42570219+Judikaelle@users.noreply.github.com"] as const;

/**
 * Les adresses d'auteur qu'aucun compte GitHub ne porte, parmi celles-ci.
 *
 * Rend les adresses et non les commits : c'est l'adresse qu'il faut corriger,
 * et la lister deux fois n'apprendrait rien de plus.
 */
export function adressesInconnues(adresses: readonly string[]): string[] {
  const connues = new Set<string>(ADRESSES_CONNUES.map((a) => a.toLowerCase()));
  const vues = new Set<string>();
  for (const brute of adresses) {
    // git rend une ligne par commit, vide sur une adresse absente.
    const a = brute.trim().toLowerCase();
    if (a !== "" && !connues.has(a)) vues.add(a);
  }
  return [...vues];
}

/** Ce qu'on lit dans le terminal quand la poussée est refusée. */
export function messageDuRefus(inconnues: readonly string[]): string {
  return [
    `Poussée refusée : ${inconnues.length > 1 ? "ces adresses ne sont associées" : "cette adresse n'est associée"} à aucun compte GitHub connu du dépôt.`,
    ...inconnues.map((a) => `  ${a}`),
    "",
    "Vercel bloquerait le déploiement sans rien dire : tout passerait au vert,",
    "puis `npm run deployer` resterait sur « Building… » sans jamais démarrer.",
    "",
    `Corriger l'identité du dépôt :  git config user.email ${ADRESSES_CONNUES[0]}`,
    "Réécrire le dernier commit :    git commit --amend --reset-author --no-edit",
    "",
    "Si l'adresse est légitime, la déclarer sur le compte GitHub puis l'ajouter",
    "à ADRESSES_CONNUES dans lib/depot/identite.ts.",
  ].join("\n");
}
