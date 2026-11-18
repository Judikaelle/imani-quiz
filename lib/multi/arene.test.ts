import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  arcDe,
  arretSurLAnneau,
  feteDe,
  medailleA,
  numeroDeLaCourse,
  rangsDe,
  surLaMarche,
  comptesDe,
  DUREE_DU_VOL_MS,
  formeDe,
  HAUTEUR,
  LARGEUR,
  placesDesTuiles,
  planDArene,
  poseA,
  projecteurA,
  RETOMBEE_MS,
  siegeDe,
  tuileA,
} from "./arene";
import { CHUTE_PAR_FIGURE_MS, DEBUT_DES_TUILES_MS, type QuestionAuProjecteur } from "./reveal";
import { batailleDe, etireeDe, horlogeDe } from "./bataille-au-temps";
import { trappesDe } from "./trappes";
import type { Confidence } from "@/lib/quiz/confidence";

const TUILES = ["Sydney", "Canberra", "Melbourne", "Perth"];
const BONNE = "Canberra";
const NOMS = ["tony", "pierre", "lea", "sami", "ines", "malo", "jade", "noe"];

/** Une question où chacun a répondu `choix` (null : silence), dans l'ordre des noms, une seconde d'écart. */
function question(choix: (string | null)[], bonne = BONNE, mises: Confidence[] = [], id = "q-arene"): QuestionAuProjecteur {
  const reponses: QuestionAuProjecteur["reponses"] = {};
  choix.forEach((c, i) => {
    if (c) reponses[NOMS[i]] = { choice: c, correct: c === bonne, ms: 1_000 + i * 1_000, confidence: mises[i] ?? "medium" };
  });
  return { questionId: id, answer: bonne, choices: TUILES, reponses, points: {}, cumul: {}, vitesse: null };
}

/** Le plan, avec les vraies trappes : `finChute` allongé du vol, comme le fait le projecteur. */
function plan(choix: (string | null)[], bonne = BONNE, mises: Confidence[] = [], id = "q-arene", avecCourse = false, fete: "cou" | "podium" = "cou") {
  const q = question(choix, bonne, mises, id);
  const joueurs = NOMS.slice(0, choix.length);
  const trappes = trappesDe({
    ligne: q,
    tuiles: TUILES,
    joueurs,
    avant: {},
    series: {},
    finChute: DEBUT_DES_TUILES_MS + joueurs.length * CHUTE_PAR_FIGURE_MS + DUREE_DU_VOL_MS,
    finale: false,
    moi: "tony",
  });
  // La course part bien après le verdict, comme dans la frise : après les vedettes et le début du tableau.
  const bataille = avecCourse ? batailleDe({ reponses: q.reponses, ordre: [...joueurs].reverse(), vitesse: null }) : null;
  const course = bataille ? { bataille, debut: trappes.verdict + 4_000, fete } : null;
  return planDArene({ ligne: q, tuiles: TUILES, joueurs, partis: [], trappes, debut: DEBUT_DES_TUILES_MS, pasParFigure: CHUTE_PAR_FIGURE_MS, course });
}

describe("la salle de l'Arène", () => {
  it("l'arc s'ouvre avec la table, de 70° à deux jusqu'au demi-cercle à huit", () => {
    const ouvertures = [2, 3, 4, 5, 6, 7, 8].map((n) => Math.round((arcDe(n).ouverture * 180) / Math.PI));
    assert.deepEqual(ouvertures, [70, 88, 107, 125, 143, 162, 180]);
  });

  it("chaque siège tient dans la salle, et l'arc est symétrique", () => {
    for (let n = 2; n <= 8; n++) {
      for (let i = 0; i < n; i++) {
        const s = siegeDe(n, i);
        const miroir = siegeDe(n, n - 1 - i);
        assert.ok(s.x > 100 && s.x < LARGEUR - 100 && s.y > 150 && s.y < HAUTEUR - 100, `${n} joueurs, siège ${i}`);
        assert.ok(Math.abs(s.x + miroir.x - LARGEUR) < 1e-6 && Math.abs(s.y - miroir.y) < 1e-6, `${n} joueurs, siège ${i}`);
      }
    }
  });

  it("les tuiles ne mordent sur aucun siège, à quatre comme à six propositions", () => {
    for (const nb of [4, 6]) {
      const places = Object.values(placesDesTuiles(TUILES.concat(["Hobart", "Darwin"]).slice(0, nb)));
      for (let i = 0; i < 8; i++) {
        const s = siegeDe(8, i);
        for (const p of places) {
          // Le siège, c'est la figure au-dessus et sa plaque dessous — la plaque, plus large qu'elle.
          const dedans = Math.abs(s.x - p.x) < p.w / 2 + 95 && s.y - 96 < p.y + p.h / 2 && s.y + 52 > p.y - p.h / 2;
          assert.ok(!dedans, `${nb} propositions, siège ${i}`);
        }
      }
    }
  });
});

describe("les temps de l'Arène", () => {
  it("toutes les figures sont posées avant que la première trappe s'ouvre", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Melbourne", "Sydney", "Canberra", "Perth", "Sydney"]);
    const premiere = Math.min(...Object.values(p.trappes.quand));
    for (const f of p.figures) assert.ok(f.arrive! <= premiere, f.username);
  });

  it("une trappe reste ouverte jusqu'à ce que ses figures soient retombées, puis se referme", () => {
    // Comme dans la Royale : on voit les battants se rabattre, une fois tout le monde revenu.
    // Le cas qui compte : l'adversaire du face-à-face est pleine, et ses figures retombent après
    // le verdict. Il dépend du tirage de l'adversaire : on essaie plusieurs questions.
    let adversairePleine = 0;
    for (let k = 0; k < 20; k++) {
      const p = plan(["Canberra", "Sydney", "Sydney", "Melbourne", "Canberra", "Sydney"], BONNE, [], `q-${k}`);
      const adversaire = p.trappes.face!.tuiles.find((x) => x !== BONNE)!;
      if (p.tuiles.find((t) => t.texte === adversaire)!.charge > 0) adversairePleine++;
      for (const t of p.tuiles.filter((x) => !x.juste && x.charge > 0)) {
        assert.equal(tuileA(p, t.texte, t.quand! - 1).ouverte, false, `q-${k}, ${t.texte} avant sa trappe`);
        assert.equal(tuileA(p, t.texte, t.quand!).ouverte, true, `q-${k}, ${t.texte} à sa trappe`);
        for (const f of p.figures.filter((x) => x.choix === t.texte)) {
          // Juste avant qu'elle ne touche son siège : elle est encore en l'air, la trappe encore ouverte.
          const presque = f.retombe! + RETOMBEE_MS - 1;
          assert.equal(poseA(p, f, presque).partie, true, `q-${k}, ${f.username} en l'air`);
          assert.equal(tuileA(p, t.texte, presque).refermee, false, `q-${k}, ${t.texte} pendant la retombée de ${f.username}`);
        }
        assert.equal(tuileA(p, t.texte, p.fermeture).refermee, true, `q-${k}, ${t.texte} à la fin`);
      }
      assert.equal(tuileA(p, BONNE, p.fin).refermee, false, "la bonne ne se ferme jamais");
    }
    assert.ok(adversairePleine > 0, "le cas s'est présenté");
  });

  it("à la fin, chacun est revenu à son siège : les justes debout, les autres grisés", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Melbourne", "Canberra"]);
    for (const f of p.figures) {
      const pose = poseA(p, f, p.fin);
      assert.ok(Math.abs(pose.x - f.siege.x) < 12 && Math.abs(pose.y - (f.siege.y - 46)) < 12, f.username);
      assert.equal(pose.partie, false, f.username);
      assert.equal(pose.gris > 0.5, !f.juste, f.username);
    }
  });

  it("le gros groupe tombe d'un seul coup", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Sydney", "Canberra", "Sydney"]);
    assert.equal(p.gros, "Sydney");
    const chutes = new Set(p.figures.filter((f) => f.choix === "Sydney").map((f) => f.chute));
    assert.equal(chutes.size, 1);
  });
});

describe("rien ne s'y devine", () => {
  it("une figure seule face au groupe a le projecteur, qu'elle ait raison ou tort", () => {
    const choix = ["Canberra", "Sydney", "Sydney", "Sydney", "Sydney"];
    const raison = plan(choix, "Canberra");
    const tort = plan(choix, "Sydney");
    assert.equal(raison.isolee, "tony");
    assert.equal(tort.isolee, "tony");
    assert.deepEqual([raison.gros, raison.camps], [tort.gros, tort.camps]);
    const avant = Math.min(raison.verdict, tort.trappes.quand.Canberra) - 300;
    assert.deepEqual(projecteurA(raison, avant), projecteurA(tort, avant));
  });

  it("le placement d'une figure sur sa tuile ne dépend pas de qui a bon", () => {
    const choix = ["Canberra", "Sydney", "Canberra", "Sydney"];
    const a = plan(choix, "Canberra");
    const b = plan(choix, "Sydney");
    const t = a.finPose;
    for (let i = 0; i < choix.length; i++) assert.deepEqual(poseA(a, a.figures[i], t), poseA(b, b.figures[i], t), NOMS[i]);
  });
});

// EN ATTENTE : `formeDe` est le TODO(human) de Tony, dans lib/multi/arene.ts.
// Ces tests disent ce qu'on attend d'elle ; ils échouent tant qu'elle n'est pas
// écrite, et ne doivent pas bloquer une poussée d'ici là. Retirer `todo` en l'écrivant.
describe("la forme de la table", { todo: "formeDe attend Tony (TODO(human), lib/multi/arene.ts)" }, () => {
  const forme = (choix: (string | null)[]) => formeDe(comptesDe(question(choix), NOMS.slice(0, choix.length)));

  it("silence, une seule voix, hécatombe, carton plein", () => {
    assert.equal(forme([null, null, null]), "silence");
    assert.equal(forme(["Canberra", null, null]), "solo");
    assert.equal(forme(["Sydney", "Sydney", "Perth"]), "hecatombe");
    assert.equal(forme(["Canberra", "Canberra", "Canberra"]), "carton");
  });

  it("le duel, à deux réponses", () => {
    assert.equal(forme(["Canberra", "Sydney"]), "duel");
    assert.equal(forme(["Canberra", "Sydney", null, null]), "duel");
  });

  it("contre tous, et seul·e à côté", () => {
    assert.equal(forme(["Canberra", "Sydney", "Perth"]), "contre-tous");
    assert.equal(forme(["Canberra", "Canberra", "Canberra", "Sydney"]), "mouton-noir");
  });

  it("la table coupée en deux, le troupeau, les voix dispersées", () => {
    assert.equal(forme(["Canberra", "Canberra", "Sydney", "Sydney"]), "coupee");
    assert.equal(forme(["Canberra", "Canberra", "Sydney", "Sydney", "Sydney"]), "troupeau");
    assert.equal(forme(["Canberra", "Canberra", "Sydney", "Perth"]), "partage");
  });
});

describe("le tour de l'arène", () => {
  // Quatre bonnes réponses, dans l'ordre des noms : tony, lea, ines, jade ont bon, à 1, 3, 5 et 7 s.
  const choix = ["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"];

  it("chacun court sur son anneau, dans l'ordre des couloirs et non de l'arrivée", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const C = p.course!;
    assert.deepEqual(C.b.couloirs, ["jade", "ines", "lea", "tony"], "le classement d'avant, ici la table à l'envers");
    for (const f of p.figures.filter((x) => x.juste)) assert.equal(f.anneau, C.b.couloirs.indexOf(f.username), f.username);
  });

  /** L'angle d'une pose autour du centre de l'arc : là où elle en est du tour, quel que soit son anneau. */
  const angleDe = (p: ReturnType<typeof plan>, x: number, y: number) => {
    const c = arcDe(p.n).centre;
    return Math.atan2(x - c.x, c.y - 20 - y);
  };

  it("au cadran, tout le monde avance à la même vitesse, au pas de l'horloge", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const C = p.course!;
    const premiere = Math.min(...Object.values(C.b.arrivees));
    for (const u of [0.3, 0.6, 0.95]) {
      const t = C.debut + premiere * u;
      const angles = p.figures.filter((x) => x.juste).map((f) => {
        const q = poseA(p, f, t);
        return angleDe(p, q.x, q.y);
      });
      for (const a of angles) assert.ok(Math.abs(a - angles[0]) < 1e-3, `côte à côte à ${Math.round(u * 100)} % de la première arrivée : ${angles.map((x) => x.toFixed(3))}`);
    }
  });

  it("chacun s'arrête quand l'horloge affiche son temps, et ne bouge plus jusqu'à la fin de la course", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const C = p.course!;
    for (const f of p.figures.filter((x) => x.juste)) {
      const arret = C.debut + C.b.arrivees[f.username];
      const pose = (t: number) => poseA(p, f, t);
      const avant = pose(arret - 150);
      const juste = pose(arret);
      assert.ok(angleDe(p, juste.x, juste.y) - angleDe(p, avant.x, avant.y) > 1e-3, `${f.username} avance jusqu'à son temps`);
      // Après le bond de joie, plus rien : elle attend la fin de la course là où elle s'est arrêtée.
      const a = pose(arret + 600);
      const b = pose(C.debut + C.b.duree - 1);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.5, `${f.username} arrêtée`);
      const fin = pose(p.fin);
      assert.ok(Math.abs(fin.x - f.siege.x) < 12 && fin.partie === false, `${f.username} revenue à son siège`);
    }
  });

  it("personne ne sautille en courant : la figure glisse sur son anneau", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const C = p.course!;
    const derniere = Math.max(...Object.values(C.b.arrivees));
    for (const f of p.figures.filter((x) => x.juste)) {
      const r = arcDe(p.n).rayon - 150 - f.anneau! * 34;
      for (let k = 1; k < 20; k++) {
        const t = C.debut + (Math.min(C.b.arrivees[f.username], derniere) * k) / 20;
        const q = poseA(p, f, t);
        const c = arcDe(p.n).centre;
        assert.ok(Math.abs(Math.hypot(q.x - c.x, q.y - (c.y - 20)) - r) < 0.5, `${f.username} sur son anneau à ${k}/20`);
      }
    }
  });

  it("les coureurs attendent la course sur la bonne tuile, au lieu de remonter à leur siège", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const C = p.course!;
    for (const f of p.figures.filter((x) => x.juste)) assert.equal(poseA(p, f, C.depart - 1).partie, true, f.username);
  });

  it("sans course — une seule bonne réponse —, rien ne change", () => {
    const p = plan(["Canberra", "Sydney", "Sydney"], BONNE, [], "q-arene", true);
    assert.equal(p.course, null);
    assert.ok(p.figures.every((f) => f.anneau === null));
  });
});

describe("les médailles du cadran", () => {
  // tony, lea, ines, jade ont bon, à 1, 3, 5 et 7 s ; malo aussi, à 6 s.
  const choix = ["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Canberra", "Canberra", "Sydney"];

  it("le rang compte celles qui ont répondu strictement plus vite : des ex æquo partagent l'or, la suivante a le bronze", () => {
    assert.deepEqual(rangsDe({ couloirs: ["a", "b", "c", "d"], temps: { a: 3_000, b: 1_200, c: 1_200, d: 2_000 } }), { a: 3, b: 0, c: 0, d: 2 });
  });

  it("au cou et au podium, chacun son tour : la première course au cou, la suivante au podium", () => {
    assert.deepEqual([0, 1, 2, 3].map(feteDe), ["cou", "podium", "cou", "podium"]);
    // Une question à une seule bonne réponse n'a pas de course : elle ne compte pas.
    const q = (bons: number) => question(Array.from({ length: 4 }, (_, i) => (i < bons ? "Canberra" : "Sydney")));
    assert.equal(numeroDeLaCourse([q(2), q(1), q(0), q(3)], NOMS.slice(0, 4)), 2);
  });

  it("aucune médaille avant que sa coureuse ne s'arrête : rien ne s'y devine", () => {
    for (const fete of ["cou", "podium"] as const) {
      const p = plan(choix, BONNE, [], "q-arene", true, fete);
      const C = p.course!;
      for (const f of p.figures.filter((x) => x.juste)) {
        assert.equal(medailleA(p, f, C.debut + C.b.arrivees[f.username] - 1), null, `${fete}, ${f.username}`);
        assert.equal(medailleA(p, f, C.debut + C.b.duree)?.rang, C.rangs[f.username], `${fete}, ${f.username}`);
      }
    }
  });

  it("au podium, les trois premières places montent sur leur marche, l'or au milieu et plus haut ; la 4ᵉ reste sur son anneau", () => {
    const p = plan(choix, BONNE, [], "q-arene", true, "podium");
    const C = p.course!;
    const t = C.debut + C.b.duree - 1;
    const par = (u: string) => p.figures.find((f) => f.username === u)!;
    const or = poseA(p, par("tony"), t);
    const argent = poseA(p, par("lea"), t);
    const bronze = poseA(p, par("ines"), t);
    assert.ok(Math.abs(or.x - LARGEUR / 2) < 1, "l'or au milieu");
    assert.ok(argent.x < or.x && bronze.x > or.x, "l'argent à gauche, le bronze à droite");
    assert.ok(or.y < argent.y && argent.y < bronze.y, "la marche de l'or est la plus haute");
    for (const u of ["malo", "jade"]) {
      const f = par(u);
      assert.equal(surLaMarche(p, f), null, u);
      const q = poseA(p, f, t);
      const a = arretSurLAnneau(p, f);
      assert.ok(Math.hypot(q.x - a.x, q.y - a.y) < 0.5, `${u} reste à son arrêt`);
    }
  });

  it("au cou, personne ne quitte son anneau avant la fin de la course", () => {
    const p = plan(choix, BONNE, [], "q-arene", true, "cou");
    const C = p.course!;
    for (const f of p.figures.filter((x) => x.juste)) {
      const q = poseA(p, f, C.debut + C.b.duree - 1);
      const a = arretSurLAnneau(p, f);
      assert.ok(Math.hypot(q.x - a.x, q.y - a.y) < 0.5, f.username);
    }
  });
});

describe("l'allure de la course", () => {
  it("étirée, la bataille dure plus longtemps, mais son horloge dit toujours le même temps à chaque arrivée", () => {
    const q = question(["Canberra", "Sydney", "Canberra", "Canberra"]);
    const b = batailleDe({ reponses: q.reponses, ordre: ["tony", "pierre", "lea", "sami"], vitesse: "tony" })!;
    const e = etireeDe(b, 2.5);
    assert.ok(e.duree > b.duree * 2, "plus longue");
    for (const u of b.couloirs) {
      assert.equal(e.arrivees[u], b.arrivees[u] * 2.5, u);
      assert.ok(Math.abs(horlogeDe(e, e.arrivees[u]) - b.temps[u]) < 1e-6, `${u} : l'horloge affiche son temps à son arrivée`);
    }
    assert.equal(etireeDe(b, 1), b);
  });
});
