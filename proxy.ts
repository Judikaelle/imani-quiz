import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

// Next.js 16 renamed middleware.ts to proxy.ts (see node_modules/next/dist/docs
// .../file-conventions/proxy.md) — same mechanism, new name/export. Defaults
// to the Node.js runtime already (setting `runtime` here would throw), which
// is what lets verifySessionToken use node:crypto directly.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (pathname === "/login") {
    // Already signed in — no reason to show the login form again.
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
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
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|api/parcours/copie|api/multi/|api/royale/|api/sante).*)",
  ],
};
