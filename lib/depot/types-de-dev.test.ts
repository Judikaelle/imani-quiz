import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Les types qu'a laissés `next dev` ne font pas échouer la construction.
 *
 * `next dev` écrit dans `.next/dev/types/validator.ts` une ligne par route, et
 * tsconfig.json l'inclut. Next 16.3 dit l'écarter pendant `next build`
 * (runTypeCheck) ; il ne le fait pas. Le 4 octobre 2026, le retrait du duel a
 * supprimé neuf routes, et la construction du hook a échoué sur ce fichier
 * périmé : « Cannot find module '../../../app/duel/…' ». Chez quiconque a
 * lancé `next dev` avant de tirer un retrait de route, le même refus attendait
 * la poussée suivante, sans rien qui dise que le code n'y était pour rien.
 *
 * `prebuild` les retire avant chaque construction — celle du hook, celle des
 * parcours, celle de Vercel, où le dossier n'existe pas. En ligne, et non dans
 * un script de scripts/ : `.vercelignore` est une liste blanche, et Vercel ne
 * le recevrait pas.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const PAQUET = JSON.parse(readFileSync(join(RACINE, "package.json"), "utf8")) as { scripts: Record<string, string> };

describe("les types périmés du serveur de développement", () => {
  it("sont retirés avant chaque construction", () => {
    const prebuild = PAQUET.scripts.prebuild;
    assert.ok(prebuild, "plus de prebuild : la construction relirait les types d'un ancien next dev");
    const dossier = mkdtempSync(join(tmpdir(), "types-de-dev-"));
    try {
      const types = join(dossier, ".next", "dev", "types");
      mkdirSync(types, { recursive: true });
      writeFileSync(join(types, "validator.ts"), 'import "../../../app/duel/page.js";\n');
      execSync(prebuild, { cwd: dossier, stdio: "pipe" });
      assert.equal(existsSync(types), false, "les types d'un ancien next dev sont restés");
      // Et sans rien à retirer — chez Vercel, ou d'une construction à l'autre.
      execSync(prebuild, { cwd: dossier, stdio: "pipe" });
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  });

  it("y compris avant la construction des parcours, hors de la porte", () => {
    // `next build` appelé directement ne passe pas par `prebuild`.
    assert.doesNotMatch(PAQUET.scripts["e2e:serveur"] ?? "", /\|\| next build\)/);
  });
});
