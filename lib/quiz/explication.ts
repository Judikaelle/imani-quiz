/**
 * L'explication d'une question, ramenée à ce qu'on peut lire en trois secondes.
 *
 * Le corpus vient de Hyphe, où l'explication est un texte d'étude : elle cite
 * sa source, souvent par une adresse Wikipédia complète. C'est ce qu'il faut
 * sur l'écran « Mes erreurs », où l'on vient vérifier ; ce n'est pas ce qu'il
 * faut au projecteur, où l'on passe deux secondes et où une URL de cent
 * vingt caractères déborde de sa carte — une adresse n'a aucune coupure où
 * revenir à la ligne, elle sort du cadre plutôt que de s'y plier.
 *
 * On coupe donc à la source, on retire ce qui traînerait d'adresses, et on
 * s'arrête à un mot entier.
 */

/** Les façons dont le corpus annonce sa source. */
const MARQUEURS = [
  // La parenthèse ou le tiret qui l'introduisent sont avalés avec elle : les
  // laisser derrière refermait un texte sur un « ( » solitaire.
  /\s*[([]?\s*[—–-]?\s*sources?\s*:[\s\S]*$/i,
  /\s*\bd'après\s+wikip[ée]dia\b[\s\S]*$/i,
];

/** Une adresse laissée seule dans le texte, sans marqueur pour l'annoncer. */
const ADRESSE = /\bhttps?:\/\/\S+/gi;

export function explicationCourte(texte: string | null | undefined, maxCaracteres = 220): string {
  if (!texte) return "";
  let court = texte;
  for (const marqueur of MARQUEURS) court = court.replace(marqueur, "");
  court = court.replace(ADRESSE, "").replace(/\s+/g, " ").trim();
  // Une ponctuation qui pendait avant la source n'a plus rien à ponctuer.
  court = court.replace(/[\s,;:—–-]+$/, "");

  if (court.length <= maxCaracteres) return court;
  // Coupe au dernier mot entier, plutôt qu'au milieu d'un mot.
  const tronque = court.slice(0, maxCaracteres);
  const espace = tronque.lastIndexOf(" ");
  return `${(espace > maxCaracteres * 0.6 ? tronque.slice(0, espace) : tronque).replace(/[\s,;:.—–-]+$/, "")}…`;
}
