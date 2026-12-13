import { headers } from "next/headers";
import { estHoteDAdministration } from "@/lib/seo/public";
import { ViewTransition } from "react";
import { type EntreeMenu, ListeDuMenu } from "@/components/menu/liste-du-menu";
import { aUnHistorique } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { playerName } from "@/lib/duel/display";
import { PastilleNouveautes } from "@/components/menu/pastille-nouveautes";
import { VERSION } from "@/lib/changelog";
import { peutDebugger } from "@/lib/debug/acces";
import { traductions } from "@/lib/i18n/serveur";
import type { Dictionnaire } from "@/lib/i18n/fr";
import { navTransition } from "@/lib/nav/transition";

/**
 * Le menu principal, en grammaire de jeu PC : une liste verticale à gauche,
 * une illustration à droite.
 *
 * La version précédente était une colonne centrée en max-w-md — correcte sur
 * téléphone, mais sur un écran large elle laissait deux tiers de vide de part
 * et d'autre de deux tuiles. Le 16:9 sert ici à ce qu'il sert dans un menu de
 * jeu : donner du poids au titre et rendre les entrées lisibles d'un coup
 * d'œil, sans rien mettre sous la ligne de flottaison.
 */

/**
 * Une seule porte vers les modes de jeu, puis les écrans de service.
 *
 * Les trois modes tenaient la tête de cette liste : sept entrées à parcourir
 * pour en choisir une, alors qu'on arrive presque toujours pour jouer. Le
 * menu pose maintenant la question courte — jouer, ou autre chose — et
 * /jouer porte le choix du mode.
 */
/**
 * Sans sous-titres, sauf un.
 *
 * Chaque entrée en portait un, aligné à droite — « plein écran · son ·
 * manette », « revoir et retenir ». Cinq d'affilée formaient une seconde
 * colonne qu'on parcourait comme s'il y avait là quelque chose à choisir,
 * alors qu'ils ne faisaient que paraphraser des libellés qui se comprennent
 * seuls. Le menu pose une question courte ; il n'a pas à l'expliquer.
 *
 * Reste le numéro de version des Nouveautés : celui-là ne paraphrase rien, il
 * dit ce qu'on ne peut pas deviner — et c'est lui qu'on vient chercher pour
 * savoir si on a déjà lu la dernière livraison.
 */
const entrees = (t: Dictionnaire): EntreeMenu[] => [
  { href: "/jouer", icon: "🎮", label: t.menu.entrees.jouer, background: "var(--candy-p1)", border: "var(--candy-p1-deep)", teinte: true },
  // Statistiques et Mes erreurs, sous un seul toit : l'Historique, à onglets
  // (30 octobre 2026). Deux entrées pour une même question — qu'est-ce que
  // j'ai fait, et qu'en tirer —, juste sous Jouer : on y vient au sortir d'une
  // partie.
  { href: "/historique", icon: "📜", label: t.menu.entrees.historique, background: "var(--card)", border: "var(--border)" },
  { href: "/options", icon: "🔧", label: t.menu.entrees.options, background: "var(--card)", border: "var(--border)" },
  { href: "/nouveautes", icon: "✨", label: t.menu.entrees.nouveautes, aside: t.menu.version(VERSION), background: "var(--card)", border: "var(--border)", marque: <PastilleNouveautes /> },
  { href: "/a-propos", icon: "💬", label: t.menu.entrees.aPropos, background: "var(--card)", border: "var(--border)" },
];

/** Réservée aux comptes nommés — voir lib/debug/acces.ts, qui porte la garde. */
const entreeDebug = (t: Dictionnaire): EntreeMenu => ({
  href: "/debug",
  icon: "🔧",
  label: t.menu.entrees.debug,
  background: "var(--card)",
  border: "var(--border)",
});

export default async function MainMenuPage() {
  const [username, t, entetes] = await Promise.all([getSessionUsername(), traductions(), headers()]);
  const debug = peutDebugger(username) && estHoteDAdministration(entetes.get("host"));
  if (!username) return null; // proxy.ts already guarantees a session for every route

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-10 py-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col gap-10">
          <div className="ui-arrivee">
            <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
              {t.menu.bienvenue(playerName(username))}
            </p>
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              {t.meta.titre}
            </h1>
          </div>

          <ListeDuMenu
            entrees={[...entrees(t).filter((e) => e.href !== "/historique" || aUnHistorique(username)), ...(debug ? [entreeDebug(t)] : [])]}
            etiquette={t.menu.etiquette}
          />

        </div>

        {/* Un paquet de cartes plutôt qu'une illustration : le jeu n'en a pas,
            et trois rectangles décalés dans la palette existante tiennent la
            moitié droite sans rien inventer de neuf. */}
        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <div className="relative h-[26rem] w-[19rem] rotate-6">
            <div className="candy-card absolute inset-0 -rotate-[9deg]" style={{ background: "color-mix(in srgb, var(--candy-magic) 12%, var(--card))" }} />
            <div className="candy-card absolute inset-0 -rotate-[4deg]" style={{ background: "color-mix(in srgb, var(--candy-magic) 20%, var(--card))" }} />
            <div
              className="candy-card absolute inset-0 flex flex-col items-center justify-center gap-5"
              style={{ background: "color-mix(in srgb, var(--candy-magic) 28%, var(--card))" }}
            >
              <span className="candy-joker text-[7rem] leading-none">🃏</span>
              {/* Le nom du jeu, et non celui d'un mode : « Duel » était resté
                  là depuis que le duel occupait tout l'écran Jouer. */}
              <span className="candy-title text-4xl" style={{ color: "var(--candy-p2)" }}>
                {t.menu.nomCourt}
              </span>
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
