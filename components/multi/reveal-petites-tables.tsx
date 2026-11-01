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
 *
 * Le score aussi est sur le panneau, du début à la fin de la question (Pierre,
 * le 1er novembre 2026) : il s'ouvrait sur un écran à lui, une fois les tuiles
 * parties. La course au classement le fait monter vague par vague, sous la
 * jauge de la part des points (lib/multi/course-au-classement.ts).
 */
export function SceneFace({
  ligne,
  histoire,
  frise,
  trappes,
  course,
  avant,
  mouvements,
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
  course: Course;
  avant: Record<string, number>;
  mouvements: Mouvements;
  elapsed: number;
  joueurs: string[];
  partis: string[];
  username: string;
  avatarDe: (u: string) => string | null;
}) {
  const t = elapsed - frise.vagues;
  const c = etatDeLaCourse(course, avant, joueurs, t);
  const maLigne = mouvements.lignes.find((l) => l.username === username);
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
        score={c.arrondis[u] ?? 0}
        enTete={c.rangs.get(u) === 1 && !(mouvements.premiere && !c.finie)}
        piece={
          c.vague
            ? pieceDe(c.vague, u, ligne)
            : c.finie
              ? { texte: `${signe(ligne.points[u] ?? 0)} cette question`, fond: fondDuTotal(ligne.points[u] ?? 0) }
              : verdictDonne && ligne.vitesse === u
                ? { texte: "⚡", fond: "var(--candy-gold)" }
                : null
        }
        sticker={mouvements.sticker?.username === u && elapsed >= frise.stickerDuTableau ? mouvements.sticker : null}
        moi={u === username}
        parti={partis.includes(u)}
        avatarDe={avatarDe}
      />
    );

  // La part des points de chacun, à l'instant : la jauge suit la course.
  const positifs = [gauche, droite].map((u) => (u ? Math.max(0, c.scores[u] ?? 0) : 0));
  const somme = positifs[0] + positifs[1];
  const part = somme > 0 ? positifs[0] / somme : 0.5;
  const teinte = (u: string | undefined) => (u === username ? "var(--candy-gold)" : "var(--candy-p1)");

  return (
    <div className="duel-rise flex flex-col gap-6">
      <EnTeteDeLaCourse course={course} t={t} username={username} />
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

      {gauche && droite && (
        <div className="flex flex-col gap-1.5" style={{ boxShadow: c.lent ? "0 0 0 4px var(--candy-gold)" : undefined, borderRadius: "999px" }}>
          <div
            className="flex h-7 overflow-hidden rounded-full border-[3px] border-foreground/15"
            role="img"
            aria-label={`${playerName(gauche)} ${Math.round(part * 100)} % des points, ${playerName(droite)} ${100 - Math.round(part * 100)} %`}
          >
            <span className="transition-[width] duration-150" style={{ width: `${part * 100}%`, background: teinte(gauche) }} />
            <span className="flex-1" style={{ background: teinte(droite) }} />
          </div>
          <div className="flex justify-between text-xs font-bold text-muted-foreground">
            <span>{Math.round(part * 100)} % des points</span>
            <span>{100 - Math.round(part * 100)} %</span>
          </div>
        </div>
      )}
      <MonAddition course={course} t={t} username={username} ligne={ligne} rangAvant={maLigne?.rangAvant} rangApres={maLigne?.rangApres} premiere={mouvements.premiere} />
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
  score,
  enTete,
  piece,
  sticker,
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
  /** Le score de la partie, à l'instant : la course le fait monter. */
  score: number;
  enTete: boolean;
  /** La pièce de la vague en cours, ou ce que la question a rapporté une fois la course finie. */
  piece: { texte: string; fond: string } | null;
  /** L'autocollant de rang — prise de tête, remontée, chute —, une fois la course finie. */
  sticker: Mouvements["sticker"];
  moi: boolean;
  parti: boolean;
  avatarDe: (u: string) => string | null;
}) {
  const r = ligne.reponses[u];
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
      {sticker && (
        <span className="absolute -top-6 left-2 flex h-14">
          <Creneau largeur="10rem">
            <Autocollant id={`${ligne.question.id}:tableau:${sticker.titre}`} a={sticker} penche="-6deg" echelle={0.7} />
          </Creneau>
        </span>
      )}
      <Figure avatar={avatarDe(u)} joueur={u} taille="size-24 text-5xl" />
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
      <span data-score={score} className="text-6xl leading-[0.85] tabular-nums" style={{ fontFamily: "var(--font-display)", color: moi ? "var(--candy-gold)" : "var(--candy-p1)" }}>
        {score}
        {enTete && <span className="ml-1 align-top text-3xl">👑</span>}
      </span>
      <Piece piece={piece} grande />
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
