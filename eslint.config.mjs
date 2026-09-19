import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // ".claude/worktrees/**" : les copies de travail que Claude Code ouvre pour
  // ses agents en tâche de fond. Une session encore active y laisse un second
  // exemplaire du dépôt, relu comme s'il appartenait au projet sans cette ligne.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/worktrees/**"]),
]);

export default eslintConfig;
