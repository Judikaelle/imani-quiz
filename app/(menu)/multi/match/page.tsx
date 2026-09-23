import { ViewTransition } from "react";
import { MultiMatchCreatePanel, MultiMatchJoinPanel } from "@/components/multi/multi-match-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function MultiMatchConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  const themes = isDemoUsername(username) ? [] : (await listQuizThemes()).filter((t) => t.slug.startsWith("cg-"));

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
            Playoffs à plusieurs
          </h1>
          <p className="text-sm text-muted-foreground">
            Plusieurs manches, de deux à huit joueurs — le même roster du début à la fin.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <MultiMatchCreatePanel themes={themes} />
          <MultiMatchJoinPanel />
        </div>
      </div>
    </ViewTransition>
  );
}
