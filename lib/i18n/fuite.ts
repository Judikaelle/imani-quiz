import ts from "typescript";

/**
 * Le texte en dur qui reste dans un écran censé être traduit.
 *
 * Lu sur l'arbre du compilateur TypeScript plutôt qu'à coups d'expressions
 * régulières : une expression ne distingue pas `a < b` d'une balise, ni
 * `{ok ? "Oui" : "Non"}` d'un nom de classe. Quatre formes sont signalées :
 *  - un nœud de texte JSX contenant une lettre (les entités `&nbsp;` retirées) ;
 *  - une chaîne littérale enfant d'une expression JSX, ou branche d'un
 *    conditionnel ou d'un `&&` dans une telle expression ;
 *  - une chaîne en valeur d'un attribut lisible (`aria-label`, `title`,
 *    `placeholder`, `alt`, `label`, `hint`), écrite `a="…"` ou `a={"…"}` ;
 *  - une propriété d'objet dont la clé nomme un texte (`label`, `titre`…),
 *    aussi quand la valeur est une branche de conditionnel.
 * Un gabarit à substitutions (`` `Salut ${n}` ``) compte comme une chaîne.
 * Les commentaires n'existent pas dans l'arbre : ils parlent à l'équipe.
 */
const ATTRIBUTS_LISIBLES = new Set(["aria-label", "title", "placeholder", "alt", "label", "hint"]);
const CLES_DE_TEXTE = new Set(["label", "hint", "titre", "quoi", "texte", "description", "message", "erreur", "aide"]);

const LETTRE = /\p{L}/u;
/** Un mot d'au moins deux lettres : une lettre seule (le « v » d'un numéro de version) est un signe, pas une phrase. */
const MOT = /\p{L}{2,}/u;
/** Un code (`trop-d-essais`) que l'écran met en phrase : minuscules, tirets, pas de blanc. */
const CODE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const ENTITE = /&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi;

type Texte = ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateExpression;

const estTexte = (n: ts.Node): n is Texte =>
  ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n);

/** Ce que la chaîne écrit en dur : un gabarit à substitutions compte ses morceaux fixes. */
const texteEcrit = (n: Texte): string =>
  ts.isTemplateExpression(n) ? [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(" ") : n.text;

/** Remonte les parenthèses, branches de conditionnel et `&&` jusqu'au nœud qui porte la chaîne. */
function sommetDeBranche(n: ts.Node): ts.Node {
  let courant: ts.Node = n;
  for (;;) {
    const parent = courant.parent;
    if (!parent) return courant;
    if (ts.isParenthesizedExpression(parent)) {
      courant = parent;
    } else if (ts.isConditionalExpression(parent) && parent.condition !== courant) {
      courant = parent;
    } else if (
      ts.isBinaryExpression(parent) &&
      parent.right === courant &&
      [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(
        parent.operatorToken.kind,
      )
    ) {
      courant = parent;
    } else {
      return courant;
    }
  }
}

const nomDePropriete = (p: ts.PropertyAssignment): string =>
  ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : "";

/** Les extraits de `source` qui sont du texte affiché en dur, avec leur ligne ; vide si l'écran est propre. */
export function fuitesDeTexte(source: string): string[] {
  const fichier = ts.createSourceFile("ecran.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const trouvees: string[] = [];
  const signaler = (n: ts.Node, texte: string) => {
    const { line } = fichier.getLineAndCharacterOfPosition(n.getStart(fichier));
    trouvees.push(`${line + 1}: ${texte.trim().replace(/\s+/g, " ")}`);
  };

  const visiter = (n: ts.Node) => {
    if (ts.isJsxText(n)) {
      if (MOT.test(n.text.replace(ENTITE, ""))) signaler(n, n.text);
    } else if (estTexte(n) && LETTRE.test(texteEcrit(n))) {
      const parent = n.parent;
      if (ts.isJsxAttribute(parent)) {
        if (ATTRIBUTS_LISIBLES.has(parent.name.getText(fichier))) signaler(n, n.getText(fichier));
      } else {
        const sommet = sommetDeBranche(n);
        const haut = sommet.parent;
        if (ts.isPropertyAssignment(haut) && haut.initializer === sommet) {
          if (CLES_DE_TEXTE.has(nomDePropriete(haut)) && !CODE.test(texteEcrit(n))) signaler(n, n.getText(fichier));
        } else if (ts.isJsxExpression(haut)) {
          const attribut = haut.parent;
          if (!ts.isJsxAttribute(attribut)) signaler(n, n.getText(fichier));
          else if (ATTRIBUTS_LISIBLES.has(attribut.name.getText(fichier))) signaler(n, n.getText(fichier));
        }
      }
    }
    ts.forEachChild(n, visiter);
  };
  visiter(fichier);
  return trouvees;
}
