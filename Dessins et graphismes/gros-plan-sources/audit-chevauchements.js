// Audit des chevauchements : joue le récap image par image et liste les paires qui se recouvrent.
(() => {
  const G = window.__grosPlan;
  const vis = (e) => e && e.isConnected && Number(getComputedStyle(e).opacity) > 0.35 && getComputedStyle(e).display !== "none";
  const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const inter = (a, b, marge = 1) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > marge && Math.min(a.b, b.b) - Math.max(a.t, b.t) > marge;
  // Ce qui ne doit pas se recouvrir.
  const interdits = new Set(["bulle|bulle", "bulle|nom", "bulle|couronne", "bulle|banniere", "bulle|medaillon", "bulle|marque", "bulle|figure-autre",
    "nom|marque", "nom|couronne", "nom|figure-autre", "couronne|marque", "marque|figure", "marque|figure-autre", "banniere|figure", "banniere|nom", "banniere|couronne",
    "particule|nom", "particule|bulle", "medaillon|bulle", "carte|carte", "theme|theme", "nom|theme", "bulle|theme", "couronne|figure-autre"]);
  const resultats = [];
  for (const n of (window.__nAudit || [2, 3, 4, 5, 6, 7, 8])) {
    G.ETAT.n = n; G.preparer();
    const S = G.S, M = S.M; S.joue = false;
    const compte = {}, exemples = {};
    for (let t = 0; t < S.temps.fin; t += 40) {
      S.t = t; G.peindre();
      const els = [];
      S.bulles.forEach((e, p) => vis(e) && els.push({ k: "bulle", p, e }));
      S.noms.forEach((e, p) => vis(e) && els.push({ k: "nom", p, e }));
      S.acteurs.forEach((e, p) => vis(e) && els.push({ k: "figure", p, e }));
      [S.saut, ...S.couronnes, S.couronnePoint].forEach((e) => vis(e) && els.push({ k: "couronne", p: -1, e }));
      [S.banniere, S.ouvTitre].forEach((e) => vis(e) && els.push({ k: "banniere", p: -1, e }));
      if (vis(S.medaillon)) els.push({ k: "medaillon", p: -1, e: S.medaillon });
      S.forts.forEach((f) => vis(f.marque) && els.push({ k: "marque", p: f.b.heros, e: f.marque }));
      S.forts.forEach((f) => vis(f.carte) && els.push({ k: "carte", p: -1, e: f.carte }));
      S.particules.forEach((ps, p) => ps.forEach((e) => vis(e) && els.push({ k: "particule", p, e })));
      S.qn.forEach((e) => vis(e) && els.push({ k: "theme", p: -1, e }));   // les thèmes sous l'axe
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const A = els[i], B = els[j];
        let ka = A.k, kb = B.k;
        // Une figure contre la bulle, le nom ou la couronne de quelqu'un d'autre.
        if (ka === "figure" && A.p !== B.p && ["bulle", "nom"].includes(kb)) ka = "figure-autre";
        if (kb === "figure" && A.p !== B.p && ["bulle", "nom"].includes(ka)) kb = "figure-autre";
        if (ka === "figure" && kb === "figure") continue;
        const cle = [ka, kb].sort().join("|");
        if (!interdits.has(cle)) continue;
        if (ka === kb && ka === "nom") continue;
        if (!inter(R(A.e), R(B.e), 2)) continue;
        compte[cle] = (compte[cle] || 0) + 1;
        if (!exemples[cle]) exemples[cle] = `t=${t} ${ka}:${M.joueurs[A.p] ?? "-"} × ${kb}:${M.joueurs[B.p] ?? "-"}`;
      }
    }
    resultats.push({ n, compte, exemples });
  }
  G.ETAT.n = 6; G.ETAT.graine = 3; G.preparer();
  return resultats;
})();
