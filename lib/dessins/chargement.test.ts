import assert from "node:assert/strict";
import { it } from "node:test";

/**
 * Le catalogue charge plus de quatre cents dessins d'un coup, sur l'appareil
 * de qui joue, et n'en montre qu'un : une carte qui calcule son masque au
 * chargement de son fichier le fait payer à chaque partie. Cinquante-neuf le
 * faisaient — plus d'une seconde sur un poste de bureau (20 décembre 2026).
 *
 * On compte les grands tableaux réservés, pas le temps : un chronomètre
 * dépendrait de la machine.
 */
it("aucun dessin ne calcule sa carte au chargement du catalogue", async (t) => {
  const GRAND = 5_000;
  const fautifs = new Set<string>();
  const global = globalThis as unknown as Record<string, new (...args: unknown[]) => object>;
  const espionnes = ["Uint8Array", "Uint16Array", "Int16Array", "Int32Array", "Float32Array", "Float64Array"];
  const vrais = espionnes.map((nom) => global[nom]);
  espionnes.forEach((nom, k) => {
    global[nom] = new Proxy(vrais[k], {
      construct(cible, args, neuf) {
        if (typeof args[0] === "number" && args[0] > GRAND) {
          const dessin = /lib\/dessins\/(?:lots\/)?([\w/-]+)\.ts/.exec(new Error().stack ?? "")?.[1];
          if (dessin) fautifs.add(dessin);
        }
        return Reflect.construct(cible, args, neuf);
      },
    });
  });
  t.after(() => espionnes.forEach((nom, k) => void (global[nom] = vrais[k])));

  await import("./catalogue");
  assert.deepEqual([...fautifs], []);

  // Et l'espion voit bien : la même carte, dessinée, réserve son masque.
  const { plancheDe } = await import("./par-question");
  plancheDe("suisseberne");
  assert.deepEqual([...fautifs], ["lot-26/suisseberne"]);
});
