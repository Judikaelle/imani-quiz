import Link from "next/link";
import { lienDuJoueur } from "@/lib/debug/onglets";
import { playerName } from "@/lib/duel/display";

/**
 * Un pseudo qu'on clique pour ouvrir sa fiche (Debug › Joueurs › un pseudo).
 * Un bot n'a pas de fiche : son nom reste du texte.
 */
export function LienJoueur({ pseudo, username, className = "" }: { pseudo?: string; username?: string; className?: string }) {
  const nom = pseudo ?? playerName(username);
  if (username?.startsWith("bot:")) return <span className={className}>{nom}</span>;
  return (
    <Link href={lienDuJoueur(nom)} className={`decoration-(--violet) underline-offset-2 hover:text-(--texte) hover:underline ${className}`}>
      {nom}
    </Link>
  );
}

/** Une liste de joueurs, chacun cliquable, séparés par des virgules. */
export function LiensJoueurs({ joueurs }: { joueurs: string[] }) {
  if (joueurs.length === 0) return <>—</>;
  return (
    <>
      {joueurs.map((u, i) => (
        <span key={u}>
          {i > 0 && ", "}
          <LienJoueur username={u} />
        </span>
      ))}
    </>
  );
}
