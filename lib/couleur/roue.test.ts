import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  contraste,
  couleurAuPoint,
  enHex,
  harmonies,
  lireCouleur,
  lisibilite,
  ecartVisible,
  luminance,
  opposee,
  positionSurLaRoue,
  separation,
  versRvb,
  versTsl,
} from "@/lib/couleur/roue";

describe("lireCouleur", () => {
  it("lit les trois écritures hexadécimales", () => {
    assert.deepEqual(lireCouleur("#1fb8de"), { r: 31, v: 184, b: 222 });
    assert.deepEqual(lireCouleur("#FFF"), { r: 255, v: 255, b: 255 });
    // Le canal alpha se lit et se laisse : la roue règle une teinte, pas une
    // transparence, et rendre `null` ferait refuser une couleur valable.
    assert.deepEqual(lireCouleur("#1fb8de80"), { r: 31, v: 184, b: 222 });
  });

  it("lit rgb() avec ou sans virgules", () => {
    assert.deepEqual(lireCouleur("rgb(31, 184, 222)"), { r: 31, v: 184, b: 222 });
    assert.deepEqual(lireCouleur("rgb(31 184 222)"), { r: 31, v: 184, b: 222 });
    assert.deepEqual(lireCouleur("rgba(31 184 222 / 0.5)"), { r: 31, v: 184, b: 222 });
  });

  it("lit hsl(), en degrés et pourcents", () => {
    assert.deepEqual(lireCouleur("hsl(0, 100%, 50%)"), { r: 255, v: 0, b: 0 });
    assert.deepEqual(lireCouleur("hsl(120 100% 50%)"), { r: 0, v: 255, b: 0 });
  });

  it("rend null sur ce que seul le navigateur sait résoudre", () => {
    // C'est le cas qui compte : les défauts du profil sont des jetons de la
    // palette, et la roue doit savoir qu'elle ne les connaît pas plutôt que
    // de poser son curseur sur un gris inventé.
    assert.equal(lireCouleur("var(--candy-p1)"), null);
    assert.equal(lireCouleur("rebeccapurple"), null);
    assert.equal(lireCouleur(""), null);
    assert.equal(lireCouleur("#12345"), null);
  });
});

describe("les allers-retours entre les deux espaces", () => {
  it("rend la couleur de départ", () => {
    for (const hex of ["#1fb8de", "#ff5fa8", "#2ecc7e", "#ffc63d", "#000000", "#ffffff", "#808080"]) {
      const rvb = lireCouleur(hex);
      assert.ok(rvb);
      assert.equal(enHex(versRvb(versTsl(rvb))), hex, `${hex} ne survit pas au passage en TSL`);
    }
  });

  it("garde le gris sans teinte", () => {
    const t = versTsl({ r: 128, v: 128, b: 128 });
    assert.equal(t.saturation, 0);
  });
});

describe("le contraste", () => {
  it("donne 21 entre le noir et le blanc, et 1 pour une couleur avec elle-même", () => {
    const noir = { r: 0, v: 0, b: 0 };
    const blanc = { r: 255, v: 255, b: 255 };
    assert.equal(Math.round(contraste(noir, blanc)), 21);
    assert.equal(contraste(blanc, blanc), 1);
  });

  it("ne dépend pas de l'ordre", () => {
    const a = { r: 31, v: 184, b: 222 };
    const b = { r: 13, v: 4, b: 24 };
    assert.equal(contraste(a, b), contraste(b, a));
  });

  it("pèse le vert plus que le bleu, comme l'œil", () => {
    // La moyenne des canaux dirait que ces deux-là se valent. Ils sont à un
    // facteur six l'un de l'autre, et c'est pour ça qu'on ne la prend pas.
    assert.ok(luminance({ r: 0, v: 255, b: 0 }) > luminance({ r: 0, v: 0, b: 255 }) * 5);
  });

  it("nomme les paliers des WCAG", () => {
    assert.equal(lisibilite(21), "excellent");
    assert.equal(lisibilite(4.5), "bon");
    assert.equal(lisibilite(3), "juste");
    assert.equal(lisibilite(2.9), "insuffisant");
  });

  it("ne sait rien dire de deux couleurs de même clarté", () => {
    // Ce qui justifie la seconde mesure. Le cyan et le rose du duel se
    // séparent d'un coup d'œil, et le contraste WCAG leur donne le rapport de
    // deux couleurs presque identiques : il ne pèse que la luminance.
    const p1 = lireCouleur("#1fb8de");
    const p2 = lireCouleur("#ff5fa8");
    assert.ok(p1 && p2);
    assert.ok(contraste(p1, p2) < 1.5, "ce test ne démontre plus rien s'il passe");
  });
});

describe("la séparation de deux couleurs", () => {
  it("sépare franchement les deux joueurs d'aujourd'hui", () => {
    // Le cas qui a motivé tout ceci : régler « ta couleur » sans voir celle de
    // l'adversaire, c'est risquer deux bleus qu'on ne départage pas en partie.
    const p1 = lireCouleur("#1fb8de");
    const p2 = lireCouleur("#ff5fa8");
    assert.ok(p1 && p2);
    assert.equal(separation(p1, p2).verdict, "franche");
  });

  it("refuse deux teintes voisines", () => {
    const a = lireCouleur("#1fb8de");
    const b = lireCouleur("#22bce0");
    assert.ok(a && b);
    assert.equal(separation(a, b).verdict, "trop proche");
  });

  it("signale ce qui ne se distingue que par la teinte", () => {
    // Un rouge et un vert de même clarté : franchement séparés en ΔE, et
    // confondus par qui ne distingue pas ces deux teintes.
    const rouge = versRvb({ teinte: 0, saturation: 70, luminosite: 45 });
    const vert = versRvb({ teinte: 120, saturation: 70, luminosite: 45 });
    const s = separation(rouge, vert);
    assert.equal(s.verdict, "franche");
    assert.equal(s.parLaTeinteSeule, true);

    // Alors qu'un clair et un sombre ne posent pas ce problème.
    const clair = versRvb({ teinte: 0, saturation: 70, luminosite: 80 });
    const sombre = versRvb({ teinte: 120, saturation: 70, luminosite: 25 });
    assert.equal(separation(clair, sombre).parLaTeinteSeule, false);
  });

  it("donne un écart nul entre une couleur et elle-même", () => {
    const c = { r: 31, v: 184, b: 222 };
    assert.equal(ecartVisible(c, c), 0);
  });
});

describe("les harmonies", () => {
  it("met l'opposée en face, exactement", () => {
    assert.equal(opposee({ teinte: 30, saturation: 80, luminosite: 50 }).teinte, 210);
    assert.equal(opposee({ teinte: 300, saturation: 80, luminosite: 50 }).teinte, 120);
  });

  it("garde saturation et luminosité — c'est ce qui les fait tenir ensemble", () => {
    const depart = { teinte: 200, saturation: 73, luminosite: 42 };
    for (const { nom, tsl } of harmonies(depart)) {
      assert.equal(tsl.saturation, depart.saturation, nom);
      assert.equal(tsl.luminosite, depart.luminosite, nom);
      assert.ok(tsl.teinte >= 0 && tsl.teinte < 360, `${nom} sort de la roue : ${tsl.teinte}`);
    }
  });
});

describe("la roue", () => {
  it("place une couleur là où le clic la retrouve", () => {
    const rayon = 90;
    for (const teinte of [0, 47, 120, 200, 359]) {
      for (const saturation of [0, 35, 100]) {
        const depart = { teinte, saturation, luminosite: 50 };
        const { x, y } = positionSurLaRoue(depart, rayon);
        const relu = couleurAuPoint(x, y, rayon, 50);
        if (saturation === 0) {
          assert.equal(Math.round(relu.saturation), 0);
          continue;
        }
        assert.ok(Math.abs(relu.teinte - teinte) < 0.5, `teinte ${teinte} relue ${relu.teinte}`);
        assert.ok(Math.abs(relu.saturation - saturation) < 0.5, `saturation ${saturation}`);
      }
    }
  });

  it("met le rouge en haut et son opposé en bas", () => {
    // La disposition n'est pas indifférente : l'opposée d'une couleur doit se
    // trouver littéralement en face, sans quoi la roue ne sert à rien.
    const rayon = 100;
    const rouge = positionSurLaRoue({ teinte: 0, saturation: 100, luminosite: 50 }, rayon);
    const face = positionSurLaRoue(opposee({ teinte: 0, saturation: 100, luminosite: 50 }), rayon);
    assert.ok(rouge.y < 1, "le rouge n'est pas en haut");
    assert.ok(face.y > rayon * 2 - 1, "son opposé n'est pas en bas");
    assert.ok(Math.abs(rouge.x - face.x) < 0.5);
  });

  it("plafonne la saturation hors du disque plutôt que de sortir de l'échelle", () => {
    const loin = couleurAuPoint(500, 90, 90, 50);
    assert.equal(loin.saturation, 100);
  });
});
