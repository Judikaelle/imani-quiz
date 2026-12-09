import { dictionnaire } from "@/lib/i18n/dictionnaire";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  arcDe,
  arretSurLAnneau,
  feteDe,
  medailleA,
  MEDAILLE_A_LA_HANCHE,
  bulleDeConfianceA,
  PRELUDE_DE_CONFIANCE_MS,
  preludeDeConfiance,
  quandSaConfianceSeRevele,
  auraA,
  placeDeLEtiquette,
  placeDuDrapeau,
  texteDeLaTuile,
  largeurDuTexte,
  LARGEUR_DU_TEXTE_DE_TUILE,
  ECHELLE_MINIMALE_D_UNE_LIGNE,
  ECHELLE_MINIMALE_DE_DEUX_LIGNES,
  ECART_MINIMAL_SUR_LA_TUILE,
  CONFETTIS,
  confettiA,
  ondeA,
  VIE_D_UN_CONFETTI_MS,
  histoireSansAutocollants,
  horlogeDeLArene,
  numeroDeLaCourse,
  rangsDe,
  surLaMarche,
  comptesDe,
  DUREE_DU_VOL_MS,
  afficheA,
  entreeDeTuileA,
  situationDe,
  suspenseDe,
  motsDeLEnonce,
  formeDe,
  HAUTEUR,
  LARGEUR,
  lumiereA,
  placeDeLaVedette,
  placesDesTuiles,
  planDArene,
  podiumA,
  poseA,
  projecteurA,
  RETOMBEE_MS,
  siegeDe,
  tuileA,
} from "./arene";
import { CHUTE_PAR_FIGURE_MS, DEBUT_DES_TUILES_MS, friseDe, histoireDe, type QuestionAuProjecteur } from "./reveal";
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
function plan(
  choix: (string | null)[],
  bonne = BONNE,
  mises: Confidence[] = [],
  id = "q-arene",
  avecCourse = false,
  fete: "cou" | "podium" = "cou",
  partis: string[] = [],
) {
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
  const bataille = avecCourse ? batailleDe({ reponses: q.reponses, ordre: [...joueurs].reverse(), vitesse: joueurs.find((u) => q.reponses[u]?.correct) ?? null }) : null;
  const course = bataille ? { bataille, debut: trappes.verdict + 4_000, fete } : null;
  return planDArene({ ligne: q, tuiles: TUILES, joueurs, partis, trappes, debut: DEBUT_DES_TUILES_MS, pasParFigure: CHUTE_PAR_FIGURE_MS, course });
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

  // L'ARÈNE EN BOL (Tony, 30 novembre 2026) : la question est en haut, les
  // réponses tombent d'en haut — l'arc s'ouvre donc vers elles.
  it("l'arc est un bol : le siège du milieu est le plus bas, et l'arc remonte vers ses bouts", () => {
    for (let n = 3; n <= 8; n++) {
      const ys = Array.from({ length: n }, (_, i) => siegeDe(n, i).y);
      const milieu = (n - 1) / 2;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (Math.abs(i - milieu) < Math.abs(j - milieu)) assert.ok(ys[i] > ys[j], `${n} joueurs : ${i} plus bas que ${j}`);
        }
      }
    }
  });

  it("les tuiles sont au-dessus de tous les sièges : les réponses tombent dans le bol", () => {
    for (const nb of [4, 6]) {
      const places = Object.values(placesDesTuiles(TUILES.concat(["Hobart", "Darwin"]).slice(0, nb)));
      for (let n = 3; n <= 8; n++) {
        const plusHaut = Math.min(...Array.from({ length: n }, (_, i) => siegeDe(n, i).y));
        for (const p of places) assert.ok(p.y < plusHaut, `${nb} propositions, ${n} joueurs`);
      }
    }
  });

  it("l'autocollant d'une vedette tient dans la salle, quel que soit son siège", () => {
    for (let n = 3; n <= 8; n++) {
      for (let i = 0; i < n; i++) {
        const q = placeDeLaVedette(siegeDe(n, i));
        assert.ok(q.x > 80 && q.x < LARGEUR - 80 && q.y > 40 && q.y < HAUTEUR - 80, `${n} joueurs, siège ${i}`);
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

  // Tony, 9 décembre 2026 : « des éléments cachés sous d'autres ». Le gros
  // groupe se serrait de 30 % : à 62 × 0,7, une figure passait derrière l'autre.
  it("serrées sur la tuile du gros groupe, les figures ne se cachent pas l'une l'autre", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Sydney", "Sydney", "Sydney"]);
    assert.equal(p.gros, "Sydney");
    // Pendant toute la pose, déambulation comprise, jusqu'à la première trappe.
    const premiere = Math.min(...Object.values(p.trappes.quand));
    for (let t = p.finPose + 600; t < premiere; t += 97) {
      const xs = p.figures
        .filter((f) => f.choix === "Sydney")
        .map((f) => poseA(p, f, t).x)
        .sort((a, b) => a - b);
      for (let k = 1; k < xs.length; k++)
        assert.ok(xs[k] - xs[k - 1] >= ECART_MINIMAL_SUR_LA_TUILE - 6, `à ${t} ms, écart ${k} : ${(xs[k] - xs[k - 1]).toFixed(1)}`);
    }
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
describe("la forme de la table", () => {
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
    const { centre: c, etire } = arcDe(p.n);
    return Math.atan2(x - c.x, (y - (c.y - 20)) / etire);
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
        const { centre: c, etire } = arcDe(p.n);
        assert.ok(Math.abs(Math.hypot(q.x - c.x, (q.y - (c.y - 20)) / etire) - r) < 0.5, `${f.username} sur son anneau à ${k}/20`);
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

  it("le podium prend la place des tuiles : elles restent effacées tant qu'il est levé", () => {
    const p = plan(choix, BONNE, [], "q-arene", true, "podium");
    const C = p.course!;
    // De la mise en place jusqu'à ce que le podium redescende, au-delà de la fin de la course.
    for (let t = C.depart + 600; t < p.fin; t += 100) {
      if (podiumA(p, t) < 0.99) continue;
      for (const tu of TUILES) assert.ok(tuileA(p, tu, t).opacite < 0.01, `${tu} à ${t - C.debut} ms`);
    }
    assert.ok(podiumA(p, C.debut + C.b.duree + 600) > 0.99, "le podium tient encore après la course");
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

describe("la lumière sur la bonne réponse", () => {
  const choix = ["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"];

  it("rien ne s'allume avant le verdict : rien ne s'y devine", () => {
    const p = plan(choix);
    const l = lumiereA(p, p.verdict - 150);
    assert.deepEqual([l.voile, l.rayons, l.pop, l.etiquette, l.halo], [0, 0, 0, 0, 0]);
  });

  it("après le verdict, le voile, les rayons, l'étiquette et le halo des justes sont là", () => {
    const p = plan(choix);
    const l = lumiereA(p, p.verdict + 1_500);
    for (const k of ["voile", "rayons", "etiquette", "halo"] as const) assert.ok(l[k] > 0.95, k);
    assert.ok(l.pop > 0, "la tuile reste un peu plus grande");
  });

  it("la tuile éclate au verdict, plus grande qu'elle ne reste ensuite", () => {
    const p = plan(choix);
    assert.ok(lumiereA(p, p.verdict + 160).pop > lumiereA(p, p.verdict + 1_500).pop);
  });

  it("la lumière s'éteint avant que les coureurs ne quittent la tuile", () => {
    const p = plan(choix, BONNE, [], "q-arene", true);
    const l = lumiereA(p, p.course!.depart);
    for (const k of ["voile", "rayons", "etiquette", "halo", "pop"] as const) assert.equal(l[k], 0, k);
  });

  it("sans course, elle s'éteint avant la fin de la scène", () => {
    const p = plan(["Canberra", "Sydney", "Sydney"]);
    assert.equal(lumiereA(p, p.fin).voile, 0);
  });
});

describe("l'entrée de la question et de ses réponses", () => {
  const choix = ["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"];

  it("les mots de l'énoncé tombent l'un après l'autre, et redonnent l'énoncé tel quel", () => {
    const texte = "Bissau est la capitale de quel pays ?";
    const mots = motsDeLEnonce(texte);
    assert.equal(mots.map((m) => m.mot).join(""), texte);
    const retards = mots.filter((m) => m.mot.trim()).map((m) => m.retard);
    for (let i = 1; i < retards.length; i++) assert.ok(retards[i] > retards[i - 1], `mot ${i}`);
  });

  it("même un long énoncé a fini de tomber avant que la première tuile ne sorte de la question", () => {
    const long = Array.from({ length: 40 }, (_, i) => `mot${i}`).join(" ");
    const dernier = Math.max(...motsDeLEnonce(long).map((m) => m.retard));
    assert.ok(dernier + 250 <= 700, `le dernier mot posé à ${dernier + 250} ms`);
  });

  it("une tuile n'est pas là avant sa sortie, puis monte doucement à sa place, sans dépasser", () => {
    assert.equal(entreeDeTuileA(0, 0).a, 0);
    let avant = entreeDeTuileA(0, 60);
    for (let t = 80; t <= 600; t += 20) {
      const e = entreeDeTuileA(0, t);
      assert.ok(e.dy >= 0 && e.dy <= avant.dy, `à ${t} ms elle monte vers sa place, jamais au-delà`);
      assert.ok(e.s <= 1 && e.s >= avant.s, `à ${t} ms elle grandit sans rebondir`);
      avant = e;
    }
    assert.deepEqual(entreeDeTuileA(0, 2_000), { dy: 0, s: 1, a: 1 });
  });

  it("toutes les tuiles sont posées avant que la première figure ne quitte son siège, à quatre comme à six", () => {
    const p = plan(choix);
    const premier = Math.min(...p.figures.filter((f) => f.depart !== null).map((f) => f.depart!));
    for (let k = 0; k < 6; k++) assert.deepEqual(entreeDeTuileA(k, premier), { dy: 0, s: 1, a: 1 }, `tuile ${k} posée à ${premier} ms`);
  });

  it("elles paraissent dans l'ordre de l'écran", () => {
    const paraît = (k: number) => {
      let t = 0;
      while (entreeDeTuileA(k, t).a === 0) t += 5;
      return t;
    };
    assert.ok(paraît(0) < paraît(1) && paraît(1) < paraît(2) && paraît(2) < paraît(3));
  });
});

describe("les situations rigolotes", () => {
  const sit = (choix: (string | null)[], mises: Confidence[] = []) => situationDe(plan(choix, BONNE, mises));

  it("seule bonne réponse au hasard face à la table : coup de bol", () => {
    const s = sit(["Canberra", "Sydney", "Sydney", "Perth"], ["low", "high", "certain", "medium"])!;
    assert.equal(s.cle, "coup-de-bol");
    assert.deepEqual(s.qui, ["tony"]);
  });

  it("seule bonne réponse, les yeux fermés : contre toute la table", () => {
    const s = sit(["Canberra", "Sydney", "Sydney", "Perth"], ["certain", "high", "medium", "medium"])!;
    assert.equal(s.cle, "contre-tous");
    assert.deepEqual(s.qui, ["tony"]);
  });

  it("personne n'a trouvé : hécatombe, et l'on compte les yeux fermés", () => {
    const s = sit(["Sydney", "Sydney", "Perth", "Melbourne"], ["certain", "certain", "medium", "low"])!;
    assert.equal(s.cle, "hecatombe");
    assert.match(s.detail, /2 les yeux fermés/);
  });

  it("tout le monde a trouvé : carton plein", () => {
    assert.equal(sit(["Canberra", "Canberra", "Canberra"])!.cle, "carton");
  });

  it("les yeux fermés et faux, quand la table a trouvé : tout misé, tout perdu", () => {
    const s = sit(["Canberra", "Canberra", "Sydney", "Canberra", "Perth"], ["medium", "medium", "certain", "medium", "low"])!;
    assert.equal(s.cle, "tout-perdu");
    assert.deepEqual(s.qui, ["lea"]);
  });

  it("seul·e à côté, sans avoir tout misé : à côté de la plaque", () => {
    const s = sit(["Canberra", "Canberra", "Canberra", "Sydney"], ["medium", "medium", "medium", "high"])!;
    assert.equal(s.cle, "a-cote");
    assert.deepEqual(s.qui, ["sami"]);
  });

  it("la majorité sur la même mauvaise tuile : le troupeau, qui la nomme", () => {
    const s = sit(["Canberra", "Canberra", "Sydney", "Sydney", "Sydney"])!;
    assert.equal(s.cle, "troupeau");
    assert.deepEqual(s.qui, ["lea", "sami", "ines"]);
    assert.match(s.detail, /Sydney/);
  });

  it("seules les situations rares ont leur affiche ; les autres n'ont que le halo", () => {
    const rare = (choix: (string | null)[], mises: Confidence[] = []) => sit(choix, mises)!.rare;
    assert.equal(rare(["Canberra", "Sydney", "Sydney", "Perth"], ["low"]), true, "coup de bol");
    assert.equal(rare(["Canberra", "Sydney", "Sydney", "Perth"], ["certain"]), true, "contre toute la table");
    assert.equal(rare(["Sydney", "Sydney", "Perth", "Melbourne"]), true, "hécatombe");
    assert.equal(rare(["Canberra", "Canberra", "Canberra"]), true, "carton plein");
    assert.equal(rare(["Canberra", "Canberra", "Sydney", "Canberra", "Perth"], ["medium", "medium", "certain"]), false, "tout misé, tout perdu");
    assert.equal(rare(["Canberra", "Canberra", "Canberra", "Sydney"], ["medium", "medium", "medium", "high"]), false, "à côté de la plaque");
    assert.equal(rare(["Canberra", "Canberra", "Sydney", "Sydney", "Sydney"]), false, "le troupeau");
  });

  it("une table sans histoire n'a pas d'affiche", () => {
    assert.equal(sit(["Canberra", "Canberra", "Sydney", "Perth"]), null);
  });

  it("les textes ne nomment personne au masculin : ils passent par le nom", () => {
    for (const s of [
      sit(["Canberra", "Sydney", "Sydney", "Perth"], ["low"]),
      sit(["Canberra", "Canberra", "Canberra", "Sydney"], ["medium", "medium", "medium", "high"]),
    ]) assert.doesNotMatch(`${s!.titre} ${s!.detail}`, /\b(seul|sûr|perdant|gagnant)\b/);
  });
});

describe("les situations, quand quelqu'un est parti en route", () => {
  // Parcours « trois joueurs, un départ en route » : le projecteur tombait sur
  // « Ça a cassé » — `can't access property "mise", e is undefined`. La forme
  // de la table comptait la personne partie, la situation ne regardait que
  // celles restées : seule bonne réponse, celle de la partie, et la situation
  // « contre toute la table » cherchait en vain qui l'avait trouvée
  // (enquête du 2 décembre 2026).
  const NOMS_ICI = ["tony", "pierre", "lea", "sami", "ines"];
  it("ne plante pas quand la seule bonne réponse est celle d'une personne partie", () => {
    const p = plan(["Sydney", "Canberra", "Sydney", "Perth"], BONNE, ["medium", "certain"], "q-parti", false, "cou", [NOMS_ICI[1]]);
    assert.doesNotThrow(() => situationDe(p));
  });

  it("ne plante pas quand la seule fausse réponse est celle d'une personne partie", () => {
    const p = plan(["Canberra", "Sydney", "Canberra", "Canberra"], BONNE, ["medium", "high"], "q-parti-2", false, "cou", [NOMS_ICI[1]]);
    assert.doesNotThrow(() => situationDe(p));
  });

  it("ne nomme que des personnes restées à la table", () => {
    for (const choix of [
      ["Sydney", "Canberra", "Sydney", "Perth"],
      ["Canberra", "Sydney", "Canberra", "Canberra"],
      ["Sydney", "Canberra", "Sydney", "Sydney"],
    ]) {
      const s = situationDe(plan(choix, BONNE, ["medium", "certain"], `q-${choix.join("")}`, false, "cou", [NOMS_ICI[1]]));
      if (s) assert.ok(!s.qui.includes(NOMS_ICI[1]), `${JSON.stringify(choix)} : ${JSON.stringify(s)}`);
    }
  });
});

describe("les situations et le suspense en anglais", () => {
  const en = dictionnaire("en").multi.arene;
  const sit = (choix: (string | null)[], mises: Confidence[] = []) => situationDe(plan(choix, BONNE, mises), en)!;

  it("disent chaque situation dans la langue de qui regarde, sans un mot de français", () => {
    for (const s of [
      sit(["Canberra", "Sydney", "Sydney", "Perth"], ["low"]),
      sit(["Canberra", "Sydney", "Sydney", "Perth"], ["certain"]),
      sit(["Canberra", "Sydney", "Sydney", "Perth"], ["high"]),
      sit(["Sydney", "Sydney", "Perth", "Melbourne"], ["certain", "certain"]),
      sit(["Canberra", "Canberra", "Canberra"]),
      sit(["Canberra", "Canberra", "Sydney", "Canberra", "Perth"], ["medium", "medium", "certain", "medium", "low"]),
      sit(["Canberra", "Canberra", "Canberra", "Sydney"], ["medium", "medium", "medium", "high"]),
      sit(["Canberra", "Canberra", "Sydney", "Sydney", "Sydney"]),
    ]) {
      const texte = `${s.titre} ${s.detail}`;
      assert.doesNotMatch(texte, /\b(toute|trouvé|yeux|côté|personne|sur|et|sauf|hasard|réponse)\b|é|à|«/i, texte);
      assert.doesNotMatch(texte, /\b(he|she|his|her|him|their|them)\b/i, texte);
    }
  });

  it("pose son suspense en anglais", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Sydney"]);
    const s = suspenseDe(p, p.verdict - 300, en);
    assert.ok(s);
    assert.equal(s.texte, en.isolee);
    assert.notEqual(s.texte, dictionnaire("fr").multi.arene.isolee);
  });
});

describe("le suspense et l'affiche", () => {
  it("avant le verdict, le suspense ne dit que ce qui se voit : une figure seule face au groupe", () => {
    const p = plan(["Canberra", "Sydney", "Sydney", "Sydney"]);
    const s = suspenseDe(p, p.verdict - 300);
    assert.ok(s && /contre/.test(s.texte));
    assert.equal(suspenseDe(p, p.verdict + 10), null, "il s'efface au verdict");
    assert.equal(suspenseDe(p, p.finPose - 400), null, "pas avant que les figures ne soient posées");
  });

  it("l'affiche n'arrive qu'après le verdict, claque, puis s'éteint avant la course", () => {
    // pierre, les yeux fermés et à côté, quand la table a trouvé : il y a une affiche.
    const p = plan(["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Canberra", "Canberra", "Canberra"], BONNE, ["medium", "certain"], "q-arene", true);
    assert.ok(situationDe(p));
    assert.equal(afficheA(p, p.verdict).a, 0);
    const pleine = afficheA(p, p.verdict + 1_400);
    assert.equal(pleine.a, 1);
    assert.ok(afficheA(p, p.verdict + 650).s > pleine.s, "elle claque, plus grande en arrivant");
    assert.equal(afficheA(p, p.course!.depart).a, 0, "partie avant la course");
  });
});

describe("le reveal de l'Arène, revu le 1er décembre 2026", () => {
  it("se joue plus lentement que l'horloge partagée, et du même pas du début à la fin", () => {
    assert.ok(horlogeDeLArene(10_000) < 10_000, "plus lent");
    assert.ok(horlogeDeLArene(10_000) >= 5_000, "pas au ralenti pour autant");
    assert.equal(horlogeDeLArene(20_000), 2 * horlogeDeLArene(10_000), "le même tempo partout : les écrans restent d'accord");
  });

  it("sans autocollants, la frise ne leur garde plus de temps", () => {
    // Une seule voix juste contre la table : la question a ses vedettes.
    const q = question(["Canberra", "Sydney", "Sydney", "Perth", "Sydney"]);
    const joueurs = NOMS.slice(0, 5);
    const h = histoireDe(q, joueurs, []);
    assert.ok(h.vedettes.length > 0, "la question a bien des vedettes");
    const sans = histoireSansAutocollants(h);
    assert.deepEqual([sans.vedettes, sans.surEnonce, sans.troupeau], [[], null, null]);
    assert.ok(friseDe(sans, 5, "arene").fin < friseDe(h, 5, "arene").fin, "la frise raccourcit d'autant");
  });

  it("la médaille pend à la hanche, du côté de la salle : elle ne couvre plus la figure", () => {
    const p = plan(["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"], BONNE, [], "q-arene", true, "cou");
    const C = p.course!;
    for (const f of p.figures.filter((x) => x.anneau !== null)) {
      const t = C.debut + C.b.duree + 3_000;
      const pose = poseA(p, f, t);
      const m = medailleA(p, f, t)!;
      // Le haut de la figure — sa tête — reste dégagé : la médaille est plus bas que son centre, et de côté.
      assert.ok(m.y >= pose.y + 0.2 * 100 * pose.s, `${f.username} : sous le milieu de la figure`);
      assert.ok(Math.abs(m.x - pose.x) >= 0.35 * 100 * pose.s, `${f.username} : de côté`);
      assert.equal(Math.sign(m.x - pose.x), f.sens, `${f.username} : du côté de la salle`);
    }
    assert.ok(MEDAILLE_A_LA_HANCHE.x > 0);
  });

  it("la fête du verdict : rien avant lui, puis une onde et des confettis qui jaillissent, retombent et s'en vont", () => {
    const p = plan(["Canberra", "Sydney", "Canberra", "Perth"]);
    assert.equal(ondeA(p, p.verdict - 1), null, "pas d'onde avant le verdict : rien ne s'y devine");
    assert.ok(ondeA(p, p.verdict + 100)!.a > 0);
    for (let k = 0; k < CONFETTIS; k++) {
      assert.equal(confettiA(p, k, p.verdict - 1), null, `confetti ${k} avant le verdict`);
      const haut = confettiA(p, k, p.verdict + 450)!;
      const bas = confettiA(p, k, p.verdict + 1_600)!;
      assert.ok(haut.dy < 0, `confetti ${k} : il jaillit vers le haut`);
      assert.ok(bas.dy > haut.dy, `confetti ${k} : puis il retombe`);
      assert.equal(confettiA(p, k, p.verdict + 300 + VIE_D_UN_CONFETTI_MS), null, `confetti ${k} : il s'en va`);
      assert.deepEqual(confettiA(p, k, p.verdict + 700), confettiA(p, k, p.verdict + 700), "le même sur tous les écrans");
    }
  });

  it("« Bonne réponse » ne se pose ni sur une autre tuile ni sur les têtes de sa tuile", () => {
    for (const bonne of TUILES) {
      const p = plan(["Canberra", "Sydney", "Melbourne", "Perth", "Canberra", "Sydney"], bonne);
      const b = p.tuiles.find((x) => x.texte === bonne)!.base;
      const e = placeDeLEtiquette(p, bonne);
      // Les têtes des figures posées montent jusqu'au bord haut de la tuile : l'étiquette s'en tient loin.
      assert.ok(e.y <= b.y - b.h / 2 - 40 || e.y >= b.y + b.h / 2 + 20, `${bonne} : loin des têtes`);
      for (const x of p.tuiles.filter((x) => x.texte !== bonne))
        assert.ok(Math.abs(e.x - x.base.x) >= x.base.w / 2 + 60 || Math.abs(e.y - x.base.y) >= x.base.h / 2 + 12, `${bonne} : pas sur ${x.texte}`);
    }
  });

  it("le drapeau du temps se plante à côté de sa coureuse, pas sur sa tête", () => {
    const p = plan(["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"], BONNE, [], "q-arene", true, "cou");
    const C = p.course!;
    for (const f of p.figures.filter((x) => x.anneau !== null)) {
      const pose = poseA(p, f, C.debut + C.b.arrivees[f.username] + 50);
      const tete = { x: pose.x, y: pose.y - 30 * pose.s };
      const d = placeDuDrapeau(p, f);
      assert.ok(Math.hypot(d.x - tete.x, d.y - tete.y) >= 50 * pose.s + 20, `${f.username} : loin de sa tête`);
    }
  });

  // Tony, 9 décembre 2026 : « des éléments cachés sous d'autres ». La sonde du
  // banc a trouvé les drapeaux : plantés à 60 du dehors de leur anneau, ils
  // tombaient sur l'anneau voisin, où s'arrêtait une autre figure, et sur le
  // drapeau d'à côté quand deux temps se suivaient de près.
  it("un drapeau ne recouvre ni une figure arrêtée ni un autre drapeau, de 3 à 8", () => {
    const ROSE = ["Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Perth", "Canberra", "Sydney"];
    for (let n = 3; n <= 8; n++)
      for (let k = 0; k < 6; k++) {
        const p = plan(ROSE.slice(0, n), BONNE, [], `q-drapeaux-${k}`, true, "cou");
        const C = p.course!;
        const fin = C.debut + C.b.duree + 50;
        const coureuses = p.figures.filter((x) => x.anneau !== null);
        const drapeaux = coureuses.map((f) => ({ u: f.username, ...placeDuDrapeau(p, f) }));
        for (const d of drapeaux) {
          for (const f of p.figures) {
            const pose = poseA(p, f, fin);
            const corps = { x: pose.x, y: pose.y - 30 * pose.s, r: 42 * pose.s };
            // Le rectangle du drapeau (±48 × ±17) contre le cercle du corps.
            const dx = Math.max(Math.abs(corps.x - d.x) - 48, 0);
            const dy = Math.max(Math.abs(corps.y - d.y) - 17, 0);
            assert.ok(Math.hypot(dx, dy) >= corps.r, `${n} · ${k} : le drapeau de ${d.u} sur ${f.username}`);
          }
          for (const e of drapeaux)
            if (e !== d) assert.ok(Math.abs(e.x - d.x) >= 96 || Math.abs(e.y - d.y) >= 34, `${n} · ${k} : ${d.u} et ${e.u} se chevauchent`);
        }
      }
  });

  it("l'aura, à plusieurs bonnes réponses : seulement sur la plus rapide, quand elle passe sa ligne", () => {
    const p = plan(["Canberra", "Sydney", "Canberra", "Sydney", "Canberra", "Melbourne", "Canberra", "Sydney"], BONNE, [], "q-arene", true, "cou");
    const C = p.course!;
    const eclair = C.b.eclair!;
    assert.ok(eclair, "la table a un Éclair");
    for (const f of p.figures) {
      assert.equal(auraA(p, f, p.verdict + 1_000), 0, `${f.username} : rien au verdict, la course n'a rien dit`);
      const apres = auraA(p, f, C.debut + C.b.duree);
      assert.equal(apres, f.username === eclair ? 1 : 0, `${f.username} : seul l'Éclair rayonne`);
      assert.equal(auraA(p, f, p.fin), 0, `${f.username} : éteinte à la fin`);
    }
    const f = p.figures.find((x) => x.username === eclair)!;
    assert.equal(auraA(p, f, C.debut + C.b.arrivees[eclair] - 1), 0, "pas avant d'avoir passé sa ligne");
  });

  it("l'aura, à une seule bonne réponse : dès le verdict", () => {
    const p = plan(["Canberra", "Sydney", "Perth", "Sydney"]);
    const seule = p.figures.find((x) => x.juste)!;
    assert.equal(auraA(p, seule, p.verdict - 1), 0);
    assert.equal(auraA(p, seule, p.verdict + 1_000), 1);
    for (const f of p.figures.filter((x) => !x.juste)) assert.equal(auraA(p, f, p.verdict + 1_000), 0);
  });

});

describe("la confiance d'abord", () => {
  const q = question(["Canberra", "Sydney", "Perth", "Sydney"], BONNE, ["certain", "low", "unsure", "low"]);
  const joueurs = NOMS.slice(0, 4);

  it("forcée, elle révèle les confiances de la plus basse à la plus haute, la plus haute en dernier", () => {
    const p = preludeDeConfiance(q, joueurs, true)!;
    assert.deepEqual(p.ordre, ["pierre", "sami", "lea", "tony"]);
    const quand = p.ordre.map((u) => quandSaConfianceSeRevele(p, u)!);
    for (let k = 1; k < quand.length; k++) assert.ok(quand[k] > quand[k - 1], `${p.ordre[k]} après ${p.ordre[k - 1]}`);
    assert.ok(quand[3] - quand[2] > quand[2] - quand[1], "un temps de suspense avant la dernière");
  });

  it("interdite, ou sans assez de réponses, elle n'a pas lieu", () => {
    assert.equal(preludeDeConfiance(q, joueurs, false), null);
    assert.equal(preludeDeConfiance(question(["Canberra"], BONNE, ["certain"]), NOMS.slice(0, 1), true), null);
  });

  it("chaque bulle paraît à son tour, claque plus fort pour la dernière, et tout est effacé quand la question paraît", () => {
    const p = preludeDeConfiance(q, joueurs, true)!;
    for (const u of p.ordre) {
      const t = quandSaConfianceSeRevele(p, u)!;
      assert.equal(bulleDeConfianceA(p, u, t - 1), null, `${u} : pas avant son tour`);
      assert.ok(bulleDeConfianceA(p, u, t + 600)!.a === 1, `${u} : là après son tour`);
      assert.equal(bulleDeConfianceA(p, u, PRELUDE_DE_CONFIANCE_MS), null, `${u} : effacée à la fin du prélude`);
    }
    const derniere = p.ordre[3];
    const t = quandSaConfianceSeRevele(p, derniere)! + 600;
    assert.ok(bulleDeConfianceA(p, derniere, t)!.s > bulleDeConfianceA(p, p.ordre[0], t)!.s, "la dernière est plus grande");
    assert.ok(quandSaConfianceSeRevele(p, derniere)! + 600 < PRELUDE_DE_CONFIANCE_MS, "on a le temps de la voir");
  });

  it("la frise part d'autant plus tard : figures, verdict, course et fin", () => {
    const h = histoireSansAutocollants({ vedettes: [], surEnonce: null, troupeau: null });
    const sans = friseDe(h, 4, "arene", 3_000, 9_000);
    const avec = friseDe(h, 4, "arene", 3_000, 9_000 + PRELUDE_DE_CONFIANCE_MS, false, undefined, PRELUDE_DE_CONFIANCE_MS);
    assert.equal(avec.tuiles - sans.tuiles, PRELUDE_DE_CONFIANCE_MS);
    assert.equal(avec.fin - sans.fin, PRELUDE_DE_CONFIANCE_MS);
  });

  it("à la finale, l'annonce ne s'allonge pas : le prélude vient après elle", () => {
    const h = histoireSansAutocollants({ vedettes: [], surEnonce: null, troupeau: null });
    const sans = friseDe(h, 4, "arene", 3_000, 12_000, true);
    const avec = friseDe(h, 4, "arene", 3_000, 12_000 + PRELUDE_DE_CONFIANCE_MS, true, undefined, PRELUDE_DE_CONFIANCE_MS);
    assert.deepEqual(avec.annonce, sans.annonce);
  });
});

// Tony, 9 décembre 2026 : « des réponses ne s'affichent pas entièrement ».
// « Le gouffre Krubera-Voronja » finissait en « Le gouffre Krube… ».
describe("le texte d'une tuile", () => {
  it("une réponse courte garde sa taille, sur une ligne", () => {
    assert.deepEqual(texteDeLaTuile("Canberra"), { echelle: 1, lignes: 1 });
  });

  it("une réponse un peu longue rétrécit, sur une ligne, sans descendre trop bas", () => {
    const m = texteDeLaTuile("Le gouffre Veryovkina");
    assert.equal(m.lignes, 1);
    assert.ok(m.echelle < 1 && m.echelle >= ECHELLE_MINIMALE_D_UNE_LIGNE);
  });

  it("une réponse longue passe sur deux lignes, chacune tient dans la tuile", () => {
    for (const r of ["Le gouffre Krubera-Voronja", "Le gouffre Lamprechtsofen-Vogelschacht", "La première cavité naturelle explorée au-delà"]) {
      const m = texteDeLaTuile(r);
      assert.equal(m.lignes, 2, r);
      assert.ok(m.echelle >= ECHELLE_MINIMALE_DE_DEUX_LIGNES, `${r} : lisible (${m.echelle})`);
      // Ce qu'il faut de largeur, coupé en deux au mieux, à l'échelle retenue : jamais plus que la tuile.
      assert.ok((largeurDuTexte(r) * m.echelle) / 2 <= LARGEUR_DU_TEXTE_DE_TUILE * 1.15, `${r} tient`);
    }
  });
});
