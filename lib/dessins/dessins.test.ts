import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { enonceNormalise, LOTS, LOTS_DE_LA_MAQUETTE, QUESTIONS_DESSINEES, questionDessineeDe, TOUS_LES_DESSINS, vieDe, vieDeTexteDe } from "@/lib/dessins/catalogue";
import { DESSINS } from "@/lib/dessins/dessins";
import { cleDe, DESSIN_DE_LA_QUESTION, dessinDe, dureeDuDessin, plancheDe } from "@/lib/dessins/par-question";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { HAUTEUR, LARGEUR } from "@/lib/dessins/planche";
import { DEMO_QUESTIONS } from "@/lib/duel/demo-questions";
import { readFileSync } from "node:fs";
import { questionsPourHyphe } from "@/lib/dessins/pour-hyphe";
import { INFO_MAX_CARACTERES, motDeLaFin } from "@/lib/multi/trappe";

const NOMS = Object.keys(TOUS_LES_DESSINS);
/** Les dessins des lots (lib/dessins/lots/) : les cent de la maquette, puis ceux du corpus. */
const NOMS_DES_LOTS = LOTS.flatMap((l) => Object.keys(l.DESSINS));

describe("les dessins du mot de la fin", () => {
  it("sont tous là : les dix-sept de démo, les cent de la maquette et ceux du corpus, sans nom en double", () => {
    assert.equal(Object.keys(DESSINS).length, 17);
    assert.equal(LOTS_DE_LA_MAQUETTE.flatMap((l) => Object.keys(l.DESSINS)).length, 100);
    assert.ok(NOMS_DES_LOTS.length > 100);
    assert.equal(new Set(NOMS_DES_LOTS).size, NOMS_DES_LOTS.length);
    for (const nom of NOMS_DES_LOTS) assert.ok(!Object.hasOwn(DESSINS, nom), `« ${nom} » est aussi un dessin de démo`);
  });

  it("se sèment à l'identique d'un écran à l'autre", () => {
    for (const nom of NOMS) {
      const a = plancheDe(nom);
      const b = plancheDe(nom);
      assert.deepEqual(a.points, b.points, nom);
      assert.equal(a.fin, b.fin, nom);
    }
  });

  it("révèlent au moins un élément important, chacun avec son son", () => {
    for (const nom of NOMS) {
      const { etapes, points, textes } = plancheDe(nom);
      assert.ok(etapes.length > 1, `${nom} : aucun élément ne se révèle`);
      for (const e of etapes.slice(1)) assert.ok(e.son, `${nom} : un élément muet`);
      for (let k = 1; k < etapes.length; k++) assert.ok(points.some((p) => p.e === k) || textes.some((t) => t.e === k), `${nom} : l'élément ${k} est vide`);
    }
  });

  /*
   * Le carillon, c'est la réponse, ou le chiffre clé : il sonne en dernier.
   * La règle de la maquette « Le truc qui reste », pour ses cent dessins.
   */
  it("finissent sur le carillon, pour ceux des lots", () => {
    for (const nom of NOMS_DES_LOTS) assert.equal(plancheDe(nom).etapes.at(-1)!.son, "carillon", nom);
  });

  it("tiennent dans leur cadre", () => {
    for (const nom of NOMS) {
      const { points } = plancheDe(nom);
      // Un soleil qui déborde de quelques points est voulu ; un dessin qui sort, non.
      const dehors = points.filter((p) => p.x < 0 || p.x > LARGEUR || p.y < 0 || p.y > HAUTEUR).length;
      assert.ok(dehors <= points.length * 0.02, `${nom} : ${dehors} points hors du cadre`);
    }
  });

  /*
   * La bulle doit encore laisser lire l'astuce après le dessin, dans les
   * 14,4 s du mot : un dessin qui compte plus loin se révèle plus vite
   * (`minuter`), mais un dessin ajouté doit rester sous cette borne.
   */
  it("se révèlent en moins de quatre secondes et demie", () => {
    for (const nom of NOMS) assert.ok(dureeDuDessin(nom) <= 4_500, `${nom} : ${dureeDuDessin(nom)} ms`);
  });

  /*
   * Un dessin se calcule dans le navigateur du joueur (lib/dessins/toile.ts),
   * au moment où la bulle s'ouvre : tant qu'il calcule, la page est figée.
   * Les cartes du 27 novembre 2026 semaient leurs côtes sur toute la toile
   * avec un polygone de cent sommets — deux secondes pour l'une, bien plus
   * sur un téléphone — et le drapeau chinois en prenait trois à froid.
   * Mesuré ici sur un poste de bureau : une borne large, et une seconde
   * mesure avant de conclure, pour qu'un ramasse-miettes ne fasse pas échouer
   * la poussée à lui seul.
   */
  it("se calculent en moins de 400 ms", () => {
    const BORNE = 400;
    const mesure = (nom: string) => {
      const t0 = performance.now();
      plancheDe(nom);
      return performance.now() - t0;
    };
    const lents = NOMS.map((nom) => [nom, mesure(nom)] as const)
      .filter(([, ms]) => ms > BORNE)
      .map(([nom]) => [nom, mesure(nom)] as const)
      .filter(([, ms]) => ms > BORNE)
      .map(([nom, ms]) => `${nom} : ${Math.round(ms)} ms`);
    assert.deepEqual(lents, []);
  });
});

describe("ce qui fait vivre un dessin posé", () => {
  const INSTANTS = [0.4, 1.7, 3.9];

  it("rend des écarts finis et mesurés, pour chaque point de chaque dessin", () => {
    for (const nom of NOMS) {
      const { points, textes } = plancheDe(nom);
      const vie = vieDe(nom);
      for (let i = 0; i < points.length; i += Math.max(1, Math.floor(points.length / 150))) {
        for (const t of INSTANTS) {
          const r = vie(points[i], i, t);
          assert.equal(r.length, 4, nom);
          assert.ok(r.every(Number.isFinite), `${nom} : ${r}`);
          assert.ok(r[2] > 0.1 && r[2] < 4, `${nom} : échelle ${r[2]}`);
        }
      }
      const vt = vieDeTexteDe(nom);
      if (vt) for (const tx of textes) assert.ok(vt(tx, 1.3).every((v) => v === undefined || Number.isFinite(v)), `${nom} : « ${tx.s} »`);
    }
  });

  it("bouge vraiment, pour chacun des dessins des lots", () => {
    for (const nom of NOMS_DES_LOTS) {
      const { points, textes } = plancheDe(nom);
      const vie = vieDe(nom);
      const bouge =
        points.some((p, i) => INSTANTS.some((t) => vie(p, i, t).some((v, k) => v !== (k < 2 ? 0 : 1)))) ||
        textes.some((tx) => (vieDeTexteDe(nom)?.(tx, 1.3) ?? [0, 0, 1, 1]).some((v, k) => (v ?? 0) !== (k === 2 || k === 3 ? 1 : 0)));
      assert.ok(bouge, `${nom} ne bouge pas`);
    }
  });

  /*
   * Deux voisins d'un même élément bougent ensemble : un écart qui dépend du
   * rang du point, et non de sa place, disperse l'élément en nuage.
   */
  it("ne disperse pas les points d'un même élément", () => {
    for (const nom of NOMS_DES_LOTS) {
      const { points } = plancheDe(nom);
      const vie = vieDe(nom);
      let paires = 0;
      let desunies = 0;
      for (let i = 0; i < points.length; i += Math.max(1, Math.floor(points.length / 120))) {
        const p = points[i];
        let j = -1;
        let m = 9;
        for (let k = 0; k < points.length; k++) {
          if (k === i || points[k].e !== p.e) continue;
          const d = (points[k].x - p.x) ** 2 + (points[k].y - p.y) ** 2;
          if (d < m) {
            m = d;
            j = k;
          }
        }
        if (j < 0) continue;
        const [a, b] = [vie(p, i, 1.7), vie(points[j], j, 1.7)];
        const amp = Math.max(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1]));
        if (amp < 0.6) continue;
        paires++;
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.6 * amp) desunies++;
      }
      assert.ok(paires < 10 || desunies <= 0.3 * paires, `${nom} : ${desunies} voisins sur ${paires} partent chacun de leur côté`);
    }
  });
});

describe("les cent questions écrites pour leur dessin", () => {
  it("ont quatre choix, dont la bonne réponse, et une info de deux phrases au plus qui tient dans la bulle", () => {
    assert.equal(QUESTIONS_DESSINEES.length, 100);
    for (const q of QUESTIONS_DESSINEES) {
      assert.equal(q.choix.length, 4, q.question);
      assert.equal(new Set(q.choix).size, 4, q.question);
      assert.ok(q.choix.includes(q.bonne), `${q.question} : « ${q.bonne} » n'est pas dans les choix`);
      assert.ok(q.question.trim().endsWith("?"), q.question);
      assert.ok(q.info.length <= INFO_MAX_CARACTERES, `${q.question} : l'info fait ${q.info.length} caractères`);
      const phrases = q.info.match(/[.!?…](?=\s+[A-ZÀ-ÖØ-Ý«0-9]|\s*$)/g) ?? [];
      assert.ok(phrases.length <= 2, `${q.question} : ${phrases.length} phrases`);
      assert.equal(q.phrase.match(/\[[^\]]+\]/g)?.length, 1, `${q.question} : l'astuce doit avoir un seul [crochet]`);
    }
  });

  it("ont chacune un énoncé à elle, et un dessin qui existe", () => {
    const enonces = QUESTIONS_DESSINEES.map((q) => enonceNormalise(q.question));
    assert.equal(new Set(enonces).size, enonces.length);
    for (const q of QUESTIONS_DESSINEES) assert.ok(Object.hasOwn(TOUS_LES_DESSINS, q.dessin), `${q.question} : pas de dessin « ${q.dessin} »`);
  });

  it("ne reprennent aucune question du lot de démo", () => {
    for (const q of DEMO_QUESTIONS) assert.equal(questionDessineeDe(q.question), null, q.question);
  });

  /*
   * Elles ne sont pas encore dans la base de Hyphe : c'est par l'énoncé que le
   * dessin les retrouvera. Une apostrophe courbe, une espace insécable avant
   * « ? », une majuscule ne doivent pas les séparer.
   */
  it("retrouvent leur dessin par leur énoncé, même écrit un peu autrement", () => {
    for (const q of QUESTIONS_DESSINEES) assert.equal(dessinDe("hyphe-inconnu", q.question), q.dessin, q.question);
    assert.equal(dessinDe("hyphe-inconnu", "COMBIEN de pattes a une araignée ?"), "araignee");
    assert.equal(dessinDe("hyphe-inconnu", "Quelle est la capitale de la Turquie ?"), "ankara");
    assert.equal(dessinDe("hyphe-inconnu", "D’où vient le kiwi, à l’origine ?"), "kiwi");
    assert.equal(dessinDe("hyphe-inconnu", "Une question qui n'a pas de dessin ?"), null);
    assert.equal(dessinDe("hyphe-inconnu", null), null);
  });

  it("donnent à l'étiquette la clé de leur astuce", () => {
    assert.deepEqual(cleDe("hyphe-inconnu", "Combien de côtés a un panneau STOP ?"), ["OCTO", "8"]);
    assert.deepEqual(cleDe("demo-2"), ["HEXA", "6"]);
    assert.equal(cleDe("demo-3"), null);
  });
});

describe("quelle question de démo montre quel dessin", () => {
  const demo = new Map(DEMO_QUESTIONS.map((q) => [q.id, q]));

  it("chaque question de la table existe, et dit quelque chose — sinon son dessin ne se montrerait jamais", () => {
    for (const [id, nom] of Object.entries(DESSIN_DE_LA_QUESTION)) {
      assert.ok(Object.hasOwn(DESSINS, nom), `${id} : le dessin « ${nom} » n'existe pas`);
      const q = demo.get(id);
      if (!q) continue; // une question de Hyphe : sa base n'est pas ici
      assert.ok(motDeLaFin(q), `${id} : ni information ni astuce, le dessin « ${nom} » ne se verra pas`);
    }
  });

  it("une question absente de la table n'a pas de dessin", () => {
    assert.equal(dessinDe("demo-3"), null);
    assert.equal(dessinDe("constructor"), null);
    assert.equal(dessinDe("demo-25"), "barometre");
  });
});

describe("quelle question du corpus montre quel dessin", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  it("nomme des dessins qui existent, par des identifiants de la base", () => {
    for (const [id, nom] of Object.entries(DESSIN_DU_CORPUS)) {
      assert.match(id, UUID, `« ${id} » n'est pas un identifiant de la base de questions`);
      assert.ok(Object.hasOwn(TOUS_LES_DESSINS, nom), `${id} : le dessin « ${nom} » n'existe pas`);
      assert.ok(!Object.hasOwn(DESSIN_DE_LA_QUESTION, id), `${id} est aussi dans la table de démo`);
    }
  });

  /*
   * Un dessin de la maquette se retrouve par l'énoncé de SA question ; une
   * question du corpus en a un autre, et ne le trouverait jamais sans la table.
   */
  it("donne son dessin à une question du corpus, par son identifiant", () => {
    const [id, nom] = Object.entries(DESSIN_DU_CORPUS)[0];
    assert.equal(dessinDe(id, "Un énoncé que la maquette ne connaît pas ?"), nom);
    assert.equal(dessinDe("00000000-0000-4000-8000-000000000000", "Un énoncé que la maquette ne connaît pas ?"), null);
  });
});

describe("le fichier des questions pour Hyphe", () => {
  /*
   * Pierre importe ce fichier dans la base de Hyphe : il doit dire ce que le
   * catalogue dit, une question retouchée ici sans lui ne l'atteindrait pas.
   * Le refaire : npx tsx lib/dessins/pour-hyphe.ts > lib/dessins/questions-pour-hyphe.json
   */
  it("est à jour avec le catalogue", () => {
    assert.deepEqual(JSON.parse(readFileSync("lib/dessins/questions-pour-hyphe.json", "utf8")), questionsPourHyphe());
  });

  it("garde l'astuce lisible sans ses crochets, et le crochet à part", () => {
    for (const q of questionsPourHyphe()) {
      assert.ok(!/[[\]]/.test(q.mnemonic), q.question);
      assert.ok(q.crochet && q.mnemonic.includes(q.crochet), q.question);
    }
  });
});
