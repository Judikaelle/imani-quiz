"use client";

import { EnTeteDeLaCourse, etatDeLaCourse, fondDuTotal, MonAddition, Piece, pieceDe } from "@/components/multi/course-au-classement";
import { Autocollant, Creneau, emojiDe, Figure, libelleDe, secondes, signe, tuilesDe } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import type { Course } from "@/lib/multi/course-au-classement";
import type { Trappes } from "@/lib/multi/trappes";
import { BulleSi, classesDeLaTuile, etatDeLaTuile, mouvementDuJeton } from "@/components/multi/trappes";
import type { LigneDeRecap } from "@/lib/multi/etat";
import { CHUTE_PAR_FIGURE_MS, type Frise, type Histoire, type mouvementsDe, VEDETTE_EN_PLACE_MS } from "@/lib/multi/reveal";

/**
 * Le projecteur des petites tables — voir `formatDuProjecteur`
 * (lib/multi/reveal.ts) : le face-à-face à deux, une colonne chacun à trois
 * ou quatre, les urnes à cinq ou six. D'après les maquettes retenues par
 * Pierre le 30 octobre 2026.
 *
 * Même règle que la foule : tout ce qui paraît se déduit du temps écoulé
 * (`elapsed`) et de la frise, si bien que tous les écrans montrent la même
 * chose au même instant, et qu'un rechargement retombe au bon endroit.
 */

type Mouvements = ReturnType<typeof mouvementsDe>;

const VERT = "var(--candy-win)";
const ROUGE = "var(--candy-lose)";
const couleurDesPoints = (n: number) => (n > 0 ? VERT : n < 0 ? ROUGE : "var(--muted-foreground)");

/** Le rang d'un podium, à la française. */
const rangEcrit = (r: number) => (r === 1 ? "1er" : `${r}e`);

/** Les joueurs, soi en tête : au face-à-face, on se cherche à gauche. */
function soiDAbord(joueurs: string[], username: string): string[] {
  return joueurs.includes(username) ? [username, ...joueurs.filter((u) => u !== username)] : joueurs;
}

/** L'ordre de chute : les réponses tombent dans l'ordre où elles ont été données. */
function ordreDeChute(ligne: LigneDeRecap, joueurs: string[]): string[] {
  return joueurs.filter((u) => ligne.reponses[u]).sort((a, b) => ligne.reponses[a]!.ms - ligne.reponses[b]!.ms);
}

/**
 * L'autocollant de vedette d'un joueur, collé sur place — son panneau, sa
 * colonne, sa ligne — à son tour (`Frise.enPlace`). Même identifiant que
 * dans la scène des vedettes de la foule : il n'est jamais peint deux fois.
 */
function AutocollantDeVedette({
  ligne,
  histoire,
  frise,
  elapsed,
  username,
  echelle,
}: {
  ligne: LigneDeRecap;
  histoire: Histoire;
  frise: Frise;
  elapsed: number;
  username: string;
  echelle: number;
}) {
  const k = histoire.vedettes.findIndex((v) => v.username === username);
  if (k < 0 || frise.enPlace === null) return null;
  const v = histoire.vedettes[k];
  return (
    <Creneau largeur="9.5rem">
      {elapsed >= frise.enPlace + k * VEDETTE_EN_PLACE_MS && (
        <Autocollant id={`${ligne.question.id}:vedette-${k}:${v.sticker.titre}`} a={v.sticker} penche={k % 2 ? "-6deg" : "7deg"} echelle={echelle} />
      )}
    </Creneau>
  );
}

/** Ce que l'histoire colle sur la proposition qui a pris le troupeau. */
function AutocollantDuTroupeau({ ligne, histoire, trappes, elapsed, echelle }: { ligne: LigneDeRecap; histoire: Histoire; trappes: Trappes; elapsed: number; echelle: number }) {
  if (!histoire.troupeau) return null;
  return (
    <Creneau largeur="9rem">
      {/* Collé quand la tuile tombe — à sa trappe, et non au verdict. */}
      {elapsed >= (trappes.quand[histoire.troupeau.choice] ?? trappes.verdict) + 500 && (
        <Autocollant id={`${ligne.question.id}:troupeau:${histoire.troupeau.sticker.titre}`} a={histoire.troupeau.sticker} penche="7deg" echelle={echelle} />
      )}
    </Creneau>
  );
}

/* ---------------------------------------------------------------------------
   À DEUX — LE FACE-À-FACE
   --------------------------------------------------------------------------- */

/**
 * Un panneau chacun, de part et d'autre des propositions : la figure de
 * chacun se pose sur la sienne, puis le verdict. Il n'y a pas de vedette à
 * tirer de deux personnes — les deux sont à l'écran, et leurs autocollants se
 * collent sur leur panneau. Le photo-finish, quand il a lieu, court dessous,
 * une barre chacun vers son côté.
 */
export function SceneFace({
  ligne,
  histoire,
  frise,
  trappes,
  elapsed,
  joueurs,
  partis,
  username,
  avatarDe,
}: {
  ligne: LigneDeRecap;
  histoire: Histoire;
  frise: Frise;
  /** Quand chaque tuile tombe, et le face-à-face (lib/multi/trappes.ts). */
  trappes: Trappes;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
}) {
  const [gauche, droite] = soiDAbord(joueurs, username);
  const ordre = ordreDeChute(ligne, joueurs);
  const tombe = (u: string) => ligne.reponses[u] !== undefined && elapsed >= frise.tuiles + ordre.indexOf(u) * CHUTE_PAR_FIGURE_MS;
  const verdictDonne = elapsed >= frise.verdict;
  // Le verdict de chacun tombe avec sa tuile : plus tôt quand elle est d'une trappe.
  const decide = (u: string) => {
    const choix = ligne.reponses[u]?.choice;
    return elapsed >= (choix ? (trappes.quand[choix] ?? frise.verdict) : frise.verdict);
  };

  const panneau = (u: string | undefined) =>
    u === undefined ? (
      <div />
    ) : (
      <PanneauDeFace
        u={u}
        ligne={ligne}
        histoire={histoire}
        frise={frise}
        elapsed={elapsed}
        verdictDonne={decide(u)}
        pointsVisibles={verdictDonne}
        moi={u === username}
        parti={partis.includes(u)}
        avatarDe={avatarDe}
      />
    );

  return (
    <div className="duel-rise flex flex-col gap-6">
      <div className="grid items-stretch gap-6 md:grid-cols-[minmax(0,1fr)_22rem_minmax(0,1fr)]">
        {panneau(gauche)}
        {/* L'écart tient la bulle « Si c'est… » d'une tuile sans couvrir la suivante. */}
        <div className="flex flex-col justify-center gap-6">
          {tuilesDe(ligne).map((tuile) => {
            const juste = tuile === ligne.answer || Object.values(ligne.reponses).some((r) => r?.choice === tuile && r.correct);
            const etat = etatDeLaTuile(trappes, tuile, juste, elapsed);
            const jeton = (u: string | undefined, cote: "gauche" | "droite") => {
              if (u === undefined || ligne.reponses[u]?.choice !== tuile || !tombe(u)) return null;
              const m = mouvementDuJeton(ligne, u, etat);
              return (
                <span
                  className={`multi-jeton absolute top-1/2 -translate-y-1/2 ${cote === "gauche" ? "-left-5" : "-right-5"} ${m.className}`}
                  style={m.style}
                  data-joueur={u}
                >
                  <Figure avatar={avatarDe(u)} joueur={u} taille="size-10 text-xl" />
                </span>
              );
            };
            return (
              <div
                key={tuile}
                data-tuile={tuile}
                data-verdict={etat}
                className={`multi-tuile candy-card relative flex min-h-14 items-center px-6 py-2.5 text-sm font-black leading-snug ${classesDeLaTuile(trappes, tuile, juste, elapsed)}`}
              >
                {/* Trois lignes au plus : une proposition longue étirait la
                    colonne, et l'écran défilait. Le texte entier reste au survol. */}
                <span className="line-clamp-3 min-w-0 break-words" title={tuile}>
                  {tuile}
                </span>
                {jeton(gauche, "gauche")}
                {jeton(droite, "droite")}
                <BulleSi trappes={trappes} tuile={tuile} elapsed={elapsed} />
              </div>
            );
          })}
          {histoire.troupeau && (
            <div className="flex h-14 justify-center">
              <AutocollantDuTroupeau ligne={ligne} histoire={histoire} trappes={trappes} elapsed={elapsed} echelle={0.7} />
            </div>
          )}
        </div>
        {panneau(droite)}
      </div>

      {frise.course !== null && elapsed >= frise.course && (
        <div className="duel-rise grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4" data-course="">
          <CouloirDeFace u={gauche} ligne={ligne} elapsed={elapsed} debut={frise.course} sens="gauche" />
          <span className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Photo-finish</span>
          <CouloirDeFace u={droite} ligne={ligne} elapsed={elapsed} debut={frise.course} sens="droite" />
        </div>
      )}
    </div>
  );
}

function PanneauDeFace({
  u,
  ligne,
  histoire,
  frise,
  elapsed,
  verdictDonne,
  pointsVisibles,
  moi,
  parti,
  avatarDe,
}: {
  u: string;
  ligne: LigneDeRecap;
  histoire: Histoire;
  frise: Frise;
  elapsed: number;
  /** Sa tuile s'est décidée : tombée à une trappe, ou allumée au verdict. */
  verdictDonne: boolean;
  /** Les points ne se montrent qu'au verdict, quand toutes les tuiles sont décidées. */
  pointsVisibles: boolean;
  moi: boolean;
  parti: boolean;
  avatarDe: (u: string) => string | null;
}) {
  const r = ligne.reponses[u];
  const points = ligne.points[u] ?? 0;
  return (
    <div
      data-panneau={u}
      className="multi-vedette candy-card relative flex flex-col items-center gap-3 px-5 pb-6 pt-7 text-center"
      style={{
        borderColor: verdictDonne ? (r?.correct ? VERT : ROUGE) : moi ? "var(--candy-gold)" : undefined,
        opacity: parti ? 0.55 : undefined,
      }}
    >
      <span className="absolute -top-6 right-2 flex h-14">
        <AutocollantDeVedette ligne={ligne} histoire={histoire} frise={frise} elapsed={elapsed} username={u} echelle={0.75} />
      </span>
      <Figure avatar={avatarDe(u)} joueur={u} taille="size-28 text-6xl" />
      <span className="text-2xl font-black">
        {playerName(u)}
        {moi && <span className="ml-2 text-sm" style={{ color: "var(--candy-gold)" }}>toi</span>}
        {parti && <span className="ml-2 text-sm font-normal text-muted-foreground">(a quitté)</span>}
      </span>
      <span
        className="inline-flex h-10 items-center rounded-full px-5 text-lg font-black"
        style={verdictDonne ? { background: r?.correct ? VERT : r ? ROUGE : "var(--muted)", color: "var(--candy-ink)" } : undefined}
      >
        {verdictDonne ? (r ? (r.correct ? "Juste" : "Raté") : "Sans réponse") : ""}
      </span>
      <div className="flex flex-wrap justify-center gap-2 text-sm font-bold text-muted-foreground">
        {r && <span className="rounded-full bg-foreground/5 px-3 py-1">{secondes(r.ms)}</span>}
        <span className="rounded-full bg-foreground/5 px-3 py-1">
          {emojiDe(r?.confidence)} {libelleDe(r?.confidence)}
        </span>
      </div>
      <span className="text-6xl leading-none" style={{ fontFamily: "var(--font-display)", color: couleurDesPoints(points), opacity: pointsVisibles ? 1 : 0 }}>
        {signe(points)}
        {ligne.vitesse === u ? " ⚡" : ""}
      </span>
    </div>
  );
}

/** La barre d'un joueur au photo-finish : elle part du milieu et court vers son côté. */
function CouloirDeFace({ u, ligne, elapsed, debut, sens }: { u: string | undefined; ligne: LigneDeRecap; elapsed: number; debut: number; sens: "gauche" | "droite" }) {
  const r = u === undefined ? undefined : ligne.reponses[u];
  if (!u || !r) return <span />;
  const part = Math.min(1, r.ms / ligne.limitMs);
  const parti = elapsed >= debut + 300;
  const arrive = elapsed >= debut + 2_300;
  const temps = (
    <span className="shrink-0 font-mono text-xs text-muted-foreground">
      {secondes(r.ms)}
      {arrive && ligne.vitesse === u ? " ⚡" : ""}
    </span>
  );
  return (
    <span className={`flex items-center gap-3 ${sens === "gauche" ? "flex-row" : "flex-row-reverse"}`} data-couloir={u}>
      {temps}
      <span className="relative h-5 flex-1 overflow-hidden rounded-full bg-foreground/10">
        <span
          className={`multi-couloir__barre absolute inset-y-0 rounded-full ${sens === "gauche" ? "right-0" : "left-0"}`}
          style={{
            width: parti ? `${part * 100}%` : "0%",
            transitionDuration: `${Math.round(2_000 * part)}ms`,
            background: r.correct ? VERT : "color-mix(in srgb, var(--candy-lose) 70%, var(--card))",
          }}
        />
      </span>
    </span>
  );
}

/**
 * Le score, à deux : les deux totaux en grand, ce que la question a rapporté
 * à chacun, et une jauge de la part des points. Les pastilles disent où l'on
 * en est de la partie.
 */
export function SceneScoreFace({
  questionId,
  ligne,
  course,
  avant,
  mouvements,
  frise,
  elapsed,
  joueurs,
  partis,
  username,
  avatarDe,
  index,
  total,
}: {
  questionId: string;
  ligne: LigneDeRecap;
  /** La course au classement : les points arrivent en vagues (lib/multi/course-au-classement.ts). */
  course: Course;
  avant: Record<string, number>;
  mouvements: Mouvements;
  frise: Frise;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
  /** La question montrée, et le nombre de questions de la partie. */
  index: number;
  total: number;
}) {
  const t = elapsed - frise.vagues;
  const c = etatDeLaCourse(course, avant, joueurs, t);
  const ordre = soiDAbord(joueurs, username).slice(0, 2);
  const ligneDe = (u: string) => mouvements.lignes.find((l) => l.username === u);
  const score = (u: string) => c.arrondis[u] ?? 0;
  const positifs = ordre.map((u) => Math.max(0, c.scores[u] ?? 0));
  const somme = positifs[0] + (positifs[1] ?? 0);
  const part = somme > 0 ? positifs[0] / somme : 0.5;
  const teinte = (u: string) => (u === username ? "var(--candy-gold)" : "var(--candy-p1)");
  const restantes = total - index - 1;

  const moi = ligneDe(username);
  return (
    <div className="duel-rise flex flex-col gap-6">
      <EnTeteDeLaCourse course={course} t={t} username={username} />
      <ol aria-label="Classement provisoire" className="grid grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)] items-center gap-4">
        {ordre.map((u, k) => {
          const l = ligneDe(u);
          const gain = l ? l.apres - l.avant : 0;
          const piece = c.vague ? pieceDe(c.vague, u, ligne) : c.finie ? { texte: `${signe(gain)} cette question`, fond: fondDuTotal(gain) } : null;
          const cote = (
            <li
              key={u}
              data-ligne={u}
              className="relative flex flex-col items-center gap-2 text-center"
              style={{ opacity: partis.includes(u) ? 0.55 : undefined, gridColumn: k === 0 ? 1 : 3, gridRow: 1 }}
            >
              <Figure avatar={avatarDe(u)} joueur={u} taille="size-28 text-6xl" />
              <span className="text-2xl font-black">{playerName(u)}</span>
              <span className="text-[8rem] leading-[0.8] tabular-nums" style={{ fontFamily: "var(--font-display)", color: teinte(u) }}>
                {score(u)}
              </span>
              <Piece piece={piece} grande />
              {mouvements.sticker?.username === u && (
                <span className="absolute -top-4 right-0 flex h-14">
                  <Creneau largeur="10rem">
                    {elapsed >= frise.stickerDuTableau && (
                      <Autocollant id={`${questionId}:tableau:${mouvements.sticker.titre}`} a={mouvements.sticker} penche="8deg" echelle={0.75} />
                    )}
                  </Creneau>
                </span>
              )}
            </li>
          );
          return cote;
        })}
        <li aria-hidden="true" className="flex flex-col items-center gap-3" style={{ gridColumn: 2, gridRow: 1 }}>
          <span className="text-5xl text-muted-foreground" style={{ fontFamily: "var(--font-display)" }}>
            contre
          </span>
          <span className="flex gap-1.5">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="size-3.5 rounded-full" style={{ background: i <= index ? "var(--foreground)" : "var(--border)" }} />
            ))}
          </span>
          <span className="text-xs font-bold text-muted-foreground">
            {restantes > 0 ? `encore ${restantes} question${restantes > 1 ? "s" : ""}` : "dernière question"}
          </span>
        </li>
      </ol>

      {ordre.length === 2 && (
        <div className="flex flex-col gap-1.5">
          <div
            className="flex h-7 overflow-hidden rounded-full border-[3px] border-foreground/15"
            role="img"
            aria-label={`${playerName(ordre[0])} ${Math.round(part * 100)} % des points, ${playerName(ordre[1])} ${100 - Math.round(part * 100)} %`}
          >
            <span className="transition-[width] duration-150" style={{ width: `${part * 100}%`, background: teinte(ordre[0]) }} />
            <span className="flex-1" style={{ background: teinte(ordre[1]) }} />
          </div>
          <div className="flex justify-between text-xs font-bold text-muted-foreground">
            <span>{Math.round(part * 100)} % des points</span>
            <span>{100 - Math.round(part * 100)} %</span>
          </div>
        </div>
      )}
      <MonAddition
        course={course}
        t={t}
        username={username}
        ligne={ligne}
        rangAvant={moi?.rangAvant}
        rangApres={moi?.rangApres}
        premiere={mouvements.premiere}
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------
   À TROIS OU QUATRE — UNE COLONNE CHACUN
   --------------------------------------------------------------------------- */

/**
 * Une colonne par joueur : sa figure, son choix, son temps, sa certitude, ses
 * points. Chacun y est la vedette de sa colonne, et les autocollants s'y
 * collent. La foule tient dans une bande, au-dessus : une pastille par
 * proposition, avec les figures de qui l'a choisie — c'est là que se colle
 * le troupeau.
 */
export function SceneColonnes({
  ligne,
  histoire,
  frise,
  trappes,
  elapsed,
  joueurs,
  partis,
  username,
  avatarDe,
}: {
  ligne: LigneDeRecap;
  histoire: Histoire;
  frise: Frise;
  /** Quand chaque tuile tombe, et le face-à-face (lib/multi/trappes.ts). */
  trappes: Trappes;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
}) {
  const ordre = ordreDeChute(ligne, joueurs);
  const tombe = (u: string) => ligne.reponses[u] !== undefined && elapsed >= frise.tuiles + ordre.indexOf(u) * CHUTE_PAR_FIGURE_MS;
  const verdictDonne = elapsed >= frise.verdict;
  const tuiles = tuilesDe(ligne);
  // La colonne de chacun prend son verdict avec sa tuile : plus tôt quand elle est d'une trappe.
  const decide = (u: string) => {
    const choix = ligne.reponses[u]?.choice;
    return elapsed >= (choix ? (trappes.quand[choix] ?? frise.verdict) : frise.verdict);
  };

  return (
    <div className="duel-rise flex flex-col gap-7">
      <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${tuiles.length}, minmax(0, 1fr))` }}>
        {tuiles.map((tuile) => {
          const ici = ordre.filter((u) => ligne.reponses[u]!.choice === tuile);
          const juste = tuile === ligne.answer || ici.some((u) => ligne.reponses[u]!.correct);
          const etat = etatDeLaTuile(trappes, tuile, juste, elapsed);
          return (
            <div
              key={tuile}
              data-tuile={tuile}
              data-verdict={etat}
              className={`multi-tuile candy-card relative flex min-h-14 items-center gap-2 px-3 py-2 ${classesDeLaTuile(trappes, tuile, juste, elapsed)}`}
            >
              <span className="min-w-0 flex-1 truncate text-sm font-black" title={tuile}>
                {tuile}
              </span>
              <span className="flex shrink-0 gap-1">
                {ici.map((u) => {
                  if (!tombe(u)) return null;
                  const m = mouvementDuJeton(ligne, u, etat);
                  return (
                    <span key={u} className={`multi-jeton ${m.className}`} style={m.style} data-joueur={u}>
                      <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
                    </span>
                  );
                })}
              </span>
              {histoire.troupeau?.choice === tuile && (
                <span className="absolute -top-7 right-0 flex h-12">
                  <AutocollantDuTroupeau ligne={ligne} histoire={histoire} trappes={trappes} elapsed={elapsed} echelle={0.6} />
                </span>
              )}
              <BulleSi trappes={trappes} tuile={tuile} elapsed={elapsed} />
            </div>
          );
        })}
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${joueurs.length}, minmax(0, 1fr))` }}>
        {joueurs.map((u) => {
          const r = ligne.reponses[u];
          const points = ligne.points[u] ?? 0;
          const parti = partis.includes(u);
          return (
            <div
              key={u}
              data-colonne={u}
              className="multi-vedette candy-card relative flex min-w-0 flex-col items-center gap-2 px-3 pb-3 pt-5 text-center"
              style={{
                borderColor: decide(u) ? (r?.correct ? VERT : ROUGE) : u === username ? "var(--candy-gold)" : undefined,
                opacity: parti ? 0.55 : undefined,
              }}
            >
              <span className="absolute -top-6 right-0 flex h-12">
                <AutocollantDeVedette ligne={ligne} histoire={histoire} frise={frise} elapsed={elapsed} username={u} echelle={0.65} />
              </span>
              <Figure avatar={avatarDe(u)} joueur={u} taille="size-20 text-4xl" />
              <span className="max-w-full truncate text-lg font-black">
                {playerName(u)}
                {parti && <span className="ml-1 text-xs font-normal text-muted-foreground">(a quitté)</span>}
              </span>
              <span
                className="flex min-h-11 w-full items-center justify-center rounded-xl px-2 py-1.5 text-sm font-black"
                style={
                  decide(u) && r
                    ? { background: r.correct ? VERT : ROUGE, color: "var(--candy-ink)" }
                    : { background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }
                }
              >
                <span className="line-clamp-2 break-words">{r ? (tombe(u) ? r.choice : "…") : "Sans réponse"}</span>
              </span>
              <span className="flex flex-col items-center text-xs font-bold text-muted-foreground">
                {r && <span>{secondes(r.ms)}</span>}
                <span>
                  {emojiDe(r?.confidence)} {libelleDe(r?.confidence)}
                </span>
              </span>
              <span className="text-[2.75rem] leading-none" style={{ fontFamily: "var(--font-display)", color: couleurDesPoints(points), opacity: verdictDonne ? 1 : 0 }}>
                {signe(points)}
                {ligne.vitesse === u ? " ⚡" : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Le score, à trois ou quatre : un podium de marches, à la hauteur des
 * scores. Elles glissent à leur nouvelle place au reclassement — le premier au
 * milieu, le deuxième à sa gauche, le troisième à sa droite, le quatrième au
 * bout.
 */
export function ScenePodium({
  questionId,
  ligne,
  course,
  avant,
  mouvements,
  frise,
  elapsed,
  partis,
  username,
  avatarDe,
}: {
  questionId: string;
  ligne: LigneDeRecap;
  /** La course au classement : les points arrivent en vagues (lib/multi/course-au-classement.ts). */
  course: Course;
  avant: Record<string, number>;
  mouvements: Mouvements;
  frise: Frise;
  elapsed: number;
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
}) {
  const apres = elapsed >= frise.reclassement;
  const t = elapsed - frise.vagues;
  const joueurs = mouvements.lignes.map((l) => l.username);
  const c = etatDeLaCourse(course, avant, joueurs, t);
  // Les marches suivent la course : chaque croisement échange deux colonnes.
  const classes = c.ordre;
  // Le podium : le premier au milieu, puis de part et d'autre.
  const emplacements = [1, 0, 2, 3].filter((i) => i < classes.length);
  const place = (u: string) => emplacements.indexOf(classes.indexOf(u));
  // Les hauteurs se règlent sur toute la course, pas sur l'instant : une marche ne rapetisse pas quand une autre grandit.
  const { haut, bas } = course.bornes;
  // Assez haute, la plus basse, pour porter son score et son rang l'un sous l'autre.
  const hauteur = (s: number) => 6.5 + (haut === bas ? 6 : (7.5 * (s - bas)) / (haut - bas));
  const LARGEUR = 13;
  const ECART = 1.5;

  const maLigne = mouvements.lignes.find((l) => l.username === username);
  return (
    <div className="duel-rise flex flex-col">
      <EnTeteDeLaCourse course={course} t={t} username={username} />
      <div className="flex justify-center">
        <ol
          aria-label="Classement provisoire"
          className="relative rounded-3xl transition-shadow"
          style={{
            height: "23rem",
            width: `${classes.length * LARGEUR + (classes.length - 1) * ECART}rem`,
            boxShadow: c.lent ? "0 0 0 4px var(--candy-gold), 0 0 34px color-mix(in srgb, var(--candy-gold) 45%, transparent)" : undefined,
          }}
        >
        {mouvements.lignes.map((l) => {
          const gain = l.apres - l.avant;
          const bouge = l.rangAvant - l.rangApres;
          const rang = apres ? l.rangApres : mouvements.premiere && !c.finie ? null : (c.rangs.get(l.username) ?? null);
          const moi = l.username === username;
          const piece = c.vague ? pieceDe(c.vague, l.username, ligne) : c.finie ? { texte: signe(gain), fond: fondDuTotal(gain) } : null;
          return (
            <li
              key={l.username}
              data-ligne={l.username}
              className="absolute bottom-0 flex flex-col items-center gap-2 transition-[left] duration-[600ms]"
              style={{ left: `${place(l.username) * (LARGEUR + ECART)}rem`, width: `${LARGEUR}rem`, opacity: partis.includes(l.username) ? 0.55 : undefined }}
            >
              <Piece piece={piece} />
              <Figure avatar={avatarDe(l.username)} joueur={l.username} taille="size-20 text-4xl" />
              <span className="flex max-w-full items-center gap-1.5 truncate text-lg font-black">
                {playerName(l.username)}
                {apres && bouge !== 0 && (
                  <span className="text-xs" style={{ color: bouge > 0 ? VERT : ROUGE }}>
                    {bouge > 0 ? `▲${bouge}` : `▼${-bouge}`}
                  </span>
                )}
              </span>
              <span
                className="relative flex w-full flex-col items-center justify-between rounded-t-3xl rounded-b-lg border-4 py-3 transition-[height] duration-150"
                style={{
                  height: `${hauteur(c.scores[l.username])}rem`,
                  borderColor: moi ? "var(--candy-gold)" : "color-mix(in srgb, var(--foreground) 14%, transparent)",
                  background: moi ? "color-mix(in srgb, var(--candy-gold) 30%, var(--card))" : "var(--card)",
                  boxShadow: "0 6px 0 var(--candy-shadow)",
                }}
              >
                <span className="text-5xl leading-none tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
                  {c.arrondis[l.username]}
                </span>
                {rang !== null && <span className="text-sm font-black text-muted-foreground">{rangEcrit(rang)}</span>}
              </span>
              {/* En haut de la colonne, à côté du gain : sur la marche, il
                  couvrait le score. */}
              {mouvements.sticker?.username === l.username && (
                <span className="absolute -right-8 top-0 flex h-14">
                  <Creneau largeur="9rem">
                    {elapsed >= frise.stickerDuTableau && (
                      <Autocollant id={`${questionId}:tableau:${mouvements.sticker.titre}`} a={mouvements.sticker} penche="8deg" echelle={0.65} />
                    )}
                  </Creneau>
                </span>
              )}
            </li>
          );
        })}
        </ol>
      </div>
      <MonAddition
        course={course}
        t={t}
        username={username}
        ligne={ligne}
        rangAvant={maLigne?.rangAvant}
        rangApres={maLigne?.rangApres}
        premiere={mouvements.premiere}
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------
   À CINQ OU SIX — LES URNES
   --------------------------------------------------------------------------- */

/**
 * Les propositions en colonnes, où les figures tombent en grand avec leur
 * nom : à cinq ou six, quatre tuiles en carré laissaient les figures toutes
 * petites, et la place sous elles vide. Les vedettes n'ont pas de scène : leurs
 * autocollants iront sur leur ligne du tableau (`SceneTableau`, `question`).
 */
export function SceneUrnes({
  ligne,
  histoire,
  frise,
  trappes,
  elapsed,
  joueurs,
  partis,
  username,
  avatarDe,
}: {
  ligne: LigneDeRecap;
  histoire: Histoire;
  frise: Frise;
  /** Quand chaque tuile tombe, et le face-à-face (lib/multi/trappes.ts). */
  trappes: Trappes;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
}) {
  const ordre = ordreDeChute(ligne, joueurs);
  const muets = joueurs.filter((u) => !ligne.reponses[u]);
  const tombe = (u: string) => elapsed >= frise.tuiles + ordre.indexOf(u) * CHUTE_PAR_FIGURE_MS;
  const toutesTombees = elapsed >= frise.tuiles + ordre.length * CHUTE_PAR_FIGURE_MS;
  const tuiles = tuilesDe(ligne);

  return (
    <div className="duel-rise flex flex-col gap-4">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${tuiles.length}, minmax(0, 1fr))` }}>
        {tuiles.map((tuile) => {
          const ici = ordre.filter((u) => ligne.reponses[u]!.choice === tuile);
          const juste = tuile === ligne.answer || ici.some((u) => ligne.reponses[u]!.correct);
          const etat = etatDeLaTuile(trappes, tuile, juste, elapsed);
          return (
            <div
              key={tuile}
              data-tuile={tuile}
              data-verdict={etat}
              className={`multi-tuile candy-card relative flex min-h-[18rem] min-w-0 flex-col ${classesDeLaTuile(trappes, tuile, juste, elapsed)}`}
            >
              <div className="flex items-start justify-between gap-2 border-b-[3px] border-foreground/10 px-3 pb-2.5 pt-3">
                <span className="line-clamp-3 min-w-0 break-words text-sm font-black" title={tuile}>
                  {tuile}
                </span>
                <span className="font-mono text-sm font-black text-muted-foreground">{toutesTombees ? ici.length : ""}</span>
              </div>
              <div className="grid flex-1 grid-cols-2 content-end justify-items-center gap-x-1 gap-y-3 px-2 pb-3 pt-3">
                {ici.map((u) => {
                  if (!tombe(u)) return null;
                  const m = mouvementDuJeton(ligne, u, etat);
                  return (
                    <span key={u} className={`multi-jeton flex min-w-0 max-w-full flex-col items-center gap-1 ${m.className}`} style={m.style} data-joueur={u}>
                      <span className="relative">
                        <span className="rounded-full" style={u === username ? { boxShadow: "0 0 0 3px var(--candy-gold)", display: "inline-flex" } : undefined}>
                          <Figure avatar={avatarDe(u)} joueur={u} taille="size-14 text-3xl" />
                        </span>
                        <span className="absolute -bottom-1.5 -right-2 text-base" title={libelleDe(ligne.reponses[u]!.confidence)}>
                          {emojiDe(ligne.reponses[u]!.confidence)}
                        </span>
                      </span>
                      <span className="max-w-full truncate text-xs font-bold">{playerName(u)}</span>
                    </span>
                  );
                })}
              </div>
              {histoire.troupeau?.choice === tuile && (
                <span className="absolute -right-3 top-14 flex h-14">
                  <AutocollantDuTroupeau ligne={ligne} histoire={histoire} trappes={trappes} elapsed={elapsed} echelle={0.65} />
                </span>
              )}
              <BulleSi trappes={trappes} tuile={tuile} elapsed={elapsed} />
            </div>
          );
        })}
      </div>
      {muets.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Sans réponse&nbsp;:
          {muets.map((u) => (
            <span key={u} className="flex items-center gap-1 font-bold" style={{ opacity: partis.includes(u) ? 0.55 : 1 }}>
              <Figure avatar={avatarDe(u)} joueur={u} taille="size-7 text-sm" />
              {playerName(u)}
              {partis.includes(u) && <span className="font-normal">(a quitté)</span>}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
