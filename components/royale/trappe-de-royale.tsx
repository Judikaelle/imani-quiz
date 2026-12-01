"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { finDuChrono, teinteDuChrono } from "@/lib/apparence";
import { tailleDeLInfo } from "@/lib/multi/bulle-d-info";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { FigureDuJoueur } from "@/components/figure/figure";
import { JaugeDeRoyale } from "@/components/royale/jauge-de-royale";
import { cleDe, dessinDe } from "@/lib/dessins/par-question";
import { sonnerieDuDessin } from "@/lib/dessins/sons";
import { dessinateurDe } from "@/lib/dessins/toile";
import { figureDe } from "@/lib/figure/figure";
import { playerName } from "@/lib/duel/display";
import { estBot } from "@/lib/multi/bots";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import type { ResolutionDeTour } from "@/lib/multi/resolution";
import {
  type Ancre,
  ANNONCE_MS,
  capaciteDeTrappe,
  contourA,
  casesA,
  diametreDeFoule,
  enteteA,
  type EntreeDeTrappe,
  FIN_DU_REJEU_MS,
  type Foule,
  type GeometrieDeTrappe,
  maSelectionA,
  type Moment,
  motDeLaScene,
  type PlanDeTrappe,
  perteDeVieA,
  placesDeFoule,
  type Pose,
  planDeTrappe,
  poseA,
  regardA,
  secousseA,
  simulerFoule,
  SORTIE_MS,
  sueurA,
  toiA,
  torcheA,
  tuileA,
  viesA,
} from "@/lib/multi/trappe";

/**
 * La bonne réponse d'une question de royale, dite par la trappe.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ON VOIT
 * ---------------------------------------------------------------------------
 * D'après la maquette « Le Fantôme à la trappe ». L'écran est celui de la
 * question — ses colonnes, sa carte, ses propositions et leurs lettres de
 * couleur, à leur taille —, et la scène se joue dessus. Une figure sort de
 * chaque colonne et rejoue sa sélection comme elle s'est faite : en courbe et
 * en clics à la souris, en sauts de case en case à la manette — les boules à
 * anneau doré sont des manettes, la mienne est cerclée de blanc et porte
 * « toi ». Elles laissent une traînée, transpirent sur leur dernière vie,
 * regardent ce qui se passe, et se bousculent dans leur case. Puis la pilule
 * de l'annonce, parfois une feinte, et le plancher des mauvaises réponses
 * s'ouvre l'une après l'autre, deux vantaux depuis le milieu : « Clac ! ».
 * Qui s'y tenait tombe, la case reste noire avec son libellé, et le cœur se
 * vide dans la colonne. Parfois une ruée avant la dernière : « Pas ta case ! ».
 * Au vert, la bonne case s'allume, l'en-tête dit qui reste debout, le ruban
 * du bilan se colle ; puis une personne qui a eu juste s'avance au milieu,
 * l'écran s'assombrit autour d'elle, et une bulle au-dessus d'elle dit le mot
 * de la fin — l'information complémentaire, puis l'astuce.
 *
 * ---------------------------------------------------------------------------
 * COMMENT C'EST PEINT
 * ---------------------------------------------------------------------------
 * Tout se décide dans lib/multi/trappe.ts, pur et testé : `planDeTrappe` et la
 * bousculade (`simulerFoule`) une fois, puis `poseA` à chaque image. React
 * pose l'écran ; on MESURE ensuite où la mise en page a mis les planchers,
 * leurs places, les figures des colonnes et le milieu des propositions
 * (`mesurer`), et une boucle d'animation écrit les positions directement dans
 * le DOM — et les traînées sur une toile. Cinquante figures redessinées par
 * React soixante fois par seconde, c'est cinquante réconciliations par image
 * pour des nombres qui changent seuls. Un écran qui change de taille est
 * remesuré, et la scène reprend à la même heure.
 *
 * Les colonnes sont celles de la question (`ColonnesDeRoyale`), et la trappe y
 * écrit : `data-trappe-tuile` sur la figure partie ou sortie, `data-vide` sur
 * le cœur perdu, `data-derniere-vie` sur qui n'en a plus qu'une.
 *
 * ---------------------------------------------------------------------------
 * ELLE ATTEND D'ÊTRE DÉCOUVERTE
 * ---------------------------------------------------------------------------
 * Posée sous le passage dès la bascule, elle ne part qu'une fois le passage
 * entièrement rouvert (`departDansMs`). Un départ déjà passé — un onglet
 * rouvert en pleine scène — la reprend où elle en est, et non du début.
 *
 * ---------------------------------------------------------------------------
 * CE QUI NE SE TESTE PAS ICI
 * ---------------------------------------------------------------------------
 * Le mouvement lui-même, un état transitoire, qui se regarde. Sous
 * `prefers-reduced-motion`, la scène arrive arrêtée sur le verdict et le mot
 * de la fin, lisible, sans traînées ni bousculade.
 */
/**
 * Le « Le savais-tu ? » en deux lignes si possible (Pierre, 27 octobre 2026),
 * en quatre au plus.
 *
 * Le serveur n'envoie que des phrases entières qui tiennent à peu près
 * (`INFO_MAX_CARACTERES`) ; ce qui se lit vraiment dépend de la largeur de
 * l'écran. On mesure donc, et `tailleDeLInfo` décide : resserré jusqu'à
 * 0,85 rem pour tenir en deux lignes, sinon trois ou quatre à sa taille — il
 * se taisait là, à 200 % de zoom presque toujours. Au-delà de quatre, la
 * bulle se tait plutôt que de déborder ou de finir en « … ». Le lecteur
 * d'écran, lui, l'entend toujours, en entier : par la région vivante de
 * royale-play (`annonceDuTourDeRoyale`).
 */
function tenirLInfo(p: HTMLElement): boolean {
  p.style.fontSize = "";
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const base = parseFloat(getComputedStyle(p).fontSize) || rem;
  const lignesA = (taille: number | null) => {
    p.style.fontSize = taille === null ? "" : `${taille}px`;
    const interligne = parseFloat(getComputedStyle(p).lineHeight) || (taille ?? base) * 1.3;
    return Math.round(p.getBoundingClientRect().height / interligne);
  };
  const { taille, tient } = tailleDeLInfo(lignesA, base, rem);
  p.style.fontSize = taille === null ? "" : `${taille}px`;
  return tient;
}

export function TrappeDeRoyale({
  resolution,
  monUsername,
  ordreAffiche,
  departDansMs = 0,
}: {
  resolution: ResolutionDeTour;
  monUsername: string;
  /** L'ordre dans lequel CET écran a montré les propositions, s'il est connu. */
  ordreAffiche: readonly string[] | null;
  /** Dans combien de temps la scène part ; négatif, elle est déjà en route. */
  departDansMs?: number;
}) {
  const dico = useT();
  const mots = dico.multi.trappe;
  const t = dico.royale;
  const tt = t.trappe;
  /** L'information ne tient pas en quatre lignes sur cet écran : elle se tait (`tenirLInfo`). */
  const [infoEnTrop, setInfoEnTrop] = useState(false);
  // La bulle peut se taire ; ce qu'entend le lecteur d'écran, non (`annonceDuTourDeRoyale`).
  const { bulle: mot } = useMemo(
    () => motDeLaScene(resolution.motDeLaFin, infoEnTrop),
    [resolution.motDeLaFin, infoEnTrop],
  );

  const entree = useMemo((): EntreeDeTrappe => {
    const toutes = resolution.propositions.length > 0 ? resolution.propositions : [resolution.solution];
    // L'ordre de la question telle que CET écran l'a montrée : la grille qu'on
    // a encore en tête. Sinon, celui de la base.
    const affichees = ordreAffiche?.filter((p) => toutes.includes(p)) ?? [];
    return {
      questionId: resolution.questionId,
      enonce: resolution.enonce,
      tour: resolution.tour,
      propositions: affichees.length === toutes.length ? affichees : toutes,
      solution: resolution.solution,
      chronoMs: resolution.chronoMs,
      sorts: resolution.sorts,
      ordre: resolution.ordre,
      monUsername,
      mot,
    };
  }, [resolution, monUsername, ordreAffiche, mot]);

  const capacite = capaciteDeTrappe(entree);
  const enScene = useMemo(() => {
    const enJeu = new Set(entree.ordre);
    return entree.sorts.filter((s) => enJeu.has(s.username));
  }, [entree]);
  const monSort = resolution.sorts.find((s) => s.username === monUsername);

  /** La carte et les propositions, au centre de l'écran de jeu. */
  const centre = useRef<HTMLDivElement>(null);
  /**
   * L'ÉCRAN DE JEU, QUI N'EST PAS À ELLE : celui de la question, colonnes
   * comprises (`[data-scene-de-jeu]`, royale-play.tsx).
   *
   * La trappe posait ses propres colonnes, et l'écran de la question les
   * siennes : à chaque passage, les cinquante figures se démontaient et se
   * remontaient — la cascade d'arrivée rejouée à chaque question, les figures
   * qui reprenaient leur souffle au même instant. Pierre voulait que seul le
   * bloc du milieu change (27 octobre 2026). Les colonnes restent donc en
   * place d'une question à l'autre, et la trappe s'y joue : elle mesure la
   * scène, la marque (`trappe-scene`) le temps de sa présence, et y pose son
   * calque par un portail. En partant, elle rend la scène comme elle l'a
   * trouvée (`rendreLaScene`).
   */
  const [scene, setScene] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const el = centre.current?.closest<HTMLElement>("[data-scene-de-jeu]") ?? null;
    setScene(el);
    if (!el) return;
    el.classList.add("trappe-scene");
    el.setAttribute("data-trappe-scene", "");
    return () => rendreLaScene(el);
  }, []);
  const [geometrie, setGeometrie] = useState<GeometrieDeTrappe | null>(null);
  const plan = useMemo(() => (geometrie ? planDeTrappe(entree, geometrie, mots) : null), [entree, geometrie, mots]);

  // La jauge de l'en-tête : en lice et mes vies, puis, au vert, qui reste debout et qui sort.
  const enLiceAvant = enScene.length;
  const mesViesAvant = monSort ? monSort.viesAvant : 0;
  const [jauge, setJauge] = useState({ texte: t.jauge.enLice(enLiceAvant), mesVies: mesViesAvant });

  const capaciteRef = useRef(capacite);
  /**
   * L'horloge de la scène est la sienne, pas celle de l'écran : son départ est
   * lu une fois, au montage, et posé à la première image — une remesure la
   * reprend donc à la même heure.
   */
  const depart = useRef<number | null>(null);
  const departVoulu = useRef(departDansMs);

  // MESURER, puis remesurer quand l'écran change de taille. Avant la première
  // peinture : la scène est encore sous le passage, et rien ne doit sauter.
  useLayoutEffect(() => {
    const el = scene;
    if (!el) return;
    let image = 0;
    // La bulle de l'information se mesure avec le reste : c'est la largeur de
    // l'écran qui décide sur combien de lignes elle tient.
    const toutMesurer = () => {
      setGeometrie(mesurer(el, capaciteRef.current));
      const p = el.querySelector<HTMLElement>('[data-trappe-bulle-mot="info"] p, [data-trappe-bulle-mot="dessin"] p[data-info]');
      if (p && !tenirLInfo(p)) setInfoEnTrop(true);
    };
    const remesurer = () => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(toutMesurer);
    };
    toutMesurer();
    const observateur = new ResizeObserver(remesurer);
    observateur.observe(el);
    document.fonts?.ready.then(remesurer).catch(() => {});
    return () => {
      observateur.disconnect();
      cancelAnimationFrame(image);
    };
  }, [scene]);

  useEffect(() => {
    const el = scene;
    if (!el || !plan) return;
    const reduit = reducedMotion();
    // La bousculade, calculée une fois pour toute la scène — pas sous
    // mouvement réduit, où rien ne bouge.
    const foule = reduit ? undefined : simulerFoule(plan);
    // Le dessin de la bulle, s'il y en a un : sans son ni mouvement sous mouvement réduit, où il arrive posé.
    const toile = el.querySelector<HTMLCanvasElement>("[data-trappe-dessin]");
    const nom = plan.temps.mot?.dessin?.nom;
    const dessinateur = toile && nom ? dessinateurDe(toile, nom, reduit ? null : sonnerieDuDessin(), !reduit) : null;
    const peintre = peintreDe(el, plan, foule, !reduit, dessinateur?.peindre);
    const moi = plan.figures.find((f) => f.moi);
    const derniere = { texte: "", mesVies: -1 };
    const peindre = (t: number) => {
      peintre(t);
      const texte = enteteA(plan, t, mots);
      const mesVies = moi ? viesA(moi, t) : mesViesAvant;
      if (texte !== derniere.texte || mesVies !== derniere.mesVies) {
        derniere.texte = texte;
        derniere.mesVies = mesVies;
        setJauge({ texte, mesVies });
      }
    };
    if (reduit) {
      // Arrêtée sur le mot de la fin, lisible — avec son dessin posé et son étiquette, quand il y en a un.
      const tMot = plan.temps.mot;
      peindre(tMot ? (tMot.dessin ? Math.max(tMot.dessin.fin, tMot.astuce ?? 0) : tMot.de) + 1 : plan.temps.verdict + 1);
      return () => dessinateur?.fermer();
    }
    let image = 0;
    const boucle = (maintenant: number) => {
      depart.current ??= maintenant + departVoulu.current;
      const t = Math.max(0, Math.min(plan.temps.fin, maintenant - depart.current));
      peindre(t);
      if (t < plan.temps.fin) image = requestAnimationFrame(boucle);
    };
    image = requestAnimationFrame(boucle);
    return () => {
      cancelAnimationFrame(image);
      dessinateur?.fermer();
    };
  }, [plan, mesViesAvant, scene, mots]);

  const solution = resolution.solution;
  const enonce = resolution.enonce;
  // Le même choix que le plan (`planDeTrappe`) : la tribune doit le savoir avant qu'on la mesure.
  const dessin = mot ? dessinDe(resolution.questionId, resolution.enonce) : null;
  const cle = dessin ? cleDe(resolution.questionId, resolution.enonce) : null;

  return (
    <>
      {/* Les classes de `TourDeQuestion`, une à une : la réponse a le dessin
          et la taille de la question. */}
      <div ref={centre} data-royale-revelation="" className="mx-auto w-full max-w-5xl px-10 pb-12 pt-[max(5vh,4.5rem)]">
        <div className="mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-2.5">
            <span>{tt.question(resolution.tour + 1)}</span>
            {/* Là où la question porte son drapeau : l'étape de la scène. */}
            <span className="trappe-etape" data-titre-revelation="suspense" data-etape="rejeu">
              {tt.quiAChoisi}
            </span>
          </span>
          <JaugeDeRoyale enLice={enLiceAvant} mesVies={jauge.mesVies} texte={jauge.texte} />
        </div>
        {/* Le chrono, rejoué avec la question : plein au départ, vide à la
            fin du rejeu. */}
        <div className="relative mb-4">
          <div
            aria-hidden="true"
            className="h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
            style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
          >
            <div data-trappe-chrono="" className="h-full rounded-full" style={{ width: "100%", backgroundColor: teinteDuChrono(1) }} />
          </div>
        </div>
        <div className="candy-card mb-5 px-8 py-7">
          {resolution.image && (
            // eslint-disable-next-line @next/next/no-img-element -- remote illustration (Wikimedia), not an optimizable local asset
            <img
              src={resolution.image}
              alt=""
              className="mb-3 max-h-48 w-auto rounded-xl border-[3px] border-foreground/15 object-contain"
            />
          )}
          <p className={`break-words font-extrabold leading-snug ${tailleDEnonce(enonce)}`}>{enonce}</p>
        </div>

        <div className="relative mb-5 grid gap-3 sm:grid-cols-2" data-trappe-grille="">
          {entree.propositions.map((label, i) => (
            <div
              key={label}
              className={`trappe-dalle candy-btn flex w-full flex-col break-words bg-card px-6 pb-4 pt-5 text-left ${tailleDeProposition(label)}`}
              data-trappe-dalle={i}
              data-proposition-revelee={label}
              data-juste={label === solution ? "" : undefined}
              data-mien={monSort?.choix === label ? "" : undefined}
            >
              <span className="trappe-dalle__texte">{label}</span>
              {/* Ce qu'il en reste une fois la trappe ouverte : le fond sombre, et son libellé. */}
              <span className="trappe-dalle__trou" aria-hidden="true">
                {label}
              </span>
              <div className="trappe-plancher" data-trappe-plancher={i} aria-hidden="true">
                <div className="trappe-trou" />
                <div className="trappe-vantail trappe-vantail--g" />
                <div className="trappe-vantail trappe-vantail--d" />
                <span className="trappe-clac candy-title">{tt.clac}</span>
              </div>
            </div>
          ))}
          {/* Le milieu des propositions : là où l'orateur vient parler. */}
          <span className="trappe-tribune" data-trappe-tribune="" data-sous={dessin ? "" : undefined} aria-hidden="true" />
          <span className="trappe-annonce" aria-hidden="true">
            {tt.bonneReponse}
          </span>
        </div>
        {/* La bonne réponse, « Le savais-tu ? » et l'astuce se DISENT dans la
            région vivante de royale-play (annonceDuTourDeRoyale). Ils étaient
            ici en sr-only, hors de toute région vivante : on ne les entendait
            qu'en allant les chercher, et ils se seraient lus deux fois. */}
      </div>

      {/* Par-dessus tout l'écran, colonnes comprises : les figures en sortent
          et y reviennent. Dans la scène et non au centre, d'où le portail. */}
      {scene &&
        createPortal(
          <div className="trappe-calque" aria-hidden="true">
            <canvas className="trappe-trainees" data-trappe-trainees="" />
            {plan?.moments
              .filter((m) => m.genre === "panne")
              .map((m) => (
                <div key={m.cle} className="trappe-panne" data-moment={m.cle} />
              ))}
            {enScene.map((s) => (
              <div
                key={s.username}
                className="trappe-boule"
                data-trappe-boule={s.username}
                data-moi={s.username === monUsername ? "" : undefined}
                data-ami={s.username !== monUsername && !estBot(s.username) ? "" : undefined}
                data-manette={s.trajet.at(-1)?.entree === "manette" ? "" : undefined}
                style={{ opacity: 0 }}
              >
                <span className="trappe-boule__onde" />
                <FigureDuJoueur avatar={s.avatar} joueur={s.username} className="trappe-boule__figure" vivante />
                <span className="trappe-boule__sueur" />
                <span className="trappe-boule__etoiles">
                  <i />
                  <i />
                  <i />
                </span>
                {s.username === monUsername ? (
                  <span className="trappe-boule__toi">{tt.toi}</span>
                ) : (
                  !estBot(s.username) && <span className="trappe-boule__toi">{playerName(s.username)}</span>
                )}
              </div>
            ))}
            {plan?.moments
              .filter((m) => m.genre !== "panne")
              .map((m) => (
                <MomentDeLaScene key={m.cle} moment={m} slogan={tt.slogan(sloganDe(resolution.questionId))} />
              ))}
            {plan?.bulles.map((b, i) => (
              <span key={i} className="trappe-bulle" data-trappe-bulle={i}>
                {b.texte}
              </span>
            ))}
            <div className="trappe-voile" data-trappe-voile="" />
            {/* LE MOT DE LA FIN, AU-DESSUS DE QUI PARLE, au milieu de l'écran
                assombri (Pierre, 11 octobre 2026) : l'information d'abord, puis
                l'astuce à sa place — deux bulles, pas un texte qui s'allonge. */}
            {/* AVEC UN DESSIN, UNE BULLE QUI S'AGRANDIT POUR LUI (Tony,
                21 octobre 2026) : le premier message se lit seul, puis le
                dessin se révèle et s'anime. Sans titre au-dessus de
                l'information (Tony, 28 octobre 2026). */}
            {mot && dessin && (
              <div className="trappe-mot__bulle" data-trappe-bulle-mot="dessin" data-dessin={dessin}>
                {mot.info ? (
                  <p data-info="">
                    <ExplicationSaillante texte={mot.info} />
                  </p>
                ) : (
                  <p>
                    <AstuceEnValeur texte={mot.astuce!} />
                  </p>
                )}
                <div className="trappe-mot__dessin">
                  <div>
                    <canvas data-trappe-dessin="" />
                  </div>
                </div>
              </div>
            )}
            {/* PUIS L'ORATEUR CHUCHOTE L'ASTUCE (Tony, 28 octobre 2026) : une
                petite bulle au pointillé, à côté de lui, reliée par trois
                points, avec son « psst… » — un secret qu'on glisse, et le
                pointillé des dessins. Elle se pose du côté où il y a de la
                place, sous la grande bulle : elle ne cache ni le dessin ni le
                texte. */}
            {mot && dessin && mot.info && mot.astuce && (
              <>
                <div className="trappe-mot__chuchote" data-trappe-chuchote="">
                  <span className="trappe-mot__psst">{tt.psst}</span>
                  {cle && (
                    <span className="trappe-mot__cle">
                      <em>{cle[0]}</em>
                      {cle[1] ? <> = {cle[1]}</> : null}
                    </span>
                  )}
                  <span>
                    <AstuceEnValeur texte={mot.astuce} />
                  </span>
                </div>
                <div className="trappe-mot__points" data-trappe-points="">
                  <i />
                  <i />
                  <i />
                </div>
              </>
            )}
            {!dessin && mot?.info && (
              <div className="trappe-mot__bulle" data-trappe-bulle-mot="info">
                {/* Les mots qui portent le fait, en gras — comme dans
                    l'Entraînement et « Mes erreurs » : la bulle se lit d'un coup
                    d'œil, au milieu d'une scène qui bouge. */}
                <p>
                  <ExplicationSaillante texte={mot.info} />
                </p>
              </div>
            )}
            {!dessin && mot?.astuce && (
              <div className="trappe-mot__bulle" data-trappe-bulle-mot="astuce">
                <small>{tt.souvenir}</small>
                <p>
                  <AstuceEnValeur texte={mot.astuce} />
                </p>
              </div>
            )}
          </div>,
          scene,
        )}
    </>
  );
}

/**
 * Ce que la trappe a écrit sur la scène de jeu, effacé à son départ : la
 * marque, la secousse, le diamètre des figures, l'état des tuiles et des
 * cœurs. Les colonnes restent à l'écran pour la question suivante
 * (royale-play.tsx) et redeviennent celles de React.
 */
function rendreLaScene(scene: HTMLElement): void {
  scene.classList.remove("trappe-scene");
  scene.removeAttribute("data-trappe-scene");
  scene.removeAttribute("data-secousse");
  scene.style.removeProperty("--trappe-d");
  for (const tuile of scene.querySelectorAll("[data-trappe-tuile]")) tuile.removeAttribute("data-trappe-tuile");
  for (const coeur of scene.querySelectorAll("[data-coeur][data-vide]")) coeur.removeAttribute("data-vide");
}

/** Les marques de la scène : des noms propres, qui ne se traduisent pas. */
const MARQUE_DE_LA_PUB = "Tricky Cola";
const MARQUE_DU_JEU = "Tricky Quiz";

/** Lequel des slogans de la publicité : le même chez tout le monde, tiré de la question. */
const sloganDe = (questionId: string) => [...questionId].reduce((s, c) => s + c.charCodeAt(0), 0) % 4;

/** Une étiquette de la scène — une feinte, la ruée, le bilan —, posée une fois et allumée par le peintre. */
function MomentDeLaScene({ moment: m, slogan }: { moment: Moment; slogan: string }) {
  const tt = useT().royale.trappe;
  const commun = { "data-moment": m.cle, style: { ["--r" as string]: `${m.rotation}deg` } };
  switch (m.genre) {
    case "sticker":
      return (
        <div className="trappe-sticker" data-fond={m.fond} {...commun}>
          {m.texte}
        </div>
      );
    case "geant":
    case "geant-fort":
      return (
        <div className={`trappe-geant candy-title ${m.genre === "geant-fort" ? "trappe-geant--fort" : ""}`} {...commun}>
          {m.texte}
        </div>
      );
    case "pub":
      return (
        <div className="trappe-pub" {...commun}>
          <small>{tt.publicite}</small>
          <b className="candy-title">{MARQUE_DE_LA_PUB}</b>
          <span>{slogan}</span>
        </div>
      );
    case "attente":
      return (
        <div className="trappe-attente" {...commun}>
          <b>{m.texte}</b>
          {["♪", "♫", "♪", "♬"].map((note, k) => (
            <span key={k} className="trappe-attente__note" style={{ left: `${4 + k * 30}%`, animationDelay: `${k * 350}ms` }}>
              {note}
            </span>
          ))}
        </div>
      );
    case "piece":
      return (
        <div className="trappe-piece" {...commun}>
          <div className="trappe-piece__dedans">
            <i className="candy-title">{tt.pile}</i>
            <i className="trappe-piece__face candy-title">{tt.face}</i>
          </div>
        </div>
      );
    case "generique":
      return (
        <div className="trappe-generique" {...commun}>
          <div>
            <b className="candy-title">{MARQUE_DU_JEU}</b>
            <span>{tt.generiquePartie}</span>
            <span>{tt.generiqueQuestions}</span>
            <span>{tt.generiqueTrappes}</span>
            <span>{tt.generiqueBoule}</span>
            <b className="candy-title">{tt.generiqueFin}</b>
          </div>
        </div>
      );
    default:
      return null;
  }
}

/**
 * Le plus grand diamètre d'une figure sur les cases, en rem : celui de la
 * trappe d'avant quand elles sont peu, plus petit à mesure que la case la plus
 * pleine se remplit. La mesure peut le réduire encore (`diametreDeFoule`).
 */
function plafondDesFigures(capacite: number): number {
  if (capacite <= 4) return 3.2;
  if (capacite <= 8) return 2.8;
  if (capacite <= 14) return 2.4;
  return 2;
}

/** L'orateur grandit de près de deux fois, comme dans la maquette. */
const ECHELLE_DE_L_ORATEUR = 1.9;

/**
 * Où la mise en page a posé ce que la scène traverse, en pixels depuis le coin
 * de la scène.
 *
 * Une figure existe deux fois — dans la bande des écrans étroits et dans les
 * colonnes — et l'une des deux est cachée : on prend celle qui a une taille.
 */
function mesurer(racine: HTMLElement, capacite: number): GeometrieDeTrappe {
  const o = racine.getBoundingClientRect();
  const rect = (r: DOMRect) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
  const centre = (r: DOMRect) => ({ x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 });
  const planchers = Array.from(racine.querySelectorAll<HTMLElement>("[data-trappe-plancher]")).map((el) =>
    rect(el.getBoundingClientRect()),
  );
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const diametre = diametreDeFoule(planchers, capacite, plafondDesFigures(capacite) * rem);
  const cases = planchers.map((plancher) => ({ plancher, places: placesDeFoule(plancher, capacite, diametre) }));
  const maisons: GeometrieDeTrappe["maisons"] = {};
  for (const el of racine.querySelectorAll<HTMLElement>("[data-figure]")) {
    const nom = el.dataset.figure;
    if (!nom || maisons[nom]) continue;
    const boite = (el.querySelector<HTMLElement>("[data-boite]") ?? el).getBoundingClientRect();
    if (boite.width === 0 || boite.height === 0) continue;
    maisons[nom] = { ...centre(boite), taille: Math.min(boite.width, boite.height) };
  }
  const tribune = racine.querySelector<HTMLElement>("[data-trappe-tribune]")?.getBoundingClientRect();
  const taille = diametre * ECHELLE_DE_L_ORATEUR;
  const orateur = tribune ? { ...centre(tribune), taille } : { x: o.width / 2, y: o.height / 2, taille };
  return { cases, diametre, maisons, orateur };
}

/** Une lueur, dessinée une fois par couleur : la traînée en pose des copies. */
function lueurDe(cache: Map<string, HTMLCanvasElement>, couleur: string, taille: number): HTMLCanvasElement {
  const cle = `${couleur}|${taille}`;
  const deja = cache.get(cle);
  if (deja) return deja;
  const toile = document.createElement("canvas");
  toile.width = toile.height = Math.max(4, Math.ceil(taille));
  const r = toile.width / 2;
  const g = toile.getContext("2d")!;
  const degrade = g.createRadialGradient(r, r, 0, r, r, r);
  degrade.addColorStop(0, `${couleur}bf`);
  degrade.addColorStop(0.36, `${couleur}61`);
  degrade.addColorStop(1, `${couleur}00`);
  g.fillStyle = degrade;
  g.fillRect(0, 0, toile.width, toile.height);
  cache.set(cle, toile);
  return toile;
}

/**
 * La retombée du ciel, sur la toile des traînées : l'ombre qui grandit sur la
 * case pendant la descente, puis l'éclat au pointillé du choc.
 */
function peindreRetombee(ctx: CanvasRenderingContext2D, pose: Pose, maison: Ancre, couleur: string, dpr: number): void {
  if (pose.ombre != null) {
    const r = (maison.taille / 2) * (0.3 + 0.7 * pose.ombre) * dpr;
    ctx.globalAlpha = 0.45 * pose.ombre;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.ellipse(maison.x * dpr, (maison.y + maison.taille * 0.45) * dpr, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (pose.impact != null) eclatAuPointille(ctx, maison.x * dpr, maison.y * dpr, (maison.taille / 2) * dpr, pose.impact, couleur);
}

/**
 * La vie perdue, en grand : un cœur jaillit au-dessus de la case, tremble, se
 * fend et part en grains, avec un « −1 » — la variante « Le cœur éclate » du
 * labo de la trappe (Tony, 14 octobre 2026). `x`, `y` : le centre de la case ;
 * `cote` : sa largeur ; en pixels de la toile.
 */
function coeurQuiEclate(ctx: CanvasRenderingContext2D, x: number, y: number, cote: number, p: number): void {
  const chemin = (cx: number, cy: number, s: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.35);
    ctx.bezierCurveTo(cx - s * 0.95, cy - s * 0.25, cx - s * 0.5, cy - s * 0.95, cx, cy - s * 0.42);
    ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.95, cx + s * 0.95, cy - s * 0.25, cx, cy + s * 0.35);
    ctx.closePath();
  };
  const plein = (cx: number, cy: number, s: number, a = 1) => {
    ctx.globalAlpha = a;
    chemin(cx, cy, s);
    ctx.fillStyle = "#ff4d6d";
    ctx.fill();
    ctx.lineWidth = s * 0.1;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  const monte = Math.min(1, p / 0.3);
  const cy = y - cote * 0.55 * (1 - (1 - monte) ** 2);
  const s = cote * (0.25 + 0.4 * Math.min(1, p / 0.25));
  if (p < 0.55) {
    // Il tremble, puis se fend : le tremblement suit l'heure, pas le hasard, pour que la scène se rejoue pareil.
    const tremble = p > 0.3 ? Math.sin(p * 220) * cote * 0.03 : 0;
    plein(x + tremble, cy, s);
    if (p > 0.38) {
      ctx.strokeStyle = "#1a0e2e";
      ctx.lineWidth = s * 0.09;
      ctx.beginPath();
      ctx.moveTo(x, cy - s * 0.42);
      ctx.lineTo(x - s * 0.12, cy - s * 0.1);
      ctx.lineTo(x + s * 0.1, cy + s * 0.05);
      ctx.lineTo(x - s * 0.04, cy + s * 0.33);
      ctx.stroke();
    }
  } else {
    const u = (p - 0.55) / 0.45;
    for (const sens of [-1, 1]) {
      ctx.save();
      ctx.translate(x + sens * s * 0.6 * u, cy + s * 1.4 * u * u);
      ctx.rotate(sens * u * 0.9);
      ctx.beginPath();
      ctx.rect(sens < 0 ? -s : 0, -s, s, 2 * s);
      ctx.clip();
      plein(0, 0, s, 1 - u);
      ctx.restore();
    }
    ctx.globalAlpha = 1 - u;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const d = s * (0.4 + 1.6 * u);
      ctx.fillStyle = i % 2 ? "#ff4d6d" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * d, cy + Math.sin(angle) * d * 0.8 + u * u * s, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (p > 0.1 && p < 0.9) {
    ctx.globalAlpha = Math.min(1, (0.9 - p) * 5);
    ctx.font = `${Math.round(cote * 0.34)}px "Lilita One", var(--font-sans), sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = cote * 0.05;
    ctx.strokeStyle = "#1a0e2e";
    ctx.strokeText("−1", x + cote * 0.42, y - cote * 0.2);
    ctx.fillStyle = "#ff4d6d";
    ctx.fillText("−1", x + cote * 0.42, y - cote * 0.2);
    ctx.globalAlpha = 1;
  }
}

/**
 * L'éclat au pointillé : la couronne de grains qui jaillit autour de la case
 * au choc de la retombée — d'après la variante B retenue par Tony.
 *
 * `x`, `y` : le centre de la case, en pixels de la toile. `rayon` : celui de
 * la figure. `p` : l'avancée de l'éclat, de 0 (le choc) à 1 (plus rien).
 * `couleur` : celle de la figure.
 */
function eclatAuPointille(ctx: CanvasRenderingContext2D, x: number, y: number, rayon: number, p: number, couleur: string): void {
  // Trois anneaux de grains, or, blanc et la couleur de la figure, qui
  // jaillissent vite puis ralentissent, s'aplatissent au sol et s'éteignent.
  const jaillit = 1 - (1 - p) ** 2;
  const GRAINS = 26;
  ctx.globalAlpha = 1 - p;
  for (let i = 0; i < GRAINS; i++) {
    const anneau = i % 3;
    const angle = (i / GRAINS) * Math.PI * 2 + (i % 2) * 0.12;
    const distance = rayon * (1.3 + (2.8 + anneau * 0.7) * jaillit);
    ctx.fillStyle = anneau === 0 ? couleur : anneau === 1 ? "#ffc63d" : "#ffffff";
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.75, rayon * 0.13 * (1 - p * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Ce qui peint la scène à l'instant t : les éléments sont cherchés une fois,
 * puis seuls changent leurs styles et leurs attributs. Rien n'est écrit qui
 * n'ait changé — les cœurs, les comptes, les textes.
 */
function peintreDe(
  racine: HTMLElement,
  plan: PlanDeTrappe,
  foule: Foule | undefined,
  trainees: boolean,
  dessiner?: (T: number) => void,
): (t: number) => void {
  const tous = (selecteur: string) => Array.from(racine.querySelectorAll<HTMLElement>(selecteur));
  const boules = new Map(tous("[data-trappe-boule]").map((el) => [el.dataset.trappeBoule!, el]));
  // Les figures des colonnes : deux par personne, la bande étroite et la colonne.
  const tuiles = new Map<string, HTMLElement[]>();
  for (const el of tous("[data-figure]")) tuiles.set(el.dataset.figure!, [...(tuiles.get(el.dataset.figure!) ?? []), el]);
  const dalles = tous("[data-trappe-dalle]");
  const bulles = tous("[data-trappe-bulle]");
  const moments = new Map(tous("[data-moment]").map((el) => [el.dataset.moment!, el]));
  const chrono = racine.querySelector<HTMLElement>("[data-trappe-chrono]");
  const titre = racine.querySelector<HTMLElement>("[data-titre-revelation]");
  const annonce = racine.querySelector<HTMLElement>(".trappe-annonce");
  const voile = racine.querySelector<HTMLElement>("[data-trappe-voile]");
  const bulleInfo = racine.querySelector<HTMLElement>('[data-trappe-bulle-mot="info"]');
  const bulleAstuce = racine.querySelector<HTMLElement>('[data-trappe-bulle-mot="astuce"]');
  const bulleDessin = racine.querySelector<HTMLElement>('[data-trappe-bulle-mot="dessin"]');
  const chuchote = racine.querySelector<HTMLElement>("[data-trappe-chuchote]");
  const points = racine.querySelector<HTMLElement>("[data-trappe-points]");
  const toile = racine.querySelector<HTMLCanvasElement>("[data-trappe-trainees]");
  const ecrire = (el: HTMLElement | Element | null | undefined, cle: string, valeur: string | null) => {
    if (!el) return;
    if (valeur === null) {
      if (el.hasAttribute(cle)) el.removeAttribute(cle);
    } else if (el.getAttribute(cle) !== valeur) el.setAttribute(cle, valeur);
  };
  const texte = (el: HTMLElement | null | undefined, valeur: string) => {
    if (el && el.textContent !== valeur) el.textContent = valeur;
  };
  const D = plan.diametre;
  racine.style.setProperty("--trappe-d", `${D}px`);
  for (const boule of boules.values()) boule.style.width = `${D}px`;
  // Chacune cligne à son heure : la salle ne ferme pas les yeux d'un même geste.
  for (const f of plan.figures) boules.get(f.username)?.style.setProperty("--cligne-delai", `-${Math.round((f.phase / (Math.PI * 2)) * 4_600)}ms`);
  const o = racine.getBoundingClientRect();

  // Les étiquettes : au milieu des propositions, ou sur une case.
  const rectDe = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  };
  const grille = racine.querySelector<HTMLElement>("[data-trappe-grille]");
  const zone = grille ? rectDe(grille) : { x: 0, y: 0, w: o.width, h: o.height };
  const milieu = { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 };
  for (const m of plan.moments) {
    const el = moments.get(m.cle);
    if (!el || m.genre === "panne") continue;
    let p = milieu;
    if (m.ou !== "centre" && dalles[m.ou.case]) {
      const r = rectDe(dalles[m.ou.case]);
      p = { x: r.x + r.w / 2, y: r.y + r.h * m.ou.fy };
    }
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
  }

  // La toile des traînées, à la taille de la scène.
  const ctx = toile?.getContext("2d") ?? null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (toile && ctx) {
    toile.width = Math.round(o.width * dpr);
    toile.height = Math.round(o.height * dpr);
    toile.style.width = `${o.width}px`;
    toile.style.height = `${o.height}px`;
  }
  const lueurs = new Map<string, HTMLCanvasElement>();
  // La case de chacun dans la colonne affichée — la bande étroite ou la
  // colonne, selon la largeur : celle qui a une taille. Le cœur qui éclate
  // part de là.
  const cases = new Map<string, { x: number; y: number; w: number; h: number }>();
  for (const [u, els] of tuiles) {
    const visible = els.map(rectDe).find((r) => r.w > 0 && r.h > 0);
    if (visible) cases.set(u, visible);
  }
  const couleurs = new Map(plan.figures.map((f) => [f.username, `#${figureDe(f.avatar, f.username).couleur}`]));
  const regards = new Map<string, string>();

  return (t) => {
    const { annonce: tAnnonce, verdict, mot: tMot } = plan.temps;
    const motEnCours = tMot !== null && t >= tMot.de && t < tMot.a + 300;

    if (ctx && toile) ctx.clearRect(0, 0, toile.width, toile.height);
    for (const f of plan.figures) {
      const boule = boules.get(f.username);
      const p = poseA(f, t, plan, foule);
      if (boule) {
        boule.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${p.s}) rotate(${p.rot}deg)`;
        boule.style.opacity = String(p.a);
        ecrire(boule, "data-eteinte", p.eteinte ? "" : null);
        ecrire(boule, "data-contour", contourA(f, t) > 0.05 ? "" : null);
        ecrire(boule, "data-sonnee", p.sonnee != null ? "" : null);
        const gris = (p.gris ?? 0).toFixed(2);
        if (boule.style.getPropertyValue("--gris") !== gris) boule.style.setProperty("--gris", gris);
        ecrire(boule, "data-peur", f.stress && t >= tAnnonce && t < verdict && (f.tChute === null || t < f.tChute) ? "" : null);
        ecrire(boule, "data-sueur", sueurA(f, t, plan) ? "" : null);
        ecrire(boule, "data-toi", toiA(f, t) ? "" : null);
        ecrire(boule, "data-parle", f.orateur && motEnCours ? "" : null);
        ecrire(boule, "data-resquille", f.resquille && plan.temps.ruee && t >= plan.temps.ruee.ejection - 80 && f.tChute !== null && t < f.tChute ? "" : null);
        const onde = boule.firstElementChild as HTMLElement | null;
        if (onde) {
          onde.style.opacity = p.onde === null ? "0" : String(0.8 * (1 - p.onde));
          onde.style.transform = `scale(${p.onde === null ? 1 : 1 + 1.4 * p.onde})`;
        }
        // Le regard : les pupilles glissent vers ce qui se passe.
        if (p.a > 0) {
          const avant = poseA(f, Math.max(0, t - 40), plan, foule);
          const r = regardA(f, t, plan, p, avant);
          const x = `${(r.x * 2.4).toFixed(1)}px`;
          const y = `${(r.y * 2).toFixed(1)}px`;
          if (regards.get(f.username) !== x + y) {
            regards.set(f.username, x + y);
            boule.style.setProperty("--regard-x", x);
            boule.style.setProperty("--regard-y", y);
          }
        }
      }
      // La traînée : quelques copies pâles là où la figure était, quand elle file.
      if (trainees && ctx && p.a > 0.02 && (f.tChute === null || t < f.tChute)) {
        const n = f.moi ? 10 : 5;
        const couleur = couleurs.get(f.username) ?? "#ffffff";
        const sprite = lueurDe(lueurs, couleur, Math.round(D * 3.3 * dpr));
        for (let k = n; k >= 1; k--) {
          const e = poseA(f, t - k * 34, plan, foule);
          if (e.a <= 0.02 || Math.hypot(e.x - p.x, e.y - p.y) < D * 0.5) continue;
          const part = 1 - k / (n + 1);
          ctx.globalAlpha = (f.moi ? 0.5 : 0.14) * part * e.a;
          const taille = D * 3.3 * e.s * (0.42 + 0.5 * part) * dpr;
          ctx.drawImage(sprite, e.x * dpr - taille / 2, e.y * dpr - taille / 2, taille, taille);
        }
        ctx.globalAlpha = 1;
      }
      if (ctx) peindreRetombee(ctx, p, f.maison, couleurs.get(f.username) ?? "#ffffff", dpr);
      const perte = perteDeVieA(f, t);
      const laCase = cases.get(f.username);
      if (ctx && perte !== null && laCase) coeurQuiEclate(ctx, (laCase.x + laCase.w / 2) * dpr, (laCase.y + laCase.h / 2) * dpr, laCase.w * dpr, perte);
      const etat = tuileA(f, t);
      const vies = viesA(f, t);
      for (const tuile of tuiles.get(f.username) ?? []) {
        ecrire(tuile, "data-trappe-tuile", etat === "pleine" ? null : etat);
        ecrire(tuile, "data-derniere-vie", vies === 1 && etat !== "hors-jeu" && !f.moi && !f.ami ? "" : null);
        tuile.querySelectorAll("[data-coeur]").forEach((coeur, i) => ecrire(coeur, "data-vide", i >= vies ? "" : null));
      }
    }

    // Le chrono rejoué : plein au départ du rejeu, vide à sa fin.
    if (chrono) {
      const reste = 1 - Math.max(0, Math.min(1, (t - SORTIE_MS) / (FIN_DU_REJEU_MS - SORTIE_MS)));
      const largeur = `${reste * 100}%`;
      if (chrono.style.width !== largeur) chrono.style.width = largeur;
      // La teinte en `backgroundColor` : le raccourci effacerait le motif
      // que la feuille pose au dernier quart (voir finDuChrono).
      const teinte = teinteDuChrono(reste);
      if (chrono.style.backgroundColor !== teinte) chrono.style.backgroundColor = teinte;
      ecrire(chrono, "data-chrono-fin", finDuChrono(reste) ? "" : null);
    }

    const ma = maSelectionA(plan, t);
    casesA(plan, t).forEach((c, i) => {
      const dalle = dalles[i];
      ecrire(dalle, "data-ouverte", c.ouverte ? "" : null);
      ecrire(dalle, "data-refermee", c.refermee ? "" : null);
      ecrire(dalle, "data-tremble", c.tremble ? "" : null);
      ecrire(dalle, "data-verte", c.verte ? "" : null);
      ecrire(dalle, "data-clac", c.clac ? "" : null);
      ecrire(dalle, "data-hesite", c.hesite ? "" : null);
      ecrire(dalle, "data-serre", c.serre ? "" : null);
      ecrire(dalle, "data-survol", ma.survol === i ? "" : null);
      ecrire(dalle, "data-focus", ma.focus === i ? "" : null);
      ecrire(dalle, "data-choisie", ma.choisie === i ? "" : null);
    });
    ecrire(racine, "data-secousse", secousseA(plan, t) ? "" : null);

    plan.bulles.forEach((b, i) => {
      const bulle = bulles[i];
      const f = plan.figures.find((x) => x.username === b.username);
      if (!bulle || !f) return;
      const visible = t >= b.de && t < b.a;
      ecrire(bulle, "data-visible", visible ? "" : null);
      if (visible) {
        const p = poseA(f, t, plan, foule);
        bulle.style.transform = `translate(${p.x}px, ${p.y - D * 0.65 * p.s}px) translate(-50%, -100%)`;
      }
    });

    for (const m of plan.moments) {
      const el = moments.get(m.cle);
      if (!el) continue;
      ecrire(el, "data-visible", t >= m.de && t < m.a ? "" : null);
      if (m.genre === "panne" && t >= m.de && t < m.a) {
        // Le noir couvre tout l'écran : la lampe se place dans la fenêtre.
        const p = torcheA(plan, t);
        const ici = racine.getBoundingClientRect();
        el.style.setProperty("--lx", `${p.x + ici.left}px`);
        el.style.setProperty("--ly", `${p.y + ici.top}px`);
      }
    }

    const etape = t >= verdict ? "verdict" : t >= tAnnonce ? "annonce" : "rejeu";
    ecrire(titre, "data-titre-revelation", etape === "verdict" ? "verdict" : "suspense");
    ecrire(titre, "data-etape", etape);
    texte(titre, etape === "verdict" ? "La bonne réponse" : etape === "annonce" ? "Et la bonne réponse est…" : "Qui a choisi quoi ?");
    ecrire(annonce, "data-visible", t >= tAnnonce && t < tAnnonce + ANNONCE_MS ? "" : null);

    // Le mot de la fin : l'écran s'assombrit, et la bulle se tient au-dessus
    // de qui parle — ou au milieu, quand personne n'a eu juste.
    ecrire(voile, "data-visible", motEnCours ? "" : null);
    const astuceDite = motEnCours && tMot.astuce !== null && t >= tMot.astuce;
    ecrire(bulleInfo, "data-visible", motEnCours && !astuceDite ? "" : null);
    ecrire(bulleAstuce, "data-visible", astuceDite ? "" : null);
    // Avec un dessin : une seule bulle, qui s'agrandit après le temps de lire ;
    // le dessin s'y anime tant qu'elle est là, puis l'orateur chuchote l'astuce.
    const tDessin = tMot?.dessin;
    ecrire(bulleDessin, "data-visible", motEnCours ? "" : null);
    ecrire(bulleDessin, "data-etendue", motEnCours && tDessin && t >= tDessin.de ? "" : null);
    ecrire(chuchote, "data-visible", astuceDite ? "" : null);
    ecrire(points, "data-visible", astuceDite ? "" : null);
    if (tDessin && dessiner && motEnCours) dessiner((t - tDessin.trace) / 1_000);
    if (motEnCours) {
      const orateur = plan.figures.find((f) => f.orateur);
      const p = orateur ? poseA(orateur, t, plan, foule) : { ...plan.geometrie.orateur, s: 0 };
      const y = p.y - (D * p.s) / 2 - 16;
      // Au-dessus de qui parle, sans sortir de l'écran : la bulle est large
      // depuis qu'elle tient l'information en deux lignes, et peut en prendre quatre.
      for (const bulle of [bulleInfo, bulleAstuce, bulleDessin]) {
        if (!bulle) continue;
        const demi = bulle.offsetWidth / 2 + 8;
        const x = Math.max(demi, Math.min(o.width - demi, p.x));
        bulle.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      }
      // La bulle chuchotée : à côté de l'orateur, du côté le plus large, juste
      // sous la grande bulle ; les trois points vont de sa tête à elle.
      if (chuchote && points && astuceDite) {
        const orateurEl = orateur ? boules.get(orateur.username) : undefined;
        const cote = p.x > o.width / 2 ? "gauche" : "droite";
        const w = chuchote.offsetWidth;
        const ecart = (D * p.s) / 2 + 26;
        const xBulle = cote === "gauche" ? Math.max(8, p.x - ecart - w) : Math.min(o.width - w - 8, p.x + ecart);
        // Sous la pointe de la grande bulle (16 px) et son « psst… » : elles ne se touchent pas.
        chuchote.style.transform = `translate(${xBulle}px, ${y + 38}px)`;
        ecrire(chuchote, "data-cote", cote);
        ecrire(points, "data-cote", cote);
        // Sans orateur — personne n'a eu juste —, les points ne mèneraient à personne.
        ecrire(points, "data-sans-orateur", orateurEl ? null : "");
        points.style.transform = `translate(${cote === "gauche" ? p.x - ecart : p.x + ecart - 26}px, ${y + 46}px)`;
        if (orateurEl) ecrire(orateurEl, "data-chuchote", cote);
      }
    }
    // L'astuce dite, ou le mot fini : l'orateur se remet de face.
    if (!astuceDite) {
      for (const el of boules.values()) ecrire(el, "data-chuchote", null);
    }
  };
}
