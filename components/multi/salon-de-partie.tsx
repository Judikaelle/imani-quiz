"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { AtelierDeFigure } from "@/components/figure/atelier";
import { FigureDuJoueur } from "@/components/figure/figure";
import { garderMaFigure } from "@/components/figure/ma-figure";
import { MenuDePlace } from "@/components/multi/menu-de-place";
import { CodeCard } from "@/components/quiz/duel-menu";
import { Crans } from "@/components/quiz/crans";
import type { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TutoDesPoints } from "@/components/quiz/tuto-des-points";
import { playerName } from "@/lib/duel/display";
import { encoderFigure, type Figure, figureDe } from "@/lib/figure/figure";
import { caractereDe, estBot } from "@/lib/multi/bots";
import { cransAvec } from "@/lib/multi/reglages-du-salon";
import { MULTI_MIN_JOUEURS } from "@/lib/multi/regles";
import { setSalon } from "@/lib/nav/partie";

/**
 * Le salon d'une partie à plusieurs — Multijoueur, Battle Royale, Playoffs —,
 * et le seul écran avant elle.
 *
 * Ils étaient trois, recopiés aux trois quarts : les places, la figure
 * retenue, les bots, le lancement, la sortie. Chaque retouche se faisait
 * trois fois, et une copie oubliée finissait par mentir — c'est arrivé au
 * bouton « Quitter » en pleine partie, qui promettait que la partie
 * continuerait quand partir l'arrêtait (audit du 30 septembre 2026,
 * constat 36). Il n'y en a plus qu'un, réglé par mode.
 *
 * LA CONFIGURATION S'Y EST FONDUE, le 30 octobre 2026 (la maquette A, choisie
 * par Pierre) : un écran de réglages, puis un salon qui savait déjà les
 * retoucher, deux « Lancer la partie » d'affilée, les bots réglés deux fois.
 * Le salon s'ouvre désormais d'emblée (components/multi/ouverture-du-salon.tsx)
 * et porte tout : le format, les crans, les bots, les matières. L'hôte les
 * règle à même les tuiles, chaque geste part aussitôt ; les invités les lisent
 * — elles peuvent encore changer sous leurs yeux.
 *
 * Deux tables, parce que deux tailles : huit places dessinées une à une, la
 * vide comprise — on voit qui manque —, ou une tablée de cinquante, où ne
 * s'affichent que les présents et où le reste se compte.
 *
 * Retouché le 14 octobre 2026, à la demande de Pierre : plus de « Quitter le
 * salon » — on part par le menu de pause ou la barre système, dont la
 * confirmation dit déjà ce que le départ coûte — ni de texte d'aide sous le
 * lancement, sauf en royale, où il est la règle du mode et n'est écrit nulle
 * part ailleurs avant de jouer ; la figure se retouche depuis sa propre place.
 */

export interface JoueurDuSalon {
  username: string;
  avatar: string | null;
}

export interface LancementDuSalon {
  /** « Lancer la partie », « Lancer la royale »… */
  libelle: string;
  /** Ce que l'hôte lance, pour qui l'attend : « la partie », « la royale »… */
  quoi: string;
  /**
   * La couleur du bouton. L'or est celle de la Battle Royale : son rouge
   * d'origine — le jeton du FAUX — peignait ce bouton exactement comme
   * « Quitter » juste à côté ; l'or est la couleur du dernier debout, et
   * l'encre sombre, parce que du blanc sur cet or ne passe aucun contraste.
   */
  teinte: "victoire" | "or";
  onLancer: () => void;
}

/**
 * Un réglage du salon, en tuile : sa valeur en grand, et ses crans pour
 * l'hôte. `regler` part au serveur à chaque geste ; la tuile montre le choix
 * tout de suite, et reprend la valeur de la partie quand la réponse arrive.
 */
export interface TuileDuSalon {
  cle: string;
  nom: string;
  /** Le nom du groupe de crans — celui que lisent le lecteur d'écran et les parcours. */
  etiquette: string;
  options: readonly (string | number)[];
  valeur: string | number;
  libelle?: (valeur: string | number) => string;
  note?: string;
  /** Pour les bots : à la table, ou à remplir l'arène — la note se dit dans la langue de l'écran. */
  mode?: "multi" | "royale";
  regler: (valeur: string | number) => Promise<unknown>;
}

/** Les matières : ce qu'elles sont, et de quoi les changer pour l'hôte. */
export interface MatieresDuSalon {
  resume: string;
  /** Absent pour les invités, et pour un compte de démonstration, qui n'a pas de matières. */
  editeur?: ReactNode;
}

/** Ce que fait un bot, dans la langue de l'écran (le nom du bot, lui, ne change pas). */
const roleDe = (m: { rolesDesBots: Record<string, string> }, username: string) => {
  const c = caractereDe(username);
  return c ? (m.rolesDesBots[c.id] ?? c.role) : "";
};

const BOUTON_DE_LANCEMENT = {
  victoire: { background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#fff" },
  or: { background: "var(--candy-gold)", color: "var(--candy-ink)", borderColor: "rgba(0,0,0,0.25)" },
} as const;

export function SalonDePartie({
  surtitre,
  titre,
  accroche,
  teinte,
  teinteDesPlaces = "var(--candy-p1)",
  tuiles,
  matieres,
  erreur,
  joueurs,
  hostUsername,
  username,
  code,
  plafond,
  tablee = false,
  retirerBot,
  choisirFigure,
  playFx,
  lancement,
  regle,
  tuto = false,
  avantLaTable,
  retirerLesPersonnes = false,
}: {
  /** « Salon », « Salon des Playoffs » : au-dessus du titre, dans le même titre d'écran. */
  surtitre: string;
  /** Ce qui se joue : « Partie rapide », « Playoffs BO3 », « Battle Royale ». */
  titre: string;
  accroche: string;
  /** La couleur du mode. */
  teinte: string;
  /** Celle des places prises. */
  teinteDesPlaces?: string;
  tuiles: TuileDuSalon[];
  matieres?: MatieresDuSalon;
  /** Un refus du serveur à dire — un format qui ne peut plus changer, par exemple. */
  erreur?: string | null;
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  code: string;
  plafond: number;
  /** La tablée de la Battle Royale, plutôt que les places du Multijoueur. */
  tablee?: boolean;
  retirerBot: (bot: string) => void;
  /** Envoie la figure, encodée, à la partie — l'atelier l'a déjà gardée sur le compte. */
  choisirFigure: (figure: string) => void;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  lancement: LancementDuSalon;
  /**
   * La règle du mode, sous le lancement — la royale seule : ses vies et son
   * élimination ne s'écrivent nulle part ailleurs avant de jouer. Les autres
   * modes ont perdu leur texte d'aide le 14 octobre 2026.
   */
  regle?: ReactNode;
  /** Le tuto des points — le seul temps mort du jeu, juste avant que ça compte. */
  tuto?: boolean;
  /** Posé entre le titre et la table : le QR code de l'écran télé (components/multi/ecran-tele.tsx). */
  avantLaTable?: ReactNode;
  /**
   * La croix de l'hôte vaut aussi pour les personnes, et pas seulement les
   * bots : devant une télé, un téléphone parti fait attendre toute la table
   * (retirerDeLaTable). `retirerBot` reçoit alors leur nom aussi.
   */
  retirerLesPersonnes?: boolean;
}) {
  const m = useT().multi.salon;
  const hote = hostUsername === username;
  const moi = joueurs.find((j) => j.username === username);
  const assez = joueurs.length >= MULTI_MIN_JOUEURS;
  const restantes = plafond - joueurs.length;
  const [atelier, setAtelier] = useState(false);
  // Le menu de pause le lit : au salon, aucun chrono ne tourne encore.
  useEffect(() => {
    setSalon(hote ? "hote" : "invite");
    return () => setSalon(null);
  }, [hote]);
  const figure = figureDe(moi?.avatar ?? null, username);
  // Gardée, la figure va au compte (pour les prochaines parties, sur tous les
  // appareils) et à cette partie-ci.
  const garder = async (f: Figure) => {
    const texte = encoderFigure(f);
    choisirFigure(texte);
    return garderMaFigure(texte);
  };
  // Les bots d'une place libre passent par la tuile des bots : le même
  // réglage, retenu pour le prochain salon comme s'il venait d'elle.
  const reglerLesBots = hote ? tuiles.find((t) => t.cle === "bots")?.regler : undefined;

  /*
   * LA PISTE A, choisie par Tony le 9 décembre 2026 (« Le salon, repensé ») :
   * le salon était « très chargé et pas très clair ». Neuf cadres d'un même
   * poids — l'affiche, quatre tuiles, les matières, la table —, chaque
   * réglage écrit trois fois (en gros, sur son cran, dans sa légende), et le
   * code en très grand qui disputait la vedette au titre.
   *
   * Désormais, de haut en bas : le titre et le code en petit billet ; LA
   * TABLE, qui domine ; les réglages sur une seule ligne de crans, la
   * valeur écrite une fois ; enfin ta figure qui propose le tuto, et le
   * départ. Les légendes des tuiles passent dans leur infobulle.
   */
  return (
    <div
      className={
        tablee
          ? // À cinquante, la tablée peut dépasser l'écran : pas de centrage
            // vertical, qui la ferait déborder par le haut.
            "relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-7 px-6 pb-16 pt-16 sm:px-10"
          : "relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center gap-7 px-6 pb-6 pt-16 sm:px-10"
      }
    >
      <header className="ui-arrivee flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        {/* Un seul titre pour l'écran, mode et variante ensemble, comme
            l'affiche le faisait. L'accroche reste aux lecteurs d'écran. */}
        <h1 className="flex flex-col gap-1">
          <span className="text-sm font-black uppercase tracking-[0.18em] text-muted-foreground">{surtitre}</span>
          <span className="candy-title text-6xl leading-[0.85]" style={{ color: teinte }}>
            {titre}
          </span>
          <span className="sr-only">{accroche}</span>
        </h1>
        <CodeCard code={code} billet />
      </header>

      {avantLaTable}

      <section aria-label={m.aTable} className="candy-card flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-sm font-black text-muted-foreground">
          {m.aTableCompte(joueurs.length, plafond)}
        </h2>
        {tablee ? (
          <Tablee
            joueurs={joueurs}
            hostUsername={hostUsername}
            username={username}
            hote={hote}
            restantes={restantes}
            retirerBot={retirerBot}
            modifierMaFigure={() => setAtelier(true)}
          />
        ) : (
          <Places
            joueurs={joueurs}
            hostUsername={hostUsername}
            username={username}
            hote={hote}
            plafond={plafond}
            teinte={teinteDesPlaces}
            code={code}
            reglerLesBots={reglerLesBots}
            retirerBot={retirerBot}
            retirerLesPersonnes={retirerLesPersonnes}
            modifierMaFigure={() => setAtelier(true)}
          />
        )}
      </section>

      <div className="flex flex-col gap-2">
        {!hote && (
          <p className="text-xs font-bold text-muted-foreground">
            {m.reglePar(playerName(hostUsername))}
          </p>
        )}
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          {tuiles.map((t) => (
            <TuileReglable key={t.cle} tuile={t} hote={hote} />
          ))}
          {matieres && (
            <div className="flex min-w-64 flex-1 flex-col gap-1.5">
              <h3 className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">
                {m.matieres}
              </h3>
              {hote && matieres.editeur ? matieres.editeur : <p className="font-black">{matieres.resume}</p>}
            </div>
          )}
        </div>
        {erreur && (
          <p role="alert" className="text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
            {erreur}
          </p>
        )}
      </div>

      {/* Le tuto à côté du départ : ta figure le propose, dans sa bulle, et
          le départ ferme la lecture, en bas à droite. */}
      <div className="flex flex-wrap items-stretch justify-center gap-x-5 gap-y-3 text-center">
        {tuto && <TutoDesPoints figure={figure} nom={username} enBulle />}
        {hote ? (
          <button
            type="button"
            disabled={!assez}
            data-gamepad-default=""
            onClick={() => {
              playFx("commit");
              lancement.onLancer();
            }}
            className="ui-arrivee candy-btn px-12 py-4 text-2xl disabled:opacity-50"
            style={BOUTON_DE_LANCEMENT[lancement.teinte]}
          >
            {assez ? lancement.libelle : m.attente}
          </button>
        ) : (
          <p className="duel-pulse self-center text-lg font-black">
            {m.lance(playerName(hostUsername), lancement.quoi)}
          </p>
        )}

        {regle && <p className="w-full text-xs text-muted-foreground">{regle}</p>}
      </div>

      {atelier && (
        <AtelierDeFigure depart={figure} nom={playerName(username)} onGarder={garder} onFermer={() => setAtelier(false)} />
      )}
    </div>
  );
}

/**
 * Une tuile du salon. L'hôte la règle ; un invité la lit, sans crans.
 *
 * Le choix s'affiche aussitôt, avant la réponse du serveur, et tient tant que
 * la partie montre encore la valeur d'avant — la royale ne la rapporte qu'à
 * son prochain sondage. Dès que la partie change, c'est elle qui fait foi :
 * le serveur borne (sept bots à huit places, quand quelqu'un vient de
 * s'asseoir). Un refus, lui, laisse la valeur d'avant ; le choix s'efface.
 */
function TuileReglable({ tuile: t, hote }: { tuile: TuileDuSalon; hote: boolean }) {
  const tt = useT().multi.tuiles;
  // Les trois tuiles communes se disent dans la langue de l'écran ; celles
  // d'un mode (les vies de la royale) arrivent déjà traduites.
  const nom = t.cle === "format" ? tt.format.nom : t.cle === "temps" ? tt.temps.nom : t.cle === "bots" ? tt.bots.nom : t.nom;
  const etiquette = t.cle === "format" ? tt.format.etiquette : t.cle === "temps" ? tt.temps.etiquette : t.cle === "bots" ? tt.bots.etiquette : t.etiquette;
  const note =
    t.cle === "format"
      ? t.valeur === "rapide"
        ? tt.noteRapide
        : tt.manchesGagnantes(Math.ceil(Number(t.valeur) / 2))
      : t.cle === "temps"
        ? (t.note ?? tt.temps.note)
        : t.cle === "bots"
          ? t.mode === "royale"
            ? tt.bots.noteArene
            : tt.bots.noteTable
          : t.note;
  const [choix, setChoix] = useState<{ valeur: string | number; avant: string | number } | null>(null);
  const libelle =
    t.cle === "format"
      ? (v: string | number) => (v === "rapide" ? tt.rapide : `BO${v}`)
      : t.cle === "temps"
        ? tt.secondes
        : (t.libelle ?? ((v: string | number) => String(v)));
  const montree = choix && choix.avant === t.valeur ? choix.valeur : t.valeur;
  const options = cransAvec(t.options, t.valeur);
  // En ligne, et non plus en tuile : le nom au-dessus, les crans dessous, la
  // valeur écrite une seule fois — sur le cran allumé, ou, pour un invité
  // qui n'a pas de crans, en clair. La légende passe dans l'infobulle.
  return (
    <div className="flex flex-col gap-1.5" title={note}>
      <h3 className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">
        {nom}
      </h3>
      {hote ? (
        <Crans
          value={montree}
          options={options}
          label={libelle}
          etiquette={etiquette}
          onChange={(v) => {
            setChoix({ valeur: v, avant: t.valeur });
            void t
              .regler(v)
              .catch(() => {})
              .finally(() => window.setTimeout(() => setChoix(null), 3000));
          }}
        />
      ) : (
        <p className="rounded-2xl border-[3px] border-foreground/15 bg-card px-4 py-2 text-lg font-black">{libelle(montree)}</p>
      )}
    </div>
  );
}

/**
 * Les places du Multijoueur et des Playoffs : huit, dessinées une à une, la
 * vide comprise. Une place libre se touche — voir MenuDePlace.
 */
function Places({
  joueurs,
  hostUsername,
  username,
  hote,
  plafond,
  teinte,
  code,
  reglerLesBots,
  retirerBot,
  retirerLesPersonnes,
  modifierMaFigure,
}: {
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  hote: boolean;
  retirerLesPersonnes: boolean;
  plafond: number;
  teinte: string;
  code: string;
  /** Absent pour un invité. */
  reglerLesBots?: (cible: number) => Promise<unknown>;
  retirerBot: (bot: string) => void;
  modifierMaFigure: () => void;
}) {
  const m = useT().multi.salon;
  const places = Array.from({ length: plafond }, (_, i) => joueurs[i] ?? null);
  const restantes = plafond - joueurs.length;
  const bots = joueurs.filter((j) => estBot(j.username)).length;
  /** La place touchée, et son bouton : la bulle s'y accroche, et la place se souligne. */
  const [menu, setMenu] = useState<{ place: number; ancre: HTMLElement } | null>(null);
  const fermer = useCallback(() => setMenu(null), []);
  // Quelqu'un s'assied à la dernière place pendant qu'on hésite : plus rien à proposer.
  if (menu && restantes === 0) setMenu(null);
  const libre = (
    <>
      <span className="grid size-16 place-items-center text-5xl font-light leading-none text-muted-foreground" aria-hidden="true">
        +
      </span>
      <span className="w-full truncate text-sm font-black" style={{ color: "var(--muted-foreground)" }}>
        {m.libre}
      </span>
    </>
  );
  return (
    <ul className="grid grid-cols-4 gap-3 lg:grid-cols-8" aria-label={m.placesDuSalon}>
      {places.map((j, i) => (
        <li
          key={j?.username ?? `libre-${i}`}
          className={`ui-arrivee relative flex flex-col items-center gap-1 rounded-3xl border-[3px] text-center ${j ? "px-2 py-3" : "border-dashed"}`}
          style={{
            animationDelay: `${i * 50}ms`,
            borderColor: j ? (j.username === username ? "var(--candy-gold)" : teinte) : menu?.place === i ? teinte : "var(--border)",
            background: j ? `color-mix(in srgb, ${teinte} 12%, var(--card))` : "transparent",
            boxShadow: j ? "0 6px 0 var(--candy-shadow)" : undefined,
          }}
        >
          {/* Sur toute la case, qui s'étire à la hauteur de la plus haute de
              sa rangée — « Hôte », le rôle d'un bot : à sa seule hauteur, le
              bouton laissait un quart de la case sans effet. */}
          {!j && (
            <button
              type="button"
              onClick={(e) => setMenu({ place: i, ancre: e.currentTarget })}
              aria-haspopup="dialog"
              aria-expanded={menu?.place === i}
              aria-label={m.placeLibre}
              title={hote ? m.inviterOuBot : m.inviter}
              className="flex w-full flex-1 flex-col items-center gap-1 rounded-[1.25rem] px-2 py-3 transition-colors hover:bg-foreground/5"
            >
              {libre}
            </button>
          )}
          {j && <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-16" label vivante />}
          {j && <span className="w-full truncate text-sm font-black">{playerName(j.username)}</span>}
          {j && estBot(j.username) && (
            <span className="w-full truncate text-xs leading-tight text-muted-foreground">{roleDe(m, j.username)}</span>
          )}
          {j?.username === hostUsername && (
            <span className="text-xs font-black" style={{ color: "var(--candy-gold)" }}>
              {m.hote}
            </span>
          )}
          {/* Les gestes en coin, comme à la tablée de la royale : en libellés,
              « Retirer » et « Modifier ma figure » doublaient la hauteur d'une
              place, et le départ passait sous l'écran. Le nom accessible dit le
              geste en entier. */}
          {j && (estBot(j.username) || (retirerLesPersonnes && j.username !== username)) && hote && (
            <button
              type="button"
              onClick={() => retirerBot(j.username)}
              aria-label={m.retirer(playerName(j.username))}
              title={m.retirer(playerName(j.username))}
              className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 border-border bg-card text-xs font-black"
            >
              ✕
            </button>
          )}
          {/* Sa figure se retouche là où elle est montrée — sa propre place. */}
          {j?.username === username && (
            <button
              type="button"
              onClick={modifierMaFigure}
              aria-label={m.modifierFigure}
              title={m.modifierFigure}
              className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 bg-card text-xs"
              style={{ borderColor: "var(--candy-gold)" }}
            >
              ✏️
            </button>
          )}
        </li>
      ))}
      <MenuDePlace
        ancre={menu?.ancre ?? null}
        code={code}
        restantes={restantes}
        ajouter={reglerLesBots && (() => void reglerLesBots(bots + 1).catch(() => {}))}
        remplir={reglerLesBots && (() => void reglerLesBots(bots + restantes).catch(() => {}))}
        onFermer={fermer}
      />
    </ul>
  );
}

/** La tablée de la Battle Royale : jusqu'à cinquante, les présents seuls, et le reste compté. */
function Tablee({
  joueurs,
  hostUsername,
  username,
  hote,
  restantes,
  retirerBot,
  modifierMaFigure,
}: {
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  hote: boolean;
  restantes: number;
  retirerBot: (bot: string) => void;
  modifierMaFigure: () => void;
}) {
  const m = useT().multi.salon;
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10" aria-label={m.aTable}>
        {joueurs.map((j, i) => (
          <li
            key={j.username}
            data-joueur={j.username}
            title={`${playerName(j.username)}${estBot(j.username) ? ` — ${roleDe(m, j.username) || m.bot}` : ""}`}
            className="ui-arrivee relative flex flex-col items-center gap-1 rounded-2xl border-[3px] px-1 py-2 text-center"
            style={{
              // Plafonné : à cinquante, cinquante fois cinquante
              // millisecondes feraient deux secondes et demie d'arrivée.
              animationDelay: `${Math.min(i, 20) * 35}ms`,
              borderColor: j.username === username ? "var(--candy-gold)" : "var(--candy-p1)",
              background: "color-mix(in srgb, var(--candy-p1) 12%, var(--card))",
              boxShadow: "0 4px 0 var(--candy-shadow)",
            }}
          >
            <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-8" vivante />
            <span className="w-full truncate text-xs font-black leading-tight">{playerName(j.username)}</span>
            {j.username === hostUsername && (
              <span className="text-xs font-black" style={{ color: "var(--candy-gold)" }}>
                {m.hote}
              </span>
            )}
            {estBot(j.username) && hote && (
              // Une croix de 24 px et non un bouton de 44 : à cinquante
              // tuiles, un bouton à taille de doigt par bot reprendrait la
              // hauteur que cette grille vient d'économiser. C'est un geste
              // d'hôte à la souris, pas une action de jeu — et la cible
              // porte son nom pour le clavier et le lecteur d'écran.
              <button
                type="button"
                onClick={() => retirerBot(j.username)}
                aria-label={m.retirer(playerName(j.username))}
                className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-border bg-card text-[calc(0.6rem*var(--echelle-texte,1))] font-black"
              >
                ✕
              </button>
            )}
            {j.username === username && (
              // Même croix de coin que pour un bot, et pour la même raison :
              // à cinquante tuiles, un libellé n'entre pas. Le crayon dit le
              // geste, le nom accessible le dit en entier.
              <button
                type="button"
                onClick={modifierMaFigure}
                aria-label={m.modifierFigure}
                title={m.modifierFigure}
                className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 bg-card text-[calc(0.6rem*var(--echelle-texte,1))]"
                style={{ borderColor: "var(--candy-gold)" }}
              >
                ✏️
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs font-bold text-muted-foreground">
        {restantes > 0 ? m.encore(restantes) : m.pleine}
      </p>
    </div>
  );
}
