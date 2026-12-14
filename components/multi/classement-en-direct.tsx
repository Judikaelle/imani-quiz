"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { enTexte } from "@/lib/apparence";
import { EnTeteDeLaCourse, etatDeLaCourse, fondDuTotal, MonAddition, Piece, pieceDe } from "@/components/multi/course-au-classement";
import { Autocollant, Figure, signe } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import type { Course } from "@/lib/multi/course-au-classement";
import { emphaseDe, emphaseDuReclassement } from "@/lib/multi/emphase-du-classement";
import { COURBE_QUI_DESCEND, COURBE_QUI_MONTE, GRAND_RECLASSEMENT_MS, mouvementsDuReclassement, nouveauMeneur } from "@/lib/multi/grand-reclassement";
import type { LigneDeRecap } from "@/lib/multi/etat";
import { type mouvementsDe, VEDETTE_EN_PLACE_MS, type Vedette } from "@/lib/multi/reveal";
import type { Trappes } from "@/lib/multi/trappes";

/**
 * Le classement, à côté des tuiles, du début à la fin de chaque question.
 *
 * Pierre, le 1er novembre 2026 : le classement restait dans sa propre scène,
 * à la fin — pendant les tuiles, on ne savait pas ce qui se jouait au
 * classement, puis l'écran changeait pour le montrer. Il est désormais là
 * dès le rappel : chaque joueur y reçoit son ✓ ou son ✗ quand sa tuile se
 * décide, puis la course y fait arriver les points, vague par vague, sans
 * quitter l'écran (lib/multi/course-au-classement.ts).
 *
 * À trois joueurs et plus. À deux, les deux panneaux portent eux-mêmes leur
 * score (components/multi/reveal-petites-tables.tsx, SceneFace).
 */
export function ClassementEnDirect({
  questionId,
  ligne,
  course,
  avant,
  mouvements,
  trappes,
  elapsed,
  vagues,
  reclassement,
  stickerDuTableau,
  avatarDe,
  username,
  partis,
  vedettes,
  colonnes = 1,
  epure = false,
  remplir = false,
}: {
  /** Pour nommer l'autocollant de rang — voir Autocollant. */
  questionId: string;
  ligne: LigneDeRecap;
  course: Course;
  avant: Record<string, number>;
  mouvements: ReturnType<typeof mouvementsDe>;
  /** Quand chaque tuile se décide : le ✓ ou le ✗ de chacun arrive avec elle. */
  trappes: Trappes;
  elapsed: number;
  /** Quand la course part, et quand elle a fini. */
  vagues: number;
  reclassement: number;
  stickerDuTableau: number;
  avatarDe: (u: string) => string | null;
  username: string;
  partis: string[];
  /**
   * Les vedettes qui collent leur autocollant sur leur ligne, à leur tour —
   * dans les urnes, qui n'ont pas de scène des vedettes (lib/multi/reveal.ts).
   */
  vedettes?: { liste: Vedette[]; enPlace: number };
  /**
   * Sur combien de colonnes se range le classement : une, à côté de la scène ;
   * deux, sous l'hémicycle de l'Arène, pour lui laisser la hauteur. Le rang se
   * lit colonne par colonne, du haut à gauche au bas à droite.
   */
  colonnes?: number;
  /**
   * ÉPURÉ (l'Arène, Tony, 1er décembre 2026 : « pas besoin de texte ») : ni
   * titre, ni règle des vagues, ni addition sous le tableau, ni flèches de
   * rang, ni autocollants. Restent le rang, la figure, le nom, le ✓ ou le ✗,
   * la pièce qui arrive et le score. Ma place se dit toujours au lecteur
   * d'écran : l'addition reste, hors de la vue.
   */
  epure?: boolean;
  /**
   * REMPLIR (l'Arène, Tony, 9 décembre 2026 : « rends sa taille dynamique ») :
   * le classement prend toute la hauteur de sa colonne et ses lignes se la
   * partagent — grandes à deux, serrées à huit, jamais plus de 6,2 rem —, leur
   * texte et leur figure à l'échelle de la ligne. Centré dans la hauteur
   * quand il n'en a pas besoin de toute.
   */
  remplir?: boolean;
}) {
  const tr = useT().multi.classement;
  const apres = elapsed >= reclassement;
  const t = elapsed - vagues;
  const joueurs = mouvements.lignes.map((l) => l.username);
  const c = etatDeLaCourse(course, avant, joueurs, t);
  const pas = joueurs.length > 6 ? 3.1 : 3.5;
  const rangees = Math.ceil(joueurs.length / colonnes);
  const ECART = 0.75;
  /** La place d'un rang : sa colonne, puis sa rangée dans la colonne. */
  const place = (k: number) => {
    if (remplir)
      // Mesuré par le conteneur (l'`ol`, `container-type: size`) : `--pas` se calcule dans la ligne.
      return {
        ["--pas" as string]: `min(100cqh / ${rangees}, 6.2rem)`,
        top: `calc((100cqh - ${rangees} * var(--pas)) / 2 + ${k} * var(--pas))`,
        left: 0,
        width: "100%",
        height: "calc(var(--pas) - 0.55rem)",
        fontSize: "clamp(0.85rem, calc(var(--pas) * 0.21), 1.2rem)",
      };
    const col = Math.floor(k / rangees);
    return {
      top: `${(k % rangees) * pas}rem`,
      left: `calc(${col} * (100% + ${ECART}rem) / ${colonnes})`,
      width: `calc((100% - ${(colonnes - 1) * ECART}rem) / ${colonnes})`,
    };
  };
  // La barre de chacun : le plus bas garde de quoi se voir.
  const { bas, haut } = course.bornes;
  const plancher = bas - Math.max(3, (haut - bas) * 0.35);
  const part = (x: number) => Math.min(1, Math.max(0, (x - plancher) / Math.max(1, haut - plancher))) * 100;
  const moi = mouvements.lignes.find((l) => l.username === username);
  // LE GRAND RECLASSEMENT (épuré, l'Arène — lib/multi/grand-reclassement.ts) : pendant le calcul
  // des points, l'ordre d'avant ne bouge pas ; à la fin, chaque ligne voyage vers sa place.
  const stable = (cle: (l: (typeof mouvements.lignes)[number]) => number) =>
    [...mouvements.lignes].sort((a, b) => cle(a) - cle(b) || joueurs.indexOf(a.username) - joueurs.indexOf(b.username)).map((l) => l.username);
  const ordreAvant = stable((l) => (mouvements.premiere ? 0 : l.rangAvant));
  const ordreApres = stable((l) => l.rangApres);
  const voyages = epure ? new Map(mouvementsDuReclassement(ordreAvant, ordreApres).map((m) => [m.username, m])) : null;
  const d = elapsed - reclassement;
  const meneur = epure ? nouveauMeneur(ordreAvant, ordreApres) : null;
  const enGrand = epure && d >= 0 && d < GRAND_RECLASSEMENT_MS;
  // Le ✓ ou le ✗ de chacun, quand sa tuile se décide ; un silence, au verdict.
  const marque = (u: string): { texte: string; couleur: string } | null => {
    const r = ligne.reponses[u];
    const quand = r?.choice ? (trappes.quand[r.choice] ?? trappes.verdict) : trappes.verdict;
    if (elapsed < quand) return null;
    if (!r) return { texte: "—", couleur: "var(--muted-foreground)" };
    return r.correct ? { texte: "✓", couleur: "var(--candy-win)" } : { texte: "✗", couleur: "var(--candy-lose)" };
  };

  return (
    <section aria-label={tr.titre} className={`flex min-w-0 flex-col ${remplir ? "h-full" : ""}`} data-classement-en-direct="">
      {epure ? (
        <h2 className="sr-only">{tr.titre}</h2>
      ) : (
        <>
          <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">{tr.titre}</p>
          <EnTeteDeLaCourse course={course} t={t} username={username} />
        </>
      )}
      <ol
        className={`relative rounded-3xl transition-shadow ${remplir ? "min-h-0 flex-1 [container-type:size]" : ""}`}
        aria-label={tr.provisoire}
        style={{
          height: remplir ? undefined : `${rangees * pas}rem`,
          boxShadow: c.lent ? "0 0 0 4px var(--candy-gold), 0 0 34px color-mix(in srgb, var(--candy-gold) 45%, transparent)" : undefined,
        }}
      >
        {mouvements.lignes.map((l) => {
          const u = l.username;
          const bouge = l.rangAvant - l.rangApres;
          const voyage = voyages?.get(u) ?? null;
          // Arrivée à sa nouvelle place : son rang bascule à ce moment-là.
          const arrivee = voyage ? voyage.depart + voyage.duree : 0;
          const posee = voyage ? d >= arrivee : apres;
          // Avant la première question, il n'y avait pas de rang : on attend la fin de la course.
          const rang = epure
            ? posee
              ? l.rangApres
              : mouvements.premiere
                ? "–"
                : l.rangAvant
            : apres
              ? l.rangApres
              : mouvements.premiere && !c.finie
                ? "–"
                : c.rangs.get(u);
          const indice = voyage ? (d >= 0 ? voyage.vers : voyage.de) : c.ordre.indexOf(u);
          const piece = c.vague ? pieceDe(c.vague, u, ligne) : c.finie ? { texte: signe(l.apres - l.avant), fond: fondDuTotal(l.apres - l.avant) } : null;
          const depart = c.vague && c.vague.delta[u] ? c.vague.depart[u] : null;
          const m = marque(u);
          const k = vedettes ? vedettes.liste.findIndex((v) => v.username === u) : -1;
          const vedette = vedettes && k >= 0 && elapsed >= vedettes.enPlace + k * VEDETTE_EN_PLACE_MS ? vedettes.liste[k] : null;
          const sticker = !epure && mouvements.sticker?.username === u && elapsed >= stickerDuTableau ? mouvements.sticker : null;
          // L'emphase (lib/multi/emphase-du-classement.ts) : l'or de la tête, le vert de qui double, le rouge de
          // qui est doublé, le blanc d'une égalité — puis, au reclassement, les grands bonds.
          // Épuré : pas de lueur en cours de route — tout se joue au grand reclassement.
          const em = !epure && t >= 0 && !partis.includes(u) ? emphaseDe(course, t, u) : null;
          // À la première question, il n'y avait pas de rang d'avant : pas de bond à fêter.
          const bond = emphaseDuReclassement(mouvements.premiere || epure ? 0 : bouge, elapsed - reclassement);
          const vert = Math.max(em?.monte ?? 0, bond.monte);
          const rouge = Math.max(em?.recule ?? 0, bond.recule);
          const lumiere = lumiereDeLigne(em?.tete ?? 0, vert, rouge, em?.egal ?? 0);
          return (
            <li
              key={u}
              data-ligne={u}
              className={`multi-ligne candy-card absolute isolate grid items-center ${
                remplir ? "grid-cols-[1.5em_2.4em_minmax(0,1fr)_auto_2.9em] gap-[0.55em] px-[0.8em]" : "grid-cols-[1.4rem_2rem_minmax(0,1fr)_auto_2.6rem] gap-2 px-3"
              } ${
                enGrand && voyage
                  ? `reclasse-leve ${voyage.courbe === "monte" ? "reclasse-monte" : voyage.courbe === "descend" ? "reclasse-recule" : ""} ${meneur === u ? "reclasse-meneur" : ""}`
                  : ""
              }`}
              style={{
                ...place(indice),
                ...(epure
                  ? {
                      transition:
                        d >= 0 && voyage && voyage.duree > 0
                          ? `top ${voyage.duree}ms ${voyage.courbe === "monte" ? COURBE_QUI_MONTE : COURBE_QUI_DESCEND} ${voyage.depart}ms, background-color 0.4s`
                          : "background-color 0.4s",
                      ["--reclasse-arrivee" as string]: `${arrivee}ms`,
                      ["--reclasse-depart" as string]: `${voyage?.depart ?? 0}ms`,
                      ["--reclasse-duree" as string]: `${arrivee + 420}ms`,
                    }
                  : {}),
                ...(remplir ? {} : { height: `${pas - 0.45}rem` }),
                borderColor: u === username ? "var(--candy-gold)" : undefined,
                boxShadow: lumiere ?? undefined,
                transform: em?.secousse ? `translateX(${em.secousse.toFixed(1)}px)` : undefined,
                // Qui monte passe devant qui descend, au grand reclassement. Ce choix était écrit
                // dans le bloc épuré, puis écrasé ici par `lumiere ? 2 : undefined` : toutes les
                // lignes se croisaient au même étage, et celle qui montait passait sous les autres
                // (9 décembre 2026).
                zIndex: epure && enGrand ? (voyage?.courbe === "monte" ? 4 : voyage?.courbe === "descend" ? 2 : 3) : lumiere ? 2 : undefined,
                opacity: partis.includes(u) ? 0.55 : undefined,
                background:
                  em && em.tete > 0.02
                    ? `color-mix(in srgb, var(--candy-gold) ${Math.round(30 * em.tete)}%, var(--card))`
                    : apres && bouge > 0
                    ? "color-mix(in srgb, var(--candy-win) 14%, var(--card))"
                    : apres && bouge < 0
                      ? "color-mix(in srgb, var(--candy-lose) 12%, var(--card))"
                      : undefined,
              }}
            >
              {enGrand && meneur === u && <span aria-hidden="true" className="reclasse-eclat" />}
              {/* Les calques de fond — la barre du score, les points qui arrivent, le reflet — dans un
                  cadre qui épouse l'arrondi de la ligne. Posés à même la ligne, le morceau qui arrive
                  était un rectangle à angles droits en travers d'elle, et la barre s'arrondissait aux
                  deux bouts au milieu (Tony, 2 décembre 2026). Les barres finissent en arrondi. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] [container-type:size]">
                <span
                  className="absolute inset-y-0 left-0 rounded-r-full"
                  style={{
                    width: `${part(c.scores[u])}%`,
                    background: u === username ? "color-mix(in srgb, var(--candy-gold) 24%, transparent)" : "color-mix(in srgb, var(--foreground) 9%, transparent)",
                  }}
                />
                {depart !== null && c.scores[u] >= depart && (
                  <span
                    className="absolute inset-y-0 rounded-r-full"
                    style={{
                      left: `${part(depart)}%`,
                      width: `${part(c.scores[u]) - part(depart)}%`,
                      background: "color-mix(in srgb, var(--foreground) 22%, transparent)",
                    }}
                  />
                )}
                {/* Les points perdus, au-delà de la barre. Ils partent un demi-cercle plus tôt et leur
                    bord gauche est creusé du même demi-cercle (le rayon est la moitié de la hauteur de
                    la ligne, 50cqh) : ils épousent le bout arrondi de la barre. Leur bord droit était
                    droit, collé à cet arrondi, et laissait deux coins vides (Tony, 14 décembre 2026). */}
                {depart !== null && c.scores[u] < depart && (
                  <span
                    className="absolute inset-y-0 rounded-r-full"
                    data-classement-perte=""
                    style={{
                      left: `calc(${part(c.scores[u])}% - 50cqh)`,
                      width: `calc(${part(depart) - part(c.scores[u])}% + 50cqh)`,
                      background:
                        "repeating-linear-gradient(135deg, color-mix(in srgb, var(--candy-lose) 70%, transparent) 0 5px, color-mix(in srgb, var(--candy-lose) 30%, transparent) 5px 10px)",
                      mask: "radial-gradient(circle at 0 50%, transparent 50cqh, #000 calc(50cqh + 0.5px))",
                    }}
                  />
                )}
                {em?.reflet != null && (
                  <span
                    className="absolute inset-y-0 w-2/5"
                    style={{
                      left: "30%",
                      transform: `translateX(${(em.reflet * 160).toFixed(0)}%) skewX(-20deg)`,
                      background: "linear-gradient(90deg, transparent, color-mix(in srgb, white 70%, transparent), transparent)",
                    }}
                  />
                )}
              </span>
              <span className={`relative font-mono font-black text-muted-foreground ${remplir ? "text-[0.95em]" : "text-sm"}`}>
                <span key={String(rang)} className={epure && posee && enGrand ? "reclasse-rang" : undefined}>
                  {rang}
                </span>
                {apres && bouge !== 0 && !epure && (
                  <span className="absolute -top-2.5 left-0 text-[calc(0.6rem*var(--echelle-texte,1))]" style={{ color: bouge > 0 ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                    {bouge > 0 ? `▲${bouge}` : `▼${-bouge}`}
                  </span>
                )}
              </span>
              <span className="relative">
                <Figure avatar={avatarDe(u)} joueur={u} taille={remplir ? "size-[2.4em] text-[1.2em]" : "size-8 text-base"} />
              </span>
              <span className="relative flex min-w-0 items-center gap-1.5 font-black">
                <span className={`min-w-0 truncate ${remplir ? "text-[1em]" : "text-sm"}`}>{playerName(u)}</span>
                {(epure ? (posee ? l.rangApres === 1 : !mouvements.premiere && l.rangAvant === 1) : c.rangs.get(u) === 1 && !(mouvements.premiere && !c.finie)) && (
                  <span
                    className={`inline-block shrink-0 text-xs ${enGrand && meneur === u ? "reclasse-couronne" : ""}`}
                    style={em && em.couronne > 1 ? { transform: `scale(${em.couronne.toFixed(2)}) rotate(${((em.couronne - 1) * -25).toFixed(0)}deg)` } : undefined}>
                    👑
                  </span>
                )}
                {m && (
                  <span data-marque={m.texte} className="shrink-0 text-sm" style={{ color: enTexte(m.couleur) }}>
                    {m.texte}
                  </span>
                )}
              </span>
              <span className="relative">
                <Piece piece={piece} />
              </span>
              <span className={`relative text-right font-mono font-black ${remplir ? "text-[1.4em]" : "text-lg"}`}>{c.arrondis[u]}</span>
              {/* Les autocollants se posent sur la ligne, penchés, sans lui
                  prendre de place : la colonne est étroite. */}
              {vedette && (
                <span className="pointer-events-none absolute right-24 top-1/2 z-10 h-0 w-0">
                  <Autocollant id={`${questionId}:vedette-${k}:${vedette.sticker.titre}`} a={vedette.sticker} penche="6deg" echelle={0.5} />
                </span>
              )}
              {sticker && (
                <span className="pointer-events-none absolute right-14 top-1/2 z-10 h-0 w-0">
                  <Autocollant id={`${questionId}:tableau:${sticker.titre}`} a={sticker} penche="-5deg" echelle={0.5} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className={epure ? "sr-only" : undefined}>
        <MonAddition course={course} t={t} username={username} ligne={ligne} rangAvant={moi?.rangAvant} rangApres={moi?.rangApres} premiere={mouvements.premiere} />
      </div>
    </section>
  );
}

/** La lueur d'une ligne : la plus forte de ses lumières, en ombre portée autour d'elle. Rien quand tout est éteint. */
function lumiereDeLigne(tete: number, vert: number, rouge: number, egal: number): string | null {
  const [force, couleur] = [
    [tete, "var(--candy-gold)"],
    [vert, "var(--candy-win)"],
    [rouge, "var(--candy-lose)"],
    [egal, "white"],
  ].reduce((a, b) => ((b[0] as number) > (a[0] as number) ? b : a)) as [number, string];
  if (force < 0.02) return null;
  return `0 0 0 ${(3 * force).toFixed(1)}px ${couleur}, 0 0 ${(26 * force).toFixed(0)}px ${(5 * force).toFixed(1)}px color-mix(in srgb, ${couleur} ${Math.round(60 * force)}%, transparent)`;
}
