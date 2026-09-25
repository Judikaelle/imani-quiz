/**
 * Où revenir après la connexion.
 *
 * `next` vient de l'adresse (`/login?next=…`), donc de n'importe quel lien
 * qu'on a pu nous envoyer. Exiger qu'il commence par « / » ne suffisait pas :
 * `//autre-site.fr` commence par « / », et le navigateur le lit comme une
 * adresse sans protocole — on sortait du jeu vers un site étranger juste après
 * avoir tapé son mot de passe, ce qui est exactement la forme d'un
 * hameçonnage. `/\autre-site.fr` fait de même : les navigateurs lisent la
 * barre oblique inverse comme une barre ordinaire.
 *
 * Seul un chemin du site passe ; tout le reste ramène à l'accueil.
 */
export function cheminDeRetour(next: string | null | undefined): string {
  if (!next || !next.startsWith("/")) return "/";
  const second = next[1];
  if (second === "/" || second === "\\") return "/";
  // Un caractère de contrôle glissé avant la seconde barre (`/\t/site`) est
  // ignoré par les navigateurs lors de la lecture de l'adresse.
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  return next;
}
