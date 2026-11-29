import Link from "next/link";
import { traductions } from "@/lib/i18n/serveur";

/**
 * Une adresse qui ne mène nulle part.
 *
 * `notFound()` est déjà appelé par le mode debug pour fermer sa porte aux
 * comptes de démonstration : sans cet écran, ils tombaient sur la page 404 nue
 * de Next, en anglais et sans retour.
 */
export default async function Introuvable() {
  const t = await traductions();
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="duel-slam candy-title my-3 text-6xl" style={{ color: "var(--candy-gold)" }}>
        404
      </h1>
      <p className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "150ms" }}>
        {t.erreur.introuvable}
      </p>
      <Link href="/" data-gamepad-default="" className="candy-btn px-8 py-3 text-lg">
        {t.commun.retourAuMenu}
      </Link>
    </div>
  );
}
