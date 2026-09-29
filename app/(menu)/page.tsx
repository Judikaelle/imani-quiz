import { ViewTransition } from "react";
import { type EntreeMenu, ListeDuMenu } from "@/components/menu/liste-du-menu";
import { getSessionUsername } from "@/lib/auth/session";
import { playerName } from "@/lib/duel/display";
import { PastilleNouveautes } from "@/components/menu/pastille-nouveautes";
import Link from "next/link";
import { destinationDuSoutien } from "@/lib/a-propos";
import { VERSION } from "@/lib/changelog";
import { peutDebugger } from "@/lib/debug/acces";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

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
const ENTRIES: EntreeMenu[] = [
  { href: "/jouer", icon: "🎮", label: "Jouer", background: "var(--candy-p1)", border: "var(--candy-p1-deep)", teinte: true },
  { href: "/options", icon: "⚙️", label: "Options", background: "var(--card)", border: "var(--border)" },
  { href: "/duel/stats", icon: "📊", label: "Statistiques", background: "var(--card)", border: "var(--border)" },
  { href: "/duel/erreurs", icon: "💡", label: "Mes erreurs", background: "var(--card)", border: "var(--border)" },
  { href: "/nouveautes", icon: "✨", label: "Nouveautés", aside: `v${VERSION}`, background: "var(--card)", border: "var(--border)", marque: <PastilleNouveautes /> },
  { href: "/a-propos", icon: "💬", label: "À propos", background: "var(--card)", border: "var(--border)" },
];

/** Réservée aux comptes nommés — voir lib/debug/acces.ts, qui porte la garde. */
const DEBUG: EntreeMenu = {
  href: "/debug",
  icon: "🔧",
  label: "Debug",
  background: "var(--card)",
  border: "var(--border)",
};

export default async function MainMenuPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-10 py-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col gap-10">
          <div className="ui-arrivee">
            <p className="mb-2 text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">
              Bienvenue, {playerName(username)}
            </p>
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              Tricky Quiz
            </h1>
          </div>

          <ListeDuMenu
            entrees={[...ENTRIES, ...(peutDebugger(username) ? [DEBUG] : [])]}
            etiquette="Menu principal"
          />

          {/* Sous la liste, et plus petit qu'une entrée : soutenir n'est pas
              ce qu'on vient faire ici, et une tuile de plus le mettrait au
              rang de Jouer. */}
          <BoutonSoutien />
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
                Tricky
              </span>
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}

/** Le petit bouton « Soutenir », vers la page de soutien ou la carte qui l'annonce — voir lib/a-propos.ts. */
function BoutonSoutien() {
  const { href, externe } = destinationDuSoutien();
  const classe = "ui-arrivee candy-btn self-start px-5 py-2.5 text-sm";
  const style = {
    background: "color-mix(in srgb, var(--candy-gold) 14%, var(--card))",
    borderColor: "color-mix(in srgb, var(--candy-gold) 55%, var(--border))",
    animationDelay: "700ms",
  };
  const contenu = (
    <>
      <span aria-hidden="true">💛</span> Soutenir le projet
    </>
  );
  return externe ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classe} style={style}>
      {contenu}
    </a>
  ) : (
    <Link href={href} transitionTypes={[NAV_FORWARD]} className={classe} style={style}>
      {contenu}
    </Link>
  );
}
