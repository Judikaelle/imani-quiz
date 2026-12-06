import assert from "node:assert/strict";
import test, { describe, it } from "node:test";
import {
  facteurDeTempo,
  MUSIC_VOLUME_EVENT,
  readFxVolume,
  readMasquerEmotes,
  readMusicVolume,
  readEnonceEntier,
  readPolice,
  readRevealAuto,
  readRevealMultiAuto,
  readRythmeSolo,
  readTempo,
  SETTINGS_DEFAULTS,
  TEMPOS,
  writeMasquerEmotes,
  writeMusicVolume,
  writeEnonceEntier,
  writePolice,
  writeRevealAuto,
  writeRevealMultiAuto,
  writeRythmeSolo,
  writeTempo,
} from "./settings";

const store = new Map<string, string>();
const ecoutes: string[] = [];
(globalThis as { window?: unknown }).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  },
  dispatchEvent: (e: { type: string }) => {
    ecoutes.push(e.type);
    return true;
  },
};
(globalThis as { Event?: unknown }).Event ??= class {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

test("un volume jamais réglé prend sa valeur par défaut", () => {
  store.clear();
  assert.equal(readMusicVolume(), SETTINGS_DEFAULTS.musicVolume);
  assert.equal(readFxVolume(), SETTINGS_DEFAULTS.fxVolume);
});

test("zéro est une position de curseur comme une autre", () => {
  // La lecture rejetait zéro : le son remontait à fond au rechargement chez
  // qui l'avait coupé, exactement l'inverse de ce qui avait été demandé.
  writeMusicVolume(0);
  assert.equal(readMusicVolume(), 0);
});

test("une valeur illisible ou hors bornes retombe sur la valeur par défaut", () => {
  for (const brut of ["", "   ", "beaucoup", "1.5", "-0.2"]) {
    store.set("duel-music-volume-full", brut);
    assert.equal(readMusicVolume(), SETTINGS_DEFAULTS.musicVolume, brut);
  }
});

test("régler la musique prévient le lecteur en cours", () => {
  // Sans cet avertissement, bouger le curseur depuis les Options ne s'entendait
  // qu'au duel suivant : la musique de menu joue dans la même mise en page.
  ecoutes.length = 0;
  writeMusicVolume(0.4);
  assert.deepEqual(ecoutes, [MUSIC_VOLUME_EVENT]);
});

describe("le rythme du projecteur", () => {
  it("laisse le déroulé intact au réglage normal", () => {
    assert.equal(facteurDeTempo("normal"), 1);
  });

  it("allonge pour le rythme posé, raccourcit pour le rapide", () => {
    assert.ok(facteurDeTempo("pose") > 1, "« posé » doit allonger les temps");
    assert.ok(facteurDeTempo("rapide") < 1, "« rapide » doit les raccourcir");
  });

  it("retombe sur 1 pour un réglage inconnu", () => {
    // La valeur vient de localStorage : elle peut avoir été écrite par une
    // version d'avant, ou à la main. Un facteur nul figerait le projecteur.
    // @ts-expect-error — exactement ce qu'une clé périmée peut contenir
    assert.equal(facteurDeTempo("turbo"), 1);
  });

  it("ne propose que des facteurs qui font avancer le temps", () => {
    for (const t of TEMPOS) assert.ok(t.facteur > 0, `${t.id} : facteur ${t.facteur}`);
  });

  it("retient le réglage écrit, et retombe sur « normal » sans lui", () => {
    store.clear();
    assert.equal(readTempo(), "normal");
    writeTempo("rapide");
    assert.equal(readTempo(), "rapide");
    store.set("duel-tempo", "turbo");
    assert.equal(readTempo(), "normal", "une valeur inconnue ne doit pas passer");
  });
});

describe("l'enchaînement automatique du projecteur du Multijoueur", () => {
  it("est allumé par défaut : il l'a toujours été, le bouton sert à le couper", () => {
    store.delete("multi-reveal-auto");
    assert.equal(readRevealMultiAuto(), true);
  });

  it("retient qu'on l'a coupé, puis rallumé", () => {
    writeRevealMultiAuto(false);
    assert.equal(readRevealMultiAuto(), false);
    writeRevealMultiAuto(true);
    assert.equal(readRevealMultiAuto(), true);
  });
});

describe("l'enchaînement automatique du projecteur", () => {
  it("est refusé par défaut, et retenu une fois choisi", () => {
    // Retenu d'une partie à l'autre : le redemander à chaque duel serait
    // exactement le clic qu'on cherche à supprimer.
    assert.equal(readRevealAuto(), SETTINGS_DEFAULTS.revealAuto);
    writeRevealAuto(true);
    assert.equal(readRevealAuto(), true);
    writeRevealAuto(false);
    assert.equal(readRevealAuto(), false);
  });
});

describe("masquer les emotes des autres", () => {
  it("est éteint par défaut, et retenu une fois choisi", () => {
    store.clear();
    // Une protection qu'on choisit : sans elle, la salle réagit comme avant.
    assert.equal(readMasquerEmotes(), false);
    writeMasquerEmotes(true);
    assert.equal(readMasquerEmotes(), true);
    writeMasquerEmotes(false);
    assert.equal(readMasquerEmotes(), false);
  });
});

describe("la police lisible", () => {
  it("est celle d'origine par défaut, retenue une fois choisie, puis rendue", () => {
    store.clear();
    assert.equal(readPolice(), "origine");
    writePolice("lisible");
    assert.equal(store.get("duel-police"), "lisible");
    assert.equal(readPolice(), "lisible");
    writePolice("luciole");
    assert.equal(readPolice(), "luciole");
    writePolice("origine");
    assert.equal(readPolice(), "origine");
  });

  it("ignore une valeur inconnue", () => {
    store.clear();
    store.set("duel-police", "1");
    assert.equal(readPolice(), "origine");
  });
});

test("un rythme jamais réglé n'est pas « sans limite »", () => {
  // Zéro seconde veut dire « sans limite » ; un stockage vide se lisait
  // Number(null), soit zéro — toute première séance serait partie sans chrono.
  store.clear();
  assert.equal(readRythmeSolo().tempsDeReponse, 15);
  writeRythmeSolo({ tempsDeReponse: 0, lecture: 100 });
  assert.equal(readRythmeSolo().tempsDeReponse, 0);
});

test("l'énoncé s'écrit par défaut, et paraît entier une fois demandé", () => {
  store.clear();
  assert.equal(readEnonceEntier(), false);
  writeEnonceEntier(true);
  assert.equal(readEnonceEntier(), true);
  writeEnonceEntier(false);
  assert.equal(readEnonceEntier(), false);
});
