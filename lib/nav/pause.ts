/**
 * La ligne sous le titre du menu de pause.
 *
 * « Le chrono continue de tourner » est vrai pendant une question, et faux au
 * salon, où rien ne tourne encore : le menu de pause le disait pourtant à
 * qui l'ouvrait en attendant le lancement (signalé par Pierre le 14 octobre
 * 2026). Le salon le déclare donc (`setSalon`, lib/nav/partie.ts), avec la
 * place de qui regarde : l'hôte lance, les autres attendent qu'on lance.
 *
 * Pur, sans écran : importable d'un test.
 */
export type PlaceAuSalon = "hote" | "invite";

export function legendeDePause(enPartie: boolean, salon: PlaceAuSalon | null, chronoArrete = false): string {
  if (salon === "hote") return "Au salon, rien ne tourne : la partie attend que tu la lances.";
  if (salon === "invite") return "Au salon, rien ne tourne encore : la partie commence quand l'hôte la lance.";
  // L'Entraînement arrête son chrono pendant la pause (pauseSolo) : seul, il
  // n'y a personne à protéger. Ailleurs, d'autres jouent pendant qu'on s'arrête.
  if (chronoArrete) return "Le chrono est arrêté : il repart quand tu reprends.";
  return enPartie ? "Le chrono continue de tourner — l'arbitrage est côté serveur." : "Start ou Échap pour refermer.";
}

/**
 * Échap revient-il à la pause ?
 *
 * Non s'il a déjà servi : le menu des emotes le prend pour se refermer
 * (`preventDefault`), et la pause s'ouvrait dans la foulée par-dessus une
 * question chronométrée — un seul appui, deux crans. Non plus quand une autre
 * fenêtre est ouverte : c'est elle qu'Échap referme. Pour un `<dialog>` natif,
 * la pause doit même le laisser passer intact — son `preventDefault` annulait
 * la fermeture du dialogue, et ouvrait une pause invisible sous sa couche
 * (audit d'accessibilité du 20 novembre 2026).
 *
 * `autreFenetre` se lit avec `autreFenetreOuverte` (lib/a11y/fenetres.ts),
 * qui reconnaît les deux sortes de fenêtres.
 */
export function echapPourLaPause(e: { key: string; defaultPrevented: boolean }, autreFenetre: boolean): boolean {
  return e.key === "Escape" && !e.defaultPrevented && !autreFenetre;
}
