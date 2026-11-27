import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { ViewTransition } from "react";
import { ANCRE_SOUTIEN, LIEN_DE_SOUTIEN, LIEN_DU_CODE } from "@/lib/a-propos";
import { VERSION } from "@/lib/changelog";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

/**
 * Ce qu'est ce jeu, et comment le soutenir.
 *
 * Quatre cartes pour dire pourquoi il existe — s'amuser, apprendre, le faire
 * en code ouvert, et pour tout le monde — puis celle du soutien, la seule place du jeu où il
 * est demandé (voir lib/a-propos.ts).
 */
const RAISONS = [
  {
    icone: "🎉",
    titre: "Pour s'amuser",
    texte: "Un quiz où l'on mise sur sa propre certitude : savoir, c'est bien ; savoir ce qu'on sait, c'est tout le jeu. À deux, à huit, ou à cinquante.",
    ton: "var(--candy-p2)",
  },
  {
    icone: "🔬",
    titre: "Pour apprendre",
    texte: "Chaque écran est un prétexte pour apprendre quelque chose : le temps réel, l'animation, l'accessibilité, les tests. Et chaque question, un prétexte pour retenir.",
    ton: "var(--candy-p1)",
  },
  {
    icone: "🔓",
    titre: "Open source",
    texte: "Le code est ouvert : on peut le lire, s'en inspirer, le reprendre, ou proposer une idée. Le jeu est gratuit, et le restera.",
    ton: "var(--candy-win)",
  },
  {
    icone: "🌈",
    titre: "Pour tout le monde",
    texte: "Le jeu ne suppose rien de qui joue : ni son genre, ni son nom. Un pseudo suffit, les figures n'ont pas de genre, et une question qui blesse se signale comme une erreur.",
    ton: "var(--candy-magic)",
  },
] as const;

export default function AProposPage() {
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            À propos
          </h1>
          <p className="text-sm text-muted-foreground">
            Tricky Quiz est un projet open source, fait pour s&apos;amuser et pour apprendre.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {RAISONS.map((r, i) => (
            <section key={r.titre} className="ui-arrivee candy-card flex flex-col gap-3 p-6" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="text-4xl leading-none">{r.icone}</span>
              <h2 className="text-lg font-black" style={{ color: enTexte(r.ton) }}>
                {r.titre}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{r.texte}</p>
            </section>
          ))}
        </div>

        <section
          id={ANCRE_SOUTIEN}
          className="ui-arrivee candy-card mb-8 flex scroll-mt-24 flex-col gap-4 p-6 sm:flex-row sm:items-center sm:gap-6"
          style={{ background: "color-mix(in srgb, var(--candy-gold) 10%, var(--card))" }}
        >
          <span className="text-5xl leading-none" aria-hidden="true">
            💛
          </span>
          <div className="flex-1">
            <h2 className="text-lg font-black">Soutenir le projet</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {LIEN_DE_SOUTIEN
                ? "Si le jeu te plaît et que tu veux nous encourager à continuer, c'est par ici."
                : "Une page de soutien arrive bientôt. En attendant, le meilleur soutien reste de jouer, et de nous dire ce qui cloche."}
            </p>
          </div>
          {LIEN_DE_SOUTIEN ? (
            <a
              href={LIEN_DE_SOUTIEN}
              target="_blank"
              rel="noopener noreferrer"
              className="candy-btn self-start px-6 py-3 text-sm sm:self-center"
              style={{ background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }}
            >
              Soutenir sur Patreon
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="candy-btn self-start px-6 py-3 text-sm opacity-60 sm:self-center"
              style={{ background: "var(--card)", borderColor: "var(--border)", boxShadow: "none" }}
            >
              Patreon · bientôt
            </span>
          )}
        </section>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span>Version {VERSION}</span>
          <Link href="/nouveautes" transitionTypes={[NAV_FORWARD]} className="underline">
            Ce qui a changé
          </Link>
          {LIEN_DU_CODE && (
            <a href={LIEN_DU_CODE} target="_blank" rel="noopener noreferrer" className="underline">
              Lire le code
            </a>
          )}
        </p>
        {/* La licence des emojis demande de citer leur auteur (CC BY 4.0). */}
        <p className="mt-2 text-xs text-muted-foreground">
          Emojis :{" "}
          <a href="https://github.com/mozilla/fxemoji" target="_blank" rel="noopener noreferrer" className="underline">
            Firefox OS Emoji
          </a>
          , © Mozilla,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener noreferrer" className="underline">
            CC BY 4.0
          </a>
          .
        </p>
      </div>
    </ViewTransition>
  );
}
