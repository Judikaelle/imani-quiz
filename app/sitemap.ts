import type { MetadataRoute } from "next";
import { CHANGELOG } from "@/lib/changelog";
import { adresseEn, ADRESSE_DU_SITE, PAGES_PUBLIQUES } from "@/lib/seo/public";

/** Les pages publiques, chacune avec sa version anglaise (lib/seo/public.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const derniere = new Date(CHANGELOG[0].date);
  return PAGES_PUBLIQUES.map((chemin) => ({
    url: `${ADRESSE_DU_SITE}${adresseEn(chemin, "fr")}`,
    lastModified: derniere,
    priority: chemin === "/" ? 1 : 0.5,
    alternates: { languages: { fr: `${ADRESSE_DU_SITE}${adresseEn(chemin, "fr")}`, en: `${ADRESSE_DU_SITE}${adresseEn(chemin, "en")}` } },
  }));
}
