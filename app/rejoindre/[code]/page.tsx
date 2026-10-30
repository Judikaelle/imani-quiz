import Link from "next/link";
import { redirect } from "next/navigation";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { rejoindreAuCode } from "@/lib/multi/rejoindre";

/**
 * Un lien d'invitation : /rejoindre/<code>, que copie la carte du code au
 * salon (components/quiz/duel-menu.tsx).
 *
 * On ne copiait que le code, à retaper dans « J'ai un code » sur le bon écran.
 * Le lien assied directement à la table, quel que soit son mode — voir
 * lib/multi/rejoindre.ts —, et survit à la connexion : proxy.ts envoie qui
 * n'a pas de session vers /login, avec cette adresse pour la suite.
 *
 * S'asseoir à l'ouverture de la page, sans bouton à presser : c'est ce qu'on
 * attend d'une invitation, et le geste ne coûte rien à refaire — qui est déjà
 * à la table y retourne simplement.
 */
export default async function RejoindrePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  const rejoint = await rejoindreAuCode(decodeURIComponent(code), username);
  if ("ou" in rejoint) redirect(rejoint.ou);

  return (
    <>
      <DuelStage />
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="candy-title text-5xl leading-[0.9]" style={{ color: "var(--candy-p2)" }}>
          {rejoint.error === "full" ? "Table complète" : "Plus de table ici"}
        </h1>
        <p className="text-muted-foreground">
          {rejoint.error === "full"
            ? "Toutes les places sont prises : il faudra une autre invitation."
            : "Ce code ne mène à aucune table qui attend : la partie a peut-être déjà commencé."}
        </p>
        <Link href="/jouer" className="candy-btn px-6 py-3 text-base" style={{ background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }}>
          Jouer
        </Link>
      </main>
    </>
  );
}
