import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { etatInitialDeLHorloge, lectureDeLHorloge } from "@/components/quiz/use-horloge-partagee";

/**
 * L'horloge partagée au lancement d'une partie.
 *
 * Au salon, le serveur n'envoie aucune durée (`null`) et l'horloge partait de
 * 0, sur la question 1. Au lancement, la question reste la 1 : l'horloge
 * rendait ce 0 périmé jusqu'au battement suivant, au lieu des −11,8 s
 * servies. Pendant ce quart de seconde, l'écran croyait la question ouverte,
 * sautait le « 3, 2, 1 » et laissait cliquer une proposition que le serveur
 * refusait — le panneau de certitude apparaissait puis disparaissait, et le
 * parcours « la certitude verrouille la question » échouait une fois sur six
 * (enquête du 2 décembre 2026).
 */
describe("l'horloge partagée", () => {
  it("rend la durée servie au lancement, pas le zéro du salon", () => {
    const auSalon = etatInitialDeLHorloge(null, 0);
    assert.equal(lectureDeLHorloge(auSalon, 0, -11_818), -11_818);
  });

  it("fait courir une durée déjà ancrée sur le même tour", () => {
    assert.equal(lectureDeLHorloge({ cle: 2, elapsed: 4_250 }, 2, 4_000), 4_250);
  });

  it("rend la durée servie au changement de tour, tant qu'il n'est pas ancré", () => {
    assert.equal(lectureDeLHorloge({ cle: 1, elapsed: 9_000 }, 2, -3_000), -3_000);
  });

  it("part de la durée servie quand elle est connue dès le départ", () => {
    assert.deepEqual(etatInitialDeLHorloge(2_500, 3), { cle: 3, elapsed: 2_500 });
    assert.equal(lectureDeLHorloge(etatInitialDeLHorloge(2_500, 3), 3, 2_500), 2_500);
  });

  it("rend zéro tant que rien n'est servi", () => {
    assert.equal(lectureDeLHorloge(etatInitialDeLHorloge(null, 0), 0, null), 0);
  });
});
