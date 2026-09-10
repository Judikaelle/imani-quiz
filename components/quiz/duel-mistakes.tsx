"use client";

import { useState } from "react";
import { detacherSource } from "@/lib/quiz/explication";
import type { DuelMistake } from "@/lib/duel/history";

/**
 * Le journal des erreurs.
 *
 * Une liste de questions ratées serait un palmarès de l'échec ; ce qui la rend
 * utile, c'est ce qu'on met à côté. Chaque carte porte donc la bonne réponse,
 * pourquoi la proposition choisie était fausse, et l'astuce pour la retenir —
 * l'astuce d'abord, parce que c'est elle qui évite la prochaine erreur.
 *
 * Les questions rattrapées depuis restent au journal, en retrait : les voir
 * s'éteindre une à une est ce qui donne envie d'y revenir.
 */
const FILTRES = [
  { id: "toutes", label: "Toutes" },
  { id: "a-revoir", label: "À revoir" },
  { id: "repetees", label: "Répétées" },
] as const;

type Filtre = (typeof FILTRES)[number]["id"];

function garde(m: DuelMistake, filtre: Filtre): boolean {
  if (filtre === "a-revoir") return !m.recovered;
  if (filtre === "repetees") return m.times > 1;
  return true;
}

/**
 * L'explication, et sa source réduite à un mot sur lequel appuyer.
 *
 * Le corpus vient de Hyphe, où l'explication cite sa source par une adresse
 * complète. Affichée telle quelle, elle faisait cent vingt caractères de
 * texte mort au bout de chaque carte — illisible, incliquable, et sans
 * coupure où revenir à la ligne.
 */
function Explication({ texte }: { texte: string }) {
  const { texte: corps, source } = detacherSource(texte);
  return (
    <p className="text-sm leading-relaxed text-muted-foreground">
      {corps}
      {source && (
        <>
          {" "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline decoration-dotted underline-offset-4 hover:text-foreground"
          >
            {source.libelle}
          </a>
        </>
      )}
    </p>
  );
}

export function DuelMistakes({ mistakes }: { mistakes: DuelMistake[] }) {
  const [filtre, setFiltre] = useState<Filtre>("toutes");
  const visibles = mistakes.filter((m) => garde(m, filtre));
  const aRevoir = mistakes.filter((m) => !m.recovered).length;
  const repetees = mistakes.filter((m) => m.times > 1).length;

  if (mistakes.length === 0) {
    return (
      <p className="candy-panel px-6 py-8 text-center text-sm text-muted-foreground">
        Aucune erreur pour l&apos;instant. Elles arriveront — et c&apos;est ici qu&apos;on en fera quelque chose.
      </p>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {FILTRES.map((f) => {
          const actif = f.id === filtre;
          const compte = f.id === "toutes" ? mistakes.length : f.id === "a-revoir" ? aRevoir : repetees;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltre(f.id)}
              aria-pressed={actif}
              className="candy-btn px-5 py-2 text-sm"
              style={
                actif
                  ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                  : { background: "var(--card)", borderColor: "var(--border)" }
              }
            >
              {f.label} <span className="ml-1 text-xs opacity-70">{compte}</span>
            </button>
          );
        })}
      </div>

      <ul className="flex flex-col gap-4">
        {visibles.map((m) => (
          <li key={m.questionId} className="candy-card p-6" style={m.recovered ? { opacity: 0.62 } : undefined}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="flex-1 text-lg font-black leading-snug">{m.question}</p>
              {m.times > 1 && (
                <span className="shrink-0 text-xs font-black" style={{ color: "var(--candy-lose)" }}>
                  ratée {m.times} fois
                </span>
              )}
              {m.recovered && (
                <span className="shrink-0 text-xs font-black" style={{ color: "var(--candy-win)" }}>
                  ✓ rattrapée
                </span>
              )}
            </div>

            <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {m.choice && (
                <span>
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">Ta réponse</span>
                  <br />
                  <span className="font-bold" style={{ color: "var(--candy-lose)" }}>
                    « {m.choice} »
                  </span>
                </span>
              )}
              <span>
                <span className="text-xs uppercase tracking-widest text-muted-foreground">La bonne</span>
                <br />
                <span className="font-bold" style={{ color: "var(--candy-win)" }}>
                  « {m.answer} »
                </span>
              </span>
            </div>

            {/* L'astuce avant l'explication : l'une fait retenir, l'autre fait comprendre. */}
            {m.mnemonic && (
              <p
                className="mb-3 rounded-2xl border-[3px] px-5 py-4 text-base font-bold"
                style={{
                  borderColor: "var(--candy-gold)",
                  background: "color-mix(in srgb, var(--candy-gold) 10%, transparent)",
                }}
              >
                <span className="mr-2" aria-hidden="true">
                  💡
                </span>
                {m.mnemonic}
              </p>
            )}

            {m.choiceNote && (
              <p className="mb-2 text-sm text-muted-foreground">
                <span className="font-bold">Pourquoi c&apos;était faux :</span> {m.choiceNote}
              </p>
            )}
            {m.explanation && <Explication texte={m.explanation} />}

            <p className="mt-4 text-xs text-muted-foreground">
              {m.documentTitle} · ratée le{" "}
              {m.lastMissedAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
            </p>
          </li>
        ))}
      </ul>

      {visibles.length === 0 && (
        <p className="candy-panel px-6 py-8 text-center text-sm text-muted-foreground">
          Rien dans ce filtre — ce qui est plutôt une bonne nouvelle.
        </p>
      )}
    </>
  );
}
