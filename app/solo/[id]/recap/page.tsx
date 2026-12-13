import { nomDeMatiere } from "@/lib/i18n/matieres";
import { aUnHistorique } from "@/lib/auth/demo";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { ExpliquerSignalements } from "@/components/signalement/expliquer-signalements";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition, NAV_FORWARD } from "@/lib/nav/transition";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import { listQuizThemes } from "@/lib/quiz/queries";
import { mesSignalements } from "@/lib/signalements/queries";
import { recapSeance } from "@/lib/solo/queries";

/**
 * Le bilan d'une séance.
 *
 * Il tient en trois chiffres et une liste. Pas de projecteur : la correction a
 * déjà eu lieu question par question, et rejouer la séance en grand
 * n'apprendrait rien de plus — c'est le choix qui distingue l'entraînement du
 * duel.
 */
export default async function RecapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null;

  const recap = await recapSeance(id, username);
  if (!recap) notFound();
  const [langue, t] = await Promise.all([langueDeLaRequete(), traductions()]);
  const b = t.solo.bilan;
  const [themes, signalees] = await Promise.all([
    listQuizThemes(),
    mesSignalements(username, id).then((l) => new Set(l.map((s) => s.questionId))),
  ]);
  const noms = new Map(themes.map((t) => [t.slug, nomDeMatiere(t.slug, t.name, langue)]));

  const chiffres = [
    { cle: "points", nom: b.points, valeur: recap.points, ton: "var(--candy-gold)" },
    { cle: "justes", nom: b.surTotal(recap.total), valeur: recap.justes, ton: "var(--candy-win)" },
    { cle: "serie", nom: b.meilleureSerie, valeur: recap.meilleureSerie, ton: "var(--candy-p1)" },
  ];

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
          <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
              {b.termine}
            </h1>
            <p className="text-sm text-muted-foreground">
              {libelleDesMatieres(recap.theme, (s) => noms.get(s), t)}
              {recap.moyenneMs !== null && <> · {b.enMoyenne((recap.moyenneMs / 1000).toFixed(1))}</>}
            </p>
          </div>

          <div className="mb-6 grid gap-6 sm:grid-cols-3">
            {chiffres.map((c) => (
              <div key={c.cle} className="candy-card p-7 text-center" style={{ borderColor: c.ton }}>
                <p className="text-6xl font-black tabular-nums" style={{ color: enTexte(c.ton) }}>
                  {c.valeur}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{c.nom}</p>
              </div>
            ))}
          </div>

          <div className="candy-card p-7">
            <h2 className="mb-5 text-lg font-black">{b.parQuestion}</h2>
            <ul className="divide-y divide-border">
              {recap.lignes.map((l, i) => (
                <li key={l.question.id} className="flex items-baseline gap-3 py-2.5 text-sm">
                  <span className="w-6 shrink-0 tabular-nums text-muted-foreground">{i + 1}</span>
                  <span aria-hidden="true" style={{ color: l.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                    {l.correct ? "✓" : "✗"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words">{l.question.question}</span>
                    {!l.correct && (
                      <span className="text-xs text-muted-foreground">
                        {l.choix ? b.taReponse(l.choix) : b.sansReponse}
                        {b.laBonne} <span className="font-black text-foreground">{l.question.answer}</span>
                      </span>
                    )}
                  </span>
                  {l.confidence && (
                    <span className="shrink-0 text-base" title={t.commun.certitudes[l.confidence]}>
                      {CONFIDENCE_BY_VALUE[l.confidence].emoji}
                    </span>
                  )}
                  <span className="w-10 shrink-0 text-right font-black tabular-nums">
                    {l.points >= 0 ? "+" : "−"}
                    {Math.abs(l.points)}
                  </span>
                  <span className="shrink-0 self-center">
                    <BoutonSignaler
                      questionId={l.question.id}
                      mode="solo"
                      partieId={id}
                      initialement={signalees.has(l.question.id)}
                      ou="recap"
                      compact
                    />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <ExpliquerSignalements partieId={id} />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/solo"
              transitionTypes={[NAV_FORWARD]}
              data-gamepad-default=""
              className="candy-btn px-6 py-2.5 text-sm text-[var(--candy-ink)]"
              style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
            >
              {b.autreSeance}
            </Link>
            {aUnHistorique(username) && (
              <Link href="/historique/questions?filtre=ratees" transitionTypes={[NAV_FORWARD]} className="candy-btn bg-card px-5 py-2.5 text-sm">
                {b.revoirErreurs}
              </Link>
            )}
          </div>
        </div>
      </ViewTransition>
    </>
  );
}
