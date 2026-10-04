"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { AvatarPicker, CodeCard } from "@/components/quiz/duel-menu";
import type { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TutoDesPoints } from "@/components/quiz/tuto-des-points";
import { AVATAR_KEY, avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { caractereDe, estBot } from "@/lib/multi/bots";
import { MULTI_MIN_JOUEURS } from "@/lib/multi/regles";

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
  aide,
  onQuitter,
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
  /** Envoie la figure au serveur ; le salon la retient lui-même sur l'appareil. */
  choisirFigure: (id: string) => void;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  lancement: LancementDuSalon;
  aide: ReactNode;
  /** Le départ confirmé : prévenir le serveur, puis s'en aller. */
  onQuitter: () => void;
  /** Le tuto des points — le seul temps mort du jeu, juste avant que ça compte. */
  tuto?: boolean;
}) {
  const hote = hostUsername === username;
  const moi = joueurs.find((j) => j.username === username);
  const assez = joueurs.length >= MULTI_MIN_JOUEURS;
  const restantes = plafond - joueurs.length;

  const choisir = (id: string) => {
    try {
      window.localStorage.setItem(AVATAR_KEY, id);
    } catch {
      /* stockage refusé : le choix vaut quand même pour cette partie */
    }
    choisirFigure(id);
  };
  useFigureRetenue(moi?.avatar ?? null, choisir);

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
        </div>
      </div>

      <div
        className={`grid gap-8 ${
          tablee ? "items-start lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]" : "items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
        }`}
      >
        {tablee ? (
          <Tablee joueurs={joueurs} hostUsername={hostUsername} username={username} hote={hote} restantes={restantes} retirerBot={retirerBot} />
        ) : (
          <Places
            joueurs={joueurs}
            hostUsername={hostUsername}
            username={username}
            hote={hote}
            plafond={plafond}
            teinte={teinteDesPlaces}
            retirerBot={retirerBot}
          />
        )}
        <div className="flex flex-col items-center gap-6 text-center">
          <CodeCard code={code} />
          {/* Des bots pour compléter la table — ou jouer seul. Quarante-neuf
              tiennent à celle de la Battle Royale, et c'est ce qui rend le mode
              éprouvable sans réunir cinquante personnes. */}
          {hote && restantes > 0 && (
            <button type="button" onClick={ajouterBot} className="candy-btn bg-card px-4 py-2 text-sm">
              🤖 Ajouter un bot
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 text-center">
        <AvatarPicker chosen={moi?.avatar ?? null} onPick={choisir} />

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

        <p className="max-w-md text-xs text-muted-foreground">{aide}</p>

        <SortieDuSalon hote={hote} onQuitter={onQuitter} />

        {tuto && <TutoDesPoints />}
      </div>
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
}: {
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  hote: boolean;
  plafond: number;
  teinte: string;
  retirerBot: (bot: string) => void;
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
          <span className="text-5xl leading-none">{j ? avatarEmoji(j.avatar) : "❓"}</span>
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
}: {
  joueurs: JoueurDuSalon[];
  hostUsername: string;
  username: string;
  hote: boolean;
  restantes: number;
  retirerBot: (bot: string) => void;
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
            <span className="text-2xl leading-none">{avatarEmoji(j.avatar)}</span>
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
 * La dernière figure choisie sur cet appareil, proposée d'emblée : on ne
 * rechoisit pas sa figure à chaque partie.
 *
 * Une fois par arrivée, et non à chaque rendu : l'effet ne suit que la figure
 * du joueur, et lit le geste d'envoi par une référence. Deux des trois
 * salons d'avant suivaient le geste lui-même — recréé à chaque rendu, il
 * relançait l'effet en boucle —, et le taisaient par un `eslint-disable`.
 */
function useFigureRetenue(figure: string | null, choisir: (id: string) => void) {
  const choisirRef = useRef(choisir);
  useEffect(() => {
    choisirRef.current = choisir;
  });
  useEffect(() => {
    if (figure) return;
    let retenue: string | null = null;
    try {
      retenue = window.localStorage.getItem(AVATAR_KEY);
    } catch {
      /* stockage refusé */
    }
    if (retenue) choisirRef.current(retenue);
  }, [figure]);
}

/** « Quitter le salon », confirmé d'un second geste — l'hôte apprend que le salon ferme pour tout le monde. */
function SortieDuSalon({ hote, onQuitter }: { hote: boolean; onQuitter: () => void }) {
  const [demandee, setDemandee] = useState(false);
  if (!demandee) {
    return (
      <button type="button" onClick={() => setDemandee(true)} className="text-xs underline">
        Quitter le salon
      </button>
    );
  }
  return (
    <span className="flex items-center gap-2 text-xs">
      <span className="font-black" style={{ color: "var(--candy-lose)" }}>
        {hote ? "Le salon ferme pour tout le monde." : "Tu quittes le salon."}
      </span>
      <button
        type="button"
        onClick={onQuitter}
        className="candy-btn px-2.5 py-1 text-xs text-white"
        style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
      >
        Quitter
      </button>
      <button type="button" onClick={() => setDemandee(false)} className="candy-btn bg-card px-2.5 py-1 text-xs">
        Rester
      </button>
    </span>
  );
}

/**
 * « Quitter » en pleine partie, confirmé d'un second geste.
 *
 * `consequence` dit ce que le départ coûte, par la règle même de la barre
 * système (consequenceDuDepart) : le texte était écrit en dur dans chaque
 * écran — « la partie continue sans toi » —, alors qu'à deux, ou seul face à
 * des bots, elle s'arrête.
 */
export function SortieDePartie({ consequence, onQuitter }: { consequence: string | null; onQuitter: () => void }) {
  const [demandee, setDemandee] = useState(false);
  if (!demandee) {
    return (
      <button type="button" onClick={() => setDemandee(true)} className="text-xs underline">
        Quitter
      </button>
    );
  }
  return (
    <span className="flex items-center gap-2 text-xs">
      <span className="font-black" style={{ color: "var(--candy-lose-texte)" }}>
        {consequence ?? "Tu la quittes ; elle continue sans toi."}
      </span>
      <button
        type="button"
        onClick={() => {
          setDemandee(false);
          onQuitter();
        }}
        className="candy-btn px-2.5 py-1 text-xs text-white"
        style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
      >
        Quitter
      </button>
      <button type="button" data-gamepad-default="" onClick={() => setDemandee(false)} className="candy-btn bg-card px-2.5 py-1 text-xs">
        Continuer
      </button>
    </span>
  );
}
