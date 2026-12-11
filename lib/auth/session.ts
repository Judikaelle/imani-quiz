import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_LOGIN_USERNAME, isDemoUsername } from "@/lib/auth/demo";

/**
 * Fixed roster of accounts (2 people, no signup flow) — configured entirely
 * via the AUTH_USERS env var so credentials and per-user database routing
 * live outside the codebase, settable from Vercel without a deploy. See
 * scripts/hash-password.ts for generating a passwordHash without ever
 * typing the plaintext password anywhere it could be logged or committed.
 */
export interface AuthUser {
  username: string;
  passwordHash: string;
  dbUrl: string;
  dbToken: string;
  /**
   * Monter ce nombre déconnecte ce compte, et lui seul : il est signé dans le
   * cookie, et un cookie d'une autre version est refusé. Absent, il vaut 0 —
   * les cookies émis avant qu'il n'existe restent donc bons.
   */
  version?: number;
}

/** Relu quand la variable change : un test, ou un roster réglé sans redémarrer. */
let cachedUsers: { brut: string; comptes: AuthUser[] } | null = null;

export function getAuthUsers(): AuthUser[] {
  const raw = process.env.AUTH_USERS;
  if (!raw) throw new Error("AUTH_USERS env var is not set");
  if (cachedUsers?.brut !== raw) cachedUsers = { brut: raw, comptes: JSON.parse(raw) as AuthUser[] };
  return cachedUsers.comptes;
}

/**
 * Le compte du roster qui correspond à ce qui a été tapé.
 *
 * La comparaison ignore la casse et les espaces de bord : le roster est écrit
 * en minuscules, mais on tape son prénom comme on l'écrit, et « Tony » se
 * voyait répondre « Identifiant ou mot de passe incorrect » — un message qui
 * envoie chercher l'erreur du mauvais côté.
 *
 * C'est bien l'entrée du roster qui est rendue, jamais ce qui a été saisi :
 * l'identifiant nomme le joueur dans toutes les parties enregistrées, et une
 * session ouverte sous « Tony » couperait son historique en deux. La
 * souplesse ne porte que sur la forme — elle n'ouvre aucun compte de plus, et
 * le mot de passe reste à vérifier.
 */
export function findUser(username: string): AuthUser | undefined {
  const cherche = username.trim().toLowerCase();
  if (!cherche) return undefined;
  return getAuthUsers().find((u) => u.username.trim().toLowerCase() === cherche);
}

// scrypt is Node's built-in choice for this — no bcrypt/argon2 dependency
// needed. Stored as "saltHex:hashHex" so verification doesn't need a
// separate place to keep the salt.
const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, salt, SCRYPT_KEYLEN);
  // Lengths always match here (fixed SCRYPT_KEYLEN) — timingSafeEqual
  // throws on mismatched lengths rather than just returning false.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const SESSION_COOKIE_NAME = "session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 90; // 90 days — 2 known people, not worth re-logging-in often
/**
 * Un mois pour un invité, prolongé à chaque visite (sessionAProlonger) : son
 * album et ses statistiques tiennent à ce cookie, et qui joue chaque semaine
 * ne doit jamais les perdre (décision de Pierre, 11 décembre 2026). C'était
 * une semaine fixe quand l'invité entrait par le mot de passe partagé
 * « demo » ; depuis l'entrée par pseudo, il n'y a plus de mot de passe à
 * changer sous un cookie qui survivrait.
 */
const SESSION_DEMO_TTL_MS = 1000 * 60 * 60 * 24 * 30;

/** Une session d'invité entamée depuis plus d'un jour repart pour un mois — une fois par jour au plus, pas à chaque requête. */
export function sessionAProlonger(session: { username: string; exp: number }, maintenant = Date.now()): boolean {
  return isDemoUsername(session.username) && session.exp - maintenant < SESSION_DEMO_TTL_MS - 24 * 3600_000;
}

/** Le cookie d'une session : il vit ce que vit la session. */
export function cookieDeSession(username: string) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(dureeDeSessionMs(username) / 1000),
  };
}

/** Combien de temps vit une session ouverte sous ce nom — le cookie suit. */
export function dureeDeSessionMs(username: string): number {
  return isDemoUsername(username) ? SESSION_DEMO_TTL_MS : SESSION_TTL_MS;
}

/** L'entrée du roster dont une session dépend : « demo » pour toutes les identités de démonstration. */
function compteDeSession(username: string): AuthUser | undefined {
  return findUser(isDemoUsername(username) ? DEMO_LOGIN_USERNAME : username);
}

interface SessionPayload {
  username: string;
  exp: number;
  /** La version du compte à l'émission — voir AuthUser.version. */
  v?: number;
}

function sign(payload: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET env var is not set");
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function createSessionToken(username: string): string {
  const payload: SessionPayload = {
    username,
    exp: Date.now() + dureeDeSessionMs(username),
    v: compteDeSession(username)?.version ?? 0,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expectedSig = sign(encoded);
  const a = Buffer.from(signature);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString()) as SessionPayload;
    if (typeof payload.username !== "string" || payload.exp < Date.now()) return null;
    // Le compte doit être encore là, à la même version. Seuls la signature et
    // l'échéance comptaient : retirer « demo » du roster, ou changer son mot
    // de passe, laissait les cookies déjà émis valables quatre-vingt-dix
    // jours, et il fallait changer AUTH_SECRET — déconnecter tout le monde —
    // pour en couper un.
    const compte = compteDeSession(payload.username);
    if (!compte || (payload.v ?? 0) !== (compte.version ?? 0)) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * The verified username for the current request, or null outside a request
 * (script context) or with no/invalid session cookie. Exists so callers can
 * resolve identity *before* entering a scope that can't call `cookies()`
 * itself — e.g. `unstable_cache`-wrapped functions (see getDbForUser in
 * lib/db/client.ts). Same read `getDb()` already does, just exposed on its
 * own so it doesn't have to be duplicated (this used to be inlined both in
 * getDb() and in app/(app)/layout.tsx).
 */
export async function getSessionUsername(): Promise<string | null> {
  let token: string | undefined;
  try {
    const jar = await cookies();
    token = jar.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    return null;
  }
  return verifySessionToken(token)?.username ?? null;
}
