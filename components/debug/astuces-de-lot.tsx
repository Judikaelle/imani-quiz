"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { trancherAstuceAction } from "@/app/debug/actions";
import { lienDuContenu } from "@/lib/debug/onglets";
import { DateLocale } from "@/components/ui/date-locale";
import { corpsDe, type Decision, DECISION_LABELS, propositionDe, type Vue } from "@/lib/corpus/application";
import { type AstuceRendue, type AvisVerifie, LONGUEUR_MAX_ASTUCE, LONGUEUR_MAX_INFORMATION } from "@/lib/corpus/lots";
import { playerName } from "@/lib/duel/display";

/**
 * Debug › Astuces : relire un lot d'astuces avant qu'il parte.
 *
 * Les agents qui écrivent un lot signalent ce qu'ils ne tranchent pas seuls ;
 * c'est ici qu'une personne tranche, à deux et en production. Rien de ce qui
 * se décide ici n'atteint les joueurs : le script d'application, lancé par
 * Pierre après une sauvegarde, écrit ensuite ce qui a été gardé ou corrigé —
 * et les entrées sans signalement, que personne n'a écartées.
 */

export interface BilanAffiche {
  numero: number;
  auteur: string;
  total: number;
  aTrancher: number;
  tranchees: number;
  appliquees: number;
}

export interface EntreeAffichee {
  rendue: AstuceRendue;
  /** Nulle si la question n'est plus dans la base. */
  question: { enonce: string; reponse: string; explication: string | null; astuce: string | null } | null;
  sort: {
    decision: Decision | null;
    astuce: string | null;
    information: string | null;
    username: string;
    decideeLeMs: number | null;
    appliqueeLeMs: number | null;
  } | null;
}

const VUES_LABELS: Record<Vue, string> = { "a-trancher": "À trancher", tranchees: "Tranchées", toutes: "Tout le lot" };

const lien = (lot: number, vue: Vue, page = 1) =>
  `/debug?onglet=contenu&section=astuces&lot=${lot}${vue === "a-trancher" ? "" : `&vue=${vue}`}${page > 1 ? `&page=${page}` : ""}`;

const pastille = (actif: boolean) =>
  actif
    ? { background: "var(--accent)", borderColor: "var(--candy-magic)", color: "var(--foreground)" }
    : { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" };

export function AstucesDeLot({
  bilans,
  lot,
  vue,
  entrees,
  total,
  page,
  pages,
}: {
  bilans: BilanAffiche[];
  lot: number;
  vue: Vue;
  entrees: EntreeAffichee[];
  /** Combien d'entrées la vue compte, toutes pages confondues. */
  total: number;
  page: number;
  pages: number;
}) {
  const bilan = bilans.find((b) => b.numero === lot);
  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Trancher n&apos;écrit que la décision. Les questions ne changent qu&apos;au script d&apos;application, lancé par Pierre
        après une sauvegarde : il écrit ce qui est gardé ou corrigé, et les entrées sans signalement que personne n&apos;a
        écartées.
      </p>

      <nav aria-label="Lots d'astuces" className="flex flex-wrap gap-2">
        {bilans.map((b) => (
          <Link
            key={b.numero}
            href={lien(b.numero, vue)}
            aria-current={b.numero === lot ? "page" : undefined}
            className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
            style={pastille(b.numero === lot)}
          >
            Lot {b.numero}
            <span className="ml-1.5 font-bold opacity-80">
              {b.aTrancher > 0 ? `· ${b.aTrancher} à trancher` : b.appliquees === b.total ? "· appliqué" : "· à appliquer"}
            </span>
          </Link>
        ))}
      </nav>

      {bilan && (
        <p className="text-sm">
          <span className="font-black">Lot {bilan.numero}</span>
          <span className="text-muted-foreground">
            {" "}
            · {bilan.auteur} · {bilan.total} entrées · {bilan.aTrancher} à trancher · {bilan.tranchees} tranchées ·{" "}
            {bilan.appliquees} appliquées
          </span>
        </p>
      )}

      <nav aria-label="Vue du lot" className="flex flex-wrap gap-2">
        {(Object.keys(VUES_LABELS) as Vue[]).map((v) => (
          <Link
            key={v}
            href={lien(lot, v)}
            aria-current={vue === v ? "page" : undefined}
            className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
            style={pastille(vue === v)}
          >
            {VUES_LABELS[v]}
          </Link>
        ))}
      </nav>

      {entrees.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {vue === "a-trancher"
            ? "Rien à trancher dans ce lot : il peut partir."
            : vue === "tranchees"
              ? "Rien n'a encore été tranché dans ce lot."
              : "Ce lot est vide."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {entrees.map((e) => (
            <CarteDAstuce key={e.rendue.id} lot={lot} e={e} />
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap items-center gap-2 text-xs">
          {page > 1 && (
            <Link href={lien(lot, vue, page - 1)} className="font-bold underline">
              ← Précédente
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} sur {pages} · {total} entrées
          </span>
          {page < pages && (
            <Link href={lien(lot, vue, page + 1)} className="font-bold underline">
              Suivante →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

function Etiquette({ children, ton }: { children: React.ReactNode; ton: string }) {
  return (
    <span className="rounded-full px-2 py-0.5 text-xs font-black text-[var(--candy-ink)]" style={{ background: ton }}>
      {children}
    </span>
  );
}

const CONSEIL: Record<Decision, string> = { gardee: "garder l'astuce du lot", corrigee: "la corriger", ecartee: "l'écarter" };

/** Ce qu'une vérification après coup conseille : de quoi trancher sans refaire la recherche. */
function AvisAffiche({ avis }: { avis: AvisVerifie }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border-2 p-3 text-sm" style={{ borderColor: "var(--candy-magic)" }} data-avis>
      <p>
        <span className="font-black">
          Avis vérifié ({avis.par}, {avis.le})&nbsp;:
        </span>{" "}
        {CONSEIL[avis.decision]} — {avis.pourquoi}
      </p>
      {avis.decision === "corrigee" && (
        <p>
          Astuce conseillée&nbsp;: {avis.astuce?.trim() ? <span className="font-bold">« {avis.astuce} »</span> : <span className="italic">pas d&apos;astuce</span>}
        </p>
      )}
      {avis.decision === "corrigee" && avis.information?.trim() && <p className="whitespace-pre-line text-muted-foreground">{avis.information}</p>}
      {/* L'anglais que le script écrira avec — seulement si l'on suit l'avis tel quel. */}
      {avis.anglais?.astuce && (
        <p lang="en">
          En anglais&nbsp;: <span className="font-bold">« {avis.anglais.astuce} »</span>
        </p>
      )}
      {avis.anglais?.information && <p lang="en" className="whitespace-pre-line text-muted-foreground">{avis.anglais.information}</p>}
      {avis.sources.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Sources&nbsp;:{" "}
          {avis.sources.map((s, i) => (
            <span key={s}>
              {i > 0 && " ; "}
              <a href={s} target="_blank" rel="noreferrer" className="underline">
                {new URL(s).hostname}
              </a>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function CarteDAstuce({ lot, e }: { lot: number; e: EntreeAffichee }) {
  const { rendue: r, question: q, sort } = e;
  const [enCours, demarrer] = useTransition();
  const [corrige, setCorrige] = useState(false);
  const [erreurs, setErreurs] = useState<string[]>([]);
  // La correction part de ce qui partirait : la correction déjà gardée, sinon le lot.
  const [astuce, setAstuce] = useState((sort?.decision === "corrigee" ? sort.astuce : r.astuce) ?? "");
  const [information, setInformation] = useState((sort?.decision === "corrigee" ? sort.information : r.information) ?? "");
  const appliquee = Boolean(sort?.appliqueeLeMs);
  // Ce que la relecture propose à la place, quand sa réserve le dit. « Pas
  // d'astuce » ne se prend que pour une question qui n'en a pas : écarter
  // l'entrée la laisse alors telle quelle, sans astuce — ailleurs, écarter
  // garderait l'ancienne.
  const proposition = propositionDe(r.pourPierre);
  const prendreLeVide = proposition && "vide" in proposition && !q?.astuce;

  const envoyer = (decision: Decision, correction: { astuce: string; information: string } | null = null) =>
    demarrer(async () => {
      const resultat = await trancherAstuceAction(lot, r.id, decision, correction);
      setErreurs(resultat.ok ? [] : resultat.erreurs);
      if (resultat.ok) setCorrige(false);
    });

  return (
    <li className="candy-card flex flex-col gap-3 p-5" data-astuce-de-lot={r.id}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {r.pourPierre && <Etiquette ton="var(--candy-gold)">réserve</Etiquette>}
        {r.aVerifier && <Etiquette ton="var(--candy-lose)">fait à vérifier</Etiquette>}
        {sort?.decision && <Etiquette ton="var(--candy-win)">{DECISION_LABELS[sort.decision]}</Etiquette>}
        {appliquee && <Etiquette ton="var(--candy-magic)">appliquée</Etiquette>}
        <p className="min-w-0 flex-1 font-bold">{q?.enonce ?? "Cette question n'est plus dans la base."}</p>
      </div>
      {q && (
        <p className="text-sm">
          Réponse&nbsp;: <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>{q.reponse}</span>
          <span className="ml-3 font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{r.id}</span>
        </p>
      )}

      <div className="grid gap-3 border-t-2 border-border pt-3 text-sm md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">Astuce proposée</p>
          {r.astuce.trim() ? (
            <p className="font-bold">
              « {r.astuce} »
            </p>
          ) : (
            <p className="italic text-muted-foreground">Laissée vide — {r.sansAstuce}</p>
          )}
          {q?.astuce && <p className="text-xs text-muted-foreground">Remplace : « {q.astuce} »</p>}
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">
            {r.information ? "Information réécrite" : "Information affichée avant"}
          </p>
          <p className="whitespace-pre-line">{r.information ?? corpsDe(q?.explication ?? null)}</p>
          {r.pourquoiInformation && <p className="text-xs text-muted-foreground">Pourquoi : {r.pourquoiInformation}</p>}
        </div>
      </div>

      {(r.pourPierre || r.aVerifier) && (
        <div className="flex flex-col gap-1 rounded-lg border-2 border-border p-3 text-sm">
          {r.pourPierre && (
            <p>
              <span className="font-black">Réserve&nbsp;:</span> {r.pourPierre}
            </p>
          )}
          {r.aVerifier && (
            <p>
              <span className="font-black">À vérifier&nbsp;:</span> {r.aVerifier}
            </p>
          )}
        </div>
      )}

      {r.avis && !sort?.decision && <AvisAffiche avis={r.avis} />}

      {sort?.decision === "corrigee" && !corrige && (
        <div className="text-sm">
          <span className="font-black">Corrigée en&nbsp;:</span>{" "}
          {sort.astuce ? `« ${sort.astuce} »` : <span className="italic">pas d&apos;astuce</span>}
          {sort.information && <p className="mt-1 whitespace-pre-line text-muted-foreground">{sort.information}</p>}
        </div>
      )}

      {sort?.decision && sort.decideeLeMs && (
        <p className="text-xs text-muted-foreground">
          {DECISION_LABELS[sort.decision]} par {playerName(sort.username)},{" "}
          <DateLocale ms={sort.decideeLeMs} options={{ dateStyle: "short", timeStyle: "short" }} />
        </p>
      )}

      {corrige && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-xs font-bold">
            Astuce ({astuce.trim().length}/{LONGUEUR_MAX_ASTUCE}) — vide : pas d&apos;astuce
            <textarea
              value={astuce}
              onChange={(ev) => setAstuce(ev.target.value)}
              rows={2}
              className="rounded-lg border-2 border-border bg-background p-2 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            Information ({information.trim().length}/{LONGUEUR_MAX_INFORMATION}) — vide : celle de la base reste
            <textarea
              value={information}
              onChange={(ev) => setInformation(ev.target.value)}
              rows={4}
              className="rounded-lg border-2 border-border bg-background p-2 text-sm font-normal"
            />
          </label>
        </div>
      )}

      {erreurs.length > 0 && (
        <ul className="text-sm font-bold" style={{ color: "var(--candy-lose-texte)" }}>
          {erreurs.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {appliquee ? (
        <p className="text-xs text-muted-foreground">
          Appliquée le <DateLocale ms={sort!.appliqueeLeMs!} options={{ dateStyle: "short" }} /> : elle se retouche
          maintenant dans{" "}
          <Link href={lienDuContenu("corpus", { q: r.id })} className="underline">
            Debug › Contenu
          </Link>
          .
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {corrige ? (
            <>
              <Bouton enCours={enCours} ton="var(--candy-win)" onClick={() => envoyer("corrigee", { astuce, information })}>
                Garder la correction
              </Bouton>
              <button type="button" className="text-xs underline" onClick={() => setCorrige(false)}>
                Annuler
              </button>
            </>
          ) : (
            <>
              <Bouton enCours={enCours} ton="var(--candy-win)" onClick={() => envoyer("gardee")} actif={sort?.decision === "gardee"}>
                Garder
              </Bouton>
              <Bouton enCours={enCours} ton="var(--candy-gold)" onClick={() => setCorrige(true)} actif={sort?.decision === "corrigee"}>
                Corriger
              </Bouton>
              <Bouton enCours={enCours} ton="var(--candy-lose)" onClick={() => envoyer("ecartee")} actif={sort?.decision === "ecartee"}>
                Écarter
              </Bouton>
              {r.avis && !sort?.decision && (
                <Bouton
                  enCours={enCours}
                  ton="var(--candy-magic)"
                  onClick={() =>
                    envoyer(r.avis!.decision, r.avis!.decision === "corrigee" ? { astuce: r.avis!.astuce ?? "", information: r.avis!.information ?? "" } : null)
                  }
                >
                  Suivre l&apos;avis
                </Bouton>
              )}
              {/* La proposition de la relecture, d'un geste : recopiée dans
                  « Corriger », à garder d'un clic ou à retoucher avant. */}
              {proposition && "astuce" in proposition && (
                <Bouton
                  enCours={enCours}
                  ton="var(--candy-magic)"
                  onClick={() => {
                    setAstuce(proposition.astuce);
                    setInformation(r.information ?? "");
                    setCorrige(true);
                  }}
                >
                  Prendre la proposition
                </Bouton>
              )}
              {prendreLeVide && (
                <Bouton enCours={enCours} ton="var(--candy-magic)" onClick={() => envoyer("ecartee")}>
                  Prendre la proposition : pas d&apos;astuce
                </Bouton>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}

function Bouton({
  children,
  enCours,
  ton,
  onClick,
  actif = false,
}: {
  children: React.ReactNode;
  enCours: boolean;
  ton: string;
  onClick: () => void;
  actif?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={enCours}
      aria-pressed={actif}
      onClick={onClick}
      className="candy-btn px-4 py-2 text-xs text-[var(--candy-ink)] disabled:opacity-60"
      style={actif ? { background: ton, borderColor: "var(--foreground)" } : { background: "var(--card)", borderColor: ton, color: "var(--foreground)" }}
    >
      {enCours ? "…" : children}
    </button>
  );
}
