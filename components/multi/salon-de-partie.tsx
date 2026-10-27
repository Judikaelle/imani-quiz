"use client";

import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AtelierDeFigure } from "@/components/figure/atelier";
import { FigureDuJoueur } from "@/components/figure/figure";
import { garderMaFigure } from "@/components/figure/ma-figure";
import { CodeCard } from "@/components/quiz/duel-menu";
import { Crans } from "@/components/quiz/crans";
import type { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TutoDesPoints } from "@/components/quiz/tuto-des-points";
import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { playerName } from "@/lib/duel/display";
import { EMOJI_BOT } from "@/lib/emoji/firefox";
import { encoderFigure, type Figure, figureDe } from "@/lib/figure/figure";
import { caractereDe, estBot } from "@/lib/multi/bots";
import { cransAvec, type ReglageDuSalon } from "@/lib/multi/reglages-du-salon";
import { MULTI_MIN_JOUEURS } from "@/lib/multi/regles";
import { setSalon } from "@/lib/nav/partie";

/**
 * Le salon d'une partie à plusieurs — Multijoueur, Battle Royale, Playoffs.
 *
 * Ils étaient trois, recopiés aux trois quarts : les places, la figure
 * retenue, les bots, le lancement, la sortie. Chaque retouche se faisait
 * trois fois, et une copie oubliée finissait par mentir — c'est arrivé au
 * bouton « Quitter » en pleine partie, qui promettait que la partie
 * continuerait quand partir l'arrêtait (audit du 30 septembre 2026,
 * constat 36). Il n'y en a plus qu'un, réglé par mode : son titre, ses
 * puces, sa table, son bouton, son texte d'aide.
 *
 * Deux tables, parce que deux tailles : huit places dessinées une à une, la
 * vide comprise — on voit qui manque —, ou une tablée de cinquante, où ne
 * s'affichent que les présents et où le reste se compte.
 *
 * Retouché le 14 octobre 2026, à la demande de Pierre : plus de « Quitter le
 * salon » — on part par le menu de pause ou la barre système, dont la
 * confirmation dit déjà ce que le départ coûte — ni de texte d'aide sous le
 * lancement, sauf en royale, où il est la règle du mode et n'est écrit nulle
 * part ailleurs avant de jouer ;
 * la figure se retouche depuis sa propre place, et non plus dans un bloc à
 * part ; l'hôte modifie les réglages de la partie sans la recréer.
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

/** Ce que l'hôte peut retoucher au salon, et comment l'enregistrer. */
export interface ReglagesDuSalon {
  champs: ReglageDuSalon[];
  /** Les valeurs choisies, par `cle` ; rejette si le serveur refuse. */
  enregistrer: (valeurs: Record<string, number>) => Promise<unknown>;
}

const BOUTON_DE_LANCEMENT = {
  victoire: { background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#fff" },
  or: { background: "var(--candy-gold)", color: "var(--candy-ink)", borderColor: "rgba(0,0,0,0.25)" },
} as const;

export function SalonDePartie({
  titre,
  teinte,
  teinteDesPlaces = "var(--candy-p1)",
  puces,
  joueurs,
  hostUsername,
  username,
  code,
  plafond,
  tablee = false,
  ajouterBot,
  retirerBot,
  choisirFigure,
  playFx,
  lancement,
  reglages,
  regle,
  tuto = false,
}: {
  titre: string;
  /** La couleur du titre. */
  teinte: string;
  /** Celle des places prises. */
  teinteDesPlaces?: string;
  /** Les règles de la partie, en une ligne — ce qu'on veut vérifier juste avant de s'engager. */
  puces: string[];
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  code: string;
  plafond: number;
  /** La tablée de la Battle Royale, plutôt que les places du Multijoueur. */
  tablee?: boolean;
  ajouterBot: () => void;
  retirerBot: (bot: string) => void;
  /** Envoie la figure, encodée, à la partie — l'atelier l'a déjà gardée sur le compte. */
  choisirFigure: (figure: string) => void;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  lancement: LancementDuSalon;
  /** Les réglages que l'hôte peut retoucher avant de lancer. */
  reglages?: ReglagesDuSalon;
  /**
   * La règle du mode, sous le lancement — la royale seule : ses vies et son
   * élimination ne s'écrivent nulle part ailleurs avant de jouer. Les autres
   * modes ont perdu leur texte d'aide le 14 octobre 2026.
   */
  regle?: ReactNode;
  /** Le tuto des points — le seul temps mort du jeu, juste avant que ça compte. */
  tuto?: boolean;
}) {
  const hote = hostUsername === username;
  const moi = joueurs.find((j) => j.username === username);
  const assez = joueurs.length >= MULTI_MIN_JOUEURS;
  const restantes = plafond - joueurs.length;
  const [atelier, setAtelier] = useState(false);
  const [reglant, setReglant] = useState(false);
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

  return (
    <div
      className={
        tablee
          ? // À cinquante, la tablée peut dépasser l'écran : pas de centrage
            // vertical, qui la ferait déborder par le haut.
            "mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-[max(5vh,4.5rem)] sm:px-10"
          : "mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center gap-8 px-10 py-8"
      }
    >
      <div className="ui-arrivee flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: teinte }}>
          {titre}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          {puces.map((puce) => (
            <span key={puce} className="rounded-full border-2 border-border px-3 py-1">
              {puce}
            </span>
          ))}
          {/* Les puces disent les réglages ; l'hôte les retouche à côté,
              plutôt que de fermer le salon pour en recréer un. */}
          {hote && reglages && (
            <button
              type="button"
              onClick={() => setReglant(true)}
              aria-label="Modifier les réglages"
              className="candy-btn flex items-center gap-1.5 bg-card px-3 py-1 text-xs"
            >
              <span aria-hidden="true">✏️</span> Modifier
            </button>
          )}
        </div>
      </div>

      <div
        className={`grid gap-8 ${
          tablee ? "items-start lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]" : "items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
        }`}
      >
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
            retirerBot={retirerBot}
            modifierMaFigure={() => setAtelier(true)}
          />
        )}
        <div className="flex flex-col items-center gap-6 text-center">
          <CodeCard code={code} />
          {/* Des bots pour compléter la table — ou jouer seul. Quarante-neuf
              tiennent à celle de la Battle Royale, et c'est ce qui rend le mode
              éprouvable sans réunir cinquante personnes. */}
          {hote && restantes > 0 && (
            <button type="button" onClick={ajouterBot} className="candy-btn bg-card px-4 py-2 text-sm">
              {EMOJI_BOT} Ajouter un bot
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 text-center">
        {hote ? (
          <button
            type="button"
            disabled={!assez}
            data-gamepad-default=""
            onClick={() => {
              playFx("commit");
              lancement.onLancer();
            }}
            className="ui-arrivee candy-btn px-12 py-5 text-2xl disabled:opacity-50"
            style={BOUTON_DE_LANCEMENT[lancement.teinte]}
          >
            {assez ? lancement.libelle : "En attente d'une deuxième personne…"}
          </button>
        ) : (
          <p className="duel-pulse text-lg font-black">
            {playerName(hostUsername)} lance {lancement.quoi} quand tout le monde est là…
          </p>
        )}

        {regle && <p className="max-w-md text-xs text-muted-foreground">{regle}</p>}

        {tuto && <TutoDesPoints />}
      </div>

      {atelier && (
        <AtelierDeFigure depart={figure} nom={playerName(username)} onGarder={garder} onFermer={() => setAtelier(false)} />
      )}
      {reglant && reglages && <FenetreDeReglages reglages={reglages} onFermer={() => setReglant(false)} />}
    </div>
  );
}

/** Les places du Multijoueur et des Playoffs : huit, dessinées une à une, la vide comprise. */
function Places({
  joueurs,
  hostUsername,
  username,
  hote,
  plafond,
  teinte,
  retirerBot,
  modifierMaFigure,
}: {
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  hote: boolean;
  plafond: number;
  teinte: string;
  retirerBot: (bot: string) => void;
  modifierMaFigure: () => void;
}) {
  const places = Array.from({ length: plafond }, (_, i) => joueurs[i] ?? null);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Places du salon">
      {places.map((j, i) => (
        <li
          key={j?.username ?? `libre-${i}`}
          className="ui-arrivee flex flex-col items-center gap-2 rounded-3xl border-[3px] px-3 py-5 text-center"
          style={{
            animationDelay: `${i * 50}ms`,
            borderColor: j ? (j.username === username ? "var(--candy-gold)" : teinte) : "var(--border)",
            background: j ? `color-mix(in srgb, ${teinte} 12%, var(--card))` : "color-mix(in srgb, var(--card) 45%, transparent)",
            boxShadow: "0 6px 0 var(--candy-shadow)",
          }}
        >
          {j ? (
            <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-12" label vivante />
          ) : (
            <span className="grid size-12 place-items-center font-black text-muted-foreground candy-title text-4xl" aria-hidden="true">
              ?
            </span>
          )}
          <span className="w-full truncate text-sm font-black" style={{ color: j ? undefined : "var(--muted-foreground)" }}>
            {j ? playerName(j.username) : "Libre"}
          </span>
          {j && estBot(j.username) && (
            <span className="text-[0.65rem] leading-tight text-muted-foreground">{caractereDe(j.username)?.role}</span>
          )}
          {j && estBot(j.username) && hote && (
            <button
              type="button"
              onClick={() => retirerBot(j.username)}
              aria-label={`Retirer ${playerName(j.username)}`}
              className="text-[0.65rem] font-bold underline"
            >
              Retirer
            </button>
          )}
          {/* Sa figure se retouche là où elle est montrée — sa propre place —,
              comme un bot se retire de la sienne. */}
          {j?.username === username && (
            <button type="button" onClick={modifierMaFigure} className="text-[0.65rem] font-bold underline">
              Modifier ma figure
            </button>
          )}
          {j?.username === hostUsername && (
            <span
              className="rounded-full border-2 px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-widest"
              style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
            >
              Hôte
            </span>
          )}
        </li>
      ))}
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
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10" aria-label="À table">
        {joueurs.map((j, i) => (
          <li
            key={j.username}
            data-joueur={j.username}
            title={`${playerName(j.username)}${estBot(j.username) ? ` — ${caractereDe(j.username)?.role ?? "bot"}` : ""}`}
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
            <span className="w-full truncate text-[0.6rem] font-black leading-tight">{playerName(j.username)}</span>
            {j.username === hostUsername && (
              <span className="text-[0.5rem] font-black uppercase tracking-widest" style={{ color: "var(--candy-gold)" }}>
                Hôte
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
                aria-label={`Retirer ${playerName(j.username)}`}
                className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-border bg-card text-[0.6rem] font-black"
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
                aria-label="Modifier ma figure"
                title="Modifier ma figure"
                className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 bg-card text-[0.6rem]"
                style={{ borderColor: "var(--candy-gold)" }}
              >
                ✏️
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs font-bold text-muted-foreground">
        {restantes > 0 ? `Encore ${restantes} place${restantes > 1 ? "s" : ""} — le code les ouvre à qui tu veux.` : "La table est pleine."}
      </p>
    </div>
  );
}

/**
 * Les réglages de la partie, retouchés par l'hôte au salon.
 *
 * Les mêmes crans qu'à la création (lib/multi/reglages-du-salon.ts) : changer
 * d'avis sur la durée ou le nombre de questions demandait de fermer le salon,
 * donc d'en chasser tout le monde, pour le recréer avec un nouveau code. Rien
 * ne part avant « Enregistrer », et c'est le serveur qui borne et applique.
 */
function FenetreDeReglages({ reglages, onFermer }: { reglages: ReglagesDuSalon; onFermer: () => void }) {
  const [valeurs, setValeurs] = useState<Record<string, number>>(() =>
    Object.fromEntries(reglages.champs.map((c) => [c.cle, c.valeur])),
  );
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, true);

  // Échap et B referment, comme toute fenêtre du jeu.
  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
    };
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:fermer", onFermer);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:fermer", onFermer);
    };
  }, [onFermer]);

  const enregistrer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      await reglages.enregistrer(valeurs);
      onFermer();
    } catch {
      setErreur("Ces réglages n'ont pas pu s'appliquer — essaie une autre valeur.");
      setEnvoi(false);
    }
  };

  // Rendue dans <body>, comme le tuto des points : le salon vit dans un
  // conteneur `relative z-10` qui bornerait le voile.
  return createPortal(
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-reglages"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-4 py-6"
    >
      <div className="candy-card flex max-h-full w-full max-w-lg flex-col overflow-y-auto p-6 text-left">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id="titre-reglages" className="candy-title text-4xl" style={{ color: "var(--candy-gold)" }}>
            Réglages
          </h2>
          <CroixDeFermeture onFermer={onFermer} />
        </div>

        {/* Une grille et non des rangées : chaque libellé a sa largeur, et les
            crans commençaient chacun à un endroit différent. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4">
          {reglages.champs.map((c) => (
            <Fragment key={c.cle}>
              <span className="text-xs font-bold text-muted-foreground">{c.nom}</span>
              <Crans
                value={valeurs[c.cle]}
                options={cransAvec(c.options, c.valeur)}
                label={c.libelle}
                etiquette={c.etiquette}
                onChange={(v) => setValeurs((avant) => ({ ...avant, [c.cle]: v }))}
              />
            </Fragment>
          ))}
        </div>

        {erreur && (
          <p role="alert" className="mt-4 text-xs font-black" style={{ color: "var(--candy-lose)" }}>
            {erreur}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onFermer} className="candy-btn bg-card px-5 py-2.5 text-sm">
            Annuler
          </button>
          <button
            type="button"
            autoFocus
            data-gamepad-default=""
            disabled={envoi}
            onClick={() => void enregistrer()}
            className="candy-btn px-6 py-2.5 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
