"use client";

import { useEtapeDArrivee } from "@/components/arrivee/etape-d-arrivee";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { marqueDuVerdict } from "@/lib/a11y/marque-du-verdict";
import { finDuChrono, teinteDuChrono } from "@/lib/apparence";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  engagerSoloAction,
  pauseSoloAction,
  relireSeanceAction,
  reprendreSoloAction,
  repondreSoloAction,
  suivanteSoloAction,
} from "@/app/solo/actions";
import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { type DuelSound, useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";
import { texteDuChrono } from "@/lib/a11y/announce";
import { annonceDeQuestion, annonceDuVerdict } from "@/lib/a11y/annonces-de-question";
import { AnnonceVivante } from "@/components/quiz/annonce-vivante";
import { ignorerLaRepetition, useFocusDEntree } from "@/components/quiz/use-focus-d-entree";
import { useDansLaVue } from "@/components/quiz/use-dans-la-vue";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { limiteEnMs, propositionRecevable } from "@/lib/duel/chrono";
import { chiffreDuDecompte, depuisDebutDeLecture, frappeDe, lectureDe, phaseDeQuestion } from "@/lib/duel/lecture";
import { etatDeSaignee, perteSurLeScore, saigneeVue } from "@/lib/duel/saignee-ecran";
import { couchesDeSaignee, SAIGNEE_PAR_DEFAUT } from "@/lib/animations";
import { BadgeDeSaignee, SangDeLaBarre, ScoreQuiSaigne, VignetteDeSaignee } from "@/components/quiz/saignee";
import { setChronoArretable, setPartieEnCours, usePauseOuverte } from "@/lib/nav/partie";
import { NAV_BACK } from "@/lib/nav/transition";
import { readSaignee } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { ExplicationSourcee } from "@/components/quiz/explication-sourcee";
import { departDeSeance } from "@/lib/solo/depart";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import type { EtatSolo } from "@/lib/solo/queries";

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
  const t = useT();
  const [etat, setEtat] = useState(initial);
  // Le choix déjà fait revient avec la séance : une page rechargée le retrouve.
  const [monPick, setMonPick] = useState<string | null>(initial.monChoix ?? null);
  const file = useRef<Promise<void>>(Promise.resolve());

  const playFx = useEffetsDuJeu();

  // Le repère de navigation : quitter en cours demande confirmation, comme
  // pour un duel — on n'abandonne pas une séance par un clic distrait. Et la
  // confirmation dit ce que devient la séance : sans rien de déclaré, la barre
  // système annonçait « elle continue sans toi », qui n'a pas de sens ici.
  // Personne ne continue — la séance attend, et seule la question en cours,
  // si elle tourne encore, se perd (voir departDeSeance).
  const enQuestion = !etat.corrige;
  // Le tunnel d'arrivée (lib/arrivee/) : une séance ouverte est une partie commencée.
  useEtapeDArrivee("partie");
  useEtapeDArrivee("fin", etat.finie);
  useEffect(() => {
    setPartieEnCours(!etat.finie, departDeSeance(enQuestion, t));
    return () => setPartieEnCours(false);
  }, [etat.finie, enQuestion, t]);

  // La séance s'est refermée sur la dernière question : on va au bilan. Dans
  // un effet et non pendant le rendu — naviguer en plein rendu est un effet de
  // bord que React n'attend pas là, et qui se produit deux fois en mode strict.
  useEffect(() => {
    if (etat.finie) router.replace(`/solo/${etat.id}/recap`);
  }, [etat.finie, etat.id, router]);

  // La question a tourné : on oublie la proposition choisie. Ajusté pendant le
  // rendu et non dans un effet — c'est le motif que React prévoit pour dériver
  // un état d'une valeur qui change, et le seul que la configuration eslint
  // accepte.
  const questionId = etat.question?.id ?? null;
  const [derniereQuestion, setDerniereQuestion] = useState(questionId);
  if (derniereQuestion !== questionId) {
    setDerniereQuestion(questionId);
    setMonPick(etat.monChoix ?? null);
  }

  // Dans l'ordre servi : le serveur les mélange déjà, d'un tirage qu'on ne
  // refait pas chez soi (lib/quiz/ordre-servi.ts). Les remélanger ici, au
  // hasard et pendant le rendu, donnait au serveur et au navigateur deux ordres
  // différents — une erreur d'hydratation à chaque page ouverte en pleine
  // question, et un autre ordre à chaque rechargement (parcours de
  // comportement du 2 décembre 2026).
  const propositions = useMemo(() => etat.question?.choices ?? [], [etat.question?.choices]);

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


  // LE TEMPS EST UNE DURÉE SERVIE, que l'horloge partagée fait courir. L'écran
  // comparait une date du serveur à l'horloge du navigateur — calculée dès le
  // rendu serveur, d'où une hydratation fausse : une pendule en avance d'une
  // minute rendait chaque question « hors délai » dès son arrivée. Elle
  // ralentit une fois la question corrigée : plus rien n'en dépend.
  const servi = etat.questionElapsedMs;
  // En pause, l'horloge s'arrête : le serveur sert un temps figé, et la
  // reprise le relance d'où il était (pauseSolo).
  const ecoule = useHorlogePartagee(servi, etat.currentIndex, etat.enPause ? null : etat.corrige ? 1_000 : 100);
  // Le décompte n'a lieu que sur la première question, comme en duel.
  // Le temps de lecture suit la longueur de l'énoncé, comme en duel : c'est la
  // même fonction, et c'est elle qui date le départ côté serveur.
  // À la vitesse de lecture de la séance (lib/solo/rythme.ts) : c'est elle
  // qui a daté le départ côté serveur.
  const lectureMs = lectureDe(etat.question?.question ?? "", etat.lecture);
  const phase = phaseDeQuestion(ecoule, etat.currentIndex === 0, lectureMs);
  const decompte = chiffreDuDecompte(ecoule, etat.currentIndex === 0, lectureMs);
  const limitMs = limiteEnMs(etat.timerSeconds);
  // Une séance sans limite n'a ni barre, ni décompte, ni saignée : la question attend.
  const sansLimite = !Number.isFinite(limitMs);
  const tempsEcoule = ecoule >= limitMs;
  const restant = Math.max(0, Math.ceil((limitMs - Math.max(0, ecoule)) / 1000));
  const part = Math.min(1, Math.max(0, 1 - ecoule / limitMs));
  const corrige = etat.corrige;
  /*
   * Passé le chrono, la question reste ouverte et la saignée court — la règle
   * du duel, que l'entraînement contredisait. Les propositions se
   * verrouillaient au chrono : qui n'avait rien choisi à temps restait devant
   * un écran figé, sans rien à cliquer et rien pour le fermer, puisqu'il n'y
   * a pas d'arbitre ici. Elles restent maintenant cliquables jusqu'au bout de
   * la grâce, et la question se corrige ensuite d'elle-même.
   */
  const horsGrace = servi !== null && !propositionRecevable(ecoule, limitMs);
  /*
   * LA SAIGNÉE, MONTRÉE QUI COULE — et ici le score est à l'écran : par
   * défaut, les points s'en envolent pièce par pièce (lib/animations.ts).
   */
  const choixDeSaignee = useReglage(readSaignee, SAIGNEE_PAR_DEFAUT);
  const couches = couchesDeSaignee(choixDeSaignee, true);
  /*
   * TOUT CE QUI S'AFFICHE PASSE PAR saigneeVue. `etatDeSaignee` ne connaît que
   * le temps, donc son cumul est la saignée brute ; le compteur de points
   * plafonnait déjà, le badge et la phrase non. À zéro point, le même écran
   * montrait « 0 pts » et « −30 ». Signalé par Pierre le 13 novembre 2026.
   */
  const saigneeVisible = saigneeVue(
    tempsEcoule && !corrige && !horsGrace ? etatDeSaignee(ecoule - limitMs) : null,
    etat.points,
  );
  /*
   * CE QU'ON ANNONCE EST CE QU'ON PRENDRA. La phrase chiffrait `saigneePour`
   * brut, sans le plafond du score : à la deuxième question, score à zéro,
   * elle disait « −30 pts » — un nombre que la correction n'aurait jamais
   * retenu. Le compteur, lui, passait déjà par perteSurLeScore ; les deux
   * disaient donc des choses différentes sur le même écran.
   */
  const saignee = perteSurLeScore(etat.points, saigneeVisible).perte;
  const verrouille = corrige !== null || horsGrace || phase !== "reponse";

  // La grâce écoulée, le serveur rend le corrigé de lui-même : on va le
  // chercher. Une fois par seconde tant qu'il ne vient pas — l'horloge de ce
  // navigateur peut devancer la sienne de quelques centaines de millisecondes.
  const relire = useRef(false);
  useEffect(() => {
    if (!horsGrace || corrige) return;
    const id = setInterval(() => {
      if (relire.current) return;
      relire.current = true;
      void agir(() => relireSeanceAction(etat.id)).finally(() => {
        relire.current = false;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [horsGrace, corrige, agir, etat.id]);

  /*
   * LA PAUSE ARRÊTE LE CHRONO — ici seulement : personne n'est en face, et
   * le mode se dit « à ton rythme ». Le menu de pause vit à la racine ; il
   * déclare son ouverture, et cet écran déclare en retour qu'il arrêtera son
   * chrono, pour que le menu le dise. Le serveur fige le temps, et repousse le
   * départ de la question à la reprise (pauseSolo, reprendreSolo).
   *
   * Une séance restée en pause — un rechargement, menu ouvert — reprend à
   * l'arrivée : le menu n'est plus là pour la tenir.
   */
  const pauseOuverte = usePauseOuverte();
  const arretable = !etat.finie && !corrige && !horsGrace && servi !== null;
  useEffect(() => {
    setChronoArretable(arretable);
    return () => setChronoArretable(false);
  }, [arretable]);
  const veutLaPause = arretable && pauseOuverte;
  useEffect(() => {
    if (veutLaPause === etat.enPause) return;
    void agir(() => (veutLaPause ? pauseSoloAction(etat.id) : reprendreSoloAction(etat.id)));
  }, [veutLaPause, etat.enPause, agir, etat.id]);

  /*
   * Au clavier, le focus suit les étapes de la question comme le curseur de
   * la manette : sur les propositions quand elles arrivent, sur la
   * certitude quand on a choisi (voir lib/a11y/focus-d-entree.ts).
   */
  useFocusDEntree(corrige || horsGrace ? null : monPick !== null ? "certitude" : phase === "reponse" ? "propositions" : null, `${questionId}`);
  // Et à la souris, sur un écran bas ou zoomé : ce qu'il faut atteindre vient dans la vue.
  useDansLaVue(corrige || horsGrace ? null : monPick !== null ? "certitude" : phase === "reponse" ? "propositions" : null, `${questionId}`);

  // Le temps que la redirection se fasse : rien à montrer d'une séance close.
  if (etat.finie) return null;

  return (
    /* En haut, comme la salle de duel — voir le commentaire là-bas. */
    <div className="mx-auto w-full max-w-4xl px-10 pb-12 pt-[max(5vh,4.5rem)]">
      {decompte > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <span
            key={decompte}
            className="ui-arrivee candy-word text-[10rem] leading-none"
            style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}
          >
            {decompte}
          </span>
        </div>
      )}
      <TimeAnnouncer actif={!sansLimite && !corrige && phase === "reponse"} secondsLeft={restant} saignee />
      {/*
       * Une seule région pour la question et son verdict : ils se succèdent,
       * et deux régions polies parleraient l'une sur l'autre. Le verdict
       * paraissait sans être annoncé — on validait sa certitude, et l'on
       * n'entendait plus rien (voir lib/a11y/annonces-de-question.ts).
       */}
      <AnnonceVivante
        texte={
          corrige
            ? annonceDuVerdict(
                {
                  correct: corrige.correct,
                  horsDelai: !!corrige.horsDelai,
                  gagne: corrige.points - corrige.saignee,
                  bonneReponse: corrige.bonneReponse,
                },
                t,
              )
            : etat.question
              ? annonceDeQuestion(
                  {
                    phase,
                    numero: etat.currentIndex + 1,
                    total: etat.total,
                    enonce: etat.question.question,
                    propositions: propositions.length ? propositions : null,
                  },
                  t,
                )
              : ""
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-2.5">
          <span>{t.solo.jeu.question(etat.currentIndex + 1, etat.total)}</span>
          {etat.question && phase !== "decompte" && (
            <BoutonSignaler questionId={etat.question.id} mode="solo" partieId={etat.id} />
          )}
        </span>
        <span className="flex items-center gap-3">
          <span>
            <span className="font-black text-foreground">{etat.justes}</span> {t.solo.jeu.justes(etat.justes)}
          </span>
          {couches.pieces ? (
            <ScoreQuiSaigne points={etat.points} etat={saigneeVisible} />
          ) : (
            <span>
              <span className="font-black" style={{ color: "var(--candy-gold)" }}>
                {etat.points}
              </span>{" "}
              {t.commun.pts}
            </span>
          )}
          {saigneeVisible && couches.badge && <BadgeDeSaignee etat={saigneeVisible} />}
        </span>
      </div>

      {saigneeVisible && couches.vignette && <VignetteDeSaignee etat={saigneeVisible} />}
      {/* La barre s'arrête à la correction : le temps ne décide plus de rien. */}
      {sansLimite ? (
        <p className="mb-4 text-center text-sm font-bold text-muted-foreground">{t.solo.jeu.sansLimite}</p>
      ) : (
      <div className="relative mb-4">
        <div
          role="progressbar"
          aria-label={t.commun.tempsRestant}
          aria-valuemin={0}
          aria-valuemax={etat.timerSeconds}
          aria-valuenow={restant}
          // Sans lui, le lecteur d'écran lisait le nombre nu — « 0 » pendant
          // toute la saignée, sur une question toujours ouverte.
          aria-valuetext={texteDuChrono(restant, { saignee: true, engage: corrige !== null }, t)}
          className="h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
          style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
        >
          <div
            className={`h-full rounded-full transition-all duration-200 ease-linear ${finDuChrono(part) && !corrige ? "duel-pulse" : ""}`}
            data-chrono-fin={finDuChrono(part) && !corrige ? "" : undefined}
            style={{
              width: `${(corrige ? 1 : part) * 100}%`,
              backgroundColor: corrige ? "var(--candy-win)" : teinteDuChrono(part),
              opacity: corrige ? 0.45 : 1,
            }}
          />
        </div>
        {saigneeVisible && couches.barre && <SangDeLaBarre etat={saigneeVisible} />}
      </div>
      )}

      {etat.question && phase !== "decompte" && (
        <div key={etat.question.id} className="duel-rise">
          <div className="ui-arrivee candy-card mb-5 px-8 py-7 [@media(max-height:480px)]:mb-3 [@media(max-height:480px)]:py-4">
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
              fenetreMs={frappeDe(etat.question.question, etat.lecture)}
              // En pause, l'énoncé s'arrête avec le chrono : la frappe
              // n'extrapole plus, elle s'en tient au temps servi.
              imposee={etat.enPause}
              className={`break-words font-extrabold leading-snug ${tailleDEnonce(etat.question.question)}`}
            />
          </div>

          {phase !== "reponse" ? (
            <p className="py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
              {t.quiz.lectureDeLaQuestion}
            </p>
          ) : (
            <div data-dans-la-vue="propositions" className="mb-5 grid gap-3 sm:grid-cols-2">
              {propositions.map((choix, i) => {
                const choisi = choix === monPick;
                // Après correction, la bonne réponse se montre en vert et le
                // mauvais choix en rouge : c'est là que ça s'apprend.
                const bonne = corrige?.bonneReponse === choix;
                // La proposition ENGAGÉE, et non la dernière cliquée : hors
                // délai, un choix jamais validé n'a pas été compté.
                const mauvais = corrige != null && corrige.choix === choix && !corrige.correct;
                return (
                  <button
                    key={choix}
                    type="button"
                    disabled={verrouille}
                    data-testid="proposition"
                  onKeyDown={ignorerLaRepetition}
                    data-gamepad-default={i === 0 && !monPick ? "" : undefined}
                    onClick={() => {
                      setMonPick(choix);
                      void agir(
                        () =>
                          repondreSoloAction(
                            etat.id,
                            etat.question!.id,
                            choix,
                            servi !== null ? ecoule : 0,
                          ),
                        "pick",
                      );
                    }}
                    className={`ui-arrivee candy-btn block w-full break-words px-6 py-5 text-left disabled:cursor-default [@media(max-height:480px)]:py-3 ${tailleDeProposition(choix)} ${
                      bonne || mauvais || choisi ? "text-[var(--candy-ink)]" : verrouille ? "bg-card/40 opacity-50" : "bg-card"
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
                    {(bonne || mauvais) && (
                      <span aria-hidden="true" className="mr-2 font-black">
                        {marqueDuVerdict(bonne)}
                      </span>
                    )}
                    {choix}
                  </button>
                );
              })}
            </div>
          )}

          {monPick !== null && !corrige && !horsGrace && (
            <div data-dans-la-vue="certitude" className="ui-arrivee candy-panel mb-4 p-4">
              <p className="mb-1 text-sm font-medium">
                {tempsEcoule ? t.solo.jeu.tempsPasse : t.solo.jeu.changerDAvis}
              </p>
              {/* La saignée chiffrée pendant qu'elle court, comme en duel :
                  découverte à la correction, elle arrivait trop tard pour en
                  faire quoi que ce soit. */}
              <p
                className={`mb-3 text-xs ${tempsEcoule ? "font-black" : "text-muted-foreground"}`}
                style={tempsEcoule ? { color: "var(--candy-lose-texte)" } : undefined}
              >
                {tempsEcoule ? t.quiz.chaqueSecondeCoute(saignee) : t.solo.jeu.confiance}
              </p>
              {/* Texte agrandi : les colonnes s'élargissent avec lui — à 200 %, « Moyen » se coupait en deux sur trois colonnes. */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 [html[data-taille-texte]_&]:grid-cols-[repeat(auto-fit,minmax(calc(4rem*var(--echelle-texte)),1fr))]">
                {CONFIDENCE_OPTIONS.map((opt, i) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid="certitude"
                  onKeyDown={ignorerLaRepetition}
                    data-gamepad-default={i === 0 ? "" : undefined}
                    onClick={() =>
                      void agir(
                        () =>
                          engagerSoloAction(
                            etat.id,
                            etat.question!.id,
                            opt.value as Confidence,
                            servi !== null ? ecoule : 0,
                          ),
                        "commit",
                      )
                    }
                    onPointerEnter={() => playFx("option", 0.5)}
                    style={{ animationDelay: `${i * 80}ms` }}
                    className="ui-arrivee candy-btn flex flex-col items-center gap-1.5 bg-card px-1.5 py-4"
                  >
                    <span className="text-3xl leading-none">{opt.emoji}</span>
                    <span className="text-center text-[calc(0.7rem*var(--echelle-texte,1))] font-extrabold leading-tight sm:text-xs">
                      {t.commun.certitudes[opt.value]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tempsEcoule && monPick === null && !corrige && (
            <p className="mb-4 text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
              {horsGrace ? t.solo.jeu.referme : t.quiz.tempsEcouleOuverte(saignee)}
            </p>
          )}

          {corrige && <Corrige corrige={corrige} etat={etat} agir={agir} />}
        </div>
      )}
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
  const t = useT();
  const gagne = corrige.points - corrige.saignee;
  const dernier = etat.currentIndex + 1 >= etat.total;

  /*
   * LE FOCUS NE TOMBE PLUS SUR <body>. On valide sa certitude sur une tuile
   * que la correction démonte aussitôt : le focus retombait au début du
   * document, et le clavier devait retraverser l'écran pour avancer.
   *
   * Sur le bouton suivant, et non sur le verdict : la manette ne reprend la
   * main que lorsque le focus est perdu, et un verdict focalisé l'aurait
   * laissée sur un texte où A ne fait rien. Ce bouton est sa cible d'entrée
   * (`data-gamepad-default`) : clavier et manette arrivent au même endroit.
   * Le verdict, lui, se dit dans la région vivante de l'écran.
   *
   * Seulement si le focus est perdu : on ne l'arrache pas à qui l'a posé
   * ailleurs entre-temps.
   */
  const suivant = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const ici = document.activeElement;
    if (!ici || ici === document.body) suivant.current?.focus();
  }, []);

  return (
    <div className="ui-arrivee candy-card p-6">
      <div className="mb-4 flex flex-wrap items-baseline gap-3">
        <p
          className="candy-title text-3xl"
          style={{ color: corrige.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}
        >
          {corrige.correct ? t.quiz.verdict.juste : corrige.horsDelai ? t.quiz.verdict.tropTard : t.quiz.verdict.rate}
        </p>
        <p className="text-lg font-black tabular-nums" style={{ color: "var(--candy-gold)" }}>
          {gagne >= 0 ? "+" : "−"}
          {Math.abs(gagne)} {t.commun.pts}
        </p>
        {!corrige.correct && (
          <p className="text-sm text-muted-foreground">
            {t.quiz.laBonneReponse} <span className="font-black text-foreground">{corrige.bonneReponse}</span>
          </p>
        )}
      </div>

      {corrige.astuce && (
        <div
          className="mb-3 rounded-xl border-[3px] px-4 py-3"
          style={{ borderColor: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 12%, transparent)" }}
        >
          <p className="mb-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em]" style={{ color: "var(--candy-gold)" }}>
            {t.solo.jeu.astuce}
          </p>
          <p className="text-sm leading-relaxed">
            <AstuceEnValeur texte={corrige.astuce} />
          </p>
        </div>
      )}

      {corrige.notePourMaReponse && (
        <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
          <span className="font-black text-foreground">{t.solo.jeu.pourquoiFaux}</span>
          {corrige.notePourMaReponse}
        </p>
      )}

      {corrige.explication && <ExplicationSourcee texte={corrige.explication} max={400} />}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          ref={suivant}
          type="button"
          data-gamepad-default=""
          // Entrée tenue sur la tuile de certitude se répétait ici, sur un
          // bouton que le focus venait d'atteindre, et passait le verdict
          // avant qu'on l'ait entendu.
          onKeyDown={ignorerLaRepetition}
          onClick={() => void agir(() => suivanteSoloAction(etat.id, etat.currentIndex), "next")}
          className="candy-btn px-6 py-2.5 text-sm text-[var(--candy-ink)]"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          {dernier ? t.solo.jeu.voirLeBilan : t.solo.jeu.suivante}
        </button>
        {/* LA PAUSE, ET NON PLUS « ARRÊTER LÀ ». Le lien menait au bilan
            sans refermer la séance : il annonçait « Séance terminée », montrait
            la bonne réponse des questions pas encore jouées, et la liste de
            l'Entraînement la proposait pourtant « à reprendre ». Elle s'arrête
            désormais entre deux questions — rien ne court — et revient à
            l'Entraînement, d'où elle se reprend à la question suivante. Pas
            sur la dernière : « Voir le bilan » la termine déjà. */}
        {!dernier && (
          <Link
            href="/solo"
            transitionTypes={[NAV_BACK]}
            title={t.solo.jeu.pauseTitre}
            className="candy-btn flex items-center gap-2 bg-card px-5 py-2.5 text-sm"
          >
            <span aria-hidden="true">⏸</span> {t.solo.jeu.pause}
          </Link>
        )}
      </div>
    </div>
  );
}
