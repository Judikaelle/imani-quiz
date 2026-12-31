import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookieDeSession, createSessionToken, SESSION_COOKIE_NAME, sessionAProlonger, verifySessionToken } from "@/lib/auth/session";
import { choisirLangue, COOKIE_LANGUE } from "@/lib/i18n/langues";
import { aiguiller, ENTETE_LANGUE, sorteDHote } from "@/lib/seo/public";

// Next.js 16 renamed middleware.ts to proxy.ts (see node_modules/next/dist/docs
// .../file-conventions/proxy.md) — same mechanism, new name/export. Defaults
// to the Node.js runtime already (setting `runtime` here would throw), which
// is what lets verifySessionToken use node:crypto directly.
export function proxy(request: NextRequest) {
  const reponse = aiguillage(request);
  const session = verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (session && sessionAProlonger(session)) {
    reponse.cookies.set(SESSION_COOKIE_NAME, createSessionToken(session.username), cookieDeSession(session.username));
  }
  // tricky-quiz.vercel.app sert le même site qu'imaniquiz.co : seul le second
  // doit être indexé (les déploiements de prévisualisation le sont déjà par Vercel).
  if (request.nextUrl.hostname.endsWith(".vercel.app")) reponse.headers.set("X-Robots-Tag", "noindex");
  return reponse;
}

function aiguillage(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (pathname === "/login") {
    // Already signed in — no reason to show the login form again.
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  // La langue d'une page publique vient de son adresse, jamais du client :
  // l'en-tête est effacé à chaque requête, et reposé ici seulement.
  const entetes = new Headers(request.headers);
  entetes.delete(ENTETE_LANGUE);
  // Seulement sans choix enregistré, et pour un navigateur qui dit sa langue : un robot d'indexation n'en dit aucune, et garde le français.
  const accept = request.headers.get("accept-language");
  const langueDuNavigateur = !request.cookies.has(COOKIE_LANGUE) && accept ? choisirLangue(undefined, accept) : undefined;
  const a = aiguiller(pathname, !!session, sorteDHote(request.nextUrl.hostname), langueDuNavigateur);
  // Une adresse qu'aucune page ne porte : Next répond par sa page 404.
  if (a.type === "introuvable") return NextResponse.rewrite(new URL("/_introuvable", request.url));
  if (a.type === "connexion") {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", a.suite);
    return NextResponse.redirect(loginUrl);
  }
  if (a.type === "rediriger") return NextResponse.redirect(new URL(a.vers, request.url));
  if (a.langue) entetes.set(ENTETE_LANGUE, a.langue);
  if (a.type === "reecrire") return NextResponse.rewrite(new URL(a.vers, request.url), { request: { headers: entetes } });
  return NextResponse.next({ request: { headers: entetes } });
}

export const config = {
  matcher: [
    // Everything except static assets and Next's own internals — auth
    // gating on those would just break CSS/JS/image loading for no reason.
    //
    // Les icônes de métadonnées en font partie, et l'oubli ne se voyait pas :
    // Next les sert à la racine (`/icon.svg`, `/apple-icon.png`), le garde les
    // prenait donc pour des pages et les redirigeait vers /login. Le navigateur
    // recevait du HTML à la place d'une image et n'affichait rien — en
    // particulier sur l'écran de connexion, où il n'y a par définition pas
    // encore de session.
    //
    // La route qui dit de quelle copie de travail vient le serveur des
    // parcours aussi : ils la consultent avant d'ouvrir une session, et elle
    // est muette hors d'eux (app/api/parcours/copie/route.ts).
    //
    // Et les relevés des parties, une fois par seconde et par joueur : passés
    // par ici, chacun comptait deux invocations chez Vercel au lieu d'une
    // (mesure du 2 décembre 2026). Ces routes vérifient la session elles-mêmes
    // et répondent 401 sans elle — lib/nav/icones.test.ts y veille.
    //
    // Et /api/sante, qu'un service de surveillance externe interroge sans
    // session : elle ne dit que la version et si les bases répondent.
    //
    // Et /api/conservation, que le cron de Vercel appelle sans session : elle
    // ne s'ouvre qu'à son jeton (CRON_SECRET).
    //
    // Et /api/arrivee, le tunnel d'arrivée : qui découvre le jeu n'a pas de
    // session, et la route vérifie elle-même l'origine et ce qu'on lui envoie.
    //
    // Et la police des emojis (public/fonts) : les pages publiques la lisent
    // aussi, et la redirection la remplaçait par des carrés vides.
    //
    // Et les sons et les images du décor (public/audio, public/decors) :
    // redirigé, chaque son faisait calculer une page entière, /login sans
    // session et /debug sur l'administration, vingt-quatre par visite (31 décembre 2026).
    //
    // Et ce que lisent les robots et les aperçus de liens — robots.txt,
    // sitemap.xml, llms.txt, le manifeste, l'image d'aperçu : derrière la connexion,
    // ils recevaient la page de connexion (audit du 8 décembre 2026).
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|robots.txt|sitemap.xml|llms.txt|manifest.webmanifest|opengraph-image|api/parcours/copie|api/multi/|api/royale/|api/sante|api/conservation|api/arrivee|fonts/|audio/|decors/).*)",
  ],
};
