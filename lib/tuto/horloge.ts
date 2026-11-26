/**
 * L'horloge du tuto animé : des minuteurs qu'on peut mettre en pause.
 *
 * Une scène est une suite d'attentes (le guide saute, parle, attend qu'on ait
 * lu). Toutes passent par ici : une pause les gèle, chacune avec le temps qui
 * lui restait, et la reprise les relance d'où elles en étaient — pas de zéro,
 * sinon une bulle relue repartait pour cinq secondes.
 *
 * Le temps et les minuteurs sont injectables : c'est ce qui permet de
 * l'éprouver sans navigateur (lib/tuto/horloge.test.ts).
 */

export interface Horloge {
  /** Appelle `fn` dans `ms` millisecondes de temps qui coule — pause exclue. */
  plus(fn: () => void, ms: number): void;
  pause(): void;
  reprendre(): void;
  readonly enPause: boolean;
  /** Oublie tout ce qui attendait, et sort de la pause : une nouvelle scène commence. */
  vider(): void;
}

interface Attente {
  fn: () => void;
  /** Quand elle doit partir, si l'horloge tourne. */
  fin: number;
  /** Ce qui lui reste, si l'horloge est en pause. */
  restant: number;
  id: unknown;
}

export function creerHorloge(
  maintenant: () => number = () => performance.now(),
  programmer: (fn: () => void, ms: number) => unknown = (fn, ms) => setTimeout(fn, ms),
  annuler: (id: unknown) => void = (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
): Horloge {
  const attentes = new Set<Attente>();
  let enPause = false;

  const lancer = (a: Attente, ms: number) => {
    a.fin = maintenant() + ms;
    a.id = programmer(() => {
      attentes.delete(a);
      a.fn();
    }, ms);
  };

  return {
    plus(fn, ms) {
      const a: Attente = { fn, fin: 0, restant: Math.max(0, ms), id: null };
      attentes.add(a);
      if (!enPause) lancer(a, a.restant);
    },
    pause() {
      if (enPause) return;
      enPause = true;
      const t = maintenant();
      for (const a of attentes) {
        annuler(a.id);
        a.id = null;
        a.restant = Math.max(0, a.fin - t);
      }
    },
    reprendre() {
      if (!enPause) return;
      enPause = false;
      for (const a of attentes) lancer(a, a.restant);
    },
    get enPause() {
      return enPause;
    },
    vider() {
      for (const a of attentes) annuler(a.id);
      attentes.clear();
      enPause = false;
    },
  };
}
