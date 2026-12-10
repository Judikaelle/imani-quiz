import type { MetadataRoute } from "next";
import { CHANGELOG } from "@/lib/changelog";
import { adresseEn, ADRESSE_DU_SITE, PAGES_PUBLIQUES } from "@/lib/seo/public";
import { questionsPubliques } from "@/lib/seo/questions-publiques";

/**
 * Les pages publiques, chacune avec sa version anglaise (lib/seo/public.ts),
 * puis chaque question publique (lib/seo/questions.ts) — dont l'adresse
 * anglaise diffère, et qui peut n'exister qu'en français.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const derniere = new Date(CHANGELOG[0].date);
  const absolue = (chemin: string, langue: "fr" | "en") => `${ADRESSE_DU_SITE}${adresseEn(chemin, langue)}`;
  const pages = PAGES_PUBLIQUES.map((chemin) => ({
    url: absolue(chemin, "fr"),
    lastModified: derniere,
    priority: chemin === "/" ? 1 : 0.5,
    alternates: { languages: { fr: absolue(chemin, "fr"), en: absolue(chemin, "en") } },
  }));
  // Sans la base, le plan du site garde ses pages fixes plutôt que de tomber.
  const [fr, en] = await Promise.all([questionsPubliques("fr"), questionsPubliques("en")]).catch(() => [[], []]);
  const anglaises = new Map(en.map((q) => [q.id, absolue(q.chemin, "en")]));
  const questions = fr.flatMap((q) => {
    const versionEn = anglaises.get(q.id);
    const languages = { fr: absolue(q.chemin, "fr"), ...(versionEn ? { en: versionEn } : {}) };
    const entree = (url: string) => ({ url, lastModified: derniere, priority: 0.4, alternates: { languages } });
    return versionEn ? [entree(languages.fr), entree(versionEn)] : [entree(languages.fr)];
  });
  return [...pages, ...questions];
}
