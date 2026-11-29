/**
 * Le texte en dur qui reste dans un écran censé être traduit.
 *
 * Deux formes sont cherchées : un nœud de texte JSX contenant une lettre, et un
 * attribut lisible (`label`, `title`, `aria-label`, `placeholder`, `hint`,
 * `alt`) écrit en chaîne littérale. Les commentaires sont retirés d'abord :
 * ils parlent à l'équipe, pas aux joueurs.
 */
const NOEUD_DE_TEXTE = />\s*[^<>{}\s][^<>{}]*\p{L}[^<>{}]*</u;
const ATTRIBUT_LISIBLE = /\b(?:label|title|aria-label|placeholder|hint|alt)=(?:"[^"]*\p{L}[^"]*"|'[^']*\p{L}[^']*')/u;

function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** Les extraits de `source` qui sont du texte affiché en dur ; vide si l'écran est propre. */
export function fuitesDeTexte(source: string): string[] {
  const propre = sansCommentaires(source);
  const trouvees: string[] = [];
  const noeud = propre.match(new RegExp(NOEUD_DE_TEXTE.source, "gu")) ?? [];
  const attribut = propre.match(new RegExp(ATTRIBUT_LISIBLE.source, "gu")) ?? [];
  for (const m of [...noeud, ...attribut]) trouvees.push(m.trim());
  return trouvees;
}
