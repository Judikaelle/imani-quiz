"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { enTexte } from "@/lib/apparence";
import { EnTeteDeLaCourse, etatDeLaCourse, fondDuTotal, MonAddition, Piece, pieceDe } from "@/components/multi/course-au-classement";
import { Autocollant, Figure, signe } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import type { Course } from "@/lib/multi/course-au-classement";
import { emphaseDe, emphaseDuReclassement } from "@/lib/multi/emphase-du-classement";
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
  // Le ✓ ou le ✗ de chacun, quand sa tuile se décide ; un silence, au verdict.
  const marque = (u: string): { texte: string; couleur: string } | null => {
    const r = ligne.reponses[u];
    const quand = r?.choice ? (trappes.quand[r.choice] ?? trappes.verdict) : trappes.verdict;
    if (elapsed < quand) return null;
    if (!r) return { texte: "—", couleur: "var(--muted-foreground)" };
    return r.correct ? { texte: "✓", couleur: "var(--candy-win)" } : { texte: "✗", couleur: "var(--candy-lose)" };
  };

  return (
    <section aria-label={tr.titre} className="flex min-w-0 flex-col" data-classement-en-direct="">
      {epure ? (
        <h2 className="sr-only">{tr.titre}</h2>
      ) : (
        <>
          <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">{tr.titre}</p>
          <EnTeteDeLaCourse course={course} t={t} username={username} />
        </>
      )}
      <ol
        className="relative rounded-3xl transition-shadow"
        aria-label={tr.provisoire}
        style={{
          height: `${rangees * pas}rem`,
          boxShadow: c.lent ? "0 0 0 4px var(--candy-gold), 0 0 34px color-mix(in srgb, var(--candy-gold) 45%, transparent)" : undefined,
        }}
      >
        {mouvements.lignes.map((l) => {
          const u = l.username;
          const bouge = l.rangAvant - l.rangApres;
          // Avant la première question, il n'y avait pas de rang : on attend la fin de la course.
          const rang = apres ? l.rangApres : mouvements.premiere && !c.finie ? "–" : c.rangs.get(u);
          const piece = c.vague ? pieceDe(c.vague, u, ligne) : c.finie ? { texte: signe(l.apres - l.avant), fond: fondDuTotal(l.apres - l.avant) } : null;
          const depart = c.vague && c.vague.delta[u] ? c.vague.depart[u] : null;
          const m = marque(u);
          const k = vedettes ? vedettes.liste.findIndex((v) => v.username === u) : -1;
          const vedette = vedettes && k >= 0 && elapsed >= vedettes.enPlace + k * VEDETTE_EN_PLACE_MS ? vedettes.liste[k] : null;
          const sticker = !epure && mouvements.sticker?.username === u && elapsed >= stickerDuTableau ? mouvements.sticker : null;
          // L'emphase (lib/multi/emphase-du-classement.ts) : l'or de la tête, le vert de qui double, le rouge de
          // qui est doublé, le blanc d'une égalité — puis, au reclassement, les grands bonds.
          const em = t >= 0 && !partis.includes(u) ? emphaseDe(course, t, u) : null;
          // À la première question, il n'y avait pas de rang d'avant : pas de bond à fêter.
          const bond = emphaseDuReclassement(mouvements.premiere ? 0 : bouge, elapsed - reclassement);
          const vert = Math.max(em?.monte ?? 0, bond.monte);
          const rouge = Math.max(em?.recule ?? 0, bond.recule);
          const lumiere = lumiereDeLigne(em?.tete ?? 0, vert, rouge, em?.egal ?? 0);
          return (
            <li
              key={u}
              data-ligne={u}
              className="multi-ligne candy-card absolute isolate grid grid-cols-[1.4rem_2rem_minmax(0,1fr)_auto_2.6rem] items-center gap-2 px-3"
              style={{
                ...place(c.ordre.indexOf(u)),
                height: `${pas - 0.45}rem`,
                borderColor: u === username ? "var(--candy-gold)" : undefined,
                boxShadow: lumiere ?? undefined,
                transform: em?.secousse ? `translateX(${em.secousse.toFixed(1)}px)` : undefined,
                zIndex: lumiere ? 2 : undefined,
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
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-[inherit]"
                style={{
                  width: `${part(c.scores[u])}%`,
                  background: u === username ? "color-mix(in srgb, var(--candy-gold) 24%, transparent)" : "color-mix(in srgb, var(--foreground) 9%, transparent)",
                }}
              />
              {em?.reflet != null && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
                  <span
                    className="absolute inset-y-0 w-2/5"
                    style={{
                      left: "30%",
                      transform: `translateX(${(em.reflet * 160).toFixed(0)}%) skewX(-20deg)`,
                      background: "linear-gradient(90deg, transparent, color-mix(in srgb, white 70%, transparent), transparent)",
                    }}
                  />
                </span>
              )}
              {depart !== null && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -z-10"
                  style={{
                    left: `${Math.min(part(depart), part(c.scores[u]))}%`,
                    width: `${Math.abs(part(c.scores[u]) - part(depart))}%`,
                    background:
                      c.scores[u] >= depart
                        ? "color-mix(in srgb, var(--foreground) 22%, transparent)"
                        : "repeating-linear-gradient(135deg, color-mix(in srgb, var(--candy-lose) 70%, transparent) 0 5px, color-mix(in srgb, var(--candy-lose) 30%, transparent) 5px 10px)",
                  }}
                />
              )}
              <span className="relative font-mono text-sm font-black text-muted-foreground">
                {rang}
                {apres && bouge !== 0 && !epure && (
                  <span className="absolute -top-2.5 left-0 text-[calc(0.6rem*var(--echelle-texte,1))]" style={{ color: bouge > 0 ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                    {bouge > 0 ? `▲${bouge}` : `▼${-bouge}`}
                  </span>
                )}
              </span>
              <span className="relative">
                <Figure avatar={avatarDe(u)} joueur={u} taille="size-8 text-base" />
              </span>
              <span className="relative flex min-w-0 items-center gap-1.5 font-black">
                <span className="min-w-0 truncate text-sm">{playerName(u)}</span>
                {c.rangs.get(u) === 1 && !(mouvements.premiere && !c.finie) && (
                  <span className="inline-block shrink-0 text-xs" style={em && em.couronne > 1 ? { transform: `scale(${em.couronne.toFixed(2)}) rotate(${((em.couronne - 1) * -25).toFixed(0)}deg)` } : undefined}>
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
              <span className="relative text-right font-mono text-lg font-black">{c.arrondis[u]}</span>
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
