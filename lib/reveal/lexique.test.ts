import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  BORNES_DE_LAPPARENCE,
  BORNES_DU_RYTHME,
  MOT_DE_LANIMATION,
  MOT_DE_LAPPARENCE,
  MOT_DU_PLACEMENT,
  MOT_DU_RYTHME,
  MOT_DU_STICKER,
  MOT_DU_TEMPS,
  type Mot,
} from "@/lib/reveal/lexique";
import { NOMS_DANIMATION, REGLAGE_DEFAUT } from "@/lib/reveal/reglage";

/**
 * Le lexique doit rester complet et sans doublon.
 *
 * Un réglage ajouté sans son mot sort du panneau avec le nom de sa clé —
 * « frappeDebutMs » à l'écran — et deux réglages qui portent le même nom sont
 * pires : on croit régler l'un et on tourne l'autre.
 */
const familles: [string, Record<string, Mot>][] = [
  ["les temps", MOT_DU_TEMPS],
  ["les stickers", MOT_DU_STICKER],
  ["les rythmes", MOT_DU_RYTHME],
  ["l'apparence", MOT_DE_LAPPARENCE],
  ["les animations", MOT_DE_LANIMATION],
  ["le placement", MOT_DU_PLACEMENT],
];

describe("le lexique du Banc", () => {
  it("couvre tous les réglages d'apparence", () => {
    assert.deepEqual(Object.keys(MOT_DE_LAPPARENCE).sort(), Object.keys(REGLAGE_DEFAUT.apparence).sort());
  });

  it("couvre tous les rythmes internes", () => {
    assert.deepEqual(Object.keys(MOT_DU_RYTHME).sort(), Object.keys(REGLAGE_DEFAUT.rythmes).sort());
    assert.deepEqual(Object.keys(BORNES_DU_RYTHME).sort(), Object.keys(REGLAGE_DEFAUT.rythmes).sort());
  });

  it("garde le défaut d'un rythme dans les bornes qu'il propose", () => {
    for (const [cle, bornes] of Object.entries(BORNES_DU_RYTHME)) {
      const v = REGLAGE_DEFAUT.rythmes[cle as keyof typeof REGLAGE_DEFAUT.rythmes];
      assert.ok(v >= bornes.min && v <= bornes.max, `${cle} : le défaut ${v} sort de [${bornes.min}, ${bornes.max}]`);
    }
  });

  it("couvre tous les temps de stickers", () => {
    assert.deepEqual(Object.keys(MOT_DU_STICKER).sort(), Object.keys(REGLAGE_DEFAUT.stickers).sort());
  });

  it("couvre toutes les animations", () => {
    assert.deepEqual(Object.keys(MOT_DE_LANIMATION).sort(), [...NOMS_DANIMATION].sort());
  });

  it("couvre tous les temps du profil, chemins imbriqués compris", () => {
    const attendus: string[] = [];
    for (const [cle, valeur] of Object.entries(REGLAGE_DEFAUT.temps)) {
      if (typeof valeur === "number") attendus.push(cle);
      else for (const sous of Object.keys(valeur)) attendus.push(`${cle}.${sous}`);
    }
    assert.deepEqual(Object.keys(MOT_DU_TEMPS).sort(), attendus.sort());
  });

  it("borne toutes les tailles, et elles seules", () => {
    const tailles = Object.entries(REGLAGE_DEFAUT.apparence)
      .filter(([, v]) => typeof v === "number")
      .map(([k]) => k);
    assert.deepEqual(Object.keys(BORNES_DE_LAPPARENCE).sort(), tailles.sort());
  });

  it("garde le défaut dans les bornes qu'il propose", () => {
    // Un défaut hors bornes donne un curseur qui saute dès qu'on l'effleure,
    // sans qu'on puisse revenir là où il était.
    for (const [cle, bornes] of Object.entries(BORNES_DE_LAPPARENCE)) {
      const v = REGLAGE_DEFAUT.apparence[cle as keyof typeof REGLAGE_DEFAUT.apparence] as number;
      assert.ok(v >= bornes.min && v <= bornes.max, `${cle} : le défaut ${v} sort de [${bornes.min}, ${bornes.max}]`);
    }
  });

  for (const [famille, mots] of familles) {
    it(`nomme et explique chaque réglage — ${famille}`, () => {
      for (const [cle, mot] of Object.entries(mots)) {
        assert.ok(mot.nom.trim().length > 1, `${famille} : ${cle} sans nom`);
        assert.ok(mot.quoi.trim().length > 12, `${famille} : ${cle} sans explication`);
        assert.ok(!mot.nom.endsWith("."), `${famille} : « ${mot.nom} » est une étiquette, pas une phrase`);
      }
    });

    it(`ne donne pas deux fois le même nom — ${famille}`, () => {
      const noms = Object.values(mots).map((m) => m.nom);
      assert.equal(new Set(noms).size, noms.length, `${famille} : deux réglages portent le même nom`);
    });
  }
});

/**
 * Personne ne doit réécrire un libellé à côté du lexique.
 *
 * C'est exactement ce qui s'était produit : chaque panneau avait sa liste, et
 * le même réglage portait deux noms selon le chemin par lequel on l'ouvrait.
 * Le garde est grossier — il cherche des tables de libellés — mais il parle au
 * bon moment, quand on en recrée une.
 */
describe("les panneaux du Banc", () => {
  const DOSSIER = join(import.meta.dirname, "..", "..", "components", "debug", "banc");

  it("ne tiennent plus de table de noms à eux", () => {
    const coupables: string[] = [];
    for (const nom of readdirSync(DOSSIER)) {
      if (!nom.endsWith(".tsx")) continue;
      const source = readFileSync(join(DOSSIER, nom), "utf8");
      // Une table de libellés se reconnaît à son nom autant qu'à son type :
      // NOM_DE_QUELQUE_CHOSE, indexé par une clé de réglage et rendant du
      // texte. Le garde est volontairement large — un faux positif se corrige
      // en lisant le lexique, ce qui est le but.
      if (/const (NOM|MOT|LIBELLE)[A-Z_]*: Record</.test(source)) coupables.push(nom);
    }
    assert.deepEqual(coupables, [], "ces panneaux réécrivent des libellés que lib/reveal/lexique.ts porte déjà");
  });
});
