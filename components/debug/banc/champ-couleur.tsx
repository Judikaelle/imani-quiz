"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CurseurValeur } from "@/components/debug/banc/controles";
import {
  contraste,
  couleurAuPoint,
  enHex,
  harmonies,
  lireCouleur,
  lisibilite,
  positionSurLaRoue,
  separation,
  versRvb,
  versTsl,
  type Rvb,
  type Tsl,
} from "@/lib/couleur/roue";

/**
 * Choisir une couleur, et non l'écrire.
 *
 * Le champ de texte reste — c'est lui qui permet d'entrer `var(--candy-p1)`,
 * un jeton de la palette qui suit le thème clair ou sombre, chose qu'aucune
 * roue ne sait proposer. Mais l'écrire à la main pour CHOISIR revient à
 * deviner : on ne voit ni ce qui est en face sur la roue, ni si les deux
 * joueurs resteront distinguables à l'écran.
 *
 * La roue s'ouvre donc à côté, et répond aux trois questions qu'on se pose
 * vraiment — quelle teinte, laquelle s'accorde, et est-ce que ça se voit.
 */

const TAILLE = 168;
const RAYON = TAILLE / 2;

/** Les jetons de la palette, qui restent le meilleur premier choix. */
const PALETTE: [string, string][] = [
  ["var(--candy-p1)", "bleu joueur"],
  ["var(--candy-p2)", "rose joueur"],
  ["var(--candy-win)", "vert gagné"],
  ["var(--candy-lose)", "rouge perdu"],
  ["var(--candy-gold)", "or"],
  ["var(--candy-magic)", "magie"],
];

/** L'API n'existe que sur les navigateurs Chromium — d'où le typage minimal. */
interface Pipette {
  open: () => Promise<{ sRGBHex: string }>;
}

/**
 * Une couleur telle que le navigateur la rend, jetons compris.
 *
 * `lireCouleur` ne sait pas résoudre `var(--candy-p1)` ni `rebeccapurple` : ce
 * sont des noms que seule la feuille de style connaît. On les fait donc
 * résoudre par une sonde posée dans la page, qui hérite des variables du
 * thème en cours — et rend donc la bonne couleur en clair comme en sombre.
 *
 * La sonde est posée et retirée dans le même souffle : elle ne touche jamais
 * l'arbre que React rend, et deux appels de suite donnent le même résultat.
 * C'est ce qui permet de l'appeler depuis un `useMemo` plutôt que d'un effet,
 * lequel obligerait à un second rendu à chaque frappe dans le champ.
 */
function resoudre(css: string): Rvb | null {
  const direct = lireCouleur(css);
  if (direct) return direct;
  if (typeof document === "undefined") return null;

  const sonde = document.createElement("span");
  sonde.style.color = css;
  // Une valeur que le parseur refuse laisse la propriété vide : c'est ainsi
  // qu'on distingue une faute de frappe d'une couleur qu'on ne connaît pas.
  if (sonde.style.color === "") return null;
  sonde.style.display = "none";
  document.body.appendChild(sonde);
  const lu = getComputedStyle(sonde).color;
  sonde.remove();
  return lireCouleur(lu);
}

function Pastille({ couleur, titre, choisie, onClick }: { couleur: string; titre: string; choisie?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={titre}
      aria-label={titre}
      onClick={onClick}
      className="h-7 w-7 shrink-0 rounded-lg border-2 transition-transform hover:scale-110"
      style={{ background: couleur, borderColor: choisie ? "var(--candy-gold)" : "var(--border)" }}
    />
  );
}

export function ChampCouleur({
  libelle,
  cle,
  quoi,
  valeur,
  onChange,
  voisines = [],
}: {
  libelle: string;
  /** Même rôle que sur les autres contrôles : « ta couleur » revient d'un bloc à l'autre. */
  cle?: string;
  quoi: string;
  valeur: string;
  onChange: (v: string) => void;
  /** Les autres couleurs du même bloc : c'est d'elles que celle-ci doit se détacher. */
  voisines?: { nom: string; valeur: string }[];
}) {
  const [ouvert, setOuvert] = useState(false);
  const toile = useRef<HTMLCanvasElement>(null);
  const attrape = useRef(false);

  /*
   * Le serveur n'a pas de feuille de style à interroger, et le premier rendu
   * du client doit lui ressembler à la virgule près sous peine d'erreur
   * d'hydratation. D'où ce drapeau, de la même facture que celui du brouillon :
   * faux au rendu serveur, vrai dès que la page vit.
   */
  const surLeClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // Rien n'est résolu tant que la roue est fermée. Chaque résolution est un
  // calcul de style forcé, et le panneau d'apparence porte quatre champs qui
  // en demandaient chacun quatre — seize à chaque frappe dans un champ de
  // texte, pour des chiffres que personne ne regardait.
  const actif = surLeClient && ouvert;
  const rvb = useMemo(() => (actif ? resoudre(valeur) : null), [actif, valeur]);
  const fond = useMemo(() => (actif ? resoudre("var(--background)") : null), [actif]);

  // `voisines` est reconstruit à chaque rendu du parent : le comparer par son
  // contenu, et non par sa référence, évite de tout recalculer pour rien.
  const signatureDesVoisines = JSON.stringify(voisines);
  const voisinesRvb = useMemo(() => {
    if (!actif) return [];
    return (JSON.parse(signatureDesVoisines) as { nom: string; valeur: string }[])
      .map(({ nom, valeur: v }) => {
        const c = resoudre(v);
        return c ? { nom, rvb: c } : null;
      })
      .filter((x): x is { nom: string; rvb: Rvb } => x !== null);
  }, [actif, signatureDesVoisines]);

  const tsl = rvb ? versTsl(rvb) : null;

  const poserTsl = useCallback((suite: Tsl) => onChange(enHex(versRvb(suite))), [onChange]);

  // La roue se redessine quand la luminosité change : c'est une tranche du
  // cône, et la montrer à une clarté qui n'est pas la sienne ferait choisir
  // une couleur qu'on n'aurait pas vue.
  useEffect(() => {
    if (!ouvert) return;
    const c = toile.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const clarte = tsl?.luminosite ?? 50;
    const img = ctx.createImageData(TAILLE, TAILLE);
    for (let y = 0; y < TAILLE; y++) {
      for (let x = 0; x < TAILLE; x++) {
        const i = (y * TAILLE + x) * 4;
        const d = Math.hypot(x - RAYON, y - RAYON);
        if (d > RAYON) {
          img.data[i + 3] = 0;
          continue;
        }
        const { r, v, b } = versRvb(couleurAuPoint(x, y, RAYON, clarte));
        img.data[i] = r;
        img.data[i + 1] = v;
        img.data[i + 2] = b;
        // Le dernier pixel du bord passe en fondu, sans quoi le disque a des
        // marches d'escalier sur tout son pourtour.
        img.data[i + 3] = Math.round(Math.min(1, RAYON - d) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [ouvert, tsl?.luminosite]);

  // Le paramètre s'appelle `ev` et non `e` : `viser(e)` a la forme d'un
  // « auteur(e) », et le garde qui tient l'écriture épicène le refuse — à
  // raison, puisqu'il ne peut pas savoir qu'il lit du code.
  const viser = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    poserTsl(couleurAuPoint(ev.clientX - r.left, ev.clientY - r.top, RAYON, tsl?.luminosite ?? 50));
  };

  const pipette = typeof window !== "undefined" && "EyeDropper" in window;
  const prendreLaPipette = async () => {
    try {
      const Classe = (window as unknown as { EyeDropper: new () => Pipette }).EyeDropper;
      const { sRGBHex } = await new Classe().open();
      onChange(sRGBHex);
    } catch {
      // Échap pendant la prise : rien à signaler, on n'a rien changé.
    }
  };

  const curseur = tsl ? positionSurLaRoue(tsl, RAYON) : null;
  const rapportAuFond = rvb && fond ? contraste(rvb, fond) : null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-black">{libelle}</span>
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={valeur}
            onChange={(e) => onChange(e.target.value)}
            aria-label={cle ? `${libelle} — ${cle}` : libelle}
            className="w-32 rounded-lg border-2 border-border bg-card px-2 py-1 text-right font-mono text-[calc(0.7rem*var(--echelle-texte,1))]"
          />
          <button
            type="button"
            onClick={() => setOuvert((o) => !o)}
            aria-expanded={ouvert}
            aria-label={`${libelle} — ${ouvert ? "fermer" : "ouvrir"} la roue chromatique`}
            title="La roue chromatique"
            className="h-7 w-7 shrink-0 rounded-lg border-2"
            style={{ background: valeur, borderColor: ouvert ? "var(--candy-gold)" : "var(--border)" }}
          />
        </div>
      </div>
      <p className="text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{quoi}</p>

      {ouvert && (
        <div className="mt-2 flex flex-col gap-3 rounded-xl border-2 border-border bg-card/60 p-3">
          <div className="flex justify-center">
            <div className="relative" style={{ width: TAILLE, height: TAILLE }}>
              {/* La roue est une aide au geste, pas le seul chemin : les trois
                  curseurs en dessous font le même travail au clavier, et c'est
                  eux que porte l'étiquette. */}
              <canvas
                ref={toile}
                width={TAILLE}
                height={TAILLE}
                aria-hidden="true"
                className="cursor-crosshair rounded-full"
                onPointerDown={(ev) => {
                  attrape.current = true;
                  ev.currentTarget.setPointerCapture(ev.pointerId);
                  viser(ev);
                }}
                onPointerMove={(ev) => attrape.current && viser(ev)}
                onPointerUp={() => {
                  attrape.current = false;
                }}
              />
              {curseur && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-4 w-4 rounded-full border-2 border-white shadow"
                  style={{ left: curseur.x - 8, top: curseur.y - 8, boxShadow: "0 0 0 1px #000" }}
                />
              )}
            </div>
          </div>

          {tsl ? (
            <>
              <CurseurValeur libelle="teinte" cle={`${cle}-roue`} valeur={Math.round(tsl.teinte)} min={0} max={359} pas={1} unite="°" onChange={(teinte) => poserTsl({ ...tsl, teinte })} />
              <CurseurValeur libelle="saturation" cle={`${cle}-roue`} valeur={Math.round(tsl.saturation)} min={0} max={100} pas={1} unite="%" onChange={(saturation) => poserTsl({ ...tsl, saturation })} />
              <CurseurValeur libelle="clarté" cle={`${cle}-roue`} valeur={Math.round(tsl.luminosite)} min={0} max={100} pas={1} unite="%" onChange={(luminosite) => poserTsl({ ...tsl, luminosite })} />
            </>
          ) : (
            <p className="text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
              Cette valeur n&apos;est pas une couleur que le navigateur sait rendre — la roue attend
              qu&apos;elle le devienne.
            </p>
          )}

          <div className="flex flex-col gap-1">
            <span className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.15em] text-muted-foreground">
              Les jetons du jeu
            </span>
            <div className="flex flex-wrap gap-1">
              {PALETTE.map(([jeton, nom]) => (
                <Pastille key={jeton} couleur={jeton} titre={nom} choisie={valeur === jeton} onClick={() => onChange(jeton)} />
              ))}
            </div>
          </div>

          {tsl && (
            <div className="flex flex-col gap-1">
              <span className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.15em] text-muted-foreground">
                Ce qui s&apos;accorde
              </span>
              <div className="flex flex-wrap gap-1">
                {harmonies(tsl).map(({ nom, tsl: t }) => {
                  const hex = enHex(versRvb(t));
                  return <Pastille key={nom} couleur={hex} titre={`${nom} — ${hex}`} onClick={() => onChange(hex)} />;
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1 text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
            {rapportAuFond !== null && (
              <p>
                Sur le fond : <strong style={{ color: "var(--candy-gold)" }}>{rapportAuFond.toFixed(1)}:1</strong>{" "}
                — {lisibilite(rapportAuFond)}.
              </p>
            )}
            {rvb &&
              voisinesRvb.map(({ nom, rvb: autre }) => {
                const s = separation(rvb, autre);
                return (
                  <p key={nom}>
                    Face à {nom} : <strong style={{ color: "var(--candy-gold)" }}>{s.verdict}</strong>
                    {s.parLaTeinteSeule && " — mais par la teinte seule, ce que tout le monde ne distingue pas"}.
                  </p>
                );
              })}
          </div>

          {pipette ? (
            <button
              type="button"
              onClick={prendreLaPipette}
              className="self-start rounded-lg border-2 border-border bg-card px-2 py-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-bold text-muted-foreground"
            >
              prendre une couleur à l&apos;écran
            </button>
          ) : (
            <p className="text-[calc(0.65rem*var(--echelle-texte,1))] text-muted-foreground">
              La pipette n&apos;existe que sur Chrome et Edge — ce navigateur ne la propose pas.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
