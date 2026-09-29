/**
 * Remettre une animation CSS à l'heure — UNE fois.
 *
 * Les scènes de la royale se jouent sur une horloge servie par le serveur, qui
 * ne bat que toutes les cent millisecondes : chaque animation est donc montée
 * avec un `animation-delay` NÉGATIF, le temps déjà écoulé dans son moment, pour
 * partir là où elle devrait déjà en être.
 *
 * LE PIÈGE, ET IL A COÛTÉ : réécrire ce retard à chaque battement. Le retard
 * d'une animation qui court DÉPLACE son temps local — à chaque battement,
 * l'animation avançait de son écoulé réel ET du retard ajouté. Elle courait
 * donc DEUX FOIS trop vite. Le voile de la royale le faisait depuis sa
 * naissance, et il « allait trop vite » ; les captures du rideau l'ont montré
 * fermé à 0,7 s au lieu de 1,4.
 *
 * Le retard se pose donc à la première peinture de l'élément, et plus jamais
 * — sauf si l'animation elle-même change (`nom`), auquel cas c'en est une
 * nouvelle, à remettre à l'heure à son tour. Posé directement sur l'élément,
 * hors du `style` de React : React ne touche pas à une propriété qu'il n'a
 * jamais posée, donc ne le réécrit jamais.
 */
export function aLHeure(nom: string, retardCss: string) {
  return (el: HTMLElement | SVGElement | null) => {
    if (!el || el.dataset.aLHeure === nom) return;
    el.dataset.aLHeure = nom;
    el.style.animationDelay = retardCss;
  };
}

/** Le retard qui fait partir une animation `depuisMs` après son début — ou `apresMs` plus tard. */
export const retard = (depuisMs: number, apresMs = 0) => `${Math.round(apresMs - depuisMs)}ms`;
