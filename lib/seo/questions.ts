import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";

/**
 * Les pages publiques des questions : une adresse par question, lisible sans
 * compte, pour que les moteurs et les IA trouvent le corpus (décision de
 * Pierre du 10 décembre 2026, après l'audit SEO du 8).
 *
 * On commence par les questions qui ont un dessin (lib/dessins/corpus.ts) :
 * une liste écrite dans le code, donc connue sans lire la base, et des pages
 * plus riches que les autres. Elles ne sortent que vérifiées, et en anglais
 * que traduites (lib/seo/questions-publiques.ts).
 *
 * L'adresse finit par les huit premiers caractères de l'identifiant : c'est
 * eux qui retrouvent la question. Le reste n'est que l'énoncé, lisible — s'il
 * change après une retouche, l'ancienne adresse redirige vers la nouvelle.
 */
export const CHEMIN_DES_QUESTIONS = "/questions";

/** Les questions qui ont une page, par l'identifiant de leur question. */
export const QUESTIONS_DESSINEES: readonly string[] = Object.keys(DESSIN_DU_CORPUS);

const LONGUEUR_DU_SLUG = 80;

/** « Quelle est la capitale du Canada ? » → `quelle-est-la-capitale-du-canada-d47b2752`. */
export function slugDe(enonce: string, id: string): string {
  const mots = enonce
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Coupé à un tiret, jamais au milieu d'un mot.
  const court = mots.length <= LONGUEUR_DU_SLUG ? mots : mots.slice(0, LONGUEUR_DU_SLUG).replace(/-[^-]*$/, "");
  return court ? `${court}-${id.slice(0, 8)}` : id.slice(0, 8);
}

/** L'identifiant d'une question publique, retrouvé par la fin de son adresse ; null si aucune. */
export function idDuSlug(slug: string): string | null {
  const fin = /(?:^|-)([0-9a-f]{8})$/.exec(slug)?.[1];
  if (!fin) return null;
  return QUESTIONS_DESSINEES.find((id) => id.startsWith(fin)) ?? null;
}

/** L'adresse d'une question, sans préfixe de langue. */
export const cheminDeLaQuestion = (enonce: string, id: string) => `${CHEMIN_DES_QUESTIONS}/${slugDe(enonce, id)}`;
