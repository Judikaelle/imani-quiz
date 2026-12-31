import { CHANGELOG } from "@/lib/changelog";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { fr } from "@/lib/i18n/fr";
import { adresseEn, ADRESSE_DU_SITE } from "@/lib/seo/public";

/**
 * `llms.txt` : le jeu présenté en Markdown, pour les IA qui le lisent avant
 * de répondre (https://llmstxt.org). Tiré des mêmes textes que l'accueil, en
 * anglais puis en français : une description qui change ne change qu'à un
 * endroit.
 */
export function texteLlms(): string {
  const page = (chemin: string, titre: string, description: string) =>
    `- [${titre}](${ADRESSE_DU_SITE}${chemin}): ${description}`;
  const d = dictionnaire("en");
  return [
    `# ${d.meta.titre}`,
    "",
    `> ${d.meta.description}`,
    "",
    d.accueil.intro,
    "",
    `## ${d.accueil.modesTitre}`,
    "",
    ...d.accueil.modes.map((m) => `- **${m.nom}**: ${m.texte}`),
    "",
    `## ${d.accueil.atoutsTitre}`,
    "",
    ...d.accueil.atouts.map((x) => `- ${x}`),
    "",
    `## ${d.accueil.faqTitre}`,
    "",
    ...d.accueil.faq.flatMap(({ q, r }) => [`### ${q}`, "", r, ""]),
    "## Pages",
    "",
    page(adresseEn("/", "en"), "Home (English)", d.meta.description),
    page(adresseEn("/", "fr"), "Accueil (français)", fr.meta.description),
    page(adresseEn("/", "es"), "Inicio (español)", dictionnaire("es").meta.description),
    page(adresseEn("/accessibilite", "en"), d.nav.titres.accessibilite, d.meta.pages.accessibilite),
    page(adresseEn("/a-propos", "en"), d.nav.titres.aPropos, d.meta.pages.aPropos),
    page(adresseEn("/nouveautes", "en"), d.nav.titres.nouveautes, d.meta.pages.nouveautes),
    page(adresseEn("/questions", "en"), d.questionsPubliques.titre, d.questionsPubliques.description),
    "",
    `Current version: ${CHANGELOG[0].version} (${CHANGELOG[0].date}). Play at ${ADRESSE_DU_SITE}.`,
    "",
  ].join("\n");
}
