"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rejouerQuestionsAction } from "@/app/solo/actions";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { readRythmeSolo } from "@/lib/settings";
import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { AvisDEchec } from "@/components/ui/avis-d-echec";
import type { RefusDeCreation } from "@/lib/solo/echec-de-creation";
import { ExplicationSourcee } from "@/components/quiz/explication-sourcee";
import { DateLocale } from "@/components/ui/date-locale";
import type { QuestionRencontree } from "@/lib/duel/history";
import { erreurAssuree as assuree, FILTRES_DES_QUESTIONS, type FiltreDesQuestions, gardeDuFiltre as garde } from "@/lib/duel/filtres-des-questions";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";

/** Sans casse ni accents : « eclair » trouve « Éclair ». */
const plat = (texte: string) =>
  texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Les questions rencontrées, pour les apprendre — l'onglet Questions de
 * l'Historique.
 *
 * Pierre, le 1er novembre 2026 : « une liste des questions rencontrées, avec
 * les infos, la description et les astuces mnémotechniques, afin de faciliter
 * l'apprentissage ». Mes erreurs en était déjà la moitié ; elle devient un
 * filtre de cette liste plutôt qu'un onglet de plus. Chaque carte porte la
 * bonne réponse, ma dernière réponse, l'astuce d'abord — c'est elle qui fait
 * retenir —, puis l'explication.
 */
export function QuestionsRencontrees({ questions, filtreInitial = "toutes" }: { questions: QuestionRencontree[]; filtreInitial?: FiltreDesQuestions }) {
  const t = useT();
  const c = t.collection.questions;
  const [filtre, setFiltre] = useState<FiltreDesQuestions>(filtreInitial);
  const [recherche, setRecherche] = useState("");
  const cherche = plat(recherche.trim());
  const visibles = questions.filter(
    (q) => garde(q, filtre) && (!cherche || plat(`${q.question} ${q.answer} ${q.documentTitle}`).includes(cherche)),
  );
  const compteDe = (id: FiltreDesQuestions) => questions.filter((q) => garde(q, id)).length;

  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [refus, setRefus] = useState<RefusDeCreation | null>(null);
  // Ce que la liste montre, c'est ce qu'on rejoue : se rappeler, plutôt que relire.
  const rejouer = () =>
    demarrer(async () => {
      // Au rythme choisi pour l'Entraînement, que l'appareil retient.
      const r = await rejouerQuestionsAction(
        visibles.map((q) => q.questionId),
        readRythmeSolo(),
      );
      if ("refus" in r) return setRefus(r.refus);
      setRefus(null);
      router.push(`/solo/${r.id}`);
    });

  if (questions.length === 0) {
    return (
      <p className="candy-panel px-6 py-8 text-center text-sm text-muted-foreground">
        {c.vide}
      </p>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {FILTRES_DES_QUESTIONS.map((f) => {
          const actif = f.id === filtre;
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
              {c.filtres[f.id]} <span className="ml-1 text-xs opacity-70">{compteDe(f.id)}</span>
            </button>
          );
        })}
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder={c.chercherPlaceholder}
          aria-label={c.chercher}
          className="h-11 min-w-0 flex-1 basis-56 rounded-2xl border-[3px] border-border bg-card px-4 text-sm font-bold outline-none focus:border-[var(--candy-gold)]"
        />
        {visibles.length > 0 && (
          <button
            type="button"
            onClick={rejouer}
            disabled={enCours}
            className="candy-btn px-5 py-2 text-sm text-[var(--candy-ink)] disabled:opacity-60"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {enCours ? c.onPrepare : c.rejouer(visibles.length)}
          </button>
        )}
        <AvisDEchec texte={refus && t.solo.creer.refus[refus]} className="basis-full text-xs" />
      </div>

      <ul className="flex flex-col gap-4">
        {visibles.map((q) => {
          const rattrapee = q.ratees > 0 && q.derniere.correct;
          const erreur = q.derniereErreur;
          return (
            <li key={q.questionId} data-question-rencontree={q.derniere.correct ? "juste" : "fausse"} className="candy-card p-6">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="flex-1 text-lg font-black leading-snug">{q.question}</p>
                {q.ratees > 1 && (
                  <span className="shrink-0 text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
                    {c.ratee(q.ratees)}
                  </span>
                )}
                {/* Avec quelle assurance on s'est trompé : « au hasard » et
                    « les yeux fermés » ne demandent pas le même travail. */}
                {erreur?.confidence && (
                  <span
                    className="shrink-0 text-xs font-bold"
                    style={{ color: assuree(q) ? "var(--candy-gold)" : "var(--muted-foreground)" }}
                    title={assuree(q) ? c.assureeIndice : undefined}
                  >
                    {CONFIDENCE_BY_VALUE[erreur.confidence].emoji} {t.commun.certitudes[erreur.confidence]}
                  </span>
                )}
                {rattrapee && (
                  <span className="shrink-0 text-xs font-black" style={{ color: "var(--candy-win-texte)" }}>
                    {c.rattrapee}
                  </span>
                )}
              </div>

              <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <span>
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">{c.laBonne}</span>
                  <br />
                  <span className="font-bold" style={{ color: "var(--candy-win-texte)" }}>
                    {c.citer(q.answer)}
                  </span>
                </span>
                <span>
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">{c.taDerniereReponse}</span>
                  <br />
                  <span className="font-bold" style={{ color: q.derniere.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                    {q.derniere.choice ? c.citer(q.derniere.choice) : "—"} {q.derniere.correct ? "✓" : "✗"}
                  </span>
                </span>
                {erreur && q.derniere.correct && erreur.choice && (
                  <span>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">{c.tonErreurDAvant}</span>
                    <br />
                    <span className="font-bold" style={{ color: "var(--candy-lose-texte)" }}>
                      {c.citer(erreur.choice)}
                    </span>
                  </span>
                )}
              </div>

              {/* L'astuce avant l'explication : l'une fait retenir, l'autre fait comprendre. */}
              {q.mnemonic && (
                <p
                  className="mb-3 rounded-2xl border-[3px] px-5 py-4 text-base font-bold"
                  style={{ borderColor: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 10%, transparent)" }}
                >
                  <span className="mr-2" aria-hidden="true">
                    💡
                  </span>
                  <AstuceEnValeur texte={q.mnemonic} />
                </p>
              )}
              {erreur?.note && (
                <p className="mb-2 text-sm text-muted-foreground">
                  <span className="font-bold">{c.pourquoiFaux(erreur.choice ?? "")}</span> {erreur.note}
                </p>
              )}
              {q.explanation && <ExplicationSourcee texte={q.explanation} />}

              <p className="mt-4 text-xs text-muted-foreground">
                {q.documentTitle} · {c.vue(q.vues)}
                {c.ratees(q.ratees)} · {c.derniereFois}{" "}
                <DateLocale ms={q.derniere.quand.getTime()} options={{ day: "numeric", month: "long" }} />
              </p>
            </li>
          );
        })}
      </ul>

      {visibles.length === 0 && (
        <p className="candy-panel px-6 py-8 text-center text-sm text-muted-foreground">
          {cherche ? c.aucuneCorrespondance : c.rienDansCeFiltre}
        </p>
      )}
    </>
  );
}
