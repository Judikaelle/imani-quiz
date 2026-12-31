import type { Metadata } from "next";
import { LANGUES, type Langue } from "@/lib/i18n/langues";

/**
 * Ce qu'on montre sans compte, et dans quelle langue.
 *
 * Jusqu'au 8 décembre 2026, tout renvoyait à la connexion : un moteur de
 * recherche ou une IA ne lisait que l'écran de connexion. Cinq pages sont
 * désormais publiques — l'accueil, À propos, Accessibilité, Nouveautés, et
 * depuis le 10 décembre les questions (une page chacune) —, et
 * chacune a une adresse par langue : sans préfixe en français, sous `/en` en
 * anglais, sous `/es` en espagnol.
 *
 * La langue suit l'ADRESSE pour qui n'a pas de session, et non le navigateur :
 * le robot de Google n'envoie pas d'`Accept-Language`, il aurait vu l'anglais
 * partout et jamais le français. Pas de redirection selon la langue non plus,
 * ce que Google déconseille : chaque page dit ses versions (`hreflang`),
 * et un lien sur la page permet de changer.
 *
 * Avec une session, rien ne change : le jeu suit la langue choisie dans les
 * Options, et les adresses à préfixe ramènent à l'adresse sans préfixe.
 */

/** L'adresse qui fait foi ; tricky-quiz.vercel.app sert le même site en double. */
export const ADRESSE_DU_SITE = "https://imaniquiz.co";

/** Les pages que tout le monde peut lire, sans préfixe de langue. */
export const PAGES_PUBLIQUES = ["/", "/a-propos", "/accessibilite", "/nouveautes", "/questions", "/mentions-legales"] as const;

/** L'en-tête que le proxy pose pour imposer la langue d'une page publique. */
export const ENTETE_LANGUE = "x-tq-langue";

/** La page qui rend l'accueil public, derrière l'adresse `/`. */
export const PAGE_D_ACCUEIL = "/accueil";

/**
 * Le panneau d'administration et la préproduction (décision de Pierre du
 * 11 décembre 2026) : le même déploiement, servi sous une adresse où tout
 * demande une session — pas de page publique — et où seul s'ouvre le mode
 * debug. Ailleurs, /debug n'existe pas, et la connexion par compte non plus :
 * les joueurs n'ont qu'un pseudo. En local (développement, parcours), on est
 * chez soi : tout s'ouvre.
 */
export const HOTE_D_ADMINISTRATION = "tricky-quiz-judikaelles-projects.vercel.app";
/** La préproduction (`npm run deployer:preprod`) : un déploiement Preview, branché sur des copies des deux bases, gardé comme l'administration. */
export const HOTE_DE_PREPROD = "imani-quiz-preprod.vercel.app";

/**
 * Les sortes d'hôte : le site des joueurs ; l'administration, qui n'est QUE le
 * panneau (décision de Pierre, 14 décembre 2026) ; la préproduction, gardée
 * comme elle mais où l'on joue, puisqu'on y essaie le jeu ; et le local, où
 * le debug s'ouvre mais les pages publiques restent publiques (parcours).
 */
export type SorteDHote = "public" | "administration" | "preprod" | "local";

export function sorteDHote(hote: string | null | undefined): SorteDHote {
  const nom = (hote ?? "").replace(/:\d+$/, "").toLowerCase();
  if (nom === HOTE_D_ADMINISTRATION) return "administration";
  if (nom === HOTE_DE_PREPROD) return "preprod";
  if (nom === "localhost" || nom === "127.0.0.1" || nom === "[::1]") return "local";
  return "public";
}

/** Le mode debug et la connexion par compte n'existent qu'ici. */
export const estHoteDAdministration = (hote: string | null | undefined) => sorteDHote(hote) !== "public";

export type Aiguillage =
  | { type: "introuvable" }
  | { type: "suite"; langue?: Langue }
  | { type: "reecrire"; vers: string; langue: Langue }
  | { type: "rediriger"; vers: string }
  | { type: "connexion"; suite: string };

/** Les pages listées, et chaque question publique sous `/questions/` (lib/seo/questions.ts). */
const estPublique = (chemin: string) => (PAGES_PUBLIQUES as readonly string[]).includes(chemin) || /^\/questions\/[^/]+$/.test(chemin);

/** L'adresse d'une page publique dans une langue. */
export function adresseEn(chemin: string, langue: Langue): string {
  if (langue === "fr") return chemin;
  return chemin === "/" ? `/${langue}` : `/${langue}${chemin}`;
}

/** Une adresse sans son préfixe, et la langue qu'il disait : `/es/a-propos` → `/a-propos`, es. Sans préfixe, le français. */
function sansPrefixe(chemin: string): { base: string; langue: Langue } {
  const langue = LANGUES.find((l) => l !== "fr" && (chemin === `/${l}` || chemin.startsWith(`/${l}/`)));
  return langue ? { base: chemin.slice(langue.length + 1) || "/", langue } : { base: chemin, langue: "fr" };
}

/** Ce que l'adresse d'administration sert : le panneau, et les écrans de partie qu'il ouvre. */
const estDuPanneau = (chemin: string) => chemin === "/debug" || /^\/(debug|solo|multi|royale)\/./.test(chemin);

/**
 * Où mener qui change de langue depuis une page publique : sa version dans
 * cette langue, puisqu'une page publique tient sa langue de son adresse et
 * non du cookie. `null` ailleurs : le cookie suffit, la page se redessine.
 */
export function adresseApresChoix(chemin: string, langue: Langue): string | null {
  const { base } = sansPrefixe(chemin);
  return estPublique(base) ? adresseEn(base, langue) : null;
}

/** Où va une requête, selon son chemin, la présence d'une session et l'hôte. `/login` est traité avant. */
export function aiguiller(chemin: string, session: boolean, hote: SorteDHote = "public", langueDuNavigateur?: Langue): Aiguillage {
  const { base, langue } = sansPrefixe(chemin);

  if (hote === "public" && (base === "/debug" || base.startsWith("/debug/"))) return { type: "introuvable" };
  if ((hote === "administration" || hote === "preprod") && !session) return { type: "connexion", suite: base };
  // L'administration n'est que le panneau : le menu, l'accueil et les pages du
  // jeu y mènent au tableau de bord. Restent les écrans d'une partie, que les
  // outils du debug ouvrent (partie fabriquée, séance d'essai).
  if (hote === "administration" && !estDuPanneau(base)) return { type: "rediriger", vers: "/debug" };

  // L'accueil public n'a qu'une adresse, `/` : la page qui le rend ne se visite pas.
  if (base === PAGE_D_ACCUEIL) return { type: "rediriger", vers: adresseEn("/", langue) };

  if (session) return langue !== "fr" ? { type: "rediriger", vers: base } : { type: "suite" };

  if (!estPublique(base)) return { type: "connexion", suite: base };
  // Une première visite d'un navigateur qui ne demande pas le français arrive sur la version de sa langue, l'anglais à défaut (Pierre, 16 décembre 2026).
  if (langueDuNavigateur && langueDuNavigateur !== "fr" && langue === "fr") return { type: "rediriger", vers: adresseEn(base, langueDuNavigateur) };
  const vers = base === "/" ? PAGE_D_ACCUEIL : base;
  return vers === chemin ? { type: "suite", langue } : { type: "reecrire", vers, langue };
}

/** Le lien canonique d'une page publique, et ses versions. */
export function alternatesDe(chemin: string, langue: Langue): Metadata["alternates"] {
  return {
    canonical: adresseEn(chemin, langue),
    languages: { ...Object.fromEntries(LANGUES.map((l) => [l, adresseEn(chemin, l)])), "x-default": adresseEn(chemin, "fr") },
  };
}
