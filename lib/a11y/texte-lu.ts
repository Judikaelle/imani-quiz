/**
 * Ce qu'un lecteur d'écran trouve dans un fragment HTML rendu.
 *
 * Pour les tests qui rendent un composant (`renderToStaticMarkup`) et veulent
 * savoir ce qui s'entend, et non ce qui s'affiche : tout ce qui est sous un
 * `aria-hidden="true"` disparaît, les balises aussi, et les espaces se
 * resserrent. Les entités courantes sont décodées.
 *
 * Volontairement petit : il ne connaît ni `display: none` ni `hidden`, que
 * les composants du jeu n'utilisent pas pour masquer à la lecture.
 */
export function texteLu(html: string): string {
  const morceaux: string[] = [];
  // La profondeur d'imbrication sous le premier aria-hidden rencontré : tant
  // qu'elle est positive, rien ne s'entend.
  let masque = 0;
  const jeton = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g;
  for (const m of html.matchAll(jeton)) {
    const [, fermante, , attributs, autoFermante, texte] = m;
    if (texte !== undefined) {
      if (masque === 0) morceaux.push(texte);
      continue;
    }
    if (autoFermante || /^(br|img|input|hr|meta|link)$/i.test(m[2])) continue;
    if (fermante) {
      if (masque > 0) masque--;
      continue;
    }
    if (masque > 0) masque++;
    else if (/\baria-hidden="true"/.test(attributs ?? "")) masque = 1;
    // Une balise ouvrante sépare les mots comme le ferait un bloc.
    morceaux.push(" ");
  }
  return morceaux
    .join("")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Combien de fois `aiguille` s'entend dans `html`. */
export function foisLu(html: string, aiguille: string): number {
  return texteLu(html).split(aiguille).length - 1;
}
