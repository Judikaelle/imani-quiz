/**
 * La manette ne pilote que la page qu'on regarde.
 *
 * `navigator.getGamepads()` ne demande le focus à personne : il rend l'état
 * réel de la manette, que la page soit devant ou derrière. Tricky Quiz ouvert
 * dans un onglet pendant qu'on joue à autre chose, ce sont donc les boutons de
 * l'autre jeu qui naviguaient dans le menu, ouvraient le projecteur et
 * répondaient aux questions — sans que rien ne soit à l'écran pour le dire.
 *
 * Une page en arrière-plan n'a pas à réagir à quoi que ce soit.
 */
export interface Appuis {
  a: boolean;
  b: boolean;
  start: boolean;
  /** Y, LB et RB : l'atelier des figures s'en sert — le hasard, puis les catégories. */
  y: boolean;
  lb: boolean;
  rb: boolean;
}

export const AUCUN_APPUI: Appuis = { a: false, b: false, start: false, y: false, lb: false, rb: false };

/**
 * Cette page a-t-elle la main ?
 *
 * `hasFocus` est le signal qui compte : il tombe dès qu'une AUTRE APPLICATION
 * prend le dessus, ce que la visibilité ne dit pas — la fenêtre du navigateur
 * peut rester parfaitement visible à côté du jeu qu'on est en train de jouer.
 *
 * La visibilité s'y ajoute pour l'onglet passé en arrière-plan sur un écran où
 * le navigateur garde le focus, et parce qu'elle ne coûte rien.
 */
export function doitAgir(etat: { focus: boolean; visible: boolean }): boolean {
  return etat.focus && etat.visible;
}

/**
 * Ce qui vient d'être pressé — et rien, quand la page n'a pas la main.
 *
 * Le repère se met à jour DANS LES DEUX CAS, et c'est tout l'intérêt : une
 * touche tenue pendant qu'on était ailleurs est déjà connue comme enfoncée au
 * retour, donc elle ne produit pas de front. Sans ça, revenir sur l'onglet la
 * gâchette encore pressée déclencherait sur-le-champ ce qu'on venait
 * précisément d'empêcher — on aurait déplacé le problème d'une seconde.
 *
 * L'appelant remplace toujours son repère par `courant`, qu'il ait agi ou non.
 */
export function frontsMontants(precedent: Appuis, courant: Appuis, agit: boolean): Appuis {
  if (!agit) return AUCUN_APPUI;
  return {
    a: courant.a && !precedent.a,
    b: courant.b && !precedent.b,
    start: courant.start && !precedent.start,
    y: courant.y && !precedent.y,
    lb: courant.lb && !precedent.lb,
    rb: courant.rb && !precedent.rb,
  };
}
