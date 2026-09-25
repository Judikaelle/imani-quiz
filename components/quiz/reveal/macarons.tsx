"use client";

import { Pelable } from "@/components/stickers/pelable";
import { connu } from "@/lib/stickers/planche";
import type { MacaronRendu } from "@/lib/reveal/macarons";
import { REGLAGE_ACTIF, stylePlacement, type PlacementBloc, type ReglageApparence } from "@/lib/reveal/reglage";

/**
 * Les macarons, collés sur le projecteur.
 *
 * Le fichier s'appelait `stickers.tsx` du temps où « sticker » ne désignait
 * rien d'autre dans le jeu. Depuis que les cartes d'annonce portent ce nom,
 * il valait mieux le lui rendre : ce fichier-ci ne peint que les macarons, et
 * les stickers sont dans stinger.tsx.
 *
 * Un autocollant se colle et reste collé : celui de la série ne paraissait
 * qu'à l'instant où elle rapportait des points, c'est-à-dire une seconde par
 * question — de quoi le manquer, et surtout de quoi ne pas suivre ce qui se
 * suit justement d'une carte à l'autre. Il vit maintenant en permanence, tant
 * que la série tient.
 *
 * CE COMPOSANT NE DÉCIDE PLUS RIEN. Quels macarons se collent, de quel côté et
 * avec quel texte se calcule dans lib/reveal/macarons.ts, à partir du
 * catalogue du profil actif. Ici il ne reste que la peinture — c'est ce qui
 * permet au Banc d'afficher exactement ce que le joueur verra, en appelant la
 * même fonction avec un contexte fabriqué.
 *
 * La position vient du profil, en pourcentage du cadre. Le catalogue par
 * défaut les pose dans les marges, parce que la scène est déjà pleine et que
 * la place y est perdue : la colonne de contenu est centrée, et sur un écran
 * large il reste une bande de chaque côté. Rien n'interdit de les poser
 * ailleurs depuis le Banc — c'est un défaut, pas une loi.
 *
 * Masqués en dessous de 1280 px : sous cette largeur les bandes n'existent
 * plus, et un macaron par-dessus la scène volerait la place de ce qu'il
 * commente.
 */
export function CoucheDeMacarons({
  macarons,
  dans = "ecran",
  onSaisir,
  vise,
  apparence = REGLAGE_ACTIF.apparence,
  placement = REGLAGE_ACTIF.placements.macarons,
  question,
}: {
  macarons: MacaronRendu[];
  /**
   * « ecran » pour le jeu — plein cadre, et masqué sous 1280 px faute de
   * marges. « cadre » pour le Banc, qui le pose dans sa boîte d'aperçu et veut
   * le voir quelle que soit la largeur de la fenêtre.
   */
  dans?: "ecran" | "cadre";
  /** Le Banc seul : attraper un macaron pour le déplacer. */
  onSaisir?: (macaron: MacaronRendu, e: React.PointerEvent) => void;
  /** Le Banc seul : l'identifiant du macaron dont on survole les réglages. */
  vise?: string;
  /** Les tailles. Le Banc passe son brouillon ; le jeu prend le profil actif. */
  apparence?: ReglageApparence;
  /** Le décalage et l'échelle de la couche entière, réglés comme ceux des autres blocs. */
  placement?: PlacementBloc;
  /**
   * En partie seulement : la question à laquelle ces macarons sont collés.
   * Donnée, ils se décollent à la souris, et restent à l'écran quand la
   * question passe (lib/stickers/planche.ts). Absente — le Banc —, ils ne se
   * décollent pas : on les y attrape pour les déplacer.
   */
  question?: string;
}) {
  const cadre = dans === "cadre";
  const decollables = !cadre && question !== undefined;
  const idDe = (m: MacaronRendu) => `${question}:macaron:${m.cle}`;
  // Décollé, ou resté sur la planche : il n'est plus repeint ici.
  const aPeindre = decollables ? macarons.filter((m) => !connu(idDe(m))) : macarons;
  if (aPeindre.length === 0) return null;

  return (
    <div
      // Décollables, ce sont des boutons : on ne les cache pas aux lecteurs d'écran.
      aria-hidden={decollables ? undefined : "true"}
      // `pointer-events-none` SUR LA COUCHE, même dans le Banc où l'on attrape
      // les macarons : sans ça elle couvre toute la scène et intercepte le
      // survol de l'énoncé, des colonnes et du tableau, qui ne désignent alors
      // plus rien. Ce sont les macarons eux-mêmes qui reprennent le pointeur.
      className={`pointer-events-none z-20 ${cadre ? "absolute inset-0 overflow-hidden" : "fixed inset-0 hidden xl:block"}`}
      // Le placement porte sur la couche et non sur chaque macaron : les
      // déplacer un à un est le travail de l'onglet, celui-ci les pousse tous
      // ensemble — de quoi essayer une bande plus haute sans reprendre huit
      // positions à la main.
      style={stylePlacement(placement)}
    >
      {aPeindre.map((m, i) => {
        const peau = (
          <span
            className={`macaron-peau duel-wobble flex flex-col items-center justify-center rounded-full border-[5px] px-2 text-center${vise === m.id ? " banc-vise" : ""}`}
            style={{
              background: m.tone,
              borderColor: "rgba(255,255,255,0.9)",
              color: "var(--candy-ink)",
              boxShadow: "0 6px 0 rgba(0,0,0,0.28)",
              // La taille vient du profil. Dans le cadre du Banc, plus petite
              // à proportion : sa scène fait le tiers d'un vrai écran, et un
              // macaron à sa taille réelle y mangerait une colonne.
              width: `${apparence.macaronPx * (cadre ? 0.62 : 1)}px`,
              height: `${apparence.macaronPx * (cadre ? 0.62 : 1)}px`,
              // Des balancements décalés : deux macarons côte à côte au même
              // rythme se lisent comme un seul bloc qui bouge.
              animationDuration: `${2.6 + (i % 4) * 0.4}s`,
            }}
          >
            <span
              className="leading-none"
              style={{ fontSize: `${(cadre ? 1.25 : 1.875) * apparence.macaronTexte}rem` }}
            >
              {m.emoji}
            </span>
            {m.texte !== "" && (
              <span
                className="mt-0.5 font-black leading-tight"
                style={{ fontSize: `${(cadre ? 0.6 : 0.875) * apparence.macaronTexte}rem` }}
              >
                {m.texte}
              </span>
            )}
          </span>
        );
        return (
          // Deux enveloppes : l'inclinaison sur l'une, le balancement sur
          // l'autre. Une animation écrase la transformation de l'élément
          // qu'elle anime, et le macaron se serait redressé en se balançant.
          <span
            key={m.cle}
            // Le repère est sur le macaron et non sur la couche, qui couvre tout
            // l'écran : le Banc entoure ce qu'on règle, pas la fenêtre entière.
            data-bloc="macarons"
            className={`${m.animation} absolute block ${cadre ? "pointer-events-auto cursor-grab select-none active:cursor-grabbing" : ""}`}
            style={{
              left: `${m.x}%`,
              top: `${m.y}%`,
              transform: `translate(-50%, -50%) rotate(${m.rotation}deg)`,
              animationDelay: `${m.delaiMs}ms`,
              // Sans quoi le glisser sélectionne le texte de la scène au lieu
              // de déplacer le macaron, et le geste au doigt fait défiler la page.
              touchAction: cadre ? "none" : undefined,
            }}
            onPointerDown={onSaisir ? (e) => onSaisir(m, e) : undefined}
          >
            {decollables ? (
              <Pelable
                libelle={m.texte ? `${m.emoji} ${m.texte}` : m.emoji}
                marge={0}
                // Détaché, il garde son inclinaison : c'est l'enveloppe qui la portait.
                persistant={{ id: idDe(m), rendu: <span className="block" style={{ transform: `rotate(${m.rotation}deg)` }}>{peau}</span> }}
              >
                {peau}
              </Pelable>
            ) : (
              peau
            )}
          </span>
        );
      })}
    </div>
  );
}
