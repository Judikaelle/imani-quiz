// Vérifie les lots de « Le truc qui reste » : le contenu, le dessin, son animation.
//   node verifier.js                  tous les lots
//   node verifier.js lots/lot-05.js   un seul lot (les autres servent aux doublons)
//   node verifier.js --decrire nom    le croquis d'un dessin, en caractères, et ses mesures
// Chaque ligne commence par ✓, ! (à regarder) ou ✖ (à corriger). Code de sortie 1 s'il reste un ✖.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ici = __dirname;
const L = 360, H = 240;

const args = process.argv.slice(2);
const aDecrire = args[0] === "--decrire" ? args[1] : null;
const seul = !aDecrire && args[0] ? path.resolve(args[0]) : null;

const contexte = vm.createContext({ console, Math });
const charger = (f) => vm.runInContext(fs.readFileSync(f, "utf8"), contexte, { filename: path.basename(f) });
charger(path.join(ici, "moteur.js"));
charger(path.join(ici, "pinceaux.js"));
const fichiers = fs.readdirSync(path.join(ici, "lots")).filter((f) => /^lot-\d+\.js$/.test(f)).sort().map((f) => path.join(ici, "lots", f));
const lots = [];
for (const f of fichiers) {
  const avant = vm.runInContext("LOTS.length", contexte);
  try { charger(f); } catch (e) { console.log(`✖ ${path.basename(f)} ne se charge pas : ${e.message}`); process.exitCode = 1; continue; }
  const lot = vm.runInContext(`LOTS[${avant}]`, contexte);
  if (!lot) { console.log(`✖ ${path.basename(f)} n'appelle pas LOTS.push(...)`); process.exitCode = 1; continue; }
  lots.push({ fichier: f, source: fs.readFileSync(f, "utf8"), lot });
}
const M = vm.runInContext("Moteur", contexte);

function planche(lot, nom) {
  const pl = M.planche(nom);
  lot.DESSINS[nom](pl.P);
  const { fin } = M.minuter(pl);
  return { ...pl, fin };
}
// La largeur d'un texte, à peu près : la toile n'existe pas ici.
function boiteDuTexte(tx) {
  const k = tx.police === "titre" ? 0.64 : tx.police === "mono" ? 0.62 : tx.gras ? 0.6 : 0.55;
  const t = tx.taille * (tx.police === "titre" ? 1.05 : 1);
  const w = [...tx.s].reduce((s, ch) => s + (ch === " " ? 0.3 : k), 0) * t, h = t;
  const x0 = tx.aligne === "left" ? tx.x : tx.aligne === "right" ? tx.x - w : tx.x - w / 2;
  return [x0, tx.y - h / 2, x0 + w, tx.y + h / 2];
}

// Les séries : des étapes qui se suivent, avec des points et le même son (goutte ou tic).
// Un carillon qui suit une série et porte des points compte comme son dernier élément.
const centre = (pts) => [pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length];
function series(pl) {
  const r = [];
  let cour = null;
  for (let k = 1; k < pl.etapes.length; k++) {
    const pts = pl.points.filter((p) => p.e === k);
    const son = pl.etapes[k].son;
    const compte = son === "goutte" || son === "tic";
    if (pts.length && compte && cour && cour.son === son) { cour.n++; cour.fin = k; cour.centres.push(centre(pts)); continue; }
    if (pts.length && son === "carillon" && cour) { r.push({ ...cour, n: cour.n + 1, fin: k, centres: [...cour.centres, centre(pts)], avecCarillon: true }); cour = null; continue; }
    if (cour) r.push({ ...cour, coupure: pts.length ? `l'étape ${k} sonne « ${son} »` : `l'étape ${k} n'a aucun point` });
    cour = pts.length && compte ? { son, n: 1, debut: k, fin: k, centres: [centre(pts)] } : null;
  }
  if (cour) r.push(cour);
  return r;
}
// La neige : un décor semé uniformément sur plus de la moitié du cadre.
function neige(pl) {
  const d = pl.points.filter((p) => p.e === 0);
  if (d.length < 200) return false;
  const xs = d.map((p) => p.x), ys = d.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if ((x1 - x0) * (y1 - y0) < 0.35 * L * H) return false;
  // Une neige remplit tout son rectangle, également ; un contour ou une forme en laissent des cases vides.
  const C = 16, R = 12, cases = new Array(C * R).fill(0);
  for (const p of d) cases[Math.min(C - 1, Math.floor(((p.x - x0) / (x1 - x0 || 1)) * C)) + C * Math.min(R - 1, Math.floor(((p.y - y0) / (y1 - y0 || 1)) * R))]++;
  const moy = d.length / cases.length, ecart = Math.sqrt(cases.reduce((s, c) => s + (c - moy) ** 2, 0) / cases.length);
  return cases.filter((c) => c > 0).length > 0.9 * cases.length && ecart / moy < 0.6;
}

/* ---------- Le croquis ---------- */
if (aDecrire) {
  const trouve = lots.find((l) => l.lot.DESSINS[aDecrire]);
  if (!trouve) { console.log(`✖ aucun dessin « ${aDecrire} » dans les lots`); process.exit(1); }
  const pl = planche(trouve.lot, aDecrire);
  const C = 90, R = 30, grille = Array.from({ length: R }, () => new Array(C).fill(0));
  for (const p of pl.points) { const cx = Math.floor((p.x / L) * C), cy = Math.floor((p.y / H) * R); if (cx >= 0 && cy >= 0 && cx < C && cy < R) grille[cy][cx] += p.r * p.r; }
  const max = Math.max(...grille.flat(), 1e-9), teintes = " .:-=+*#%@";
  const lignes = grille.map((rang) => rang.map((v) => teintes[Math.min(9, Math.ceil((v / max) * 9))]));
  for (const tx of pl.textes) { const [x0, , , ] = boiteDuTexte(tx); const cy = Math.floor((tx.y / H) * R), cx = Math.floor((x0 / L) * C); for (let i = 0; i < tx.s.length && cy >= 0 && cy < R; i++) if (cx + i >= 0 && cx + i < C) lignes[cy][cx + i] = tx.s[i]; }
  console.log("+" + "-".repeat(C) + "+");
  for (const l of lignes) console.log("|" + l.join("") + "|");
  console.log("+" + "-".repeat(C) + "+  (360 × 240 ; une case = 4 × 8 unités ; les textes sont écrits à leur place)");
  console.log(`${pl.points.length} points, ${pl.etapes.length - 1} étapes, révélé en ${pl.fin.toFixed(2)} s`);
  for (const s of series(pl)) console.log(`  série : ${s.n} éléments « ${s.son} »${s.avecCarillon ? " (le dernier au carillon)" : ""}, centres ${s.centres.map(([x, y]) => "(" + Math.round(x) + ", " + Math.round(y) + ")").join(" ")}`);
  if (neige(pl)) console.log("  ! le décor est une neige de points semée sur tout le cadre");
  pl.etapes.forEach((e, k) => {
    const pts = pl.points.filter((p) => p.e === k);
    if (!pts.length && !pl.textes.some((t) => t.e === k)) return;
    const b = pts.length ? [Math.min(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y))].map(Math.round) : null;
    const coul = [...new Set(pts.map((p) => p.c))].join(",");
    const rs = pts.length ? `r ${Math.min(...pts.map((p) => p.r)).toFixed(2)}–${Math.max(...pts.map((p) => p.r)).toFixed(2)}` : "";
    const tx = pl.textes.filter((t) => t.e === k).map((t) => `« ${t.s} »`).join(" ");
    if (pl.etapes.length > 41 && k > 12 && k < pl.etapes.length - 3) { if (k === 13) console.log("  … (étapes du milieu)"); return; }
    console.log(`  ${k === 0 ? "décor" : "étape " + k} ${e.son ?? ""} à ${e.t.toFixed(2)} s : ${pts.length} points${b ? ` dans [${b.join(", ")}]` : ""} ${coul} ${rs} ${tx}`);
  });
  process.exit(0);
}

/* ---------- Les règles ---------- */
const norme = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const deja = new Map(fs.readFileSync(path.join(ici, "deja-prises.txt"), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => [norme(l), "déjà prise ailleurs"]));
const dessinsVus = new Map();
let erreurs = 0, alertes = 0;
const SONS = new Set(["goutte", "tic", "carillon", "souffle", "tonnerre", "faux"]);
const phrases = (s) => (s.match(/[.!?…](?=\s+[A-ZÀ-ÖØ-Ý«0-9]|\s*$)/g) || []).length;

for (const { fichier, source, lot } of lots) {
  const nomFichier = path.basename(fichier);
  const verifie = !seul || path.resolve(fichier) === seul;
  const notes = [];
  const ko = (s) => { notes.push("✖ " + s); erreurs++; };
  const voir = (s) => { notes.push("! " + s); alertes++; };
  if (!verifie) {
    for (const q of lot.QUESTIONS || []) { deja.set(norme(q.question), nomFichier); dessinsVus.set(q.dessin, nomFichier); }
    continue;
  }
  if (/Math\.random/.test(source)) ko("Math.random est interdit : utilise P.rng() (le dessin doit être le même sur tous les écrans)");
  if (!/^lot-\d+$/.test(lot.nom || "") || lot.nom + ".js" !== nomFichier) ko(`le nom du lot doit être « ${nomFichier.replace(".js", "")} »`);
  for (const k of ["DESSINS", "VIES", "QUESTIONS"]) if (!lot[k]) ko(`il manque ${k}`);
  if (!lot.QUESTIONS) { console.log(nomFichier); notes.forEach((n) => console.log("  " + n)); continue; }

  // Les questions données par une fiche : on relit ses blocs de code comme des objets.
  const cheminFiche = path.join(ici, "fiches", nomFichier.replace(".js", ".md"));
  const donnees = new Map();
  if (fs.existsSync(cheminFiche)) {
    for (const bloc of fs.readFileSync(cheminFiche, "utf8").matchAll(/```js\n([\s\S]*?)```/g)) {
      try { const o = vm.runInNewContext("(" + bloc[1].trim().replace(/,\s*$/, "") + ")"); if (o && o.dessin) donnees.set(o.dessin, o); } catch { /* un bloc qui n'est pas une question */ }
    }
  }
  for (const q of lot.QUESTIONS) {
    const qui = `« ${q.court || q.dessin} »`;
    const donnee = donnees.get(q.dessin);
    if (donnee) for (const [k, attendu] of Object.entries(donnee)) {
      if (JSON.stringify(q[k]) !== JSON.stringify(attendu)) ko(`${qui} : « ${k} » ne recopie pas la fiche. Attendu : ${JSON.stringify(attendu)} — écrit : ${JSON.stringify(q[k])}`);
    }
    if (donnees.size && !donnee) ko(`${qui} : cette question n'est pas dans la fiche ${path.basename(cheminFiche)}`);
    const n0 = notes.length;
    // Le contenu
    for (const champ of ["dessin", "court", "question", "choix", "bonne", "info", "cle", "phrase"]) if (q[champ] === undefined) ko(`${qui} : il manque « ${champ} »`);
    if (q.question && deja.has(norme(q.question))) ko(`${qui} : question déjà prise (${deja.get(norme(q.question))})`);
    if (q.question) deja.set(norme(q.question), nomFichier);
    if (q.question && !/\?$/.test(q.question.trim())) ko(`${qui} : la question doit finir par « ? »`);
    if (Array.isArray(q.choix)) {
      if (q.choix.length !== 4) ko(`${qui} : il faut 4 choix, pas ${q.choix.length}`);
      if (new Set(q.choix).size !== q.choix.length) ko(`${qui} : deux choix identiques`);
      if (!q.choix.includes(q.bonne)) ko(`${qui} : la bonne réponse « ${q.bonne} » n'est pas dans les choix`);
    } else if (q.choix !== undefined) ko(`${qui} : « choix » doit être une liste`);
    if (typeof q.info === "string") {
      const n = phrases(q.info);
      if (n > 2) ko(`${qui} : l'info a ${n} phrases, 2 au plus`);
      if (q.info.length > 170) ko(`${qui} : l'info fait ${q.info.length} caractères, 170 au plus`);
      else if (q.info.length > 150) voir(`${qui} : l'info est longue (${q.info.length} caractères)`);
      if (/[[\]*]/.test(q.info)) ko(`${qui} : pas de [ ] ni d'astérisques dans l'info`);
    }
    if (typeof q.phrase === "string") {
      const n = (q.phrase.match(/\[[^\]]+\]/g) || []).length;
      if (n !== 1) ko(`${qui} : la phrase du truc doit avoir UN seul [bout qui compte], elle en a ${n}`);
      if (q.phrase.length > 140) voir(`${qui} : la phrase du truc est longue (${q.phrase.length} caractères)`);
      if (phrases(q.phrase) > 1) ko(`${qui} : le truc tient en UNE phrase`);
    }
    if (Array.isArray(q.cle)) {
      if (q.cle.length < 1 || q.cle.length > 2) ko(`${qui} : « cle » a 1 ou 2 morceaux`);
      for (const m of q.cle) if (m.length > 16) ko(`${qui} : morceau de clé trop long (« ${m} ») : 12 caractères au mieux`); else if (m.length > 12) voir(`${qui} : morceau de clé un peu long (« ${m} »)`);
    } else if (q.cle !== undefined) ko(`${qui} : « cle » doit être une liste`);
    const numero = Number((lot.nom || "").replace("lot-", ""));
    if (numero >= 6 && (typeof q.aVerifier !== "string" || !q.aVerifier.trim())) ko(`${qui} : il manque « aVerifier » : écris chaque fait dont tu n'es pas sûr, ou « rien »`);
    if (numero >= 7 && (typeof q.sujet !== "string" || q.sujet.trim().length < 6)) ko(`${qui} : il manque « sujet » : ce que le dessin représente, en quelques mots (le juge d'allure le cherchera sur la photo)`);
    if (q.court && q.court.length > 14) voir(`${qui} : l'étiquette de vignette dépasse 14 caractères`);
    // Le dessin
    const nom = q.dessin;
    if (nom && dessinsVus.has(nom)) ko(`${qui} : le nom de dessin « ${nom} » est déjà pris (${dessinsVus.get(nom)})`);
    if (nom) dessinsVus.set(nom, nomFichier);
    if (nom && typeof lot.DESSINS[nom] !== "function") { ko(`${qui} : pas de dessin DESSINS.${nom}`); continue; }
    if (!nom) continue;
    let pl;
    try { pl = planche(lot, nom); } catch (e) { ko(`${qui} : le dessin plante : ${e.message}`); continue; }
    const etapes = pl.etapes.length - 1;
    if (etapes < 2) ko(`${qui} : ${etapes} étape : il en faut au moins 2 (des éléments qui arrivent l'un après l'autre)`);
    if (pl.etapes.slice(1).some((e) => !SONS.has(e.son))) ko(`${qui} : son inconnu (goutte, tic, souffle, tonnerre, faux, carillon)`);
    if (etapes && pl.etapes[etapes].son !== "carillon") ko(`${qui} : la DERNIÈRE étape doit sonner « carillon » (c'est la réponse, ou le chiffre clé)`);
    if (pl.etapes.slice(1, -1).filter((e) => e.son === "carillon").length > 1) voir(`${qui} : plusieurs carillons avant la fin`);
    if (pl.fin > 4.5) ko(`${qui} : se révèle en ${pl.fin.toFixed(2)} s, 4,5 s au plus`);
    if (pl.fin < 0.8) voir(`${qui} : se révèle en ${pl.fin.toFixed(2)} s seulement`);
    if (pl.points.length > 9000) ko(`${qui} : ${pl.points.length} points, 9 000 au plus (la page rame)`);
    if (pl.points.length < 150) voir(`${qui} : ${pl.points.length} points seulement : le pointillé se lit mal`);
    const dehors = pl.points.filter((p) => p.x < 0 || p.y < 0 || p.x > L || p.y > H).length;
    if (dehors > pl.points.length * 0.02) ko(`${qui} : ${dehors} points hors du cadre 360 × 240`);
    const tailles = new Set(pl.points.map((p) => p.r.toFixed(2)));
    if (tailles.size < 2 && pl.points.length > 300) voir(`${qui} : tous les points ont la même taille : varie r pour l'ombre`);
    if (q.compte !== undefined) {
      const ss = series(pl);
      if (!ss.some((s) => s.n === q.compte)) ko(`${qui} : « compte » vaut ${q.compte}, mais le dessin montre ${ss.map((s) => `une série de ${s.n} (étapes ${s.debut} à ${s.fin}${s.coupure ? ", coupée parce que " + s.coupure : ""})`).join(" ; ") || "aucune série"}. Une série = des étapes qui se suivent, chacune avec des points et le même son (goutte ou tic) ; le carillon peut la finir. Un contour ou un texte entre deux éléments la coupe : pose-les avant ou après`);
    }
    if (neige(pl)) voir(`${qui} : le décor est une neige de points semée sur tout le cadre : un décor est une forme (un sol, un contour), pas un fond`);
    const etiquettes = pl.textes.filter((t) => t.s.length > 2);
    if (etiquettes.length > 3) ko(`${qui} : ${etiquettes.length} étiquettes : 2 au plus (une seule idée par dessin)`);
    else if (etiquettes.length === 3) voir(`${qui} : 3 étiquettes : 2 au plus, sauf si l'une est le chiffre clé`);
    for (const tx of pl.textes) {
      const [x0, y0, x1, y1] = boiteDuTexte(tx);
      if (x0 < -2 || y0 < -2 || x1 > L + 2 || y1 > H + 2) ko(`${qui} : le texte « ${tx.s} » sort du cadre (à peu près [${[x0, y0, x1, y1].map(Math.round).join(", ")}])`);
    }
    // L'animation
    const vie = lot.VIES[nom];
    if (typeof vie !== "function") ko(`${qui} : pas de VIES.${nom} : chaque dessin vit une fois posé`);
    else {
      let bouge = 0, faux = 0;
      const pas = Math.max(1, Math.floor(pl.points.length / 120));
      for (let i = 0; i < pl.points.length && faux >= 0; i += pas) for (const t of [0.4, 1.7, 3.9]) {
        let r;
        try { r = vie(pl.points[i], i, t); } catch (e) { ko(`${qui} : la vie plante : ${e.message}`); faux = -1; break; }
        if (!Array.isArray(r) || r.length < 4 || r.some((v) => !Number.isFinite(v))) faux++;
        else { if (Math.abs(r[0]) > 360 || Math.abs(r[1]) > 360 || r[2] < 0.1 || r[2] > 4) faux++; if (r[0] || r[1] || r[2] !== 1 || r[3] !== 1) bouge++; }
        if (faux < 0) break;
      }
      if (faux > 0) ko(`${qui} : la vie rend des valeurs fausses (${faux} fois) : [dx, dy, échelle, opacité], déplacement de 360 au plus`);
      if (faux === 0 && !bouge && lot.VIES_TEXTE && lot.VIES_TEXTE[nom]) bouge = pl.textes.some((tx) => { const r = lot.VIES_TEXTE[nom](tx, 1.3); return r[0] || r[1] || r[2] !== 1 || r[3] !== 1 || r[4]; });
      // Deux voisins d'un même élément (à moins de 3 unités, même étape) doivent bouger ensemble.
      // Un décalage qui dépend du rang i, et pas de la position, disperse l'élément en nuage.
      if (faux === 0 && bouge) {
        let paires = 0, desunies = 0;
        const parEtape = new Map();
        pl.points.forEach((p, i) => { if (!parEtape.has(p.e)) parEtape.set(p.e, []); parEtape.get(p.e).push(i); });
        for (const idx of parEtape.values()) {
          const pasE = Math.max(1, Math.floor(idx.length / 40));
          for (let a = 0; a < idx.length; a += pasE) {
            const i = idx[a], p = pl.points[i];
            let j = -1, m = 9;
            for (const k of idx) { if (k === i) continue; const q = pl.points[k], d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < m) { m = d; j = k; } }
            if (j < 0) continue;
            for (const t of [0.9, 2.3]) {
              const r1 = vie(p, i, t), r2 = vie(pl.points[j], j, t);
              const amp = Math.max(Math.hypot(r1[0], r1[1]), Math.hypot(r2[0], r2[1]));
              if (amp < 0.6) continue;
              paires++;
              if (Math.hypot(r1[0] - r2[0], r1[1] - r2[1]) > 0.6 * amp) desunies++;
            }
          }
        }
        if (paires >= 10 && desunies > 0.3 * paires) ko(`${qui} : l'animation disperse les points d'un même élément (${desunies} voisins sur ${paires} partent chacun de leur côté) : fais dépendre le mouvement de la position ou de l'élément, pas du rang i`);
      }
      if (faux === 0 && !bouge) ko(`${qui} : la vie ne bouge rien`);
    }
    if (lot.VIES_TEXTE && lot.VIES_TEXTE[nom]) {
      for (const tx of pl.textes) { const r = lot.VIES_TEXTE[nom](tx, 1.3); if (!Array.isArray(r) || r.length < 4 || r.some((v) => !Number.isFinite(v))) { ko(`${qui} : VIES_TEXTE rend des valeurs fausses pour « ${tx.s} »`); break; } }
    }
    if (notes.length === n0) notes.push(`✓ ${qui} : ${pl.points.length} points, ${etapes} étapes, ${pl.fin.toFixed(1)} s`);
  }
  for (const nom of Object.keys(lot.DESSINS)) if (!lot.QUESTIONS.some((q) => q.dessin === nom)) voir(`DESSINS.${nom} n'est utilisé par aucune question`);
  console.log(`${nomFichier} : ${lot.QUESTIONS.length} questions`);
  notes.forEach((n) => console.log("  " + n));
}
console.log(erreurs ? `✖ ${erreurs} à corriger, ${alertes} à regarder` : `✓ rien à corriger, ${alertes} à regarder`);
if (erreurs) process.exitCode = 1;
