import { randomUUID } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { aNePasCompter, appareilDe, compteLesArrivees, COOKIE_VISITE, cookieDeVisite, demandeUneSession, estUnVisiteur, signalRecevable, sourceDe } from "@/lib/arrivee/arrivee";
import { noterEtape } from "@/lib/arrivee/noter";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

/**
 * Le tunnel d'arrivée, côté navigateur : l'accueil vu, l'essai joué, une
 * première partie, une partie finie — voir lib/arrivee/arrivee.ts. Le pseudo,
 * lui, s'écrit dans l'action de connexion.
 *
 * Hors du proxy, comme /api/sante : qui arrive n'a pas de session, et un
 * passage par le proxy compterait deux invocations au lieu d'une. Le
 * navigateur n'envoie chaque étape qu'une fois (components/arrivee/).
 *
 * Tout ce qui vient d'ici est vérifié : la même origine, une étape connue, des
 * chaînes courtes. Une partie ou une fin demandent un visiteur déjà vu et une
 * session. La réponse ne dit rien — 204, ou un refus sans corps.
 */
export const dynamic = "force-dynamic";

const rien = () => new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });

export async function POST(request: NextRequest) {
  // L'en-tête, pas `nextUrl` : sous `next start`, l'adresse de la requête porte le nom où le serveur écoute (« localhost »), pas celui qu'a visé le navigateur.
  const host = request.headers.get("host") ?? request.nextUrl.host;
  if (!compteLesArrivees(host) || aNePasCompter(request.headers)) return rien();
  const origine = request.headers.get("origin");
  if (!origine || URL.parse(origine)?.host !== host) return new NextResponse(null, { status: 403 });

  const texte = await request.text();
  if (texte.length > 1000) return new NextResponse(null, { status: 413 });
  let corps: unknown;
  try {
    corps = JSON.parse(texte);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const signal = signalRecevable(corps);
  if (!signal) return new NextResponse(null, { status: 400 });

  let visiteur = request.cookies.get(COOKIE_VISITE)?.value;
  const reponse = rien();
  if (demandeUneSession(signal.etape)) {
    if (!estUnVisiteur(visiteur) || !verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value)) return reponse;
  } else if (!estUnVisiteur(visiteur)) {
    visiteur = randomUUID();
    reponse.cookies.set(COOKIE_VISITE, visiteur, cookieDeVisite());
  }
  await noterEtape({
    visiteur,
    etape: signal.etape,
    quandMs: Date.now(),
    appareil: appareilDe(request.headers.get("user-agent")),
    source: sourceDe(signal.referent, signal.utm, host),
    langue: signal.langue,
  });
  return reponse;
}
