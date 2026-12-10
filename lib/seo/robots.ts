import type { MetadataRoute } from "next";
import { ADRESSE_DU_SITE } from "@/lib/seo/public";

/**
 * Les robots des IA, nommés un à un et tous admis (décision de Pierre du
 * 8 décembre 2026) : ceux qui cherchent pour répondre à une question, et ceux
 * qui entraînent les modèles — c'est par eux qu'une IA connaît le jeu sans
 * aller le chercher. Ils ne lisent que les pages publiques — dont, depuis le
 * 10 décembre 2026, les questions qui ont un dessin (lib/seo/questions.ts).
 *
 * Un robot nommé ne lit plus la règle `*` : chaque groupe porte donc ses
 * propres interdits.
 */
export const ROBOTS_DES_IA = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "CCBot",
  "Amazonbot",
  "DuckAssistBot",
  "MistralAI-User",
] as const;

/** Ce qu'un robot n'a rien à faire à lire : le jeu lui-même, derrière la connexion, et les routes. */
export const CHEMINS_PRIVES = ["/api/", "/login", "/accueil", "/jouer", "/solo", "/multi", "/royale", "/historique", "/options", "/debug", "/signalements", "/rejoindre", "/figure"];

export function reglesDesRobots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: CHEMINS_PRIVES },
      { userAgent: [...ROBOTS_DES_IA], allow: "/", disallow: CHEMINS_PRIVES },
    ],
    sitemap: `${ADRESSE_DU_SITE}/sitemap.xml`,
    host: ADRESSE_DU_SITE,
  };
}
