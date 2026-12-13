import { EMOJI_BOT } from "@/lib/emoji/firefox";

// Identity helpers for the shared "demo" account — pure, no DB import, so
// this is safe to import from both client components (login form, home
// page) and server code (login action, duel engine).
//
// One password is shared with everyone testing the app, but the duel engine
// identifies players by their exact `username` string (duel_session.host_
// username/guest_username, duel_answer.username, unique per question) — two
// people both logged in as literally "demo" would collide as the same
// player. So logging in as "demo" asks for a display name once, which gets
// folded into a unique per-session identity like "demo:Léa|a3f21c" that's
// what actually goes in the session cookie and every DB row. playerName()
// (lib/duel/display.ts) strips it back down to just "Léa" everywhere it's
// shown, so the technical suffix never surfaces.

/** The literal login username everyone shares — never what ends up in a session cookie or a DB row (see makeDemoIdentity). */
export const DEMO_LOGIN_USERNAME = "demo";

export const DEMO_USERNAME_PREFIX = "demo:";

export function isDemoUsername(username: string | null | undefined): boolean {
  return !!username && username.startsWith(DEMO_USERNAME_PREFIX);
}

/**
 * L'Historique — parties, statistiques, erreurs, album — est masqué aux
 * invités tant qu'il n'y a pas de comptes (Pierre, 13 décembre 2026) : une
 * session d'invité se perd avec son cookie, et son historique avec elle.
 */
export function aUnHistorique(username: string | null | undefined): boolean {
  return !!username && !isDemoUsername(username);
}

function randomSuffix(): string {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Builds the unique per-session identity from a chosen display name.
 *
 * "|" is the delimiter demoDisplayName splits on, so it's stripped from the
 * input along with ":" (which would otherwise be ambiguous with the
 * "demo:" prefix) rather than escaped — a testing feature doesn't need to
 * round-trip arbitrary punctuation, just render a name back cleanly.
 */
/**
 * Le pseudo tel qu'il s'affichera : sans « | » ni « : », sans caractère
 * invisible, les blancs ramenés à un seul, coupé à vingt-quatre caractères.
 * Le contrôle des pseudos et l'identité lisent CETTE forme : contrôler la
 * saisie puis tronquer après laissait passer « Pierre » suivi d'espaces et
 * d'un « x » (audit du 1er décembre 2026).
 */
export function pseudoAffiche(saisie: string): string {
  return saisie
    .replace(/[|:]/g, "")
    .replace(/[\p{Cf}\p{Cc}]/gu, (c) => (c === "\t" || c === "\n" ? " " : ""))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24)
    .trim();
}

export function makeDemoIdentity(displayName: string): string {
  const safe = pseudoAffiche(displayName) || "Anonyme";
  return `${DEMO_USERNAME_PREFIX}${safe}|${randomSuffix()}`;
}

/** Inverse of makeDemoIdentity — the chosen display name, or null if `identity` isn't a demo identity. */
export function demoDisplayName(identity: string | null | undefined): string | null {
  if (!identity || !isDemoUsername(identity)) return null;
  const rest = identity.slice(DEMO_USERNAME_PREFIX.length);
  const lastPipe = rest.lastIndexOf("|");
  return lastPipe === -1 ? rest : rest.slice(0, lastPipe);
}

/** Sans accents, sans casse, sans blancs de bord : la forme sous laquelle deux prénoms se confondent à l'écran. */
function aplati(nom: string): string {
  return nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

/**
 * Pourquoi ce prénom d'invité est refusé, en code — null s'il est permis.
 *
 * Un invité pouvait s'appeler « Pierre » : la grille et le classement
 * montraient alors deux Pierre, sans moyen de savoir lequel fait le jeu. Ou
 * « 🤖 Bip », et il passait pour un bot. `roster` est la liste des
 * identifiants du jeu ; « demo » lui-même n'y compte pas.
 */
export function prenomDeDemoRefuse(
  prenom: string,
  roster: readonly string[],
): "pseudo-imite-un-bot" | "pseudo-d-un-compte" | null {
  // 🤖 était l'emoji des bots avant 👾 : les deux imitent un bot.
  if (prenom.includes("🤖") || prenom.includes(EMOJI_BOT)) return "pseudo-imite-un-bot";
  const cherche = aplati(pseudoAffiche(prenom));
  if (roster.some((u) => u !== DEMO_LOGIN_USERNAME && aplati(u) === cherche)) {
    return "pseudo-d-un-compte";
  }
  return null;
}
