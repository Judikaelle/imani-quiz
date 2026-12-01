/**
 * Le récit du tuto des points, en français : ce que disent les cartes, les
 * bulles de l'avatar et les petites étiquettes des scènes (components/tuto/scenes.ts).
 *
 * Ce sont des fragments de HTML — le gras et les couleurs (`o`, `v`, `r`,
 * `tt-o`…) font partie de la phrase —, posés dans la scène par le moteur du
 * tuto. Ce que les scènes tirent du barème (points, niveaux) arrive en
 * paramètre : aucun nombre n'est écrit ici.
 *
 * Les questions d'illustration (capitale de l'Australie, pieuvre, araignée)
 * suivent la langue, comme la question d'aperçu des Options : elles font
 * partie de la leçon, pas du corpus (décision de Pierre, 1er décembre 2026).
 */
export const histoireDuTuto = {
  /** Le nom de l'avatar de qui lit, sous sa figure (lecteurs d'écran). */
  tonAvatar: "Ton avatar",
  /** Les personnages de la scène. */
  moi: "Moi",
  toi: "Toi",
  /** Le chiffre de l'écran : `1,5` en français, `1.5` en anglais. */
  decimal: (n: number) => n.toFixed(1).replace(".", ","),
  secondes: (s: number) => `${s} s`,
  principe: {
    carteSavoir: `<b>Ce que tu sais compte. <span class="tt-o">Ce que tu crois savoir</span> aussi.</b>`,
    salut: `Salut ! Tricky Quiz, c'est un quiz de culture générale, <b>en temps réel, contre les autres</b>. Mais il a <span class="o">un twist</span>.`,
    cartePropositions: `<b>Quatre propositions. <span class="tt-o">Une seule</span> est la bonne.</b>`,
    propositions: "D'abord, comme dans tout quiz : tu lis la question, et tu choisis <b>ta réponse</b> parmi les propositions.",
    carteConfiance: `<b>Et toi, <span class="tt-m">tu y crois à combien</span>&nbsp;?</b>`,
    twist: `Ensuite vient <span class="o">le twist</span> : tu donnes ton <b>niveau de confiance</b>. À quel point crois-tu en ta réponse ?`,
    deA: (de: string, a: string) => `De « ${de} » à « ${a} » : <b>c'est toi qui juges</b>, à chaque question.`,
    carteGain: `<b>Tu y croyais dur comme fer… et tu avais <span class="tt-v">raison</span></b><span class="tt-diapo-effet">Jackpot&nbsp;!</span>`,
    gain: `Ton niveau de confiance était élevé, et ta réponse est <span class="v">juste</span> ? Bien vu : <span class="v">tu gagnes beaucoup de points</span>.`,
    cartePerte: `<b>Tu y croyais dur comme fer… et tu avais <span class="tt-r">tort</span></b><span class="tt-diapo-effet">Aïe&nbsp;!</span>`,
    perte: `Mais si ta réponse est <span class="r">fausse</span>, ce même niveau de confiance <span class="r">te fait perdre des points</span>.`,
    carteHonnete: `<b>Sois honnête avec <span class="tt-o">ton niveau de confiance</span>.</b><span class="tt-diapo-sous">Pas avec ton ego.</span>`,
    honnete: `Ton ego te soufflera « Les yeux fermés ! ». Le bon niveau de confiance, c'est celui qui correspond à <span class="o">ce que tu sais vraiment</span>.`,
    suite: `Tu veux comprendre <b>en détail le calcul des points</b> ? <span class="o">Ça se passe par ici !</span>`,
  },
  repondre: {
    enonce: "Quelle est la capitale de l'Australie ?",
    choix: ["Sydney", "Canberra", "Melbourne", "Perth"],
    morale: (base: number) => `<b>Répondre = ${base} points.</b><span>Juste ou faux. C'est ton capital de départ pour la question.</span>`,
    tesPoints: "Tes points",
    jeReponds: "Je réponds Canberra. Juste ou faux ? Je ne sais pas encore.",
    puceBase: (base: number) => `${base} base`,
    puceJuste: (juste: number) => `+${juste} juste`,
    rienQuEnRepondant: (base: number) => `Rien qu'en répondant : <b>${base} points</b>. Juste ou faux, peu importe !`,
    capital: (base: number) =>
      `C'est mon <b>capital</b>. Ma confiance va le faire <span class="v">grossir</span>… ou <span class="r">fondre</span>. Au pire, je perds ces ${base}, <b>jamais plus</b>.`,
    cEstJuste: (juste: number, total: number) => `Et c'est juste ! La bonne réponse ajoute <span class="v">+${juste}</span>. Ça fait ${total}.`,
  },
  confiance: {
    titre: "Ton niveau de confiance",
    regle: `<b>Juste : ta confiance <span class="v">ajoute</span> des points.<br>Faux : elle en <span class="r">retire</span>.</b><span>Et plus elle était haute, plus l'erreur coûte cher.</span>`,
    siJuste: "Si c'est juste",
    siFaux: "Si c'est faux",
    coeur: (siJuste: number, siFaux: number) =>
      `Le cœur du jeu : ta <b>confiance</b>. À gauche si ta réponse est juste (${siJuste}), à droite si elle est fausse (${siFaux}).`,
    moyen: (emoji: string, label: string) => `${emoji} <b>${label}</b> : la confiance ne change rien.`,
    croisJuste: (emoji: string, label: string, gain: number) => `${emoji} <b>${label}</b> : si c'est juste, elle <span class="v">ajoute ${gain}</span>.`,
    croisFaux: (perte: number) => `…mais si c'est faux, elle <span class="r">retire ${perte}</span>.`,
    yeuxJuste: (emoji: string, label: string, gain: string) => `${emoji} <b>${label}</b> : juste, <span class="v">${gain}</span>…`,
    yeuxFaux: (perte: string) => `…faux, <span class="r">${perte}</span> ! Toute la base y passe.`,
    retiens: `Retiens : <b>juste, ta confiance ajoute ; faux, elle retire</b>. Et plus elle était haute, <b>plus l'erreur coûte</b>.`,
    aToi: (emoji: string) => `<b>À toi !</b> Choisis un niveau, je te montre. Essaie ${emoji} : c'est l'inverse.`,
    niveau: (emoji: string, label: string, siJuste: number, classeFaux: "r" | "v", siFaux: number) =>
      `${emoji} ${label} : <span class="v">${siJuste}</span> si c'est juste, <span class="${classeFaux}">${siFaux}</span> si c'est faux.`,
  },
  yeuxFermes: {
    enonce: "Combien de cœurs a une pieuvre ?",
    choix: ["1", "2", "3", "8"],
    lea: "Léa",
    morale: (emojiMoyen: string, labelMoyen: string, gardes: number, emojiYeux: string) =>
      `<b>Le jeu récompense qui juge bien sa confiance.</b><span>Faux en ${emojiMoyen} ${labelMoyen} : on garde <span class="v">${gardes}</span>. Faux les yeux fermés ${emojiYeux} : <span class="r">on perd tout</span>.</span>`,
    reponse: "Léa et moi, on répond « 1 ». Une pieuvre, un cœur… non ?",
    puceBase: (base: number) => `${base} base`,
    etiquette: (nom: string, emoji: string, label: string) => `${nom} · ${emoji} ${label}`,
    leaPasSure: (emojiMoyen: string, labelMoyen: string, emojiYeux: string, labelYeux: string) =>
      `Léa hésite : <b>${emojiMoyen} ${labelMoyen}</b>. Moi ? <b>${emojiYeux} ${labelYeux}</b>. Facile !`,
    troisCoeurs: (base: number) => `Trois cœurs ! Même erreur que Léa. Léa garde <b>${base}</b>, moi <span class="r">zéro</span>.`,
    voulu: (emoji: string) => `C'est voulu : se planter les yeux fermés, ça se paie. <b>Garde ${emoji} pour quand tu sais vraiment.</b>`,
  },
  resume: {
    base: (base: number) => `<b>Répondre = ${base} points</b>, juste ou faux. C'est ton capital : ta confiance le fait grossir ou fondre, jamais sous zéro.`,
    juste: (juste: number) => `<b>Tu as juste ?</b> <span class="v">+${juste}</span> de plus.`,
    confiance: `<b>Ta confiance</b> ajoute des points quand tu as juste… et en retire quand tu as faux.`,
    haute: `<b>Confiance haute et juste :</b> tu gagnes plus. <b>Confiance haute et faux :</b> <span class="r">tu perds gros</span>.`,
    allie: (emoji: string, gain: string, perte: string) =>
      `<div class="tt-allie-titre"><b>Ta confiance, c'est crucial.</b></div>
       <div class="tt-bien"><span class="tt-icone" aria-hidden="true">🤝</span><strong>Ta meilleure alliée</strong><span>bien jugée : ${emoji} et juste, <span class="v">${gain}</span></span></div>
       <div class="tt-mal"><span class="tt-icone" aria-hidden="true">😈</span><strong>Ta pire ennemie</strong><span>mal jugée : ${emoji} et faux, <span class="r">${perte}</span></span></div>`,
    enResume: (base: number, juste: number) => `En résumé : <b>répondre te donne ${base} points</b>, et une bonne réponse <span class="v">${juste} de plus</span>.`,
    puis: `Puis <b>ta confiance</b> : juste, elle <span class="v">ajoute</span> ; faux, elle <span class="r">retire</span>.`,
    plusHaute: `Plus elle est haute, plus ça compte : <b>beaucoup gagné</b>, ou <span class="r">beaucoup perdu</span>.`,
    alliee: `Ta confiance peut être <span class="v">ta meilleure alliée</span>… ou <span class="r">ta pire ennemie</span>.`,
    essentiel: `C'est l'essentiel : à toi de jouer ! Il reste des <b>bonus</b> (séries, rapidité, temps) : c'est la suite, si tu veux.`,
  },
  choisir: {
    legende: `<span><i class="tt-j-base"></i>la base</span><span><i class="tt-j-juste"></i>la bonne réponse</span><span><i class="tt-j-mise"></i>ce que la confiance ajoute</span><span><i class="tt-cout"></i>ce qu'elle coûte</span>`,
    curseur: (pourcent: number) => `Tu y crois à <b class="tt-pv">${pourcent} %</b>`,
    pourcent: (n: number) => `${n} %`,
    cinqNiveaux: "Les cinq niveaux de confiance côte à côte : à gauche si c'est juste, à droite si c'est faux.",
    ecart: (n: number) => `écart ${n}`,
    descend: (perte: string) => `Ça descend <b>bien plus vite que ça ne monte</b> : +1 par cran quand c'est juste, jusqu'à <span class="r">${perte}</span> quand c'est faux.`,
    quelNiveau: `Alors, quel niveau choisir ? <b>Ça dépend de combien tu y crois.</b> Le chiffre en bas : ce qu'il rapporte en moyenne.`,
    bonNiveau: (pourcent: number, emoji: string, label: string, moyenne: string) =>
      `À ${pourcent} %, le bon niveau : <b>${emoji} ${label}</b>. Environ ${moyenne} points.`,
    aToi: (emojiBas: string, emojiHaut: string) =>
      `<b>À toi :</b> dis à quel point tu y crois. Je te montre le niveau qui rapporte le plus. Sous une chance sur deux : ${emojiBas}. Au-delà de trois sur quatre : ${emojiHaut}.`,
  },
  series: {
    carte: (n: number) => `Q${n}`,
    intro: "Enchaîne les bonnes réponses : <b>la série paie à partir de la deuxième</b>. Regarde !",
    flamme: (bonus: number) => (bonus ? `🔥 +${bonus}` : "🔥 ×1"),
    une: "Une : rien encore.",
    deux: (bonus: number) => `Deux d'affilée : <span class="v">+${bonus}</span> !`,
    trois: (bonus: number) => `Trois : +${bonus}. Ça chauffe !`,
    plafond: (max: number) => `Plafond : +${max}`,
    plafondAtteint: (max: number) => `+${max}, et <b>ça s'arrête là</b> : c'est le plafond.`,
    toujours: (max: number) => `Toujours +${max}. Une longue série ne décide pas seule de la partie.`,
    rate: `Raté ! Une erreur, ou un silence, et <span class="r">la série repart de zéro</span>.`,
  },
  rapide: {
    lea: "Léa",
    ines: "Inès",
    tom: "Tom",
    intro: "Tout le monde répond en même temps. Ce qui compte : <b>le moment où tu valides ta confiance</b>, pas ton premier clic.",
    jeCours: "Je cours avec les autres. C'est parti ?",
    dernier: "Dernier… Puis la bonne réponse tombe :",
    juste: "✓ juste",
    faux: "✗ faux",
    leaFaux: "Léa a validé la première… mais c'est faux. Rien.",
    plusVive: (bonus: number) => `⚡ la plus vive · +${bonus}`,
    bravo: (bonus: number) => `<b>Parmi les bonnes réponses, la plus vive gagne +${bonus}</b>. Bravo Inès !`,
    regle: `Il faut <b>au moins deux bonnes réponses</b>, et une seule plus vive. À égalité parfaite, personne ne l'a.`,
  },
  temps: {
    enonce: "Combien de pattes a une araignée ?",
    choix: ["6", "8", "10", "12"],
    tonScore: "Ton score",
    chrono: "Le chrono tourne. Il court <b>jusqu'à ce que tu donnes ta confiance</b>.",
    ecoule: "Temps écoulé !",
    pasEncore: `J'ai choisi « 8 », mais pas encore donné ma confiance ! La question reste ouverte… et <span class="r">le temps mord mon score</span>.`,
    retard: (s: number) => `+${s} s de retard`,
    morsure: (tic: number) => `Toutes les ${tic} secondes, une morsure…`,
    plusFort: "…de plus en plus fort !",
    donnee: "Confiance donnée ✓",
    ouf: (secondes: number, points: number) => `Ouf, je donne ma confiance : ça s'arrête. ${secondes} s de retard m'ont coûté <span class="r">${points} points</span>.`,
    pasDeReponse: "… tu ne réponds pas.",
    silence: "Pas de réponse",
    zero: `Et si tu ne réponds pas du tout ? <span class="r">0 point</span>, pas même la base…`,
    jusqua: (points: number) => `…et le temps mord jusqu'à <b>${points} points</b>. Jamais sous zéro, mais quand même : <b>répondre faux vaut mieux que se taire</b>.`,
  },
  addition: {
    mesPoints: "Mes points",
    regles: (base: number, juste: number, perte: string, gain: string, serieMax: number, vite: number): [string, string][] =>
      [
        ["Répondre", `+${base}, juste ou faux`],
        ["Avoir juste", `+${juste}`],
        ["Ta confiance", `de ${perte} à ${gain} : se tromper les yeux fermés coûte cher`],
        ["La série", `+1 dès la 2ᵉ, jusqu'à +${serieMax}`],
        ["La plus vive", `+${vite}, parmi les bonnes réponses`],
        ["Le temps", `après le chrono, il mord ton score`],
      ],
    termes: {
      base: "la base",
      juste: "juste",
      serie: "🔥 3ᵉ d'affilée",
      vite: "⚡ la plus vive",
      points: "points",
    },
    tout: (emoji: string) => `On met tout ensemble ! Ma question : juste, avec ${emoji} en confiance, troisième d'affilée, et la plus vive.`,
    total: (total: number) => `<b>${total} points</b> sur une seule question ! Au projecteur, chaque question rejoue son addition.`,
    maxi: (maxi: number, emoji: string) => `Le plus qu'une question puisse rapporter : <b>${maxi}</b>. Le moins : <span class="r">0</span>, avec ${emoji} sur une fausse réponse.`,
  },
};
