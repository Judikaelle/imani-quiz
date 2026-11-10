// La photo d'un dessin posé, pour le juge d'allure : node photo.js <nom> [<nom> …]
// Écrit photos/<nom>.png (720 × 480, fond blanc), avec le Chromium de Playwright du dépôt.
const fs = require("fs");
const path = require("path");
const ici = __dirname;
const { chromium } = require("/home/tonyz/tricky-quiz/node_modules/playwright");

const lire = (f) => fs.readFileSync(path.join(ici, f), "utf8");
const lots = fs.readdirSync(path.join(ici, "lots")).filter((f) => /^lot-\d+\.js$/.test(f)).sort().map((f) => lire("lots/" + f));
const page = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff">
<canvas id="t" width="720" height="480"></canvas>
<script>${lire("moteur.js")}</script><script>${lire("pinceaux.js")}</script><script>${lots.join("\n;\n")}</script>
<script>
const POINTS = { encre: "#2b0f52", rose: "#ff5fa8", bleu: "#1fb8de", jaune: "#ffc63d", vert: "#2ecc7e", gris: "#9b8bb8", pale: "#ddd3ea", orange: "#ff9d4d", rouge: "#ff5a63", indigo: "#5b5fd6", violet: "#a46bff" };
const TEXTES = { ...POINTS, gris: "#6b5a8a", rose: "#d13a80" };
const DESSINS = Object.assign({}, ...LOTS.map((l) => l.DESSINS));
window.peindre = (nom) => {
  const pl = Moteur.planche(nom); DESSINS[nom](pl.P); Moteur.minuter(pl);
  const c = document.getElementById("t"), ctx = c.getContext("2d");
  ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 360, 240);
  for (const p of pl.points) { ctx.fillStyle = POINTS[p.c]; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  for (const tx of pl.textes) {
    ctx.font = tx.police === "titre" ? "900 " + tx.taille * 1.05 + "px sans-serif" : (tx.gras ? "800 " : "500 ") + tx.taille + "px sans-serif";
    ctx.textAlign = tx.aligne; ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.strokeText(tx.s, tx.x, tx.y); ctx.fillStyle = TEXTES[tx.c]; ctx.fillText(tx.s, tx.x, tx.y);
  }
  return pl.points.length;
};
</script>`;

(async () => {
  const noms = process.argv.slice(2);
  if (!noms.length) { console.log("node photo.js <nom> [<nom> …]"); process.exit(2); }
  fs.mkdirSync(path.join(ici, "photos"), { recursive: true });
  const navigateur = await chromium.launch();
  const onglet = await navigateur.newPage({ viewport: { width: 720, height: 480 } });
  await onglet.setContent(page);
  for (const nom of noms) {
    try {
      await onglet.evaluate((n) => window.peindre(n), nom);
      const sortie = path.join(ici, "photos", nom + ".png");
      await onglet.locator("#t").screenshot({ path: sortie });
      console.log("✓ " + path.relative(ici, sortie));
    } catch (e) {
      console.log(`✖ ${nom} : ${e.message.split("\n")[0]}`);
      process.exitCode = 1;
    }
  }
  await navigateur.close();
})();
