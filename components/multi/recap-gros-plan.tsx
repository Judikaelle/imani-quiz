"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { titreDAutocollant } from "@/lib/album/traduire";
import { type CSSProperties, type ReactNode, useMemo } from "react";
import { texteDEmote } from "@/components/figure/bulle-d-emote";
import { FigureDuJoueur } from "@/components/figure/figure";
import { reducedMotion } from "@/components/quiz/use-count-up";
import { playerName } from "@/lib/duel/display";
import { emoteAMontrer } from "@/lib/figure/emotes";
import { figureDe } from "@/lib/figure/figure";
import { readMasquerEmotes, SETTINGS_DEFAULTS } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import {
  BANNIERE_DE_MS,
  CAMERA_DU_SACRE_MS,
  CLASSE_MS,
  classementFinal,
  CONFETTIS_DE_MS,
  COURONNE_DE_MS,
  COURONNE_MS,
  type EmoteDuRecap,
  emotesDe,
  ENTREE_MS,
  ENVOL_MS,
  etatA,
  EXPLOIT_MS,
  FAMILLE_DU_COLLANT,
  LUMIERE_DE_MS,
  LUMIERE_MS,
  type Manche,
  OUVERTURE_CHUTE_MS,
  OUVERTURE_MS,
  OUVERTURE_POSE_MS,
  SACRE_MS,
  type Temps,
  valeur,
} from "@/lib/multi/recap-gros-plan";

/**
 * Le Récap en gros plan, à l'écran (lib/multi/recap-gros-plan.ts) : une
 * fonction du temps écoulé depuis son début, comme tout le projecteur.
 *
 * La scène fait 1600 × 900 unités, et une unité vaut 1/1600 de sa largeur
 * (`U`, en cqw) : tout grandit avec l'écran. À gauche, la FENÊTRE de la
 * courbe, que la caméra parcourt ; à droite, la colonne des cartes, qui ne
 * bouge jamais — pendant un gros plan, on a sous les yeux à la fois le
 * croisement et la question qui l'a fait. Puis, au sacre, le classement final
 * prend la place des cartes.
 */

const L = 1600;
const H = 900;
const ZONE = { x0: 120, x1: 960, y0: 90, y1: 800 };
const FENETRE = 1085;
/** Où la caméra amène le croisement : à gauche, pour laisser les noms à droite. */
const VISEE = { x: 470, y: 440 };
const VISEE_SACRE = { x: 560, y: 500 };
const VISEE_OUV = { x: 520, y: 470 };
const COLONNE = { x: 1115, y0: 40, pas: 212 };
const ZOOM = 2.6;
const ZOOM_SACRE = 2.1;
const ZOOM_OUV = 1.8;

const U = (v: number) => `${(v / 16).toFixed(3)}cqw`;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const prog = (t: number, a: number, d: number) => clamp((t - a) / d);
const doux = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const sortie = (p: number) => 1 - (1 - p) ** 3;
const rebond = (p: number) => (p >= 1 ? 1 : 1 - Math.cos(p * Math.PI * 2.5) * (1 - p) ** 2);

/** Placé au point (x, y) de la scène, en unités. */
const place = (x: number, y: number, extra = "", base = "translate(-50%, -50%)"): CSSProperties => ({
  left: U(x),
  top: U(y),
  transform: `${base} ${extra}`,
});

/** Des couleurs de fil distinctes : celle de la figure, sinon la première libre. */
const DE_REPLI = ["ff5fa8", "1fb8de", "9be15d", "ff9a3d", "a46bff", "2ee6c8", "ff5a63", "e8dcff", "ffc63d", "6d8bff"];
function couleursDes(joueurs: string[], avatarDe: (u: string) => string | null): string[] {
  const prises = new Set<string>();
  return joueurs.map((u) => {
    const propre = figureDe(avatarDe(u), u).couleur;
    const c = !prises.has(propre) && propre !== "3b4466" ? propre : (DE_REPLI.find((x) => !prises.has(x)) ?? propre);
    prises.add(c);
    return `#${c}`;
  });
}

/** La couleur de chaque famille d'autocollants, comme dans l'album. */
const TEINTE_DE_FAMILLE = { exploit: "#ffd36b", ensemble: "#9ee6c9", gaffe: "#ffb0b5" } as const;
const teinteDe = (c: keyof typeof FAMILLE_DU_COLLANT) => ({ background: TEINTE_DE_FAMILLE[FAMILLE_DU_COLLANT[c]] });

const PARTICULES: Record<string, string> = { "😂": "HA", "😭": "💧", "🎉": "✨", "🔥": "✨", GG: "✨" };
const estUnSeulSigne = (texte: string) => !/[a-zA-Zé]/.test(texte);

export function RecapGrosPlan({
  M,
  T,
  t,
  username,
  avatarDe,
  classement,
}: {
  M: Manche;
  T: Temps;
  /** Le temps écoulé depuis le début du récap. */
  t: number;
  username: string;
  avatarDe: (u: string) => string | null;
  /** Le classement de la partie, celui de la page de fin. */
  classement: { username: string; rang: number }[];
}) {
  const tr = useT();
  const rg = tr.multi.recap;
  const mouvement = useMemo(() => !reducedMotion(), []);
  // L'écran se redessine à chaque image, et `avatarDe` avec lui : on tient les couleurs par les avatars eux-mêmes.
  const cleAvatars = M.joueurs.map((u) => avatarDe(u) ?? "").join("\n");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const couleurs = useMemo(() => couleursDes(M.joueurs, avatarDe), [M.joueurs, cleAvatars]);
  // Les emotes que le récap fait dire aux figures passent par la même règle
  // que celles de la partie : « Masquer les emotes des autres » ne laisse que
  // les miennes.
  const masquerEmotes = useReglage(readMasquerEmotes, SETTINGS_DEFAULTS.masquerEmotes);
  const emotes = useMemo(
    () => emotesDe(M, T, rg).filter((e) => emoteAMontrer(e.texte, M.joueurs[e.p], username, masquerEmotes) !== null),
    [M, T, rg, username, masquerEmotes],
  );
  const lignes = useMemo(() => classementFinal(M, classement, rg), [M, classement, rg]);
  const nom = (p: number) => playerName(M.joueurs[p]);
  const Q = M.Q;
  // Sans mouvement, le récap s'affiche fini : la courbe entière et le classement.
  const tt = mouvement ? t : T.fin;

  const E = etatA(M, T, tt, mouvement);
  const qt = Math.min(Q, E.qt);
  const bi = E.b;
  const b = bi !== null ? M.bascules[bi] : null;
  const k = E.k;
  const XMAX = E.xmax;
  const VMAX = E.vmax;
  const X = (q: number) => ZONE.x0 + (q / XMAX) * (ZONE.x1 - ZONE.x0);
  const Y = (v: number) => ZONE.y1 - (v / VMAX) * (ZONE.y1 - ZONE.y0);
  const pt = (q: number, v: number) => ({ x: X(q), y: Y(v) });
  const chemin = (p: number, q0: number, q1: number) => {
    const qs = [q0];
    for (let q = Math.floor(q0) + 1; q < q1; q++) qs.push(q);
    qs.push(q1);
    return qs.map((q) => pt(q, valeur(M, p, q)));
  };
  const trace = (pts: { x: number; y: number }[]) => pts.map((a, i) => `${i ? "L" : "M"}${a.x.toFixed(1)},${a.y.toFixed(1)}`).join(" ");

  // Le sacre, et la première prise de tête : leur temps, et leur caméra.
  const us = E.us;
  const sac = us >= 0;
  const ks = sac && mouvement ? sortie(prog(us, CAMERA_DU_SACRE_MS, 800)) * (1 - doux(prog(us, SACRE_MS - 800, 800))) : 0;
  const uo = E.uo;
  const premier = M.premier;
  const ouvre = uo >= 0 && uo < OUVERTURE_MS && premier !== null;
  const ko = ouvre && mouvement ? sortie(prog(uo, 0, 500)) * (1 - doux(prog(uo, OUVERTURE_MS - 550, 550))) : 0;
  const kc = b ? k : sac ? ks : ko;

  // En gros plan, la courbe grossit ; traits, figures et noms beaucoup moins
  // (contre-zoom) — sinon un trait fin devenait une bande qui cachait sa voisine.
  const z = 1 + ((b ? ZOOM : sac ? ZOOM_SACRE : ZOOM_OUV) - 1) * doux(kc);
  const contre = 1 / z ** 0.6;
  const epais = 1 / z ** 0.5;
  const chute = b !== null && b.victime === null;
  const brillent = b ? (chute ? b.qui.slice(1) : [b.heros]) : sac ? M.gagnants : ouvre ? [premier!.p] : [];
  // À égalité (« rejoint »), personne ne recule : la tête se partage.
  const tombent = b ? (chute ? [b.heros] : b.type === "rejoint" ? [] : [b.victime!]) : [];
  const ech = M.n >= 7 ? 0.32 : M.n >= 5 ? 0.36 : 0.42;
  const depuis = E.depuis;
  const passe = depuis >= 0;
  const groupe = b && b.type === "rejoint" ? [b.victime!, b.heros] : sac ? M.gagnants : [];

  // ---------- Les joueurs : fil, figure, nom ----------
  const tetes: { x: number; y: number; demi: number }[] = [];
  const points: { x: number; y: number; montre: boolean }[] = [];
  const joueurs = M.joueurs.map((_, p) => {
    const concerne = b ? b.qui.includes(p) : sac ? M.gagnants.includes(p) : ouvre && p === premier!.p;
    const brille = brillent.includes(p);
    const tombe = tombent.includes(p);
    const a = pt(qt, valeur(M, p, qt));
    const montre = b ? concerne && k > 0.02 : sac ? concerne && us > 200 : concerne && ko > 0.02;
    let s = ech * contre;
    let haut = 0;
    let rot = 0;
    let filtre = "";
    if (brille) {
      s *= 1 + (sac || ouvre ? 0.75 : 0.35) * kc;
      if (b && passe && depuis < 520) haut = Math.sin((Math.PI * depuis) / 520) * 42 * contre;
    }
    if (ouvre && concerne) {
      const dl = uo - OUVERTURE_POSE_MS;
      if (dl >= 0 && dl < 460) haut = Math.sin((Math.PI * dl) / 460) * 30 * contre;
    }
    if (sac && concerne) {
      const dl = us - (COURONNE_DE_MS + 220 * M.gagnants.indexOf(p) + COURONNE_MS);
      if (dl >= 0 && dl < 460) haut = Math.sin((Math.PI * dl) / 460) * 34 * contre;
    }
    if (tombe && passe) {
      const r = sortie(clamp(depuis / 400));
      s *= 1 - 0.15 * r;
      rot = -10 * r;
      filtre = `grayscale(${(0.75 * r).toFixed(2)}) brightness(${(1 - 0.2 * r).toFixed(2)})`;
    }
    // À égalité, les figures du groupe se mettent côte à côte.
    const ecart = groupe.length > 1 && groupe.includes(p) ? (groupe.indexOf(p) - (groupe.length - 1) / 2) * 46 * contre * (b ? clamp(depuis / 300) : 1) : 0;
    const x = a.x + ecart;
    const opacite = montre ? (b ? clamp(k * 1.5) : sac ? clamp((us - 200) / 400) : clamp(ko * 1.5)) : 0;
    tetes[p] = { x, y: a.y - haut - 44 * s, demi: 50 * s };
    points[p] = { x, y: a.y, montre };
    // Le nom va du côté de sa figure dans la paire : à gauche pour celle de gauche.
    const aGauche = montre && ((groupe.length > 1 && groupe.indexOf(p) === 0) || (b !== null && !groupe.length && (chute ? p === b.heros : p === b.victime)));
    const cote = aGauche ? -1 : 1;
    const apresFigures = 30 + (groupe.length > 1 ? 23 * (groupe.length - 1) : 0);
    const cache = ((b !== null || ouvre) && !concerne && kc > 0.3) || (sac && !concerne && ks > 0.3);
    const enTete = qt > 0 && M.S.every((_, o) => valeur(M, o, qt) <= valeur(M, p, qt) + 1e-9);
    return {
      p,
      a,
      x,
      s,
      haut,
      rot,
      filtre,
      montre,
      opacite,
      brille,
      concerne,
      cote,
      nomX: a.x + cote * (montre || (sac && us > 150) ? apresFigures : 16) * contre,
      nomY: a.y,
      cache,
      enTete,
      nomOpacite: b || sac || ouvre ? (concerne ? 1 : clamp(1 - kc * 3)) : 1,
    };
  });

  // Les noms au bout des fils, écartés pour ne pas se recouvrir ; jamais sous le sol du graphe.
  const nomsY: number[] = joueurs.map((j) => j.nomY);
  for (const cote of [-1, 1]) {
    const pile = joueurs.filter((j) => j.cote === cote && !j.cache).sort((a, z2) => a.nomY - z2.nomY);
    const ys = pile.map((j) => j.nomY);
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 30 * contre);
    let derive = ys.length ? (ys.reduce((a, v) => a + v, 0) - pile.reduce((a, j) => a + j.nomY, 0)) / ys.length : 0;
    if (ys.length) {
      const depasse = ys[ys.length - 1] - derive * 0.5 - (Y(0) - 14 * contre);
      if (depasse > 0) derive += depasse * 2;
    }
    pile.forEach((j, i) => (nomsY[j.p] = ys[i] - derive * 0.5));
  }

  // ---------- La caméra ----------
  let camera: { P: { x: number; y: number }; vise: { x: number; y: number }; e: number } | null = null;
  if (b && k > 0.001) camera = { P: pt(b.qf, b.yv), vise: VISEE, e: doux(k) };
  else if (ouvre && ko > 0.001) camera = { P: pt(premier!.q, M.S[premier!.p][premier!.q]), vise: VISEE_OUV, e: doux(ko) };
  else if (sac && ks > 0.001) {
    const ps = M.gagnants.map((w) => pt(Q, M.S[w][Q]));
    camera = { P: { x: ps.reduce((a, q) => a + q.x, 0) / ps.length, y: ps.reduce((a, q) => a + q.y, 0) / ps.length }, vise: VISEE_SACRE, e: doux(ks) };
  }
  const monde: CSSProperties = camera
    ? {
        transformOrigin: `${U(camera.P.x)} ${U(camera.P.y)}`,
        transform: `translate(${U((camera.vise.x - camera.P.x) * camera.e)}, ${U((camera.vise.y - camera.P.y) * camera.e)}) scale(${z.toFixed(3)})`,
      }
    : {};

  // ---------- Les couronnes ----------
  const couronneeTete = (o: number) =>
    (ouvre && o === premier!.p && uo >= OUVERTURE_CHUTE_MS) ||
    (b !== null && b.type !== "chute" && o === b.heros && depuis >= 0) ||
    (sac && M.gagnants.includes(o) && us >= COURONNE_DE_MS + 220 * M.gagnants.indexOf(o));
  let saut: CSSProperties | null = null;
  if (b && b.type !== "chute" && depuis >= 0 && k > 0.05) {
    // De la tête doublée à celle qui passe devant, en arc vers la gauche (à égalité, elle tombe d'en haut).
    const e = doux(clamp(depuis / 620));
    const hh = tetes[b.heros];
    const hv = b.type === "rejoint" ? { x: hh.x + 40 * contre, y: hh.y - 180 * contre } : tetes[b.victime!];
    const x = lerp(hv.x, hh.x, e) - (Math.sin(Math.PI * e) * 46 + (1 - e) * 18) * contre;
    const y = lerp(hv.y, hh.y, e) - Math.sin(Math.PI * e) * 90 * contre;
    const pose = depuis > 620 ? Math.sin(Math.PI * clamp((depuis - 620) / 240)) : 0;
    const bob = depuis > 860 ? Math.sin(tt / 300) * 3 * contre : 0;
    const g = contre * (1 + 0.35 * Math.sin(Math.PI * e));
    saut = {
      ...place(x, y + bob, `scale(${(g * (1 + 0.2 * pose)).toFixed(3)}, ${(g * (1 - 0.25 * pose)).toFixed(3)}) rotate(${(360 * e).toFixed(1)}deg)`, "translate(-50%, -100%)"),
      opacity: clamp(k * 2),
    };
  } else if (ouvre && uo >= OUVERTURE_CHUTE_MS && tetes[premier!.p]) {
    // La première couronne : elle tombe du haut en tournoyant, se pose en s'écrasant, puis dodeline.
    const h0 = tetes[premier!.p];
    const p2 = clamp((uo - OUVERTURE_CHUTE_MS) / (OUVERTURE_POSE_MS - OUVERTURE_CHUTE_MS));
    const dl = uo - OUVERTURE_POSE_MS;
    const ecrase = dl >= 0 && dl < 260 ? Math.sin((Math.PI * dl) / 260) : 0;
    const bob = dl > 260 ? Math.sin(tt / 300) * 3 * contre : 0;
    const sc = contre * lerp(1.8, 1, sortie(p2));
    const rot = p2 < 1 ? -450 * (1 - sortie(p2)) : Math.sin(tt / 420) * 5;
    saut = {
      ...place(h0.x, lerp(h0.y - 260 * contre, h0.y, p2 * p2) + bob, `scale(${(sc * (1 + 0.28 * ecrase)).toFixed(3)}, ${(sc * (1 - 0.32 * ecrase)).toFixed(3)}) rotate(${rot.toFixed(1)}deg)`, "translate(-50%, -100%)"),
      opacity: clamp(ko * 2),
    };
  }
  // La couronne sur le point de qui mène, une fois donnée.
  const donnee = premier && T.premier !== null ? T.premier + OUVERTURE_POSE_MS : M.bascules[0] ? T.t0[0] + ENTREE_MS + T.uc[0] : Infinity;
  let couronnePoint: CSSProperties | null = null;
  if (tt >= donnee && qt > 0) {
    const qPrec = Math.max(0, Math.ceil(qt) - 1);
    const chef = M.joueurs.map((_, p) => p).sort((x, y) => valeur(M, y, qt) - valeur(M, x, qt) || M.S[y][qPrec] - M.S[x][qPrec])[0];
    const P = points[chef];
    const surTete = P.montre;
    const deja = (P.montre && couronneeTete(chef)) || (sac && M.gagnants.includes(chef));
    const x = surTete ? tetes[chef].x : P.x;
    const y = surTete ? tetes[chef].y : P.y - 9 * contre;
    couronnePoint = {
      ...place(x, y, `scale(${(contre * (surTete ? 1 : 0.72)).toFixed(3)}) rotate(${(Math.sin(tt / 420) * 5).toFixed(1)}deg)`, "translate(-50%, -100%)"),
      opacity: deja ? 0 : 1,
    };
  }

  // ---------- Le médaillon : qui passe devant, en grand, puis vers sa carte ----------
  const enExploit = b !== null && depuis >= 0 && depuis < EXPLOIT_MS && k > 0.05;
  let medaillon: ReactNode = null;
  if (enExploit && b && bi !== null) {
    const camF = pt(b.qf, b.yv);
    const camE = doux(k);
    const ecran = (x: number, y: number) => ({ x: camF.x + (x - camF.x) * z + (VISEE.x - camF.x) * camE, y: camF.y + (y - camF.y) * z + (VISEE.y - camF.y) * camE });
    const hEc = ecran(tetes[b.heros].x, tetes[b.heros].y + 26 * contre);
    const centre = { x: 520, y: 360 };
    const cible = { x: COLONNE.x + 22, y: COLONNE.y0 + bi * COLONNE.pas + 22 };
    const vol = doux(clamp((depuis - ENVOL_MS) / (EXPLOIT_MS - ENVOL_MS)));
    const x0 = lerp(hEc.x, centre.x, sortie(clamp(depuis / 450)));
    const y0 = lerp(hEc.y, centre.y, sortie(clamp(depuis / 450)));
    const x = lerp(x0, cible.x, vol);
    const y = lerp(y0, cible.y, vol) - Math.sin(Math.PI * vol) * 120;
    const sc = lerp(0.15, 1, rebond(clamp(depuis / 450))) * lerp(1, 0.2, vol);
    const c = M.coups[b.q - 1][b.heros];
    const mise = c.mise ? CONFIDENCE_BY_VALUE[c.mise] : null;
    const titre = b.type === "chute" ? rg.medChute(nom(b.heros)) : b.type === "rejoint" ? rg.medRejoint(nom(b.heros), nom(b.victime!)) : rg.medPasse(nom(b.heros));
    medaillon = (
      <div className="recap-gp-medaillon" style={place(x, y, `scale(${sc.toFixed(3)}) rotate(${(Math.sin(depuis / 260) * 4 - vol * 20).toFixed(1)}deg)`)}>
        <div className="recap-gp-rayons" style={{ rotate: `${(depuis / 12).toFixed(1)}deg` }} />
        <div className="recap-gp-rond" style={{ background: couleurs[b.heros] }}>
          <FigureDuJoueur avatar={avatarDe(M.joueurs[b.heros])} joueur={M.joueurs[b.heros]} className="block size-full" cadrage="serre" vivante />
        </div>
        <div className="recap-gp-ruban" style={{ opacity: 1 - clamp(vol * 3) }}>
          <b style={{ background: couleurs[b.heros] }}>{titre}</b>
          <span className="recap-gp-etiquette" style={teinteDe(b.raison.collant)}>
            {b.decisif ? "👑 " : ""}
            {titreDAutocollant(tr, b.raison.collant)} · {rg.q(b.q)}
          </span>
          <span className="recap-gp-sa-reponse">
            {c.juste ? "✓" : "✗"} {rg.citeReponse(c.choix ?? rg.pasDeReponse)}{mise ? ` · ${mise.emoji} ${tr.commun.certitudes[mise.value]}` : ""} · {c.pts >= 0 ? "+" : ""}
            {c.pts}
          </span>
        </div>
      </div>
    );
  }

  // ---------- Les emotes ----------
  const couronnee = (o: number) => (sac && M.gagnants.includes(o)) || (ouvre && o === premier!.p) || (b !== null && b.type !== "chute" && o === b.heros && depuis >= 0);
  const visibles = joueurs.filter((j) => j.opacite > 0.3).map((j) => j.p);
  const bulles = M.joueurs.map((_, p) => {
    const em: EmoteDuRecap | undefined = emotes.find((x) => x.p === p && tt >= x.t0 && tt < x.t0 + x.duree);
    if (!em || joueurs[p].opacite <= 0.3) return null;
    const d = tt - em.t0;
    const f = d / em.duree;
    const seul = estUnSeulSigne(em.texte) || em.texte === "GG";
    // Les tests portent sur le texte brut (français) ; la bulle, elle, se lit dans la langue.
    const affiche = texteDEmote(tr.collection.emotes, em.texte);
    const sc = f < 0.09 ? lerp(0.3, 1.1, f / 0.09) : f < 0.16 ? lerp(1.1, 0.97, (f - 0.09) / 0.07) : f < 0.22 ? lerp(0.97, 1, (f - 0.16) / 0.06) : 1;
    const op = f < 0.09 ? f / 0.09 : f > 0.85 ? 1 - (f - 0.85) / 0.15 : 1;
    // La grappe : les figures voisines partagent une hauteur de bulle, au-dessus de la plus haute tête.
    const grappe = visibles.filter((o) => Math.abs(tetes[o].x - tetes[p].x) < 170 * contre && Math.abs(tetes[o].y - tetes[p].y) < 150 * contre);
    const plusHaute = Math.min(...grappe.map((o) => tetes[o].y));
    const auDessus = (grappe.some(couronnee) ? 60 : 26) * contre;
    const bord = Math.max(...grappe.concat(visibles.filter((o) => Math.abs(tetes[o].x - tetes[p].x) < 30 * contre)).map((o) => tetes[o].demi)) + 4 * contre;
    const ancreX = tetes[p].x + em.cote * bord;
    const haut = plusHaute - auDessus;
    const part = PARTICULES[em.texte];
    // Les particules : « HA » et étincelles au-dessus de la bulle, larmes sous la figure.
    const lb = (seul ? 40 : affiche.length * 13 + 24) * contre * 1.15;
    const hb = (seul ? 40 : 28) * contre * 1.15;
    const centreB = ancreX + (em.cote < 0 ? -lb / 2 : em.cote > 0 ? lb / 2 : 0);
    const particules = part
      ? [0, 1, 2].map((i) => {
          const dd = (d - 150 - i * 220) / 900;
          if (dd < 0 || dd > 1) return null;
          const larme = part === "💧";
          const bx = larme ? tetes[p].x + (i - 1) * 9 * contre : centreB + (i - 1) * lb * 0.35 + (em.cote || i - 1) * sortie(dd) * 14 * contre;
          const by = larme ? tetes[p].y + (66 + sortie(dd) * 40) * contre : haut - hb - (10 + sortie(dd) * 40) * contre;
          return (
            <div
              key={i}
              className="recap-gp-particule"
              style={{ ...place(bx + (larme ? 0 : Math.sin(dd * 6 + i) * 6 * contre), by, `scale(${(contre * (larme ? 0.8 : 0.9)).toFixed(3)}) rotate(${((i - 1) * 12).toFixed(0)}deg)`), opacity: 1 - dd }}
            >
              {part}
            </div>
          );
        })
      : null;
    return {
      p,
      texte: em.texte,
      bulle: (
        <div
          key={`bulle-${p}`}
          className="recap-gp-emote"
          data-seul={seul && em.texte !== "GG" ? "" : undefined}
          style={
            {
              ...place(ancreX, haut, `scale(${(sc * contre * 1.15).toFixed(3)})`, `translate(${em.cote < 0 ? -100 : em.cote > 0 ? 0 : -50}%, -100%)`),
              transformOrigin: `${em.cote < 0 ? 100 : em.cote > 0 ? 0 : 50}% 130%`,
              opacity: op,
              "--pointe": em.cote < 0 ? "calc(100% - 1.15cqw)" : em.cote > 0 ? "1.15cqw" : "50%",
            } as CSSProperties
          }
        >
          {affiche}
        </div>
      ),
      particules,
    };
  });
  const emoteDe = (p: number) => bulles[p]?.texte ?? null;

  // ---------- Le sacre : la lumière, les couronnes, les confettis, la bannière ----------
  const lumieres = M.gagnants.map((w) => {
    const pL = sac ? doux(clamp((us - LUMIERE_DE_MS) / LUMIERE_MS)) : 0;
    const vu = sac && us >= LUMIERE_DE_MS && us < LUMIERE_DE_MS + LUMIERE_MS + 700;
    if (!vu) return null;
    const pts = chemin(w, 0, Q);
    const longueurs = pts.slice(1).map((a, i) => Math.hypot(a.x - pts[i].x, a.y - pts[i].y));
    const total = longueurs.reduce((a, v) => a + v, 0);
    let reste = total * pL;
    let h = pts[0];
    for (let i = 0; i < longueurs.length; i++) {
      if (reste <= longueurs[i]) {
        const f = longueurs[i] ? reste / longueurs[i] : 0;
        h = { x: lerp(pts[i].x, pts[i + 1].x, f), y: lerp(pts[i].y, pts[i + 1].y, f) };
        break;
      }
      reste -= longueurs[i];
      h = pts[i + 1];
    }
    const fond = 1 - clamp((us - LUMIERE_DE_MS - LUMIERE_MS) / 700);
    const enCourse = us < LUMIERE_DE_MS + LUMIERE_MS;
    return { w, d: trace(pts), pL, fond, h, enCourse };
  });
  const couronnes = M.gagnants.map((w, i) => {
    const d = us - (COURONNE_DE_MS + 220 * i);
    if (!sac || d < 0) return null;
    const h = tetes[w];
    const p2 = clamp(d / COURONNE_MS);
    const dl = d - COURONNE_MS;
    const ecrase = dl >= 0 && dl < 260 ? Math.sin((Math.PI * dl) / 260) : 0;
    const bob = dl > 260 ? Math.sin(us / 320) * 3 * contre : 0;
    const rot = p2 < 1 ? -540 * (1 - sortie(p2)) : Math.sin(us / 420) * 5;
    const sc = contre * lerp(1.9, 1, sortie(p2));
    return { w, h, dl, style: place(h.x, lerp(h.y - 340 * contre, h.y, p2 * p2) + bob, `scale(${(sc * (1 + 0.28 * ecrase)).toFixed(3)}, ${(sc * (1 - 0.32 * ecrase)).toFixed(3)}) rotate(${rot.toFixed(1)}deg)`, "translate(-50%, -100%)") };
  });
  const sol = Y(0);
  const gx = X(Q);
  const gy = Math.min(...M.gagnants.map((w) => Y(M.S[w][Q])));
  const teintes = ["#ffc63d", "#fff3c4", "#ffeaf6", ...M.gagnants.map((w) => couleurs[w])];
  const confettis = sac
    ? Array.from({ length: 72 }, (_, kk) => {
        const d = us - CONFETTIS_DE_MS - (kk % 12) * 140;
        if (d < 0) return null;
        const s = d / 1000;
        const vit = 230 + (kk % 7) * 30;
        const x0 = clamp(gx - 300 + ((kk * 137) % 560), ZONE.x0 + 6, ZONE.x1 + 50);
        const y0 = gy - 280 - ((kk * 53) % 160);
        const yChute = y0 + s * vit;
        const pose = yChute >= sol - 3;
        const tas = sol - 3 - ((kk * 7) % 5) * 1.6;
        const x = x0 + (pose ? Math.sin(((sol - y0) / vit) * 3 + kk) * 22 : Math.sin(s * 3 + kk) * 22);
        const style = pose
          ? place(x, tas, `rotate(${(((kk * 37) % 50) - 25 + 90).toFixed(0)}deg) scale(${(contre * 0.9).toFixed(3)}, ${(contre * 0.55).toFixed(3)})`)
          : place(x, yChute, `rotate(${(s * (200 + kk * 13)).toFixed(0)}deg) scale(${(contre * Math.cos(s * 6 + kk)).toFixed(3)}, ${contre.toFixed(3)})`);
        return <div key={kk} className="recap-gp-confetti" style={{ ...style, background: teintes[kk % teintes.length] }} />;
      })
    : null;
  const noms = M.gagnants.map((w) => nom(w));
  const maxQ = Math.max(...M.S.map((s) => s[Q]));
  const db = us - BANNIERE_DE_MS;
  const banniere =
    sac && db >= 0 ? (
      <div
        className="recap-gp-banniere"
        data-recap-banniere=""
        style={{
          ...place(FENETRE / 2, 56, `scale(${(rebond(clamp(db / 450)) * (1 - 0.15 * clamp((us - (SACRE_MS - 700)) / 500))).toFixed(3)}) rotate(-2deg)`, "translate(-50%, 0)"),
          opacity: 1 - clamp((us - (SACRE_MS - 700)) / 500),
        }}
      >
        <b>{noms.length === 1 ? rg.gagne(noms[0]) : rg.exAequoBandeau(noms.slice(0, -1).join(", "), noms[noms.length - 1])}</b>
        <small>{rg.points(maxQ)}</small>
      </div>
    ) : null;
  const dob = uo - OUVERTURE_POSE_MS;
  const ouvTitre =
    ouvre && dob >= 0 && premier ? (
      <div
        className="recap-gp-banniere recap-gp-banniere--petite"
        style={{
          ...place(FENETRE / 2, 56, `scale(${(rebond(clamp(dob / 450)) * (1 - 0.15 * clamp((uo - (OUVERTURE_MS - 600)) / 500))).toFixed(3)}) rotate(-2deg)`, "translate(-50%, 0)"),
          opacity: 1 - clamp((uo - (OUVERTURE_MS - 600)) / 500),
        }}
      >
        <b>{rg.prendLaTeteBandeau(nom(premier.p))}</b>
        <small>
          {rg.q(premier.q)} · {M.coups[premier.q - 1][premier.p].juste ? "✓" : "✗"} · +{M.coups[premier.q - 1][premier.p].pts}
        </small>
      </div>
    ) : null;

  // L'éclair blanc au croisement, ou à la couronne qui se pose.
  const anneau = (x: number, y: number, d: number, duree: number, rmax: number, cle: string) => {
    if (d < 0 || d >= duree) return null;
    const avance = clamp(d / duree);
    return <circle key={cle} cx={x} cy={y} r={(10 + sortie(avance) * rmax) * contre} fill="none" stroke="#fff8e1" strokeWidth={7 * contre * (1 - avance)} opacity={1 - avance} />;
  };
  const ptC = b ? pt(b.qf, valeur(M, b.heros, b.qf)) : null;
  // La couronne de grains, au croisement.
  const grainsDe = ptC ?? (ouvre && premier ? tetes[premier.p] : null);
  const dtGrains = b ? depuis : ouvre ? uo - OUVERTURE_POSE_MS : -1;

  // Le classement final remplace les cartes, de la dernière place à la première.
  const tc = tt - T.classement;
  const hauteurDeLigne = Math.min(110, (H - 80) / Math.max(1, lignes.length) - 10);
  const pasG = [5, 10, 20, 25, 50].find((x) => VMAX / x <= 6) ?? 100;

  return (
    <div
      className="recap-gp"
      data-recap-gros-plan=""
      role="img"
      aria-label={rg.aria(M.bascules.map((x) => rg.ariaQuestion(x.q, x.raison.phrase)).join(" "), noms.length === 1 ? rg.ariaGagne(noms[0]) : rg.ariaExAequo(noms.join(", ")), maxQ)}
    >
      <div className="recap-gp-fenetre" style={{ width: U(FENETRE), height: U(H) }}>
        <div className="recap-gp-monde" style={{ width: U(L), height: U(H), ...monde }}>
          <svg className="recap-gp-calque" viewBox={`0 0 ${L} ${H}`} aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => {
              const v = i * pasG;
              if (v > VMAX) return null;
              return (
                <g key={i}>
                  <path d={`M${ZONE.x0},${Y(v)} L${ZONE.x1},${Y(v)}`} stroke="#ffeaf6" strokeOpacity=".08" strokeWidth={2} />
                  <text x={ZONE.x0 - 16} y={Y(v) + 7} fill="#b795d8" fontSize={22} fontWeight={800} textAnchor="end">
                    {v}
                  </text>
                </g>
              );
            })}
            {joueurs.map((j) => (
              <g key={j.p}>
                {qt > 0 && (
                  <path
                    d={trace(chemin(j.p, 0, qt))}
                    fill="none"
                    stroke={couleurs[j.p]}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={(M.joueurs[j.p] === username ? 5 : 4) * epais * (j.brille ? 1 + 0.6 * kc : 1)}
                  />
                )}
                {Array.from({ length: Q }, (_, i) => i + 1)
                  .filter((q) => q <= qt + 1e-6)
                  .map((q) => {
                    const a = pt(q, M.S[j.p][q]);
                    return <circle key={q} cx={a.x} cy={a.y} r={5 * contre} fill={couleurs[j.p]} stroke="#ffeaf6" strokeWidth={2} />;
                  })}
                {qt > 0 && !j.montre && <circle cx={j.a.x} cy={j.a.y} r={8 * contre} fill={couleurs[j.p]} stroke="#ffeaf6" strokeWidth={3} />}
              </g>
            ))}
            {grainsDe &&
              dtGrains >= 0 &&
              dtGrains < 650 &&
              Array.from({ length: 14 }, (_, i) => {
                const ang = (i / 14) * Math.PI * 2 + 0.2;
                const d = (12 + sortie(clamp(dtGrains / 650)) * 46) * contre;
                const fill = b ? (i % 3 === 2 ? "#ffc63d" : couleurs[chute ? (b.qui[1] ?? b.heros) : b.heros]) : i % 2 ? "#ffc63d" : "#fff3c4";
                return <circle key={i} cx={grainsDe.x + Math.cos(ang) * d} cy={grainsDe.y + Math.sin(ang) * d * 0.8} r={(1 - dtGrains / 650) * 6 * contre} fill={fill} />;
              })}
            {ptC && anneau(ptC.x, ptC.y, depuis, 520, 90, "croise")}
            {ouvre && premier && tetes[premier.p] && anneau(tetes[premier.p].x, tetes[premier.p].y, uo - OUVERTURE_POSE_MS, 600, 100, "premiere")}
            <defs>
              <filter id="recap-gp-flou" x="-2" y="-2" width="5" height="5">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>
            {lumieres.map(
              (l) =>
                l && (
                  <g key={`lumiere-${l.w}`}>
                    <path d={l.d} pathLength={1} fill="none" stroke="#fff3c4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={4 * epais} strokeDasharray={`${l.pL} 1`} opacity={l.fond} />
                    <circle cx={l.h.x} cy={l.h.y} r={l.enCourse ? 20 * contre : 20 * contre * l.fond * 1.8} fill="#ffe9a8" filter="url(#recap-gp-flou)" />
                    <circle cx={l.h.x} cy={l.h.y} r={6 * contre * (l.enCourse ? 1 : l.fond)} fill="#ffffff" />
                  </g>
                ),
            )}
            {couronnes.map(
              (c, i) =>
                c && (
                  <g key={`eclats-${i}`}>
                    {anneau(c.h.x, c.h.y, c.dl, 600, 110, `pose-${i}`)}
                    {c.dl >= 0 &&
                      c.dl < 900 &&
                      Array.from({ length: 16 }, (_, kk) => {
                        const avance = clamp(c.dl / 900);
                        const ang = (kk / 16) * Math.PI * 2;
                        const v = (60 + (kk % 4) * 22) * contre;
                        return (
                          <circle
                            key={kk}
                            cx={c.h.x + Math.cos(ang) * v * sortie(avance)}
                            cy={c.h.y + Math.sin(ang) * v * sortie(avance) * 0.8 + 90 * contre * avance * avance}
                            r={(1 - avance) * 6 * contre}
                            fill={kk % 3 ? "#ffc63d" : "#fff3c4"}
                          />
                        );
                      })}
                  </g>
                ),
            )}
          </svg>

          {Array.from({ length: Q }, (_, i) => i + 1).map((q) => (
            <div
              key={q}
              className={`recap-gp-question-n ${M.bascules.some((x) => x.q === q) ? "recap-gp-question-n--cle" : ""}`}
              title={M.textes[q - 1]}
              style={{ ...place(X(q), 812, `scale(${contre.toFixed(3)})`, "translate(-50%, 0)"), opacity: q > XMAX + 0.01 ? 0 : qt >= q - 0.01 ? 1 : 0.35 }}
            >
              <span>{rg.q(q)}</span>
              {Q <= 10 && <span className="recap-gp-sujet">{M.sujets[q - 1]}</span>}
            </div>
          ))}

          {M.bascules.map((bb, i) => {
            // La marque d'un basculement : le visage de qui l'a fait, au-dessus du croisement, après l'exploit.
            const c0 = T.t0[i] + ENTREE_MS + T.uc[i];
            const dm = tt - c0 - EXPLOIT_MS;
            if (dm < 0) return null;
            const P = pt(bb.qf, bb.yv);
            const c = b === bb ? contre : 1;
            const pop = rebond(clamp(dm / 420));
            const horsCamera = 1 - clamp(kc * 25);
            const courbePassee = sac ? 1 : clamp((qt - bb.q - 0.4) / 0.3);
            return (
              <div
                key={i}
                className="recap-gp-marque"
                style={{ ...place(P.x, P.y - 27 * c * pop, `scale(${(pop * c).toFixed(3)})`, "translate(-50%, -100%)"), background: couleurs[bb.heros], opacity: Math.min(horsCamera, courbePassee, bb.q === Q && sac ? 1 - clamp(us / 300) : 1) }}
              >
                <FigureDuJoueur avatar={avatarDe(M.joueurs[bb.heros])} joueur={M.joueurs[bb.heros]} className="block size-full" cadrage="serre" />
              </div>
            );
          })}

          {joueurs.map((j) => (
            <div
              key={j.p}
              className="recap-gp-acteur"
              data-recap-figure={j.montre ? M.joueurs[j.p] : undefined}
              style={{
                ...place(j.x, j.a.y - j.haut, `scale(${j.s.toFixed(3)}) rotate(${j.rot.toFixed(1)}deg)`),
                opacity: j.opacite,
                filter: j.filtre || undefined,
                zIndex: j.brille ? 36 : 30,
              }}
            >
              <FigureDuJoueur avatar={avatarDe(M.joueurs[j.p])} joueur={M.joueurs[j.p]} className="block size-full" cadrage="serre" vivante emote={emoteDe(j.p)} />
            </div>
          ))}

          {joueurs.map((j) => (
            <div
              key={j.p}
              className={`recap-gp-nom ${M.joueurs[j.p] === username ? "recap-gp-nom--moi" : ""}`}
              style={{
                ...place(j.nomX, nomsY[j.p], `scale(${contre.toFixed(3)})`, j.cote < 0 ? "translate(-100%, -50%)" : "translate(0, -50%)"),
                transformOrigin: j.cote < 0 ? "100% 50%" : "0 50%",
                background: couleurs[j.p],
                opacity: j.cache ? 0 : j.nomOpacite,
                fontSize: j.brille ? `${(1.15 + 0.3 * kc).toFixed(2)}cqw` : undefined,
              }}
            >
              {nom(j.p)}
            </div>
          ))}

          {saut && (
            <div className="recap-gp-couronne" aria-hidden="true" style={saut}>
              👑
            </div>
          )}
          {couronnePoint && (
            <div className="recap-gp-couronne" aria-hidden="true" style={couronnePoint}>
              👑
            </div>
          )}
          {couronnes.map(
            (c, i) =>
              c && (
                <div key={i} className="recap-gp-couronne" aria-hidden="true" style={{ ...c.style, opacity: 1 }}>
                  👑
                </div>
              ),
          )}
          {bulles.map((x) => x?.bulle)}
          {bulles.map((x) => x?.particules)}
          {confettis}
        </div>
        <div className="recap-gp-vignette" style={{ opacity: 0.85 * doux(kc) }} />
        {banniere}
        {ouvTitre}
      </div>

      {M.bascules.map((bb, i) => {
        // La carte claque dans la colonne quand le médaillon y arrive ; pendant son gros plan, elle seule est allumée.
        const c0 = T.t0[i] + ENTREE_MS + T.uc[i];
        const dt = tt - c0 - EXPLOIT_MS;
        if (dt < 0) return null;
        const actif = b === bb && k > 0.05;
        const claque = lerp(1.3, 1, sortie(clamp(dt / 320)));
        const efface = tc >= 0 ? 1 - clamp(tc / 300) : 1;
        if (efface <= 0) return null;
        return (
          <div
            key={i}
            className={`recap-gp-carte ${actif ? "recap-gp-carte--active" : ""}`}
            data-recap-carte={bb.raison.collant}
            style={{ ...place(COLONNE.x, COLONNE.y0 + i * COLONNE.pas, `scale(${claque.toFixed(3)})`, "translate(0, 0)"), transformOrigin: "0 0", opacity: (b && k > 0.05 && !actif ? 0.4 : 1) * efface, zIndex: actif ? 80 : 70 }}
          >
            <div className="recap-gp-carte-tete">
              <span className="recap-gp-visage" style={{ background: couleurs[bb.heros] }}>
                <FigureDuJoueur avatar={avatarDe(M.joueurs[bb.heros])} joueur={M.joueurs[bb.heros]} className="block size-full" cadrage="serre" />
              </span>
              <span className="recap-gp-collant" style={teinteDe(bb.raison.collant)}>
                {titreDAutocollant(tr, bb.raison.collant)}
                <span className="recap-gp-reflet" style={{ opacity: dt > 80 && dt < 640 ? 1 : 0, left: `${(-40 + clamp((dt - 80) / 520) * 180).toFixed(1)}%` }} />
              </span>
            </div>
            <div className="recap-gp-carte-question">
              <span className="recap-gp-theme">
                {rg.q(bb.q)} · {M.sujets[bb.q - 1]}
              </span>
              <span className="recap-gp-enonce">{M.textes[bb.q - 1]}</span>
              <span className="recap-gp-bonne">✓ {M.bonnes[bb.q - 1]}</span>
            </div>
          </div>
        );
      })}

      {tc >= 0 && (
        <ol className="recap-gp-classement" aria-label={rg.classementFinal} style={{ left: U(COLONNE.x - 10), top: U(COLONNE.y0), width: U(L - COLONNE.x - 20) }}>
          {lignes.map((l, i) => {
            // De la dernière place à la première.
            const dl = tc - (lignes.length - 1 - i) * CLASSE_MS;
            const vu = dl >= 0;
            const pop = vu ? (l.rang === 1 ? lerp(1.25, 1, sortie(clamp(dl / 380))) : 1) : 0.9;
            const medaille = ["🥇", "🥈", "🥉"][l.rang - 1];
            return (
              <li
                key={l.p}
                data-ligne-finale={M.joueurs[l.p]}
                className={`recap-gp-ligne ${l.rang === 1 ? "recap-gp-ligne--or" : ""} ${M.joueurs[l.p] === username ? "recap-gp-ligne--moi" : ""}`}
                style={{
                  height: U(hauteurDeLigne),
                  opacity: vu ? clamp(dl / 200) : 0,
                  transform: vu ? `translateY(${((1 - sortie(clamp(dl / 320))) * 18).toFixed(1)}px) scale(${pop.toFixed(3)})` : "translateY(18px)",
                }}
              >
                <span className="recap-gp-place" aria-label={rg.place(l.rang)}>
                  {medaille ?? l.rang}
                </span>
                <span className="recap-gp-fig">
                  <FigureDuJoueur avatar={avatarDe(M.joueurs[l.p])} joueur={M.joueurs[l.p]} className="block size-full" cadrage="serre" />
                </span>
                <span className="recap-gp-qui">
                  <span className="recap-gp-nom-c" style={{ background: couleurs[l.p] }}>
                    {l.rang === 1 ? "👑 " : ""}
                    {nom(l.p)}
                  </span>
                  <span className="recap-gp-stats">
                    <span>
                      <b>
                        {l.bonnes}/{Q}
                      </b>{" "}
                      {rg.bonnes}
                    </span>
                    {l.serie >= 2 && (
                      <span>
                        {rg.serie} <b>{l.serie}</b>
                      </span>
                    )}
                    {l.eclairs > 0 && (
                      <span>
                        ⚡ <b>{l.eclairs}</b>
                      </span>
                    )}
                    {l.moments.map((mo, k2) => (
                      <span key={k2} className="recap-gp-puce" style={teinteDe(mo)}>
                        {titreDAutocollant(tr, mo)}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="recap-gp-score">
                  <b>{l.points}</b>
                  <small>{l.ecart}</small>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {medaillon}
    </div>
  );
}
