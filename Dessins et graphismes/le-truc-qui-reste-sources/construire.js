// Assemble « Le truc qui reste.html » : le gabarit, le moteur du jeu, les pinceaux, puis chaque lot.
//   node construire.js
// La page sort dans le dossier du dessus (Dessins et graphismes/).
const fs = require("fs");
const path = require("path");
const ici = __dirname;
const lire = (f) => fs.readFileSync(path.join(ici, f), "utf8").trim();
const lots = fs.readdirSync(path.join(ici, "lots")).filter((f) => /^lot-\d+\.js$/.test(f)).sort();
const morceaux = { MOTEUR: lire("moteur.js"), PINCEAUX: lire("pinceaux.js"), LOTS: lots.map((f) => lire("lots/" + f)).join("\n;\n") };
for (const [nom, code] of Object.entries(morceaux)) if (code.includes("</script")) throw new Error(`« </script » dans ${nom} : la page casserait`);
let page = lire("gabarit.html");
for (const [nom, code] of Object.entries(morceaux)) page = page.replace(`/*__${nom}__*/`, () => code);
const sortie = path.join(ici, "..", "Le truc qui reste.html");
fs.writeFileSync(sortie, page + "\n");
console.log(`✓ ${lots.length} lots assemblés → ${path.relative(process.cwd(), sortie) || sortie}`);
