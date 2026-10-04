import type { ReactNode } from "react";

/**
 * Le gras d'une entrée du journal.
 *
 * Les entrées sont des paragraphes de trois à cinq lignes : on y explique le
 * *pourquoi*, ce qui est bien le but, mais l'œil qui parcourt la page n'a rien
 * pour accrocher. Ce qui change, dans chacune, tient en quelques mots — et ce
 * sont ceux-là qui doivent ressortir.
 *
 * `**ainsi**` dans le texte, comme partout ailleurs. Pas de bibliothèque de
 * rendu : une seule marque, un seul niveau, et le journal reste une liste de
 * chaînes qu'on lit sans peine dans lib/changelog.ts.
 *
 * Même raison pour les espaces insécables : on les écrit `&nbsp;`, qui se
 * voit à la relecture. Mais une chaîne n'est pas du HTML — React l'échappait,
 * et l'écran Nouveautés affichait le code en clair, plus de trois cents fois.
 * Il devient ici la vraie espace.
 */
export function texteDuJournal(texte: string): ReactNode[] {
  // Les segments de rang impair sont ceux qui étaient entre les marques.
  return texte.replace(/&nbsp;/g, " ").split("**").map((morceau, i) =>
    i % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: le rang EST l'identité d'un morceau de phrase
      <strong key={i} className="font-black text-foreground">
        {morceau}
      </strong>
    ) : (
      morceau
    ),
  );
}
