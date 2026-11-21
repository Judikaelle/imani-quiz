/**
 * Le message d'un geste qui n'a pas abouti, sous le bouton qui l'a lancé.
 *
 * Une alerte MONTÉE EN PERMANENCE, vide tant qu'il n'y a rien à dire : un
 * conteneur qui apparaît en même temps que son texte n'est pas lu par une
 * bonne partie des couples navigateur et lecteur d'écran. Sans rôle du tout,
 * comme sous « Commencer une séance », appuyer ne produisait rien d'audible
 * (audit d'accessibilité du 20 novembre 2026).
 *
 * Une alerte et non une région polie : le geste a échoué, et c'est la
 * réponse à ce qu'on vient de faire.
 */
export function AvisDEchec({ texte, id, className = "text-xs" }: { texte: string | null; id?: string; className?: string }) {
  return (
    <p id={id} role="alert" className={texte ? className : "sr-only"} style={{ color: "var(--candy-lose-texte)" }}>
      {texte ?? ""}
    </p>
  );
}
