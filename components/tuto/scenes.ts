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
    const { guide: g, bareme: B, h, attendre, son } = m;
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
      carte("", `<b>Ce que tu sais compte. <span class="tt-o">Ce que tu crois savoir</span> aussi.</b>`),
      "gauche",
      `Salut ! Tricky Quiz, c'est un quiz de culture générale, <b>en temps réel, contre les autres</b>. Mais il a <span class="o">un twist</span>.`,
      "emote-salue",
    );

    await etape(
      carte("", `<b>Quatre propositions. <span class="tt-o">Une seule</span> est la bonne.</b>`),
      "sous-gauche",
      "D'abord, comme dans tout quiz : tu lis la question, et tu choisis <b>ta réponse</b> parmi les propositions.",
    );

    // Le cœur du jeu : le niveau de confiance, une jauge qui se remplit cran
    // par cran — les cinq niveaux du jeu, avec leurs emojis, tels qu'on les
    // retrouvera sous chaque question.
    const jauge = carte(
      "tt-diapo--or",
      `<b>Et toi, <span class="tt-m">tu y crois à combien</span>&nbsp;?</b>
       <div class="tt-jauge" aria-hidden="true">${B.niveaux
         .map((n) => `<span class="tt-cran"><span class="tt-cran-emoji">${n.emoji}</span><i></i><em>${n.label}</em></span>`)
         .join("")}</div>`,
    );
    await etape(
      jauge,
      "droite",
      `Ensuite vient <span class="o">le twist</span> : tu donnes ton <b>niveau de confiance</b>. À quel point crois-tu en ta réponse ?`,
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
      `De « ${B.niveaux[0].label} » à « ${B.niveaux[B.niveaux.length - 1].label} » : <b>c'est toi qui juges</b>, à chaque question.`,
    );

    await etape(
      carte(
        "tt-diapo--gain",
        `<b>Tu y croyais dur comme fer… et tu avais <span class="tt-v">raison</span></b><span class="tt-diapo-effet">Jackpot&nbsp;!</span>`,
      ),
      "dessous",
      `Ton niveau de confiance était élevé, et ta réponse est <span class="v">juste</span> ? Bien vu : <span class="v">tu gagnes beaucoup de points</span>.`,
      "emote-fete",
    );

    const perte = carte(
      "tt-diapo--perte",
      `<b>Tu y croyais dur comme fer… et tu avais <span class="tt-r">tort</span></b><span class="tt-diapo-effet">Aïe&nbsp;!</span>`,
    );
    await montrer(perte);
    perte.classList.add("tt-secoue");
    son.flop();
    await attendre(1100, true);
    await bouger(perte, "gauche");
    await parler(
      `Mais si ta réponse est <span class="r">fausse</span>, ce même niveau de confiance <span class="r">te fait perdre des points</span>.`,
      "emote-panique",
    );

    await etape(
      carte(
        "tt-diapo--or",
        `<b>Sois honnête avec <span class="tt-o">ton niveau de confiance</span>.</b><span class="tt-diapo-sous">Pas avec ton ego.</span>`,
      ),
      "droite",
      `Ton ego te soufflera « Les yeux fermés ! ». Le bon niveau de confiance, c'est celui qui correspond à <span class="o">ce que tu sais vraiment</span>.`,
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
    await parler(`Tu veux comprendre <b>en détail le calcul des points</b> ? <span class="o">Ça se passe par ici !</span>`, undefined, 1.3);
  },

  /* ------------------------------ L'ESSENTIEL ------------------------------ */
  repondre: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const q = m.carteQuestion(col, "Quelle est la capitale de l'Australie ?", ["Sydney", "Canberra", "Melbourne", "Perth"]);
    // Posé d'avance, invisible : il s'affiche quand le bloc de base tombe.
    const cle = h("div", "tt-morale tt-cle tt-attend", `<b>Répondre = ${B.base} points.</b><span>Juste ou faux. C'est ton capital de départ pour la question.</span>`);
    col.append(cle);
    const p = m.pot(m.scene, { nom: "Tes points" });
    await attendre(150);
    await g.aller(g.pres(q.el, "gauche", -10));
    g.regarder(q.el);
    await g.sur(q.tuiles[1], () => {
      q.tuiles[1].classList.add("tt-choisie");
      son.clic();
    });
    await g.dire("Je réponds Canberra. Juste ou faux ? Je ne sais pas encore.", { lire: 1 });
    await g.aller(g.pres(p.el, "droite", 6));
    g.regarder(p.verre);
    p.puce(`${B.base} base`, "base");
    await p.ajouter(B.base, "base", 260);
    cle.classList.remove("tt-attend");
    son.fanfare();
    g.grains("var(--candy-gold)", 20, milieu(m, p.verre, 30));
    g.reagir("🤩", "emote-fete");
    await g.dire(`Rien qu'en répondant : <b>${B.base} points</b>. Juste ou faux, peu importe !`, { lire: 1.3 });
    g.regarder(cle);
    await g.dire(
      `C'est mon <b>capital</b>. Ma confiance va le faire <span class="v">grossir</span>… ou <span class="r">fondre</span>. Au pire, je perds ces ${B.base}, <b>jamais plus</b>.`,
      { lire: 1.3 },
    );
    g.regarder(q.tuiles[1]);
    await attendre(500);
    q.verdict(1, true);
    g.reagir("🎉", "emote-fete");
    g.grains("var(--candy-win)");
    g.regarder(p.verre);
    p.puce(`+${B.juste} juste`, "juste");
    const encore = p.ajouter(B.juste, "juste", 200);
    await g.dire(`Et c'est juste ! La bonne réponse ajoute <span class="v">+${B.juste}</span>. Ça fait ${B.base + B.juste}.`, { lire: 1.1 });
    await encore;
  },

  confiance: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    col.append(h("div", "tt-enonce", "Ton niveau de confiance"));
    const r = m.rangeeDeNiveaux(col, { actifs: true });
    const regle = h(
      "div",
      "tt-morale tt-attend",
      `<b>Juste : ta confiance <span class="v">ajoute</span> des points.<br>Faux : elle en <span class="r">retire</span>.</b><span>Et plus elle était haute, plus l'erreur coûte cher.</span>`,
    );
    col.append(regle);
    const duo = h("div", "tt-rangee");
    m.scene.append(duo);
    m.scene.style.columnGap = "110px"; // le guide se tient entre les niveaux et les pots
    const pj = m.pot(duo, { nom: "Si c'est juste" });
    const pf = m.pot(duo, { nom: "Si c'est faux" });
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
      `Le cœur du jeu : ta <b>confiance</b>. À gauche si ta réponse est juste (${B.base + B.juste}), à droite si elle est fausse (${B.base}).`,
      { vers: "gauche", lire: 1.3 },
    );

    await g.sur(r.boutons[2]);
    await montrer(2);
    await g.aller(g.pres(duo, "gauche", -4));
    await g.dire(`${moyen.emoji} <b>${moyen.label}</b> : la confiance ne change rien.`, { vers: "gauche", lire: 1.2 });

    await g.sur(r.boutons[3]);
    await g.aller(g.pres(duo, "gauche", -4));
    g.regarder(pj.el);
    await montrer(3, {
      entre: async () => {
        await g.dire(`${crois.emoji} <b>${crois.label}</b> : si c'est juste, elle <span class="v">ajoute ${crois.juste}</span>.`, {
          vers: "gauche",
          lire: 1.1,
        });
        g.fermer();
        g.regarder(pf.el);
      },
    });
    await g.dire(`…mais si c'est faux, elle <span class="r">retire ${-crois.faux}</span>.`, { vers: "gauche", lire: 1.1 });

    await g.sur(r.boutons[4]);
    await g.aller(g.pres(duo, "gauche", -4));
    g.regarder(pj.el);
    await montrer(4, {
      entre: async () => {
        await g.dire(`${yeux.emoji} <b>${yeux.label}</b> : juste, <span class="v">${m.signe(yeux.juste)}</span>…`, { vers: "gauche", lire: 0.9 });
        g.fermer();
        g.regarder(pf.el);
      },
    });
    g.reagir("😱", "emote-panique");
    await g.dire(`…faux, <span class="r">${m.signe(yeux.faux)}</span> ! Toute la base y passe.`, { vers: "gauche", lire: 1.1 });

    regle.classList.remove("tt-attend");
    son.tampon();
    g.regarder(regle);
    await g.dire(`Retiens : <b>juste, ta confiance ajoute ; faux, elle retire</b>. Et plus elle était haute, <b>plus l'erreur coûte</b>.`, {
      vers: "gauche",
      lire: 1.3,
    });

    await g.aller(g.pres(r.el, "gauche", -6));
    g.regarder(r.el);
    g.reagir("🤔", "emote-pense");
    await g.dire(`<b>À toi !</b> Choisis un niveau, je te montre. Essaie ${B.niveaux[0].emoji} : c'est l'inverse.`);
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
            `${n.emoji} ${n.label} : <span class="v">${B.base + B.juste + n.juste}</span> si c'est juste, <span class="${n.faux < 0 ? "r" : "v"}">${B.base + n.faux}</span> si c'est faux.`,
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
    const { guide: g, bareme: B, h, attendre, son } = m;
    const moyen = B.niveaux[2];
    const yeux = B.niveaux[4];
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const q = m.carteQuestion(col, "Combien de cœurs a une pieuvre ?", ["1", "2", "3", "8"]);
    const duel = h("div", "tt-rangee tt-duel");
    col.append(duel);
    const cote = h("div", "tt-duo-perso");
    duel.append(cote);
    const lea = m.perso("Léa");
    cote.append(lea);
    const pl = m.pot(cote, { nom: "Léa", court: true });
    const pm = m.pot(duel, { nom: "Moi", court: true });
    const morale = h(
      "div",
      "tt-morale tt-attend",
      `<b>Le jeu récompense qui juge bien sa confiance.</b><span>Faux en ${moyen.emoji} ${moyen.label} : on garde <span class="v">${B.base + moyen.faux}</span>. Faux les yeux fermés ${yeux.emoji} : <span class="r">on perd tout</span>.</span>`,
    );
    col.append(morale);

    await g.aller(g.pres(q.el, "gauche", -10));
    m.reactionA(lea, "🤔", "emote-pense");
    await g.sur(q.tuiles[0], () => {
      q.tuiles[0].classList.add("tt-choisie");
      son.clic();
    });
    await g.dire("Léa et moi, on répond « 1 ». Une pieuvre, un cœur… non ?", { lire: 0.8 });
    await g.aller(g.pres(pm.el, "droite", 6));
    g.regarder(pm.el);
    pl.puce(`${B.base} base`, "base");
    pm.puce(`${B.base} base`, "base");
    await Promise.all([pl.ajouter(B.base, "base"), pm.ajouter(B.base, "base")]);
    pl.lib.textContent = `Léa · ${moyen.emoji} ${moyen.label}`;
    m.reactionA(lea, moyen.emoji);
    g.regarder(lea);
    pm.lib.textContent = `Moi · ${yeux.emoji} ${yeux.label}`;
    g.reagir("😎", "emote-frime");
    await g.dire(`Léa n'est pas sûre : <b>${moyen.emoji} ${moyen.label}</b>. Moi ? <b>${yeux.emoji} ${yeux.label}</b>. Facile !`, { lire: 0.9 });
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
    await g.dire(`Trois cœurs ! Même erreur que Léa. Elle garde <b>${B.base}</b>, moi <span class="r">zéro</span>.`);
    morale.classList.remove("tt-attend");
    g.regarder(morale);
    g.reagir("🙈", "emote-bas");
    await g.dire(`C'est voulu : se planter les yeux fermés, ça se paie. <b>Garde ${yeux.emoji} pour quand tu sais vraiment.</b>`);
  },

  resume: async (m, appel) => {
    const { guide: g, bareme: B, h, son } = m;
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
      { illus: [mini(B.base, "base")], texte: `<b>Répondre = ${B.base} points</b>, juste ou faux. C'est ton capital : ta confiance le fait grossir ou fondre, jamais sous zéro.` },
      { illus: [mini(B.juste, "juste")], texte: `<b>Tu as juste ?</b> <span class="v">+${B.juste}</span> de plus.` },
      { illus: [mini(yeux.juste, "mise"), mini(B.base, "base", true)], texte: `<b>Ta confiance</b> ajoute des points quand tu as juste… et en retire quand tu as faux.` },
      {
        illus: [mini(yeux.juste, "mise"), mini(B.base, "base", true)],
        texte: `<b>Confiance haute et juste :</b> tu gagnes plus. <b>Confiance haute et faux :</b> <span class="r">tu perds gros</span>.`,
      },
    ].map((l) => {
      const elt = h("div", "tt-ligne-resume tt-attend");
      const il = h("div", "tt-illus tt-petit");
      l.illus.forEach((b) => il.append(b));
      elt.append(il, h("p", null, l.texte));
      res.append(elt);
      return elt;
    });
    const allie = h(
      "div",
      "tt-allie tt-attend",
      `<div class="tt-allie-titre"><b>Ta confiance, c'est crucial.</b></div>
       <div class="tt-bien"><span class="tt-icone" aria-hidden="true">🤝</span><strong>Ta meilleure alliée</strong><span>bien jugée : ${yeux.emoji} et juste, <span class="v">${m.signe(yeux.juste)}</span></span></div>
       <div class="tt-mal"><span class="tt-icone" aria-hidden="true">😈</span><strong>Ta pire ennemie</strong><span>mal jugée : ${yeux.emoji} et faux, <span class="r">${m.signe(yeux.faux)}</span></span></div>`,
    );
    col.append(allie);
    const montrer = (el: HTMLElement) => {
      el.classList.remove("tt-attend");
      son.tampon();
    };

    await g.aller(g.pres(res, "gauche", -10));
    montrer(lignes[0]);
    g.regarder(lignes[0]);
    await g.dire(`En résumé : <b>répondre te donne ${B.base} points</b>, et une bonne réponse <span class="v">${B.juste} de plus</span>.`, { lire: 1.2 });
    montrer(lignes[1]);
    await m.attendre(500);
    montrer(lignes[2]);
    g.regarder(lignes[2]);
    await g.dire(`Puis <b>ta confiance</b> : juste, elle <span class="v">ajoute</span> ; faux, elle <span class="r">retire</span>.`, { lire: 1.3 });
    montrer(lignes[3]);
    g.regarder(lignes[3]);
    g.reagir("😬", "emote-panique");
    await g.dire(`Plus elle est haute, plus ça compte : <b>beaucoup gagné</b>, ou <span class="r">beaucoup perdu</span>.`, { lire: 1.3 });
    montrer(allie);
    const a = m.centre(allie);
    g.grains("var(--candy-gold)", 18, { x: a.x, y: m.boite(allie).t + 10 });
    g.regarder(allie);
    await g.dire(`Ta confiance peut être <span class="v">ta meilleure alliée</span>… ou <span class="r">ta pire ennemie</span>.`, { lire: 1.3 });
    g.reagir("GG", "emote-haut");
    // Les bonus ne sont pas dans l'essentiel : le guide les annonce, et le bouton y mène.
    appel.plusLoin();
    await g.dire(`C'est l'essentiel : à toi de jouer ! Il reste des <b>bonus</b> (séries, rapidité, temps) : c'est la suite, si tu veux.`, { lire: 1.2 });
  },

  /* ------------------------------- LES FICHES ------------------------------- */
  choisir: async (m) => {
    const { guide: g, bareme: B, h, attendre } = m;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const leg = h(
      "div",
      "tt-legende-pots",
      `<span><i class="tt-j-base"></i>la base</span><span><i class="tt-j-juste"></i>la bonne réponse</span><span><i class="tt-j-mise"></i>ce que la confiance ajoute</span><span><i class="tt-cout"></i>ce qu'elle coûte</span>`,
    );
    const cis = h("div", "tt-ciseaux");
    col.append(cis, leg);
    const c = h("div", "tt-curseur tt-attend");
    c.innerHTML = `<label for="tt-proba">Tu y crois à <b class="tt-pv">70 %</b></label><input id="tt-proba" type="range" min="0" max="100" step="5" value="70">`;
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
    await g.dire("Les cinq niveaux de confiance côte à côte : à gauche si c'est juste, à droite si c'est faux.");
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
      x.ecart.textContent = `écart ${B.base + B.juste + n.juste - (B.base + n.faux)}`;
      await attendre(200);
    }
    g.regarder(paires[4].p);
    g.reagir("😬", "emote-panique");
    await g.dire(
      `Ça descend <b>bien plus vite que ça ne monte</b> : +1 par cran quand c'est juste, jusqu'à <span class="r">${m.signe(B.niveaux[4].faux)}</span> quand c'est faux.`,
    );
    await g.aller(g.pres(paires[0].p, "haut", 0, -6));
    g.regarder(paires[4].p);
    await g.dire(`Alors, quel niveau choisir ? <b>Ça dépend de combien tu y crois.</b> Le chiffre en bas : ce qu'il rapporte en moyenne.`);

    c.classList.remove("tt-attend");
    const entree = c.querySelector("input")!;
    const pv = c.querySelector(".tt-pv")!;
    let meilleurAvant = -1;
    let attente: ReturnType<typeof setTimeout> | undefined;
    let vagues = 0;
    const maj = (bouger: boolean) => {
      const p = Number(entree.value) / 100;
      pv.textContent = `${Math.round(p * 100)} %`;
      let meilleur = 0;
      let best = -1;
      paires.forEach((x, i) => {
        const ev = p * (B.base + B.juste + x.n.juste) + (1 - p) * (B.base + x.n.faux);
        x.moy.textContent = `≈ ${ev.toFixed(1).replace(".", ",")}`;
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
          await g.dire(`À ${Math.round(p * 100)} %, le bon niveau : <b>${n.emoji} ${n.label}</b>. Environ ${best.toFixed(1).replace(".", ",")} points.`, {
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
      `<b>À toi :</b> dis à quel point tu y crois. Je te montre le niveau qui rapporte le plus. Sous une chance sur deux : ${B.niveaux[0].emoji}. Au-delà de trois sur quatre : ${B.niveaux[4].emoji}.`,
    );
  },

  series: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const s = h("div", "tt-serie");
    col.append(s);
    const plaf = h("div", "tt-plafond", "");
    col.append(plaf);
    const issues = [true, true, true, true, true, true, false];
    const manches = issues.map((_, i) => {
      const mc = h("div", "tt-manche");
      const carte = h("div", "tt-carte", `<span>Q${i + 1}</span>`);
      const fl = h("div", "tt-flamme", "");
      const pile = h("div", "tt-mini-pile tt-pot-verre");
      mc.append(fl, carte, pile);
      s.append(mc);
      return { carte, fl, pile };
    });
    await g.aller(g.pres(s, "gauche", -4, -40));
    await g.dire("Enchaîne les bonnes réponses : <b>la série paie à partir de la deuxième</b>. Regarde !");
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
        fl.textContent = b ? `🔥 +${b}` : "🔥 ×1";
        fl.classList.add("tt-vit");
        if (b) son.flamme();
        else son.tampon();
        if (b) {
          pile.append(m.bloc(b, "serie"));
          son.jeton();
        }
        if (combo === 1) await g.dire("Une : rien encore.", { lire: 0.5 });
        if (combo === 2) await g.dire(`Deux d'affilée : <span class="v">+${B.bonusDeSerie(2)}</span> !`, { lire: 0.5 });
        if (combo === 3) {
          g.reagir("🔥", "emote-fete");
          await g.dire(`Trois : +${B.bonusDeSerie(3)}. Ça chauffe !`, { lire: 0.5 });
        }
        if (B.bonusDeSerie(combo) === B.serieMax && B.bonusDeSerie(combo - 1) < B.serieMax) {
          plaf.textContent = `Plafond : +${B.serieMax}`;
          g.reagir("😎", "emote-frime");
          await g.dire(`+${B.serieMax}, et <b>ça s'arrête là</b> : c'est le plafond.`, { lire: 0.7 });
        } else if (B.bonusDeSerie(combo - 1) === B.serieMax)
          await g.dire(`Toujours +${B.serieMax}. Une longue série ne décide pas seule de la partie.`, { lire: 0.8 });
      } else {
        combo = 0;
        carte.classList.add("tt-ko");
        carte.innerHTML = "<span>✗</span>";
        fl.textContent = "💨 0";
        fl.classList.add("tt-vit", "tt-eteinte");
        son.perte();
        manches.forEach((x) => x.fl.classList.add("tt-eteinte"));
        g.reagir("😭", "emote-bas");
        await g.dire(`Raté ! Une erreur, ou un silence, et <span class="r">la série repart de zéro</span>.`);
      }
    }
  },

  rapide: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const piste = h("div", "tt-piste");
    m.scene.append(piste);
    piste.append(h("div", "tt-ligne"));
    const coureurs = [
      { nom: "Léa", t: 0.9, ok: false, guide: false },
      { nom: "Inès", t: 1.4, ok: true, guide: false },
      { nom: "Tom", t: 2.1, ok: true, guide: false },
      { nom: "Toi", t: 3.0, ok: true, guide: true },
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
    const secondes = (t: number) => `${t.toFixed(1).replace(".", ",")} s`;
    await g.aller(g.pres(piste, "gauche", -8, -150));
    await g.dire("Tout le monde répond en même temps. Ce qui compte : <b>le moment où tu valides ta confiance</b>, pas ton premier clic.");
    g.taille(0.62);
    g.couloir = moi.co;
    const rc = m.boite(moi.co);
    await g.aller({ x: rc.l + 32, y: rc.b - 3 }, { libre: false });
    await g.dire("Je cours avec les autres. C'est parti ?", { lire: 0.5 });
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
    await g.dire("Dernier… Puis la bonne réponse tombe :", { lire: 0.5 });
    for (const x of lignes) {
      x.co.append(h("span", x.ok ? "tt-verdict tt-ok" : "tt-verdict tt-ko", x.ok ? "✓ juste" : "✗ faux"));
      if (!x.ok) x.fig?.classList.add("tt-terne");
      son.tampon();
      await attendre(300);
    }
    g.regarder(lignes[0].co);
    await g.dire(`Léa a validé la première… mais c'est faux. Rien.`, { lire: 0.7 });
    const ines = lignes[1];
    ines.co.querySelector(".tt-verdict")?.remove();
    ines.co.append(h("span", "tt-verdict tt-vif", `⚡ la plus vive · +${B.vite}`));
    ines.fig?.classList.add("tt-gagne");
    son.vif();
    g.regarder(ines.co);
    g.reagir("👏", "emote-salue");
    await g.dire(`<b>Parmi les bonnes réponses, la plus vive gagne +${B.vite}</b>. Bravo Inès !`);
    g.taille(1);
    g.couloir = null;
    await g.aller(g.pres(piste, "droite", 30, -60));
    await g.dire(`Il faut <b>au moins deux bonnes réponses</b>, et une seule plus vive. À égalité parfaite, personne ne l'a.`);
  },

  temps: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const chrono = h("div", "tt-chrono", "<i></i>");
    const clib = h("div", "tt-chrono-lib", "10 s");
    const zone = h("div", "tt-question");
    zone.append(chrono, clib);
    col.append(zone);
    const q = m.carteQuestion(zone, "Combien de pattes a une araignée ?", ["6", "8", "10", "12"]);
    const r = m.rangeeDeNiveaux(zone);
    const sc = h("div", "tt-score", `<div class="tt-score-lib">Ton score</div><div class="tt-score-n">30</div><div class="tt-dents"></div>`);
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
    await g.dire("Le chrono tourne. Il court <b>jusqu'à ce que tu donnes ta confiance</b>.", { lire: 0.7 });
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
      clib.textContent = `${s} s`;
    }
    chrono.classList.add("tt-fini");
    clib.classList.add("tt-alerte");
    clib.textContent = "Temps écoulé !";
    g.reagir("😱", "emote-panique");
    await g.aller(g.pres(sc, "droite", 0, -60));
    g.regarder($n);
    await g.dire(`J'ai choisi « 8 », mais pas encore donné ma confiance ! La question reste ouverte… et <span class="r">le temps mord mon score</span>.`, {
      lire: 0.8,
    });
    let ecoule = 0;
    let deja = 0;
    for (let k = 1; k <= 6; k++) {
      ecoule = k * B.tic;
      clib.textContent = `+${ecoule} s de retard`;
      const cout = B.saignee(ecoule) - deja;
      deja = B.saignee(ecoule);
      mordre(cout, `${ecoule} s`);
      if (k === 3) await g.dire(`Toutes les ${B.tic} secondes, une morsure…`, { lire: 0.5 });
      else if (k === 4) await g.dire(`…de plus en plus fort !`, { lire: 0.4 });
      else await attendre(850);
    }
    await g.sur(r.boutons[3], () => r.choisir(3));
    clib.textContent = "Confiance donnée ✓";
    clib.classList.remove("tt-alerte");
    g.reagir("😮‍💨", "emote-bas");
    await g.dire(`Ouf, je donne ma confiance : ça s'arrête. ${ecoule} s de retard m'ont coûté <span class="r">${deja} points</span>.`);
    await g.aller(g.pres(sc, "droite", 0, -60));

    zone.classList.add("tt-silence");
    q.tuiles[1].classList.remove("tt-choisie");
    r.choisir(-1);
    zone.querySelector(".tt-enonce")!.textContent = "… tu ne réponds pas.";
    $dents.replaceChildren();
    clib.textContent = "Pas de réponse";
    clib.classList.add("tt-alerte");
    g.regarder(zone);
    await g.dire(`Et si tu ne réponds pas du tout ? <span class="r">0 point</span>, pas même la base…`);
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
      `…et le temps mord jusqu'à <b>${B.saignee(B.grace)} points</b>. Jamais sous zéro, mais quand même : <b>répondre faux vaut mieux que se taire</b>.`,
    );
  },

  addition: async (m) => {
    const { guide: g, bareme: B, h, attendre, son } = m;
    const yeux = B.niveaux[4];
    const col = h("div", "tt-colonne");
    m.scene.append(col);
    const add = h("div", "tt-addition");
    col.append(add);
    const p = m.pot(m.scene, { nom: "Mes points", ticket: false });
    const maxi = B.base + B.juste + yeux.juste + B.serieMax + B.vite;
    const regles = h("div", "tt-regles tt-attend");
    (
      [
        ["Répondre", `+${B.base}, juste ou faux`],
        ["Avoir juste", `+${B.juste}`],
        ["Ta confiance", `de ${m.signe(yeux.faux)} à ${m.signe(yeux.juste)} : se tromper les yeux fermés coûte cher`],
        ["La série", `+1 dès la 2ᵉ, jusqu'à +${B.serieMax}`],
        ["La plus vive", `+${B.vite}, parmi les bonnes réponses`],
        ["Le temps", `après le chrono, il mord ton score`],
      ] as const
    ).forEach(([b, s], i) => {
      const elt = h("div", "tt-regle", `<b>${b}</b><span>${s}</span>`);
      elt.style.animationDelay = `${i * 0.08}s`;
      regles.append(elt);
    });
    m.scene.append(regles);
    const termes = [
      { n: B.base, l: "la base", s: "base" },
      { n: B.juste, l: "juste", s: "juste" },
      { n: yeux.juste, l: `${yeux.emoji} ${yeux.label.toLowerCase()}`, s: "mise" },
      { n: B.bonusDeSerie(3), l: "🔥 3ᵉ d'affilée", s: "serie" },
      { n: B.vite, l: "⚡ la plus vive", s: "vite" },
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
    const tot = h("div", "tt-terme tt-total tt-attend", `<b>${total}</b><small>points</small>`);
    add.append(egal, tot);
    await g.aller(g.pres(add, "gauche", -10, 40));
    await g.dire(`On met tout ensemble ! Ma question : juste, avec ${yeux.emoji} en confiance, troisième d'affilée, et la plus vive.`);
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
    await g.dire(`<b>${total} points</b> sur une seule question ! Au projecteur, chaque question rejoue son addition.`);
    regles.classList.remove("tt-attend");
    await g.aller(g.pres(p.el, "droite", 6));
    await g.dire(`Le plus qu'une question puisse rapporter : <b>${maxi}</b>. Le moins : <span class="r">0</span>, avec ${yeux.emoji} sur une fausse réponse.`);
  },
};
