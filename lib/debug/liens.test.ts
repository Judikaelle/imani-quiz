import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { it } from "node:test";

it("le panneau ne précharge aucune de ses pages : tout lien passe par components/debug/lien.tsx", () => {
  const dossier = "components/debug";
  const fautifs = readdirSync(dossier).filter((f) => f.endsWith(".tsx") && f !== "lien.tsx" && readFileSync(`${dossier}/${f}`, "utf8").includes('"next/link"'));
  assert.deepEqual(fautifs, []);
  assert.match(readFileSync(`${dossier}/lien.tsx`, "utf8"), /prefetch=\{false\}/);
  assert.doesNotMatch(readFileSync("app/debug/page.tsx", "utf8"), /"next\/link"/);
});
