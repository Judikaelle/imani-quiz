"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { enTexte } from "@/lib/apparence";
import { emojiDe, signe } from "@/components/multi/reveal-pieces";
import { AnnonceVivante } from "@/components/quiz/annonce-vivante";
import type { LigneDeRecap } from "@/lib/multi/etat";
import {
  type CleDeVague,
  type Course,
  evenementAffiche,
  miseEnPhrase,
  ordreDansLaCourse,
  phraseDe,
  placeDansLaCourse,
  scoresDansLaCourse,
  vagueEnCours,
  type VagueDeCourse,
} from "@/lib/multi/course-au-classement";
import { rangsDe } from "@/lib/multi/reveal";

/**
 * Ce que le projecteur montre de la course au classement — le classement à
 * côté des tuiles, le score sur chaque panneau à deux : la vague en cours,
 * ses pièces, les dépassements en toutes lettres et ma propre addition.
 *
 * Le calcul est dans lib/multi/course-au-classement.ts, où il est testé ;
 * ici, on ne fait que le lire à l'instant `t`, en millisecondes depuis le
 * départ de la course.
 */

/** Le fond d'une pièce qui ne dit ni gain ni perte : assez clair pour l'encre. */
export const GRIS = "var(--muted-foreground)";

/** Le fond de la pièce d'une question entière, une fois la course finie. */
export const fondDuTotal = (n: number) => (n > 0 ? "var(--candy-win)" : n < 0 ? "var(--candy-lose)" : GRIS);

const TEINTES: Record<CleDeVague, string> = {
  retard: "var(--candy-lose)",
  reponse: "var(--candy-p1)",
  mise: "var(--candy-magic)",
  chrono: "var(--candy-gold)",
  serie: "var(--candy-p2)",
};

/** Où en est la course : les scores (non arrondis, pour que les barres glissent), l'ordre, les rangs, la vague. */
export function etatDeLaCourse(course: Course, avant: Record<string, number>, joueurs: string[], t: number) {
  const scores = scoresDansLaCourse(course, avant, joueurs, Math.min(Math.max(t, 0), course.duree));
  const arrondis: Record<string, number> = {};
  for (const u of joueurs) arrondis[u] = Math.round(scores[u]);
  return {
    scores,
    arrondis,
    ordre: ordreDansLaCourse(course, scores),
    rangs: rangsDe(arrondis, joueurs),
    vague: t >= 0 ? vagueEnCours(course, t) : null,
    finie: t >= course.duree,
    lent: course.ralenti !== null && t >= course.ralenti.de && t < course.ralenti.a,
  };
}

/** La pièce qu'une vague apporte à un joueur : « +10 », « −5 🎯 », « +1 ⚡ ». Rien quand elle ne le touche pas. */
export function pieceDe(v: VagueDeCourse, u: string, ligne: LigneDeRecap): { texte: string; fond: string } | null {
  const d = v.delta[u];
  if (!d) return null;
  const marque = v.cle === "mise" ? emojiDe(ligne.reponses[u]?.confidence) : v.cle === "chrono" ? "⚡" : v.cle === "serie" ? "🔥" : v.cle === "retard" ? "⏱" : "";
  // Une mauvaise réponse rapporte encore sa base : en vert, elle passerait pour une bonne.
  const fond = d < 0 ? "var(--candy-lose)" : v.cle === "reponse" && d < 10 ? GRIS : "var(--candy-win)";
  return { texte: `${signe(d)}${marque ? ` ${marque}` : ""}`, fond };
}

/** La pastille d'une pièce, sur une ligne ou une colonne. */
export function Piece({ piece, grande = false }: { piece: { texte: string; fond: string } | null; grande?: boolean }) {
  return (
    <span
      data-piece=""
      className={`inline-flex items-center whitespace-nowrap rounded-full font-mono font-black transition-opacity ${grande ? "h-9 px-4" : "h-7 px-2.5 text-sm"}`}
      style={{ opacity: piece ? 1 : 0, background: piece?.fond ?? "transparent", color: "var(--candy-ink)" }}
    >
      {piece?.texte ?? "±0"}
    </span>
  );
}

/**
 * Au-dessus du tableau : la vague et sa règle, puis ce qui vient de se passer.
 * La hauteur est tenue même vide, pour que le tableau ne saute pas.
 */
export function EnTeteDeLaCourse({ course, t, username }: { course: Course; t: number; username: string }) {
  const m = useT().multi.course;
  const vague = t >= 0 ? vagueEnCours(course, t) : null;
  const e = t >= 0 ? evenementAffiche(course, t) : null;
  const lent = course.ralenti !== null && t >= course.ralenti.de && t < course.ralenti.a;
  const signeDe = e ? (e.type === "tete" || e.type === "egaliteTete" ? "👑" : e.type === "egalite" ? "=" : e.recule ? "▼" : "▲") : "";
  const couleur = !e
    ? undefined
    : e.type === "tete" || e.type === "egaliteTete"
      ? "var(--candy-gold)"
      : e.type === "depasse"
        ? e.recule
          ? "var(--candy-lose)"
          : "var(--candy-win)"
        : undefined;
  // PAS DE RÉGION VIVANTE ICI, et les signes sont masqués à la lecture. Ce fil
  // l'était : chaque vague et chaque dépassement y passaient, précédés de
  // « 👑 », « ▲ » ou « ◀◀ ralenti », que le lecteur d'écran prononce par leur
  // nom — en rafale, pendant toute la révélation. Ce qui se dit, c'est ma
  // place, sous le tableau (MonAddition ; audit d'accessibilité du
  // 20 novembre 2026).
  return (
    <div className="mb-3 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1" data-course-vague={vague?.cle ?? ""}>
      {vague && (
        <span key={vague.cle} className="multi-annonce flex items-center gap-2">
          <span className="rounded-full px-3 py-1 text-sm font-black" style={{ background: TEINTES[vague.cle], color: "var(--candy-ink)" }}>
            {m.vagues[vague.cle].nom}
          </span>
          <span className="text-xs font-bold text-muted-foreground">{vague.cle === "mise" && vague.mises.length > 0 ? vague.mises.map((x) => miseEnPhrase(x, m)).join(" · ") : m.vagues[vague.cle].regle}</span>
        </span>
      )}
      <span className="ml-auto flex items-center gap-2">
        {lent && (
          <span
            aria-hidden="true"
            className="duel-pulse rounded-full px-3 py-1 text-xs font-black uppercase tracking-[0.14em]"
            style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}
          >
            {m.ralenti}
          </span>
        )}
        {e && (
          <span key={`${e.t}`} data-course-fil="" className="multi-annonce text-right text-sm font-black" style={{ color: enTexte(couleur) }}>
            <span aria-hidden="true">{signeDe}</span> {phraseDe(e, username, m.phrases)}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * Sous le tableau, mon addition : chaque vague y pose ma pièce, puis le total
 * et la place. Pour qui joue — un spectateur n'a rien à additionner.
 */
export function MonAddition({
  course,
  t,
  username,
  ligne,
  rangAvant,
  rangApres,
  premiere,
}: {
  course: Course;
  t: number;
  username: string;
  ligne: LigneDeRecap;
  rangAvant: number | undefined;
  rangApres: number | undefined;
  premiere: boolean;
}) {
  const m = useT().multi.course;
  if (rangApres === undefined) return null;
  const pieces = course.vagues
    .filter((v) => t >= v.debut && v.delta[username])
    .map((v) => ({ cle: v.cle, nom: v.cle === "reponse" ? m.reponseCourt : null, piece: pieceDe(v, username, ligne)! }));
  const finie = t >= course.duree;
  const total = course.vagues.reduce((a, v) => a + (v.delta[username] ?? 0), 0);
  const place = finie && rangAvant !== undefined ? placeDansLaCourse({ rangAvant, rangApres, premiere }, m.place) : null;
  // MA PLACE SE DIT, dans une région vivante montée dès le départ de la course
  // — c'est la seule phrase de la révélation qui me regarde, et elle restait
  // muette (audit d'accessibilité du 20 novembre 2026). Sans flèche ni
  // exposant : voir placeDansLaCourse.
  const annonce = <AnnonceVivante texte={place?.parlee ?? ""} />;
  // Rien à additionner avant la première vague : la place reste tenue, sans « Toi » seul.
  if (pieces.length === 0 && !finie) return <div className="mt-3 min-h-9">{annonce}</div>;
  return (
    <div className="mt-3 flex min-h-9 flex-wrap items-center gap-2 text-sm" data-mon-addition="">
      {annonce}
      <span className="font-black text-muted-foreground">{m.toi}</span>
      {pieces.map(({ cle, nom, piece }) => (
        <span key={cle} className="multi-gommette inline-flex h-7 items-center rounded-full px-2.5 font-mono font-black" style={{ background: piece.fond, color: "var(--candy-ink)" }}>
          {nom ? `${nom} ` : ""}
          {piece.texte}
        </span>
      ))}
      {finie && pieces.length > 1 && (
        <span className="multi-gommette inline-flex h-7 items-center rounded-full px-2.5 font-mono font-black" style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}>
          = {signe(total)}
        </span>
      )}
      {place && (
        // À l'écran seulement : la région vivante ci-dessus la dit déjà, en
        // toutes lettres.
        <span aria-hidden="true" className="multi-annonce ml-1 font-black" style={{ color: rangApres === 1 ? "var(--candy-gold)" : undefined }}>
          {place.affichee}
          {place.fleche && ` ${place.fleche}`}
        </span>
      )}
    </div>
  );
}
