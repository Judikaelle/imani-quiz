import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COLONNE_PX, HAUT_DES_MARGES_PX, JEU_PX, largeurDeMarge, paquetsDe, placesDansLesMarges, representantDe } from "./marges";

/** Une carte du projecteur, à sa taille de mise en page, détachée à gauche ou à droite. */
const carte = (id: string, x: number, largeur = 460, hauteur = 210) => ({ id, largeur, hauteur, centre: { x } });

/** La boîte d'un sticker posé, inclinaison comprise — la même pente que le calcul. */
function boite(s: { largeur: number; hauteur: number }, p: { x: number; y: number; echelle: number }) {
  const l = (s.largeur + 0.11 * s.hauteur) * p.echelle;
  const h = (s.hauteur + 0.11 * s.largeur) * p.echelle;
  return { gauche: p.x - l / 2, droite: p.x + l / 2, haut: p.y - h / 2, bas: p.y + h / 2 };
}

const STEAM_DECK = { largeur: 1280, hauteur: 800 };

describe("les stickers dans les marges", () => {
  it("rendent la main à la pile quand la fenêtre est trop étroite", () => {
    assert.equal(placesDansLesMarges([carte("a", 100)], { largeur: 1200, hauteur: 800 }), null);
    assert.notEqual(placesDansLesMarges([carte("a", 100)], { largeur: 1212, hauteur: 800 }), null);
  });

  it("ne mordent jamais sur le contenu de la colonne, ni sur le bord de l'écran", () => {
    for (const largeur of [1212, 1280, 1512, 1920]) {
      const fenetre = { largeur, hauteur: 900 };
      const stickers = Array.from({ length: 6 }, (_, i) => carte(`s${i}`, i % 2 ? largeur - 50 : 50));
      const places = placesDansLesMarges(stickers, fenetre)!;
      const contenu = { gauche: (largeur - COLONNE_PX) / 2 + 40, droite: (largeur + COLONNE_PX) / 2 - 40 };
      assert.equal(largeurDeMarge(largeur), contenu.gauche);
      places.forEach((p, i) => {
        assert.ok(p, `${largeur} px : le sticker ${i} devrait avoir sa place`);
        const b = boite(stickers[i], p);
        if (p.cote === "gauche") {
          assert.ok(b.gauche >= JEU_PX - 1e-9 && b.droite <= contenu.gauche - JEU_PX + 1e-9, `${largeur} px, sticker ${i}`);
        } else {
          assert.ok(b.gauche >= contenu.droite + JEU_PX - 1e-9 && b.droite <= largeur - JEU_PX + 1e-9, `${largeur} px, sticker ${i}`);
        }
      });
    }
  });

  it("se rangent sous la barre système, sans se chevaucher ni dépasser le bas", () => {
    const stickers = Array.from({ length: 12 }, (_, i) => carte(`s${i}`, 60));
    const places = placesDansLesMarges(stickers, STEAM_DECK)!;
    for (const cote of ["gauche", "droite"] as const) {
      const boites = places
        .map((p, i) => (p?.cote === cote ? boite(stickers[i], p) : null))
        .filter((b) => b !== null)
        .sort((a, b) => a.haut - b.haut);
      boites.forEach((b, k) => {
        assert.ok(b.haut >= HAUT_DES_MARGES_PX - 1e-9);
        assert.ok(b.bas <= STEAM_DECK.hauteur - 16 + 1e-9);
        if (k > 0) assert.ok(b.haut >= boites[k - 1].bas, `${cote}, ${k}`);
      });
    }
  });

  it("partent du côté d'où ils se sont détachés, et de l'autre quand le leur est plein", () => {
    const places = placesDansLesMarges([carte("g", 300), carte("d", 1000)], STEAM_DECK)!;
    assert.deepEqual(
      places.map((p) => p?.cote),
      ["gauche", "droite"],
    );
    const tousAGauche = placesDansLesMarges(
      Array.from({ length: 10 }, (_, i) => carte(`s${i}`, 60)),
      STEAM_DECK,
    )!;
    assert.ok(tousAGauche.some((p) => p?.cote === "droite"), "le côté droit devait prendre le trop-plein");
  });

  it("gardent le plus récent à l'écran : ce sont les plus anciens qui attendent", () => {
    const stickers = Array.from({ length: 30 }, (_, i) => carte(`s${i}`, i % 2 ? 1200 : 60));
    const places = placesDansLesMarges(stickers, STEAM_DECK)!;
    assert.ok(places.at(-1), "le dernier détaché doit se voir");
    assert.equal(places[0], null, "le plus ancien attend");
    const premierVu = places.findIndex((p) => p !== null);
    assert.ok(places.slice(premierVu).every((p) => p !== null), "on ne saute pas un sticker au milieu");
  });

  it("posent un nouveau venu sous les autres, sans déplacer ceux qui étaient là", () => {
    const avant = placesDansLesMarges([carte("a", 60), carte("b", 1200)], STEAM_DECK)!;
    const apres = placesDansLesMarges([carte("a", 60), carte("b", 1200), carte("c", 60)], STEAM_DECK)!;
    assert.deepEqual(apres.slice(0, 2), avant);
    assert.ok(apres[2]!.y > apres[0]!.y);
  });

  it("ne les agrandissent jamais, et penchent toujours un même sticker de la même façon", () => {
    const petit = placesDansLesMarges([carte("p", 60, 40, 20)], { largeur: 1920, hauteur: 1080 })!;
    assert.equal(petit[0]!.echelle, 1);
    const seul = placesDansLesMarges([carte("x", 60)], STEAM_DECK)![0]!;
    const entoure = placesDansLesMarges([carte("y", 60), carte("z", 1200), carte("x", 60)], STEAM_DECK)![2]!;
    assert.equal(seul.rotation, entoure.rotation);
  });
});

describe("les mêmes stickers, en paquet", () => {
  const detache = (id: string, libelle: string, x = 100, largeur = 460) => ({ id, libelle, largeur, hauteur: 210, centre: { x } });

  it("se rangent ensemble, à la place du premier, le dernier arrivé dessus", () => {
    // Trois « Envers et contre tous » prenaient trois places, et poussaient
    // les autres hors des marges (30 octobre 2026).
    const paquets = paquetsDe([
      detache("q1:envers", "Envers et contre tous"),
      detache("q1:eclair", "Éclair"),
      detache("q2:envers", "Envers et contre tous"),
      detache("q3:envers", "Envers et contre tous"),
    ]);
    assert.deepEqual(
      paquets.map((p) => [p.cle, p.membres.map((m) => m.id)]),
      [
        ["Envers et contre tous", ["q1:envers", "q2:envers", "q3:envers"]],
        ["Éclair", ["q1:eclair"]],
      ],
    );
  });

  it("prend une seule place dans les marges, du côté du premier, à la taille du dernier", () => {
    const [paquet] = paquetsDe([detache("a", "Le troupeau", 50, 300), detache("b", "Le troupeau", 1230, 420)]);
    assert.deepEqual(representantDe(paquet), { id: "Le troupeau", largeur: 420, hauteur: 210, centre: { x: 50 } });
    const places = placesDansLesMarges([representantDe(paquet)], STEAM_DECK)!;
    assert.equal(places.length, 1);
    assert.equal(places[0]!.cote, "gauche");
  });
});
