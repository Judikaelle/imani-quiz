"use client";

import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { DateLocale } from "@/components/ui/date-locale";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rejouerErreursAction } from "@/app/solo/actions";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { CONFIDENCE_BY_VALUE, CONFIDENCE_RANK } from "@/lib/quiz/confidence";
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
  { id: "assurees", label: "Annoncées haut" },
] as const;

type Filtre = (typeof FILTRES)[number]["id"];

/**
 * Une erreur commise en s'avançant — « J'y crois » ou mieux.
 *
 * C'est la plus coûteuse des erreurs : on ne la remet pas en question, donc
 * elle ne se corrige pas toute seule. Une erreur au hasard n'est qu'un trou
 * qu'on sait avoir ; celle-ci est une croyance fausse.
 */
function assuree(m: DuelMistake): boolean {
  return m.confidence !== null && CONFIDENCE_RANK[m.confidence] >= 3;
}

function garde(m: DuelMistake, filtre: Filtre): boolean {
  if (filtre === "a-revoir") return !m.recovered;
  if (filtre === "repetees") return m.times > 1;
  if (filtre === "assurees") return assuree(m);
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
      <ExplicationSaillante texte={corps} />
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
  const assurees = mistakes.filter(assuree).length;
  const compteDe = (id: Filtre) =>
    id === "toutes" ? mistakes.length : id === "a-revoir" ? aRevoir : id === "repetees" ? repetees : assurees;

  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  // Ce que le filtre montre, c'est ce qu'on rejoue : la liste sous les yeux
  // est la promesse du bouton.
  const rejouer = () =>
    demarrer(async () => {
      const { id } = await rejouerErreursAction(visibles.map((m) => m.questionId));
      router.push(`/solo/${id}`);
    });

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
          const compte = compteDe(f.id);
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
        {/* Se rappeler, plutôt que relire : c'est l'un qui ancre, et l'écran
            ne savait jusqu'ici que montrer. La séance reprend ces questions
            telles quelles, corrigées une à une. */}
        {visibles.length > 0 && (
          <button
            type="button"
            onClick={rejouer}
            disabled={enCours}
            className="candy-btn ml-auto px-5 py-2 text-sm text-white disabled:opacity-60"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {enCours ? "On prépare…" : `🎯 Rejouer ${visibles.length > 1 ? "ces erreurs" : "cette erreur"}`}
          </button>
        )}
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
              {/* Avec quelle assurance : « au hasard » et « les yeux fermés »
                  ne demandent pas le même travail. */}
              {m.confidence && (
                <span
                  className="shrink-0 text-xs font-bold"
                  style={{ color: assuree(m) ? "var(--candy-gold)" : "var(--muted-foreground)" }}
                  title={assuree(m) ? "Annoncée haut : une croyance fausse, pas un trou" : undefined}
                >
                  {CONFIDENCE_BY_VALUE[m.confidence].emoji} {CONFIDENCE_BY_VALUE[m.confidence].label}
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
                <AstuceEnValeur texte={m.mnemonic} />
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
              <DateLocale ms={m.lastMissedAt.getTime()} options={{ day: "numeric", month: "long" }} />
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
