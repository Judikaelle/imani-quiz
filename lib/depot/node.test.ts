import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * La version de Node, la même sur les deux postes et en production.
 *
 * Rien ne la fixait : Vercel prenait son propre réglage (24.x), les postes ce
 * qu'ils avaient, et `@types/node` décrivait la 20. `npm test` exige pourtant
 * au moins la 21 — son motif entre guillemets, seul le lanceur de Node sait le
 * développer — et un poste plus ancien échouait au hook pour une raison sans
 * rapport avec le code.
 *
 * Vercel lit `engines` avant son réglage : changer ce champ change la version
 * servie. C'est voulu, et c'est pourquoi `.nvmrc` doit le suivre.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const paquet = JSON.parse(readFileSync(join(RACINE, "package.json"), "utf8")) as {
  engines?: { node?: string };
  devDependencies?: Record<string, string>;
};
const majeure = (version: string | undefined) => version?.match(/\d+/)?.[0];

describe("la version de Node", () => {
  it("est déclarée au paquet, en une seule majeure", () => {
    // « >=22 » ferait prendre à Vercel la plus récente qu'il connaisse : la
    // production changerait de version sans que personne l'ait choisi.
    assert.match(paquet.engines?.node ?? "", /^\d+\.x$/, "engines.node doit nommer une majeure, comme « 24.x »");
  });

  it("est la même dans .nvmrc, pour nvm et fnm", () => {
    const nvmrc = readFileSync(join(RACINE, ".nvmrc"), "utf8").trim();
    assert.equal(majeure(nvmrc), majeure(paquet.engines?.node), ".nvmrc et engines.node ne disent plus la même version");
  });

  it("est celle que décrivent les types de Node", () => {
    assert.equal(
      majeure(paquet.devDependencies?.["@types/node"]),
      majeure(paquet.engines?.node),
      "@types/node décrit une autre version que celle qui tourne",
    );
  });
});
