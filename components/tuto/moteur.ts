"use client";

import { mouvementReduit } from "@/lib/a11y/mouvement";
import { amplitudeFor } from "@/lib/audio";
import { decalageDeVie, figureTiree, type Figure } from "@/lib/figure/figure";
import { svgDeFigure } from "@/lib/figure/dessin";
import { readFxEnabled, readFxVolume } from "@/lib/settings";
import { creerHorloge } from "@/lib/tuto/horloge";
import type { Dictionnaire } from "@/lib/i18n/fr";
import type { BaremeDuTuto } from "@/lib/tuto/parcours";

/**
 * Le moteur du tuto animé : un GUIDE — l'avatar de qui lit —, qui se déplace
 * par bonds dans la scène, désigne ce qu'il choisit d'un grain lancé en arc,
 * et explique tout en bulles de BD.
 *
 * Repris de la maquette *Le Tuto des points* (Dessins et graphismes/
 * tuto-sources/), où chaque règle a été jugée par Tony :
 *
 * - le guide ne se pose JAMAIS sur ce qu'il montre (`libre`) : posé dessus,
 *   il cachait justement ce qu'il choisissait ;
 * - une bulle cherche la place qui cache le moins autour de la tête, sinon la
 *   place libre la plus proche, reliée par trois points ;
 * - le temps de lire ne s'accélère jamais, même en mouvement réduit ;
 * - tombé à la renverse, il tombe vers le centre et se relève AVANT de parler.
 *
 * C'est du DOM écrit à la main, pas du React : une scène est une suite
 * d'attentes, chacune annulable (`tour`). Le composant ne fait que lui prêter
 * un élément et la défaire.
 */

/** Rejetée par une attente qu'une autre scène a interrompue. */
export const ARRET = Symbol("arrêt du tuto");

export const TAILLE = 84;
/** Ce qu'il ne faut jamais cacher : le guide et ses bulles se placent hors de ces éléments. */
const CONTENU = [
  "ligne-resume", "allie", "diapo", "perso", "morale", "enonce", "tuile", "mise",
  "pot-compte", "pot-verre", "pot-nom", "ticket", "paire", "legende-pots", "curseur", "carte", "flamme",
  "mini-pile", "plafond", "couloir", "ligne", "chrono", "chrono-lib", "score-lib", "score-n", "dents",
  "terme", "signe", "regle", "chemin-point",
].map((c) => `.tt-${c}`).join(",");

interface Rect {
  e: Element;
  l: number;
  t: number;
  r: number;
  b: number;
}
type Boite = Omit<Rect, "e">;
interface Point {
  x: number;
  y: number;
}

const recouvre = (a: Boite, b: Boite) =>
  Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const hasard = (a: number, b: number) => a + Math.random() * (b - a);
const borne = (v: number, a: number, z: number) => Math.min(z, Math.max(a, v));

/** Les décalages essayés autour d'une place voulue, du plus proche au plus loin (on préfère bouger de côté). */
const DECALAGES: [number, number][] = (() => {
  const d: [number, number][] = [];
  for (let dx = -360; dx <= 360; dx += 12) for (let dy = -420; dy <= 300; dy += 12) d.push([dx, dy]);
  return d.sort((a, b) => Math.hypot(a[0], a[1] * 1.4) - Math.hypot(b[0], b[1] * 1.4));
})();

/**
 * Un élément, ses classes et son contenu. Les classes s'écrivent en entier,
 * `tt-` compris : lib/styles-vivants.test.ts cherche chaque classe de la
 * feuille dans le code, et un nom fabriqué lui échapperait.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, classes?: string | null, html?: string | null) {
  const elt = document.createElement(tag);
  if (classes) elt.className = classes;
  if (html != null) elt.innerHTML = html;
  return elt;
}

/** La couleur de chaque sorte de points : la base en or, la bonne réponse en vert… */
export const CLASSE_DE_SORTE = {
  base: "tt-j-base",
  juste: "tt-j-juste",
  mise: "tt-j-mise",
  serie: "tt-j-serie",
  vite: "tt-j-vite",
} as const;
export type Sorte = keyof typeof CLASSE_DE_SORTE;

/* ---------- Les sons : synthétisés, dosés par les Options comme les emotes ---------- */

let audio: AudioContext | null = null;
function eveiller(): AudioContext | null {
  try {
    if (!audio) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}
/** Le niveau de la synthèse avant les réglages du joueur. */
const NIVEAU = 0.9;
function bip(f1: number, f2: number, dur: number, type: OscillatorType = "sine", vol = 0.12, quand = 0) {
  if (!readFxEnabled()) return;
  const a = eveiller();
  if (!a) return;
  const v = vol * NIVEAU * amplitudeFor(readFxVolume());
  if (v <= 0.0001) return;
  const t = a.currentTime + quand;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
let hauteur = 0;
export const son = {
  jeton: () => {
    hauteur = (hauteur + 1) % 12;
    const f = 900 + hauteur * 55;
    bip(f, f * 1.25, 0.09, "triangle", 0.09);
  },
  perte: () => bip(520, 140, 0.28, "sawtooth", 0.06),
  tampon: () => {
    bip(180, 60, 0.12, "square", 0.08);
    bip(1200, 900, 0.06, "sine", 0.05);
  },
  clic: () => bip(1500, 1100, 0.04, "square", 0.04),
  morsure: () => {
    bip(140, 70, 0.14, "square", 0.1);
    bip(900, 300, 0.08, "sawtooth", 0.04);
  },
  flamme: () => bip(300, 900, 0.18, "triangle", 0.07),
  vif: () => bip(700, 2200, 0.16, "sine", 0.08),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => bip(f, f, 0.22, "triangle", 0.1, i * 0.11)),
  pas: () => bip(240, 200, 0.03, "square", 0.025),
  gonfle: () => bip(180, 760, 0.9, "triangle", 0.06),
  pop: () => {
    bip(1100, 120, 0.16, "square", 0.08);
    bip(2400, 600, 0.08, "sawtooth", 0.04);
  },
  /** Le « wouah-wouah » du trombone triste : la chute des yeux fermés. */
  flop: () =>
    [392, 370, 349, 330].forEach((f, i) => bip(f, i === 3 ? f * 0.78 : f * 0.97, i === 3 ? 0.7 : 0.28, "sawtooth", 0.06, i * 0.3)),
  saut: () => bip(260, 520, 0.12, "sine", 0.06),
  pose: () => bip(160, 90, 0.07, "triangle", 0.07),
  /** Le babil du guide : une syllabe par mot, comme une voix de figurine. */
  bla: () => {
    const f = hasard(520, 760);
    bip(f, f * hasard(0.85, 1.15), 0.05, "square", 0.025);
  },
  bulle: () => bip(900, 1300, 0.06, "sine", 0.05),
};

/* ---------- Le moteur ---------- */

/** Les phrases du tuto, telles que le dictionnaire les donne. */
export type Histoire = Dictionnaire["multi"]["tuto"]["histoire"];

export interface OptionsDuMoteur {
  scene: HTMLElement;
  /** La région `aria-live` où chaque bulle est recopiée pour les lecteurs d'écran. */
  lu: HTMLElement;
  figure: Figure;
  /** Le nom de qui lit, pour le décalage de sa figure vivante. */
  nom: string;
  bareme: BaremeDuTuto;
  /** Le récit, dans la langue de qui lit (`multi.tuto.histoire`). */
  textes: Histoire;
  /** L'échelle à laquelle la scène est montrée (1 : telle quelle). Lue à chaque mesure : la fenêtre peut changer. */
  echelle?: () => number;
}

export type Moteur = ReturnType<typeof creerMoteur>;

export function creerMoteur({ scene, lu, figure, nom, bareme, textes: t, echelle = () => 1 }: OptionsDuMoteur) {
  const VITESSE = mouvementReduit() ? 0.02 : 1;
  let tour = 0;
  let nFig = 0;
  /**
   * Tous les minuteurs de la scène : la pause les gèle, la scène suivante les
   * emporte. Rien dans le tuto ne doit passer par un `setTimeout` direct — il
   * continuerait de courir pendant la pause.
   */
  const horloge = creerHorloge();
  const plus = (fn: () => void, ms: number) => horloge.plus(fn, ms);
  /** Les animations gelées par la pause, pour ne relancer qu'elles (une chute finie, rejouée, retomberait). */
  let gelees: Animation[] = [];

  /** Attend `ms` ; rejette si une autre scène a commencé entre-temps. `lecture` : le temps de lire ne s'accélère jamais. */
  function attendre(ms: number, lecture = false): Promise<void> {
    const mien = tour;
    return new Promise((ok, ko) => plus(() => (mien === tour ? ok() : ko(ARRET)), lecture ? ms : ms * VITESSE));
  }

  const vie = (qui: string) => `-${decalageDeVie(qui).toFixed(2)}s`;
  const svgFigure = (f: Figure, label: string) =>
    svgDeFigure(f, { id: `tt${nFig++}`, cadrage: "serre", vivant: true, label });
  const figureDe = (qui: string) => figureTiree(`joueur:${qui}`);
  const couleurDuGuide = `#${figure.couleur}`;

  /**
   * La boîte d'un élément, en pixels DE LA SCÈNE.
   *
   * La scène est mise à l'échelle pour remplir la fenêtre : l'écran mesure en
   * pixels agrandis (`getBoundingClientRect`), alors que tout ce qu'on place
   * dedans (`left`, `top`) se compte en pixels de la scène. Toute mesure passe
   * donc par ici, qui divise par l'échelle — un seul oubli, et le guide se
   * poserait à côté de ce qu'il montre, d'autant plus loin que l'écran est grand.
   */
  function boite(elt: Element) {
    const z = echelle() || 1;
    const s = scene.getBoundingClientRect();
    const r = elt.getBoundingClientRect();
    return {
      l: (r.left - s.left) / z,
      t: (r.top - s.top) / z,
      r: (r.right - s.left) / z,
      b: (r.bottom - s.top) / z,
      w: r.width / z,
      h: r.height / z,
    };
  }
  /**
   * `pourUneBulle` : ce qu'une bulle doit éviter en plus. Elle reste ouverte
   * pendant que la scène continue : ce qui attend (`tt-attend`) va paraître
   * SOUS ELLE — les termes de l'addition apparaissaient un à un sous la bulle
   * qui les annonçait —, et la réaction du guide, posée juste avant qu'il
   * parle, se retrouvait sur ses mots (Tony, 1er décembre 2026).
   */
  function rectsDuContenu(ignorer: Element | null, pourUneBulle = false): Rect[] {
    return [...scene.querySelectorAll(pourUneBulle ? `${CONTENU},.tt-reaction` : CONTENU)]
      .filter((elt) => !(ignorer && ignorer.contains(elt)) && (pourUneBulle || !elt.closest(".tt-attend")))
      .map((elt) => {
        const { l, t, r, b } = boite(elt);
        return { e: elt, l, t, r, b };
      })
      .filter((r) => r.r > r.l && r.b > r.t);
  }
  /** Le centre d'un élément, en pixels de la scène. */
  function centre(el: Element): Point {
    const r = boite(el);
    return { x: r.l + r.w / 2, y: r.t + r.h / 2 };
  }

  /* ----- Le guide ----- */
  const el = h("div", "tt-guide");
  // `.figure` (sans préfixe) : c'est elle qui fait jouer les gestes des emotes du jeu (`[data-emote]`).
  el.classList.add("figure");
  el.innerHTML = `<div class="tt-ombre-sol"></div><div class="tt-corps"><div class="tt-fig-guide"></div></div>`;
  const corps = el.querySelector<HTMLElement>(".tt-corps")!;
  const figEl = el.querySelector<HTMLElement>(".tt-fig-guide")!;
  figEl.innerHTML = svgFigure(figure, t.tonAvatar);
  el.style.setProperty("--vie-decalage", vie(nom));
  const bulle = h("div", "tt-bulle");
  bulle.setAttribute("aria-hidden", "true");
  let queue: HTMLElement[] = [];
  /** Le geste en cours : un geste plus récent garde la main sur la fin du précédent. */
  let geste = 0;
  let chuteEnCours: Animation | null = null;
  let sensDeChute = 1;

  const g = {
    x: -80,
    y: 400,
    t: 1,
    el,
    corps,
    bulle,
    /** Pendant la course, son couloir : il y est posé, ce n'est pas du contenu qu'il cache. */
    couloir: null as Element | null,
    monter() {
      scene.append(el, bulle);
      this.placer();
    },
    placer() {
      el.style.translate = `${this.x - TAILLE / 2}px ${this.y - TAILLE}px`;
    },
    bornes(p: Point): Point {
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      return { x: Math.min(W - 44, Math.max(44, p.x)), y: Math.min(H - 8, Math.max(TAILLE * this.t + 8, p.y)) };
    },
    taille(t: number) {
      this.t = t;
      el.style.setProperty("--t", String(t));
    },
    /** Ce que le corps occupe vraiment (la figure ne remplit pas tout son cadre de 84 px). */
    corpsA(x: number, y: number, marge = 0): Boite {
      const t = this.t;
      return { l: x - 31 * t - marge, r: x + 31 * t + marge, t: y - 78 * t - marge, b: y - 2 + marge };
    },
    /** La place libre la plus proche de celle voulue : le guide ne se pose jamais sur ce qu'il montre. */
    libre(p: Point): Point {
      const rects = rectsDuContenu(this.couloir);
      const d0 = this.bornes(p);
      let meilleure = d0;
      let cout = Infinity;
      for (const [dx, dy] of DECALAGES) {
        const c = this.bornes({ x: d0.x + dx, y: d0.y + dy });
        const occupe = this.corpsA(c.x, c.y, 12);
        let recouvert = 0;
        for (const r of rects) recouvert += recouvre(occupe, r);
        if (recouvert === 0) return c;
        const score = recouvert * 10 + Math.hypot(c.x - d0.x, (c.y - d0.y) * 1.4);
        if (score < cout) {
          cout = score;
          meilleure = c;
        }
      }
      return meilleure;
    },
    /** Le point où se poser près d'un élément : à côté, dessus, ou dessous. */
    pres(cible: Element, ou: "gauche" | "droite" | "sur" | "dessous" | "haut" = "gauche", dx = 0, dy = 0): Point {
      const r = boite(cible);
      const L = r.l;
      const T = r.t;
      const cx = L + r.w / 2;
      const p =
        ou === "gauche"
          ? { x: L - 50, y: T + r.h }
          : ou === "droite"
            ? { x: L + r.w + 50, y: T + r.h }
            : ou === "sur"
              ? { x: cx, y: T + r.h * 0.7 }
              : ou === "dessous"
                ? { x: cx, y: T + r.h + TAILLE * this.t + 12 }
                : { x: cx, y: T };
      return { x: p.x + dx, y: p.y + dy };
    },
    regarder(cible: Element) {
      const c = centre(cible);
      el.dataset.face = c.x < this.x - 8 ? "-1" : "1";
      const dy = Math.max(-1, Math.min(1, (c.y - (this.y - TAILLE * 0.6)) / 120));
      el.style.setProperty("--regard-x", "3px");
      el.style.setProperty("--regard-y", `${(dy * 3).toFixed(1)}px`);
    },
    devant() {
      el.style.removeProperty("--regard-x");
      el.style.removeProperty("--regard-y");
    },
    /**
     * Le déplacement du guide, toujours en PETITS BONDS (Tony, 26 novembre
     * 2026 : « des petits bonds, tout satisfaisant ») : il se tasse avant de
     * partir, chaque bond est un petit arc où il s'étire et penche vers où il
     * va, et chaque pose l'écrase un peu. Rien ne reste derrière lui : les
     * bouffées de poussière (des ovales) puis la traînée au pointillé
     * faisaient tache, et ont été retirées (Tony, 26 novembre 2026).
     * `chemin` : les points par où passer, le premier étant là où il est.
     */
    async sautiller(chemin: Point[], { haut = 1 } = {}) {
      const ELAN = 110;
      const PAR_BOND = 230;
      const vers = (x: number, y: number) => `${x - TAILLE / 2}px ${y - TAILLE}px`;
      // Les bonds de chaque morceau du chemin : courts, et d'autant plus nombreux que le morceau est long.
      const bonds: { a: Point; b: Point }[] = [];
      for (let i = 1; i < chemin.length; i++) {
        const a = chemin[i - 1];
        const b = chemin[i];
        const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 95));
        for (let k = 0; k < n; k++)
          bonds.push({
            a: { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n },
            b: { x: a.x + ((b.x - a.x) * (k + 1)) / n, y: a.y + ((b.y - a.y) * (k + 1)) / n },
          });
      }
      if (!bonds.length) return;
      const duree = bonds.length * PAR_BOND;
      const cadres: Keyframe[] = [];
      const PAS = 8;
      bonds.forEach(({ a, b }, i) => {
        const long = Math.hypot(b.x - a.x, b.y - a.y);
        const hauteur = (16 + Math.min(22, long * 0.25)) * haut;
        for (let k = 0; k <= PAS; k++) {
          if (i > 0 && k === 0) continue;
          const t = k / PAS;
          const arc = hauteur * 4 * t * (1 - t);
          cadres.push({ translate: vers(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - arc), offset: (i + t) / bonds.length });
        }
      });
      const fin = chemin[chemin.length - 1];
      const sens = fin.x < chemin[0].x - 2 ? -1 : 1;
      el.dataset.face = String(sens);
      this.devant();
      // L'élan : il se tasse, puis part. Le premier cadre tient pendant l'élan.
      corps.animate([{ scale: `${this.t}` }, { scale: `${this.t * 1.12} ${this.t * 0.86}` }, { scale: `${this.t}` }], {
        duration: (ELAN + 60) * VITESSE,
      });
      el.classList.add("tt-en-l-air");
      const anim = el.animate(cadres, { duration: duree * VITESSE, delay: ELAN * VITESSE, easing: "linear", fill: "backwards" });
      // Chaque bond a son corps : il s'étire en partant, penche vers où il va,
      // et s'écrase en se posant — sur la figure seule, que le saut emporte.
      const penche = sens * 7;
      const corpsDuBond = figEl.animate(
        [
          { scale: "1.1 0.88", rotate: "0deg" },
          { scale: "0.9 1.12", rotate: `${penche}deg`, offset: 0.22 },
          { scale: "1 1", rotate: `${penche * 0.6}deg`, offset: 0.5 },
          { scale: "0.95 1.06", rotate: `${penche * 0.3}deg`, offset: 0.82 },
          { scale: "1.12 0.86", rotate: "0deg" },
        ],
        { duration: PAR_BOND * VITESSE, iterations: bonds.length, delay: ELAN * VITESSE, easing: "ease-in-out" },
      );
      bonds.forEach((_, i) => {
        plus(() => son.saut(), (ELAN + i * PAR_BOND) * VITESSE);
        plus(() => son.pose(), (ELAN + (i + 1) * PAR_BOND - 20) * VITESSE);
      });
      this.x = fin.x;
      this.y = fin.y;
      this.placer();
      try {
        await attendre(ELAN + duree);
      } finally {
        anim.cancel();
        corpsDuBond.cancel();
        el.classList.remove("tt-en-l-air");
      }
    },
    /**
     * Jusqu'au point en contournant un élément, comme on le ferait : tout
     * droit si la voie est libre, sinon par en dessous (au sol, sous
     * l'élément), et seulement à défaut par-dessus. Avant, il passait
     * toujours d'un côté à l'autre par-dessus — gauche, droite, gauche… : pas
     * très organique (Tony, 26 novembre 2026).
     */
    async allerAutour(p: Point, obstacle: Element) {
      this.fermer();
      const d = this.libre(p);
      const a = { x: this.x, y: this.y };
      if (Math.hypot(d.x - a.x, d.y - a.y) < 4) return;
      const o = boite(obstacle);
      const H = scene.clientHeight;
      // Un morceau de chemin est bloqué si le corps — l'arc du bond compris — touche l'élément.
      const bloque = (u: Point, v: Point, arc: number) => {
        for (let k = 0; k <= 16; k++) {
          const q = { x: u.x + ((v.x - u.x) * k) / 16, y: u.y + ((v.y - u.y) * k) / 16 };
          const c = this.corpsA(q.x, q.y, 4);
          if (recouvre({ ...c, t: c.t - arc }, o) > 0) return true;
        }
        return false;
      };
      const ySol = H - 10;
      const yHaut = Math.max(TAILLE * this.t + 6, o.t - 14);
      // Chaque chemin avec la hauteur de ses bonds : au ras du sol sous l'élément, de petits bonds.
      const chemins: { points: Point[]; haut: number; arc: number }[] = [
        { points: [a, d], haut: 1, arc: 38 },
        { points: [a, { x: a.x, y: ySol }, { x: d.x, y: ySol }, d], haut: 0.45, arc: 18 },
        { points: [a, { x: a.x, y: yHaut }, { x: d.x, y: yHaut }, d], haut: 0.85, arc: 0 },
      ];
      const choisi =
        chemins.find((ch) => ch.points.slice(1).every((v, i) => !bloque(ch.points[i], v, ch.arc))) ?? chemins[1];
      const net = choisi.points.filter((q, i) => i === 0 || Math.hypot(q.x - choisi.points[i - 1].x, q.y - choisi.points[i - 1].y) > 2);
      await this.sautiller(net, { haut: choisi.haut });
    },
    /** En petits bonds jusqu'au point (la place libre la plus proche, sauf `libre: false`). */
    async aller(p: Point, { haut = 1, libre = true } = {}) {
      this.fermer();
      const d = libre ? this.libre(p) : this.bornes(p);
      if (Math.hypot(d.x - this.x, d.y - this.y) < 4) return;
      await this.sautiller([{ x: this.x, y: this.y }, d], { haut });
    },
    /**
     * Choisit un élément SANS MONTER DESSUS : il se pose à côté et lance un
     * grain de sa couleur, en arc, avec une traînée au pointillé ; l'élément
     * est choisi quand le grain l'atteint.
     */
    async sur(cible: HTMLElement, choisir?: () => void) {
      await this.aller(this.pres(cible, "sur"));
      this.regarder(cible);
      await this.lancer(cible);
      cible.classList.remove("tt-foule");
      void cible.offsetWidth;
      cible.classList.add("tt-foule");
      choisir?.();
      await attendre(220);
    },
    async lancer(cible: Element) {
      const b = centre(cible);
      const face = b.x < this.x ? -1 : 1;
      el.dataset.face = String(face);
      const a = { x: this.x + face * 24 * this.t, y: this.y - 46 * this.t };
      const sommet = Math.min(a.y, b.y) - 40 - Math.abs(b.x - a.x) * 0.18;
      const pt = (u: number) => ({
        x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * ((a.x + b.x) / 2) + u * u * b.x,
        y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * sommet + u * u * b.y,
      });
      corps.animate([{ translate: "0 0" }, { translate: "0 -12px" }, { translate: "0 0" }], { duration: 240 });
      son.saut();
      const balle = h("i", "tt-balle");
      balle.style.background = couleurDuGuide;
      scene.append(balle);
      const N = 16;
      const cadres: Keyframe[] = [];
      for (let k = 0; k <= N; k++) {
        const q = pt(k / N);
        cadres.push({ translate: `${q.x - 7}px ${q.y - 7}px` });
      }
      const duree = 480;
      balle.animate(cadres, { duration: duree * VITESSE, easing: "linear", fill: "forwards" });
      for (let k = 1; k < N; k++)
        plus(() => {
          const q = pt(k / N);
          const d = h("i", "tt-trace");
          d.style.background = couleurDuGuide;
          d.style.left = `${q.x}px`;
          d.style.top = `${q.y}px`;
          scene.append(d);
          plus(() => d.remove(), 950);
        }, (k / N) * duree * VITESSE);
      try {
        await attendre(duree);
      } finally {
        balle.remove();
      }
      this.grains(couleurDuGuide, 10, b);
      son.pose();
      son.clic();
    },
    /** L'ego qui gonfle, puis qui éclate. */
    async gonfler() {
      this.fermer();
      son.gonfle();
      const a = corps.animate([{ scale: `${this.t}` }, { scale: `${this.t * 1.5}` }], {
        duration: 900 * VITESSE,
        easing: "cubic-bezier(.3,1.3,.6,1)",
        fill: "forwards",
      });
      try {
        await attendre(1300);
      } finally {
        a.cancel();
      }
      son.pop();
      this.grains("#ffffff", 18, { x: this.x, y: this.y - TAILLE * this.t * 0.8 });
      corps.animate(
        [{ scale: `${this.t * 1.5}` }, { scale: `${this.t * 0.75}` }, { scale: `${this.t * 1.08}` }, { scale: `${this.t}` }],
        { duration: 520 * VITESSE, easing: "ease-out" },
      );
      await attendre(520);
    },
    /** Tombe à la renverse VERS LE CENTRE de la scène, et y reste jusqu'à `debout`. */
    async chute() {
      this.fermer();
      const sens = this.x > scene.clientWidth / 2 ? -1 : 1;
      sensDeChute = sens;
      chuteEnCours = corps.animate(
        [
          { rotate: "0deg", translate: "0 0" },
          { rotate: `${-sens * 18}deg`, translate: "0 -22px", offset: 0.35 },
          { rotate: `${sens * 92}deg`, translate: `${sens * 6}px 6px` },
        ],
        { duration: 560 * VITESSE, easing: "ease-in", fill: "forwards" },
      );
      plus(() => son.pose(), 520 * VITESSE);
      await attendre(560);
      // Les étoiles tournent au-dessus de la tête couchée, pas là où elle était debout.
      const elt = h("div", "tt-reaction", "💫");
      elt.style.left = `${this.x + sens * 62 * this.t - 22}px`;
      elt.style.top = `${this.y - 70 * this.t}px`;
      scene.append(elt);
      plus(() => elt.remove(), 1800);
      son.bulle();
    },
    async debout() {
      const sens = sensDeChute;
      chuteEnCours?.cancel();
      chuteEnCours = null;
      corps.animate(
        [
          { rotate: `${sens * 92}deg`, translate: `${sens * 6}px 6px` },
          { rotate: `${-sens * 8}deg`, translate: "0 -12px", offset: 0.6 },
          { rotate: "0deg", translate: "0 0" },
        ],
        { duration: 480 * VITESSE, easing: "ease-out" },
      );
      son.saut();
      await attendre(480);
    },
    /** Glisse en ligne droite (la course), en trottant. */
    async glisser(p: Point, ms: number) {
      this.fermer();
      const d = this.bornes(p);
      el.dataset.face = d.x < this.x ? "-1" : "1";
      figEl.classList.add("tt-court");
      const anim = el.animate(
        [{ translate: `${this.x - TAILLE / 2}px ${this.y - TAILLE}px` }, { translate: `${d.x - TAILLE / 2}px ${d.y - TAILLE}px` }],
        { duration: ms * VITESSE, easing: "cubic-bezier(.5,0,.4,1)" },
      );
      this.x = d.x;
      this.y = d.y;
      this.placer();
      try {
        await attendre(ms);
      } finally {
        anim.cancel();
        figEl.classList.remove("tt-court");
      }
    },
    /** Joue un geste des emotes du jeu (emote-fete, emote-panique…) pendant `ms`. */
    geste(boucle: string, ms = 1600) {
      el.dataset.emote = boucle;
      el.style.setProperty("--emote-boucle", boucle);
      const mien = ++geste;
      plus(() => {
        if (mien === geste) delete el.dataset.emote;
      }, ms);
    },
    /** Une réaction du catalogue des emotes, dans sa petite bulle, à côté de la tête. */
    reagir(emoji: string, boucle?: string) {
      const r = h("div", "tt-reaction", emoji);
      const cote = this.x > scene.clientWidth - 90 ? -1 : 1;
      r.style.left = `${this.x + cote * 34 * this.t - (cote < 0 ? 46 : 0)}px`;
      r.style.top = `${this.y - TAILLE * this.t * 0.95}px`;
      scene.append(r);
      plus(() => r.remove(), 1800);
      if (boucle) this.geste(boucle, 1600);
      son.bulle();
    },
    grains(couleur = "var(--candy-gold)", n = 14, ou: Point | null = null) {
      const o = ou ?? { x: this.x, y: this.y - TAILLE * this.t * 0.5 };
      for (let i = 0; i < n; i++) {
        const gr = h("i", "tt-grain");
        const a = hasard(0, Math.PI * 2);
        const d = hasard(30, 80);
        gr.style.background = couleur;
        gr.style.left = `${o.x}px`;
        gr.style.top = `${o.y}px`;
        gr.style.setProperty("--gx", `${Math.cos(a) * d}px`);
        gr.style.setProperty("--gy", `${Math.sin(a) * d - 20}px`);
        scene.append(gr);
        plus(() => gr.remove(), 900);
      }
    },
    fermer() {
      bulle.classList.remove("tt-ouverte");
      queue.forEach((q) => q.remove());
      queue = [];
    },
    /**
     * Parle : la bulle s'ouvre au-dessus de la tête (ou à côté, faute de
     * place), les mots arrivent un à un, puis on attend le temps de lire.
     */
    async dire(html: string, { garder = true, lire = 1, vers = null as "gauche" | "droite" | null } = {}) {
      queue.forEach((q) => q.remove());
      queue = [];
      bulle.className = "tt-bulle";
      bulle.innerHTML = html;
      lu.textContent = bulle.textContent;
      // Les mots, un par un.
      let i = 0;
      const marcher = (n: Node) => {
        for (const c of [...n.childNodes]) {
          if (c.nodeType === Node.TEXT_NODE) {
            const frag = document.createDocumentFragment();
            (c.textContent ?? "").split(/(\s+)/).forEach((m) => {
              if (!m) return;
              if (/^\s+$/.test(m)) {
                frag.append(m);
                return;
              }
              const s = h("span", "tt-mot");
              s.textContent = m;
              s.style.animationDelay = `${i++ * 55 * VITESSE}ms`;
              frag.append(s);
            });
            c.replaceWith(frag);
          } else if (c.nodeType === Node.ELEMENT_NODE) marcher(c);
        }
      };
      marcher(bulle);
      for (let k = 0; k < i; k++) plus(() => son.bla(), k * 55 * VITESSE);
      // Où la poser : parmi les places autour de la tête, celle qui cache le moins de contenu.
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      const w = bulle.offsetWidth;
      const hb = bulle.offsetHeight;
      const t = this.t;
      const tete = this.y - TAILLE * t;
      const vg = vers ? vers === "gauche" : this.x < W / 2;
      const places: { type: string; left: number; top: number }[] = [];
      const yHaut = tete - hb - 16;
      for (const mode of vg ? ["g", "c", "d"] : ["d", "c", "g"]) {
        const voulu = mode === "g" ? this.x + 34 - w : mode === "d" ? this.x - 34 : this.x - w / 2;
        places.push({ type: "haut", left: borne(voulu, 8, W - w - 8), top: yHaut });
      }
      const yCote = tete + TAILLE * t * 0.35 - hb / 2;
      for (const c of vg ? ["tt-cote-g", "tt-cote-d"] : ["tt-cote-d", "tt-cote-g"])
        places.push({
          type: c,
          left: c === "tt-cote-d" ? this.x + 40 * t + 6 : this.x - 40 * t - 6 - w,
          top: borne(yCote, 6, H - hb - 6),
        });
      const rects = rectsDuContenu(null, true);
      const occupe = this.corpsA(this.x, this.y);
      let choisie = places[0];
      let cout = Infinity;
      places.forEach((pl, k) => {
        const r = { l: pl.left, t: pl.top, r: pl.left + w, b: pl.top + hb };
        let c = k * 3; // à recouvrement égal, l'ordre de préférence
        for (const x of rects) c += recouvre(r, x);
        c += recouvre(r, occupe) * 20;
        if (pl.top < 6 || pl.left < 4 || pl.left + w > W - 4 || pl.top + hb > H - 4) c += 1e6;
        if (pl.type === "haut" && (this.x < pl.left + 14 || this.x > pl.left + w - 14)) c += 1e6; // la pointe n'atteint plus la tête
        if (c < cout) {
          cout = c;
          choisie = pl;
        }
      });
      // Rien de libre près de la tête : la place libre la plus proche, n'importe où dans la scène.
      if (cout >= 20) {
        let mieux: typeof choisie | null = null;
        let dist = Infinity;
        const autour = this.corpsA(this.x, this.y, 8);
        for (let tp = 6; tp <= H - hb - 6; tp += 8)
          for (let lf = 8; lf <= W - w - 8; lf += 8) {
            const r = { l: lf, t: tp, r: lf + w, b: tp + hb };
            if (recouvre(r, autour)) continue;
            if (rects.some((x) => recouvre(r, x) > 0)) continue;
            const dd = Math.hypot(lf + w / 2 - this.x, tp + hb / 2 - tete);
            if (dd < dist) {
              dist = dd;
              mieux = { type: "loin", left: lf, top: tp };
            }
          }
        if (mieux) choisie = mieux;
      }
      const { left, top } = choisie;
      if (choisie.type === "loin") {
        bulle.classList.add("tt-loin");
        // Du bord de la bulle le plus proche jusqu'au-dessus de la tête : trois points qui rapetissent.
        const hx = this.x;
        const hy = tete + 4;
        const bx = borne(hx, left + 12, left + w - 12);
        const by = borne(hy, top + 8, top + hb - 8);
        (
          [
            [0.3, 13],
            [0.58, 9],
            [0.82, 6],
          ] as const
        ).forEach(([u, d], k) => {
          const q = h("i", "tt-queue-point");
          q.style.width = q.style.height = `${d}px`;
          q.style.left = `${bx + (hx - bx) * u}px`;
          q.style.top = `${by + (hy - by) * u}px`;
          q.style.animationDelay = `${k * 60}ms`;
          scene.append(q);
          queue.push(q);
        });
      } else if (choisie.type === "haut") bulle.style.setProperty("--pointe", `${borne(this.x - left, 18, w - 18)}px`);
      else {
        bulle.classList.add(choisie.type);
        bulle.style.setProperty("--pointe-y", `${borne(tete + TAILLE * t * 0.35 - top, 14, hb - 14)}px`);
      }
      bulle.style.left = `${left}px`;
      bulle.style.top = `${top}px`;
      void bulle.offsetWidth;
      bulle.classList.add("tt-ouverte");
      son.bulle();
      const lettres = (bulle.textContent ?? "").length;
      await attendre(i * 55);
      await attendre(Math.min(5200, 900 + lettres * 38) * lire, true);
      if (!garder) this.fermer();
    },
  };

  /* ----- Les autres figures (Léa, Inès…) ----- */
  function perso(qui: string, classe = "tt-perso") {
    const p = h("div", classe, svgFigure(figureDe(qui), qui));
    p.classList.add("figure");
    p.style.setProperty("--vie-decalage", vie(qui));
    return p;
  }
  function reactionA(cible: HTMLElement, emoji: string, boucle?: string) {
    const r = boite(cible);
    const x = h("div", "tt-reaction", emoji);
    x.style.left = `${r.r - 8}px`;
    x.style.top = `${r.t - 18}px`;
    scene.append(x);
    plus(() => x.remove(), 1800);
    if (boucle) {
      cible.dataset.emote = boucle;
      cible.style.setProperty("--emote-boucle", boucle);
      plus(() => delete cible.dataset.emote, 1700);
    }
    son.bulle();
  }

  /* ----- Les blocs de points ----- */
  /** Un bloc de `k` points : une seule pièce, découpée en k crans, avec son nombre dessus. */
  function bloc(k: number, sorte: Sorte, tombe = true) {
    const b = h("div", `tt-bloc ${CLASSE_DE_SORTE[sorte]}`);
    for (let i = 0; i < k; i++) b.append(h("i", "tt-u"));
    b.append(h("b", "tt-bloc-n", String(k)));
    b.style.setProperty("--n", String(k));
    if (!tombe) b.style.animation = "none";
    return b;
  }
  function majBloc(b: HTMLElement) {
    const n = b.querySelectorAll(".tt-u:not(.tt-fantome)").length;
    b.style.setProperty("--n", String(n));
    const nb = b.querySelector<HTMLElement>(".tt-bloc-n")!;
    nb.textContent = String(n);
    nb.hidden = n === 0;
  }
  function pot(parent: HTMLElement, { nom: libelle = "", petit = false, ticket = true, court = false } = {}) {
    const racine = h("div", `tt-pot${petit ? " tt-petit" : ""}${court ? " tt-court" : ""}`);
    const compte = h("div", "tt-pot-compte", "0");
    const verre = h("div", "tt-pot-verre");
    const lib = h("div", "tt-pot-nom", libelle);
    const tk = ticket ? h("div", "tt-ticket") : null;
    racine.append(compte, verre, lib);
    if (tk) racine.append(tk);
    parent.append(racine);
    let n = 0;
    const majCompte = () => {
      compte.textContent = String(n);
      compte.classList.remove("tt-pop");
      void compte.offsetWidth;
      compte.classList.add("tt-pop");
    };
    return {
      el: racine,
      verre,
      compte,
      lib,
      get n() {
        return n;
      },
      puce(texte: string, sorte: Sorte | null, neg = false) {
        if (!tk) return;
        const p = h("span", `tt-puce${neg ? " tt-neg" : ""}${sorte ? ` ${CLASSE_DE_SORTE[sorte]}` : ""}`, texte);
        tk.append(p);
        son.tampon();
      },
      async ajouter(k: number, sorte: Sorte, pas = 110) {
        // Le bloc tombe d'un coup ; le compteur monte cran par cran.
        verre.append(bloc(k, sorte));
        son.tampon();
        for (let i = 0; i < k; i++) {
          n++;
          majCompte();
          son.jeton();
          await attendre(pas * 0.55);
        }
      },
      poser(k: number, sorte: Sorte) {
        verre.append(bloc(k, sorte, false));
        n += k;
        compte.textContent = String(n);
      },
      async retirer(k: number, pas = 160) {
        // Les crans perdus restent dans leur bloc, hachurés : on voit le morceau qui manque.
        const crans = [...verre.querySelectorAll<HTMLElement>(".tt-bloc .tt-u:not(.tt-fantome)")];
        const rv = boite(verre);
        for (let i = 0; i < k && crans.length; i++) {
          const u = crans.pop()!;
          const r = boite(u);
          const v = h("i", "tt-jeton tt-vole");
          v.style.left = `${r.l - rv.l}px`;
          v.style.top = `${r.t - rv.t}px`;
          v.style.width = `${r.w}px`;
          v.style.height = `${r.h}px`;
          v.style.setProperty("--dx", `${(i % 2 ? -1 : 1) * (30 + Math.random() * 40)}px`);
          verre.append(v);
          plus(() => v.remove(), 800);
          u.classList.add("tt-fantome");
          majBloc(u.parentElement!);
          n--;
          majCompte();
          son.perte();
          await attendre(pas);
        }
      },
      vider() {
        verre.innerHTML = "";
        if (tk) tk.innerHTML = "";
        n = 0;
        compte.textContent = "0";
      },
    };
  }

  /* ----- La question et les niveaux de confiance ----- */
  function carteQuestion(parent: HTMLElement, enonce: string, choix: string[]) {
    const q = h("div", "tt-question");
    q.append(h("div", "tt-enonce", enonce));
    const t = h("div", "tt-tuiles");
    const tuiles = choix.map((c) => {
      const elt = h("div", "tt-tuile", c);
      t.append(elt);
      return elt;
    });
    q.append(t);
    parent.append(q);
    return {
      el: q,
      tuiles,
      verdict(i: number, juste: boolean) {
        tuiles[i].classList.remove("tt-choisie");
        tuiles[i].classList.add(juste ? "tt-bonne" : "tt-mauvaise");
        tuiles[i].append(h("span", "tt-marque", juste ? "✓" : "✗"));
        son.tampon();
      },
    };
  }
  function rangeeDeNiveaux(parent: HTMLElement, { actifs = false } = {}) {
    const r = h("div", "tt-mises");
    const boutons = bareme.niveaux.map((m, i) => {
      const b = h("button", "tt-mise", `<span aria-hidden="true">${m.emoji}</span>${m.label}`);
      b.type = "button";
      b.dataset.i = String(i);
      if (!actifs) b.disabled = true;
      r.append(b);
      return b;
    });
    parent.append(r);
    return {
      el: r,
      boutons,
      choisir(i: number) {
        boutons.forEach((b, k) => b.classList.toggle("tt-choisie", k === i));
        son.clic();
      },
    };
  }

  return {
    scene,
    guide: g,
    bareme,
    /** Le récit : voir `Histoire`. */
    t,
    attendre,
    h,
    son,
    perso,
    reactionA,
    bloc,
    majBloc,
    pot,
    carteQuestion,
    rangeeDeNiveaux,
    centre,
    boite,
    VITESSE,
    /** Défait la scène en cours : ses attentes rejettent, ses minuteurs tombent, la scène se vide. */
    vider() {
      tour++;
      horloge.vider();
      // Changer de scène en pleine pause : ce qui était gelé repart — les
      // figures recommencent à respirer —, et le saut du guide, dont l'attente
      // ne finira jamais, est défait au lieu de le figurer en l'air.
      gelees.forEach((x) => x.play());
      gelees = [];
      el.getAnimations().forEach((x) => x.cancel());
      geste++;
      delete el.dataset.emote;
      chuteEnCours?.cancel();
      chuteEnCours = null;
      scene.replaceChildren();
      scene.style.columnGap = "";
      scene.style.paddingTop = "";
      g.taille(1);
      g.fermer();
      g.devant();
      g.couloir = null;
      corps.getAnimations().forEach((a) => a.cancel());
      g.monter();
      // Le guide garde sa place d'une scène à l'autre, ramenée dans la nouvelle scène.
      const p = g.bornes({ x: g.x < 0 ? 60 : g.x, y: g.y });
      g.x = p.x;
      g.y = p.y;
      g.placer();
      return tour;
    },
    /** La scène courante est-elle toujours celle-là ? */
    enCours(mien: number) {
      return mien === tour;
    },
    /** Le tuto se ferme : plus rien ne doit tourner. */
    detruire() {
      tour++;
      horloge.vider();
      scene.replaceChildren();
    },
    /**
     * Met la scène en pause : les attentes, et tout ce qui bouge — le guide en
     * plein saut, les blocs qui tombent, les figures qui respirent, la bulle
     * qui s'ouvre. Seulement ce qui jouait : c'est cela seul que `reprendre`
     * relance.
     */
    pause() {
      if (horloge.enPause) return;
      horloge.pause();
      gelees = scene.getAnimations({ subtree: true }).filter((a) => a.playState === "running");
      gelees.forEach((a) => a.pause());
    },
    reprendre() {
      if (!horloge.enPause) return;
      gelees.forEach((a) => a.play());
      gelees = [];
      horloge.reprendre();
    },
    get enPause() {
      return horloge.enPause;
    },
    /** Un minuteur de scène : il s'arrête avec la pause. */
    plus,
    /** La fenêtre change de taille : le guide revient dans la scène. */
    recadrer() {
      const p = g.bornes({ x: g.x, y: g.y });
      g.x = p.x;
      g.y = p.y;
      g.placer();
      g.fermer();
    },
    /** Le signe d'un terme, comme au projecteur : +2, −5, ±0. */
    signe: (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0"),
  };
}
