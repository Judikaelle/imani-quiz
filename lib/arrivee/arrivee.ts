import { estLangue, type Langue } from "@/lib/i18n/langues";
import { sorteDHote } from "@/lib/seo/public";

/**
 * Le tunnel d'arrivée : par où passe qui découvre le jeu (décision de Pierre,
 * 17 décembre 2026, quand le jeu a commencé à circuler entre amis).
 *
 * Une mesure d'audience ANONYME, et rien de plus — c'est ce qui la dispense
 * de bandeau (lignes directrices de la CNIL sur les traceurs) :
 * - un identifiant tiré au hasard, dans un cookie du site seul (`tq-visite`,
 *   13 mois, jamais prolongé), relié à rien — ni pseudo, ni adresse IP ;
 * - de l'appareil, la classe seule ; de la provenance, le nom du site seul ;
 * - les lignes effacées au bout de 13 mois (lib/db/conservation.ts) ;
 * - rien n'est mesuré pour un navigateur qui demande à ne pas l'être
 *   (Do Not Track, Global Privacy Control), ni pour un robot.
 *
 * Pur : ni base ni navigateur. L'écriture est dans ./noter.ts.
 */

export const ETAPES = ["accueil", "essai", "pseudo", "partie", "fin"] as const;
export type Etape = (typeof ETAPES)[number];
export type Appareil = "mobile" | "ordinateur" | "tablette";

export const COOKIE_VISITE = "tq-visite";
/** 13 mois, comptés court : la CNIL n'en admet pas davantage pour un traceur de mesure d'audience. */
export const TREIZE_MOIS_S = 390 * 24 * 3600;

/** Le cookie du visiteur : posé une fois, jamais prolongé. */
export const cookieDeVisite = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: TREIZE_MOIS_S,
});

/** Un identifiant que nous avons tiré : on ne croit rien d'autre de ce cookie. */
export const estUnVisiteur = (v: string | undefined): v is string => !!v && /^[0-9a-f-]{36}$/.test(v);

/**
 * Compte-t-on ici ? Sur le site des joueurs seulement : ni l'administration,
 * ni la préproduction, ni le développement. Les parcours de bout en bout, en
 * local, s'y font compter par `TQ_ARRIVEES_LOCALES`, que seul
 * playwright.config.ts pose.
 */
export function compteLesArrivees(hote: string | null | undefined, locales = process.env.TQ_ARRIVEES_LOCALES === "1"): boolean {
  const sorte = sorteDHote(hote);
  return sorte === "public" || (sorte === "local" && locales);
}

const ROBOT = /bot|crawl|spider|slurp|scrap|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp\/|python|curl|wget|node-fetch|axios|go-http/i;

/**
 * Un robot, ou un navigateur qui refuse d'être mesuré. Sans agent du tout,
 * c'est un script. « WhatsApp » et consorts sont les aperçus de liens, pas
 * des personnes.
 */
export function aNePasCompter(entetes: Headers): boolean {
  const ua = entetes.get("user-agent");
  return !ua || ROBOT.test(ua) || entetes.get("dnt") === "1" || entetes.get("sec-gpc") === "1";
}

/**
 * La classe d'appareil, de l'agent — qu'on ne garde pas.
 * shortcut: un iPad récent se dit « Macintosh » et compte en ordinateur ; à affiner côté client si les tablettes comptent un jour.
 */
export function appareilDe(ua: string | null | undefined): Appareil {
  const u = ua ?? "";
  if (/iPad|Tablet|PlayBook|Silk|Kindle/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u))) return "tablette";
  if (/Mobi|iPhone|iPod|Android|Windows Phone/i.test(u)) return "mobile";
  return "ordinateur";
}

/** Des sites qu'on reconnaît mieux sous un nom que sous leur adresse. */
const ALIAS: Record<string, string> = {
  "t.co": "x.com",
  "twitter.com": "x.com",
  "wa.me": "whatsapp",
  "whatsapp.com": "whatsapp",
  "whatsapp.net": "whatsapp",
  "lnkd.in": "linkedin.com",
  "fb.me": "facebook.com",
  "fb.com": "facebook.com",
  "youtu.be": "youtube.com",
};

/** Les moteurs de recherche, quel que soit leur pays : google.fr et google.com sont la même source. */
const MOTEURS = new Set(["google", "bing", "yahoo", "qwant", "ecosia", "duckduckgo", "yandex", "baidu", "startpage", "brave"]);

/** `www.google.fr` → `google`, `l.instagram.com` → `instagram.com`, `bbc.co.uk` → `bbc.co.uk`. */
function nomDuSite(hote: string): string | null {
  const h = hote.toLowerCase().replace(/\.$/, "");
  if (!/^[a-z0-9.-]{1,253}$/.test(h) || !h.includes(".")) return null;
  const parts = h.split(".");
  // shortcut: pas de liste des suffixes publics ; « co.uk », « com.br » se reconnaissent à leur deuxième morceau court.
  const n = parts.length >= 3 && parts[parts.length - 1].length === 2 && parts[parts.length - 2].length <= 3 ? 3 : 2;
  const nom = parts.slice(-n).join(".");
  if (ALIAS[nom]) return ALIAS[nom];
  if (MOTEURS.has(parts[parts.length - n])) return parts[parts.length - n];
  return nom;
}

/**
 * D'où vient le visiteur : l'`utm_source` s'il y en a un, sinon le site du
 * référent — son nom seul, jamais l'adresse —, sinon « direct ». Notre propre
 * site ne compte pas comme provenance.
 */
export function sourceDe(referent: unknown, utm: unknown, hote: string | null | undefined): string {
  if (typeof utm === "string") {
    const u = utm.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40);
    if (u) return u;
  }
  if (typeof referent !== "string" || referent.length > 253) return "direct";
  const site = nomDuSite(referent);
  const chezNous = hote ? nomDuSite(hote.replace(/:\d+$/, "")) : null;
  return site && site !== chezNous ? site : "direct";
}

export interface Signal {
  etape: Etape;
  langue: Langue;
  referent?: string;
  utm?: string;
}

/** Ce que le navigateur envoie, s'il est recevable : une étape connue, une langue connue, des chaînes courtes. Null sinon. */
export function signalRecevable(corps: unknown): Signal | null {
  if (typeof corps !== "object" || corps === null) return null;
  const { etape, langue, referent, utm } = corps as Record<string, unknown>;
  if (!(ETAPES as readonly unknown[]).includes(etape) || etape === "pseudo") return null; // le pseudo s'écrit au serveur
  if (!estLangue(langue)) return null;
  if (referent !== undefined && (typeof referent !== "string" || referent.length > 253)) return null;
  if (utm !== undefined && (typeof utm !== "string" || utm.length > 100)) return null;
  return { etape: etape as Etape, langue, referent, utm };
}

/** Les étapes qui ne commencent pas un visiteur : il faut l'avoir déjà vu, et qu'il ait une session. */
export const demandeUneSession = (e: Etape) => e === "partie" || e === "fin";
