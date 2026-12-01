"use client";

import type { IdDeScene } from "@/lib/tuto/parcours";
import { ARRET, CLASSE_DE_SORTE, TAILLE as TAILLE_DU_GUIDE, type Moteur } from "./moteur";

/**
 * Les scènes du tuto animé, reprises de la maquette *Le Tuto des points*
 * (version 9, 23 novembre 2026), plus la version express demandée le
 * 24 novembre.
 *
 * Chaque scène pose ses éléments, PUIS les montre : ce qui arrive tard est
 * posé d'avance, invisible (`attend`), pour que rien ne grandisse sous le
 * guide. Les durées mesurées dans la maquette : l'essentiel 2 min 47, les
 * fiches 23 à 42 s.
 */

/** Ce qu'une scène peut demander à la fenêtre : montrer la suite avant d'avoir fini de parler. */
type Jouer = (m: Moteur, appel: { plusLoin: () => void }) => Promise<void>;

/** Une interaction du joueur relance une petite séquence : une scène neuve l'interrompt sans bruit. */
const sansArret = (ev: unknown) => {
  if (ev !== ARRET) console.error(ev);
};

/** Le point (en pixels de la scène) au milieu d'un élément, un peu plus haut si `dy`. */
const milieu = (m: Moteur, el: Element, dy = 0) => {
  const c = m.centre(el);
  return { x: c.x, y: c.y + dy };
};

export const SCENES: Record<IdDeScene, Jouer> = {
  /* ------------------------------------------------------------------ */
  /* L'OUVERTURE : JUSTE LE PRINCIPE (Tony, 24 novembre 2026).          */
  /* - une seule idée à l'écran à la fois, qu'on lit tranquillement      */
  /*   avant que la suivante la remplace ;                               */
  /* - pas d'emoji : des mots, et une jauge ;                            */
  /* - l'accent sur le cœur du jeu : avoir confiance en sa réponse.      */
  /* ------------------------------------------------------------------ */
  principe: async (m, appel) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const P = T.principe;
    m.scene.style.paddingTop = "48px";
    const estrade = h("div", "tt-diapos");
    m.scene.append(estrade);
    let courante: HTMLElement | null = null;
    /** Retire l'idée d'avant, puis pose la nouvelle, seule ; `null` : ne laisse rien. */
    const montrer = async (carte: HTMLElement | null) => {
      // La bulle d'avant se ferme d'abord : la nouvelle phrase arrive seule.
      g.fermer();
      if (courante) {
        courante.classList.add("tt-sort");
        await attendre(350);
        courante.remove();
      }
      courante = carte;
      if (!carte) return;
      estrade.append(carte);
      son.tampon();
    };
    const carte = (classes: string, html: string) => h("div", `tt-diapo ${classes}`, html);
    /**
     * Le rythme de chaque étape (Tony, 25 novembre 2026) : la grande phrase
     * d'abord, seule, le temps de la lire ; PUIS l'avatar se déplace ; PUIS
     * il ouvre sa bulle. Jamais deux choses à lire à la fois.
     *
     * Où il va : une place différente à chaque étape, autour de la carte —
     * à côté, ou dessous, d'un côté ou de l'autre —, et pas un simple
     * va-et-vient gauche, droite, gauche (Tony, 26 novembre 2026). Il y va en
     * la contournant (`allerAutour`).
     */
    type Place = "gauche" | "droite" | "sous-gauche" | "sous-droite" | "dessous";
    let cote: "gauche" | "droite" = "gauche";
    const placeDe = (c: HTMLElement, ou: Place) => {
      const r = m.boite(c);
      // Dessous, c'est AU SOL, tout en bas : la carte suivante, plus haute
      // peut-être, ne vient pas le recouvrir.
      const sol = m.scene.clientHeight - 10;
      // Pas la place sous la carte : à côté, du même côté.
      if (ou !== "gauche" && ou !== "droite" && sol - TAILLE_DU_GUIDE - r.b < 24) return g.pres(c, ou === "sous-droite" ? "droite" : "gauche");
      if (ou === "sous-gauche") return { x: r.l + 80, y: sol };
      if (ou === "sous-droite") return { x: r.r - 80, y: sol };
      if (ou === "dessous") return { x: r.l + r.w * 0.58, y: sol };
      return g.pres(c, ou);
    };
    const bouger = async (c: HTMLElement, ou: Place) => {
      const cible = placeDe(c, ou);
      await g.allerAutour(cible, c);
      cote = g.x < m.centre(c).x ? "gauche" : "droite";
      g.regarder(c);
    };
    const parler = (texte: string, geste?: string, lire = 1.2) => {
      if (geste) g.geste(geste);
      return g.dire(texte, { lire, vers: cote });
    };
    const etape = async (c: HTMLElement, ou: Place, texte: string, geste?: string) => {
      await montrer(c);
      await attendre(1100, true); // la phrase se lit, seule
      await bouger(c, ou);
      await parler(texte, geste);
    };

    // Deux voix, sans redite (Tony, 26 novembre 2026) : la CARTE dit le
    // principe en une phrase accrocheuse ; l'AVATAR l'explique. Les mots qui
    // comptent, en gras et en couleur — sur les cartes (`tt-o` or, `tt-m`
    // cyan, `tt-v` vert, `tt-r` rouge) comme dans les bulles (`o`, `v`,
    // `r`, et le gras violet).
    await etape(
      carte("", P.carteSavoir),
      "gauche",
      P.salut,
      "emote-salue",
    );

    await etape(
      carte("", P.cartePropositions),
      "sous-gauche",
      P.propositions,
    );

    // Le cœur du jeu : le niveau de confiance, une jauge qui se remplit cran
    // par cran — les cinq niveaux du jeu, avec leurs emojis, tels qu'on les
    // retrouvera sous chaque question.
    const jauge = carte(
      "tt-diapo--or",
      `${P.carteConfiance}
       <div class="tt-jauge" aria-hidden="true">${B.niveaux
         .map((n) => `<span class="tt-cran"><span class="tt-cran-emoji">${n.emoji}</span><i></i><em>${n.label}</em></span>`)
         .join("")}</div>`,
    );
    await etape(
      jauge,
      "droite",
      P.twist,
      "emote-pense",
    );
    g.fermer();
    for (const c of jauge.querySelectorAll<HTMLElement>(".tt-cran")) {
      c.classList.add("tt-plein");
      son.jeton();
      await attendre(420);
    }
    await bouger(jauge, "sous-droite");
    await parler(
      P.deA(B.niveaux[0].label, B.niveaux[B.niveaux.length - 1].label),
    );

    await etape(
      carte("tt-diapo--gain", P.carteGain),
      "dessous",
      P.gain,
      "emote-fete",
    );

    const perte = carte("tt-diapo--perte", P.cartePerte);
    await montrer(perte);
    perte.classList.add("tt-secoue");
    son.flop();
    await attendre(1100, true);
    await bouger(perte, "gauche");
    await parler(
      P.perte,
      "emote-panique",
    );

    await etape(
      carte("tt-diapo--or", P.carteHonnete),
      "droite",
      P.honnete,
      "emote-frime",
    );

    // LA FIN (Tony, 26 novembre 2026) : plus aucun message à l'écran ; seul
    // l'avatar, en avant, qui montre le bouton de la suite.
    await montrer(null);
    appel.plusLoin();
    const W = m.scene.clientWidth;
    const H = m.scene.clientHeight;
    g.taille(1.45);
    await g.aller({ x: W / 2, y: H * 0.72 }, { libre: false });
    g.geste("emote-salue");
    await attendre(700);
    // Puis, en petits bonds, vers le coin du bouton (en bas à droite, sous la
    // scène). De lui jusqu'à ce coin, un CHEMIN DE GRAINS d'or, au pointillé,
    // posé grain à grain, de plus en plus gros, où une vague court vers le
    // bouton. (Une flèche en SVG faisait double avec son ombre — Tony, 26/11.)
    // Le bouton vient de paraître (sous la scène) : on vise SON MILIEU, pas un
    // coin — Tony, 26/11 : le chemin montrait le coin, le bouton est bien plus
    // grand. Sa boîte, ramenée en pixels de scène, dit où il est.
    await attendre(120);
    const bouton = m.scene.closest("[role=dialog]")?.querySelector<HTMLElement>("[data-tt-suite]") ?? null;
    const vise = bouton ? m.boite(bouton) : null;
    const xBouton = vise ? Math.min(W - 16, Math.max(16, vise.l + vise.w / 2)) : W - 90;
    await g.aller({ x: Math.max(70, xBouton - 260), y: H - 14 }, { libre: false });
    g.devant();
    const depart = { x: g.x + 46 * g.t, y: g.y - 70 * g.t };
    // Le chemin finit au bord du bas, juste au-dessus du milieu du bouton.
    const arrivee = { x: xBouton, y: H - 6 };
    const sommet = { x: (depart.x + arrivee.x) / 2 + 20, y: Math.min(depart.y, arrivee.y) - 80 };
    const N = 11;
    for (let k = 0; k < N; k++) {
      const u = (k + 1) / (N + 1);
      const x = (1 - u) * (1 - u) * depart.x + 2 * (1 - u) * u * sommet.x + u * u * arrivee.x;
      const y = (1 - u) * (1 - u) * depart.y + 2 * (1 - u) * u * sommet.y + u * u * arrivee.y;
      const grain = h("i", "tt-chemin-point");
      const taille = 6 + (k / (N - 1)) * 8;
      grain.style.width = grain.style.height = `${taille}px`;
      grain.style.left = `${x}px`;
      grain.style.top = `${y}px`;
      // La vague part du premier grain et court vers le bouton.
      grain.style.setProperty("--vague", `${0.4 + k * 0.09}s`);
      m.scene.append(grain);
      son.jeton();
      await attendre(70);
    }
    bouton?.classList.add("tt-montre");
    g.regarder(m.scene.lastElementChild!);
    g.geste("emote-haut");
    await parler(P.suite, undefined, 1.3);
  },

  /* ------------------------------ L'ESSENTIEL ------------------------------ */
  repondre: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.repondre;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const q = m.carteQuestion(col, S.enonce, S.choix);
    // Posé d'avance, invisible : il s'affiche quand le bloc de base tombe.
    const cle = h("div", "tt-morale tt-cle tt-attend", S.morale(B.base));
    col.append(cle);
    const p = m.pot(m.scene, { nom: S.tesPoints });
    await attendre(150);
    await g.aller(g.pres(q.el, "gauche", -10));
    g.regarder(q.el);
    await g.sur(q.tuiles[1], () => {
      q.tuiles[1].classList.add("tt-choisie");
      son.clic();
    });
    await g.dire(S.jeReponds, { lire: 1 });
    await g.aller(g.pres(p.el, "droite", 6));
    g.regarder(p.verre);
    p.puce(S.puceBase(B.base), "base");
    await p.ajouter(B.base, "base", 260);
    cle.classList.remove("tt-attend");
    son.fanfare();
    g.grains("var(--candy-gold)", 20, milieu(m, p.verre, 30));
    g.reagir("🤩", "emote-fete");
    await g.dire(S.rienQuEnRepondant(B.base), { lire: 1.3 });
    g.regarder(cle);
    await g.dire(
      S.capital(B.base),
      { lire: 1.3 },
    );
    g.regarder(q.tuiles[1]);
    await attendre(500);
    q.verdict(1, true);
    g.reagir("🎉", "emote-fete");
    g.grains("var(--candy-win)");
    g.regarder(p.verre);
    p.puce(S.puceJuste(B.juste), "juste");
    const encore = p.ajouter(B.juste, "juste", 200);
    await g.dire(S.cEstJuste(B.juste, B.base + B.juste), { lire: 1.1 });
    await encore;
  },

  confiance: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.confiance;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    col.append(h("div", "tt-enonce", S.titre));
    const r = m.rangeeDeNiveaux(col, { actifs: true });
    const regle = h("div", "tt-morale tt-attend", S.regle);
    col.append(regle);
    const duo = h("div", "tt-rangee");
    m.scene.append(duo);
    m.scene.style.columnGap = "110px"; // le guide se tient entre les niveaux et les pots
    const pj = m.pot(duo, { nom: S.siJuste });
    const pf = m.pot(duo, { nom: S.siFaux });
    const remettre = () => {
      pj.vider();
      pf.vider();
      pj.poser(B.base, "base");
      pj.poser(B.juste, "juste");
      pf.poser(B.base, "base");
      pj.puce(`${B.base + B.juste}`, "juste");
      pf.puce(`${B.base}`, "base");
    };
    remettre();

    /** Montre un niveau : le côté juste, puis (après `entre`, le temps de le dire) le côté faux. */
    async function montrer(i: number, { lent = true, entre = null as null | (() => Promise<void>) } = {}) {
      const n = B.niveaux[i];
      r.choisir(i);
      remettre();
      const pas = lent ? 260 : 70;
      await attendre(lent ? 350 : 100);
      if (n.juste > 0) {
        pj.puce(`${n.emoji} ${m.signe(n.juste)}`, "mise");
        await pj.ajouter(n.juste, "mise", pas);
      } else if (n.juste < 0) {
        pj.puce(`${n.emoji} ${m.signe(n.juste)}`, null, true);
        await pj.retirer(-n.juste, pas);
      } else pj.puce(`${n.emoji} ±0`, "base");
      if (entre) await entre();
      else await attendre(lent ? 500 : 100);
      if (n.faux > 0) {
        pf.puce(`${n.emoji} ${m.signe(n.faux)}`, "mise");
        await pf.ajouter(n.faux, "mise", pas);
      } else if (n.faux < 0) {
        pf.puce(`${n.emoji} ${m.signe(n.faux)}`, null, true);
        await pf.retirer(-n.faux, pas);
      } else pf.puce(`${n.emoji} ±0`, "base");
    }
    const moyen = B.niveaux[2];
    const crois = B.niveaux[3];
    const yeux = B.niveaux[4];

    await g.aller(g.pres(duo, "gauche", -4));
    g.regarder(duo);
    await g.dire(
      S.coeur(B.base + B.juste, B.base),
      { vers: "gauche", lire: 1.3 },
    );

    await g.sur(r.boutons[2]);
    await montrer(2);
    await g.aller(g.pres(duo, "gauche", -4));
    await g.dire(S.moyen(moyen.emoji, moyen.label), { vers: "gauche", lire: 1.2 });

    await g.sur(r.boutons[3]);
    await g.aller(g.pres(duo, "gauche", -4));
    g.regarder(pj.el);
    await montrer(3, {
      entre: async () => {
        await g.dire(S.croisJuste(crois.emoji, crois.label, crois.juste), {
          vers: "gauche",
          lire: 1.1,
        });
        g.fermer();
        g.regarder(pf.el);
      },
    });
    await g.dire(S.croisFaux(-crois.faux), { vers: "gauche", lire: 1.1 });

    await g.sur(r.boutons[4]);
    await g.aller(g.pres(duo, "gauche", -4));
    g.regarder(pj.el);
    await montrer(4, {
      entre: async () => {
        await g.dire(S.yeuxJuste(yeux.emoji, yeux.label, m.signe(yeux.juste)), { vers: "gauche", lire: 0.9 });
        g.fermer();
        g.regarder(pf.el);
      },
    });
    g.reagir("😱", "emote-panique");
    await g.dire(S.yeuxFaux(m.signe(yeux.faux)), { vers: "gauche", lire: 1.1 });

    regle.classList.remove("tt-attend");
    son.tampon();
    g.regarder(regle);
    await g.dire(S.retiens, {
      vers: "gauche",
      lire: 1.3,
    });

    await g.aller(g.pres(r.el, "gauche", -6));
    g.regarder(r.el);
    g.reagir("🤔", "emote-pense");
    await g.dire(S.aToi(B.niveaux[0].emoji));
    let vagues = 0;
    r.boutons.forEach((bt, i) =>
      bt.addEventListener("click", async () => {
        const mien = ++vagues;
        try {
          await g.sur(bt);
          if (mien !== vagues) return;
          const n = B.niveaux[i];
          const fin = montrer(i, { lent: false });
          await g.dire(
            S.niveau(n.emoji, n.label, B.base + B.juste + n.juste, n.faux < 0 ? "r" : "v", B.base + n.faux),
            { lire: 0.5 },
          );
          await fin;
          if (n.faux === yeux.faux) g.reagir("😱", "emote-panique");
          else if (n.juste < 0) g.reagir("🙈", "emote-bas");
          else g.reagir("👍", "emote-haut");
        } catch (ev) {
          sansArret(ev);
        }
      }),
    );
  },

  "yeux-fermes": async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.yeuxFermes;
    const moyen = B.niveaux[2];
    const yeux = B.niveaux[4];
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const q = m.carteQuestion(col, S.enonce, S.choix);
    const duel = h("div", "tt-rangee tt-duel");
    col.append(duel);
    const cote = h("div", "tt-duo-perso");
    duel.append(cote);
    const lea = m.perso(S.lea);
    cote.append(lea);
    const pl = m.pot(cote, { nom: S.lea, court: true });
    const pm = m.pot(duel, { nom: T.moi, court: true });
    const morale = h("div", "tt-morale tt-attend", S.morale(moyen.emoji, moyen.label, B.base + moyen.faux, yeux.emoji));
    col.append(morale);

    await g.aller(g.pres(q.el, "gauche", -10));
    m.reactionA(lea, "🤔", "emote-pense");
    await g.sur(q.tuiles[0], () => {
      q.tuiles[0].classList.add("tt-choisie");
      son.clic();
    });
    await g.dire(S.reponse, { lire: 0.8 });
    await g.aller(g.pres(pm.el, "droite", 6));
    g.regarder(pm.el);
    pl.puce(S.puceBase(B.base), "base");
    pm.puce(S.puceBase(B.base), "base");
    await Promise.all([pl.ajouter(B.base, "base"), pm.ajouter(B.base, "base")]);
    pl.lib.textContent = S.etiquette(S.lea, moyen.emoji, moyen.label);
    m.reactionA(lea, moyen.emoji);
    g.regarder(lea);
    pm.lib.textContent = S.etiquette(T.moi, yeux.emoji, yeux.label);
    g.reagir("😎", "emote-frime");
    await g.dire(S.leaPasSure(moyen.emoji, moyen.label, yeux.emoji, yeux.label), { lire: 0.9 });
    g.fermer();
    await attendre(500);
    q.verdict(0, false);
    q.tuiles[2].classList.add("tt-bonne");
    q.tuiles[2].append(h("span", "tt-marque", "✓"));
    await attendre(700);
    pl.puce(`${moyen.emoji} ±0`, "base");
    m.reactionA(lea, "😅");
    await attendre(700);
    pm.puce(`${yeux.emoji} ${m.signe(yeux.faux)}`, null, true);
    pm.el.classList.add("tt-secoue");
    son.flop();
    await pm.retirer(-yeux.faux, 110);
    await g.chute();
    m.reactionA(lea, "😂", "emote-rit");
    await attendre(1500);
    // Il se relève AVANT de parler : couché, sa bulle visait une tête qui n'était plus là.
    await g.debout();
    g.reagir("😵", "emote-bas");
    await g.dire(S.troisCoeurs(B.base));
    morale.classList.remove("tt-attend");
    g.regarder(morale);
    g.reagir("🙈", "emote-bas");
    await g.dire(S.voulu(yeux.emoji));
  },

  resume: async (m, appel) => {
    const { guide: g, bareme: B, h, son, t: T } = m;
    const S = T.resume;
    const yeux = B.niveaux[4];
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const res = h("div", "tt-resume");
    col.append(res);
    // Un petit bloc d'illustration ; `perdu` : tous ses crans hachurés (ce que la confiance retire).
    const mini = (k: number, sorte: "base" | "juste" | "mise", perdu = false) => {
      const b = m.bloc(k, sorte, false);
      if (perdu) {
        b.querySelectorAll(".tt-u").forEach((u) => u.classList.add("tt-fantome"));
        m.majBloc(b);
      }
      return b;
    };
    const lignes = [
      { illus: [mini(B.base, "base")], texte: S.base(B.base) },
      { illus: [mini(B.juste, "juste")], texte: S.juste(B.juste) },
      { illus: [mini(yeux.juste, "mise"), mini(B.base, "base", true)], texte: S.confiance },
      {
        illus: [mini(yeux.juste, "mise"), mini(B.base, "base", true)],
        texte: S.haute,
      },
    ].map((l) => {
      const elt = h("div", "tt-ligne-resume tt-attend");
      const il = h("div", "tt-illus tt-petit");
      l.illus.forEach((b) => il.append(b));
      elt.append(il, h("p", null, l.texte));
      res.append(elt);
      return elt;
    });
    const allie = h("div", "tt-allie tt-attend", S.allie(yeux.emoji, m.signe(yeux.juste), m.signe(yeux.faux)));
    col.append(allie);
    const montrer = (el: HTMLElement) => {
      el.classList.remove("tt-attend");
      son.tampon();
    };

    await g.aller(g.pres(res, "gauche", -10));
    montrer(lignes[0]);
    g.regarder(lignes[0]);
    await g.dire(S.enResume(B.base, B.juste), { lire: 1.2 });
    montrer(lignes[1]);
    await m.attendre(500);
    montrer(lignes[2]);
    g.regarder(lignes[2]);
    await g.dire(S.puis, { lire: 1.3 });
    montrer(lignes[3]);
    g.regarder(lignes[3]);
    g.reagir("😬", "emote-panique");
    await g.dire(S.plusHaute, { lire: 1.3 });
    montrer(allie);
    const a = m.centre(allie);
    g.grains("var(--candy-gold)", 18, { x: a.x, y: m.boite(allie).t + 10 });
    g.regarder(allie);
    await g.dire(S.alliee, { lire: 1.3 });
    g.reagir("GG", "emote-haut");
    // Les bonus ne sont pas dans l'essentiel : le guide les annonce, et le bouton y mène.
    appel.plusLoin();
    await g.dire(S.essentiel, { lire: 1.2 });
  },

  /* ------------------------------- LES FICHES ------------------------------- */
  choisir: async (m) => {
    const { guide: g, bareme: B, h, attendre, t: T } = m;
    const S = T.choisir;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const leg = h("div", "tt-legende-pots", S.legende);
    const cis = h("div", "tt-ciseaux");
    col.append(cis, leg);
    const c = h("div", "tt-curseur tt-attend");
    c.innerHTML = `<label for="tt-proba">${S.curseur(70)}</label><input id="tt-proba" type="range" min="0" max="100" step="5" value="70">`;
    col.append(c);
    const paires = B.niveaux.map((n) => {
      const p = h("div", "tt-paire");
      p.append(h("div", "tt-tete", n.emoji), h("div", "tt-lib", n.label));
      const duo = h("div", "tt-duo");
      p.append(duo);
      const j = m.pot(duo, { petit: true, ticket: false });
      const f = m.pot(duo, { petit: true, ticket: false });
      const ecart = h("div", "tt-ecart", "");
      const moy = h("div", "tt-moy", "");
      p.append(ecart, moy);
      cis.append(p);
      return { p, n, j, f, ecart, moy };
    });
    await g.aller(g.pres(cis, "gauche", -4));
    await g.dire(S.cinqNiveaux);
    for (const x of paires) {
      const { n, j, f } = x;
      g.aller(g.pres(x.p, "haut", 0, -6), { haut: 0.6 }).catch(sansArret);
      await j.ajouter(B.base, "base", 25);
      await j.ajouter(B.juste, "juste", 25);
      if (n.juste > 0) await j.ajouter(n.juste, "mise", 60);
      if (n.juste < 0) await j.retirer(-n.juste, 60);
      await f.ajouter(B.base, "base", 25);
      if (n.faux > 0) await f.ajouter(n.faux, "mise", 60);
      if (n.faux < 0) await f.retirer(-n.faux, 60);
      x.ecart.textContent = S.ecart(B.base + B.juste + n.juste - (B.base + n.faux));
      await attendre(200);
    }
    g.regarder(paires[4].p);
    g.reagir("😬", "emote-panique");
    await g.dire(
      S.descend(m.signe(B.niveaux[4].faux)),
    );
    await g.aller(g.pres(paires[0].p, "haut", 0, -6));
    g.regarder(paires[4].p);
    await g.dire(S.quelNiveau);

    c.classList.remove("tt-attend");
    const entree = c.querySelector("input")!;
    const pv = c.querySelector(".tt-pv")!;
    let meilleurAvant = -1;
    let attente: ReturnType<typeof setTimeout> | undefined;
    let vagues = 0;
    const maj = (bouger: boolean) => {
      const p = Number(entree.value) / 100;
      pv.textContent = S.pourcent(Math.round(p * 100));
      let meilleur = 0;
      let best = -1;
      paires.forEach((x, i) => {
        const ev = p * (B.base + B.juste + x.n.juste) + (1 - p) * (B.base + x.n.faux);
        x.moy.textContent = `≈ ${T.decimal(ev)}`;
        if (ev > best + 1e-9) {
          best = ev;
          meilleur = i;
        }
      });
      paires.forEach((x, i) => x.p.classList.toggle("tt-meilleur", i === meilleur));
      if (!bouger) return { meilleur, best };
      clearTimeout(attente);
      attente = setTimeout(async () => {
        const mien = ++vagues;
        const n = B.niveaux[meilleur];
        try {
          if (meilleur !== meilleurAvant) await g.aller(g.pres(paires[meilleur].p, "haut", 0, -6));
          if (mien !== vagues) return;
          meilleurAvant = meilleur;
          if (meilleur === 4) g.reagir("🎯", "emote-fete");
          else if (meilleur === 0) g.reagir("🎲", "emote-pense");
          await g.dire(S.bonNiveau(Math.round(p * 100), n.emoji, n.label, T.decimal(best)), {
            lire: 0.5,
          });
        } catch (ev) {
          sansArret(ev);
        }
      }, 260);
      return { meilleur, best };
    };
    entree.addEventListener("input", () => maj(true));
    const { meilleur } = maj(false);
    meilleurAvant = meilleur;
    await g.aller(g.pres(paires[meilleur].p, "haut", 0, -6));
    g.regarder(c);
    g.reagir("🤔", "emote-pense");
    await g.dire(
      S.aToi(B.niveaux[0].emoji, B.niveaux[4].emoji),
    );
  },

  series: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.series;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const s = h("div", "tt-serie");
    col.append(s);
    const plaf = h("div", "tt-plafond", "");
    col.append(plaf);
    const issues = [true, true, true, true, true, true, false];
    const manches = issues.map((_, i) => {
      const mc = h("div", "tt-manche");
      const carte = h("div", "tt-carte", `<span>${S.carte(i + 1)}</span>`);
      const fl = h("div", "tt-flamme", "");
      const pile = h("div", "tt-mini-pile tt-pot-verre");
      mc.append(fl, carte, pile);
      s.append(mc);
      return { carte, fl, pile };
    });
    await g.aller(g.pres(s, "gauche", -4, -40));
    await g.dire(S.intro);
    let combo = 0;
    for (let i = 0; i < issues.length; i++) {
      const { carte, fl, pile } = manches[i];
      await g.sur(carte, () => carte.classList.add("tt-retourne"));
      await attendre(150);
      if (issues[i]) {
        combo++;
        carte.classList.add("tt-ok");
        carte.innerHTML = "<span>✓</span>";
        const b = B.bonusDeSerie(combo);
        fl.textContent = S.flamme(b);
        fl.classList.add("tt-vit");
        if (b) son.flamme();
        else son.tampon();
        if (b) {
          pile.append(m.bloc(b, "serie"));
          son.jeton();
        }
        if (combo === 1) await g.dire(S.une, { lire: 0.5 });
        if (combo === 2) await g.dire(S.deux(B.bonusDeSerie(2)), { lire: 0.5 });
        if (combo === 3) {
          g.reagir("🔥", "emote-fete");
          await g.dire(S.trois(B.bonusDeSerie(3)), { lire: 0.5 });
        }
        if (B.bonusDeSerie(combo) === B.serieMax && B.bonusDeSerie(combo - 1) < B.serieMax) {
          plaf.textContent = S.plafond(B.serieMax);
          g.reagir("😎", "emote-frime");
          await g.dire(S.plafondAtteint(B.serieMax), { lire: 0.7 });
        } else if (B.bonusDeSerie(combo - 1) === B.serieMax)
          await g.dire(S.toujours(B.serieMax), { lire: 0.8 });
      } else {
        combo = 0;
        carte.classList.add("tt-ko");
        carte.innerHTML = "<span>✗</span>";
        fl.textContent = "💨 0";
        fl.classList.add("tt-vit", "tt-eteinte");
        son.perte();
        manches.forEach((x) => x.fl.classList.add("tt-eteinte"));
        g.reagir("😭", "emote-bas");
        await g.dire(S.rate);
      }
    }
  },

  rapide: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.rapide;
    const piste = h("div", "tt-piste");
    m.scene.append(piste);
    piste.append(h("div", "tt-ligne"));
    const coureurs = [
      { nom: S.lea, t: 0.9, ok: false, guide: false },
      { nom: S.ines, t: 1.4, ok: true, guide: false },
      { nom: S.tom, t: 2.1, ok: true, guide: false },
      { nom: T.toi, t: 3.0, ok: true, guide: true },
    ];
    const lignes = coureurs.map((x) => {
      const co = h("div", "tt-couloir");
      const nom = h("div", "tt-nom", x.nom);
      const tps = h("div", "tt-temps", "");
      co.append(nom, tps);
      let fig: HTMLElement | null = null;
      if (!x.guide) {
        fig = h("div", "tt-coureur");
        const dedans = m.perso(x.nom, "tt-coureur-fig");
        fig.append(dedans);
        co.append(fig);
      }
      piste.append(co);
      return { ...x, co, fig, tps };
    });
    const moi = lignes[3];
    const secondes = (t: number) => `${T.decimal(t)} s`;
    await g.aller(g.pres(piste, "gauche", -8, -150));
    await g.dire(S.intro);
    g.taille(0.62);
    g.couloir = moi.co;
    const rc = m.boite(moi.co);
    await g.aller({ x: rc.l + 32, y: rc.b - 3 }, { libre: false });
    await g.dire(S.jeCours, { lire: 0.5 });
    g.fermer();
    const arrivee = (co: HTMLElement) => co.clientWidth - 70 - 30;
    lignes.forEach((x) => {
      if (x.guide || !x.fig) return;
      const fig = x.fig;
      fig.style.setProperty("--d", `${x.t * 1.1}s`);
      fig.classList.add("tt-court");
      fig.style.left = `${arrivee(x.co) - 22}px`;
      m.plus(() => {
        if (!fig.isConnected) return;
        fig.classList.remove("tt-court");
        x.tps.textContent = secondes(x.t);
        son.pas();
      }, x.t * 1100 * m.VITESSE);
    });
    await g.glisser({ x: rc.l + arrivee(moi.co) + 4, y: g.y }, moi.t * 1100);
    moi.tps.textContent = secondes(moi.t);
    son.pas();
    await attendre(400);
    await g.dire(S.dernier, { lire: 0.5 });
    for (const x of lignes) {
      x.co.append(h("span", x.ok ? "tt-verdict tt-ok" : "tt-verdict tt-ko", x.ok ? S.juste : S.faux));
      if (!x.ok) x.fig?.classList.add("tt-terne");
      son.tampon();
      await attendre(300);
    }
    g.regarder(lignes[0].co);
    await g.dire(S.leaFaux, { lire: 0.7 });
    const ines = lignes[1];
    ines.co.querySelector(".tt-verdict")?.remove();
    ines.co.append(h("span", "tt-verdict tt-vif", S.plusVive(B.vite)));
    ines.fig?.classList.add("tt-gagne");
    son.vif();
    g.regarder(ines.co);
    g.reagir("👏", "emote-salue");
    await g.dire(S.bravo(B.vite));
    g.taille(1);
    g.couloir = null;
    await g.aller(g.pres(piste, "droite", 30, -60));
    await g.dire(S.regle);
  },

  temps: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.temps;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const chrono = h("div", "tt-chrono", "<i></i>");
    const clib = h("div", "tt-chrono-lib", T.secondes(10));
    const zone = h("div", "tt-question");
    zone.append(chrono, clib);
    col.append(zone);
    const q = m.carteQuestion(zone, S.enonce, S.choix);
    const r = m.rangeeDeNiveaux(zone);
    const sc = h("div", "tt-score", `<div class="tt-score-lib">${S.tonScore}</div><div class="tt-score-n">30</div><div class="tt-dents"></div>`);
    m.scene.append(sc);
    const $n = sc.querySelector<HTMLElement>(".tt-score-n")!;
    const $dents = sc.querySelector<HTMLElement>(".tt-dents")!;
    let score = 30;
    const mordre = (cout: number, apres?: string) => {
      score = Math.max(0, score - cout);
      $n.textContent = String(score);
      $n.classList.remove("tt-mord");
      void $n.offsetWidth;
      $n.classList.add("tt-mord");
      $n.classList.toggle("tt-zero", score === 0);
      const b = h("div", "tt-bulle-moins", `−${cout}`);
      const rn = m.boite($n);
      b.style.left = `${rn.l - 46}px`;
      b.style.top = `${rn.t}px`;
      m.scene.append(b);
      m.plus(() => b.remove(), 1000);
      if (apres) $dents.append(h("div", "tt-dent", `<b>−${cout}</b><small>${apres}</small>`));
      son.morsure();
      g.corps.animate([{ translate: "0 0" }, { translate: "-4px 2px" }, { translate: "3px 0" }, { translate: "0 0" }], { duration: 260 });
    };

    await g.aller(g.pres(zone, "gauche", -8));
    g.regarder(chrono);
    await g.dire(S.chrono, { lire: 0.7 });
    const bar = chrono.querySelector("i")!;
    bar.style.transitionDuration = `${3.2 * m.VITESSE}s`;
    bar.style.width = "0%";
    await g.sur(q.tuiles[1], () => {
      q.tuiles[1].classList.add("tt-choisie");
      son.clic();
    });
    g.reagir("🤔", "emote-pense");
    for (let s = 9; s >= 0; s--) {
      await attendre(250);
      clib.textContent = T.secondes(s);
    }
    chrono.classList.add("tt-fini");
    clib.classList.add("tt-alerte");
    clib.textContent = S.ecoule;
    g.reagir("😱", "emote-panique");
    await g.aller(g.pres(sc, "droite", 0, -60));
    g.regarder($n);
    await g.dire(S.pasEncore, {
      lire: 0.8,
    });
    let ecoule = 0;
    let deja = 0;
    for (let k = 1; k <= 6; k++) {
      ecoule = k * B.tic;
      clib.textContent = S.retard(ecoule);
      const cout = B.saignee(ecoule) - deja;
      deja = B.saignee(ecoule);
      mordre(cout, T.secondes(ecoule));
      if (k === 3) await g.dire(S.morsure(B.tic), { lire: 0.5 });
      else if (k === 4) await g.dire(S.plusFort, { lire: 0.4 });
      else await attendre(850);
    }
    await g.sur(r.boutons[3], () => r.choisir(3));
    clib.textContent = S.donnee;
    clib.classList.remove("tt-alerte");
    g.reagir("😮‍💨", "emote-bas");
    await g.dire(S.ouf(ecoule, deja));
    await g.aller(g.pres(sc, "droite", 0, -60));

    zone.classList.add("tt-silence");
    q.tuiles[1].classList.remove("tt-choisie");
    r.choisir(-1);
    zone.querySelector(".tt-enonce")!.textContent = S.pasDeReponse;
    $dents.replaceChildren();
    clib.textContent = S.silence;
    clib.classList.add("tt-alerte");
    g.regarder(zone);
    await g.dire(S.zero);
    deja = 0;
    g.reagir("🙈", "emote-bas");
    for (let k = 1; score > 0 && k * B.tic <= B.grace; k++) {
      const cout = B.saignee(k * B.tic) - deja;
      deja = B.saignee(k * B.tic);
      mordre(cout);
      await attendre(330);
    }
    g.regarder($n);
    await g.dire(
      S.jusqua(B.saignee(B.grace)),
    );
  },

  addition: async (m) => {
    const { guide: g, bareme: B, h, attendre, son, t: T } = m;
    const S = T.addition;
    const yeux = B.niveaux[4];
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const add = h("div", "tt-addition");
    col.append(add);
    const p = m.pot(m.scene, { nom: S.mesPoints, ticket: false });
    const maxi = B.base + B.juste + yeux.juste + B.serieMax + B.vite;
    const regles = h("div", "tt-regles tt-attend");
    S.regles(B.base, B.juste, m.signe(yeux.faux), m.signe(yeux.juste), B.serieMax, B.vite).forEach(([b, s], i) => {
      const elt = h("div", "tt-regle", `<b>${b}</b><span>${s}</span>`);
      elt.style.animationDelay = `${i * 0.08}s`;
      regles.append(elt);
    });
    m.scene.append(regles);
    const termes = [
      { n: B.base, l: S.termes.base, s: "base" },
      { n: B.juste, l: S.termes.juste, s: "juste" },
      { n: yeux.juste, l: `${yeux.emoji} ${yeux.label.toLowerCase()}`, s: "mise" },
      { n: B.bonusDeSerie(3), l: S.termes.serie, s: "serie" },
      { n: B.vite, l: S.termes.vite, s: "vite" },
    ] as const;
    g.regarder(p.verre);
    const morceaux: [HTMLElement | null, HTMLElement, (typeof termes)[number]][] = [];
    termes.forEach((t, i) => {
      const sg = i ? h("span", "tt-signe tt-attend", "+") : null;
      const elt = h("div", `tt-terme tt-attend ${CLASSE_DE_SORTE[t.s]}`, `<b>${t.n}</b><small>${t.l}</small>`);
      if (sg) add.append(sg);
      add.append(elt);
      morceaux.push([sg, elt, t]);
    });
    const total = termes.reduce((a, t) => a + t.n, 0);
    const egal = h("span", "tt-signe tt-attend", "=");
    const tot = h("div", "tt-terme tt-total tt-attend", `<b>${total}</b><small>${S.termes.points}</small>`);
    add.append(egal, tot);
    await g.aller(g.pres(add, "gauche", -10, 40));
    await g.dire(S.tout(yeux.emoji));
    for (const [sg, terme, t] of morceaux) {
      sg?.classList.remove("tt-attend");
      terme.classList.remove("tt-attend");
      son.tampon();
      await p.ajouter(t.n, t.s, 80);
      await attendre(350);
    }
    egal.classList.remove("tt-attend");
    tot.classList.remove("tt-attend");
    await g.sur(tot);
    son.fanfare();
    g.grains("var(--candy-gold)", 22);
    g.reagir("🎉", "emote-fete");
    await g.dire(S.total(total));
    regles.classList.remove("tt-attend");
    await g.aller(g.pres(p.el, "droite", 6));
    await g.dire(S.maxi(maxi, yeux.emoji));
  },
};
