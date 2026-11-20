// Construit la page publiable : chaque <script src="x.js"> local est remplacé par son contenu.
import fs from "node:fs";
const ici = new URL(".", import.meta.url).pathname;
const html = fs.readFileSync(ici + "arene.src.html", "utf8").replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, f) => `<script>${fs.readFileSync(ici + f, "utf8")}</script>`);
fs.writeFileSync(ici + "arene.html", html);
console.log("arene.html", html.length);
