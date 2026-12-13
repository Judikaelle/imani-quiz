import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // ".claude/worktrees/**" : les copies de travail que Claude Code ouvre pour
  // ses agents en tâche de fond. Une session encore active y laisse un second
  // exemplaire du dépôt, relu comme s'il appartenait au projet sans cette ligne.
  // "data/**" : ce que git ignore et qui reste sur la machine — bases locales,
  // sauvegardes, et les outils des lots de vérification de questions, qui
  // importent le code de Hyphe et non celui-ci (tsconfig.json l'exclut aussi).
  // "Dessins et graphismes/**" : le dossier de maquettes, que git ne suit plus
  // (retiré du dépôt le 13 décembre 2026) — ses scripts restent hors du jeu.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/worktrees/**", "data/**", "Dessins et graphismes/**"]),
]);

export default eslintConfig;
