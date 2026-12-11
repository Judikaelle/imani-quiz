import type { Metadata } from "next";
import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { ViewTransition } from "react";
import { ANCRE_SOUTIEN, LIEN_DE_SOUTIEN, LIEN_DU_CODE } from "@/lib/a-propos";
import { VERSION } from "@/lib/changelog";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { alternatesDe } from "@/lib/seo/public";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

/**
 * Ce qu'est ce jeu, et comment le soutenir.
 *
 * Quatre cartes pour dire pourquoi il existe — s'amuser, apprendre, le faire
 * en code ouvert, et pour tout le monde — puis celle du soutien, la seule place du jeu où il
 * est demandé (voir lib/a-propos.ts).
 */
const RAISONS = [
  { id: "amuser", icone: "🎉", ton: "var(--candy-p2)" },
  { id: "apprendre", icone: "🔬", ton: "var(--candy-p1)" },
  { id: "ouvert", icone: "🔓", ton: "var(--candy-win)" },
  { id: "tous", icone: "🌈", ton: "var(--candy-magic)" },
] as const;

/** Une page publique : son titre, sa description et ses deux versions (lib/seo/public.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.nav.titres.aPropos, description: t.meta.pages.aPropos, alternates: alternatesDe("/a-propos", langue) };
}

export default async function AProposPage() {
  const traduit = await traductions();
  const t = traduit.pages.aPropos;
  const titres = traduit.nav.titres;
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            {t.titre}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t.accroche}
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {RAISONS.map((r, i) => (
            <section key={r.id} className="ui-arrivee candy-card flex flex-col gap-3 p-6" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="text-4xl leading-none">{r.icone}</span>
              <h2 className="text-lg font-black" style={{ color: enTexte(r.ton) }}>
                {t.raisons[r.id].titre}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{t.raisons[r.id].texte}</p>
              {r.id === "ouvert" && LIEN_DU_CODE && (
                <a
                  href={LIEN_DU_CODE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="candy-btn mt-auto self-start px-5 py-2 text-sm"
                  style={{ background: "var(--card)", borderColor: "var(--border)" }}
                >
                  {t.lireLeCode}
                </a>
              )}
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
            <h2 className="text-lg font-black">{t.soutien.titre}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {LIEN_DE_SOUTIEN
                ? t.soutien.avecLien
                : t.soutien.sansLien}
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
              {t.soutien.bouton}
            </a>
          ) : (
            <span
              aria-disabled="true"
              className="candy-btn self-start px-6 py-3 text-sm opacity-60 sm:self-center"
              style={{ background: "var(--card)", borderColor: "var(--border)", boxShadow: "none" }}
            >
              {t.soutien.bientot}
            </span>
          )}
        </section>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span>{t.version(VERSION)}</span>
          <Link href="/nouveautes" transitionTypes={[NAV_FORWARD]} className="underline">
            {t.ceQuiAChange}
          </Link>
          <Link href="/mentions-legales" transitionTypes={[NAV_FORWARD]} className="underline">
            {titres.mentionsLegales}
          </Link>
        </p>
        {/* La licence des emojis demande de citer leur auteur (CC BY 4.0). */}
        <p className="mt-2 text-xs text-muted-foreground">
          {t.emojis.intro}{" "}
          <a href="https://github.com/mozilla/fxemoji" target="_blank" rel="noopener noreferrer" className="underline">
            {t.emojis.auteur}
          </a>
          {t.emojis.droits}{" "}
          <a href={t.emojis.lienDeLicence} target="_blank" rel="noopener noreferrer" className="underline">
            {t.emojis.licence}
          </a>
          .
        </p>
      </div>
    </ViewTransition>
  );
}
