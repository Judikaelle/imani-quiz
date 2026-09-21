import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  remDEnonce,
  styleDeBonneReponse,
  tailleDeCapsule,
  tailleDeProposition,
  tailleDEnonce,
  taillePour,
} from "@/lib/quiz/typo";

const long = (n: number) => "a".repeat(n);

describe("la taille selon la longueur", () => {
  it("prend le premier palier qui suffit", () => {
    const paliers = [
      [5, "grand"],
      [10, "moyen"],
    ] as const;
    assert.equal(taillePour("abc", paliers, "petit"), "grand");
    assert.equal(taillePour(long(7), paliers, "petit"), "moyen");
    assert.equal(taillePour(long(40), paliers, "petit"), "petit");
  });

  it("ignore les espaces autour", () => {
    assert.equal(taillePour("  abc  ", [[3, "grand"]] as const, "petit"), "grand");
  });
});

describe("les échelles du jeu", () => {
  it("rapetisse à mesure que le texte s'allonge, sans jamais grandir", () => {
    // La propriété qui compte : une réponse plus longue ne doit jamais
    // s'afficher plus gros qu'une plus courte.
    for (const echelle of [tailleDeCapsule, tailleDEnonce, tailleDeProposition]) {
      const vues: string[] = [];
      for (let n = 1; n < 300; n += 7) {
        const classe = echelle(long(n));
        if (vues.at(-1) !== classe) vues.push(classe);
      }
      assert.equal(new Set(vues).size, vues.length, `${echelle.name} revient sur une taille déjà quittée`);
      assert.ok(vues.length > 1, `${echelle.name} ne s'adapte jamais`);
    }
  });

  it("garde la police d'affichage aux réponses courtes, et la lâche aux longues", () => {
    // Ses lettres sont deux fois plus larges qu'une romaine : une définition
    // complète y devient un mur avant même d'être trop grande.
    assert.match(styleDeBonneReponse("1896"), /candy-title/);
    assert.doesNotMatch(styleDeBonneReponse(long(120)), /candy-title/);
  });

  it("donne toujours une taille, même sur du vide", () => {
    for (const echelle of [tailleDeCapsule, tailleDEnonce, tailleDeProposition, styleDeBonneReponse]) {
      assert.match(echelle(""), /text-/, echelle.name);
    }
  });
});

describe("l'énoncé au projecteur", () => {
  it("rapetisse quand la question s'allonge, au lieu d'être coupée", () => {
    // Le projecteur portait un `line-clamp-3` : au-delà de trois lignes, la
    // question était tronquée avec des points de suspension. On rejouait donc
    // une question dont on ne pouvait pas lire la fin.
    const courte = remDEnonce("Capitale de l'Australie ?");
    const moyenne = remDEnonce("x".repeat(120));
    const longue = remDEnonce("x".repeat(200));
    const fleuve = remDEnonce("x".repeat(400));
    assert.ok(courte > moyenne && moyenne > longue && longue > fleuve, "la taille doit décroître");
    assert.ok(fleuve >= 1, "mais rester lisible");
  });

  it("ne change rien aux énoncés moyens", () => {
    // 1,5 rem est la valeur qu'ils avaient : le rendu courant ne bouge pas.
    assert.equal(remDEnonce("x".repeat(100)), 1.5);
  });

  it("compte les caractères utiles, pas les espaces autour", () => {
    assert.equal(remDEnonce(`   ${"x".repeat(60)}   `), remDEnonce("x".repeat(60)));
  });
});
