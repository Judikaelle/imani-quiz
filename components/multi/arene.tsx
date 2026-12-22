"use client";

import { type CSSProperties, Fragment, memo, useEffect, useMemo, useRef } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { FigureDuJoueur } from "@/components/figure/figure";
import { emojiDe, libelleDe, tuilesDe } from "@/components/multi/reveal-pieces";
import { BulleSi, etatDeLaTuile } from "@/components/multi/trappes";
import { playerName } from "@/lib/duel/display";
import { APRES_LA_LIGNE_MS, auCentieme, type Bataille, verdictDe } from "@/lib/multi/bataille-au-temps";
import {
  airA,
  arcDe,
  arcDuMetalA,
  auraA,
  accrocheA,
  bulleDeConfianceA,
  CHUTE_APRES_LE_VERDICT_MS,
  placesDesBulles,
  type HistoireDeConfiance,
  PRELUDE_DE_CONFIANCE_MS,
  projecteurDeConfianceA,
  quandSaConfianceEstConnue,
  RETOMBEE_MS,
  type RevelationDeConfiance,
  type TempsDeLaConfiance,
  CONFETTIS,
  confettiA,
  ondeA,
  courseA,
  entreeDeTuileA,
  eclatDeMedailleA,
  type Fete,
  graduationsDe,
  HAUTEUR,
  horlogeDeLaCourse,
  LARGEUR,
  lumiereA,
  medailleA,
  type PlanDArene,
  planDArene,
  podiumA,
  placeDeLEtiquette,
  placeDuDrapeau,
  texteDeLaTuile,
  pointDeLAnneau,
  poseA,
  projecteurA,
  regardA,
  secousseA,
  surLArc,
  tuileA,
  verdictDeLaPlaque,
  voileA,
} from "@/lib/multi/arene";
import type { LigneDeRecap } from "@/lib/multi/etat";
import type { Frise, Histoire, Vedette } from "@/lib/multi/reveal";
import { CHUTE_PAR_FIGURE_MS } from "@/lib/multi/reveal";
import type { Trappes } from "@/lib/multi/trappes";
import type { Langue } from "@/lib/i18n/langues";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/**
 * L'Arène : le projecteur de trois à huit, dans un bol — voir
 * lib/multi/arene.ts, où tout se calcule et se teste.
 *
 * React pose la salle une fois par question ; un peintre la redessine à
 * chaque image, comme la trappe de la Royale. L'horloge partagée ne bat que
 * toutes les 60 ms : le peintre l'interpole entre deux battements, sans
 * quoi les figures volaient à seize images par seconde.
 *
 * Les unités de dessin (1600 × 1000) deviennent des `cqw` : la salle suit la
 * largeur de sa colonne, à côté du classement.
 */

/* L'air de la trappe (Tony, 22 décembre 2026) : chaque grain de poussière a sa
   spirale — angle de départ, distance (part de la demi-largeur du trou), retard,
   tour qu'il fait, taille —, et chaque filet de vent son rythme. Des valeurs
   écrites à la main, irrégulières exprès : c'est ce qui les rend organiques. */
const grain = (a: number, r: number, d: number, v: number, t: number, or = false) =>
  ({ "--a": `${a}deg`, "--r": r, "--d": d, "--v": `${v}deg`, "--t": `${t}cqw`, ...(or ? { "--c": "var(--candy-gold)" } : {}) }) as CSSProperties;
const POUSSIERE: CSSProperties[] = [
  grain(8, 1.0, 0.0, -150, 0.34),
  grain(52, 0.82, 0.12, -110, 0.24, true),
  grain(97, 1.08, 0.05, -170, 0.28),
  grain(141, 0.9, 0.22, -95, 0.22),
  grain(186, 1.04, 0.02, -140, 0.36, true),
  grain(223, 0.76, 0.17, -125, 0.2),
  grain(262, 1.1, 0.08, -160, 0.3),
  grain(301, 0.86, 0.27, -100, 0.24, true),
  grain(335, 0.98, 0.1, -135, 0.26),
];
const filet = (x: number, h: number, vit: number, o: number, ph: number) =>
  ({ "--x": `${x}%`, "--h": `${h}%`, "--vit": `${vit}%`, "--o": o, "--ph": `${ph}deg` }) as CSSProperties;
const FILETS: CSSProperties[] = [filet(24, 82, 120, 0.75, 0), filet(50, 100, 175, 1, 130), filet(73, 66, 95, 0.6, 250)];

const U = (v: number) => `${(v / (LARGEUR / 100)).toFixed(3)}cqw`;
const GRAINS = 4;
const ECLATS = 24;
/** Les couleurs des confettis, en classes écrites en entier : l'or, le vert du juste, la magie, le blanc. */
const COULEURS_DES_CONFETTIS = ["arene-confetti--or", "arene-confetti--vert", "arene-confetti--magie", "arene-confetti--blanc"];
/** L'or, l'argent, le bronze : la marche, la médaille, l'arc allumé. Au-delà, une pastille. */
const METAUX = ["arene-metal--or", "arene-metal--argent", "arene-metal--bronze"];
/** Les trois anneaux de grains de l'éclat, comme dans la Royale : la figure, l'or, le blanc. */
const ANNEAUX_DE_L_ECLAT = ["arene-eclat--0", "arene-eclat--1", "arene-eclat--2"];

/** Les deux rangs de gradins, au pointillé, au-dessous et au-dessus des sièges : deux bols. */
function cheminDeGradin(n: number, decalage: number): string {
  const a = arcDe(n);
  const R = a.rayon + decalage;
  const p = a.ouverture / 2 + 0.05;
  const g = surLArc(n, R, -p);
  const d = surLArc(n, R, p);
  return `M${g.x},${g.y} A${R},${R * a.etire} 0 0 0 ${d.x},${d.y}`;
}

/** Les grains d'or qui montent dans l'aura : leur place et leur décalage, les mêmes pour tous. */
const GRAINS_DE_L_AURA = [
  { x: "34%", retard: "0s" },
  { x: "58%", retard: "0.7s" },
  { x: "44%", retard: "1.4s" },
  { x: "66%", retard: "2.1s" },
  { x: "28%", retard: "1s" },
];

/** Les étincelles autour de la bonne tuile : leur place autour d'elle, leur taille, leur décalage. */
const ETINCELLES = Array.from({ length: 12 }, (_, k) => ({
  angle: (k / 12) * Math.PI * 2 + 0.3,
  loin: 1 + (k % 3) * 0.1,
  taille: 12 + ((k * 7) % 12),
  retard: (k * 137) % 600,
}));

/** Un anneau de la course, de son départ jusqu'à l'avancée `jusqua` : un arc à l'intérieur des sièges. */
function cheminDAnneau(plan: PlanDArene, k: number, jusqua = 1): string {
  let d = "";
  const n = Math.max(2, Math.round(60 * jusqua));
  for (let i = 0; i <= n; i++) {
    const q = pointDeLAnneau(plan, k, (i / n) * jusqua);
    d += `${i ? "L" : "M"}${q.x.toFixed(1)},${(q.y + 26).toFixed(1)}`;
  }
  return d;
}

/** La figure d'un siège : posée une fois, le peintre ne fait que la déplacer. */
const FigureDeLArene = memo(function FigureDeLArene({ avatar, joueur }: { avatar: string | null; joueur: string }) {
  return <FigureDuJoueur avatar={avatar} joueur={joueur} className="size-full" label={playerName(joueur)} />;
});

export function SceneArene({
  ligne,
  frise,
  trappes,
  elapsed,
  joueurs,
  partis,
  username,
  avatarDe,
  course = null,
  confiance = null,
}: {
  ligne: LigneDeRecap;
  /** L'histoire de la question : ses vedettes ne se collent plus dans l'Arène (1er décembre 2026). */
  histoire?: Histoire;
  frise: Frise;
  trappes: Trappes;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
  /**
   * La bataille au temps, courue autour de l'arène : quand elle part, et
   * comment on fête ses médailles. Son Éclair ne s'y colle plus (1er décembre 2026).
   */
  course?: { bataille: Bataille; debut: number; eclair: Vedette | null; fete: Fete } | null;
  /**
   * Le moment où les confiances se révèlent (lib/multi/arene.ts, `revelationDeConfiance`),
   * et quand commencerait le prélude s'il a lieu.
   */
  confiance?: { r: RevelationDeConfiance; debutDuPrelude: number; tour: number } | null;
}) {
  const tr = useT();
  const tm = tr.multi;
  const m = tm.arene;
  const langue = useLangue();
  const tuiles = useMemo(() => tuilesDe(ligne), [ligne]);
  const bataille = course?.bataille ?? null;
  const debutDeLaCourse = course?.debut ?? null;
  const fete = course?.fete ?? "cou";
  const plan = useMemo(
    () =>
      planDArene({
        ligne,
        tuiles,
        joueurs,
        partis,
        trappes,
        debut: frise.tuiles,
        pasParFigure: CHUTE_PAR_FIGURE_MS,
        course: bataille && debutDeLaCourse !== null ? { bataille, debut: debutDeLaCourse, fete } : null,
      }),
    [ligne, tuiles, joueurs, partis, trappes, frise.tuiles, bataille, debutDeLaCourse, fete],
  );
  const C = plan.course;
  // Les instants de la confiance, calés sur la salle : la pose des figures, le verdict, le sort de chacun.
  const tc = useMemo<TempsDeLaConfiance | null>(() => {
    if (!confiance) return null;
    const { r } = confiance;
    const debut =
      r.moment === "avant"
        ? confiance.debutDuPrelude
        : r.moment === "avant-le-verdict"
          ? plan.finPose
          : r.moment === "chute"
            ? plan.verdict + CHUTE_APRES_LE_VERDICT_MS
            : 0;
    const sort = (u: string) => {
      const f = plan.figures.find((x) => x.username === u);
      if (!f?.choix) return null;
      // Comme la plaque (`verdictDeLaPlaque`) : la bonne tuile au verdict, une mauvaise quand on en retombe.
      return f.juste ? plan.verdict : f.retombe !== null ? f.retombe + RETOMBEE_MS : plan.verdict;
    };
    return { r, debut, sort };
  }, [confiance, plan]);
  const accroche = tc && confiance ? texteDeLAccroche(tc.r.histoire, tc.r.vedette, confiance.tour, m) : null;
  // LES AUTOCOLLANTS ET LES AFFICHES SONT RETIRÉS DE L'ARÈNE (Tony, 1er décembre
  // 2026 : « enlève les stickers pour le moment, on verra si on les retravaille ») :
  // vedettes, troupeau, Éclair, affiches des situations et leur pluie d'emoji.
  // `situationDe` reste dans lib/multi/arene.ts, testée, pour le jour où ils reviennent.
  // Le suspense d'avant le verdict (« La table est coupée en deux ! ») est retiré aussi,
  // le 2 décembre : « on s'en fout de ça ». `suspenseDe` reste, testé.
  const horlogeIci = horlogeDeLaCourse(plan);
  const jouee = C !== null && elapsed >= C.debut + C.b.decision + APRES_LA_LIGNE_MS;
  const racine = useRef<HTMLDivElement>(null);
  // L'horloge partagée, relevée à chaque battement : le peintre compte à partir d'elle.
  const horloge = useRef({ e: elapsed, local: 0 });
  useEffect(() => {
    horloge.current = { e: elapsed, local: performance.now() };
  }, [elapsed]);

  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    const peintre = peintreDe(el, plan, langue, tc);
    if (mouvementReduit()) {
      // Sous mouvement réduit, pas d'interpolation : la salle suit le battement de l'horloge.
      let dernier = -1;
      const id = setInterval(() => {
        if (horloge.current.e !== dernier) peintre((dernier = horloge.current.e));
      }, 120);
      peintre(horloge.current.e);
      return () => clearInterval(id);
    }
    let image = 0;
    const boucle = () => {
      const h = horloge.current;
      // Jamais plus d'un quart de seconde d'avance : un onglet en veille ne fait pas filer la scène.
      peintre(h.e + Math.min(250, h.local ? performance.now() - h.local : 0));
      image = requestAnimationFrame(boucle);
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [plan, langue, tc]);

  return (
    <div
      ref={racine}
      data-arene=""
      className="arene-salle duel-rise"
      style={{ aspectRatio: `${LARGEUR} / ${HAUTEUR}` }}
    >
      <div className="arene-monde" data-arene-monde="">
        <svg className="arene-calque" viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true">
          <path d={cheminDeGradin(plan.n, 78)} className="arene-gradin" />
          <path d={cheminDeGradin(plan.n, -70)} className="arene-gradin arene-gradin--bas" />
          <polygon data-arene-projecteur="" className="arene-projecteur" points="0,0" />
          {C && (
            <g data-arene-course="" className="arene-course">
              {C.b.couloirs.map((u, k) => (
                <path key={u} d={cheminDAnneau(plan, k)} className="arene-anneau" />
              ))}
              {/* Le cadran : une marque par seconde (ou par pas), à l'extérieur des anneaux. Pas d'aiguille, pas de ligne : seulement les coureurs. */}
              {graduationsDe(plan).map((g) => {
                const arc = arcDe(plan.n);
                const phi = -arc.ouverture / 2 + arc.ouverture * (0.12 + 0.76 * g.a);
                const r0 = arc.rayon - 150 + 22;
                const r1 = arc.rayon - 150 + (g.chiffre ? 46 : 34);
                const r2 = arc.rayon - 150 + 70;
                const xy = (r: number) => {
                  const q = surLArc(plan.n, r, phi);
                  return { x: q.x, y: q.y + 6 };
                };
                const [a, b, c] = [xy(r0), xy(r1), xy(r2)];
                return (
                  <Fragment key={g.s}>
                    <path d={`M${a.x.toFixed(1)},${a.y.toFixed(1)} L${b.x.toFixed(1)},${b.y.toFixed(1)}`} className="arene-graduation" />
                    {g.chiffre && (
                      <text x={c.x.toFixed(1)} y={(c.y + 8).toFixed(1)} className="arene-graduation__chiffre">
                        {m.secondes(g.s)}
                      </text>
                    )}
                  </Fragment>
                );
              })}
            </g>
          )}
          {/* Au cou, l'anneau parcouru par une médaille s'allume de son métal. */}
          {C?.fete === "cou" &&
            C.b.couloirs
              .filter((u) => C.rangs[u] < 3)
              .map((u) => (
                <path
                  key={u}
                  data-arene-arc={u}
                  d={cheminDAnneau(plan, C.b.couloirs.indexOf(u), C.b.temps[u] / C.max)}
                  className={`arene-arc-du-metal ${METAUX[C.rangs[u]]}`}
                />
              ))}
        </svg>

        {/* La lumière sur la bonne réponse : le voile troué sur elle, et les rayons qui tournent derrière. */}
        <span className="arene-lumiere-voile" data-arene-lumiere-voile="" />
        {plan.tuiles
          .filter((t) => t.juste)
          .map((t) => (
            <span
              key={t.texte}
              className="arene-rayons"
              data-arene-rayons={t.texte}
              style={{ left: U(t.base.x), top: U(t.base.y), width: U(620), height: U(620) }}
            />
          ))}

        {/* Mon halo, SOUS les tuiles et les figures : posé dans ma figure, il peignait par-dessus
            les voisines et le texte de la tuile où je me tenais (Tony, 9 décembre 2026). */}
        {plan.figures.some((f) => f.username === username) && <span className="arene-halo" data-arene-halo-moi={username} aria-hidden="true" />}

        {plan.tuiles.map((t) => {
          const etat = etatDeLaTuile(trappes, t.texte, t.juste, elapsed);
          const texte = texteDeLaTuile(t.texte);
          return (
            <div
              key={t.texte}
              data-tuile={t.texte}
              data-verdict={etat}
              data-arene-tuile={t.texte}
              className={`arene-tuile ${etat === "juste" ? "arene-tuile--juste" : ""} ${texte.lignes === 2 ? "arene-tuile--deux-lignes" : ""}`}
              style={{ width: U(t.base.w), height: U(t.base.h), ["--echelle-du-texte" as string]: texte.echelle }}
            >
              {/* Le plancher de la trappe de la Royale : le fond sombre, deux vantaux, « Clac ! ». */}
              <div className="trappe-plancher arene-plancher" aria-hidden="true">
                <div className="trappe-trou" />
                <div className="trappe-vantail trappe-vantail--g" />
                <div className="trappe-vantail trappe-vantail--d" />
              </div>
              {t.juste && (
                <span className="arene-reflet-cadre" aria-hidden="true">
                  <span className="arene-reflet" data-arene-reflet="" />
                </span>
              )}
              <span className="arene-tuile__texte">
                {t.texte}
              </span>
            </div>
          );
        })}

        {/* « Si c'est ça… » : hors de la tuile, là où l'étiquette se pose — au-dessus de la rangée du haut,
            sous celle du bas —, et par-dessus tout. Dans la tuile, elle passait sous les figures et
            derrière la tuile d'en dessous (Tony, 2 décembre 2026). */}
        {plan.tuiles.map((t) => (
          <span
            key={t.texte}
            className="arene-si"
            style={{ left: U(placeDeLEtiquette(plan, t.texte).x), top: U(placeDeLEtiquette(plan, t.texte).y) }}
          >
            <BulleSi trappes={trappes} tuile={t.texte} elapsed={elapsed} />
          </span>
        ))}

        {/* « Bonne réponse », qui claque au-dessus de la tuile, et ses étincelles. */}
        {plan.tuiles
          .filter((t) => t.juste)
          .map((t) => (
            <Fragment key={t.texte}>
              <span
                className="arene-etiquette"
                data-arene-etiquette={t.texte}
                style={{ left: U(placeDeLEtiquette(plan, t.texte).x), top: U(placeDeLEtiquette(plan, t.texte).y) }}
                aria-hidden="true"
              >
                {m.bonneReponse}
              </span>
              {ETINCELLES.map((e, k) => (
                <span
                  key={k}
                  className="arene-etincelle"
                  data-arene-etincelle={t.texte}
                  style={{
                    left: U(t.base.x + Math.cos(e.angle) * (t.base.w * 0.62) * e.loin),
                    top: U(t.base.y + Math.sin(e.angle) * (t.base.h * 0.85) * e.loin),
                    width: U(e.taille),
                    height: U(e.taille),
                  }}
                  aria-hidden="true"
                />
              ))}
              {/* La fête du verdict : une onde, puis une gerbe de confettis. */}
              <span
                className="arene-onde"
                data-arene-onde={t.texte}
                style={{ left: U(t.base.x), top: U(t.base.y), width: U(t.base.w), height: U(t.base.w) }}
                aria-hidden="true"
              />
              {Array.from({ length: CONFETTIS }, (_, k) => (
                <span key={`c${k}`} className={`arene-confetti ${COULEURS_DES_CONFETTIS[k % 4]}`} data-arene-confetti={t.texte} aria-hidden="true" />
              ))}
            </Fragment>
          ))}

        {/* Le podium : il se lève à la place des tuiles, quand c'est son tour. */}
        {C?.podium && (
          <div className="arene-podium" data-arene-podium="">
            {C.podium.marches.map((m, k) => (
              <span
                key={k}
                className={`arene-marche ${METAUX[k]}`}
                style={{ left: U(m.x), top: U(C.podium!.base - m.haut), width: U(m.w), height: U(m.haut) }}
              >
                {k + 1}
              </span>
            ))}
          </div>
        )}

        {plan.figures.map((f) => {
          const r = ligne.reponses[f.username];
          const plaque = verdictDeLaPlaque(plan, f, elapsed);
          const moi = f.username === username;
          return (
            <Fragment key={f.username}>
              <span className="arene-chaise" data-arene-chaise={f.username} style={{ left: U(f.siege.x), top: U(f.siege.y - 2) }} />
              <span className="arene-ombre" data-arene-ombre={f.username} />
              {!f.juste && (
                <>
                  {/* L'air que la trappe aspire, et celui que la figure fend en retombant (airA). */}
                  <span
                    className="arene-aspire"
                    data-arene-aspire={f.username}
                    aria-hidden="true"
                    // Chaque figure tourne la poussière d'un autre angle : deux trappes voisines ne se copient pas.
                    style={{ ["--tour" as string]: `${(f.i * 47) % 360}deg` }}
                  >
                    {POUSSIERE.map((g, k) => (
                      <i key={k} style={g} />
                    ))}
                  </span>
                  <span className="arene-souffle" data-arene-souffle={f.username} aria-hidden="true">
                    {FILETS.map((g, k) => (
                      <i key={k} style={g} />
                    ))}
                  </span>
                </>
              )}
              {Array.from({ length: GRAINS }, (_, k) => (
                <span key={k} className="arene-grain" data-arene-grain={f.username} />
              ))}
              <div
                className={`arene-figure ${f.parti ? "arene-figure--partie" : ""}`}
                data-arene-figure={f.username}
                data-joueur={f.username}
              >
                {f.juste && (
                  <span className="arene-aura" data-arene-halo-juste="" aria-hidden="true">
                    <span className="arene-aura__rayons" />
                    <span className="arene-aura__coeur" />
                    {GRAINS_DE_L_AURA.map((g, k) => (
                      <span key={k} className="arene-aura__grain" style={{ ["--x" as string]: g.x, ["--retard" as string]: g.retard }} />
                    ))}
                  </span>
                )}
                <FigureDeLArene avatar={avatarDe(f.username)} joueur={f.username} />
                <span className="arene-zz" data-arene-zz="" aria-hidden="true">
                  {m.zz}
                </span>
              </div>
              <div
                className={`arene-plaque ${moi ? "arene-plaque--moi" : ""} ${plaque === "juste" ? "arene-plaque--juste" : plaque === "faux" ? "arene-plaque--faux" : ""}`}
                data-siege={f.username}
                style={{ left: U(f.siege.x), top: U(f.siege.y + 16) }}
              >
                <span>
                  {playerName(f.username)}
                  {moi && m.toi}
                  {f.parti && m.aQuitte}
                </span>
                {r && (
                  <span
                    title={libelleDe(r.confidence, tr.commun.certitudes, tm.reveal.sansCertitude)}
                    // La confiance reste cachée jusqu'à son moment (lib/multi/arene.ts, `quandSaConfianceEstConnue`).
                    style={tc && elapsed < (quandSaConfianceEstConnue(tc, f.username) ?? Infinity) ? { opacity: 0 } : undefined}
                  >
                    {emojiDe(r.confidence)}
                  </span>
                )}
              </div>
            </Fragment>
          );
        })}

        {/* La course : l'horloge, un drapeau planté à chaque arrêt, les médailles, et l'Éclair au milieu de l'arène. */}
        {C && (
          <>
            <div
              className="arene-horloge"
              data-arene-horloge=""
              style={{ left: U(horlogeIci.x), top: U(horlogeIci.y), transform: `translate(-50%, -50%) scale(${horlogeIci.s})` }}
            >
              <span data-arene-chrono="">{m.chronoZero}</span>
              <small data-arene-ralenti="">{m.photoFinish}</small>
            </div>
            {C.b.couloirs.map((u) => (
              <Fragment key={u}>
                <span className="arene-drapeau" data-arene-drapeau={u} title={playerName(u)}>
                  {auCentieme(C.b.temps[u], langue)}
                </span>
                <span
                  className={`arene-medaille ${C.rangs[u] < 3 ? METAUX[C.rangs[u]] : "arene-medaille--simple"}`}
                  data-arene-medaille={u}
                  aria-hidden="true"
                >
                  <b>{C.rangs[u] < 3 ? C.rangs[u] + 1 : m.rangOrdinal(C.rangs[u] + 1)}</b>
                </span>
              </Fragment>
            ))}
            <p className="sr-only" aria-live="polite" data-bataille-verdict="">
              {jouee ? verdictDe(C.b, username, tm.bataille.verdict, langue) : ""}
            </p>
          </>
        )}

        {/* La confiance : une bulle par figure, au-dessus de sa tête, révélée à son moment, et qui
            revient à son sort ; sans points dedans (Tony, 14 décembre 2026). Le projecteur sur la vedette, l'accroche en grand. */}
        {tc && <span className="arene-projecteur-confiance" data-arene-projecteur-confiance="" aria-hidden="true" />}
        {tc &&
          plan.figures.map((f) => {
            const r = ligne.reponses[f.username];
            if (!r?.confidence || !f.choix) return null;
            return (
              <span key={f.username} className="arene-confiance" data-arene-confiance={f.username} aria-hidden="true">
                <span className="arene-confiance__emoji">{emojiDe(r.confidence)}</span>
              </span>
            );
          })}
        {accroche && (
          <div className="arene-accroche" data-arene-accroche="" aria-hidden="true">
            <b>{accroche[0]}</b>
            <small data-arene-accroche-suite="">{accroche[1]}</small>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          {accroche && tc && elapsed >= tc.debut ? accroche.join(" ") : ""}
        </p>

        <svg className="arene-calque arene-calque--eclats" viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true">
          {plan.figures.map((f) => (
            <g key={f.username} data-arene-eclat={f.username}>
              {Array.from({ length: ECLATS }, (_, k) => (
                <circle key={k} r="0" className={`arene-eclat ${ANNEAUX_DE_L_ECLAT[k % 3]}`} />
              ))}
            </g>
          ))}
        </svg>
        <span className="arene-voile" data-arene-voile="" />
      </div>
    </div>
  );
}

/**
 * Ce qui peint la salle à l'instant t : les éléments sont cherchés une fois,
 * puis seuls changent leurs styles. Pur côté calcul — tout vient de
 * lib/multi/arene.ts.
 */
function peintreDe(
  racine: HTMLElement,
  plan: PlanDArene,
  langue: Langue,
  tc: TempsDeLaConfiance | null,
): (t: number) => void {
  const un = (sel: string) => racine.querySelector<HTMLElement>(sel);
  const tous = (sel: string) => Array.from(racine.querySelectorAll<HTMLElement>(sel));
  const monde = un("[data-arene-monde]");
  const voile = un("[data-arene-voile]");
  const anneaux = racine.querySelector<SVGGElement>("[data-arene-course]");
  const horlogeDeCourse = un("[data-arene-horloge]");
  const chrono = un("[data-arene-chrono]");
  const ralenti = un("[data-arene-ralenti]");
  const drapeaux = new Map(tous("[data-arene-drapeau]").map((e) => [e.dataset.areneDrapeau!, e]));
  const medailles = new Map(tous("[data-arene-medaille]").map((e) => [e.dataset.areneMedaille!, e]));
  const arcs = new Map(Array.from(racine.querySelectorAll<SVGPathElement>("[data-arene-arc]")).map((e) => [e.dataset.areneArc!, e]));
  const podium = un("[data-arene-podium]");
  let dernierChrono = "";
  const projecteur = racine.querySelector<SVGPolygonElement>("[data-arene-projecteur]");
  const tuiles = new Map(
    tous("[data-arene-tuile]").map((e) => [
      e.dataset.areneTuile!,
      { e, reflet: e.querySelector<HTMLElement>("[data-arene-reflet]") },
    ]),
  );
  const voileDeLumiere = un("[data-arene-lumiere-voile]");
  const rayons = tous("[data-arene-rayons]");
  const etiquettes = tous("[data-arene-etiquette]");
  const etincelles = tous("[data-arene-etincelle]");
  const ondes = tous("[data-arene-onde]");
  const confiances = tous("[data-arene-confiance]").map((e) => ({
    e,
    f: plan.figures.find((x) => x.username === e.dataset.areneConfiance)!,
  }));
  const projecteurDeConfiance = un("[data-arene-projecteur-confiance]");
  const accroche = un("[data-arene-accroche]");
  const suiteDeLAccroche = un("[data-arene-accroche-suite]");
  // Les tuiles attendent la fin du prélude pour paraître.
  const entreeDesTuiles = tc?.r.moment === "avant" ? tc.debut + PRELUDE_DE_CONFIANCE_MS : 0;
  const confettis = tous("[data-arene-confetti]");
  // Le voile est troué sur la première bonne tuile : son centre, en pour cent de la salle.
  const bonne = plan.tuiles.find((x) => x.juste);
  if (voileDeLumiere && bonne) {
    voileDeLumiere.style.setProperty("--trou-x", `${((bonne.base.x / LARGEUR) * 100).toFixed(2)}%`);
    voileDeLumiere.style.setProperty("--trou-y", `${((bonne.base.y / HAUTEUR) * 100).toFixed(2)}%`);
  }
  // Un attribut n'est écrit que s'il change : rejouer l'animation des battants à chaque image les figerait.
  const ecrire = (e: HTMLElement, attr: string, oui: boolean) => {
    if (oui !== e.hasAttribute(attr)) e.toggleAttribute(attr, oui);
  };
  const parFigure = plan.figures.map((f) => {
    const sel = (attr: string) => `[${attr}="${CSS.escape(f.username)}"]`;
    const figure = un(sel("data-arene-figure"));
    return {
      f,
      figure,
      zz: figure?.querySelector<HTMLElement>("[data-arene-zz]") ?? null,
      aura: figure?.querySelector<HTMLElement>("[data-arene-halo-juste]") ?? null,
      ombre: un(sel("data-arene-ombre")),
      aspire: un(sel("data-arene-aspire")),
      souffle: un(sel("data-arene-souffle")),
      halo: un(sel("data-arene-halo-moi")),
      chaise: un(sel("data-arene-chaise")),
      grains: tous(sel("data-arene-grain")),
      eclats: Array.from(racine.querySelector(sel("data-arene-eclat"))?.querySelectorAll("circle") ?? []),
    };
  });
  const placer = (e: HTMLElement, x: number, y: number, extra = "") => {
    e.style.left = U(x);
    e.style.top = U(y);
    e.style.transform = `translate(-50%, -50%) ${extra}`;
  };

  return (t: number) => {
    const s = secousseA(plan, t);
    if (monde) monde.style.transform = s.x || s.y ? `translate(${U(s.x)}, ${U(s.y)})` : "";
    if (voile) voile.style.opacity = String(voileA(plan, t));
    const L = lumiereA(plan, t);
    if (voileDeLumiere) voileDeLumiere.style.opacity = L.voile.toFixed(3);
    for (const r of rayons) {
      r.style.opacity = L.rayons.toFixed(3);
      r.style.transform = `translate(-50%, -50%) scale(${(0.4 + 0.6 * L.rayons).toFixed(3)}) rotate(${((t * 0.0225) % 360).toFixed(1)}deg)`;
    }
    for (const e of etiquettes) {
      e.style.opacity = L.etiquette > 0 ? "1" : "0";
      e.style.transform = `translate(-50%, -50%) rotate(-4deg) scale(${L.etiquette.toFixed(3)})`;
    }
    etincelles.forEach((e, k) => {
      const d = t - plan.verdict - 200 - ETINCELLES[k % ETINCELLES.length].retard;
      const p = d < 0 || d > 1_800 ? 0 : d / 1_800;
      const brille = p === 0 ? 0 : Math.sin(Math.PI * p) * (0.6 + 0.4 * Math.sin(d / 90));
      e.style.opacity = (brille * (L.rayons > 0 ? 1 : 0)).toFixed(3);
      e.style.transform = `translate(-50%, -50%) scale(${(0.3 + brille).toFixed(3)}) rotate(${(p * 180).toFixed(0)}deg)`;
    });
    // Les bulles de confiance, au-dessus des figures, où qu'elles soient : au siège, sur leur tuile.
    // Les voisines se rangent côte à côte (`placesDesBulles`) : sur une tuile chargée, elles s'empilaient.
    let vedette: { x: number; y: number } | null = null;
    const montrees: { c: (typeof confiances)[number]; b: NonNullable<ReturnType<typeof bulleDeConfianceA>>; x: number; y: number; s: number }[] = [];
    for (const c of confiances) {
      const b = tc ? bulleDeConfianceA(tc, c.f.username, t) : null;
      if (!b) {
        c.e.style.opacity = "0";
        continue;
      }
      const pose = poseA(plan, c.f, t);
      montrees.push({ c, b, x: pose.x, y: pose.y - 74 * pose.s, s: b.s });
      if (b.vedette) vedette = { x: pose.x, y: pose.y };
    }
    const places = placesDesBulles(montrees);
    montrees.forEach(({ c, b }, k) => {
      placer(c.e, places[k].x, places[k].y, `translate(0, -50%) scale(${b.s.toFixed(3)})`);
      c.e.style.opacity = b.a.toFixed(3);
      c.e.classList.toggle("arene-confiance--vedette", b.vedette);
    });
    if (projecteurDeConfiance && tc) {
      const a = projecteurDeConfianceA(tc, t);
      projecteurDeConfiance.style.opacity = a.toFixed(3);
      if (vedette) {
        projecteurDeConfiance.style.setProperty("--x", `${((vedette.x / LARGEUR) * 100).toFixed(2)}%`);
        projecteurDeConfiance.style.setProperty("--y", `${((vedette.y / HAUTEUR) * 100).toFixed(2)}%`);
      }
    }
    if (accroche && tc) {
      const a = accrocheA(tc, t);
      accroche.style.opacity = a ? a.a.toFixed(3) : "0";
      // Au prélude, la salle est vide : l'accroche au milieu. Ensuite, sous les tuiles, au creux du bol.
      accroche.style.top = tc.r.moment === "avant" ? "42%" : "64%";
      accroche.style.transform = `translate(-50%, -50%) rotate(-3deg) scale(${(a?.s ?? 1).toFixed(3)})`;
      if (suiteDeLAccroche) suiteDeLAccroche.style.opacity = a?.suite ? "1" : "0";
    }
    const onde = ondeA(plan, t);
    for (const o of ondes) {
      o.style.opacity = onde ? (onde.a * 0.9).toFixed(3) : "0";
      o.style.transform = `translate(-50%, -50%) scale(${(0.6 + 1.4 * (onde?.r ?? 0)).toFixed(3)}, ${(0.35 + 0.8 * (onde?.r ?? 0)).toFixed(3)})`;
    }
    confettis.forEach((e, i) => {
      const tu = plan.tuiles.find((x) => x.texte === e.dataset.areneConfetti);
      const c = tu ? confettiA(plan, i % CONFETTIS, t) : null;
      if (!c || !tu) {
        e.style.opacity = "0";
        return;
      }
      placer(e, tu.base.x + c.dx, tu.base.y + c.dy, `rotate(${c.rot.toFixed(0)}deg) scaleY(${Math.cos(c.rot / 90).toFixed(2)})`);
      e.style.opacity = c.a.toFixed(3);
    });

    // La course : la piste se dessine, l'horloge court, les temps se rangent à mesure des arrivées.
    const course = courseA(plan, t);
    if (anneaux) anneaux.style.opacity = String(course.visible);
    if (horlogeDeCourse) horlogeDeCourse.style.opacity = String(course.visible);
    const texte = auCentieme(course.horloge, langue);
    if (chrono && texte !== dernierChrono) chrono.textContent = dernierChrono = texte;
    if (ralenti) ralenti.style.opacity = course.ralenti ? "1" : "0";
    if (podium) {
      const leve = podiumA(plan, t);
      podium.style.opacity = leve.toFixed(3);
      podium.style.transform = `translateY(${U((1 - leve) * 80)})`;
    }
    const C = plan.course;
    for (const f of plan.figures) {
      if (f.anneau === null || !C) continue;
      const u = f.username;
      // Le drapeau se plante à l'arrêt, sur l'anneau, et y reste jusqu'à la fin de la course.
      const d = drapeaux.get(u);
      if (d) {
        const ecoule = t - C.debut - C.b.arrivees[u];
        const q = placeDuDrapeau(plan, f);
        const pop = ecoule < 0 ? 0 : 1 + 0.4 * (1 - Math.min(1, ecoule / 250)) ** 3;
        d.style.left = U(q.x);
        d.style.top = U(q.y);
        d.style.transform = `translate(-50%, -50%) scale(${pop.toFixed(3)})`;
        d.style.opacity = ecoule >= 0 ? String(course.visible) : "0";
      }
      // La médaille, au cou : elle suit la figure jusqu'à son siège.
      const m = medailles.get(u);
      if (m) {
        const md = medailleA(plan, f, t);
        if (md) {
          m.style.left = U(md.x);
          m.style.top = U(md.y);
          // Petite : un tiers de la figure, à sa hanche (lib/multi/arene.ts, MEDAILLE_A_LA_HANCHE).
          m.style.transform = `translate(-50%, -30%) scale(${(md.s * 0.62).toFixed(3)})`;
          m.style.zIndex = String(21 + Math.round((md.y - 14 * md.s) / 10));
          m.style.opacity = "1";
        } else m.style.opacity = "0";
      }
      const arc = arcs.get(u);
      if (arc) arc.style.opacity = arcDuMetalA(plan, f, t).toFixed(3);
    }

    plan.tuiles.forEach((tu, k) => {
      const x = tuiles.get(tu.texte);
      if (!x) return;
      const st = tuileA(plan, tu.texte, t);
      // L'entrée : la tuile paraît et monte doucement à sa place.
      const en = entreeDeTuileA(k, t - entreeDesTuiles);
      const pop = tu.juste ? L.pop : 0;
      placer(x.e, st.x, st.y + en.dy, `rotate(${st.rot.toFixed(2)}deg) scale(${(en.s * (1 + pop)).toFixed(3)})`);
      if (x.reflet) {
        x.reflet.style.opacity = L.balaie === null ? "0" : "1";
        x.reflet.style.transform = `translateX(${((L.balaie ?? -1) * 140).toFixed(1)}%) skewX(-20deg)`;
      }
      // Les attributs de la trappe de la Royale : ses règles CSS jouent les battants.
      ecrire(x.e, "data-tremble", st.tremble);
      ecrire(x.e, "data-ouverte", st.ouverte);
      ecrire(x.e, "data-refermee", st.refermee);
      ecrire(x.e, "data-clac", st.clac);
      const a = Math.min(st.opacite, en.a);
      x.e.style.opacity = a < 1 ? a.toFixed(3) : "";
      x.e.classList.toggle("arene-tuile--allumee", st.allumee);
    });

    for (const p of parFigure) {
      const { f } = p;
      const pose = poseA(plan, f, t);
      if (p.figure) {
        placer(p.figure, pose.x, pose.y, `scale(${pose.s.toFixed(3)}) rotate(${pose.rot.toFixed(1)}deg)`);
        p.figure.style.opacity = String(f.parti ? Math.min(pose.a, 0.55) : pose.a);
        p.figure.style.filter = pose.gris ? `grayscale(${pose.gris.toFixed(2)}) brightness(${(1 - 0.22 * pose.gris).toFixed(2)})` : "";
        p.figure.style.zIndex = String(20 + Math.round(pose.y / 10));
        const r = regardA(plan, f, t);
        p.figure.style.setProperty("--regard-x", `${(r.x * 2.4).toFixed(1)}px`);
        p.figure.style.setProperty("--regard-y", `${(r.y * 2).toFixed(1)}px`);
      }
      if (p.zz) p.zz.style.opacity = pose.dort ? String(0.5 + 0.5 * Math.sin(t / 300)) : "0";
      if (p.aura) {
        const a = auraA(plan, f, t);
        p.aura.style.opacity = a.toFixed(3);
        p.aura.style.transform = `scale(${(0.6 + 0.4 * a).toFixed(3)})`;
      }
      if (p.halo) {
        placer(p.halo, pose.x, pose.y, `scale(${pose.s.toFixed(3)})`);
        p.halo.style.opacity = String(f.parti ? Math.min(pose.a, 0.55) : pose.a);
      }
      if (p.ombre) {
        if (pose.ombre) {
          placer(p.ombre, pose.ombre.x, pose.ombre.y, `scale(${pose.ombre.s.toFixed(3)})`);
          p.ombre.style.opacity = String(pose.ombre.a);
        } else p.ombre.style.opacity = "0";
      }
      if (p.chaise) p.chaise.style.opacity = pose.partie ? "1" : "0";
      // L'air : la progression seule passe au CSS (`--p`), qui fait le dessin.
      if (p.aspire || p.souffle) {
        const air = airA(plan, f, t);
        if (p.aspire) {
          if (air.aspire) {
            placer(p.aspire, air.aspire.x, air.aspire.y);
            p.aspire.style.width = U(air.aspire.w);
            p.aspire.style.height = U(air.aspire.w * 0.55);
            p.aspire.style.setProperty("--rx", U(air.aspire.w / 2));
            p.aspire.style.setProperty("--p", air.aspire.p.toFixed(3));
          }
          ecrire(p.aspire, "data-actif", air.aspire !== null);
        }
        if (p.souffle) {
          // Au-dessus de la figure : l'air qu'elle vient de traverser.
          if (air.souffle) {
            placer(p.souffle, air.souffle.x, air.souffle.y - 150);
            p.souffle.style.setProperty("--p", air.souffle.p.toFixed(3));
          }
          ecrire(p.souffle, "data-actif", air.souffle !== null);
        }
      }
      // La traînée de grains, quand la figure file.
      const avant = poseA(plan, f, Math.max(0, t - 40));
      const vite = Math.hypot(pose.x - avant.x, pose.y - avant.y) > 4 && pose.a > 0.5;
      p.grains.forEach((g, k) => {
        if (!vite) {
          g.style.opacity = "0";
          return;
        }
        const q = poseA(plan, f, Math.max(0, t - 30 * (k + 1)));
        placer(g, q.x, q.y + 10 * q.s);
        g.style.opacity = String(0.55 * (1 - k / GRAINS));
      });
      // L'éclat au pointillé de la retombée — trois anneaux, comme dans la Royale.
      // Une coureuse ne retombe jamais : ses grains font la couronne de sa médaille.
      const medaille = pose.impact === null ? eclatDeMedailleA(plan, f, t) : null;
      p.eclats.forEach((c, k) => {
        if (medaille) {
          const portee = medaille.rang === 0 ? 120 : medaille.rang < 3 ? 80 : 50;
          const ang = (k / ECLATS) * Math.PI * 2 + 0.3;
          const dist = 30 + (1 - (1 - medaille.p) ** 3) * portee;
          c.setAttribute("cx", (medaille.centre.x + Math.cos(ang) * dist).toFixed(1));
          c.setAttribute("cy", (medaille.centre.y + Math.sin(ang) * dist * 0.8).toFixed(1));
          c.setAttribute("r", ((1 - medaille.p) * (medaille.rang === 0 ? 9 : 6)).toFixed(1));
          c.setAttribute("opacity", "1");
          c.style.fill = medaille.rang < 3 ? `var(--metal-${medaille.rang})` : "";
          return;
        }
        c.style.fill = "";
        if (pose.impact === null) {
          c.setAttribute("opacity", "0");
          return;
        }
        const jaillit = 1 - (1 - pose.impact) ** 2;
        const ang = (k / ECLATS) * Math.PI * 2 + (k % 2) * 0.12;
        const dist = 50 * (0.9 + (1.6 + (k % 3) * 0.5) * jaillit);
        c.setAttribute("cx", (f.siege.x + Math.cos(ang) * dist).toFixed(1));
        c.setAttribute("cy", (f.siege.y - 20 + Math.sin(ang) * dist * 0.6).toFixed(1));
        c.setAttribute("r", (6 * (1 - pose.impact * 0.5)).toFixed(1));
        c.setAttribute("opacity", (1 - pose.impact).toFixed(2));
      });
    }

    // Le projecteur : du haut de la salle — d'où tombent les réponses — jusqu'à la figure seule, ou la seule voix.
    const cible = projecteurA(plan, t);
    if (projecteur) {
      const f = cible ? plan.figures.find((x) => x.username === cible.qui) : undefined;
      if (f && cible) {
        const c = poseA(plan, f, t);
        const w = 70 * c.s + 20;
        projecteur.setAttribute("points", `${LARGEUR / 2 - 16},0 ${LARGEUR / 2 + 16},0 ${c.x + w},${c.y + 40 * c.s} ${c.x - w},${c.y + 40 * c.s}`);
        projecteur.setAttribute("opacity", cible.or ? "0.3" : "0.17");
      } else projecteur.setAttribute("opacity", "0");
    }
  };
}

/**
 * L'accroche du moment : la formule du tour parmi celles de son histoire, par le prénom de la
 * vedette — jamais d'accord. Null : la table ne raconte rien.
 */
function texteDeLAccroche(
  histoire: HistoireDeConfiance,
  vedette: string | null,
  tour: number,
  m: ReturnType<typeof useT>["multi"]["arene"],
): [string, string] | null {
  if (!histoire) return null;
  const cle = {
    "seul-sur": "seulSur",
    "seul-a-douter": "seulADouter",
    "tous-surs": "tousSurs",
    "troupeau-sur": "troupeauSur",
    "coup-de-bol": "coupDeBol",
    "carton-timide": "cartonTimide",
    "tout-perdu": "toutPerdu",
  } as const satisfies Record<NonNullable<HistoireDeConfiance>, keyof typeof m.accroche>;
  const liste = m.accroche[cle[histoire]];
  return liste[tour % liste.length](vedette ? playerName(vedette) : "");
}
