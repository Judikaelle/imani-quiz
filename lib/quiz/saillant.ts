/**
 * Ce qui mérite le gras dans une explication.
 *
 * Une explication de corpus est une phrase pleine, lue après coup, quand on
 * vient de se tromper ou de tomber juste. L'œil y cherche le fait à retenir —
 * et c'est presque toujours une quantité : « 90 % des séismes », « les trois
 * quarts des volcans », « 1789 ». Le reste est la syntaxe qui les relie.
 *
 * La règle est volontairement étroite. Un surlignage qui se trompe coûte plus
 * qu'il ne rapporte : il attire l'œil sur du vide et, pire, laisse croire que
 * l'essentiel est ailleurs. On ne met donc en gras que ce qu'on sait
 * reconnaître — des grandeurs — et jamais plus de trois par explication,
 * faute de quoi une phrase dense finirait toute grasse, ce qui revient à
 * n'en souligner aucune.
 *
 * Rien n'est demandé au corpus : il appartient à Hyphe, qui l'écrit en prose
 * sans balisage, et c'est très bien ainsi — une convention de gras à tenir
 * dans deux dépôts se serait perdue à la première fiche.
 */

/** Au-delà, la phrase est un tableau de chiffres : plus rien ne ressort. */
const MAX_SAILLANTS = 3;

/**
 * Les formes d'une grandeur, dans l'ordre où on les rencontre.
 *
 * L'espace insécable fine (U+202F) figure dans les alternatives parce que
 * c'est celui qu'on met devant « % » en français, et que le corpus l'emploie.
 */
const GRANDEUR = [
  // 90 %, 12,5 %
  String.raw`\d+(?:[.,]\d+)?[\s  ]*%`,
  // les trois quarts, un tiers, deux cinquièmes
  String.raw`(?:les\s+|le\s+|un\s+|une\s+)?(?:deux|trois|quatre|cinq|six|sept|huit|neuf)\s+(?:quarts?|tiers|cinquièmes?|sixièmes?|dixièmes?)`,
  String.raw`(?:un\s+)?(?:quart|tiers|cinquième|dixième)\b`,
  String.raw`(?:la\s+)?moitié\b`,
  // 3 500 km, 2 millions d'habitants, 40 ans
  String.raw`\d+(?:[\s  ]\d{3})*(?:[.,]\d+)?\s*(?:millions?|milliards?|milliers?|km²|km|m²|mètres?|kilomètres?|kg|tonnes?|litres?|habitants?|ans?|années?|siècles?|degrés?|°C|°)`,
  // millésimes
  String.raw`\b(?:1[0-9]{3}|20[0-9]{2})\b`,
].join("|");

/**
 * Ce que la grandeur compte, quand la phrase le dit juste après.
 *
 * « 90 % » seul ne dit rien ; « 90 % des séismes » est le fait. On avale donc
 * le complément qui suit immédiatement, et un seul mot : « 90 % des séismes
 * mondiaux » met le gras sur ce qui compte sans le noyer.
 */
const COMPLEMENT = String.raw`(?:\s+(?:des|du|de\s+la|de\s+l'|d'|de)\s*\p{L}+)?`;

const SAILLANT = new RegExp(`(?:${GRANDEUR})${COMPLEMENT}`, "giu");

export interface Morceau {
  texte: string;
  /** À mettre en gras : c'est le fait, le reste est la phrase qui le porte. */
  fort: boolean;
}

/**
 * Découpe une explication en morceaux ordinaires et en morceaux saillants.
 *
 * Rend toujours le texte entier, dans l'ordre : recoller les morceaux doit
 * redonner l'original, sans quoi un surlignage raté ferait disparaître une
 * partie de l'explication.
 */
export function decouperSaillants(texte: string): Morceau[] {
  if (!texte) return [];
  const morceaux: Morceau[] = [];
  let curseur = 0;
  let poses = 0;

  for (const trouve of texte.matchAll(SAILLANT)) {
    if (poses >= MAX_SAILLANTS) break;
    const debut = trouve.index;
    if (debut > curseur) morceaux.push({ texte: texte.slice(curseur, debut), fort: false });
    morceaux.push({ texte: trouve[0], fort: true });
    curseur = debut + trouve[0].length;
    poses += 1;
  }

  if (curseur < texte.length) morceaux.push({ texte: texte.slice(curseur), fort: false });
  return morceaux;
}
