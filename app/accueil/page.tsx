import type { Metadata } from "next";
import Link from "next/link";
import { Essai } from "@/components/accueil/essai";
import { EtapeDArrivee } from "@/components/arrivee/etape-d-arrivee";
import { DuelStage } from "@/components/quiz/duel-stage";
import { LANGUES, NOMS_DES_LANGUES } from "@/lib/i18n/langues";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { plafondDe } from "@/lib/multi/regles";
import { adresseEn, ADRESSE_DU_SITE, alternatesDe } from "@/lib/seo/public";

/**
 * L'accueil public : ce que voit qui arrive sur `/` sans compte, et ce que
 * lisent les moteurs de recherche et les IA (audit du 8 décembre 2026).
 *
 * Le proxy le sert derrière `/`, `/en` et `/es` (lib/seo/public.ts) : cette adresse
 * elle-même ne se visite pas. Il vit hors du groupe (menu), donc sans la
 * musique du menu — on ne fait pas jouer un morceau à qui découvre le jeu.
 */
/** L'icône et la teinte de chaque mode, celles du menu (components/menu/liste-du-menu.tsx), dans l'ordre de `accueil.modes`. */
const MODES = [
  { icone: "🎉", teinte: "var(--candy-p2)" },
  { icone: "👑", teinte: "var(--candy-lose)" },
  { icone: "🎯", teinte: "var(--candy-win)" },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: { absolute: t.meta.titreComplet }, alternates: alternatesDe("/", langue) };
}

export default async function AccueilPublic() {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const a = t.accueil;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: t.meta.titre,
    url: `${ADRESSE_DU_SITE}${adresseEn("/", langue)}`,
    description: t.meta.description,
    image: `${ADRESSE_DU_SITE}/opengraph-image`,
    inLanguage: LANGUES,
    genre: ["Quiz", "Trivia"],
    gamePlatform: "Web browser",
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    playMode: ["SinglePlayer", "MultiPlayer"],
    numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: plafondDe("royale") },
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: a.faq.map(({ q, r }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
  };
  const liens = [
    { href: adresseEn("/questions", langue), label: t.questionsPubliques.titre },
    { href: adresseEn("/a-propos", langue), label: t.nav.titres.aPropos },
    { href: adresseEn("/accessibilite", langue), label: t.nav.titres.accessibilite },
    { href: adresseEn("/nouveautes", langue), label: t.nav.titres.nouveautes },
    { href: adresseEn("/mentions-legales", langue), label: t.nav.titres.mentionsLegales },
  ];

  return (
    <>
      {[jsonLd, faq].map((donnees) => (
        <script key={donnees["@type"]} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      ))}
      <DuelStage />
      <EtapeDArrivee etape="accueil" />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pb-32 pt-24 sm:px-10" data-clavier-lecture="">
        {/* L'essai à côté du titre : on comprend la mise en la jouant, pas en la lisant. */}
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <header className="ui-arrivee flex flex-col gap-6">
          <h1 className="candy-title text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
            {t.meta.titre}
          </h1>
          <p className="text-2xl font-black">{a.sousTitre}</p>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{a.intro}</p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/login" className="candy-btn px-8 py-4 text-xl" style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}>
              🎮 {a.jouer}
            </Link>
            {/* Un lien et non un Link : changer de langue recharge la page, pour
                que la racine — `lang`, le dictionnaire — suive. */}
            {LANGUES.filter((l) => l !== langue).map((l) => (
              <a key={l} href={adresseEn("/", l)} hrefLang={l} lang={l} className="text-sm font-bold text-muted-foreground underline">
                {NOMS_DES_LANGUES[l]}
              </a>
            ))}
          </div>
        </header>
        <Essai />
        </div>

        <section aria-labelledby="modes" className="flex flex-col gap-5">
          <h2 id="modes" className="candy-title text-3xl">{a.modesTitre}</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {a.modes.map((m, i) => (
              <li key={m.nom} className="candy-card flex flex-col gap-2 border-t-[6px] p-6" style={{ borderTopColor: MODES[i].teinte }}>
                <span className="text-4xl leading-none" aria-hidden="true">
                  {MODES[i].icone}
                </span>
                <h3 className="text-xl font-black">{m.nom}</h3>
                <p className="leading-relaxed text-muted-foreground">{m.texte}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="atouts" className="flex flex-col gap-5">
          <h2 id="atouts" className="candy-title text-3xl">{a.atoutsTitre}</h2>
          <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
            {a.atouts.map((x) => (
              <li key={x} className="flex gap-3 leading-relaxed">
                <span aria-hidden="true" className="font-black" style={{ color: "var(--candy-gold)" }}>
                  ✦
                </span>
                {x}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq" className="flex flex-col gap-5">
          <h2 id="faq" className="candy-title text-3xl">{a.faqTitre}</h2>
          {/* Repliées : sept réponses ouvertes faisaient un mur. Le texte reste dans la page, pour les moteurs. */}
          <div className="flex flex-col gap-3">
            {a.faq.map(({ q, r }) => (
              <details key={q} className="candy-panel group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-black">
                  {q}
                  <span aria-hidden="true" className="transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-muted-foreground">{r}</p>
              </details>
            ))}
          </div>
        </section>

        <nav aria-label={a.plus} className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm font-bold text-muted-foreground">
          {liens.map((l) => (
            <a key={l.href} href={l.href} className="underline">{l.label}</a>
          ))}
        </nav>
      </div>
    </>
  );
}
