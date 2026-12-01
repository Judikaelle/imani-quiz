"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { explicationSourcee } from "@/lib/quiz/explication";

/**
 * L'explication, et sa source réduite à un mot sur lequel appuyer.
 *
 * Le corpus vient de Hyphe, où l'explication cite sa source par une adresse
 * complète. Affichée telle quelle, elle faisait cent vingt caractères de
 * texte mort au bout de chaque carte — illisible, incliquable, et sans
 * coupure où revenir à la ligne.
 *
 * Partagée par « Mes erreurs » et l'Entraînement : ce dernier coupait
 * l'explication et sa source avec, alors que c'est là qu'on révise — et qu'on
 * veut pouvoir aller vérifier. `max` borne le texte, jamais la source.
 */
export function ExplicationSourcee({ texte, max }: { texte: string; max?: number }) {
  const t = useT();
  const { texte: corps, source } = explicationSourcee(texte, max);
  return (
    <p className="text-sm leading-relaxed text-muted-foreground">
      <ExplicationSaillante texte={corps} />
      {source && (
        <>
          {" "}
          <span className="whitespace-nowrap">
            {t.quiz.source}{" "}
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline decoration-dotted underline-offset-4 hover:text-foreground"
            >
              {source.libelle}
            </a>
          </span>
        </>
      )}
    </p>
  );
}
