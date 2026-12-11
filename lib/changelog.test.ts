import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CHANGELOG, groupByKind, KIND_LABEL, KIND_TONE, LIEUX, VERSION } from "./changelog";

describe("le journal des nouveautés", () => {
  it("n'est pas vide", () => {
    assert.ok(CHANGELOG.length > 0);
  });

  it("porte des dates ISO valides", () => {
    for (const r of CHANGELOG) {
      assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/, `date mal formée : ${r.date}`);
      assert.ok(!Number.isNaN(Date.parse(`${r.date}T12:00:00Z`)), `date impossible : ${r.date}`);
    }
  });

  it("va de la plus récente à la plus ancienne", () => {
    // L'affichage ne trie pas : il rend le tableau tel quel, et une entrée
    // ajoutée à la fin passerait donc inaperçue en bas de page.
    //
    // Les dates NE DÉCROISSENT PAS STRICTEMENT : deux livraisons peuvent
    // partager un jour. C'est la version qui porte l'ordre total, vérifié
    // juste en dessous — voir « les versions ».
    for (let i = 1; i < CHANGELOG.length; i++) {
      assert.ok(
        CHANGELOG[i - 1].date >= CHANGELOG[i].date,
        `${CHANGELOG[i - 1].version} (${CHANGELOG[i - 1].date}) devrait être au moins aussi récente que ${CHANGELOG[i].version} (${CHANGELOG[i].date})`,
      );
    }
  });

  it("ne porte pas deux fois le même titre", () => {
    assert.equal(new Set(CHANGELOG.map((r) => r.title)).size, CHANGELOG.length, "deux titres identiques");
  });

  it("chaque livraison a un numéro qui n'appartient qu'à elle", () => {
    // Load-bearing : la version est la CLÉ DE RENDU de l'écran Nouveautés.
    // C'était la date, et c'est ce qui interdisait deux livraisons le même
    // jour — une contrainte que rien n'avait décidée, et que deux personnes à
    // deux fuseaux d'écart finissaient par heurter : un soir de Rennes est
    // déjà le lendemain en Géorgie.
    const versions = CHANGELOG.map((r) => r.version);
    assert.equal(new Set(versions).size, versions.length, "deux livraisons portent le même numéro");
  });

  it("ne contient que des natures connues, et rien de vide", () => {
    for (const r of CHANGELOG) {
      assert.ok(r.title.trim().length > 0, `livraison sans titre : ${r.date}`);
      assert.ok(r.entries.length > 0, `livraison sans entrée : ${r.date}`);
      for (const e of r.entries) {
        assert.ok(e.kind in KIND_LABEL, `nature inconnue : ${e.kind}`);
        assert.ok(e.kind in KIND_TONE, `nature sans couleur : ${e.kind}`);
        assert.ok(e.text.trim().length > 12, `entrée trop courte pour dire quelque chose : « ${e.text} »`);
      }
    }
  });

  it("dit une heure lisible, ou rien", () => {
    // Facultative à dessein : les livraisons écrites en lot n'ont pas d'heure,
    // et en inventer une ferait dire au journal quelque chose de faux. Mais
    // celle qui est écrite doit être une vraie heure.
    for (const r of CHANGELOG) {
      if (r.heure === undefined) continue;
      assert.match(r.heure, /^([01]\d|2[0-3]):[0-5]\d$/, `${r.version} : heure « ${r.heure} » mal formée`);
    }
  });

  it("chaque pousseur a un lieu, et le lieu donne son fuseau à l'heure", () => {
    // Une heure sans lieu ne dit rien : Rennes et la Géorgie sont à deux
    // heures d'écart, et « 00 h 15 » ne raconte pas la même soirée.
    for (const r of CHANGELOG) {
      assert.ok(LIEUX[r.pousseur], `${r.version} : ${r.pousseur} n'a pas de lieu`);
    }
  });

  it("n'énumère pas deux fois le même changement", () => {
    const tous = CHANGELOG.flatMap((r) => r.entries.map((e) => e.text));
    assert.equal(new Set(tous).size, tous.length, "un changement figure en double");
  });
});

describe("les versions", () => {
  it("chaque livraison en porte une, en trois nombres", () => {
    for (const r of CHANGELOG) {
      assert.match(r.version, /^\d+\.\d{1,2}\.\d{1,2}$/, `${r.date} : version « ${r.version} » mal formée`);
    }
  });

  it("elles décroissent en descendant le journal", () => {
    // Le journal se lit de la plus récente à la plus ancienne : une version
    // qui remonterait signalerait une livraison insérée au mauvais endroit.
    const rang = (v: string) => {
      const [maj, min, corr] = v.split(".").map(Number);
      return maj * 10_000 + min * 100 + corr;
    };
    for (let i = 1; i < CHANGELOG.length; i++) {
      assert.ok(
        rang(CHANGELOG[i - 1].version) > rang(CHANGELOG[i].version),
        `${CHANGELOG[i - 1].version} devrait être postérieure à ${CHANGELOG[i].version}`,
      );
    }
  });

  it("le premier nombre ne bouge que par décision", () => {
    // 1 depuis l'ouverture au public (décision de Pierre, 11 décembre 2026).
    // La v2 se décidera aussi : l'atteindre au fil des livraisons viderait le repère.
    const [majeure] = VERSION.split(".");
    assert.equal(majeure, "1", "la v2 se décide, elle ne s'atteint pas par incréments");
    // Et le pas reste petit : d'une livraison à l'autre d'une même majeure,
    // jamais plus de trois crans du deuxième nombre.
    for (let i = 1; i < CHANGELOG.length; i++) {
      const [majR, recent] = CHANGELOG[i - 1].version.split(".").map(Number);
      const [majA, ancien] = CHANGELOG[i].version.split(".").map(Number);
      if (majR !== majA) continue;
      assert.ok(recent - ancien <= 3, `${CHANGELOG[i].version} → ${CHANGELOG[i - 1].version} : saut trop large`);
    }
  });

  it("la version du paquet suit celle du journal", () => {
    // Deux chiffres qui se contredisent valent moins qu'un seul.
    const paquet = JSON.parse(readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"));
    assert.equal(paquet.version, VERSION, "package.json et le journal annoncent des versions différentes");
  });
});

describe("le regroupement par nature", () => {
  it("range le neuf, puis le modifié, puis le corrigé", () => {
    const groupes = groupByKind([
      { kind: "correctif", text: "c1" },
      { kind: "ajout", text: "a1" },
      { kind: "changement", text: "m1" },
      { kind: "correctif", text: "c2" },
    ]);
    assert.deepEqual(
      groupes.map((g) => g.kind),
      ["ajout", "changement", "correctif"],
    );
    // L'ordre d'écriture est conservé à l'intérieur d'un groupe : c'est celui
    // du travail, et il raconte quelque chose.
    assert.deepEqual(groupes[2].entries.map((e) => e.text), ["c1", "c2"]);
  });

  it("ne fabrique pas de groupe vide", () => {
    const groupes = groupByKind([{ kind: "ajout", text: "a" }]);
    assert.equal(groupes.length, 1);
    assert.equal(groupes[0].kind, "ajout");
  });

  it("chaque livraison se regroupe sans perdre une entrée", () => {
    for (const r of CHANGELOG) {
      const total = groupByKind(r.entries).reduce((n, g) => n + g.entries.length, 0);
      assert.equal(total, r.entries.length, `${r.version} : ${r.entries.length - total} entrée(s) perdue(s)`);
    }
  });
});

describe("les dates", () => {
  it("aucune livraison n'est datée du futur", () => {
    // Une entrée écrite aujourd'hui va dans une livraison d'aujourd'hui : la
    // ranger dans la dernière en date antidate le travail, et le journal cesse
    // de dire quand les choses ont changé.
    //
    // Un jour de marge, et il est nécessaire : les dates sont écrites dans le
    // fuseau de qui rédige, l'intégration continue tourne en UTC. Une
    // livraison datée d'un soir à UTC+4 est déjà « demain » pour elle.
    const demain = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
    for (const r of CHANGELOG) {
      assert.ok(r.date <= demain, `${r.version} est datée du ${r.date}, trop loin dans le futur`);
    }
  });

  it("une version plus haute n'est jamais plus ancienne", () => {
    // « Jamais plus ancienne » et non « toujours plus récente » : deux
    // livraisons d'un même jour sont permises, une livraison qui remonterait
    // le temps ne l'est pas.
    for (let i = 1; i < CHANGELOG.length; i++) {
      assert.ok(
        CHANGELOG[i - 1].date >= CHANGELOG[i].date,
        `${CHANGELOG[i - 1].version} (${CHANGELOG[i - 1].date}) ne peut pas précéder ${CHANGELOG[i].version} (${CHANGELOG[i].date})`,
      );
    }
  });

  it("deux livraisons du même jour disent toutes deux leur heure", () => {
    // L'heure est facultative en général — les plus anciennes n'en ont pas.
    // Mais le jour où deux livraisons le partagent, elle devient le seul
    // moyen de les distinguer pour nous deux. L'écran des joueurs ne l'affiche
    // plus depuis le 10 décembre 2026 ; le fichier la garde.
    const parJour = new Map<string, typeof CHANGELOG>();
    for (const r of CHANGELOG) parJour.set(r.date, [...(parJour.get(r.date) ?? []), r]);
    for (const [jour, livraisons] of parJour) {
      if (livraisons.length < 2) continue;
      for (const r of livraisons) {
        assert.ok(r.heure, `${jour} porte ${livraisons.length} livraisons : ${r.version} doit dire son heure`);
      }
    }
  });
});

describe("le journal en anglais", () => {
  // L'écran Nouveautés parle la langue de la partie (décision de Pierre, 11 décembre 2026) :
  // une entrée que les joueurs lisent sans son anglais s'afficherait en français sous une interface anglaise.
  it("traduit chaque entrée que les joueurs lisent, et le titre de sa livraison", () => {
    for (const r of CHANGELOG) {
      const visibles = r.entries.filter((e) => !e.coulisses);
      if (visibles.length === 0) continue;
      assert.ok(r.titleEn?.trim(), `${r.version} : titre anglais manquant (titleEn)`);
      for (const e of visibles) {
        const en = e.en ?? "";
        assert.ok(en.trim(), `${r.version} : entrée sans anglais (en) — « ${e.text.slice(0, 60)} »`);
        if (e.text.includes("**")) assert.ok(en.includes("**"), `${r.version} : l'anglais garde le gras du français`);
        assert.doesNotMatch(en, /&nbsp;|[«»]/, `${r.version} : typographie française restée dans l'anglais`);
      }
    }
  });
});
