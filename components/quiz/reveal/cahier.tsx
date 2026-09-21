"use client";

import {
  CAHIER_MIN_PX,
  type GommetteDuCahier,
  type LigneDeCahier,
  lignesDuCahier,
  type FaitsDuCahier,
} from "@/lib/reveal/cahier";
import { REGLAGE_ACTIF, stylePlacement, type PlacementBloc, type ReglageApparence } from "@/lib/reveal/reglage";

/**
 * Les deux feuilles, dans les marges du projecteur.
 *
 * La scène est centrée sur 1024 pixels ; au-delà de 1440 il reste une bande de
 * chaque côté. Chaque joueur y tient une feuille : une ligne par question, sa
 * mise, son verdict, et les gommettes qui s'y empilent.
 *
 * CE N'EST PAS DU PAPIER, et c'est délibéré. Deux dalles crème seraient les
 * surfaces les plus lumineuses d'un écran à #1a0e2e, en vision périphérique,
 * exactement au moment où le verdict essaie d'atterrir au centre. C'est une
 * carte du jeu — le mot « feuille » désigne la réglure et les numéros, pas la
 * blancheur.
 *
 * Ce composant ne décide rien : les lignes viennent de lib/reveal/cahier.ts,
 * qui les relit depuis `results` à chaque image. Ici il ne reste que la
 * peinture, comme pour les macarons.
 */

/** L'arête tournée vers la scène prend la teinte du joueur : on sait à qui est la feuille sans lire un nom. */
function Feuille({
  lignes,
  ton,
  largeurPx,
  lignePx,
  gommettePx,
  texte,
  couleurJuste,
  couleurRate,
  cote,
  dans,
}: {
  lignes: LigneDeCahier[];
  ton: string;
  largeurPx: number;
  lignePx: number;
  gommettePx: number;
  texte: number;
  couleurJuste: string;
  couleurRate: string;
  cote: "gauche" | "droite";
  dans: "ecran" | "cadre";
}) {
  const aGauche = cote === "gauche";
  return (
    <div
      className="pointer-events-none"
      style={{
        // La marge décide, sauf au Banc : sa scène est une boîte mise à
        // l'échelle où `100vw` vaut la fenêtre réelle, et la feuille y prendrait
        // une largeur qui n'est pas celle du jeu.
        width: dans === "cadre" ? largeurPx : `clamp(160px, calc((100vw - 64rem) / 2 - 0.5rem), ${largeurPx}px)`,
        boxSizing: "border-box",
        background: "var(--card)",
        border: "3px solid color-mix(in srgb, var(--foreground) 14%, transparent)",
        [aGauche ? "borderRightColor" : "borderLeftColor"]: ton,
        borderRadius: "1.25rem",
        boxShadow: "0 6px 0 var(--candy-shadow)",
        padding: 10,
        transform: `rotate(${aGauche ? -1 : 1}deg)`,
      }}
    >
      {/* Le bandeau : rien n'est rendu dedans. C'est la place où les macarons
          vivants viennent se coller, par-dessus, sans qu'une ligne de
          macarons.tsx change. */}
      <div style={{ height: 56 }} />

      <div
        style={{
          position: "relative",
          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${lignePx - 1}px, color-mix(in srgb, var(--foreground) 10%, transparent) ${lignePx - 1}px ${lignePx}px)`,
        }}
      >
        {/* Le filet de marge, dans la teinte du joueur. Pas en rouge : ce rouge
            veut dire « raté » à trois centimètres de capsules qui se peignent. */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 26,
            top: 0,
            bottom: 0,
            width: 2,
            background: `color-mix(in srgb, ${ton} 40%, transparent)`,
          }}
        />
        {lignes.map((ligne) => (
          <Ligne
            key={ligne.rang}
            ligne={ligne}
            ton={ton}
            lignePx={lignePx}
            gommettePx={gommettePx}
            texte={texte}
            couleurJuste={couleurJuste}
            couleurRate={couleurRate}
          />
        ))}
      </div>
    </div>
  );
}

function Ligne({
  ligne,
  ton,
  lignePx,
  gommettePx,
  texte,
  couleurJuste,
  couleurRate,
}: {
  ligne: LigneDeCahier;
  ton: string;
  lignePx: number;
  gommettePx: number;
  texte: number;
  couleurJuste: string;
  couleurRate: string;
}) {
  const teinteDuVerdict = ligne.juste === true ? couleurJuste : ligne.juste === false ? couleurRate : "var(--muted-foreground)";
  // Le lavis n'arrive qu'avec la ligne écrite : c'est lui qui rend la feuille
  // lisible d'un coup d'œil à la dixième question.
  const lavis = !ligne.ecrite
    ? "transparent"
    : ligne.juste === true
      ? `color-mix(in srgb, ${couleurJuste} 12%, transparent)`
      : ligne.juste === false
        ? `color-mix(in srgb, ${couleurRate} 12%, transparent)`
        : "transparent";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        height: lignePx,
        background: lavis,
        borderRadius: 4,
        transition: "background-color 400ms",
      }}
    >
      <span
        style={{
          width: 20,
          textAlign: "right",
          fontSize: `${0.62 * texte}rem`,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          color: ligne.enCours ? ton : `color-mix(in srgb, var(--muted-foreground) ${ligne.ecrite ? 70 : 45}%, transparent)`,
        }}
      >
        {ligne.enCours ? "›" : ""}
        {ligne.rang}.
      </span>
      <span style={{ width: 2 }} />
      <span style={{ width: 24, textAlign: "center", fontSize: `${1 * texte}rem`, lineHeight: 1 }}>
        {ligne.mise ?? <Anneau />}
      </span>
      <span
        style={{
          width: 22,
          textAlign: "center",
          fontSize: `${0.9 * texte}rem`,
          fontWeight: 900,
          lineHeight: 1,
          color: teinteDuVerdict,
        }}
      >
        {!ligne.ecrite ? <Anneau /> : ligne.juste === true ? "✓" : ligne.juste === false ? "✗" : "—"}
      </span>
      <span style={{ flexGrow: 1, display: "flex", justifyContent: "flex-end", alignItems: "center", minWidth: 0 }}>
        {ligne.gommettes.map((g) => (
          <Gommette key={g.cle} gommette={g} taillePx={gommettePx} />
        ))}
      </span>
    </div>
  );
}

/** Une case vide : ce qui reste à jouer se voit autant que ce qui est joué. */
function Anneau() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 12,
        height: 12,
        borderRadius: 9999,
        border: "1.5px solid color-mix(in srgb, var(--foreground) 18%, transparent)",
        verticalAlign: "middle",
      }}
    />
  );
}

/** Un macaron réduit au quart : même recette, même vocabulaire. */
function Gommette({ gommette, taillePx }: { gommette: GommetteDuCahier; taillePx: number }) {
  return (
    <span
      style={{
        width: taillePx,
        height: taillePx,
        marginLeft: gommette.dx,
        borderRadius: 9999,
        background: gommette.ton,
        border: "3px solid rgba(255,255,255,0.9)",
        boxShadow: "0 3px 0 rgba(0,0,0,0.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: taillePx * 0.46,
        lineHeight: 1,
        flexShrink: 0,
        transform: `translateY(${gommette.dy}px) rotate(${gommette.rotation}deg)`,
      }}
    >
      {gommette.emoji}
    </span>
  );
}

export function Cahier({
  faits,
  apparence = REGLAGE_ACTIF.apparence,
  placement = REGLAGE_ACTIF.placements.cahier,
  dans = "ecran",
}: {
  /** Tout ce qu'il faut pour relire les deux feuilles, sauf le côté. */
  faits: Omit<FaitsDuCahier, "cote" | "zonePx" | "gommettePx" | "defs"> & { defs: FaitsDuCahier["defs"] };
  apparence?: ReglageApparence;
  placement?: PlacementBloc;
  /**
   * « ecran » pour le jeu — plein cadre, et rien sous 1440 px faute de marges.
   * « cadre » pour le Banc, qui pose la scène dans une boîte mise à l'échelle
   * où `100vw` vaut la fenêtre réelle et où un seuil mentirait.
   */
  dans?: "ecran" | "cadre";
}) {
  const largeurPx = apparence.cahierLargeurPx;
  const gommettePx = apparence.cahierGommettePx;
  // La zone des gommettes, une fois retirés le numéro, le filet, la mise et le
  // verdict de la largeur utile.
  const zonePx = Math.max(gommettePx, largeurPx - 6 - 20 - 20 - 6 - 2 - 6 - 24 - 22);
  const commun = { ...faits, zonePx, gommettePx };

  const miennes = lignesDuCahier({ ...commun, cote: "mien" });
  const siennes = lignesDuCahier({ ...commun, cote: "sien" });

  const feuille = (cote: "gauche" | "droite") => (
    <Feuille
      lignes={cote === "gauche" ? miennes : siennes}
      ton={cote === "gauche" ? apparence.couleurMien : apparence.couleurSien}
      largeurPx={largeurPx}
      lignePx={apparence.cahierLignePx}
      gommettePx={gommettePx}
      texte={apparence.cahierTexte}
      couleurJuste={apparence.couleurJuste}
      couleurRate={apparence.couleurRate}
      cote={cote}
      dans={dans}
    />
  );

  return (
    <div
      aria-hidden="true"
      // z-[15] : au-dessus de la teinte d'ambiance, SOUS les macarons, pour
      // qu'un macaron vivant se lise comme collé sur la feuille.
      className={`pointer-events-none z-[15] ${dans === "ecran" ? "fixed inset-0" : "absolute inset-0"} ${dans === "ecran" ? "hidden min-[1440px]:block" : ""}`}
      style={stylePlacement(placement)}
    >
      <div className="relative mx-auto flex h-full max-w-[94rem] items-center justify-between">
        {/* Le repère du Banc, posé sur UNE seule feuille : deux en donneraient
            deux cibles, et le Banc dessinerait deux contours. C'est le piège
            déjà payé sur le sticker rendu trois fois. */}
        <div data-bloc="cahier" className="flex">
          {feuille("gauche")}
        </div>
        {feuille("droite")}
      </div>
    </div>
  );
}

export { CAHIER_MIN_PX };
