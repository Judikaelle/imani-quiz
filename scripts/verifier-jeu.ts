/**
 * Refuse la poussée quand un jeu tourne sur la machine : les parcours Firefox
 * s'y figent (lib/depot/jeu-en-cours.ts). Lancé par le hook `pre-push`, en
 * premier après l'arbre de travail — sur l'hôte, comme les autres étapes : le
 * bac à sable de git ne voit pas les processus de la machine.
 */
import { execFileSync } from "node:child_process";
import { jeuEnCours, messageDuRefus } from "@/lib/depot/jeu-en-cours";

let ps = "";
try {
  ps = execFileSync("ps", ["-eo", "comm=,args="], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
} catch {
  // Sans `ps`, on ne sait pas : on laisse passer plutôt que de bloquer pour rien.
  process.exit(0);
}
const jeu = jeuEnCours(ps);
if (jeu) {
  console.error(messageDuRefus(jeu));
  process.exit(1);
}
