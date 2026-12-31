import type { MetadataRoute } from "next";
import { CHANGELOG } from "@/lib/changelog";
import { LANGUES, type Langue } from "@/lib/i18n/langues";
import { adresseEn, ADRESSE_DU_SITE, PAGES_PUBLIQUES } from "@/lib/seo/public";
import { questionsPubliques } from "@/lib/seo/questions-publiques";

/**
 * Les pages publiques, chacune avec ses versions (lib/seo/public.ts), puis
 * chaque question publique (lib/seo/questions.ts) — dont l'adresse change avec
 * la langue, et qui peut ne pas exister dans toutes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const derniere = new Date(CHANGELOG[0].date);
  const absolue = (chemin: string, langue: Langue) => `${ADRESSE_DU_SITE}${adresseEn(chemin, langue)}`;
  const pages = PAGES_PUBLIQUES.map((chemin) => ({
    url: absolue(chemin, "fr"),
    lastModified: derniere,
    priority: chemin === "/" ? 1 : 0.5,
    alternates: { languages: Object.fromEntries(LANGUES.map((l) => [l, absolue(chemin, l)])) },
  }));
  // Sans la base, le plan du site garde ses pages fixes plutôt que de tomber.
  const parLangue = await Promise.all(LANGUES.map((l) => questionsPubliques(l))).catch(() => LANGUES.map(() => []));
  const versions = new Map<string, Partial<Record<Langue, string>>>();
  LANGUES.forEach((l, i) => {
    for (const q of parLangue[i]) versions.set(q.id, { ...versions.get(q.id), [l]: absolue(q.chemin, l) });
  });
  const questions = [...versions.values()].flatMap((languages) =>
    Object.values(languages).map((url) => ({ url, lastModified: derniere, priority: 0.4, alternates: { languages } })),
  );
  return [...pages, ...questions];
}
