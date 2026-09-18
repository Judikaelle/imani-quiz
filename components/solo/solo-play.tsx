"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  abandonnerSoloAction,
  engagerSoloAction,
  repondreSoloAction,
  suivanteSoloAction,
} from "@/app/solo/actions";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { type DuelSound, useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";
import { chiffreDuDecompte, depuisDebutDeLecture, lectureDe, phaseDeQuestion } from "@/lib/duel/lecture";
import { setPartieEnCours } from "@/lib/nav/partie";
import { NAV_FORWARD } from "@/lib/nav/transition";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { explicationCourte } from "@/lib/quiz/explication";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import type { EtatSolo } from "@/lib/solo/queries";
import { shuffled } from "@/lib/quiz/queries";

/**
 * Une séance d'entraînement.
 *
 * Pas de sondage : il n'y a personne à attendre. L'état revient de chaque
 * geste — répondre, engager, passer — et c'est tout ce dont l'écran a besoin.
 * C'est l'écart le plus visible avec la salle de duel, qui interroge le
 * serveur une fois par seconde parce qu'un second joueur peut agir sans nous.
 *
 * La correction arrive dès la certitude engagée : bonne réponse, pourquoi la
 * tienne était fausse, et l'astuce mnémotechnique. C'est l'objet du mode —
 * en duel, tout cela attend le projecteur.
 */
export function SoloPlay({ etat: initial }: { etat: EtatSolo }) {
  const router = useRouter();
  const [etat, setEtat] = useState(initial);
  const [monPick, setMonPick] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const file = useRef<Promise<void>>(Promise.resolve());

  const playFx = useEffetsDuJeu();

  // Le repère de navigation : quitter en cours demande confirmation, comme
  // pour un duel — on n'abandonne pas une séance par un clic distrait.
  useEffect(() => {
    setPartieEnCours(!etat.finie);
    return () => setPartieEnCours(false);
  }, [etat.finie]);

  // La séance s'est refermée sur la dernière question : on va au bilan. Dans
  // un effet et non pendant le rendu — naviguer en plein rendu est un effet de
  // bord que React n'attend pas là, et qui se produit deux fois en mode strict.
  useEffect(() => {
    if (etat.finie) router.replace(`/solo/${etat.id}/recap`);
  }, [etat.finie, etat.id, router]);

  // L'horloge locale, pour la barre de temps et la frappe de l'énoncé. Elle
  // s'arrête dès que la question est corrigée : plus rien n'en dépend.
  useEffect(() => {
    if (etat.corrige) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [etat.corrige]);

  // La question a tourné : on oublie la proposition choisie. Ajusté pendant le
  // rendu et non dans un effet — c'est le motif que React prévoit pour dériver
  // un état d'une valeur qui change, et le seul que la configuration eslint
  // accepte.
  const questionId = etat.question?.id ?? null;
  const [derniereQuestion, setDerniereQuestion] = useState(questionId);
  if (derniereQuestion !== questionId) {
    setDerniereQuestion(questionId);
    setMonPick(null);
  }

  // Mélangées par question : l'ordre du corpus place souvent la bonne réponse
  // en tête, et une séance entière la donnerait au premier bouton.
  const propositions = useMemo(
    () => (etat.question?.choices ? shuffled(etat.question.choices) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remélanger sur la question, pas sur chaque rendu
    [questionId],
  );

  /**
   * Les gestes s'enchaînent, ils ne se bousculent pas.
   *
   * Un simple verrou « une action à la fois » jetait la suivante : cliquer une
   * proposition puis sa certitude dans la foulée — ce que fait tout joueur
   * pressé, et toute manette — perdait la seconde. Elles sont donc mises à la
   * queue leu leu : chacune attend la précédente, aucune n'est perdue.
   */
  const agir = useCallback(
    (geste: () => Promise<EtatSolo | null>, son?: DuelSound) => {
      if (son) playFx(son);
      file.current = file.current
        .then(async () => {
          const suite = await geste();
          if (suite) setEtat(suite);
        })
        // Une action qui échoue ne doit pas bloquer la file pour toujours ;
        // le rapporteur d'erreurs global, lui, l'aura vue passer.
        .catch(() => {});
      return file.current;
    },
    [playFx],
  );


  const depart = etat.questionStartedAtMs;
  const ecoule = depart ? now - depart : 0;
  // Le décompte n'a lieu que sur la première question, comme en duel.
  // Le temps de lecture suit la longueur de l'énoncé, comme en duel : c'est la
  // même fonction, et c'est elle qui date le départ côté serveur.
  const lectureMs = lectureDe(etat.question?.question ?? "");
  const phase = phaseDeQuestion(ecoule, etat.currentIndex === 0, lectureMs);
  const decompte = chiffreDuDecompte(ecoule, etat.currentIndex === 0, lectureMs);
  const limitMs = etat.timerSeconds * 1000;
  const tempsEcoule = ecoule >= limitMs;
  const restant = Math.max(0, Math.ceil((limitMs - Math.max(0, ecoule)) / 1000));
  const part = Math.min(1, Math.max(0, 1 - ecoule / limitMs));
  const corrige = etat.corrige;
  const verrouille = corrige !== null || tempsEcoule || phase !== "reponse";

  // Le temps que la redirection se fasse : rien à montrer d'une séance close.
  if (etat.finie) return null;

  return (
    /* Centré comme la salle de duel — voir le commentaire là-bas pour le
       choix de `my-auto` plutôt que `justify-center`. */
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-10 pb-12 pt-[max(5vh,4.5rem)]">
      <div className="my-auto w-full">
      {decompte > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <span
            key={decompte}
            className="duel-boing candy-word text-[10rem] leading-none"
            style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}
          >
            {decompte}
          </span>
        </div>
      )}
      {!corrige && phase === "reponse" && <TimeAnnouncer secondsLeft={restant} />}

      <div className="mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span>
          Question {etat.currentIndex + 1}/{etat.total}
        </span>
        <span className="flex items-center gap-3">
          <span>
            <span className="font-black text-foreground">{etat.justes}</span> juste
            {etat.justes > 1 ? "s" : ""}
          </span>
          <span>
            <span className="font-black" style={{ color: "var(--candy-gold)" }}>
              {etat.points}
            </span>{" "}
            pts
          </span>
        </span>
        <button type="button" onClick={() => abandonnerSoloAction(etat.id)} className="text-xs underline">
          Arrêter
        </button>
      </div>

      {/* La barre s'arrête à la correction : le temps ne décide plus de rien. */}
      <div
        role="progressbar"
        aria-label="Temps restant"
        aria-valuemin={0}
        aria-valuemax={etat.timerSeconds}
        aria-valuenow={restant}
        className="mb-4 h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
        style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
      >
        <div
          className={`h-full rounded-full transition-all duration-200 ease-linear ${part < 0.25 && !corrige ? "duel-pulse" : ""}`}
          style={{
            width: `${(corrige ? 1 : part) * 100}%`,
            background: corrige ? "var(--candy-win)" : part < 0.25 ? "var(--candy-lose)" : "var(--candy-p1)",
            opacity: corrige ? 0.45 : 1,
          }}
        />
      </div>

      {etat.question && phase !== "decompte" && (
        <div key={etat.question.id} className="duel-rise">
          <div className="duel-drop candy-card mb-5 px-8 py-7">
            {etat.question.image && (
              // eslint-disable-next-line @next/next/no-img-element -- illustration distante (Wikimedia), pas un asset local optimisable
              <img
                src={etat.question.image}
                alt=""
                className="mb-3 max-h-48 w-auto rounded-xl border-[3px] border-foreground/15 object-contain"
              />
            )}
            <MachineAEcrire
              texte={etat.question.question}
              depuisMs={phase === "reponse" ? Number.MAX_SAFE_INTEGER : depuisDebutDeLecture(ecoule, lectureMs)}
              className={`break-words font-extrabold leading-snug ${tailleDEnonce(etat.question.question)}`}
            />
          </div>

          {phase !== "reponse" ? (
            <p className="py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
              Lecture de la question…
            </p>
          ) : (
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              {propositions.map((choix, i) => {
                const choisi = choix === monPick;
                // Après correction, la bonne réponse se montre en vert et le
                // mauvais choix en rouge : c'est là que ça s'apprend.
                const bonne = corrige?.bonneReponse === choix;
                const mauvais = corrige != null && choisi && !corrige.correct;
                return (
                  <button
                    key={choix}
                    type="button"
                    disabled={verrouille}
                    data-testid="proposition"
                    data-gamepad-default={i === 0 && !monPick ? "" : undefined}
                    onClick={() => {
                      setMonPick(choix);
                      void agir(
                        () =>
                          repondreSoloAction(
                            etat.id,
                            etat.question!.id,
                            choix,
                            depart ? Date.now() - depart : 0,
                          ),
                        "pick",
                      );
                    }}
                    className={`duel-drop candy-btn block w-full break-words px-6 py-5 text-left disabled:cursor-default ${tailleDeProposition(choix)} ${
                      bonne || mauvais || choisi ? "text-white" : verrouille ? "bg-card/40 opacity-50" : "bg-card"
                    }`}
                    style={{
                      animationDelay: `${i * 70}ms`,
                      ...(bonne
                        ? { background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }
                        : mauvais
                          ? { background: "var(--candy-lose)", borderColor: "var(--candy-lose)" }
                          : choisi
                            ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }
                            : {}),
                    }}
                  >
                    {choix}
                  </button>
                );
              })}
            </div>
          )}

          {monPick !== null && !corrige && (
            <div className="duel-drop candy-panel mb-4 p-4">
              <p className="mb-1 text-sm font-medium">
                {tempsEcoule ? "Le temps imparti est passé." : "Tu peux encore changer d'avis."}
              </p>
              <p className="mb-3 text-xs text-muted-foreground">
                Quelle confiance donnes-tu à ta réponse ? C’est ce choix qui la valide — et qui déclenche la
                correction.
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {CONFIDENCE_OPTIONS.map((opt, i) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid="certitude"
                    data-gamepad-default={i === 0 ? "" : undefined}
                    onClick={() =>
                      void agir(
                        () =>
                          engagerSoloAction(
                            etat.id,
                            etat.question!.id,
                            opt.value as Confidence,
                            depart ? Date.now() - depart : 0,
                          ),
                        "commit",
                      )
                    }
                    onPointerEnter={() => playFx("option", 0.5)}
                    style={{ animationDelay: `${i * 80}ms` }}
                    className="duel-boing candy-btn flex flex-col items-center gap-1.5 bg-card px-1.5 py-4"
                  >
                    <span className="text-3xl leading-none">{opt.emoji}</span>
                    <span className="text-center text-[0.7rem] font-extrabold leading-tight sm:text-xs">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {corrige && <Corrige corrige={corrige} etat={etat} agir={agir} />}
        </div>
      )}
      </div>
    </div>
  );
}

/**
 * La correction, tout de suite après l'engagement.
 *
 * L'astuce d'abord, en doré : c'est elle qui fait retenir, et la mettre après
 * l'explication revenait à la faire lire en dernier, quand l'attention est
 * déjà partie. Puis pourquoi la réponse choisie était fausse, puis
 * l'explication — la même hiérarchie que l'écran « Mes erreurs ».
 */
function Corrige({
  corrige,
  etat,
  agir,
}: {
  corrige: NonNullable<EtatSolo["corrige"]>;
  etat: EtatSolo;
  agir: (geste: () => Promise<EtatSolo | null>, son?: DuelSound) => Promise<void>;
}) {
  const gagne = corrige.points - corrige.saignee;
  const dernier = etat.currentIndex + 1 >= etat.total;

  return (
    <div className="duel-drop candy-card p-6">
      <div className="mb-4 flex flex-wrap items-baseline gap-3">
        <p
          className="candy-title text-3xl"
          style={{ color: corrige.correct ? "var(--candy-win)" : "var(--candy-lose)" }}
        >
          {corrige.correct ? "Juste" : "Raté"}
        </p>
        <p className="text-lg font-black tabular-nums" style={{ color: "var(--candy-gold)" }}>
          {gagne >= 0 ? "+" : "−"}
          {Math.abs(gagne)} pts
        </p>
        {!corrige.correct && (
          <p className="text-sm text-muted-foreground">
            La bonne réponse : <span className="font-black text-foreground">{corrige.bonneReponse}</span>
          </p>
        )}
      </div>

      {corrige.astuce && (
        <div
          className="mb-3 rounded-xl border-[3px] px-4 py-3"
          style={{ borderColor: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 12%, transparent)" }}
        >
          <p className="mb-1 text-[0.65rem] font-black uppercase tracking-[0.2em]" style={{ color: "var(--candy-gold)" }}>
            Pour t&apos;en souvenir
          </p>
          <p className="text-sm leading-relaxed">{corrige.astuce}</p>
        </div>
      )}

      {corrige.notePourMaReponse && (
        <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
          <span className="font-black text-foreground">Pourquoi c&apos;était faux : </span>
          {corrige.notePourMaReponse}
        </p>
      )}

      {corrige.explication && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          <ExplicationSaillante texte={explicationCourte(corrige.explication, 400)} />
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-gamepad-default=""
          onClick={() => void agir(() => suivanteSoloAction(etat.id), "next")}
          className="candy-btn px-6 py-2.5 text-sm text-white"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          {dernier ? "Voir le bilan" : "Question suivante ›"}
        </button>
        <Link href={`/solo/${etat.id}/recap`} transitionTypes={[NAV_FORWARD]} className="text-xs underline">
          Arrêter là
        </Link>
      </div>
    </div>
  );
}
