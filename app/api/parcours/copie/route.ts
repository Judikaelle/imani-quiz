/**
 * De quelle copie de travail vient ce serveur : la question que posent les
 * parcours avant de jouer (e2e/garde-du-serveur.ts, lib/depot/serveur-des-parcours.ts).
 *
 * Muette hors des parcours : `E2E_COPIE` n'est posé que dans l'environnement
 * de leur serveur (e2e/env.ts). Ailleurs, production comprise, la route
 * répond qu'elle n'existe pas. Elle échappe à la connexion (proxy.ts) : les
 * parcours la consultent avant d'ouvrir une session.
 */
export function GET() {
  const copie = process.env.E2E_COPIE;
  if (!copie) return new Response(null, { status: 404 });
  return Response.json({ copie });
}
