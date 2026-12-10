/**
 * Le journal des nouveautés, tel qu'il s'affiche dans le jeu.
 *
 * Il vit dans le code, et non en base : ce qui est écrit ici part avec le
 * déploiement, donc ce qu'un joueur lit correspond toujours à ce qu'il a sous
 * les doigts. Un journal en base annoncerait des nouveautés pas encore
 * livrées, ou tairait celles qui le sont.
 *
 * Tout y figure, outillage compris — un garde du hook d'avant poussée, un
 * script de déploiement, une requête allégée. Ce n'était pas le cas : les refontes internes en étaient
 * exclues, au motif qu'elles comptent pour le projet et rien pour la partie en
 * cours. C'est vrai pour un joueur ; ça ne l'est pas pour les deux personnes
 * qui poussent ici, à deux fuseaux d'écart, et qui lisent ce journal pour
 * savoir ce que l'autre a fait.
 *
 * Le tri est fait depuis le 10 décembre 2026 (décision de Pierre) : ce qui
 * ne regarde que le chantier porte `coulisses: true`, reste ici, et l'écran
 * Nouveautés le tait (`JOURNAL_DES_JOUEURS`, lib/changelog-filtre.ts).
 */
export type ChangeKind = "ajout" | "correctif" | "changement";

export interface ChangeEntry {
  kind: ChangeKind;
  text: string;
  /**
   * Ne regarde que le chantier — outillage, mode debug, déploiement, base,
   * tests. Gardée pour nous deux, qui lisons ce fichier pour savoir ce que
   * l'autre a fait ; jamais montrée aux joueurs (décision de Pierre, 10
   * décembre 2026 : l'écran Nouveautés ne parle qu'aux joueurs).
   */
  coulisses?: true;
}

/**
 * Qui a poussé cette livraison sur `main`, et l'a donc mise devant les joueurs.
 *
 * Le dépôt se pousse à deux, directement sur `main`, sans relecture : savoir
 * qui a livré une version, c'est savoir à qui poser une question dessus. Le
 * journal le dit pour ne pas avoir à ouvrir `git`.
 */
export type Pousseur = "Tony" | "Pierre";

/**
 * D'où chacun pousse.
 *
 * Ce n'est pas de la coquetterie : les deux ne sont pas dans le même fuseau —
 * Rennes est à UTC+2, la Géorgie à UTC+4, et git le confirme dans le décalage
 * de chaque commit. Une heure sans son lieu ne dit donc rien. « 00 h 15 »
 * depuis la Géorgie est une nuit de travail ; la même heure lue à Rennes
 * serait 22 h 15, et l'histoire n'est pas la même.
 *
 * Attaché à la personne et non à la livraison : c'est un fait stable, et une
 * ligne à changer le jour où l'un déménage.
 */
export const LIEUX: Record<Pousseur, string> = {
  Tony: "Rennes",
  Pierre: "la Géorgie",
};

export interface Release {
  /**
   * Où l'on en est de la route vers la v1.
   *
   * Ce n'est pas un versionnage sémantique : rien ici n'est une interface que
   * d'autres consomment. Le chiffre dit une distance — la v1 est atteinte
   * quand tous les modes de jeu prévus sont jouables.
   *
   * Trois nombres, et c'est le troisième qui fait le gros du travail :
   *
   * - **le dernier** avance pour une journée de corrections, de confort ou
   *   d'outillage — rien de neuf à jouer ;
   * - **le deuxième** pour un écran, une mécanique, un changement dans la
   *   façon de jouer ;
   * - **le premier** passera à 1 le jour où tous les modes seront jouables.
   *
   * Il tient au volume de jeu gagné, jamais au volume de code : une journée
   * entière de correctifs ne vaut qu'un cran du dernier nombre. C'est ce qui
   * évite d'arriver à la v1 par accumulation, alors qu'elle se décide.
   */
  version: string;
  /**
   * ISO, pour trier et formater ; l'affichage se charge de la mise en français.
   *
   * C'est **la date du jour où l'entrée est écrite**, pas celle de la
   * livraison qu'on complète par habitude : ajouter à la dernière en date
   * antidate le travail, et le journal cesse de dire quand les choses ont
   * changé.
   *
   * ELLE N'EST PAS UNE IDENTITÉ. Deux livraisons peuvent partager un jour, et
   * c'est la {@link Release.version} qui les distingue — y compris comme clé
   * de rendu sur l'écran Nouveautés.
   *
   * La règle inverse a tenu trois semaines sans avoir été décidée : elle est
   * arrivée avec le premier journal, rangée parmi les contrôles de forme, et
   * ne coûtait rien tant qu'une personne poussait seule. À deux, elle casse —
   * le jour n'est pas le même de part et d'autre. Un soir de Rennes est déjà
   * le lendemain en Géorgie, et le journal forçait pourtant les deux
   * livraisons dans la même case.
   */
  date: string;
  /**
   * L'heure de la poussée, « HH:MM », dans le fuseau de qui l'a poussée —
   * donc à lire avec {@link LIEUX}.
   *
   * FACULTATIVE, ET C'EST LE POINT. Six des premières livraisons ont été
   * écrites en lot plus tard (voir le commit « Rend au journal les dates de
   * son travail ») : leur heure n'existe nulle part, et l'inventer ferait
   * exactement ce que ce fichier reproche à un journal en base — annoncer
   * avec aplomb quelque chose qui n'est pas arrivé. Les dix autres viennent
   * du commit qui a introduit leur numéro, quand il tombe bien le jour
   * déclaré.
   */
  heure?: string;
  title: string;
  /** Qui l'a poussée sur `main`. Voir {@link Pousseur}. */
  pousseur: Pousseur;
  entries: ChangeEntry[];
}

export const KIND_LABEL: Record<ChangeKind, string> = {
  ajout: "Nouveau",
  correctif: "Corrigé",
  changement: "Modifié",
};

/**
 * L'ordre de lecture d'une livraison : ce qui est neuf, puis ce qui a changé,
 * puis ce qui est réparé.
 *
 * Les entrées sont écrites au fil du travail, donc dans le désordre. Les
 * regrouper à l'affichage plutôt qu'à l'écriture évite de demander à qui
 * rédige de trouver la bonne place — et une livraison de vingt lignes se
 * parcourt autrement quand les trois natures ne s'entremêlent pas.
 */
export const KIND_ORDER: ChangeKind[] = ["ajout", "changement", "correctif"];

/** Les entrées d'une livraison, groupées par nature, dans l'ordre de lecture. */
export function groupByKind(entries: ChangeEntry[]): { kind: ChangeKind; entries: ChangeEntry[] }[] {
  return KIND_ORDER.map((kind) => ({ kind, entries: entries.filter((e) => e.kind === kind) })).filter(
    (groupe) => groupe.entries.length > 0,
  );
}

export const KIND_TONE: Record<ChangeKind, string> = {
  ajout: "var(--candy-win)",
  correctif: "var(--candy-p1)",
  changement: "var(--candy-gold)",
};

/** La plus récente en tête. */
export const CHANGELOG: Release[] = [
  {
    version: "0.99.2",
    date: "2026-12-10",
    heure: "19:13",
    pousseur: "Pierre",
    title: "Tes questions, pas celles des autres",
    entries: [
      {
        kind: "correctif",
        text: "**Le jeu évite les questions que TU viens de voir**, et non plus celles de tout le monde&nbsp;: il retient tes cinq dernières parties et séances d’Entraînement, de toute la table pour une manche de Playoffs. Avant, une séance d’Entraînement ne comptait pas, et les parties des autres te privaient de questions que tu n’avais jamais eues.",
      },
      {
        kind: "correctif",
        text: "**L’onglet du navigateur a son icône partout**&nbsp;: `/favicon.ico` existe, et `www.imaniquiz.co` mène à imaniquiz.co.",
      },
    ],
  },
  {
    version: "0.99.1",
    date: "2026-12-10",
    heure: "18:40",
    pousseur: "Pierre",
    title: "Des nouveautés pour les joueurs",
    entries: [
      {
        kind: "changement",
        text: "**L’écran Nouveautés ne parle plus que de ce qui se joue**&nbsp;: l’outillage, les tests, le mode debug et la base n’y paraissent plus, et une livraison qui ne touchait qu’eux disparaît. Il ne dit plus non plus qui a livré, ni d’où, ni à quelle heure, et la pastille du menu ne s’allume plus pour une livraison sans rien de neuf à jouer.",
      },
      {
        kind: "changement",
        coulisses: true,
        text: "**Outillage**&nbsp;: 308 entrées passées en coulisses (291, puis les 17 qui commençaient encore par «&nbsp;Outillage&nbsp;») (`coulisses: true`) — gardées dans `lib/changelog.ts` pour nous deux, tues à l’écran. Les branches de Tony du 9 décembre sont fusionnées et renumérotées en 0.98.0 (le salon) et 0.99.0 (l’Arène).",
      },
    ],
  },
  {
    version: "0.99.0",
    date: "2026-12-09",
    heure: "16:00",
    pousseur: "Tony",
    title: "L’Arène se dévoile, et son classement entre dans la salle",
    entries: [
      {
        kind: "changement",
        text: "**Le classement entre dans la salle**&nbsp;: dans l’Arène, la salle et le classement ne font plus qu’un panneau, le classement à droite derrière un pointillé, de la même hauteur. **Ses lignes se partagent cette hauteur**&nbsp;: grandes à deux, serrées à huit, avec leur texte et leur figure à la même échelle.",
      },
      {
        kind: "changement",
        text: "**Plus de pile ou face entre deux propositions où personne n’est**&nbsp;: quand ni la bonne réponse ni sa rivale n’ont de figure, le face-à-face et son «&nbsp;Si c’est ça&nbsp;» n’ont d’enjeu pour personne. Elles tombent avec les autres, et la bonne s’allume.",
      },
      {
        kind: "correctif",
        text: "**Les propositions se lisent en entier dans l’Arène**&nbsp;: «&nbsp;Le gouffre Krube…&nbsp;» devient «&nbsp;Le gouffre Krubera-Voronja&nbsp;». Une proposition garde sa taille tant qu’elle tient, rétrécit un peu sur une ligne, puis passe sur deux lignes équilibrées — la trappe et les figures descendent d’autant.",
      },
      {
        kind: "correctif",
        text: "**Plus rien ne se cache dans l’Arène**&nbsp;: les temps de la course cherchent une place libre, loin des figures arrêtées et des autres temps&nbsp;; temps et chrono passent sous les coureuses au lieu de les couvrir&nbsp;; mon halo passe sous les figures et sous les propositions&nbsp;; les figures d’une proposition très choisie ne se cachent plus l’une l’autre&nbsp;; et au grand reclassement, la ligne qui monte passe bien devant celle qui descend.",
      },
      {
        kind: "changement",
        text: "**La question paraît en fondu** dans l’Arène, simplement. **Les propositions paraissent l’une après l’autre** et montent doucement à leur place — plus de chute, d’écrasement ni de poussière.",
      },
      {
        kind: "ajout",
        text: "**Le grand reclassement**&nbsp;: dans l’Arène, le classement garde l’ordre d’avant la question pendant que les points arrivent, puis tout se reclasse d’un coup, une fois le calcul fini&nbsp;: les lignes se soulèvent, celles qui montent filent vers le haut dans une traînée verte, celles qui descendent plongent en rouge, les rangs basculent, et la couronne tombe sur le nouveau meneur dans un éclat d’or.",
      },
      {
        kind: "ajout",
        text: "**La confiance d’abord**&nbsp;: quand la table s’y prête, l’Arène révèle d’abord les niveaux de confiance — une bulle au-dessus de chaque figure, l’une après l’autre, et celle qui détonne en dernier, plus grande et cerclée d’or —, puis la question, puis les propositions, puis la réponse.",
      },
      {
        kind: "ajout",
        text: "**Une vraie aura dorée** entoure qui gagne le plus à la question&nbsp;: un cœur de lumière qui respire, des rayons fins qui tournent, des grains d’or qui montent. Seule bonne réponse&nbsp;: elle s’allume au verdict. Plusieurs&nbsp;: seulement sur la plus rapide, quand elle passe sa ligne dans la course — personne à égalité. Elle reste jusqu’à la fin de la question.",
      },
      {
        kind: "correctif",
        text: "**Le classement de l’Arène est arrondi de bout en bout**&nbsp;: la barre du score et les points qui arrivent suivent la forme de leur ligne, au lieu de rectangles en travers. **« Si c’est ça… » ne se cache plus**&nbsp;: la bulle se pose au-dessus de la rangée du haut, ou sous celle du bas, par-dessus tout — elle passait sous les figures et derrière la proposition d’en dessous. **Plus de «&nbsp;Clac&nbsp;!&nbsp;»** à l’ouverture d’une trappe, **plus de «&nbsp;La table est coupée en deux&nbsp;»**, et la jointure des deux battants n’est plus qu’un fil.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Outils › «&nbsp;Le reveal de l’Arène&nbsp;»**&nbsp;: le vrai projecteur sur une partie fabriquée (scorée par le vrai barème), avec ses réglages — de 2 à 8 à table, la situation, ma réponse et ma mise, la question, la finale —, une horloge qu’on lit, arrête et rembobine, les chevauchements cerclés de rouge en direct, et la liste de ce qui a changé, à cocher. Les réglages se rangent dans une colonne à côté de la scène&nbsp;: le classement reste visible.",
      },
    ],
  },
  {
    version: "0.98.0",
    date: "2026-12-09",
    heure: "04:35",
    pousseur: "Tony",
    title: "Un salon plus aéré",
    entries: [
      {
        kind: "changement",
        text: "**Le salon se lit d’un coup d’œil**&nbsp;: la table passe au centre, avec des figures plus grandes et des places libres en pointillé. Les réglages tiennent sur une ligne de crans, chaque valeur écrite une seule fois (leur légende est dans l’infobulle). Le code devient un petit billet à côté du titre, et le conseil du stream est dans l’infobulle de l’œil.",
      },
      {
        kind: "changement",
        text: "**Ta figure propose le tuto**&nbsp;: à côté de «&nbsp;Lancer la partie&nbsp;», elle t’explique le jeu et les points en une minute, par le bouton «&nbsp;Découvrir le jeu&nbsp;» (il s’appelait «&nbsp;Comment on marque des points&nbsp;»).",
      },
      {
        kind: "changement",
        text: "**Les coins de l’écran changent de place**&nbsp;: en haut à droite, le plein écran au coin, puis les options, puis le volume. Le drapeau de la langue descend en bas à gauche, et son menu s’ouvre vers le haut.",
      },
    ],
  },
  {
    version: "0.97.0",
    date: "2026-12-09",
    heure: "11:26",
    pousseur: "Pierre",
    title: "Jouer sans compte",
    entries: [
      {
        kind: "ajout",
        text: "**Un pseudo suffit pour jouer**&nbsp;: l’écran de connexion propose d’abord «&nbsp;Jouer sans compte&nbsp;», sans identifiant ni mot de passe. C’est là que mène le bouton «&nbsp;Jouer&nbsp;» de l’accueil public. La session d’invité dure une semaine, sans mode debug, et les tables sans code réunissent les invités entre eux, comme avant.",
      },
      {
        kind: "changement",
        text: "**Les invités jouent les vraies questions**, vérifiées et sourcées, avec leurs astuces et leurs dessins, et choisissent leurs matières en Entraînement comme au salon. Jusqu’ici, ils ne tiraient que dans une trentaine de questions écrites à la main. Ce petit lot ne sert plus que devant un corpus vide, comme dans un dépôt fraîchement cloné.",
      },
      {
        kind: "changement",
        text: "**Les erreurs à revoir d’un invité** ont leur pastille dans l’Historique, et ses parties comptent dans la fenêtre qui évite de reposer les mêmes questions d’une partie à l’autre.",
      },
      {
        kind: "ajout",
        text: "**La FAQ de l’accueil** répond désormais à «&nbsp;Faut-il un compte&nbsp;?&nbsp;», en français et en anglais.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage**&nbsp;: les parcours savent entrer sans compte (`seConnecter(page, pseudo, \"invite\")`), et un parcours le vérifie.",
      },
    ],
  },
  {
    version: "0.96.0",
    date: "2026-12-08",
    heure: "14:55",
    pousseur: "Pierre",
    title: "Imani Quiz se présente",
    entries: [
      {
        kind: "ajout",
        text: "**Une page d’accueil pour qui arrive sans compte**&nbsp;: ce qu’est Imani Quiz, ses trois façons de jouer, ce qui le distingue et les questions fréquentes, en français sur imaniquiz.co et en anglais sur imaniquiz.co/en. Le bouton «&nbsp;Jouer&nbsp;» mène à la connexion&nbsp;; avec une session, on arrive toujours sur le menu.",
      },
      {
        kind: "ajout",
        text: "**À propos, Accessibilité et Nouveautés se lisent sans compte**, chacune en français et sous /en en anglais, avec son titre et sa description.",
      },
      {
        kind: "ajout",
        text: "**Un aperçu pour chaque lien partagé**&nbsp;: sur Discord, WhatsApp, X ou iMessage, un lien vers le jeu s’affiche désormais avec une image, un titre et une description.",
      },
      {
        kind: "ajout",
        text: "**Le jeu sur imaniquiz.co**&nbsp;: le domaine est relié au projet. tricky-quiz.vercel.app sert toujours le jeu, mais demande aux moteurs de ne pas l’indexer.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — référencement, pour les moteurs et pour les IA**&nbsp;: robots.txt (robots des IA nommés et admis, le jeu lui-même fermé), sitemap.xml avec les deux langues, llms.txt, manifeste, adresse canonique, versions par langue (hreflang), données structurées du jeu et de sa FAQ. La langue d’une page publique vient désormais de son adresse, et plus du navigateur&nbsp;: le robot de Google n’aurait vu que l’anglais. L’audit est dans docs/audit-seo-2026-12-08.md.",
      },
    ],
  },
  {
    version: "0.95.1",
    date: "2026-12-07",
    heure: "11:47",
    pousseur: "Pierre",
    title: "Des dessins qui se posent plus vite",
    entries: [
      {
        kind: "correctif",
        text: "**Les dessins du mot de la fin se calculent plus vite**&nbsp;: la page se figeait le temps de les calculer, jusqu’à un tiers de seconde sur un ordinateur — l’Alaska et Berlin presque deux fois moins longtemps, les plus lents d’un quart. Chaque dessin reste identique au grain près.",
      },
    ],
  },
  {
    version: "0.95.0",
    date: "2026-12-06",
    heure: "12:12",
    pousseur: "Pierre",
    title: "Un menu Accessibilité",
    entries: [
      {
        kind: "ajout",
        text: "**Options › Accessibilité**&nbsp;: un menu qui rassemble la taille du texte, la police, le mouvement réduit et l’énoncé affiché d’un coup — les trois premiers quittent Affichage et Animations. Une page «&nbsp;Accessibilité&nbsp;», ouverte depuis ce menu, dit ce que le jeu fait pour être jouable par le plus grand nombre, et où le régler.",
      },
      {
        kind: "ajout",
        text: "**L’Entraînement peut se jouer sans limite de temps**&nbsp;: un quatrième temps de réponse, «&nbsp;Sans limite&nbsp;», après 15, 30 et 60 secondes. La question attend la réponse, sans barre de temps ni points qui fondent.",
      },
      {
        kind: "ajout",
        text: "**Le texte grandit jusqu’à 200&nbsp;%**, en six crans au lieu de quatre. Les grands titres gardent leur taille, et un mot trop long pour l’écran se coupe plutôt que d’élargir la page&nbsp;: à 200&nbsp;% sur un téléphone, les menus, les Options et l’Entraînement ne défilent plus de côté.",
      },
      {
        kind: "ajout",
        text: "**Luciole, une seconde police pensée pour la basse vision**, à côté d’Atkinson Hyperlegible&nbsp;: dessinée en France pour les personnes malvoyantes, accents compris. Chaque police se montre dans sa propre écriture au moment de la choisir. Police Luciole © Laurent Bourcellier & Jonathan Perez, sous licence CC BY 4.0.",
      },
      {
        kind: "ajout",
        text: "**L’énoncé peut paraître d’un coup**&nbsp;: un réglage l’affiche entier au lieu de l’écrire lettre à lettre. Le temps laissé pour le lire ne change pas.",
      },
      {
        kind: "correctif",
        text: "**À 200&nbsp;%, plus rien ne dépasse**&nbsp;: la version sortait du bouton Nouveautés, la colonne des Options coupait «&nbsp;Accessibilité&nbsp;», le champ du code de table élargissait l’écran Jouer, et le score de l’Entraînement passait hors de l’écran d’un téléphone. Les niveaux de confiance et le choix de la police s’étalent sur moins de colonnes quand le texte grandit.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Astuces — chaque avis a son anglais**&nbsp;: les 366 avis qui gardent ou corrigent une astuce portent sa traduction anglaise, et l’explication réécrite quand il y en a une. Suivre l’avis puis lancer le script d’application écrit les deux langues ensemble, et reporte l’anglais dans les lots de traduction&nbsp;; une correction retouchée à la main laisse l’anglais tel qu’il était, et le script le dit. Avant, seul le français changeait.",
      },
      {
        kind: "correctif",
        text: "**À la manette, le curseur ne remonte plus tout seul en changeant d’écran**&nbsp;: en arrivant sur Jouer, un appui rapide vers le bas pouvait être défait un quart de seconde plus tard, le curseur revenant sur Multijoueur. Le focus que le jeu pose pour les lecteurs d’écran arrivait trop tard, et reprenait la main à qui l’avait déjà déplacé.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Outillage — un rythme jamais réglé n’est pas «&nbsp;Sans limite&nbsp;»**&nbsp;: le rythme de l’Entraînement jamais réglé sur un appareil se lisait comme un zéro, et serait devenu «&nbsp;Sans limite&nbsp;» par défaut. Un test le tient.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Outillage — le parcours de la royale laisse la partie finir**&nbsp;: il attendait l’écran de fin trois minutes, soit quatre questions à quarante secondes&nbsp;; quand les bots tenaient jusqu’à la cinquième, il échouait à quelques secondes de la fin et refusait la poussée. Il attend désormais cinq minutes.",
      },
    ],
  },
  {
    version: "0.94.1",
    date: "2026-12-05",
    heure: "18:48",
    pousseur: "Pierre",
    title: "Trois chiffres remis droits",
    entries: [
      {
        kind: "correctif",
        text: "**Trois questions corrigées**&nbsp;: Cristiano Ronaldo compte 140 buts en Ligue des champions, pas 141 — le 141ᵉ venait d’un tour préliminaire&nbsp;; Lord Kelvin, né à Belfast, est dit britannique et non écossais&nbsp;; et le Pulitzer posthume de Sylvia Plath n’est plus présenté comme une première.",
      },
      {
        kind: "changement",
        text: "**Deux questions retirées**&nbsp;: celle sur la capitale d’Israël et celle sur son drapeau ne sortent plus en partie.",
      },
    ],
  },
  {
    version: "0.94.0",
    date: "2026-12-05",
    heure: "13:06",
    pousseur: "Pierre",
    title: "Des capitales qui apprennent quelque chose",
    entries: [
      {
        kind: "changement",
        text: "**143 capitales, drapeaux et monnaies ont une vraie explication**&nbsp;: au lieu de redire la réponse, chacune apporte un ou deux faits qu’on ne devine pas — Ankara qui s’appelait Angora, Oslo qui fut Christiania, les neuf bandes du drapeau grec —, vérifiés contre deux sources citées. Chaque mauvaise proposition a sa note, en français comme en anglais, et les astuces fausses ou trop longues (Bakou, Berne, Bratislava, Astana) sont reprises.",
      },
      {
        kind: "correctif",
        text: "**Deux doublons réécrits**&nbsp;: les isotopes et l’azote deviennent deux questions neuves, le deutérium et Daniel Rutherford qui isole l’azote en 1772. Le nombre de membres de l’OCDE est daté de 2025.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Astuces — un avis vérifié sur chaque astuce à trancher**&nbsp;: les 466 entrées signalées portent un avis — la garder, la corriger ou l’écarter —, avec ce qui a été vérifié et contre quelles sources. Un bouton « Suivre l’avis » le reprend d’un clic&nbsp;; la décision reste à qui tranche, et rien ne s’applique sans le script d’application.",
      },
    ],
  },
  {
    version: "0.93.1",
    date: "2026-12-05",
    heure: "07:46",
    pousseur: "Pierre",
    title: "Toutes les questions en anglais",
    entries: [
      {
        kind: "correctif",
        text: "**77 questions corrigées en français**, relevées en traduisant le corpus et vérifiées contre deux sources&nbsp;: les membres de l’OCDE, de l’OTAN et de l’UE à jour, Ankara et Astana rangées en Asie, la ville ronde de Bagdad rendue à al-Mansour, Terre-Neuve qui n’était pas canadienne en 1901, les astuces de Bissau et de la Norvège remises à leur place, des propositions trop longues raccourcies et des bonnes réponses qui ne se reconnaissent plus à leur longueur.",
      },
      {
        kind: "changement",
        text: "**Plus aucune question n’est écartée des parties en anglais**&nbsp;: les 134 qu’on mettait de côté — jeux de mots, leurres qui ne piégeaient qu’en français, références surtout françaises — sont adaptées, et toute la matière se joue désormais dans les deux langues.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — une question naît avec sa traduction anglaise**&nbsp;: un lot de nouvelles questions qui n’en porte pas, ou dont la traduction reste « à adapter », n’écrit rien, et `questions:ajouter` écrit les deux ensemble. Et `questions:corriger` verse un fichier de corrections vérifiées comme autant de retouches de Debug › Corpus, consignées au journal.",
      },
    ],
  },
  {
    version: "0.93.0",
    date: "2026-12-04",
    heure: "21:46",
    pousseur: "Pierre",
    title: "Les questions en anglais",
    entries: [
      {
        kind: "ajout",
        text: "**On joue en anglais**&nbsp;: une partie ouverte depuis l’interface en anglais pose ses questions en anglais — énoncé, propositions, explication, notes et astuce. Toute la table joue dans la langue de qui ouvre la partie, Entraînement, Multijoueur, Battle Royale et Playoffs compris, et la partie se relit dans cette langue dans l’Historique et «&nbsp;Mes erreurs&nbsp;». Les 134 questions encore à adapter ne sortent qu’en français. Les questions de démonstration sont traduites elles aussi.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage — les usages du dépôt remis à jour**&nbsp;: AGENTS.md ne se contredit plus sur les parcours qui figent en Firefox (un jeu ouvert à côté, mesuré le 22 novembre, et non la charge), renvoie aux deux commandes de migration qui marchent plutôt qu’à `npm run db:migrate` seul, dit que Hyphe lira la base de questions — il ne la lit pas encore —, et perd les récits d’outils retirés.",
      },
    ],
  },
  {
    version: "0.92.3",
    date: "2026-12-04",
    heure: "12:06",
    pousseur: "Pierre",
    title: "Imani Quiz, avec un seul z",
    entries: [
      {
        kind: "changement",
        text: "**Le jeu s’écrit Imani Quiz, avec un seul z**, comme son domaine, imaniquiz.co&nbsp;: l’onglet du navigateur, l’écran de connexion, le tuto, la page «&nbsp;À propos&nbsp;» et la trappe de la Battle Royale.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — tout le corpus traduit en anglais, hors du jeu**&nbsp;: les 3&nbsp;238 questions vérifiées, en 65 lots, dont 3&nbsp;104 prêtes et 134 à adapter (jeux de mots, références surtout françaises, astuces à réécrire, faits douteux). Quatre traducteurs en même temps font un lot de cinquante par minute environ. Les traducteurs ont aussi relevé des erreurs dans des questions «&nbsp;vérifiées&nbsp;» en français — effectifs de l’OCDE, de l’OTAN, de l’UE et de l’OMC périmés, une quarantaine de dates et de chiffres à reprendre, deux astuces interverties —, rassemblées pour être corrigées.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — les traductions rangées dans la base de questions**&nbsp;: une table à part, une ligne par question et par langue, que la question supprimée emporte avec elle. Les 3&nbsp;238 questions y sont en anglais&nbsp;; le jeu ne les montre pas encore. `npm run traductions:importer -- en` les y reverse après une retouche de lot, à blanc d’abord.",
      },
      {
        kind: "ajout",
        text: "**1&nbsp;227 astuces de plus à la fin des questions**&nbsp;: celles des lots 1 à 5, 7 et 8, écrites en novembre et restées dans leurs fichiers, sont passées dans la base. 452 attendent encore qu’on les tranche dans Debug › Astuces.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — ces astuces traduites en anglais**&nbsp;: les jeux de mots qui ne tenaient qu’en français sont réécrits avec une accroche anglaise. 2&nbsp;751 des 3&nbsp;238 traductions ont désormais une astuce. Les traducteurs ont relevé cinq faits douteux dans les astuces françaises (saint Denis, Foucault, la Switch 2, M-Two, les côtes du Canada), notés pour être corrigés.",
      },
    ],
  },
  {
    version: "0.92.2",
    date: "2026-12-04",
    heure: "12:05",
    pousseur: "Pierre",
    title: "La surveillance, et le debug trié",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — Debug › Surveillance**&nbsp;: le site tient-il (version servie, chaque base sondée avec son aller-retour, pannes du jour), qui joue (personnes distinctes par jour, bots exclus, et parties par mode sur quatorze jours), ce qui casse (pannes du serveur et rapports des navigateurs, par jour), et ce que ça coûte (les appels Vercel du mois, estimés d’après les parties, face au quota de l’offre gratuite, avec la projection de fin de mois). Tout vient de nos propres tables&nbsp;: aucune mesure d’audience, donc aucun bandeau de cookies.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — être prévenu**&nbsp;: une adresse publique, `/api/sante`, dit si le site et ses deux bases répondent, pour un service de surveillance externe qui l’interroge toutes les cinq minutes. Et chaque panne du serveur peut sonner sur un salon Discord — une fois par heure au plus pour la même, sans le nom de qui jouait —, dès que le webhook est posé chez Vercel. Un bouton l’essaie depuis l’onglet.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Outillage — un premier lot de questions en anglais**, en pilote&nbsp;: quarante questions vérifiées, dans un fichier du dépôt et pas encore dans le jeu. Trente-huit traduites, deux à adapter&nbsp;; les astuces bâties sur un mot français sont réécrites, pas traduites.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage — le debug fait le tri**&nbsp;: «&nbsp;Éprouver&nbsp;» part (les pièces du reveal du duel et le barème ne servaient plus), et «&nbsp;Système&nbsp;» se fond dans la Surveillance, qui s’ouvre désormais en arrivant — avec le journal détaillé des erreurs sous ses graphiques, et le nombre de signalements à traiter. Le brouilleur de réseau, le diagnostic de manette et un autocollant à décoller vont dans un petit onglet «&nbsp;Outils&nbsp;». Les anciennes adresses mènent toujours quelque part.",
      },
    ],
  },
  {
    version: "0.92.1",
    date: "2026-12-02",
    heure: "22:01",
    pousseur: "Pierre",
    title: "Le serveur déménage à côté des bases",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "**Outillage — le serveur du jeu tourne à Dublin, à côté des bases**&nbsp;: il tournait à Washington pendant que les deux bases sont en Irlande, et chaque relevé d’une partie — une fois par seconde et par joueur — traversait l’Atlantique pour chaque requête à la base. Et les relevés des parties ne passent plus par le garde de connexion, qui les comptait une seconde fois chez Vercel&nbsp;: ils vérifient la session eux-mêmes. Deux fois moins d’appels comptés pour la même partie.",
      },
    ],
  },
  {
    version: "0.92.0",
    date: "2026-12-02",
    heure: "15:10",
    pousseur: "Tony",
    title: "Le jeu s’appelle Imani Quizz",
    entries: [
      {
        kind: "changement",
        text: "**Le jeu a trouvé son nom&nbsp;: Imani Quizz.** Il remplace «&nbsp;Tricky Quiz&nbsp;» partout où il s’affiche — l’onglet du navigateur, l’écran de connexion, le menu et sa carte, l’écran «&nbsp;À propos&nbsp;», le premier mot du tuto, l’écran d’erreur au démarrage — en français comme en anglais. La pub de la Battle Royale suit&nbsp;: «&nbsp;Tricky Cola&nbsp;» devient «&nbsp;Imani Cola&nbsp;». Les noms techniques (dépôt, bases, paquet) ne changent pas.",
      },
    ],
  },
  {
    version: "0.91.9",
    date: "2026-12-02",
    heure: "15:10",
    pousseur: "Tony",
    title: "Les bulles du tuto ne cachent plus rien",
    entries: [
      {
        kind: "correctif",
        text: "**Les bulles du tuto des points ne cachent plus rien**&nbsp;: dans «&nbsp;Une addition complète&nbsp;», les termes apparaissaient un à un sous la bulle qui les annonçait, et la réaction du guide (😬, 😮‍💨) se posait sur ses propres mots. Une bulle évite désormais ce qui va paraître pendant qu’elle est ouverte.",
      },
    ],
  },
  {
    version: "0.91.8",
    date: "2026-12-02",
    heure: "15:09",
    pousseur: "Tony",
    title: "L’Arène prend son temps, et s’épure",
    entries: [
      {
        kind: "changement",
        text: "**L’Arène se joue moins vite**&nbsp;: toute la scène — figures qui volent, trappes, verdict, lumière, classement — avance à un rythme plus posé, le même sur tous les écrans. La course autour de l’arène garde son allure.",
      },
      {
        kind: "changement",
        text: "**Plus d’autocollants dans l’Arène, pour le moment**&nbsp;: ni sur l’énoncé, ni au-dessus des sièges, ni sur les tuiles, ni dans le classement — et plus d’affiches de situation ni de pluie d’emoji. Le temps qu’ils prenaient est rendu à la partie.",
      },
      {
        kind: "changement",
        text: "**Le classement de l’Arène s’épure**&nbsp;: plus de titre, de règle des vagues, d’addition ni de flèches de rang — le rang, la figure, le nom, le ✓ ou le ✗, les points qui arrivent et le score.",
      },
      {
        kind: "correctif",
        text: "**L’énoncé se lit droit**&nbsp;: ses mots ne penchent plus et ne grossissent plus en arrivant, et le soulignement au pointillé est retiré. **L’arène n’est plus plongée dans le noir**&nbsp;: un voile violet léger autour de la bonne réponse, des tuiles tombées qui pâlissent au lieu de noircir, une salle plus claire.",
      },
      {
        kind: "correctif",
        text: "**Les médailles ne cachent plus la figure**&nbsp;: petites, elles pendent à la hanche, du côté de la salle. **«&nbsp;Bonne réponse&nbsp;» ne se pose plus sur les têtes** — au-dessus de la tuile, ou dessous quand une autre la surmonte —, et **le drapeau du temps se plante à côté de sa coureuse**, plus sur sa tête&nbsp;: mesuré image par image sur une partie à huit.",
      },
      {
        kind: "ajout",
        text: "**La fête du verdict**&nbsp;: une onde dorée part de la bonne réponse, et une gerbe de confettis en jaillit, retombe en tournoyant et s’efface.",
      },
    ],
  },
  {
    version: "0.91.7",
    date: "2026-12-02",
    heure: "15:07",
    pousseur: "Pierre",
    title: "L’Arène tient quand quelqu’un s’en va",
    entries: [
      {
        kind: "correctif",
        text: "**Le projecteur de l’Arène ne tombe plus sur «&nbsp;Ça a cassé&nbsp;» après un départ en route**&nbsp;: la forme de la table comptait la personne partie, l’affiche de la situation ne regardait que celles restées — et quand la seule bonne réponse était celle de la personne partie, l’affiche «&nbsp;contre toute la table&nbsp;» cherchait en vain qui l’avait trouvée. L’affiche ne regarde plus que qui est resté. Trouvé dans le journal des erreurs, en enquêtant sur un parcours qui échouait de loin en loin.",
      },
    ],
  },
  {
    version: "0.91.6",
    date: "2026-12-02",
    heure: "14:35",
    pousseur: "Pierre",
    title: "Les derniers points de l’audit",
    entries: [
      {
        kind: "correctif",
        text: "**Un inconnu ne peut plus fermer un compte à tout le monde**&nbsp;: trente échecs de connexion, d’où qu’ils viennent, bloquaient le compte pour tous, son titulaire compris. La limite vise désormais l’adresse qui essaie — dix essais par quart d’heure, un réseau IPv6 comptant pour une seule adresse.",
      },
      {
        kind: "correctif",
        text: "**Un programme de Playoffs inventé ne bloque plus un match**&nbsp;: une manche dont la matière n’existe pas est tirée au sort au lieu d’être écrite telle quelle — elle faisait échouer le lancement de la manche suivante, et le match restait en cours, sans suite, pour toute la table.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Outillage — le journal des erreurs garde les pannes du serveur**&nbsp;: les rapports des navigateurs et les pannes du serveur ont chacun leurs trois cents lignes (il en gardait d’ailleurs trois cent une), et un rapport ne peut plus se faire passer pour une panne du serveur. Les signalements ont aussi un plafond par adresse — cent par jour, retirés compris —, plus seulement par identité&nbsp;: une identité de démonstration naît à chaque connexion.",
      },
    ],
  },
  {
    version: "0.91.5",
    date: "2026-12-02",
    heure: "13:45",
    pousseur: "Pierre",
    title: "Le « 3, 2, 1 » ne se saute plus",
    entries: [
      {
        kind: "correctif",
        text: "**Au lancement d’une partie, les propositions n’apparaissent plus un instant avant le décompte**&nbsp;: l’horloge de l’écran repartait du zéro du salon au lieu du temps servi par le serveur, et pendant un quart de seconde la question semblait ouverte — un clic sur une proposition était alors refusé, et le panneau de certitude apparaissait puis disparaissait, sans rien dire. Trouvé en mesurant un parcours qui échouait une fois sur douze.",
      },
    ],
  },
  {
    version: "0.91.4",
    date: "2026-12-02",
    heure: "13:00",
    pousseur: "Pierre",
    title: "Next.js à jour de ses failles",
    entries: [
      {
        kind: "correctif", coulisses: true,
        text: "**Outillage — Next.js passe de la 16.3.0 à la 16.4.6**, qui corrige des failles connues&nbsp;: un déni de service par les Server Actions, que le jeu emploie partout, et plusieurs exécutions de code à distance par l’optimisation d’images. Les dépendances servies aux joueurs n’ont plus aucune faille connue&nbsp;; il en reste quatre, modérées, dans l’outil de migration, qui ne tourne jamais sur le site.",
      },
    ],
  },
  {
    version: "0.91.3",
    date: "2026-12-02",
    heure: "11:00",
    pousseur: "Pierre",
    title: "Ce qu’un joueur pressé trouvait",
    entries: [
      {
        kind: "correctif",
        text: "**Marteler «&nbsp;Question suivante&nbsp;» n’avance plus que d’une question**&nbsp;: les clics se mettent en file, et chacun faisait passer une question, répondue ou non — huit clics rapides menaient au bilan, 0 sur 5. Un clic venu d’une question déjà quittée ne fait plus rien. Trouvé par les tests de comportement de l’audit.",
      },
      {
        kind: "correctif",
        text: "**Une séance rechargée garde la proposition touchée**&nbsp;: elle ne vivait que dans l’écran, et après un rechargement la certitude ne s’offrait plus — alors que le choix était bien enregistré.",
      },
      {
        kind: "correctif",
        text: "**Les propositions ne changent plus de place d’un rechargement à l’autre**&nbsp;: l’écran de l’Entraînement les remélangeait au hasard, après le serveur, et chaque page ouverte en pleine question levait une erreur d’affichage. Il garde maintenant l’ordre que le serveur a tiré.",
      },
      {
        kind: "correctif",
        text: "**Revenir en arrière depuis le bilan montre la séance qu’on vient de finir**&nbsp;: la page de l’Entraînement revenait de la mémoire du navigateur, d’avant la séance, et «&nbsp;Tes dernières séances&nbsp;» disait «&nbsp;Rien encore&nbsp;».",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage**&nbsp;: les six scénarios de l’Entraînement qui ont trouvé ces défauts — marteler, recharger, deux onglets, Échap martelé, retour arrière, «&nbsp;Commencer&nbsp;» martelé — rejoignent les parcours de chaque poussée (`e2e/comportements-solo.spec.ts`), pour environ une minute et demie de plus.",
      },
    ],
  },
  {
    version: "0.91.2",
    date: "2026-12-01",
    heure: "23:00",
    pousseur: "Pierre",
    title: "L’audit de sécurité, suite",
    entries: [
      {
        kind: "correctif",
        text: "**Le récap et l’Historique ne donnent plus les réponses d’une séance en cours**&nbsp;: le récap d’un entraînement s’ouvrait avant la fin et corrigeait toutes les questions, à venir comprises&nbsp;; il ne montre plus que celles déjà réglées. Et l’Historique ne dit plus juste ou faux d’une proposition touchée tant que la certitude n’est pas annoncée.",
      },
      {
        kind: "correctif",
        text: "**Le temps de réponse ne se triche plus**&nbsp;: le temps qu’annonce le navigateur reste cru, mais pas plus de deux secondes en avance sur ce que le serveur a vu — une annonce à zéro forgée à la main gagnait le point de la plus vive, effaçait la saignée et départageait le classement. En Multijoueur classique, une réponse ou une certitude datée d’avant l’apparition des propositions est refusée, comme en Battle Royale, et une certitude posée après la grâce aussi.",
      },
      {
        kind: "correctif",
        text: "**Les limites tiennent face à une rafale**&nbsp;: le quota de créations et la limite d’essais de connexion lisaient leur compteur avant d’écrire l’essai, si bien que des appels simultanés passaient tous. Chaque essai prend désormais sa place d’abord. «&nbsp;Rejouer ces questions&nbsp;», dans l’Historique, passe aussi par le quota, et un accès IPv6 compte pour une seule adresse au lieu de 2⁶⁴.",
      },
      {
        kind: "correctif",
        text: "**Ce qu’envoie le navigateur est borné**&nbsp;: un format de salon inventé n’ouvre plus de Playoffs hors quota ni un programme d’un million de manches, une matière qui n’en est pas une revient à «&nbsp;toutes&nbsp;», et un pseudo d’invité est contrôlé sous la forme où il s’affichera — «&nbsp;Pierre&nbsp;» suivi d’espaces, ou d’un caractère invisible, ne passe plus.",
      },
    ],
  },
  {
    version: "0.91.1",
    date: "2026-12-01",
    heure: "22:10",
    pousseur: "Pierre",
    title: "La bonne réponse ne voyage plus en tête",
    entries: [
      {
        kind: "correctif",
        text: "**La bonne réponse ne se lit plus dans l’onglet Réseau**&nbsp;: le serveur envoyait les propositions dans l’ordre du corpus, où la bonne vient toujours en premier, et seul l’écran les mélangeait. Il les mélange désormais lui-même, d’un tirage qu’on ne peut pas refaire chez soi, et le même à chaque rafraîchissement — en Entraînement, en Multijoueur et en Battle Royale. Trouvé par l’audit de sécurité du 1er décembre.",
      },
    ],
  },
  {
    version: "0.91.0",
    date: "2026-12-01",
    heure: "22:21",
    pousseur: "Tony",
    title: "L’Arène en bol, et la lumière sur la bonne réponse",
    entries: [
      {
        kind: "changement",
        text: "**L’Arène s’ouvre vers le haut, en bol**&nbsp;: la question reste en haut, les propositions se posent juste dessous, et les sièges font un demi-cercle qui descend autour d’elles — les réponses tombent dans le bol au lieu de monter dans un dôme. La course autour de l’arène suit le bol, et le podium se lève en haut, à la place des propositions. **Le classement devient une colonne sur toute la hauteur**, à côté de la question et de l’arène, et **la question se centre sur l’arène**, en plus grand. Le bouton «&nbsp;Question suivante&nbsp;» passe à gauche, sous l’arène.",
      },
      {
        kind: "ajout",
        text: "**La lumière sur la bonne réponse**&nbsp;: au verdict, l’arène s’assombrit autour d’elle, la tuile éclate en grandissant, des rayons dorés tournent derrière, un reflet la balaie deux fois, «&nbsp;Bonne réponse&nbsp;» claque au-dessus, des étincelles l’entourent et les figures qui avaient bon prennent un halo vert. Tout s’éteint avant la course.",
      },
      {
        kind: "ajout",
        text: "**Le classement réagit à ce qui s’y passe**&nbsp;: qui prend la tête s’allume d’or, un reflet balaie sa ligne et sa couronne grossit en arrivant&nbsp;; qui double s’allume de vert, qui est doublé de rouge, en tremblant&nbsp;; une égalité allume les deux lignes de blanc. Au reclassement, une remontée ou une chute de deux places ou plus s’allume aussi. Et **la colonne se centre dans la hauteur de la page**, quel que soit le nombre de joueurs.",
      },
      {
        kind: "ajout",
        text: "**La question entre en scène**&nbsp;: dans l’Arène, les mots de l’énoncé tombent l’un après l’autre, un reflet doré balaie la carte et un soulignement au pointillé se dessine dessous. Puis **les propositions sortent de la question et tombent à leur place**, s’écrasent un instant en touchant et soulèvent une couronne de grains. Tout se joue avant que les figures ne quittent leur siège&nbsp;: la question ne dure pas plus longtemps.",
      },
      {
        kind: "ajout",
        text: "**Les situations rares ont leur affiche**&nbsp;: au verdict, une affiche de BD claque au milieu de l’arène, sous une pluie d’emoji — «&nbsp;Coup de bol&nbsp;!&nbsp;» (seule bonne réponse, au hasard), «&nbsp;Léa contre toute la table&nbsp;!&nbsp;», «&nbsp;Hécatombe&nbsp;!&nbsp;» (avec le compte des yeux fermés), «&nbsp;Carton plein&nbsp;!&nbsp;». Les situations plus courantes — tout misé et à côté, seule erreur de la table, le troupeau — n’ont qu’un halo de couleur sur les personnes concernées&nbsp;: une affiche à chaque question ne surprendrait plus. Avant le verdict, un suspense ne dit que ce qui se voit&nbsp;: «&nbsp;Une voix contre toutes&nbsp;?&nbsp;». **Les mises en scène de l’Arène selon la table se jouent enfin**&nbsp;: la forme de la table restait toujours «&nbsp;partagée&nbsp;», si bien que le retour du héros, le voile de l’hécatombe et l’ola du carton plein n’apparaissaient jamais.",
      },
      {
        kind: "changement",
        text: "**L’Arène en bol parle aussi anglais**&nbsp;: les affiches des situations, le suspense d’avant le verdict et l’étiquette «&nbsp;Bonne réponse&nbsp;» suivent la langue de qui regarde.",
      },
    ],
  },
  {
    version: "0.90.3",
    date: "2026-12-01",
    heure: "14:45",
    pousseur: "Pierre",
    title: "Les questions du tuto suivent la langue",
    entries: [
      {
        kind: "changement",
        text: "**En anglais, le tuto des points pose ses questions en anglais**&nbsp;: la capitale de l’Australie, les cœurs de la pieuvre et les pattes de l’araignée, comme la question d’aperçu des Options. Elles font partie de la leçon, pas des questions du jeu, qui restent en français pour l’instant.",
      },
    ],
  },
  {
    version: "0.90.2",
    date: "2026-12-01",
    heure: "10:55",
    pousseur: "Pierre",
    title: "Tout le jeu parle anglais",
    entries: [
      {
        kind: "ajout",
        text: "**Tout le jeu se joue en anglais**&nbsp;: l’Entraînement, le Multijoueur, la Battle Royale, les Options, l’Historique, l’Album, les autocollants et la figure se traduisent avec la langue choisie. Le récit du tuto des points aussi&nbsp;: cartes, bulles de l’avatar et étiquettes, avec les noms des cinq niveaux de confiance. Les questions et le journal des nouveautés restent en français, pour l’instant — et les lecteurs d’écran lisent le journal avec la voix française.",
      },
      {
        kind: "changement",
        text: "**En français aussi, quelques phrases changent**&nbsp;: le tuto des points ne dit plus «&nbsp;elle&nbsp;» de Léa («&nbsp;Léa hésite&nbsp;», «&nbsp;Léa garde&nbsp;»)&nbsp;; les pluriels sont justes au singulier («&nbsp;1 point perdu&nbsp;», «&nbsp;1 point&nbsp;»)&nbsp;; le temps moyen du classement du Multijoueur s’écrit «&nbsp;2,3 s&nbsp;», à la française&nbsp;; et le motif de signalement choisi en un clic est enregistré dans la langue de qui signale.",
      },
      {
        kind: "correctif",
        text: "**Le refus de créer trop de parties d’un coup se dit dans la langue de chaque écran**&nbsp;: le serveur n’envoie plus une phrase française mais un code, que l’Entraînement, le Multijoueur et la Battle Royale mettent en mots. Le numéro de version du journal, la commande du diagnostic de la manette et les marques de la scène de pub passent aussi à l’écart du texte à traduire.",
      },
      {
        kind: "changement",
        text: "**Le décompte de la Battle Royale dit «&nbsp;On compte qui reste…&nbsp;»**&nbsp;: l’ancienne formule supposait un féminin.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage**&nbsp;: la liste des écrans traduits couvre tous les écrans du jeu, hors debug, et un test les relit pour refuser tout texte en dur qui reviendrait. Un parcours en anglais fait le tour de l’Entraînement, du salon et du tuto des points, des Options, de l’Historique et des Statistiques, avec une capture de chaque écran.",
      },
    ],
  },
  {
    version: "0.90.1",
    date: "2026-12-01",
    heure: "00:15",
    pousseur: "Pierre",
    title: "La connexion et le menu en anglais",
    entries: [
      {
        kind: "ajout",
        text: "**La connexion, le menu, la barre du haut, la pause et les écrans d’erreur se traduisent en anglais** avec la langue choisie. Les refus de la connexion (trop d’essais, pseudo refusé…) passent par des codes que l’écran met en phrase, au lieu d’arriver en français du serveur. Sur l’écran de connexion, le surtitre «&nbsp;Quiz en duel · à deux&nbsp;» et la ligne «&nbsp;Pas d’inscription — deux comptes, plus le compte de démonstration&nbsp;» sont supprimés. **Un drapeau dans la barre du haut, à côté du volume, donne la langue d’un clic**&nbsp;: le drapeau du Royaume-Uni pour l’anglais, celui de la France pour le français, et un petit menu pour passer de l’une à l’autre — sur tous les écrans, connexion comprise, où le choix de langue sous le formulaire disparaît.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage**&nbsp;: le détecteur de texte en dur reconnaît aussi les gabarits à variables et les libellés conditionnels dans un objet, et laisse passer les codes en minuscules à tirets. Un parcours joue la connexion et le menu en anglais.",
      },
    ],
  },
  {
    version: "0.90.0",
    date: "2026-11-29",
    heure: "23:22",
    pousseur: "Pierre",
    title: "Le jeu parle anglais",
    entries: [
      {
        kind: "ajout",
        text: "**Le jeu parle anglais**&nbsp;: la langue se choisit dans Options › Affichage et à la connexion. Par défaut, c’est celle du navigateur, et l’anglais si elle n’est pas connue. Les noms des matières sont déjà traduits&nbsp;; le reste de l’interface le sera au fil des prochaines versions, et les questions restent en français pour l’instant.",
      },
    ],
  },
  {
    version: "0.89.14",
    date: "2026-11-28",
    heure: "13:12",
    pousseur: "Pierre",
    title: "Vingt questions sur les fiertés, et un corpus relu pour ne plus présenter une femme par son mari",
    entries: [
      {
        kind: "ajout",
        text: "**Vingt questions d’histoire et de culture LGBTQ+**&nbsp;: Stonewall, le drapeau arc-en-ciel et le drapeau trans, le premier mariage pour tous aux Pays-Bas et la loi française de 2013, Badinter et la loi de 1982, le 17&nbsp;mai, Alan Turing, Sappho, Marsha P. Johnson, Harvey Milk, Magnus Hirschfeld, Billie Jean King, Sally Ride, James Baldwin, Act Up-Paris, Foucault, «&nbsp;Orlando&nbsp;» et «&nbsp;Moonlight&nbsp;». Le corpus n’en comptait qu’une sur 3&nbsp;218. Huit ont un dessin&nbsp;: le drapeau de 1978 qui passe de huit bandes à six, l’obélisque de la Concorde coiffé de rose, les quatre mariages d’Amsterdam à minuit…",
      },
      {
        kind: "changement",
        text: "**Dix-neuf questions relues**, après un audit du corpus&nbsp;: Frida Kahlo n’est plus présentée par Diego Rivera, ni Marie Curie, Beauvoir ou Lee Krasner par leur conjoint, Anna Bertha Röntgen a son nom sur la radiographie, et Judith Butler n’est plus genrée («&nbsp;Qui a théorisé…&nbsp;»). Les tournures «&nbsp;cloué au lit&nbsp;», «&nbsp;nain grotesque&nbsp;», «&nbsp;pygmées&nbsp;» ou «&nbsp;Indiens du Brésil&nbsp;» sont reprises. Et **238 astuces du lot&nbsp;6** sont arrivées dans le jeu.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Les nouvelles questions naissent dans Tricky Quiz**, plus dans Hyphe. `npm run questions:ajouter` les écrit, à blanc d’abord, et refuse un lot incomplet&nbsp;: deux sources par question, une astuce, un niveau, une note par mauvaise proposition, des propositions de 60&nbsp;caractères au plus, et une bonne réponse qu’on ne reconnaît pas à sa longueur.",
      },
    ],
  },
  {
    version: "0.89.13",
    date: "2026-11-27",
    heure: "22:53",
    pousseur: "Pierre",
    title: "Quatorze dessins de plus : toutes les questions qui en appelaient un en ont un",
    entries: [
      {
        kind: "ajout",
        text: "**Quatorze dessins de plus, et le dernier lot**&nbsp;: 415 questions du corpus ont maintenant un dessin — toutes celles où un dessin aide à comprendre la réponse. Le Mékong et ses six pays, Chongqing aussi vaste que l’Autriche, l’Outback vide au cœur de l’Australie, la Gambie enclavée dans le Sénégal, et la dorsale qui écarte les deux rives de l’Atlantique. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.12",
    date: "2026-11-27",
    heure: "22:53",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, des Andes à l’Empire mongol",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 401 questions du corpus en ont un. La Bolivie privée de sa côte, les 7&nbsp;000&nbsp;km des Andes, la baie d’Hudson qui gèle mois après mois, l’Empire mongol d’un seul tenant sur 24 millions de km², et la ceinture de feu qui fait le tour du Pacifique. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.11",
    date: "2026-11-27",
    heure: "22:53",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de Madrid au soleil de minuit",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 386 questions du corpus en ont un. Plus d’un habitant de l’Afrique sur sept au Nigeria, les routes qui partent du km&nbsp;0 de Madrid, Berne entre Zurich et Genève, le soleil de minuit sur la Norvège, et Kaliningrad coupée du reste de la Russie. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.10",
    date: "2026-11-27",
    heure: "22:53",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de la route de Gama au mur d’Hadrien",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 371 questions du corpus en ont un. La route de Vasco de Gama autour de l’Afrique, le détour que le canal de Suez épargne, les quatre nations du Royaume-Uni, les 118&nbsp;km du mur d’Hadrien et les 75 volcans de l’Indonésie. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.9",
    date: "2026-11-27",
    heure: "19:28",
    pousseur: "Pierre",
    title: "Un jeu qui ne suppose rien de qui joue",
    entries: [
      {
        kind: "ajout",
        text: "**Ta figure peut porter les couleurs de sa fierté**&nbsp;: l’atelier gagne un onglet Badge, avec huit drapeaux — arc-en-ciel, trans, bi, pan, lesbien, non-binaire, asexuel et intersexe. Il gagne aussi des boucles d’oreilles, des paillettes et du maquillage, pour toutes les figures. Dans Options › Apparence, six touches de couleur reprennent les drapeaux, et un décor Fierté fait monter des cœurs sous l’arc-en-ciel.",
      },
      {
        kind: "ajout",
        text: "**On peut signaler une question blessante**&nbsp;: «&nbsp;Le contenu est blessant ou stéréotypé&nbsp;» rejoint les motifs en un clic, à côté de «&nbsp;La réponse est fausse&nbsp;». Une question peut être juste et blesser quand même.",
      },
      {
        kind: "ajout",
        text: "**Nouveau réglage, «&nbsp;Masquer les emotes des autres&nbsp;»**, dans Options › Affichage&nbsp;: les réactions des autres ne s’affichent plus et ne sonnent plus, au Battle Royale comme dans le Récap. Les tiennes restent visibles, et tu peux toujours en envoyer.",
      },
      {
        kind: "ajout",
        text: "**Nouveau réglage d’accessibilité, «&nbsp;Police très lisible&nbsp;»**, dans Options › Affichage&nbsp;: questions, réponses et boutons passent en Atkinson Hyperlegible, une police dessinée pour la basse vision, où l’on ne confond plus I, l et 1, ni O et 0. Les grands titres gardent leur police bonbon, et la police ne se télécharge que si le réglage est allumé.",
      },
      {
        kind: "ajout",
        text: "**«&nbsp;À propos&nbsp;» a une quatrième carte, «&nbsp;Pour tout le monde&nbsp;»**&nbsp;: le jeu ne suppose rien de qui joue, ni son genre ni son nom.",
      },
      {
        kind: "changement",
        text: "**On choisit un pseudo, plus un prénom**&nbsp;: le compte de démonstration demandait «&nbsp;Ton prénom&nbsp;», ce qui poussait à donner son vrai nom. Et qui n’écrit rien s’affiche «&nbsp;Anonyme&nbsp;», plus «&nbsp;Invité&nbsp;».",
      },
      {
        kind: "changement",
        text: "**Six phrases ne supposent plus un masculin à qui joue**&nbsp;: l’Entraînement se joue «&nbsp;en solo, à ton rythme&nbsp;», au Battle Royale «&nbsp;qui reste debout gagne&nbsp;», la trappe lance «&nbsp;Hop, tout le monde à la trappe&nbsp;!&nbsp;», et le succès «&nbsp;Seul contre tous&nbsp;» s’appelle désormais «&nbsp;Contre vents et marées&nbsp;» — ta progression le suit. Les tableaux de classement titrent leur colonne «&nbsp;Pseudo&nbsp;», plus «&nbsp;Joueur&nbsp;». Le test d’écriture épicène refuse désormais toutes ces tournures.",
      },
      {
        kind: "correctif",
        text: "**Les emotes ne se martèlent plus**&nbsp;: au Battle Royale, tenir les touches 1 à 0 envoyait une emote à chaque répétition, et le geste changeait plus vite qu’on ne le lisait. Il faut maintenant une seconde entre deux emotes, et la même ne repart pas tant qu’elle est encore à l’écran.",
      },
    ],
  },
  {
    version: "0.89.8",
    date: "2026-11-27",
    heure: "19:19",
    pousseur: "Pierre",
    title: "L’Arène en grand, sans défiler",
    entries: [
      {
        kind: "changement",
        text: "**Au projecteur de l’Arène, l’hémicycle prend toute la place**&nbsp;: il occupe la largeur de la fenêtre, et la page ne défile plus. Sur un écran haut, le classement passe dessous, sur deux colonnes&nbsp;; sur un écran large et bas, il reste à côté — chaque fois là où il laisse la plus grande salle. Sur un écran de 1600 × 1305, l’hémicycle passe de 800 à 1520 points de large.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Outillage — un test de la royale ne fait plus refuser une poussée sous la charge**&nbsp;: il mesurait un délai sans compter le temps écoulé entre ses deux appels, et la suite entière lui en faisait perdre plus d’une demi-seconde.",
      },
    ],
  },
  {
    version: "0.89.7",
    date: "2026-11-27",
    heure: "18:38",
    pousseur: "Pierre",
    title: "Les dessins ne figent plus la page",
    entries: [
      {
        kind: "correctif",
        text: "**Le drapeau chinois ne fige plus la page à la fin de la question**&nbsp;: il mettait jusqu’à trois secondes à se calculer, dans le navigateur, au moment où la bulle s’ouvrait — les fuseaux de la Russie, le cerveau et Varsovie un peu moins. Ils montrent exactement les mêmes points, en un dixième du temps. Un test refuse désormais tout dessin qui mettrait plus de 400&nbsp;ms à se calculer&nbsp;: les nouvelles cartes l’auraient dépassé, jusqu’à deux secondes, et ont été reprises avant d’entrer.",
      },
    ],
  },
  {
    version: "0.89.6",
    date: "2026-11-27",
    heure: "18:36",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du lac Tchad au bail de Hong Kong",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 356 questions du corpus en ont un. Le lac Tchad passé de 25&nbsp;000 à moins de 2&nbsp;000&nbsp;km², les quatorze voisins de la Chine, le bail de Hong Kong compté en 99 points de 1898 à 1997, et le Bosphore qui coupe Istanbul entre l’Europe et l’Asie. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.5",
    date: "2026-11-27",
    heure: "18:36",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de la courbe de l’éléphant au détroit de Béring",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 341 questions du corpus en ont un. La courbe de l’éléphant et sa trompe, Java qui loge 56&nbsp;% des habitants de l’Indonésie sur 7&nbsp;% de son territoire, les 8&nbsp;891&nbsp;km de frontière entre le Canada et les États-Unis, et l’Asie et l’Amérique à un détroit l’une de l’autre. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.4",
    date: "2026-11-27",
    heure: "18:36",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, des pyramides du Soudan au Liechtenstein",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 326 questions du corpus en ont un. Les 230 pyramides du Soudan rangées face à celles de l’Égypte, la Caspienne aussi vaste que l’Allemagne, l’Alaska plus grande que le Texas, la Californie et le Montana réunis, et le Liechtenstein, à deux frontières de la mer. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.3",
    date: "2026-11-27",
    heure: "18:22",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du Nil au Lesotho",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 311 questions du corpus en ont un. Le Nil qui remonte l’Égypte du sud au nord, l’Ukraine posée sur la France à la même échelle, la marée de 15&nbsp;m qui encercle le Mont-Saint-Michel, et le Lesotho tout entier enclavé dans l’Afrique du Sud. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.89.2",
    date: "2026-11-27",
    heure: "18:14",
    pousseur: "Pierre",
    title: "Le debug sans son onglet Régler",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "**L’onglet «&nbsp;Régler&nbsp;» quitte le debug**, et le Banc d’essai avec lui&nbsp;: il ne servait plus, et plus rien ne le vérifiait. Le debug s’ouvre désormais sur «&nbsp;Éprouver&nbsp;», et un lien gardé sur l’ancien onglet y mène aussi. Les réglages du reveal déjà enregistrés restent ceux que le jeu applique. Partent avec lui le projecteur du duel, qui ne vivait plus que pour lui, et une quarantaine de fichiers que rien d’autre n’employait.",
      },
    ],
  },
  {
    version: "0.89.1",
    date: "2026-11-27",
    heure: "14:59",
    pousseur: "Tony",
    title: "Tous les dessins d’un seul défilement, et la progression du corpus",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Dessins montre toutes les questions qui ont un dessin, sur une seule page.** Pour chacune&nbsp;: l’énoncé, les propositions et la bonne réponse, l’information, l’astuce, et le dessin à côté, qui se joue seul quand il arrive à l’écran — sans bouton, sans le son, et un clic le rejoue. Le Corpus les montrait vingt par page, une fiche à déplier et un bouton à cliquer pour chacune&nbsp;; ici on les passe toutes en revue d’un coup d’œil. Seuls les dessins à l’écran avancent, pour que la page reste fluide.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**La revue voit aussi ce que le filtre «&nbsp;avec un dessin&nbsp;» ne voyait pas**&nbsp;: les questions du corpus retrouvées par leur énoncé, les questions écrites pour leur dessin qui ne sont pas encore dans la base — leur dessin attend sa question —, et celles de la démo. On y passe du Corpus par «&nbsp;tous en revue, dessins joués&nbsp;».",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Corpus montre où en est le traitement des questions**, en barres de progression&nbsp;: l’astuce (présente et lisible en 100 caractères, ou un lot qui a décidé qu’aucune ne s’y prête), l’information, le dessin (parmi les questions qu’un lot a jugé utile de dessiner) et la vérification à la main, puis les questions complètement traitées. Chaque barre a son «&nbsp;reste&nbsp;», qui liste dans la fouille du Corpus les questions à qui cette étape manque encore.",
      },
    ],
  },
  {
    version: "0.89.0",
    date: "2026-11-27",
    heure: "04:15",
    pousseur: "Tony",
    title: "Le tuto des points, animé par ton avatar",
    entries: [
      {
        kind: "ajout",
        text: "**Le tuto des points s’anime, en plein écran**&nbsp;: au salon, «&nbsp;Comment on marque des points&nbsp;» ne montre plus trois pages de tableaux. **Ton avatar t’explique tout**, en bulles&nbsp;: il répond, annonce sa confiance, regarde ses points tomber en blocs — et tombe à la renverse quand il se trompe les yeux fermés. La scène prend toute la fenêtre, et grandit avec l’écran.",
      },
      {
        kind: "ajout",
        text: "**Il s’ouvre sur le principe, et rien d’autre**&nbsp;: une grande phrase à la fois, qu’on lit seule — «&nbsp;Ce que tu sais compte. Ce que tu crois savoir aussi.&nbsp;», «&nbsp;Et toi, tu y crois à combien&nbsp;?&nbsp;», «&nbsp;Sois honnête avec ton niveau de confiance. Pas avec ton ego.&nbsp;» —, puis ton avatar se déplace et l’explique dans sa bulle. Il va en petits bonds (il s’étire, penche vers où il va, s’écrase en se posant), à une place différente à chaque fois, en contournant la carte. Ton **niveau de confiance**, de 🎲 Au hasard à 🎯 Les yeux fermés&nbsp;: élevé et c’est juste, tu gagnes beaucoup&nbsp;; élevé et c’est faux, tu perds. Les mots qui comptent sont en gras et en couleur. Puis l’écran se vide, ton avatar s’avance, et un chemin de grains d’or mène au milieu de «&nbsp;Comprendre les points&nbsp;», qui s’entoure d’un halo&nbsp;: répondre vaut 5, ta confiance ajoute ou retire, les yeux fermés, le résumé. Puis **les bonus**&nbsp;: choisir son niveau, les séries, le plus rapide, le temps qui mord, une addition complète. Un seul chemin, sans onglets.",
      },
      {
        kind: "ajout",
        text: "**À ton premier salon, le tuto s’ouvre tout seul**, une fois, sur son principe. Le bouton reste là pour le revoir.",
      },
      {
        kind: "ajout",
        text: "**On peut le mettre en pause**&nbsp;: un bouton, ou la touche P. Tout se fige — le guide en plein saut, les blocs qui tombent, la bulle en cours — et repart d’où il en était.",
      },
    ],
  },
  {
    version: "0.88.15",
    date: "2026-11-27",
    heure: "17:59",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de Gollum à la Grande Muraille entière",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 296 questions du corpus en ont un. Le corps d’Andy Serkis et ses marqueurs sous Gollum, la Grande Muraille à 21&nbsp;196&nbsp;km contre 8&nbsp;850, le lac Volta qui couvre 3,6&nbsp;% du Ghana, et six personnes qui regardent sans aider là où une seule s’agenouille. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.14",
    date: "2026-11-27",
    heure: "17:57",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, d’Andromède au plan du métro de Londres",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 281 questions du corpus en ont un. Andromède à 2,5&nbsp;millions d’années-lumière, les cinq solides de Platon, le serpent d’ombre qui descend l’escalier de Chichén Itzá aux équinoxes, la particule alpha qui rebondit sur la feuille d’or, et le plan de Harry Beck qui redresse les lignes du métro de Londres. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.13",
    date: "2026-11-27",
    heure: "17:56",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du trou noir de M87 au tunnel du LHC",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 266 questions du corpus en ont un. L’ombre du trou noir de M87, photographiée en 2019&nbsp;; les 100&nbsp;000&nbsp;km de vaisseaux du corps humain, qui font deux fois et demie le tour de la Terre&nbsp;; l’anneau du LHC, surtout sous la France&nbsp;; et la file devant une banque qu’une rumeur suffit à faire tomber. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.12",
    date: "2026-11-27",
    heure: "17:55",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du chat de Schrödinger au Vésuve",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 251 questions du corpus en ont un. Le chat de Schrödinger dans sa boîte, entre la vie et la mort, le phasme qu’on prend pour une brindille, Berlin-Ouest refermé par 155&nbsp;km de mur, et Jupiter qui fait pencher la balance face aux sept autres planètes réunies. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.11",
    date: "2026-11-26",
    heure: "11:50",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du paradoxe de Simpson au pont le plus haut du monde",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 236 questions du corpus en ont un. Un traitement meilleur pour les petits calculs comme pour les gros, et pourtant moins bon une fois tout réuni&nbsp;; le tablier du pont du canyon de Huajiang à 625&nbsp;m au-dessus de la rivière&nbsp;; la coupole de Brunelleschi qui monte anneau par anneau de 1420 à 1436&nbsp;; et le rideau des chutes Victoria, à l’échelle. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.10",
    date: "2026-11-26",
    heure: "11:48",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de la plume de Maât aux faux positifs",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 221 questions du corpus en ont un. La plume de Maât face au cœur sur la balance, les 104 pole positions de Lewis Hamilton une à une, l’électron qui est aussi une onde, et dix mille personnes en cent carrés où les faux positifs noient le seul vrai malade. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.9",
    date: "2026-11-25",
    heure: "17:20",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de la quadrature du cercle à la main d’Anna Bertha",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 206 questions du corpus en ont un. Le carré de côté √π qu’aucun compas ne trace, six personnes et leurs quinze liens où un triangle d’une seule couleur finit toujours par paraître, les étoiles du bord d’une galaxie qui tournent aussi vite que celles du centre, la main d’Anna Bertha et sa bague sous les rayons X. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.8",
    date: "2026-11-25",
    heure: "17:18",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, des lois de la physique qu’on voit à l’œuvre",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 191 questions du corpus en ont un. Huit rayons qui traversent une cuve et n’en ressortent que quatre, puis deux, puis un quand la concentration double et triple (Beer-Lambert), les gouttes de Millikan qui ne portent que 2, 3 ou 4 fois la même charge, le pendule de 67&nbsp;m sous la coupole du Panthéon, la banane mûre qui fait mûrir l’avocat. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.7",
    date: "2026-11-25",
    heure: "16:05",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, de l’atome de Thomson au cœur de fer des étoiles",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 176 questions du corpus en ont un. L’atome de Thomson piqué d’électrons comme de prunes, puis la feuille d’or de Rutherford où un tir rebondit, la lumière qui arrache des électrons au métal ou reste piégée dans le verre, la presse de Pascal qui soulève une voiture, les couches d’une étoile jusqu’à son cœur de fer. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.6",
    date: "2026-11-25",
    heure: "15:29",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, des théorèmes de géométrie à la danse des abeilles",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 161 questions du corpus en ont un. L’aire d’un polygone qu’on retrouve en comptant ses points (Pick), le triangle équilatéral qui naît de n’importe quel triangle (Napoléon, Morley), les 60 atomes du ballon C60, l’abeille mâle née d’un œuf non fécondé, la danse qui pointe la fleur par rapport au soleil. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.5",
    date: "2026-11-25",
    heure: "12:30",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, du vivant aux ondes gravitationnelles",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 146 questions du corpus en ont un. Le marsupial qui naît à 12&nbsp;% de son développement contre 56&nbsp;% pour un placentaire, deux trous noirs de 36 et 29 masses solaires qui n’en font que 62, les cent centuries de Tendulkar, le globule rouge qui se tord en faucille, le gamma que seul le plomb arrête. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.4",
    date: "2026-11-25",
    heure: "12:04",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, jusqu’aux questions expertes",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 131 questions du corpus en ont un, jusqu’à des questions expertes. La bande étroite du pH sanguin sous la loupe, les deux tiers de Monty Hall, 8 et 9 seules puissances consécutives, les cinq façons de partager trois éléments, la planche de Galton qui dessine sa cloche. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.3",
    date: "2026-11-24",
    heure: "21:18",
    pousseur: "Pierre",
    title: "Quinze dessins de plus, pour des questions moyennes",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 116 questions du corpus en ont un, et pour la première fois des questions de niveau moyen. Les quinze titres d’Agostini sur deux étagères, les 94 éléments naturels dont onze nés de la radioactivité, le grêlon de Syracuse parti de 27, le patron du dodécaèdre et ses douze faces, cent vingt bâtonnets de la rétine pour cinq cônes. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.2",
    date: "2026-11-24",
    heure: "20:50",
    pousseur: "Pierre",
    title: "Quinze dessins de plus pour le corpus",
    entries: [
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**&nbsp;: 101 questions du corpus en ont un. Les dix fuseaux horaires de la Russie d’un seul tenant, vingt-trois moutons pour cinq personnes en Nouvelle-Zélande, l’année de Mercure et sa journée deux fois plus longue, les trois isotopes du carbone, l’écho de la chauve-souris et du dauphin. Ils se regardent dans Debug › Corpus, filtre «&nbsp;avec un dessin&nbsp;».",
      },
    ],
  },
  {
    version: "0.88.1",
    date: "2026-11-24",
    heure: "19:40",
    pousseur: "Pierre",
    title: "La proposition d’une relecture se prend d’un geste",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Astuces&nbsp;: «&nbsp;Prendre la proposition&nbsp;».** Quand une relecture propose une autre astuce, le bouton la recopie dans «&nbsp;Corriger&nbsp;», à garder d’un clic ou à retoucher avant&nbsp;; quand elle propose de n’en mettre aucune, il écarte l’entrée. Les 207 réserves du lot 1 en portent toutes une — 163 astuces et 44 «&nbsp;pas d’astuce&nbsp;» —, qu’il fallait jusqu’ici recopier à la main.",
      },
    ],
  },
  {
    version: "0.88.0",
    date: "2026-11-24",
    heure: "19:00",
    pousseur: "Pierre",
    title: "Les dessins se regardent dans le debug, et quinze de plus",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Corpus montre le dessin d’une question.** Un filtre «&nbsp;avec un dessin&nbsp;» liste les questions qui en ont un, une pastille les signale, et un bouton rejoue le dessin dans la fiche, avec le moteur de la Battle Royale&nbsp;: révélation, sons, puis sa vie une fois posé. Jusqu’ici, un dessin ne se voyait qu’en tombant sur sa question en pleine partie&nbsp;; Tony peut maintenant les juger tous, tels que les joueurs les verront.",
      },
      {
        kind: "ajout",
        text: "**Quinze dessins de plus**, et deux questions reliées au dessin de l’air&nbsp;: 86 questions du corpus en ont un. Les 253 paires de 23 personnes, les deux tiers du CO₂, le ressort qui s’étire six fois moins sur la Lune, Varsovie rebâtie, le 6 du triangle de Pascal fait de deux 3.",
      },
    ],
  },
  {
    version: "0.87.0",
    date: "2026-11-24",
    heure: "17:30",
    pousseur: "Pierre",
    title: "Les questions du corpus ont leurs premiers dessins",
    entries: [
      {
        kind: "ajout",
        text: "**69 questions du corpus montrent un dessin** dans la bulle de fin, en Battle Royale. Jusqu’ici, seuls les dessins de la démo et de la maquette avaient leurs questions&nbsp;; une question du corpus se relie maintenant à son dessin par son identifiant.",
      },
      {
        kind: "ajout",
        text: "**54 questions retrouvent un dessin de la maquette qui dit la même chose qu’elles**&nbsp;: la baleine bleue de trente mètres, l’étrier de trois millimètres, les huit pattes de l’araignée. Chaque paire a été lue contre l’information de la question&nbsp;; six ont été écartées, dont la mer Morte, dessinée à −430 m quand l’information dit 440.",
      },
      {
        kind: "ajout",
        text: "**Quinze nouveaux dessins**, pour des questions faciles où l’on compte&nbsp;: 30 points roses sur 200, les carrés de 9, 16 et 25 de Pythagore, la médiane qui ne bouge pas quand la moyenne s’envole, les 18 marins rentrés sur les 237 de Magellan, le troisième chromosome 21. Dessinés par des agents et regardés un à un&nbsp;; Tony les jugera.",
      },
    ],
  },
  {
    version: "0.86.2",
    date: "2026-11-24",
    heure: "14:20",
    pousseur: "Pierre",
    title: "Les derniers lots d’astuces sont écrits, et le premier relu",
    entries: [
      {
        kind: "ajout",
        text: "**Le lot 6 est écrit**&nbsp;: 205 questions moyennes et 45 expertes. 195 avaient une astuce trop longue pour s’afficher en entier&nbsp;: la plupart gardent leur accroche, resserrée sous cent caractères, les autres en changent quand elle était fausse ou redisait la réponse. 237 astuces, 13 laissées vides avec leur raison, et 36 informations refaites — surtout des capitales et des drapeaux qui ne faisaient que répéter la réponse. Cinq agents l’ont écrit, cinq autres l’ont relu pour le contredire&nbsp;; 11 réserves et 1 fait à vérifier attendent une personne dans Debug › Astuces.",
      },
      {
        kind: "ajout",
        text: "**Le lot 7 est écrit**&nbsp;: 250 questions expertes, aucune n’avait d’astuce. 235 en ont une, 15 restent vides — des noms propres et des dates sans prise. Les relectures ont surtout repris des étymologies et des attributions&nbsp;: l’identité des entiers est de Bachet, pas de Bézout&nbsp;; Xenogears est de Square, pas de Monolith Soft. 3 réserves attendent une personne.",
      },
      {
        kind: "ajout",
        text: "**Le lot 8 est écrit**&nbsp;: 250 questions expertes encore, dont 54 à l’astuce trop longue. 247 astuces, 3 laissées vides, 3 réserves. Les relectures ont repris ce qui ne menait pas au nom de la réponse, et quelques faits&nbsp;: ion, anode et cathode sont des mots de Whewell, que Faraday a fait entrer dans la langue&nbsp;; Glarean a ajouté quatre modes, pas deux.",
      },
      {
        kind: "ajout",
        text: "**Le lot 9, le dernier, est écrit**&nbsp;: les 24 questions qui restaient, presque toutes à l’astuce trop longue. Toutes les questions de l’export du 10 novembre ont maintenant leur lot&nbsp;: rien ne change pour les joueurs tant qu’un lot n’est pas relu dans Debug › Astuces puis appliqué.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Le lot 1 est relu, et signalé**&nbsp;: écrit quand chaque question devait avoir son astuce, il n’avait jamais été relu. Cinq agents l’ont fait, cinq autres ont contre-vérifié&nbsp;: 207 astuces sur 250 portent maintenant un signalement, la plupart parce qu’elles redisent la réponse, et chacun propose une autre astuce ou de n’en mettre aucune. Cinq faits faux, dont les 42,195 km du marathon prêtés au trajet de Marathon à Athènes. Les astuces de Tony restent telles quelles&nbsp;: c’est à une personne de trancher, dans Debug › Astuces.",
      },
    ],
  },
  {
    version: "0.86.1",
    date: "2026-11-24",
    heure: "10:15",
    pousseur: "Pierre",
    title: "Les lots d’astuces se relisent, puis s’appliquent",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Debug › Astuces&nbsp;: relire un lot avant qu’il parte.** Les agents qui écrivent les astuces signalent ce qu’ils ne tranchent pas seuls — une réserve, un fait à vérifier. Chaque entrée signalée se montre avec sa question, sa réponse, l’information affichée avant, et trois gestes&nbsp;: **garder**, **corriger**, **écarter**. Trancher n’écrit que la décision&nbsp;: aucune question ne change pour les joueurs.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**`npm run astuces:appliquer -- N`** écrit un lot relu dans la base de questions. À blanc par défaut, il dit ce qui partirait&nbsp;; `--ecrire` exige une sauvegarde de moins de deux heures. Il écrit ce qui a été gardé ou corrigé, et les entrées sans signalement que personne n’a écartées. Une question retouchée depuis l’export du lot est laissée, et dite. Chaque écriture part au journal des retouches, avant et après, avec le numéro du lot.",
      },
      {
        kind: "correctif",
        text: "**Une information réécrite garde la source de l’explication.** La moitié du corpus écrit «&nbsp;Source&nbsp;: …&nbsp;» à la suite de la dernière phrase, sans ligne vide&nbsp;; les lots ne reconnaissaient que l’autre forme, et 34 explications des lots 1 à 4 auraient perdu leur source. Vu en appliquant le lot 4 sur une copie de la base, avant que rien ne parte.",
      },
      {
        kind: "ajout",
        text: "**Le lot 5 est écrit**&nbsp;: 250 questions moyennes de plus, 241 astuces et 9 laissées vides avec leur raison. Cinq agents l’ont écrit, cinq autres l’ont relu pour le contredire. 11 réserves et 2 faits à vérifier attendent une personne dans Debug › Astuces.",
      },
    ],
  },
  {
    version: "0.86.0",
    date: "2026-11-23",
    heure: "19:40",
    pousseur: "Pierre",
    title: "Accessibilité : le rythme de l’Entraînement, la taille du texte, les animations",
    entries: [
      {
        kind: "ajout",
        text: "**L’Entraînement se règle à ton rythme.** Deux réglages de plus à la création d’une séance&nbsp;: le **temps de réponse** — 15, 30 ou 60 secondes — et la **lecture**, normale, posée ou lente, qui ralentit l’énoncé qui s’écrit et allonge sa relecture avant les propositions. L’appareil s’en souvient, y compris pour les questions qu’on rejoue depuis l’Historique. À plusieurs, le temps reste celui de la partie.",
      },
      {
        kind: "ajout",
        text: "**La taille du texte se règle dans Options › Affichage**&nbsp;: 100, 115, 130 ou 150&nbsp;%. Seul le texte grandit, les écrans gardent leur mise en page — un premier essai qui agrandissait tout écrasait la Battle Royale à vingt-cinq. Pour tout agrandir, le zoom du navigateur reste là.",
      },
      {
        kind: "ajout",
        text: "**«&nbsp;Réduire les animations&nbsp;» dans Options › Animations.** Le jeu se calmait déjà quand le système le demandait, mais l’application de Steam n’y donne pas accès. Le réglage fait valoir exactement les mêmes règles — et **l’énoncé ne s’écrit plus lettre à lettre** sous mouvement réduit&nbsp;: il paraît entier, sa lecture garde sa durée.",
      },
      {
        kind: "correctif",
        text: "**En pause, l’énoncé s’arrête avec le chrono.** Depuis la 0.85.0, la pause figeait le temps de l’Entraînement, mais la frappe de l’énoncé continuait sur sa lancée.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **la base de jeu reçoit sa migration 0022**, une colonne `lecture` sur `solo_session`, et **les écrans demandent le mouvement réduit à un seul endroit** (`lib/a11y/mouvement.ts`)&nbsp;: un test refuse désormais tout appel direct à `prefers-reduced-motion`.",
      },
    ],
  },
  {
    version: "0.85.0",
    date: "2026-11-23",
    heure: "19:10",
    pousseur: "Pierre",
    title: "Accessibilité : la pause, la fin du temps, le « Le savais-tu ? »",
    entries: [
      {
        kind: "ajout",
        text: "**À l’Entraînement, la pause arrête le chrono.** Start, Échap ou la roue crantée l’ouvrent, et le temps se fige jusqu’à « Reprendre » — l’énoncé qui s’écrit aussi. Le menu le dit&nbsp;: «&nbsp;Le chrono est arrêté&nbsp;: il repart quand tu reprends.&nbsp;» Ailleurs rien ne change&nbsp;: à plusieurs, les autres jouent pendant qu’on s’arrête, et le chrono continue de tourner.",
      },
      {
        kind: "changement",
        text: "**La fin du temps se hachure.** Au dernier quart, la barre de temps passait au rouge et clignotait&nbsp;; mais le rouge ne se distingue pas du bleu pour tout le monde, et le clignotement s’arrête quand on réduit les animations. Elle porte maintenant aussi des rayures fixes, à l’Entraînement, dans le Multijoueur et dans la trappe de la Battle Royale.",
      },
      {
        kind: "changement",
        text: "**Le « Le savais-tu ? » de la Battle Royale ne disparaît plus parce qu’il déborde.** Il se resserre toujours pour tenir en deux lignes, mais s’il n’y arrive pas, il passe à trois ou quatre lignes à sa taille au lieu de se taire — ce qui arrivait presque toujours à 200 % de zoom ou sur un écran étroit.",
      },
      {
        kind: "changement",
        text: "**« Rythme du reveal » quitte les Options&nbsp;: il ne réglait plus rien.** Il rythmait le projecteur du duel, retiré le 4 octobre&nbsp;; ni le récapitulatif du Multijoueur ni la trappe ne le lisent. Il reste au Banc d’essai et dans l’onglet Animations du mode debug.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **la base de jeu reçoit sa migration 0021**, une colonne `pause_depuis` sur `solo_session`, qui retient l’instant de la pause.",
      },
    ],
  },
  {
    version: "0.84.3",
    date: "2026-11-23",
    heure: "15:30",
    pousseur: "Pierre",
    title: "La base de questions se sauvegarde et se vérifie",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **`npm run sauvegarde` copie aussi la base de questions, et `npm run deployer` vérifie aussi ses migrations.** Plus aucune sauvegarde de Hyphe ne copie les questions depuis qu’elles sont à Tricky Quiz. Les deux commandes refusent une base de questions qui n’est pas la nôtre — le fichier de production visait celle de Hyphe jusqu’à la bascule —, en disant quoi y reporter.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Debug&nbsp;: **« À relire (Hyphe) » devient « À relire »**, et la retouche d’une question dit qu’elle s’écrit dans la base de questions de Tricky Quiz. AGENTS.md et le README racontent les trois bases et qui possède quoi.",
      },
    ],
  },
  {
    version: "0.84.2",
    date: "2026-11-23",
    heure: "14:05",
    pousseur: "Pierre",
    title: "Les questions passent dans la base de Tricky Quiz",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les questions se lisent désormais dans la base de Tricky Quiz, et non plus dans celle de Hyphe.** Les 3&nbsp;222 questions de la sauvegarde de Hyphe du 20 novembre y sont copiées sous leurs identifiants, relues identiques champ par champ&nbsp;; les 1&nbsp;741 que l’historique des parties cite y sont toutes. Rien ne change en jouant. Les retouches de Debug › Corpus s’écrivent maintenant ici seulement, et rien ne s’écrit plus chez Hyphe.",
      },
    ],
  },
  {
    version: "0.84.1",
    date: "2026-11-22",
    heure: "22:16",
    pousseur: "Pierre",
    title: "Le hook refuse de partir quand un jeu tourne",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le hook d’avant poussée refuse de partir quand un jeu tourne sur la machine.** Les parcours Firefox s’y figeaient&nbsp;: 9 fois sur 12 avec Rocket League ouvert, jamais sans — pas même avec vingt-quatre cœurs occupés&nbsp;; le rendu logiciel de Firefox n’y changeait rien. La poussée tombait au bout de vingt minutes sur un parcours sans reproche&nbsp;; elle s’arrête maintenant tout de suite, en nommant le jeu. `PORTE_JEU=1` passe outre.",
      },
    ],
  },
  {
    version: "0.84.0",
    date: "2026-11-21",
    heure: "13:32",
    pousseur: "Pierre",
    title: "Accessibilité : le zoom et les points moyens de l’audit",
    entries: [
      {
        kind: "changement",
        text: "**À 200 % de zoom, la question tient dans la vue.** Les propositions puis le panneau de certitude viennent d’eux-mêmes à l’écran, même à la souris, la question se resserre sur un écran bas, et en Battle Royale la bande des figures passe sous la question au lieu de la pousser hors de l’écran.",
      },
      {
        kind: "changement",
        text: "**Le texte se lit mieux.** Le vert et le rouge écrits en petit passent partout par leur variante lisible, le rouge un peu plus clair sur les fonds sombres ; la barre de temps fonce sur les fonds clairs ; une coche ou une croix double le vert et le rouge des tuiles corrigées et des pastilles du projecteur ; les règles du tuto, le badge de la question et les noms du salon passent de 0,5 à 0,75&nbsp;rem.",
      },
      {
        kind: "changement",
        text: "**Au clavier et à la manette.** Échap et Start referment « Tes signalements » sans ouvrir une pause cachée ; Échap et B referment le menu des emotes ; le focus entre dans les fenêtres et n’en sort plus par erreur ; pendant la lecture d’une question, la croix ne file plus vers « Aller au menu principal » ; elle atteint les zones de texte ; « Se déconnecter » demande confirmation ; « Manette déconnectée » reste affiché tant que la manette manque.",
      },
      {
        kind: "changement",
        text: "**Au lecteur d’écran.** L’énoncé n’est plus lu deux fois ; « Connexion perdue », la manette et le chrono s’annoncent vraiment ; la course au classement dit ta place en toutes lettres au lieu de lire ses symboles ; la trappe de la royale dit la bonne réponse, le « Le savais-tu ? » et l’astuce en entier ; l’écran « Ça a cassé » s’annonce et prend le focus.",
      },
      {
        kind: "changement",
        text: "**La connexion a des étiquettes visibles**, et dit quel champ manque au lieu de garder son bouton grisé. Un échec au lancement d’une séance dit enfin pourquoi : aucune question, session expirée, ou panne.",
      },
      {
        kind: "changement",
        text: "**Des cibles plus grandes, et moins d’éclairs.** Les curseurs de volume se saisissent sur 32 à 44&nbsp;px de haut au lieu de 6, « Couper le son » fait 40&nbsp;×&nbsp;40 ; couper les bruitages en pleine partie les fait taire aussitôt ; la coupure de courant de la trappe tombe au noir d’un seul fondu au lieu de clignoter.",
      },
    ],
  },
  {
    version: "0.83.0",
    date: "2026-11-20",
    heure: "19:15",
    pousseur: "Pierre",
    title: "Le Récap en gros plan",
    entries: [
      {
        kind: "ajout",
        text: "**La partie multijoueur finit sur le Récap en gros plan**, à la place du podium&nbsp;: la courbe des scores de toute la partie se dessine question par question. À chaque basculement — quelqu’un passe en tête, ou une mise à fond ratée coûte deux places —, la caméra plonge sur le croisement, le portrait de qui l’a fait jaillit en médaillon avec sa réponse, puis vole jusqu’à sa carte, dans la colonne de droite&nbsp;: l’autocollant qui dit pourquoi, la question, la bonne réponse. Les figures réagissent avec les emotes du jeu. Quatre basculements au plus, le coup décisif d’abord.",
      },
      {
        kind: "ajout",
        text: "**Puis le sacre**&nbsp;: une lumière remonte le fil de qui gagne, la couronne tombe sur sa tête — une par personne à égalité —, les confettis pleuvent, et le classement final tombe à la place des cartes, de la dernière place à la première, avec les bonnes réponses, la plus longue série et les autocollants de chacun. Rejoindre la tête à la dernière question a aussi son gros plan&nbsp;: une égalité en tête ne passe plus sans un regard.",
      },
      {
        kind: "changement",
        text: "Maquetté par Tony, retenu par Pierre le 20 novembre. **Il se joue sur l’horloge du projecteur**, comme le reste&nbsp;: tout le monde le voit au même moment, et cliquer sur une carte ne rejoue donc pas son gros plan, comme dans la maquette. En mouvement réduit, il s’affiche fini, sans caméra.",
      },
    ],
  },
  {
    version: "0.82.0",
    date: "2026-11-20",
    heure: "18:26",
    pousseur: "Pierre",
    title: "L’Arène à deux aussi",
    entries: [
      {
        kind: "changement",
        text: "**À deux, le Multijoueur se joue lui aussi dans l’Arène**&nbsp;: deux sièges sur l’arc, chacun qui descend sur sa tuile, et le classement à côté des tuiles. La maquette allait de deux à huit joueurs&nbsp;; le face-à-face à deux, avec un panneau chacun, n’est plus servi. Le podium de fin de partie ne change pas.",
      },
    ],
  },
  {
    version: "0.81.1",
    date: "2026-11-20",
    heure: "17:07",
    pousseur: "Pierre",
    title: "Les statistiques ne partent plus vers Hyphe",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "**Les séances de Pierre ne sont plus envoyées au quiz de Hyphe.** Elles partaient, à la fin de chaque partie multijoueur, dans les tables de statistiques de Hyphe, par la base qu’ils partageaient. Les questions passent à Tricky Quiz, dans une base à lui que Hyphe lit seulement&nbsp;: à la bascule, ces écritures seraient parties dans cette base-là. Coupé avant, comme décidé. Les parties elles-mêmes restent entières dans la base de jeu.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Un test interdit désormais à tout le code d’écrire dans ces tables**&nbsp;: elles existent encore dans la base de questions, et rien d’autre n’empêcherait d’y écrire de nouveau.",
      },
    ],
  },
  {
    version: "0.81.0",
    date: "2026-11-20",
    heure: "17:05",
    pousseur: "Tony",
    title: "L’Arène du Multijoueur, et son tour en médailles",
    entries: [
      {
        kind: "ajout",
        text: "**De trois à huit, le Multijoueur se joue dans l’Arène**&nbsp;: les joueurs siègent sur un arc qui s’ouvre avec la table, de 88° à trois jusqu’au demi-cercle à huit. Chacun s’envole de son siège jusqu’à sa tuile, dans l’ordre des réponses. Les trappes sont celles de la Battle Royale&nbsp;: double battant, «&nbsp;Clac&nbsp;!&nbsp;», chute en vrille, puis retombée du ciel sur son siège. Les bonnes réponses sautent de joie et remontent. Elle remplace les colonnes, les urnes et la foule&nbsp;; le face-à-face reste à deux.",
      },
      {
        kind: "ajout",
        text: "**Dès deux bonnes réponses, la bataille au temps se court autour de l’Arène, en cadran**&nbsp;: les anneaux sont gradués en secondes, tout le monde avance à la même vitesse, au pas de l’horloge, et chacun s’arrête quand elle affiche son temps de réponse. Un drapeau s’y plante. La première personne arrêtée a répondu la plus vite. Rien ne distingue les coureurs avant leur arrêt, et personne ne sautille en courant.",
      },
      {
        kind: "ajout",
        text: "**Or, argent, bronze&nbsp;: les arrivées se fêtent, au cou puis au podium, d’une course à l’autre.** Au cou, la médaille tombe sur la figure et l’anneau parcouru s’allume de son métal. Au podium, les trois premières places sautent sur leur marche, l’or au milieu. Au-delà, une pastille «&nbsp;4ᵉ&nbsp;», «&nbsp;5ᵉ&nbsp;». Des ex æquo partagent la médaille, et la suivante saute une place. La médaille reste au cou jusqu’à la fin de la question.",
      },
      {
        kind: "changement",
        text: "**Dans l’Arène, la bataille au temps court deux fois et demie plus lentement**&nbsp;: elle allait trop vite pour qu’on la suive. L’horloge dit toujours le vrai temps, et la question s’allonge d’autant. Le face-à-face à deux garde son allure.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Outillage&nbsp;: la forme de la table (`formeDe`) attend son ordre**, écrit par Tony. Ses quatre tests sont mis en attente d’ici là&nbsp;; sans elle, le carton plein, l’hécatombe ou «&nbsp;contre tous&nbsp;» ne changent pas encore la mise en scène.",
      },
    ],
  },
  {
    version: "0.80.9",
    date: "2026-11-20",
    heure: "16:37",
    pousseur: "Pierre",
    title: "La base de questions existe",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Tricky Quiz a sa base de questions**, créée et prête, encore vide&nbsp;: les questions y entreront le jour de la bascule. Le jeu lit toujours celles de Hyphe d’ici là. Rien ne change pour les joueurs.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**La migration de la base de questions vise désormais la base de Tricky Quiz, nommément**, et refuse toujours celle de Hyphe. C’est le même script, et seul le fichier d’environnement dit laquelle il vise&nbsp;: la liste des bases autorisées est écrite dans le code, et un nom qui ne fait que ressembler ne passe pas.",
      },
    ],
  },
  {
    version: "0.80.8",
    date: "2026-11-20",
    heure: "16:13",
    pousseur: "Pierre",
    title: "Les questions savent passer à Tricky Quiz",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Le corpus de culture générale peut se copier dans une base de questions à Tricky Quiz**&nbsp;: `npm run questions:importer` lit une sauvegarde de Hyphe, garde les identifiants, et relit ce qu’il a écrit, champ par champ. Première étape du transfert décidé par Pierre&nbsp;: les questions passent à Tricky Quiz, Hyphe garde ses propres données et pourra les lire. Essayé en local seulement&nbsp;: 3 222 questions. Rien ne change encore pour les joueurs.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Il a deux modes**&nbsp;: remplacer, avant la mise en service, et ajouter, après — qui ne touche jamais une question déjà là, pour que les retouches faites dans le jeu restent prioritaires. Il refuse de remplacer dans une base distante déjà en service.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Les quatre questions de la base de connaissance déjà jouées partent aussi, sans thème**&nbsp;: l’historique ne les perd pas, et elles ne peuvent plus jamais être tirées. Les fiches n’emportent que leur titre — les articles et les notes restent chez Hyphe.",
      },
    ],
  },
  {
    version: "0.80.7",
    date: "2026-11-20",
    heure: "15:32",
    pousseur: "Pierre",
    title: "Joueur et administrateur ne se confondent plus",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "**Le mode debug est réservé aux administrateurs, nommés un par un.** Il s’ouvrait à tout compte qui n’était pas la démonstration&nbsp;: c’était juste tant que les comptes étaient les deux personnes qui font le jeu. Avec l’inscription libre prévue pour la V1, n’importe quel inscrit aurait pu réécrire les questions dans la base de Hyphe, les marquer vérifiées et vider le journal d’erreurs.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Le quota de création de parties vaut désormais pour tous, sauf les administrateurs.** Il n’épargnait que les comptes nommés&nbsp;; ouvert à tous, chaque inscrit aurait pu lancer des royales à quarante-neuf bots en boucle et épuiser la base pour tout le monde. Aujourd’hui, rien ne change pour personne&nbsp;: les seuls comptes nommés sont les deux administrateurs.",
      },
    ],
  },
  {
    version: "0.80.6",
    date: "2026-11-14",
    heure: "20:51",
    pousseur: "Pierre",
    title: "Quitter la partie ne se fait plus par erreur",
    entries: [
      {
        kind: "correctif",
        text: "**«&nbsp;Quitter la partie&nbsp;?&nbsp;» perdait son focus quand on l’ouvrait depuis la pause.** La pause se refermait dans le même geste et rendait le focus à la proposition d’avant, cachée sous le voile&nbsp;: au clavier, une Entrée y répondait à une question qu’on ne voyait plus. À la manette, le curseur rentrait dans la fenêtre par son premier bouton — «&nbsp;Quitter&nbsp;» — et le A qui devait être absorbé abandonnait la partie, en fermant le salon pour un hôte. Le focus reste maintenant sur «&nbsp;Continuer à jouer&nbsp;», au clavier comme à la manette.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Toute fenêtre qui demande confirmation doit désormais faire entrer la manette par le choix sûr**, et un test le vérifie. L’atelier des figures le faisait déjà&nbsp;; la confirmation de départ l’avait oublié.",
      },
    ],
  },
  {
    version: "0.80.5",
    date: "2026-11-14",
    heure: "20:13",
    pousseur: "Pierre",
    title: "Au clavier, le focus suit la question",
    entries: [
      {
        kind: "correctif",
        text: "**Au clavier, le focus se perdait à chaque question.** Le bouton qui l’avait disparaissait, et il tombait sur le corps de la page&nbsp;: il fallait des Tab pour atteindre les propositions, pendant que le chrono courait. Il se pose maintenant sur la première proposition quand elles arrivent, puis sur la certitude quand on a choisi — elle était jusqu’à trois Tab plus loin, et c’est elle qui arrête le chrono. La manette le faisait déjà&nbsp;; le clavier la rattrape, en Multijoueur et en Entraînement.",
      },
      {
        kind: "correctif",
        text: "**Une touche Entrée tenue n’engage plus la réponse au plus bas.** Choisir une proposition fait arriver la certitude et y pose le focus, dans la foulée du même appui&nbsp;: une touche tenue se répétait sur la tuile «&nbsp;Au hasard&nbsp;» et engageait sans qu’on l’ait voulu. Un tremblement fait tenir la touche plus longtemps qu’on ne croit.",
      },
      {
        kind: "changement",
        text: "**La Battle Royale garde son schéma au clavier**, voulu&nbsp;: la première Entrée y pose le curseur, la seconde répond. Y poser le focus d’office ferait répondre la première.",
      },
    ],
  },
  {
    version: "0.80.4",
    date: "2026-11-14",
    heure: "19:45",
    pousseur: "Pierre",
    title: "Le texte se lit sur le vert, le bleu et le rouge",
    entries: [
      {
        kind: "correctif",
        text: "**Le blanc posé sur le vert, le bleu et le rouge du jeu ne se lisait pas**&nbsp;: 2,09&nbsp;:&nbsp;1 sur le vert, 2,34 sur le bleu, 3,05 sur le rouge, là où il en faut 4,5. C’était «&nbsp;Valider&nbsp;», «&nbsp;Rejouer&nbsp;», «&nbsp;Quitter&nbsp;», la proposition qu’on vient de choisir et, en Entraînement, la correction elle-même. Ces libellés s’écrivent maintenant à l’encre sombre&nbsp;: 9,60&nbsp;:&nbsp;1 sur le bouton vert, mesuré sur la page. Trente et un endroits.",
      },
      {
        kind: "correctif",
        text: "**Le vert et le rouge écrits en texte passent par leur version lisible.** Sur un fond clair, «&nbsp;Juste&nbsp;» et «&nbsp;Raté&nbsp;», la bonne réponse du récapitulatif, la saignée qui coule tombaient sous 3&nbsp;:&nbsp;1 — le verdict fait maintenant 6,49&nbsp;:&nbsp;1. Rien ne change sur les fonds sombres, où ils se lisaient déjà. Quarante-huit endroits.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Deux tests gardent la règle**, pour qu’un nouvel écran ne la rouvre pas&nbsp;: plus de blanc sur un aplat vif, plus de vert ni de rouge bruts en texte. Le premier recalcule aussi les contrastes depuis la feuille de style, et tombera si une couleur change sans que la règle suive.",
      },
    ],
  },
  {
    version: "0.80.3",
    date: "2026-11-14",
    heure: "19:23",
    pousseur: "Pierre",
    title: "La question et son verdict se disent à l’oreille",
    entries: [
      {
        kind: "correctif",
        text: "**Rien n’annonçait l’arrivée d’une question.** Le chrono partait sans un mot&nbsp;: l’énoncé n’existait qu’en copie cachée qu’il fallait aller chercher, temps lancé. Le lecteur d’écran dit maintenant «&nbsp;Question 2 sur 5&nbsp;» et l’énoncé dès la lecture, puis «&nbsp;Le chrono part&nbsp;» et les propositions, dans l’ordre de l’écran. En Entraînement, en Multijoueur et en Battle Royale.",
      },
      {
        kind: "correctif",
        text: "**En Entraînement, le verdict paraissait sans être dit**, et la tuile de certitude qui avait le focus disparaissait avec lui&nbsp;: on validait, et l’on n’entendait plus rien. Le mode fait pour apprendre taisait ce qu’on venait apprendre. Il dit maintenant «&nbsp;Raté, plus 7 points. La bonne réponse&nbsp;: Everest.&nbsp;», et le focus va sur «&nbsp;Question suivante&nbsp;» — là où la manette arrivait déjà. Une touche Entrée tenue ne passe plus le verdict avant qu’on l’ait entendu.",
      },
    ],
  },
  {
    version: "0.80.2",
    date: "2026-11-14",
    heure: "19:01",
    pousseur: "Pierre",
    title: "Le temps écoulé ne ment plus à l’oreille",
    entries: [
      {
        kind: "correctif",
        text: "**À la fin du chrono, le lecteur d’écran disait «&nbsp;Temps écoulé.&nbsp;» puis se taisait** — alors que la question restait ouverte et que la saignée prélevait des points toutes les trois secondes. Qui joue à l’oreille croyait avoir fini, et perdait des points sans le savoir. Il entend maintenant «&nbsp;Temps écoulé, mais la question reste ouverte&nbsp;: chaque seconde coûte des points.&nbsp;», une seule fois. En Battle Royale, où la question se ferme vraiment, «&nbsp;Temps écoulé.&nbsp;» reste juste et ne change pas.",
      },
      {
        kind: "correctif",
        text: "**La barre de temps disait «&nbsp;0 seconde&nbsp;» pendant toute la saignée**, et continuait de décompter après une réponse engagée. Elle dit désormais l’état&nbsp;: les secondes, «&nbsp;question ouverte&nbsp;» ou «&nbsp;réponse engagée&nbsp;». En Entraînement, elle n’avait aucun texte, et le lecteur lisait le nombre nu.",
      },
    ],
  },
  {
    version: "0.80.1",
    date: "2026-11-14",
    heure: "17:57",
    pousseur: "Pierre",
    title: "Cinq cents astuces de plus",
    entries: [
      {
        kind: "ajout",
        text: "**Les lots 3 et 4 sont faits&nbsp;: 447 astuces nouvelles**, pour les dernières questions faciles et les premières moyennes. 53 questions sont restées sans astuce, chacune avec sa raison écrite, et 77 explications ont été refaites. Au lot 3, les 109 astuces trop longues ont été resserrées plutôt que réécrites&nbsp;: on garde l’accroche quand elle est bonne, on coupe le délayage.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Toutes les tranches ont eu leur relecture adverse**, y compris celles écrites avant une interruption&nbsp;: faute de savoir lesquelles l’avaient eue, toutes l’ont repassée. 43 réserves et 126 faits à vérifier attendent une relecture humaine avant d’entrer dans la base de Hyphe&nbsp;; rien n’y est écrit.",
      },
    ],
  },
  {
    version: "0.80.0",
    date: "2026-11-13",
    heure: "15:40",
    pousseur: "Pierre",
    title: "Deux cent cinquante astuces de plus, et le droit de n’en pas écrire",
    entries: [
      {
        kind: "ajout",
        text: "**Le lot 2 est fait&nbsp;: 250 questions faciles de plus ont leur astuce** — 236 écrites, et 39 explications refaites là où elles ne faisaient que répéter la réponse. Le travail a été mené par vingt agents&nbsp;: dix écrivent vingt-cinq questions chacun, et chaque tranche passe aussitôt à une relecture adverse qui ne valide pas, qui traque.",
      },
      {
        kind: "changement",
        text: "**Une question peut désormais n’avoir aucune astuce.** La règle était «&nbsp;chaque question doit en avoir une&nbsp;», et elle produisait, pour celles qui n’ont aucune prise — un nom propre sans crochet, une définition qui est sa propre réponse, un calcul — des phrases qui redisaient la réponse. Une astuce inutile coûte 6,4&nbsp;s à chaque joueur et occupe la place d’une vraie. Quatorze des 250 sont restées vides, chacune avec sa raison écrite.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Ce dont on doute se signale au lieu de se trancher**&nbsp;: 26 réserves de pertinence et 46 faits à vérifier attendent une relecture humaine avant que quoi que ce soit n’entre dans la base de Hyphe. Rien n’y est écrit pour l’instant.",
      },
    ],
  },
  {
    version: "0.79.5",
    date: "2026-11-13",
    heure: "15:38",
    pousseur: "Pierre",
    title: "La saignée n’annonce plus des pertes impossibles",
    entries: [
      {
        kind: "correctif",
        text: "**L’Éntraînement affichait des pertes qu’il n’aurait jamais prises.** À la deuxième question, score à zéro, le badge annonçait «&nbsp;−30&nbsp;» et la phrase «&nbsp;chaque seconde coûte&nbsp;− 30 pts&nbsp;» pendant que le compteur affichait «&nbsp;0 pts&nbsp;» — trois nombres, sur le même écran, dont un seul était vrai. La saignée ne prélève que ce qui existe&nbsp;: tout ce qui s’affiche passe maintenant par le même plafond, badge, phrase, goutte de la barre et lecteur d’écran compris.",
      },
      {
        kind: "changement",
        text: "**Le badge dit «&nbsp;plus rien à perdre&nbsp;»** quand le score est épuisé, au lieu d’annoncer un prochain prélèvement qui n’aura pas lieu. La question reste ouverte&nbsp;: une bonne réponse en retard rapporte toujours ses points.",
      },
    ],
  },
  {
    version: "0.79.4",
    date: "2026-11-13",
    heure: "15:23",
    pousseur: "Pierre",
    title: "L’annonce du signalement reste plus longtemps",
    entries: [
      {
        kind: "correctif",
        text: "**L’annonce «&nbsp;Question signalée&nbsp;» tient maintenant 6,4&nbsp;s au lieu de 2,5.** Deux secondes et demie suffisent à lire une phrase qu’on regarde déjà&nbsp;; celle-ci paraît en haut de l’écran pendant qu’on lit une question au milieu, et il faut d’abord remarquer qu’il s’est passé quelque chose. C’est le temps que le jeu donne déjà pour lire l’astuce à la fin d’une trappe, et toujours moins que les dix secondes d’une question&nbsp;: elle ne déborde pas sur la suivante.",
      },
    ],
  },
  {
    version: "0.79.3",
    date: "2026-11-13",
    heure: "15:17",
    pousseur: "Tony",
    title: "Une astuce pour chaque question",
    entries: [
      {
        kind: "ajout",
        text: "**Deux cent cinquante astuces nouvelles**, pour les questions faciles qui n’en avaient pas&nbsp;: celles que la Battle Royale pose à ses premiers tours, donc celles que tout le monde voit. Une phrase chacune, cent caractères au plus, le temps qu’elle reste à l’écran. Elles sont dans `lib/corpus/astuces/lot-01.json`, à relire avant d’entrer dans la base de Hyphe.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Le corpus se travaille en lots, à deux**&nbsp;: `npm run corpus:importer` range un export CSV de Hyphe dans le projet, et `npm run astuces -- sortir 2` puis `verifier 2` sortent et contrôlent le lot n°&nbsp;2. L’ordre se calcule depuis l’export, le même pour chacun&nbsp;: «&nbsp;je prends le lot 2&nbsp;» suffit pour ne jamais traiter deux fois la même question. Le mode d’emploi, les règles d’une bonne astuce, celles des dessins et un prompt prêt à coller sont dans `lib/corpus/ASTUCES.md`.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Chaque question du lot dit si un dessin l’expliquerait**, et lequel&nbsp;: 46 des 250 premières, comme Canberra entre Sydney et Melbourne ou les cinq litres de sang en cinq bouteilles. Ce sera la liste des prochains dessins.",
      },
    ],
  },
  {
    version: "0.79.2",
    date: "2026-11-10",
    heure: "23:40",
    pousseur: "Pierre",
    title: "Les parcours disent leur vrai prix",
    entries: [
      {
        kind: "correctif", coulisses: true,
        text: "**AGENTS.md annonçait cinq minutes et demie de parcours&nbsp;; c’est vingt.** Le chiffre datait d’une suite plus courte et a survécu à sa vérité. Quatre poussées du jour, 130 parcours sur deux moteurs&nbsp;: 15,1 — 20,5 — 17,9 — 18,6 minutes, dont 8 à 9 pour le seul Battle Royale. Prévoir cinq minutes et en attendre vingt, c’est ce qui pousse à contourner la porte.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Deux parcours demandent régulièrement une reprise sous charge**, en Firefox seulement, et c’est maintenant écrit&nbsp;: joués seuls ils passent trois fois sur trois en soixante secondes, là où l’expiration est à deux minutes. Ce n’est pas le jeu, c’est ce que trois travailleurs et deux moteurs se disputent.",
      },
    ],
  },
  {
    version: "0.79.1",
    date: "2026-11-10",
    heure: "23:05",
    pousseur: "Pierre",
    title: "L’export lit une sauvegarde",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**L’export des questions lit maintenant une sauvegarde Hyphe&nbsp;:** `npm run questions:export -- --sauvegarde <dossier>`. C’est le seul chemin qui marche **sans secret** — l’adresse de la base de contenu est marquée «&nbsp;Sensitive&nbsp;» chez Vercel, donc elle ne se relit plus, par personne. Une sauvegarde quotidienne de Hyphe est un dossier de JSON, un par table&nbsp;; 4042 questions en sont sorties.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Les colonnes gardées en texte JSON sont relues.** Une sauvegarde recopie la colonne telle quelle&nbsp;: les choix y sont une chaîne, là où une base vivante rend déjà un tableau. Sans ça, une cellule du CSV affichait `[\"Storyboard\",\"Moodboard\"]`.",
      },
    ],
  },
  {
    version: "0.79.0",
    date: "2026-11-10",
    heure: "22:00",
    pousseur: "Pierre",
    title: "Le signalement se voit",
    entries: [
      {
        kind: "changement",
        text: "**Signaler une question le dit enfin.** Le drapeau ne changeait que de couleur&nbsp;; une annonce passe maintenant en haut de l’écran — «&nbsp;Question signalée — tu diras pourquoi à la fin de la partie&nbsp;» — et s’efface au bout de deux secondes et demie. Elle ne paraît que si le serveur a pris le signalement&nbsp;: un refus n’annonce rien.",
      },
      {
        kind: "changement",
        text: "**Au récapitulatif, les signalements s’ouvrent dans une fenêtre**, et non plus dans une carte au bas de l’écran. Elle s’ouvre d’elle-même, une fois, dès qu’il y a quelque chose à expliquer&nbsp;; «&nbsp;Plus tard&nbsp;» la referme, et le bouton «&nbsp;Tes signalements&nbsp;» la rouvre. Dans le flux, elle passait sous le pli et se manquait.",
      },
      {
        kind: "correctif",
        text: "**L’annonce ne renvoie plus à un écran qu’on a sous les yeux&nbsp;:** signaler depuis le récapitulatif dit «&nbsp;dis pourquoi dans la fenêtre des signalements&nbsp;», et non «&nbsp;à la fin de la partie&nbsp;».",
      },
    ],
  },
  {
    version: "0.78.1",
    date: "2026-11-10",
    heure: "21:35",
    pousseur: "Pierre",
    title: "Les questions s’exportent",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "**Tout le corpus sort en deux fichiers&nbsp;:** `npm run questions:export` écrit un CSV, qui s’ouvre dans un tableur et se relit à l’œil, et un JSON, qui garde les listes et les notes telles que la base les porte. Énoncé, choix, réponse, notes par choix, explication, astuce, variantes, niveau, vérification&nbsp;: tout y est. Avant, «&nbsp;partage-moi les questions&nbsp;» demandait une console et du SQL.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**L’export dit quelle base il lit** — LOCALE ou DISTANTE — avant d’écrire quoi que ce soit, et compte les questions sorties. La base de démarrage rapide en porte deux douzaines, le corpus de Hyphe des milliers&nbsp;: les deux fichiers se ressemblent, et seul ce compte les distingue avant l’envoi.",
      },
    ],
  },
  {
    version: "0.78.0",
    date: "2026-11-10",
    heure: "13:40",
    pousseur: "Tony",
    title: "Des emotes en Battle Royale",
    entries: [
      {
        kind: "ajout",
        text: "**Des emotes en Battle Royale.** Pendant une question, clique sur ta figure, ou appuie sur E&nbsp;: une bulle s’ouvre à côté d’elle, avec tes quatre dernières emotes, dix réactions (🎉 😂 🔥 😱 😎 🤔 👏 🙈 😭 GG) et des phrases, de «&nbsp;Je le savais&nbsp;!&nbsp;» à «&nbsp;Oups…&nbsp;». Les touches 1 à 0 envoient une réaction sans ouvrir la bulle, et les flèches s’y promènent.",
      },
      {
        kind: "ajout",
        text: "**Toute la salle la voit, et l’entend.** L’emote s’affiche dans une bulle de bande dessinée au-dessus de ta figure, ta figure joue le geste, et chaque emote a ses particules (confettis, «&nbsp;HA&nbsp;», flammes, larmes, étoiles…) et son propre son, synthétisé. Le son suit le réglage «&nbsp;Effets sonores&nbsp;»&nbsp;; celui des autres passe plus bas, pour qu’une salle de cinquante ne fasse pas un vacarme. Repris du Labo de la trappe du 14 octobre.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Deux colonnes de plus dans la base de jeu**, `emote` et `emote_at_ms` sur `partie_joueur` (migration 0020)&nbsp;: à appliquer sur la production avant de déployer. Une emote n’est jamais effacée&nbsp;: passé 2,6&nbsp;s, la lecture l’ignore, sans écriture sur le sondage de chaque seconde.",
      },
      {
        kind: "correctif",
        text: "**Le compteur de question retrouve son numéro**&nbsp;: «&nbsp;2/5&nbsp;», au lieu du seul «&nbsp;/5&nbsp;» resté depuis la 0.77.0, qui avait emporté le numéro avec le mot «&nbsp;Question&nbsp;». Le mot reste lu par les lecteurs d’écran. Les parcours suivent désormais la question par un attribut (`data-question`) et non plus par ce texte&nbsp;: ils avaient cru qu’aucune partie n’avançait, et refusé la poussée.",
      },
    ],
  },
  {
    version: "0.77.0",
    date: "2026-11-05",
    pousseur: "Tony",
    title: "Un écran de question plus silencieux",
    entries: [
      {
        kind: "changement",
        text: "**Sur un écran de question en multijoueur, le texte en moins&nbsp;:** le compteur garde seulement «&nbsp;/5&nbsp;», et le panneau de certitude n'affiche plus le mot d'encouragement. On y voit les tuiles, et, si le chrono est passé, la perte de points. Le silence, c'est le jeu qui prime sur la phrase.",
      },
    ],
  },
  {
    version: "0.76.1",
    date: "2026-11-04",
    pousseur: "Pierre",
    title: "La bande originale, première version",
    entries: [
      {
        kind: "changement",
        text: "**La musique du jeu est celle de Tricky Quiz.** Sept thèmes pour le menu et les salons — «&nbsp;Hey&nbsp;!&nbsp;», «&nbsp;Salon de thé&nbsp;», «&nbsp;Chœur de poche&nbsp;», «&nbsp;Lobby de nuit&nbsp;», «&nbsp;Salon de cristal&nbsp;», «&nbsp;Le jardin de cristal&nbsp;», «&nbsp;La ménagerie&nbsp;» — et trois fonds de partie — «&nbsp;La pensée qui papillonne&nbsp;», «&nbsp;Valse des jouets&nbsp;», «&nbsp;Cha-cha du podium&nbsp;» — remplacent les six pistes d’avant. C’est une première version, appelée à évoluer.",
      },
      {
        kind: "changement",
        text: "**Les sons de la partie aussi&nbsp;:** bonne et mauvaise réponse, chute, titre qui claque, changement de tête, scores, points, série, et la victoire, au steel pan des îles.",
      },
      {
        kind: "changement",
        text: "**Au menu, les thèmes s’enchaînent.** Chacun se joue en entier, avec sa fin, puis un autre est tiré, jamais le même deux fois de suite&nbsp;; avant, un seul thème tournait en boucle.",
      },
    ],
  },
  {
    version: "0.76.0",
    date: "2026-11-01",
    heure: "23:30",
    pousseur: "Pierre",
    title: "Le podium de la finale",
    entries: [
      {
        kind: "ajout",
        text: "**Le podium de la finale.** La partie du Multijoueur se termine sur la scène du projecteur&nbsp;: une fois la dernière course courue, les marches montent une à une — la troisième, la deuxième, puis, après un roulement, la première, sous les confettis, avec «&nbsp;Victoire&nbsp;». Les places suivantes s’affichent en pastilles, et chaque joueur lit où il finit. Le podium suit le classement de la page de fin, départage compris&nbsp;; à égalité parfaite, deux joueurs montent ensemble, à la même hauteur.",
      },
      {
        kind: "ajout",
        text: "**«&nbsp;Dernière question&nbsp;»** s’affiche en grand, sur la scène assombrie, avant que les figures de la finale ne tombent.",
      },
      {
        kind: "correctif",
        text: "**Les autres écrans ne coupent plus une question longue du projecteur.** Passé trente secondes, le premier écran autre que celui du meneur faisait avancer tout le monde, même en pleine scène&nbsp;; une question chargée — trappes, course, bataille au temps — en dure presque autant, et le podium bien davantage. Ce filet, prévu pour un meneur parti, attend désormais la fin de la question et sa pause.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours à deux mène le projecteur jusqu’à la finale**, son annonce puis les deux marches du podium et sa victoire.",
      },
    ],
  },
  {
    version: "0.75.0",
    date: "2026-11-01",
    heure: "22:20",
    pousseur: "Pierre",
    title: "La bataille au temps",
    entries: [
      {
        kind: "ajout",
        text: "**La bataille au temps.** Au projecteur du Multijoueur, dès deux bonnes réponses, la course au classement s’arrête avant la vague du chrono&nbsp;: un couloir par bonne réponse, une horloge qui affiche le vrai temps de réponse, et chaque figure franchit sa ligne quand l’horloge affiche le sien. Moins de 0,6&nbsp;s entre les deux premiers temps&nbsp;: photo-finish, au ralenti. La plus vive des bonnes réponses prend l’Éclair, collé sur son couloir, et la vague du chrono le paie aussitôt. Les couloirs suivent le classement d’avant la question, pas l’ordre des arrivées. À deux, la bataille prend la place des propositions, entre les deux panneaux.",
      },
      {
        kind: "changement",
        text: "**L’ancien photo-finish disparaît**&nbsp;: une scène à part, avant le classement, qui ne courait que sous une seconde d’écart. **L’Éclair ne se colle plus avec les vedettes, au verdict**&nbsp;: il se gagne dans la bataille. L’album le compte comme avant.",
      },
      {
        kind: "changement",
        text: "**Plus rien ne dit le résultat de la bataille avant qu’elle soit courue.** Les temps de réponse des panneaux du face-à-face et des colonnes s’affichent au verdict, et, pour qui court la bataille, une fois qu’elle est jouée. Le ⚡ n’apparaît plus au verdict, et le total de chaque colonne attend la fin de la course.",
      },
    ],
  },
  {
    version: "0.74.0",
    date: "2026-11-01",
    heure: "15:48",
    pousseur: "Pierre",
    title: "Le classement ne quitte plus l’écran",
    entries: [
      {
        kind: "changement",
        text: "**Au projecteur du Multijoueur, le classement reste à côté des tuiles du début à la fin de chaque question**, au lieu d’ouvrir son propre écran une fois les tuiles parties. Chacun y reçoit son ✓ ou son ✗ quand sa tuile tombe, puis la course y fait arriver les points, vague par vague, pendant que les tuiles restent à l’écran. Le tableau d’après et le podium à trois ou quatre disparaissent avec lui.",
      },
      {
        kind: "changement",
        text: "**À deux, le score est sur chaque panneau**, en grand, avec la couronne de qui mène&nbsp;; la course le fait monter sous la jauge de la part des points, et l’écran de score séparé disparaît.",
      },
      {
        kind: "changement",
        text: "La page du projecteur s’élargit pour tenir le classement à côté des tuiles — il passe dessous sur un écran étroit —, et **les autocollants détachés y vont dans la pile de la barre du haut**, plutôt que dans des marges qui n’existent plus. Ils retrouvent les marges au classement de fin. Les bulles «&nbsp;Si c’est…&nbsp;» tiennent dans la largeur de leur tuile.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours à trois vérifie le classement à côté des tuiles** et la pile de la barre pendant le projecteur&nbsp;; celui à deux, le score sur chaque panneau.",
      },
    ],
  },
  {
    version: "0.73.1",
    date: "2026-11-01",
    heure: "14:41",
    pousseur: "Pierre",
    title: "Entrée a répondu",
    entries: [
      {
        kind: "correctif",
        text: "**La proposition qu’on vient de choisir se dit aussi aux lecteurs d’écran**, en Multijoueur comme en royale&nbsp;: elle n’était marquée que par sa couleur, et en royale — où choisir ne ferme rien avant l’échéance — rien d’autre ne disait quelle réponse on avait donnée. Elle s’annonce désormais sélectionnée.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours de la royale au clavier ne vacille plus en Firefox**. Pour savoir qu’Entrée avait répondu, il attendait que les propositions se ferment — or en royale c’est le chrono qui les ferme, 9,7&nbsp;s après leur ouverture, et l’attente ne durait que dix secondes depuis Entrée. Mesurée, elle prenait 9,4 à 9,98&nbsp;s, et sous la charge du hook elle a dépassé. Elle passait aussi quand Entrée ne faisait rien. Le parcours lit maintenant la proposition choisie&nbsp;: vu rouge sans le correctif, et avec Entrée cassée exprès, là où l’ancien passait.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours ne jouent plus contre le serveur d’une autre copie de travail**. Hors de la porte, ils réutilisaient le premier serveur levé sur leur port, celui de toutes les copies de la machine&nbsp;: lancés dans un worktree, ils ont joué en silence le code de la copie principale, puis perdu la connexion quand elle s’est arrêtée. Le serveur des parcours dit maintenant d’où il vient (`/api/parcours/copie`, muette hors d’eux), et leur préparation refuse un autre serveur — ou un serveur qui ne sait pas le dire — en disant lequel, et quoi faire. Neuf tests, vus rouges en cassant chaque règle.",
      },
    ],
  },
  {
    version: "0.73.0",
    date: "2026-11-01",
    heure: "14:21",
    pousseur: "Pierre",
    title: "Les trappes et le face-à-face",
    entries: [
      {
        kind: "ajout",
        text: "**Au projecteur du Multijoueur, les mauvaises réponses tombent une à une**, au lieu que toutes les tuiles prennent leur couleur ensemble&nbsp;: la plus légère d’abord, une tuile vide plus vite. **Puis les deux dernières se font face**, la lumière passant de l’une à l’autre de plus en plus vite, avant que l’une tombe et que la bonne s’allume. À la dernière question, le face-à-face dure plus longtemps.",
      },
      {
        kind: "ajout",
        text: "**«&nbsp;Si c’est ça&nbsp;: …&nbsp;»** sous chacune des deux tuiles du face-à-face&nbsp;: qui prendrait ou garderait la tête — à la finale, qui gagnerait la partie —, sinon ta place, sinon combien auraient trouvé. Calculé avec tout le barème, série et éclair compris&nbsp;; il dit l’enjeu des deux côtés, jamais le résultat.",
      },
      {
        kind: "ajout",
        text: "**La mise, c’est la hauteur de la chute**&nbsp;: quand sa tuile tombe, une figure descend d’autant plus bas que sa mise était haute, et un 🎯 raté fait trembler la tuile&nbsp;; **un 🎲 raté ouvre un parachute** — il rapporte quand même 7 points. Sur la bonne tuile, les figures bondissent de la hauteur de leur mise.",
      },
      {
        kind: "changement",
        text: "**Rien ne s’y devine avant le verdict**&nbsp;: chaque temps a sa durée fixe, et la tuile qui affronte la bonne est tirée au sort parmi les autres, la question pour graine — le même tirage sur tous les écrans. Le panneau ou la colonne de chacun prend son verdict avec sa tuile, et l’autocollant du troupeau se colle quand elle tombe. Une question prend environ cinq secondes de plus. Une question à réponse libre garde le verdict d’avant.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **treize tests pour les trappes** — l’ordre de chute, le face-à-face qui ne dépend pas des votes, «&nbsp;Si c’est…&nbsp;» avec la série, la lumière qui accélère —, vus rouges sur le verdict d’avant. Le parcours à deux vérifie les deux bulles du face-à-face.",
      },
    ],
  },
  {
    version: "0.72.0",
    date: "2026-11-01",
    heure: "13:48",
    pousseur: "Pierre",
    title: "Les questions, la roue et le bon ordre",
    entries: [
      {
        kind: "correctif",
        text: "**Au projecteur du Multijoueur, les tuiles reprennent l’ordre de ta partie**&nbsp;: la bonne réponse, rangée la première au contenu, s’affichait toujours en haut à gauche — elle se lisait avant le verdict, et on ne retrouvait pas sa tuile là où on l’avait touchée. Une partie rouverte ailleurs mélange ses propositions d’après la question, sans place fixe pour la bonne.",
      },
      {
        kind: "correctif",
        text: "**Une partie ouverte depuis l’Historique y ramène**&nbsp;: le retour, et B à la manette, menaient au choix du mode. L’adresse porte désormais d’où l’on vient.",
      },
      {
        kind: "correctif",
        text: "**Le résultat d’une partie montre les erreurs**&nbsp;: sous le classement, chaque question dit ta réponse — en rouge, sur une carte à liseré rouge, quand elle était fausse —, ce que les autres ont répondu de travers, puis l’astuce et l’explication de la bonne.",
      },
      {
        kind: "ajout",
        text: "**Une roue crantée, dans le coin en haut à droite de tous les écrans, ouvre les options** — en partie comprise. La fenêtre se referme par sa croix, en haut à droite, d’un clic à côté, ou par Échap. Ouvertes par la pause, les options gardent leur «&nbsp;‹&nbsp;Retour&nbsp;» vers elle, et la pause se referme aussi d’un clic à côté.",
      },
      {
        kind: "ajout",
        text: "**L’onglet Questions de l’Historique** liste toutes les questions déjà tombées, trouvées comme ratées&nbsp;: la bonne réponse, ta dernière réponse, l’astuce mnémotechnique d’abord puis l’explication, combien de fois tu l’as vue et ratée. Une recherche les retrouve, sans casse ni accents, et «&nbsp;Rejouer&nbsp;» ouvre un entraînement sur celles qu’on a sous les yeux. **Mes erreurs en devient un filtre**, à côté de «&nbsp;À revoir&nbsp;», «&nbsp;Répétées&nbsp;» et «&nbsp;Annoncées haut&nbsp;» ; sa pastille passe sur l’onglet, et ses anciennes adresses ouvrent ce filtre.",
      },
      {
        kind: "changement",
        text: "Sur un téléphone, **la bande d’onglets de l’Historique défile** au lieu de couper le dernier.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **des tests pour l’ordre des tuiles, le retour depuis l’Historique, le détail de fin de partie, les questions rencontrées et leurs filtres** — ceux de l’ordre des tuiles et du retour vus rouges sans leur correctif. Le parcours de Mes erreurs passe par le résultat, le retour vers l’Historique et le nouvel onglet&nbsp;; un parcours ouvre et referme les options par la roue, la croix, un clic à côté et Échap, puis vérifie la roue en partie.",
      },
    ],
  },
  {
    version: "0.71.1",
    date: "2026-11-01",
    heure: "12:57",
    pousseur: "Pierre",
    title: "La bulle reste ouverte",
    entries: [
      {
        kind: "correctif",
        text: "**Une place libre touchée juste après avoir fait défiler le salon ouvre sa bulle**&nbsp;: le navigateur annonce un défilement à l’image suivante, une fois fini, et la bulle le prenait pour un défilement qui l’éloignait de sa place — elle se refermait à peine ouverte, et le toucher restait sans effet. Elle ne se referme plus que si la place a vraiment bougé.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours de la place libre ne vacille plus** — il échouait une fois sur deux, parce que Playwright fait défiler jusqu’à la place avant de la toucher —, et un parcours provoque ce défilement à coup sûr, vu rouge sans le correctif sur les deux moteurs.",
      },
    ],
  },
  {
    version: "0.71.0",
    date: "2026-10-31",
    heure: "18:29",
    pousseur: "Pierre",
    title: "La course au classement",
    entries: [
      {
        kind: "ajout",
        text: "**Au projecteur du Multijoueur, le classement court**&nbsp;: les points d’une question arrivent en vagues, toujours dans le même ordre — la réponse (+10 juste, +5 faux), les mises, le chrono, la série, et le retard quand le chrono a mordu. Le nom de la vague et sa règle s’affichent au-dessus du classement&nbsp;; toutes les barres avancent à la même vitesse, et chaque dépassement est dit en toutes lettres&nbsp;: «&nbsp;Bip recule derrière Watt&nbsp;», «&nbsp;Pixel revient à ta hauteur&nbsp;».",
      },
      {
        kind: "ajout",
        text: "**La première prise de tête passe au ralenti**, une fois par question, le classement entouré d’or. Sous le classement, **ton addition**&nbsp;: chaque vague y pose ta pièce, puis le total et ta place. Le tableau à cinq et plus, le podium à trois ou quatre et le score à deux courent tous la même course.",
      },
      {
        kind: "changement",
        text: "**Une mise se voit payer ou coûter sur la barre**&nbsp;: pendant la vague des mises, la part reprise reste hachurée en rouge au bout de la barre, et la pièce de chacun porte son emoji. Le détail des points de chaque question part désormais avec le récapitulatif de la partie.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **la course se calcule à part, et se teste** (`lib/multi/course-au-classement.ts`)&nbsp;: l’ordre des vagues, les dépassements nommés au bon moment, le ralenti unique, les égalités, la première question sans annonce, les joueurs partis jamais nommés, et le détail du barème qui retombe sur les points — treize tests, plus un pour la frise, vus rouges en cassant la règle qu’ils gardent.",
      },
    ],
  },
  {
    version: "0.70.1",
    date: "2026-10-31",
    heure: "13:02",
    pousseur: "Pierre",
    title: "Toute la case, et le décompte seul",
    entries: [
      {
        kind: "correctif",
        text: "**Une place libre se touche sur toute sa hauteur**&nbsp;: la case s’étire à la hauteur de la plus haute de sa rangée — «&nbsp;Hôte&nbsp;», le rôle d’un bot —, et seul son haut répondait&nbsp;; le bas restait sans effet, et le voile du survol s’y arrêtait.",
      },
      {
        kind: "changement",
        text: "**Au départ d’une partie, l’en-tête et la barre du chrono arrivent avec la question**&nbsp;: pendant le «&nbsp;3, 2, 1&nbsp;», ils attendaient seuls à l’écran, la barre pleine et les joueurs alignés. Le décompte est désormais seul, en Multijoueur, en Playoffs et en Battle Royale.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours de la place libre mesure le bouton contre sa case**, et celui du salon sans bot vérifie qu’aucune barre ne s’affiche pendant le décompte — tous deux vus rouges sans leur correctif.",
      },
    ],
  },
  {
    version: "0.70.0",
    date: "2026-10-31",
    heure: "11:42",
    pousseur: "Pierre",
    title: "Les places libres se touchent",
    entries: [
      {
        kind: "ajout",
        text: "**Une place libre du salon se touche**&nbsp;: «&nbsp;Copier le code&nbsp;» — le lien d’invitation, comme le bouton à côté du code —, «&nbsp;Ajouter un bot&nbsp;», ou «&nbsp;Remplir avec des bots&nbsp;», un à chaque place qui reste. La place touchée se souligne&nbsp;; Échap, B ou un clic à côté referment. Les invités y trouvent le code seul&nbsp;: les bots sont à l’hôte.",
      },
      {
        kind: "changement",
        text: "**L’album enregistre tes autocollants** au lieu de rejouer toutes tes parties à chaque ouverture&nbsp;: chaque partie se compte une fois — à l’écran de fin, ou à ta première visite de l’album pour celles d’avant —, et ce qu’elle a donné ne bouge plus, même si une question est retouchée depuis. La migration 0019 ajoute deux tables à la base de jeu.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **un parcours pour la place libre** — la bulle, le focus rendu à Échap, un bot, puis la table remplie —, et quatre tests de l’album enregistré&nbsp;: une partie comptée une fois, seulement finie, marquée même sans autocollant, et deux lectures croisées qui n’écrivent qu’une fois.",
      },
    ],
  },
  {
    version: "0.69.0",
    date: "2026-10-30",
    heure: "22:32",
    pousseur: "Pierre",
    title: "L’album d’autocollants",
    entries: [
      {
        kind: "ajout",
        text: "**L’album d’autocollants**, quatrième onglet de l’Historique&nbsp;: les dix autocollants du projecteur, chacun en quatre raretés — quarante cases. Chaque case montre ta plus belle version, tes raretés et ton nombre d’exemplaires&nbsp;; vide, elle dit comment l’avoir. La fiche d’un autocollant dit la première et la dernière fois, et la matière où il tombe le plus souvent. Il s’est rempli de toutes tes parties passées&nbsp;: les autocollants se rejouent à partir des réponses gardées.",
      },
      {
        kind: "ajout",
        text: "**Les succès**, dans l’album&nbsp;: Premier shiny, Les dix, Page complète, Seul contre tous, Plus vif que l’éclair et Toutes les gaffes, avec leur progression et la date où tu les as atteints.",
      },
      {
        kind: "ajout",
        text: "**Au classement, ce que la partie a ajouté à l’album**&nbsp;: «&nbsp;Pour ton album&nbsp;: +4&nbsp;», les autocollants reçus, et «&nbsp;Nouveau&nbsp;!&nbsp;» sur une case jamais remplie.",
      },
      {
        kind: "changement",
        text: "**Les raretés deviennent bronze, argent, or et shiny**&nbsp;: la commune se cuivre, le foil s’argente, l’holographique se dore, et la légendaire devient un shiny irisé, avec son halo. Les chances ne changent pas&nbsp;: 70, 17, 10 et 3 %.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours de Mes erreurs passe par le bandeau du classement et l’onglet Album**, où la partie jouée doit avoir rempli une case.",
      },
    ],
  },
  {
    version: "0.68.0",
    date: "2026-10-30",
    heure: "19:33",
    pousseur: "Pierre",
    title: "Le salon, seul écran avant la partie",
    entries: [
      {
        kind: "changement",
        text: "**Le salon devient le seul écran avant la partie.** Multijoueur et Battle Royale ouvrent directement un salon, réglé comme le précédent&nbsp;; le format, les questions, le temps, les bots et les matières s’y règlent à même les tuiles, et les invités les voient changer sans pouvoir y toucher. L’écran de configuration et son premier «&nbsp;Lancer la partie&nbsp;» disparaissent&nbsp;: contre des bots, il ne reste que Jouer, Multijoueur, Lancer.",
      },
      {
        kind: "ajout",
        text: "**Le format se change au salon**&nbsp;: une partie rapide devient des Playoffs, et l’inverse, avec les mêmes réglages et les mêmes bots, sous un autre code — tant que personne n’a rejoint. Entre deux formats de Playoffs, rien ne change de code.",
      },
      {
        kind: "changement",
        text: "**Les bots se règlent d’un geste**, à la tuile Bots&nbsp;: le bouton «&nbsp;Ajouter un bot&nbsp;» s’en va. Une croix au coin d’une place en retire un, et le crayon de ta place change ta figure&nbsp;: les places, plus basses, laissent le départ dans l’écran.",
      },
      {
        kind: "changement",
        text: "**Rejoindre se fait depuis Jouer**&nbsp;: une carte «&nbsp;Rejoindre&nbsp;» prend le code de n’importe quelle table. «&nbsp;J’ai un code&nbsp;» part avec les écrans de configuration, et un champ vide ne mène plus au dernier salon ouvert — il y en a désormais trop d’ouverts pour rien.",
      },
      {
        kind: "changement",
        text: "**Revenir d’un salon mène à Jouer**, et quelqu’un qui n’est pas de la table y est renvoyé&nbsp;: l’écran d’un mode ouvre désormais un salon, y revenir en aurait ouvert un autre.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours ouvrent leurs salons d’emblée** et règlent les tuiles sur place&nbsp;; ils rejoignent par la carte de Jouer, et vérifient qu’un invité lit les réglages sans les toucher.",
      },
    ],
  },
  {
    version: "0.67.1",
    date: "2026-10-30",
    heure: "18:34",
    pousseur: "Pierre",
    title: "Les mêmes autocollants en paquet",
    entries: [
      {
        kind: "changement",
        text: "**Les mêmes autocollants se posent en paquet**, à une seule place dans les marges&nbsp;: trois «&nbsp;Envers et contre tous&nbsp;» n’en prennent plus trois. Le dernier arrivé est dessus, deux autres dépassent dessous, et un compteur dit combien il y en a&nbsp;; décoller celui du dessus découvre le suivant. À huit, une partie de dix questions tient en cinq paquets.",
      },
    ],
  },
  {
    version: "0.67.0",
    date: "2026-10-30",
    heure: "18:05",
    pousseur: "Pierre",
    title: "Rejoindre d’un code ou d’un lien",
    entries: [
      {
        kind: "ajout",
        text: "**Un lien d’invitation.** Au salon, le bouton de la carte du code copie désormais un lien plutôt que le code seul&nbsp;: collé dans un message, il assied directement à la table, même en passant par la connexion. Le code reste affiché pour qui est dans la pièce.",
      },
      {
        kind: "correctif",
        text: "**Un code se rejoint depuis n’importe quel écran.** Celui d’un match de Playoffs, tapé depuis la Battle Royale — ou depuis le Multijoueur réglé sur Rapide —, répondait «&nbsp;introuvable&nbsp;»&nbsp;: chaque écran ne cherchait que dans ses propres tables. Il trouve désormais la table, partie rapide, Playoffs ou royale, et y mène.",
      },
      {
        kind: "ajout",
        text: "**Une pastille sur l’onglet Mes erreurs** dit combien d’erreurs restent à revoir, le même nombre que son filtre «&nbsp;À revoir&nbsp;». Elle baisse quand tu les rattrapes, et disparaît quand il n’y en a plus.",
      },
      {
        kind: "changement",
        text: "**Le présentateur quitte le Multijoueur et les Playoffs**&nbsp;: pendant la lecture, plus rien ne s’affiche sous l’énoncé. La figure et sa bulle détournaient l’œil de la question. La Battle Royale garde sa ligne «&nbsp;Lecture de la question…&nbsp;».",
      },
      {
        kind: "changement",
        text: "**Le rendement par question compte les manches de Playoffs**, en tête des Statistiques, avec la ventilation et le détail par matière&nbsp;: elles se jouent au même barème, et en étaient absentes.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **un parcours rejoint des Playoffs depuis la royale puis par le lien d’invitation**, et celui de Mes erreurs vérifie la pastille.",
      },
    ],
  },
  {
    version: "0.66.1",
    date: "2026-10-30",
    heure: "17:32",
    pousseur: "Pierre",
    title: "Les autocollants restent dans la partie",
    entries: [
      {
        kind: "correctif",
        text: "**Les autocollants ne suivent plus jusqu’au menu.** Ceux qu’une partie laissait dans les marges y restaient en revenant à l’accueil, de part et d’autre du menu, et sur l’Historique ou la configuration d’une partie suivante. Ils te suivent toujours jusqu’au classement, et s’en vont quand tu reviens au menu.",
      },
      {
        kind: "changement",
        text: "**Les Playoffs comptent dans les victoires et les défaites** de l’onglet Statistiques, dans les séries et par thème&nbsp;: un match y vaut une partie, quel que soit son nombre de manches. Ils n’y étaient pas, alors que l’onglet Parties les montre.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours du Multijoueur revient à l’accueil** après le classement, et vérifie qu’aucun autocollant ne l’y a suivi.",
      },
    ],
  },
  {
    version: "0.66.0",
    date: "2026-10-30",
    heure: "14:13",
    pousseur: "Pierre",
    title: "L’Historique, à onglets",
    entries: [
      {
        kind: "ajout",
        text: "**L’Historique** remplace Statistiques et Mes erreurs au menu, juste sous Jouer&nbsp;: un seul écran, à trois onglets — Parties, Statistiques, Mes erreurs. Chaque onglet a son adresse, et les anciennes y mènent&nbsp;; à la manette, LB et RB passent de l’un à l’autre.",
      },
      {
        kind: "ajout",
        text: "**L’onglet Parties** est l’historique de tout ce que tu as joué, par jour et filtrable par mode&nbsp;: Multijoueur, Battle Royale, les anciens duels, et désormais les **Playoffs** et les **séances d’Entraînement**, qui n’y étaient pas. Chaque ligne dit le mode, les matières et le résultat, et mène au classement ou au bilan.",
      },
      {
        kind: "changement",
        text: "**Les Statistiques** perdent la liste des parties, partie dans l’onglet Parties&nbsp;; le reste ne change pas.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours vérifient l’onglet Parties**, où la partie jouée doit paraître et mener à son classement, et les anciennes adresses.",
      },
    ],
  },
  {
    version: "0.65.0",
    date: "2026-10-30",
    heure: "12:50",
    pousseur: "Pierre",
    title: "Un projecteur à la taille de la table",
    entries: [
      {
        kind: "changement",
        text: "**Le projecteur du Multijoueur prend la forme de la table**&nbsp;: il racontait toujours une foule de huit, et laissait l’écran vide à cinq et moins. Quand on est peu, chacun est une vedette.",
      },
      {
        kind: "ajout",
        text: "**À deux, le face-à-face**&nbsp;: un panneau chacun, de part et d’autre des propositions, où la figure de chacun se pose sur la sienne — verdict, temps, certitude et points sur le panneau, et le photo-finish court dessous, une barre de chaque côté. Puis les deux scores en grand, avec la part des points de chacun.",
      },
      {
        kind: "ajout",
        text: "**À trois ou quatre, une colonne chacun**&nbsp;: sa figure, son choix, son temps, sa certitude, ses points, et ses autocollants collés dessus&nbsp;; une bande au-dessus dit qui a choisi quoi. Puis un podium de marches qui se reclassent.",
      },
      {
        kind: "ajout",
        text: "**À cinq ou six, les urnes**&nbsp;: les propositions en colonnes, où les figures tombent en grand avec leur nom. Puis un tableau aéré, où chaque ligne dit aussi ce que la personne a fait à la question, et où les vedettes collent leur autocollant.",
      },
      {
        kind: "changement",
        text: "**Le projecteur raccourcit aux petites tables**&nbsp;: sans scène des vedettes, chacun étant déjà à l’écran. À sept ou huit, rien ne change.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours vérifient les nouvelles formes** — les colonnes d’une partie à trois, et le face-à-face d’une partie à deux jusqu’à son score.",
      },
    ],
  },
  {
    version: "0.64.0",
    date: "2026-10-28",
    heure: "16:14",
    pousseur: "Pierre",
    title: "Tout tient dans l’écran, et un présentateur lit les questions",
    entries: [
      {
        kind: "changement",
        text: "**Les écrans de configuration tiennent dans l’écran**&nbsp;: l’affiche devient un bandeau — le titre à gauche, la porte à droite — et les réglages tiennent sur une rangée de tuiles en dessous. Plus rien à faire défiler pour lancer une partie, à l’Entraînement, au Multijoueur comme au Battle Royale. Aux Playoffs, les matières des manches se choisissent côte à côte.",
      },
      {
        kind: "changement",
        text: "**La table, l’arène et la figure quittent l’affiche**&nbsp;: elles redisaient ce que le salon montre juste après, et ta figure est déjà en haut à droite.",
      },
      {
        kind: "changement",
        text: "**Le choix des matières s’ouvre en grand, par-dessus l’écran**&nbsp;: toutes les matières en grille, d’un regard, sans liste qui défile. Échap, B ou un clic à côté le referment.",
      },
      {
        kind: "changement",
        text: "**«&nbsp;J’ai un code&nbsp;» s’ouvre par-dessus les réglages**, au bout de leur titre, au lieu de pousser la page.",
      },
      {
        kind: "ajout",
        text: "**Un présentateur lit les questions du Multijoueur**&nbsp;: une figure tirée au hasard pour la partie — la même chez tout le monde, et d’une manche à l’autre aux Playoffs — annonce la question dans une bulle pendant qu’elle s’écrit, puis l’arrivée des réponses. Elle remplace «&nbsp;Lecture de la question…&nbsp;».",
      },
      {
        kind: "changement",
        text: "**Les autocollants se rangent dans les marges**, de part et d’autre de la question, et chacun se décolle seul&nbsp;: ils s’empilaient au milieu de la barre du haut. Sous 1 212 px de large, et au Battle Royale, dont les colonnes de figures occupent les côtés, la pile reprend.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours vérifient le présentateur**, le même chez deux personnes d’une même partie, **et les autocollants en marge**, hors de la colonne du jeu.",
      },
    ],
  },
  {
    version: "0.63.3",
    date: "2026-10-28",
    heure: "15:20",
    pousseur: "Pierre",
    title: "La musique coupée ne se télécharge plus",
    entries: [
      {
        kind: "correctif",
        text: "**Musique coupée, les pistes ne se téléchargent plus**&nbsp;: au menu comme en salle, le lecteur attend qu’on remonte le son pour charger la sienne. Sous Firefox, une piste arrivée à l’instant où l’on changeait de page restait accrochée à la page suivante, dont le chargement ne se terminait plus.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **les parcours Firefox n’attendent plus deux minutes et demie une page déjà affichée.** C’était cette piste&nbsp;: neuf parcours expiraient ainsi à la poussée de la 0.62.0, tous au premier changement de page après la connexion, et le blocage de 17&nbsp;secondes relevé sur le mode debug venait de là. Un nouveau parcours vérifie qu’une musique coupée ne se télécharge pas.",
      },
    ],
  },
  {
    version: "0.63.2",
    date: "2026-10-28",
    heure: "13:23",
    pousseur: "Pierre",
    title: "L’atelier demande avant de jeter une figure",
    entries: [
      {
        kind: "ajout",
        text: "**Quitter une figure modifiée sans la garder demande confirmation**&nbsp;: «&nbsp;Continuer à la modifier&nbsp;», «&nbsp;Garder et fermer&nbsp;» ou «&nbsp;Quitter sans garder&nbsp;». Échap, B ou un clic à côté y reviennent sans rien jeter.",
      },
      {
        kind: "changement",
        text: "**Tant que la figure n’a pas changé, l’atelier dit «&nbsp;Fermer&nbsp;»** au lieu de «&nbsp;Garder cette figure&nbsp;», et n’écrit rien.",
      },
      {
        kind: "changement",
        text: "**Au téléphone, les boutons de l’atelier restent collés en bas de l’écran**&nbsp;: «&nbsp;Garder cette figure&nbsp;» ne se cherche plus sous le pli.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Les parcours de l’atelier visent sa porte par son attribut**&nbsp;: les deux moteurs jouent le même fichier avec les mêmes comptes, et la figure que l’un compose peut déjà avoir été gardée par l’autre — la porte dit alors «&nbsp;Fermer&nbsp;».",
      },
    ],
  },
  {
    version: "0.63.1",
    date: "2026-10-28",
    heure: "12:33",
    pousseur: "Pierre",
    title: "L’atelier des figures, plus simple à refermer",
    entries: [
      {
        kind: "changement",
        text: "**L’atelier des figures se referme d’un clic à côté, ou sur sa croix** en haut à droite, comme avec Annuler. Un glisser commencé dans la fenêtre et relâché dehors ne la ferme pas.",
      },
      {
        kind: "changement",
        text: "**L’atelier ne montre les touches de la manette qu’à qui en tient une**&nbsp;: sans manette, ce sont celles du clavier — R pour le hasard, Échap pour annuler, Q et E pour changer de catégorie, Entrée pour choisir. Y, B, Start, LB et RB reviennent dès qu’on presse un bouton de la manette.",
      },
      {
        kind: "changement",
        text: "**Ta figure bouge aussi en haut à droite**, à côté du volume&nbsp;: elle respire et cligne, comme partout ailleurs.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Un parcours vérifie les trois**&nbsp;: la figure vivante dans la barre, la fermeture à côté et à la croix, et les touches selon qu’on tient une manette ou non.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Ce parcours attend la fin de la transition d’arrivée sur le menu avant de cliquer à côté**&nbsp;: donné pendant qu’elle courait encore, le clic s’est perdu une fois au hook, en Chromium, et l’atelier était resté ouvert.",
      },
    ],
  },
  {
    version: "0.63.0",
    date: "2026-10-28",
    heure: "00:16",
    pousseur: "Pierre",
    title: "Des affiches pour lancer une partie",
    entries: [
      {
        kind: "changement",
        text: "**L’Entraînement, le Multijoueur et le Battle Royale s’ouvrent sur une affiche**&nbsp;: une bannière à la couleur du mode, avec son titre, ce qu’on va remplir et le gros bouton, déjà réglé. On vient jouer, et jouer tout de suite tient en un geste&nbsp;; les réglages viennent dessous, en tuiles, chacune avec sa valeur en grand au-dessus de ses crans.",
      },
      {
        kind: "ajout",
        text: "**La table se voit avant d’entrer**&nbsp;: au Multijoueur, ta figure au milieu, les bots que tu assieds autour — ceux du salon, sous les mêmes figures — et les places qui attendent le code&nbsp;; au Battle Royale, l’arène en cinquante pastilles.",
      },
      {
        kind: "changement",
        text: "**Une couleur par mode**&nbsp;: vert pour l’Entraînement et rose pour le Multijoueur, comme sur l’écran Jouer&nbsp;; le Battle Royale garde son or.",
      },
      {
        kind: "changement",
        text: "**Rejoindre au code passe derrière «&nbsp;J’ai un code&nbsp;»**, en haut à droite&nbsp;: le panneau tenait le bas de l’écran pour le cas le plus rare, et le bouton met maintenant le curseur dans le champ.",
      },
      {
        kind: "changement",
        text: "**Le programme des Playoffs dit «&nbsp;par manche&nbsp;»**&nbsp;: «&nbsp;Toutes, mêlées&nbsp;», «&nbsp;Une par manche, au hasard&nbsp;», «&nbsp;Une par manche, choisie&nbsp;».",
      },
      {
        kind: "changement",
        text: "**L’adresse directe des Playoffs ouvre l’écran Multijoueur réglé sur un BO3**, au lieu de sa propre configuration, restée en arrière quand le format est monté sur le Multijoueur.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Les parcours rejoignent au code par «&nbsp;J’ai un code&nbsp;»**, et vérifient que le champ prend le curseur en s’ouvrant.",
      },
    ],
  },
  {
    version: "0.62.0",
    date: "2026-10-27",
    heure: "23:27",
    pousseur: "Pierre",
    title: "La royale retouchée, et toutes les matières par défaut",
    entries: [
      {
        kind: "changement",
        text: "**Le Battle Royale garde ses colonnes d’une question à l’autre**&nbsp;: seul le bloc du milieu, la question et ses réponses, se recharge. Les figures ne rejouent plus leur arrivée à chaque question, et la trappe se joue sur les mêmes colonnes.",
      },
      {
        kind: "changement",
        text: "**Le «&nbsp;Le savais-tu&nbsp;?&nbsp;» de la trappe tient en deux lignes, sans «&nbsp;…&nbsp;» à la fin**&nbsp;: des phrases entières, que la bulle resserre au besoin. Une explication trop longue laisse parler l’astuce seule.",
      },
      {
        kind: "changement",
        text: "**Plus de feinte qui ment sur la réponse**&nbsp;: le faux vert, qui collait «&nbsp;Bravo&nbsp;!&nbsp;» sur une mauvaise réponse, et la mauvaise enveloppe, qui en annonçait une comme la bonne, quittent la trappe. Il en reste huit.",
      },
      {
        kind: "ajout",
        text: "**Les personnes entrées par le code se retrouvent au milieu des bots**&nbsp;: un cadre bleu et leur nom dans les colonnes, un halo bleu et leur nom au-dessus de leur boule dans la trappe, comme sa propre figure a son or et «&nbsp;toi&nbsp;», et leur ligne teintée au classement.",
      },
      {
        kind: "ajout",
        text: "**La royale se joue au clavier**&nbsp;: les flèches déplacent le curseur comme la croix de la manette, Entrée répond, Retour revient en arrière.",
      },
      {
        kind: "changement",
        text: "**Toutes les figures de la royale bougent**&nbsp;: au salon, dans les colonnes, éliminées comprises, dans la trappe et au classement.",
      },
      {
        kind: "changement",
        text: "**Les Playoffs du Multijoueur partent sur toutes les matières**&nbsp;: c’est désormais le premier choix et le défaut. «&nbsp;Une au hasard&nbsp;» tire une seule matière par manche, et le choix manche par manche dit «&nbsp;Une matière au hasard&nbsp;» plutôt qu’«&nbsp;Aléatoire&nbsp;», qui se confondait avec «&nbsp;Toutes les matières&nbsp;».",
      },
    ],
  },
  {
    version: "0.61.18",
    date: "2026-10-19",
    heure: "17:55",
    pousseur: "Pierre",
    title: "Le lot 60 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**Les 43 dernières questions de culture générale passent en vérifiées, le lot 60, chacune avec deux sources&nbsp;: toute la file est vérifiée.** Sept portaient une erreur de fond&nbsp;: les boîtes de soupe Campbell de Warhol y étaient sérigraphiées, quand les toiles de 1962 sont peintes à la main&nbsp;; P Studio y était une filiale d’Atlus, quand c’est une équipe interne&nbsp;; et l’astuce de Gagarine y faisait attendre les Américains un an, quand Alan Shepard vole moins d’un mois plus tard. Sept questions changent de sujet, du plasma au condensat de Bose-Einstein, de la vitamine D à la vitamine K, de «&nbsp;Don Quichotte&nbsp;» à la captivité de Cervantès à Alger. Les astuces restent des crochets&nbsp;: «&nbsp;Le X romain vaut 10&nbsp;: la Series X sort le 10 novembre 2020&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 60 dans Debug › Corpus**, où son filtre retrouve les 43 questions&nbsp;; huit y portent une marque, sept «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Cinq doutes des lots 22, 32, 36, 55 et 57 se lèvent, la question qui les causait étant déplacée ou reformulée. Trois questions déjà vérifiées, des lots 8 et 21, ont une note retouchée.",
      },
    ],
  },
  {
    version: "0.61.17",
    date: "2026-10-19",
    heure: "17:55",
    pousseur: "Pierre",
    title: "Le lot 59 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 59, chacune avec deux sources.** Sept portaient une erreur de fond&nbsp;: les bajoues de Brando dans «&nbsp;Le Parrain&nbsp;» y venaient de coton, quand c’est une prothèse dentaire&nbsp;; le détroit de Malacca y voyait passer des dizaines de milliers de navires par jour, quand c’est par an&nbsp;; Tolkien y avait achevé ses langues elfiques, qu’il n’a jamais terminées&nbsp;; et Benedict Anderson y était un politologue américain, quand il est historien irlandais. Six questions changent de sujet, de Napoléon à Pie VII, des isotopes aux isobares, de la loi de Hubble à l’atome primitif de Lemaître. Les astuces restent des crochets&nbsp;: «&nbsp;Les silhouettes de GiacoMETTI, maigres comme des alluMETTES&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 59 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent une marque, sept «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Six doutes des lots 22, 37, 44, 47, 48 et 52 se lèvent, la question qui les causait étant déplacée ou reformulée, et ceux de la n° 1 du lot 42, de la n° 2 du lot 43 et de la n° 35 du lot 55 se resserrent. Sept questions déjà vérifiées, des lots 6 à 45, ont une note ou une explication retouchée.",
      },
    ],
  },
  {
    version: "0.61.16",
    date: "2026-10-19",
    heure: "17:54",
    pousseur: "Pierre",
    title: "Le lot 58 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 58, chacune avec deux sources.** Onze portaient une erreur de fond&nbsp;: le cloisonnisme y était «&nbsp;développé par Gauguin&nbsp;», quand il vient d’Anquetin et de Bernard&nbsp;; le foie y stockait la bile, quand c’est la vésicule qui en garde une part&nbsp;; Charles Tilly y signait un livre qui n’existe pas&nbsp;; et l’astuce de la Xbox y tirait son X de Windows, quand il vient de DirectX. Trois questions changent de sujet, de Gabe Newell à son surnom, de Pigou à l’effet qui porte son nom, des Ménines au portrait d’Innocent X. Les astuces restent des crochets&nbsp;: «&nbsp;Hannah aRENDt a RENDu compte du procès Eichmann&nbsp;: le verbe se lit dans son nom&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 58 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; six y portent une marque, cinq «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Cinq doutes des lots 21, 41, 43, 45 et 46 se lèvent, la question qui les causait étant déplacée ou reformulée, et ceux de la n° 8 du lot 46 et de la n° 34 du lot 54 se resserrent. Quatorze questions déjà vérifiées, du lot 1 au lot 45, ont une note ou une explication retouchée.",
      },
    ],
  },
  {
    version: "0.61.15",
    date: "2026-10-19",
    heure: "15:30",
    pousseur: "Pierre",
    title: "Un parcours de l’Entraînement qui ne bloque plus les poussées",
    entries: [
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le parcours «&nbsp;une séance n’est lisible que par qui la joue&nbsp;» ne fait plus refuser de poussée en Firefox.** Il attendait l’événement `load` de pages que Firefox tarde parfois à fermer&nbsp;: `waitForURL` attend lui aussi le `load` du document en cours, même quand l’adresse change sans le quitter, et l’ouverture de la séance par un second compte attendait le sien. Deux poussées refusées, le 18 et le 19 octobre, une fois sur neuf environ. Sur les pages ouvertes sans attendre `load`, les parcours attendent désormais l’adresse par `attendreAdresse`, qui n’attend que le document&nbsp;; celui de la pause en profite. Vérifié en retenant `load` exprès&nbsp;: l’ancienne attente expire, la nouvelle passe aussitôt, en Firefox comme en Chromium.",
      },
    ],
  },
  {
    version: "0.61.14",
    date: "2026-10-19",
    heure: "13:44",
    pousseur: "Pierre",
    title: "Le lot 57 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 57, chacune avec deux sources.** Treize portaient une erreur de fond&nbsp;: Antonio Casilli y était un sociologue français, quand il est italien&nbsp;; le Web y était inventé en 1991, quand le CERN date l’invention de 1989&nbsp;; les îles Féroé y étaient «&nbsp;bien plus vastes que le Danemark&nbsp;», qui les dépasse une trentaine de fois&nbsp;; et un piège, «&nbsp;la Fédération internationale du sport&nbsp;», n’existait pas. Trois questions en double changent de sujet, de l’Etna au Stromboli, de FromSoftware à Sekiro. Les astuces restent des crochets&nbsp;: «&nbsp;Harry Haller, héros du Loup des steppes, porte les initiales de son auteur&nbsp;: H. H., Hermann Hesse&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 57 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent une marque, quatre «&nbsp;pas sûre&nbsp;» et quatre «&nbsp;datée&nbsp;», avec leur motif. Quatre doutes des lots 18, 34 et 52 se lèvent, la question qui les causait étant déplacée ou reformulée, et ceux de la n° 50 du lot 36 et de la n° 9 du lot 47 se resserrent. Une question déjà vérifiée, au lot 21, a une note retouchée.",
      },
    ],
  },
  {
    version: "0.61.13",
    date: "2026-10-19",
    heure: "13:44",
    pousseur: "Pierre",
    title: "Le lot 56 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 56, chacune avec deux sources.** Treize portaient une erreur de fond&nbsp;: «&nbsp;Les Triplettes de Belleville&nbsp;» y étaient un film «&nbsp;en volume&nbsp;», quand il est dessiné à la main&nbsp;; la pasteurisation y gardait intact le goût du vin, quand l’Institut Pasteur écrit qu’elle peut l’altérer&nbsp;; Malevitch y était «&nbsp;d’origine ukrainienne&nbsp;», quand il est né à Kiev de parents polonais&nbsp;; et les records de Gretzky y restaient «&nbsp;jamais rattrapés&nbsp;», quand Ovetchkine lui a pris celui des buts en 2025. Quatre questions changent de sujet, du neutron au muon, de la Grande Dépression au New Deal. Les astuces restent des crochets&nbsp;: «&nbsp;BRAN veut dire «&nbsp;corbeau&nbsp;»&nbsp;: comme les corbeaux de la Tour de Londres, sa tête enterrée veille sur l’île&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 56 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; neuf y portent une marque, quatre «&nbsp;pas sûre&nbsp;» et cinq «&nbsp;datée&nbsp;», avec leur motif. Trois doutes des lots 39, 53 et 54 se lèvent, la question qui les causait étant déplacée, et ceux de la n° 18 du lot 53, de la n° 36 du lot 41 et de la n° 48 du lot 55 se resserrent.",
      },
    ],
  },
  {
    version: "0.61.12",
    date: "2026-10-18",
    heure: "21:26",
    pousseur: "Pierre",
    title: "Le lot 55 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 55, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: James Watson y était britannique, quand il est américain&nbsp;; Peano y formulait en 1889 «&nbsp;cinq axiomes&nbsp;», quand son système en comptait neuf&nbsp;; Rockstar Games y était «&nbsp;à l’origine&nbsp;» de Grand Theft Auto, dont le premier jeu l’a précédé&nbsp;; et quatre astuces apprenaient faux, dont Galilée, «&nbsp;le premier&nbsp;» à tourner une lunette vers le ciel, quand Thomas Harriot l’avait fait avant lui. Six questions en double changent de sujet, de la Palme d’or à Chopard, qui la fabrique, de l’expérience de Stanford à la Troisième Vague. Les astuces restent des crochets&nbsp;: «&nbsp;ASTANA veut dire «&nbsp;la capitale&nbsp;»&nbsp;: son nom dit ce qu’elle est devenue en 1998&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 55 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; onze y portent une marque, dix «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Cinq doutes des lots 37, 39, 47, 48 et 51 se lèvent, la question qui les causait étant déplacée ou reformulée, et ceux de la n° 18 du lot 29 et de la n° 2 du lot 40 se resserrent. Quatre questions déjà vérifiées, aux lots 25, 31, 37 et 41, ont une note ou une explication retouchée.",
      },
    ],
  },
  {
    version: "0.61.11",
    date: "2026-10-18",
    heure: "21:25",
    pousseur: "Pierre",
    title: "Le lot 54 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 54, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: Pierre Richard y jouait «&nbsp;Bernard&nbsp;» dans «&nbsp;Les Compères&nbsp;», quand son personnage s’appelle François Pignon&nbsp;; Karelin n’y avait «&nbsp;perdu que deux combats en treize ans&nbsp;», quand sa seule défaite internationale est venue au bout de ces treize ans&nbsp;; le Mékong y «&nbsp;traversait&nbsp;» la Birmanie et la Thaïlande, dont il trace la frontière&nbsp;; Nietzsche y publiait «&nbsp;La Naissance de la tragédie&nbsp;» à 28 ans, pour 27. Sept questions en double changent de sujet, du nombre d’Avogadro à la constante de Faraday, du romantisme à la bataille d’Hernani. Les astuces restent des crochets&nbsp;: «&nbsp;RedGRAVE a GRAVÉ son nom sur cinq Jeux olympiques de suite&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 54 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; dix y portent une marque, neuf «&nbsp;pas sûre&nbsp;» et deux «&nbsp;datée&nbsp;», dont une les deux, avec leur motif. Cinq doutes des lots 19, 31, 33, 37 et 48 se lèvent, la question qui les causait étant déplacée ou reformulée, et ceux de la n° 36 du lot 17 et de la n° 26 du lot 23 se resserrent. Deux questions déjà vérifiées, aux lots 23 et 28, ne nomment plus Yggdrasil.",
      },
    ],
  },
  {
    version: "0.61.10",
    date: "2026-10-18",
    heure: "17:26",
    pousseur: "Pierre",
    title: "Le lot 53 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 53, chacune avec deux sources.** Neuf portaient une erreur de fond&nbsp;: l’énoncé de Journey commençait par un brouillon resté en place&nbsp;; Nash y recevait son Nobel pour «&nbsp;l’équilibre général&nbsp;», qui est une autre théorie&nbsp;; Nadal y comptait dix-huit Roland-Garros disputés, pour dix-neuf&nbsp;; et quatre astuces apprenaient faux, dont celle du Kazakhstan, d’où il faudrait «&nbsp;traverser plusieurs pays&nbsp;» pour atteindre la mer&nbsp;: c’est le double enclavement de l’Ouzbékistan, un des pièges. Cinq questions en double changent de sujet, de Waterloo à Austerlitz, du biais de disponibilité à l’effet de cadrage. Les astuces restent des crochets&nbsp;: «&nbsp;Même tableau, autre CADRE&nbsp;: c’est l’effet de CADRAGE&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 53 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent une marque «&nbsp;pas sûre&nbsp;», avec leur motif. Quatre doutes des lots 14, 25, 34 et 35 se lèvent, la question qui les causait étant déplacée, et ceux de la n° 37 du lot 21 et de la n° 8 du lot 38 se resserrent. Deux questions déjà vérifiées, aux lots 10 et 18, ont une note retouchée.",
      },
    ],
  },
  {
    version: "0.61.9",
    date: "2026-10-18",
    heure: "17:26",
    pousseur: "Pierre",
    title: "Le lot 52 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 52, chacune avec deux sources.** Seize portaient une erreur de fond&nbsp;: «&nbsp;Tenir la mélodie&nbsp;», la réponse d’une question de musique, n’est un terme nulle part&nbsp;; «&nbsp;Avatar&nbsp;» y restait le plus grand succès du box-office, quand «&nbsp;Avengers: Endgame&nbsp;» l’a repris début octobre&nbsp;; la Grèce y avait le plus long littoral d’Europe, qui est celui de la Norvège&nbsp;; Yalta y «&nbsp;organisait le partage de l’Europe&nbsp;», une légende&nbsp;; et quatre astuces apprenaient faux, dont Saturne «&nbsp;fils&nbsp;» de Jupiter, qui est son père. Sept questions changent de sujet, de la vitamine C de Pauling à «&nbsp;Quake&nbsp;» pour id Software. Les astuces restent des crochets&nbsp;: «&nbsp;PHELPS a autant de médailles olympiques qu’un février ordinaire a de jours&nbsp;: 28&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 52 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; treize y portent une marque, neuf «&nbsp;pas sûre&nbsp;» et quatre «&nbsp;datée&nbsp;», avec leur motif. Trois doutes des lots 18, 32 et 34 se lèvent, la question qui les causait étant reprise, et ceux de la n° 13 du lot 20, de la n° 13 du lot 28, de la n° 50 du lot 47 et de la n° 24 du lot 51 se resserrent. La question sur Dada, au lot 13, est retouchée.",
      },
    ],
  },
  {
    version: "0.61.8",
    date: "2026-10-15",
    heure: "16:34",
    pousseur: "Pierre",
    title: "Le lot 51 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 51, chacune avec deux sources.** Neuf portaient une erreur de fond&nbsp;: Engels y coécrivait «&nbsp;Le Capital&nbsp;», dont Marx est seul auteur&nbsp;; Lance Armstrong y perdait «&nbsp;tous ses titres&nbsp;», quand son titre mondial de 1993 demeure&nbsp;; «&nbsp;Le Joueur d’échecs&nbsp;» y devenait un roman posthume de 1943, quand c’est une nouvelle parue en décembre 1942&nbsp;; et deux astuces apprenaient faux, dont une qui faisait venir Indiana Jones après Lara Croft. Trois questions en double changent de sujet&nbsp;: la bataille de Castillon, la liaison ionique, la paresse sociale. Les astuces restent des crochets&nbsp;: «&nbsp;Plus on est de fous, moins on tire&nbsp;: c’est la PARESSE sociale&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 51 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; quatre y portent une marque «&nbsp;pas sûre&nbsp;», avec leur motif. Le doute de la n° 19 du lot 31 se lève, la question qui le causait étant réécrite, et ceux de la n° 44 du lot 17 et de la n° 8 du lot 48 se resserrent. Deux questions déjà vérifiées sont retouchées&nbsp;: la chute de Constantinople et le siège d’Orléans.",
      },
    ],
  },
  {
    version: "0.61.7",
    date: "2026-10-15",
    heure: "16:34",
    pousseur: "Pierre",
    title: "Le lot 50 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 50, chacune avec deux sources.** Seize portaient une erreur de fond&nbsp;: «&nbsp;la guerre de Bloodbath&nbsp;», piège d’EVE Online, n’a jamais existé, pas plus que les trois fratries proposées pour avoir fondé Studio MDHR&nbsp;; la Finlande y comptait «&nbsp;le plus grand nombre de lacs&nbsp;», quand la Norvège et la Suède en recensent davantage&nbsp;; Djokovic y avait «&nbsp;dépassé&nbsp;» les 24 titres de Margaret Court, qu’il n’a qu’égalés&nbsp;; Colbert y fondait une manufacture «&nbsp;de Saint-Gobain&nbsp;», qui ne s’y établit qu’en 1693&nbsp;; et deux astuces apprenaient faux. Sept questions en double changent de sujet, du canon au principe de Fermat en optique. Les astuces restent des crochets&nbsp;: «&nbsp;«&nbsp;Frère Jacques&nbsp;» se chante en CANON&nbsp;: chaque voix part à son tour&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 50 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent une marque, sept «&nbsp;pas sûre&nbsp;» et deux «&nbsp;datée&nbsp;», dont une les deux, avec leur motif. Deux doutes des lots 26 et 45 se lèvent, la question qui les causait étant déplacée, et ceux de la n° 10 du lot 39 et de la n° 2 du lot 40 se resserrent. La question sur Outer Wilds, au lot 2, est retouchée.",
      },
    ],
  },
  {
    version: "0.61.6",
    date: "2026-10-15",
    heure: "14:49",
    pousseur: "Pierre",
    title: "Le lot 49 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 49, chacune avec deux sources.** Dix-neuf portaient une erreur de fond&nbsp;: «&nbsp;L’agora circulaire&nbsp;», piège, n’existait pas&nbsp;; Bogolioubov y passait pour lauréat du Nobel&nbsp;; la mer Morte y restait à −430 m, quand elle était à −441 m en juillet 2026&nbsp;; un égaliseur à phase linéaire y «&nbsp;corrigeait&nbsp;» un déphasage qu’il ne crée pas&nbsp;; et six astuces apprenaient faux. Deux questions en double changent de sujet&nbsp;: Frederick Banting pour l’insuline, le Suriname pour la Russie. Les astuces restent des crochets&nbsp;: «&nbsp;Le symbole Ω a été choisi parce qu’OMéga sonne comme OHM&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 49 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; cinq y portent une marque, trois «&nbsp;pas sûre&nbsp;» et deux «&nbsp;datée&nbsp;», avec leur motif. Trois doutes des lots 36 et 39 se lèvent, la question qui les causait étant réécrite, et la question sur Michel Foucault, au lot 1, est retouchée.",
      },
    ],
  },
  {
    version: "0.61.5",
    date: "2026-10-15",
    heure: "14:48",
    pousseur: "Pierre",
    title: "Le lot 48 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 48, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: «&nbsp;les frères Gaumont&nbsp;», piège, n’ont jamais existé&nbsp;; la fosse des Tonga y plongeait à 10 882 m, quand les mesures de 2019 la ramènent près de 10 800&nbsp;; le Débarquement y ouvrait «&nbsp;la libération de la France&nbsp;», quand la Corse l’était dès 1943&nbsp;; Mayweather y avait «&nbsp;achevé sa carrière&nbsp;», quand il a annoncé son retour&nbsp;; et quatre astuces apprenaient faux. Sept questions en double changent de sujet, de la carboxyhémoglobine à l’origine macédonienne de la dynastie de Cléopâtre. Les astuces restent des crochets&nbsp;: «&nbsp;Dans SaLOVEy, on lit LOVE&nbsp;: l’émotion est inscrite dans son nom&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 48 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; douze y portent une marque, dix «&nbsp;pas sûre&nbsp;» et deux «&nbsp;datée&nbsp;», avec leur motif. Six doutes des lots 17, 21, 32, 34, 38 et 47 se lèvent, la question qui les causait étant réécrite ou déplacée, et celui de la n° 28 du lot 41 se resserre. Deux questions déjà vérifiées sont retouchées&nbsp;: l’équation d’Arrhenius et l’Ojos del Salado.",
      },
    ],
  },
  {
    version: "0.61.4",
    date: "2026-10-15",
    heure: "12:52",
    pousseur: "Pierre",
    title: "Le lot 47 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 47, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: Lucain y était historien, quand il est poète&nbsp;; le Machu Picchu y restait inconnu des conquistadors jusqu’en 1911&nbsp;; «&nbsp;La bataille de Tours&nbsp;», piège, était la bataille de Poitiers sous un autre nom&nbsp;; Kaliningrad y était séparée de la Russie par la Pologne&nbsp;; et une astuce n’avait pas de sens. Cinq questions en double changent de sujet&nbsp;: le «&nbsp;Traité élémentaire de chimie&nbsp;», le pot catalytique, l’Oscar de Robert Downey Jr., la bataille de Gettysburg, Ken Kutaragi. Les astuces restent des crochets&nbsp;: «&nbsp;Louis XV monte sur le trône en 17-QUINZE&nbsp;: son numéro est dans la date&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 47 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; neuf y portent une marque, huit «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Trois doutes des lots 16 et 32 se lèvent, la question qui les causait étant réécrite ou déplacée, et trois autres, des lots 37, 44 et 45, se resserrent.",
      },
    ],
  },
  {
    version: "0.61.3",
    date: "2026-10-15",
    heure: "12:52",
    pousseur: "Pierre",
    title: "Le lot 46 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 46, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: Maryam Mirzakhani y restait la seule femme médaillée Fields, quand Maryna Viazovska l’a été en 2022 et Hong Wang en 2026&nbsp;; Piero Sraffa y devenait «&nbsp;italo-britannique&nbsp;», et Cambridge (Massachusetts) une université&nbsp;; la typologie des croyances de Raymond Boudon y était mal définie&nbsp;; et deux astuces apprenaient faux. Deux questions en double changent de sujet&nbsp;: la bataille du pont Milvius, la théorie de la comparaison sociale. Les astuces restent des crochets&nbsp;: «&nbsp;Comme le cheval de TROIE, le traité de TROYES fait entrer l’ennemi anglais dans la place&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 46 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; quatre y portent une marque, trois «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Deux doutes des lots 22 et 32 se lèvent, la question qui les causait étant réécrite, et celui de la n° 47 du lot 42 se resserre.",
      },
    ],
  },
  {
    version: "0.61.2",
    date: "2026-10-15",
    heure: "10:48",
    pousseur: "Pierre",
    title: "Le lot 45 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 45, chacune avec deux sources.** Douze portaient une erreur de fond&nbsp;: «&nbsp;Corrado Rossi&nbsp;», un piège, n’a jamais existé&nbsp;; le maximum de densité de l’eau à 4&nbsp;°C y expliquait que la glace flotte, quand il explique que les lacs gèlent par la surface&nbsp;; la Game Developers Conference a changé de nom en 2026&nbsp;; deux énoncés donnaient leur propre réponse&nbsp;; et une astuce apprenait faux. Trois questions en double changent de sujet&nbsp;: Poudlard, Yersinia pestis, le traité de Saint-Germain-en-Laye&nbsp;; et la structure du sel perd le «&nbsp;(NaCl)&nbsp;» qui soufflait une réponse du lot. Les astuces restent des crochets&nbsp;: «&nbsp;Pour fuir la Terre en urgence, compose le 112&nbsp;: 11,2&nbsp;km/s&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 45 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; onze y portent une marque, six «&nbsp;pas sûre&nbsp;» et cinq «&nbsp;datée&nbsp;», avec leur motif. Quatre doutes des lots 16 à 30 se lèvent, la question qui les causait étant réécrite.",
      },
    ],
  },
  {
    version: "0.61.1",
    date: "2026-10-15",
    heure: "10:48",
    pousseur: "Pierre",
    title: "Le lot 44 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 44, chacune avec deux sources.** Sept portaient une erreur de fond&nbsp;: le lac Tchad y perdait 90&nbsp;% de sa surface «&nbsp;par le changement climatique&nbsp;», quand ce sont les sécheresses des années 1970 et 1980&nbsp;; Chostakovitch y commençait sa Septième «&nbsp;durant le siège&nbsp;» de Leningrad, quand il l’écrivait depuis juillet 1941&nbsp;; le supplice de Prométhée y était éternel, quand Héraclès le délivre&nbsp;; et deux astuces apprenaient faux. Trois questions en double changent de sujet&nbsp;: Pachacutec, le Musée national d’Oslo, Santiago Bernabéu&nbsp;; et quatre questions déjà vérifiées perdent le mot qui soufflait une réponse du lot. Les astuces restent des crochets&nbsp;: «&nbsp;En thaï, BANG désigne un village au bord de l’eau&nbsp;: BANGkok, la Venise de l’Orient&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 44 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; cinq y portent une marque, quatre «&nbsp;pas sûre&nbsp;» et une «&nbsp;datée&nbsp;», avec leur motif. Deux doutes des lots 24 et 42 se lèvent, la question qui les causait étant réécrite.",
      },
    ],
  },
  {
    version: "0.61.0",
    date: "2026-10-14",
    heure: "16:55",
    pousseur: "Tony",
    title: "Les emojis de Firefox",
    entries: [
      {
        kind: "changement",
        text: "**Les emojis du jeu sont ceux de Firefox OS**, dessinés par Mozilla, au lieu de ceux du système&nbsp;: un même emoji a maintenant la même tête sous Windows, sur Mac et sous Linux. Ceux qui n’existent pas dans cette collection changent pour un voisin — les bots passent de 🤖 à 👾, «&nbsp;Pas trop&nbsp;» et «&nbsp;Moyen&nbsp;» prennent 😕 et 😐, le podium 🏆 🏅 🎖️. La licence est citée dans À propos.",
      },
      {
        kind: "changement",
        text: "**Un halo de lumière autour de ta figure**, à la place du projecteur&nbsp;: une lumière dorée respire derrière elle et un contour épouse sa silhouette sur le terrain, et tout s’éteint si elle tombe. Le cercle doré des manettes disparaît aussi&nbsp;: elles se reconnaissent à leurs sauts de case en case.",
      },
      {
        kind: "changement",
        text: "**Plus aucun écran jaune en royale**&nbsp;: après le volet vers la trappe, celui vers la question suivante part aussi, et l’écran change d’un coup. **Plus de compteur** dans les cases de la trappe&nbsp;: la foule se voit, elle ne se compte plus.",
      },
      {
        kind: "changement",
        text: "**La narration parle d’une seule voix**&nbsp;: «&nbsp;Et la bonne réponse est…&nbsp;», «&nbsp;Clac&nbsp;!&nbsp;», les étiquettes des feintes et le ruban du bilan prennent la police du titre du jeu, l’or et le violet de ton Apparence, et le même contour d’encre. **L’orateur s’anime** en disant le mot de la fin&nbsp;: il se gonfle et se tasse au rythme des mots et se balance, sans sauter.",
      },
      {
        kind: "ajout",
        text: "**«&nbsp;Tchao les losers&nbsp;!&nbsp;»**&nbsp;: quand une trappe emporte plusieurs figures, la bonne case les chambre — «&nbsp;Bon débarras&nbsp;!&nbsp;», «&nbsp;Hop, tous à la trappe&nbsp;!&nbsp;».",
      },
      {
        kind: "correctif",
        text: "**Qui n’a pas répondu ne perd plus sa vie avant la bonne réponse**&nbsp;: il reste dans sa case, et c’est quand la bonne réponse s’allume qu’il est aspiré vers le haut, retombe du ciel et perd sa vie au choc. Il la perdait dès le début de la trappe, avant que rien ne soit dit.",
      },
    ],
  },
  {
    version: "0.60.1",
    date: "2026-10-14",
    heure: "15:03",
    pousseur: "Tony",
    title: "Un projecteur sur ta figure",
    entries: [
      {
        kind: "changement",
        text: "**Un projecteur sur ta figure**, à la place du cercle blanc&nbsp;: un faisceau chaud la suit sur le terrain, avec une flaque de lumière à ses pieds, et s’éteint si elle tombe. Le cercle doré des manettes disparaît aussi&nbsp;: elles se reconnaissent à leurs sauts de case en case.",
      },
      {
        kind: "changement",
        text: "**Les trappes se referment** quand les figures regagnent leurs colonnes, prêtes pour la question suivante.",
      },
    ],
  },
  {
    version: "0.60.0",
    date: "2026-10-14",
    heure: "18:42",
    pousseur: "Pierre",
    title: "Éliminée, une figure garde sa case",
    entries: [
      {
        kind: "changement",
        text: "**En Battle Royale, une personne éliminée garde sa case.** Elle reste à sa place dans les colonnes, grise, ses accessoires abîmés — la coiffe de travers et fêlée, les verres fendus, le nœud qui penche —, et sans cicatrice&nbsp;: c’est encore sa figure. La bande «&nbsp;Sorties&nbsp;» ne porte plus que qui a quitté la partie, et la taille des tuiles suit qui est à table.",
      },
      {
        kind: "changement",
        text: "**Le mot de la fin se lit.** «&nbsp;Le savais-tu&nbsp;?&nbsp;» et l’astuce restent deux fois plus longtemps à l’écran, 8 et 6,4&nbsp;secondes&nbsp;; l’information tient en deux ou trois lignes, ses mots importants en gras. Une question de royale dure donc un peu plus de sept secondes de plus.",
      },
      {
        kind: "changement",
        text: "**Plus de volet jaune entre la question et la trappe**&nbsp;: la question reste figée jusqu’à la bonne réponse, et la trappe part aussitôt. Le volet vers la question suivante, lui, reste.",
      },
    ],
  },
  {
    version: "0.59.0",
    date: "2026-10-14",
    heure: "14:45",
    pousseur: "Tony",
    title: "La trappe retombe du ciel",
    entries: [
      {
        kind: "ajout",
        text: "**La retombée du ciel**&nbsp;: qui tombe par une trappe retombe aussitôt sur sa case, une ombre l’annonce, et c’est le choc qui lui prend son cœur, dans un éclat de grains au pointillé. **La vie perdue se voit en grand**&nbsp;: un gros cœur jaillit au-dessus de la case, se fend et part en grains, avec un «&nbsp;−1&nbsp;». Les cœurs des cases sont plus gros.",
      },
      {
        kind: "ajout",
        text: "**Sonnée sur sa dernière vie**&nbsp;: la figure retombe les yeux en croix, trois étoiles lui tournent autour de la tête, elle vacille, puis le gris monte et sa case passe hors jeu.",
      },
      {
        kind: "ajout",
        text: "**Les taquineries**&nbsp;: les figures se parlent pendant la trappe, d’après la question jouée — «&nbsp;Plus qu’une vie, Bip&nbsp;!&nbsp;», «&nbsp;Décide-toi&nbsp;!&nbsp;» à qui a changé d’avis trois fois, «&nbsp;Personne avec toi&nbsp;?&nbsp;», «&nbsp;Juste à temps&nbsp;!&nbsp;», puis «&nbsp;Bon voyage&nbsp;!&nbsp;» depuis la bonne case. Avant les trappes, on chambre le danger, jamais l’erreur&nbsp;; ta figure ne parle jamais à ta place.",
      },
      {
        kind: "changement",
        text: "**Une foule, plus une classe**&nbsp;: les figures s’éparpillent dans toute leur case au lieu de s’y ranger, chacune penche à sa façon et déambule, et la bousculade est plus vive. **Chacune quitte sa colonne à son rythme**, juste avant son premier geste rejoué&nbsp;: le terrain se remplit comme la question s’est jouée, les rapides d’abord.",
      },
      {
        kind: "changement",
        text: "**Les figures vivent pendant la question**, dans les colonnes de la royale comme en haut du Multijoueur&nbsp;: elles respirent, se balancent, sautillent de temps en temps, clignent et regardent ailleurs, chacune à son rythme. **Les tuiles de la royale sont carrées**, et celles de dernière vie ne clignotent plus&nbsp;: un liseré rouge, fixe.",
      },
      {
        kind: "changement",
        text: "**La trappe s’allège**&nbsp;: plus de lettres A, B, C, D devant les propositions, une trappe ouverte prend la couleur des cases en plus sombre au lieu du noir, et l’orateur du mot de la fin ne sautille plus pendant qu’il parle.",
      },
      {
        kind: "correctif",
        text: "**Qui n’a pas répondu est puni d’entrée**&nbsp;: dès le début de la trappe, il retombe du ciel sur sa case et perd sa vie au choc, puis regarde la suite depuis sa colonne. Il flottait près d’elle pendant tout le rejeu, puis tombait au milieu des trappes sans qu’on comprenne pourquoi.",
      },
    ],
  },
  {
    version: "0.58.0",
    date: "2026-10-14",
    heure: "16:30",
    pousseur: "Pierre",
    title: "Les options en pause, les réglages au salon",
    entries: [
      {
        kind: "changement",
        text: "**Le menu de pause garde la partie à l’écran.** «&nbsp;Options&nbsp;» s’ouvre dans la fenêtre même, au lieu de quitter l’écran — et donc la partie&nbsp;; Échap ou B y reviennent au menu. Le volume, déjà dans la barre, et les Nouveautés, au menu principal, en sont partis&nbsp;; «&nbsp;Quitter la partie&nbsp;» passe au rouge.",
      },
      {
        kind: "ajout",
        text: "**L’hôte retouche les réglages au salon.** «&nbsp;Modifier&nbsp;», à côté des puces, rouvre les crans de la création&nbsp;: questions et temps d’une partie rapide, temps et vies d’une royale, format, questions par manche et temps des Playoffs. Plus besoin de fermer le salon pour le recréer sous un autre code.",
      },
      {
        kind: "changement",
        text: "**Au salon, ta figure se retouche depuis ta propre place**, et non plus dans un bloc à part. «&nbsp;Quitter le salon&nbsp;» est parti&nbsp;: on part par le menu de pause ou par la barre, dont la confirmation dit déjà ce que le départ coûte. Le texte d’aide aussi, sauf en royale, où il dit la règle du mode.",
      },
      {
        kind: "changement",
        text: "**En Entraînement, «&nbsp;Arrêter là&nbsp;» devient «&nbsp;Pause&nbsp;».** La séance revient à l’Entraînement, «&nbsp;à reprendre&nbsp;»&nbsp;; le lien ouvrait un bilan «&nbsp;Séance terminée&nbsp;» qui dévoilait les réponses des questions pas encore jouées, alors que la séance restait ouverte. Le «&nbsp;Arrêter&nbsp;» de l’en-tête est parti.",
      },
      {
        kind: "ajout",
        text: "**La correction de l’Entraînement cite sa source**, comme «&nbsp;Mes erreurs&nbsp;»&nbsp;: un nom de site sur lequel appuyer, là où la coupe de l’explication l’emportait.",
      },
      {
        kind: "correctif",
        text: "**Quitter une séance ne dit plus «&nbsp;elle continue sans toi&nbsp;».** La confirmation dit qu’elle reste à reprendre, et que la question en cours comptera sans réponse. En Battle Royale, elle dit ce que partir coûte vraiment&nbsp;: la fin du classement, derrière qui a perdu toutes ses vies.",
      },
      {
        kind: "correctif",
        text: "**Le menu de pause, ouvert au salon, ne dit plus que le chrono tourne.** Rien ne tourne avant le lancement&nbsp;: il dit à l’hôte que la partie attend son lancement, et aux autres qu’elle commence quand l’hôte la lance.",
      },
    ],
  },
  {
    version: "0.57.20",
    date: "2026-10-14",
    heure: "14:00",
    pousseur: "Pierre",
    title: "Le lot 43 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 43, chacune avec deux sources.** Vingt et une portaient une erreur de fond&nbsp;: le record du monde du 400&nbsp;m haies de Karsten Warholm est tombé le 27&nbsp;août 2026, et sa question porte désormais sur le premier homme sous les 46&nbsp;secondes&nbsp;; la pièce de 20&nbsp;centimes d’euro y passait pour un heptagone, quand elle est ronde&nbsp;; «&nbsp;l’osselet temporal&nbsp;» et «&nbsp;le millénarisme mau-mau&nbsp;», deux pièges, n’existent pas&nbsp;; et cinq astuces apprenaient faux. Deux questions en double changent de sujet&nbsp;: Moctezuma II, Rangoun. Les astuces restent des crochets&nbsp;: «&nbsp;3&nbsp;404&nbsp;m, comme une erreur 404&nbsp;: le toit des Pyrénées est introuvable en France, l’Aneto est en Espagne&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 43 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Un doute du lot 21 se lève, la question qui le causait étant réécrite.",
      },
    ],
  },
  {
    version: "0.57.19",
    date: "2026-10-14",
    heure: "13:59",
    pousseur: "Pierre",
    title: "Le lot 42 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions de culture générale passent en vérifiées, le lot 42, chacune avec deux sources.** Dix-huit portaient une erreur de fond&nbsp;: la question du snowboard décrivait le monoski, l’un de ses pièges&nbsp;; le record de précocité de Max Verstappen y était «&nbsp;impossible à battre&nbsp;», quand la FIA peut de nouveau accorder la superlicence dès 17&nbsp;ans&nbsp;; les Andes y étaient la plus longue chaîne du monde, titre de la dorsale océanique&nbsp;; Persée y pétrifiait le monstre marin avec la tête de Méduse, quand il le tue à l’épée&nbsp;; et trois astuces apprenaient faux. Quatre questions en double changent de sujet&nbsp;: l’effet Veblen, la constante des gaz parfaits, l’empoisonnement de Litvinenko, Burt Lancaster dans «&nbsp;Le Guépard&nbsp;». Les astuces restent des crochets&nbsp;: «&nbsp;Tenir en équilibre sur un VÉLO, c’est l’affaire du cerVELet&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 42 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Quatre doutes des lots 32 à 41 se lèvent ou se resserrent, la question qui les causait étant réécrite.",
      },
    ],
  },
  {
    version: "0.57.18",
    date: "2026-10-14",
    heure: "12:46",
    pousseur: "Pierre",
    title: "Le lot 41 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**Les 46 dernières questions signalées par Hyphe passent en vérifiées, le lot 41, chacune avec deux sources.** Plus aucune question de culture générale n’est signalée. Pour 33, l’article cité disait le fait autrement&nbsp;; pour 12, il ne le disait pas, et un n’existait plus&nbsp;: la source a changé. Onze portaient en plus une erreur de fond&nbsp;: Glenn Seaborg y codécouvrait cinq éléments, quand il en a codécouvert dix&nbsp;; le «&nbsp;cattle complex&nbsp;» y était d’Evans-Pritchard, quand c’est le titre de la thèse de Melville Herskovits&nbsp;; Dirac y prédisait l’antimatière dès 1929, quand c’est en 1931&nbsp;; un piège, «&nbsp;Vazha Margiev&nbsp;», ne correspondait à aucun lanceur de marteau connu&nbsp;; et une astuce apprenait faux. Quatre questions en double, ou qui donnaient leur réponse, changent de sujet&nbsp;: Geiger et Marsden, la piézoélectricité du quartz, l’ampholyte, le tampon épisodique. Les astuces restent des crochets&nbsp;: «&nbsp;Imagine deux dés pendus au rétro du taxi 1729&nbsp;: deux CUBES, qu’on additionne de deux façons&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 41 dans Debug › Corpus**, où son filtre retrouve les 46 questions&nbsp;; onze y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Quatre doutes des lots 16 à 38 se lèvent ou se resserrent, la question signalée qui les causait étant corrigée.",
      },
    ],
  },
  {
    version: "0.57.17",
    date: "2026-10-14",
    heure: "12:45",
    pousseur: "Pierre",
    title: "Le lot 40 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 questions signalées par Hyphe passent en vérifiées, le lot 40, chacune avec deux sources.** La relecture automatique de Hyphe les avait signalées&nbsp;: les mots de leur réponse manquaient à l’article cité. Pour 36, l’article le disait autrement&nbsp;; pour 11, il ne le disait pas, et 3 n’existaient plus&nbsp;: la source a changé. Onze portaient en plus une erreur de fond&nbsp;: Eddington observait l’éclipse de 1919 depuis Príncipe, pas Sao Tomé&nbsp;; les deux trous noirs de 2015 pesaient 65 masses solaires, pas 62&nbsp;; «&nbsp;endotherme&nbsp;» n’est pas un synonyme d’«&nbsp;homéotherme&nbsp;»&nbsp;; le tableau de Bruxelles n’est sans doute qu’une copie de Bruegel. Cinq questions en double, ou qui en soufflaient une autre, changent de sujet&nbsp;: les Pachtounes de Barth, la loi de Dalton, le suicide fataliste, Kapitsa, les admissions de Berkeley en 1973. Les astuces restent des crochets&nbsp;: «&nbsp;«&nbsp;Dites 33&nbsp;!&nbsp;»&nbsp;: comme si le médecin qui palpe ton dos comptait tes vertèbres&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 40 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Cinq doutes des lots 14 à 39 se lèvent ou se resserrent, la question signalée qui les causait étant corrigée.",
      },
    ],
  },
  {
    version: "0.57.16",
    date: "2026-10-14",
    heure: "10:22",
    pousseur: "Pierre",
    title: "Le lot 39 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 39, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: la Namibie y donnait son nom au désert du Namib, quand c’est l’inverse&nbsp;; Bjørn Dæhlie y détenait encore le record de titres olympiques en ski de fond, que Johannes Høsflot Klæbo porte à onze depuis Milan-Cortina 2026&nbsp;; le neutron y était une particule élémentaire, quand il est fait de trois quarks&nbsp;; une citation prêtée à Myriam Revault d’Allonnes y était introuvable&nbsp;; et une astuce apprenait faux. La question de la Magna Carta, que soufflait une autre, se demande désormais par le pape qui l’annula, Innocent III. Vingt-sept énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;On dirait «&nbsp;lac À SEL&nbsp;»&nbsp;: ASSAL&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 39 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; six y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.15",
    date: "2026-10-14",
    heure: "10:19",
    pousseur: "Pierre",
    title: "Le lot 38 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 38, chacune avec deux sources.** Dix-sept portaient une erreur de fond&nbsp;: Gramsci y mourait «&nbsp;en prison&nbsp;», quand il meurt dans une clinique de Rome, sa peine purgée&nbsp;; Richard Darbois y doublait Kevin Costner, dont la voix française est Bernard Lanneau&nbsp;; le studio de Kerbal Space Program y était néo-zélandais, quand il est mexicain&nbsp;; la Game Boy y restait «&nbsp;plus de 25 ans&nbsp;» en production, quand elle s’arrête en 2003&nbsp;; et trois astuces apprenaient faux. Sept questions en double, ou qui donnaient leur réponse, changent de sujet&nbsp;: la comptabilité mentale de Thaler, Currer Bell, Thomas Jefferson, la sensible, les Ménades, Fritz Roethlisberger et Peter Wason. Trente énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;P = U × I&nbsp;: les trois lettres PUI ouvrent le mot PUIssance&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 38 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; onze y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.14",
    date: "2026-10-13",
    heure: "20:01",
    pousseur: "Pierre",
    title: "Le lot 37 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 37, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: le J y était «&nbsp;la seule lettre&nbsp;» absente du tableau périodique, quand le Q l’est aussi&nbsp;; l’Épopée de Gilgamesh y était «&nbsp;la plus ancienne œuvre littéraire connue&nbsp;», quand des textes sumériens la précèdent&nbsp;; le roi Jean y «&nbsp;signait&nbsp;» la Magna Carta, qu’il a scellée&nbsp;; le livre de Sennett y portait un titre français qu’il n’a jamais eu&nbsp;; et trois astuces apprenaient faux. Cinq questions en double ou trop proches d’une autre changent de sujet&nbsp;: Assurbanipal, Tristram, Runnymede, la maison d’Orléans et «&nbsp;Les Maîtres fous&nbsp;». Trente-quatre énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;TUESday, c’est le jour de TYR&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 37 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; neuf y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.13",
    date: "2026-10-13",
    heure: "19:48",
    pousseur: "Pierre",
    title: "Le lot 36 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 36, chacune avec deux sources.** Dix portaient une erreur de fond&nbsp;: Yves Klein y avait «&nbsp;fait breveter&nbsp;» son bleu, quand il n’en a déposé que la formule, sous enveloppe Soleau&nbsp;; les cinq étapes du design thinking y étaient celles d’IDEO, quand elles viennent de l’école de design de Stanford&nbsp;; un piège sur Andreï Makine était un roman qui n’existe pas&nbsp;; et l’antihydrogène y naissait «&nbsp;par l’expérience LEAR&nbsp;», qui est un anneau. Trois questions en double changent de sujet&nbsp;: Mendeleïev laisse la place à Lothar Meyer, le football à Didier Deschamps, la guerre du Péloponnèse à Thucydide. Vingt-sept énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;ZéNON dit NON au mouvement&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 36 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; onze y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.12",
    date: "2026-10-13",
    heure: "16:40",
    pousseur: "Pierre",
    title: "Le lot 35 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 35, chacune avec deux sources.** Onze portaient une erreur de fond&nbsp;: Dwarf Fortress y était suédois, quand il est américain&nbsp;; Austfonna y était le plus grand glacier d’Europe, quand la calotte de Nouvelle-Zemble est plus de deux fois plus étendue&nbsp;; la parodie de «&nbsp;Paméla&nbsp;» par Fielding y était «&nbsp;Tom Jones&nbsp;», quand c’est «&nbsp;Shamela&nbsp;»&nbsp;; et trois astuces apprenaient faux, comme un Concorde «&nbsp;à 680 m/s&nbsp;». Deux questions en double changent de sujet&nbsp;: le dioxyde de carbone devient le méthane, et Miyazaki se demande par son Oscar de 2024. Vingt-quatre énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Dans l’ARN, le T de la Thymine cède sa place à la lettre suivante&nbsp;: U, l’Uracile&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 35 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.11",
    date: "2026-10-13",
    heure: "16:38",
    pousseur: "Pierre",
    title: "Le lot 34 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 34, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: deux nations seulement y partageaient le record olympique du volley-ball masculin, quand les États-Unis comptent aussi trois titres&nbsp;; le Nobel n’y était «&nbsp;jamais décerné à titre posthume&nbsp;», quand Karlfeldt et Hammarskjöld l’ont reçu après leur mort&nbsp;; l’argent y conduisait le mieux la chaleur «&nbsp;de tous les éléments&nbsp;», quand le diamant fait mieux&nbsp;; Skadi y fuyait «&nbsp;le bruit des vagues&nbsp;», quand ce sont les cris des mouettes. Quatre autres laissaient deux bonnes réponses ou avaient vieilli, dont «&nbsp;Yesterday&nbsp;», qui n’est pas en AABA, et la Caspienne, qui a rétréci. Une question en double change de sujet&nbsp;: La Divine Comédie se demande désormais par ses 100 chants. Vingt énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Loi de buveurs&nbsp;: elle porte le nom de BEER, «&nbsp;bière&nbsp;» en anglais&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 34 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. La question vérifiée sur Elvis Presley (lot 33) ne nomme plus le rock and roll, réponse d’une question du lot.",
      },
    ],
  },
  {
    version: "0.57.10",
    date: "2026-10-13",
    heure: "15:30",
    pousseur: "Pierre",
    title: "Le lot 33 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 33, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: Maria Callas y était «&nbsp;grecque d’origine américaine&nbsp;», quand elle est née à New York de parents grecs&nbsp;; Guillermo del Toro y était américain, quand il est mexicain&nbsp;; le Nouveau réalisme y comptait César et Niki de Saint Phalle parmi les signataires de 1960, quand ni l’un ni l’autre n’a signé&nbsp;; Nanook y chassait à l’arc, quand le film le montre au harpon. Quatre autres laissaient deux bonnes réponses ou dataient&nbsp;: un piège des reptiles désignait le même groupe, le Caucase sépare lui aussi l’Europe de l’Asie, et le pentathlon moderne a perdu l’équitation en 2025. Vingt-neuf énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Les grands-parents maternels d’Al PACINO venaient de CORLEONE&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 33 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; quatre y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Deux questions déjà vérifiées ne soufflent plus de réponse&nbsp;: celle sur Mario (lot 8) ne nomme plus Donkey Kong, celle sur Blizzard (lot 12) ne cite plus StarCraft.",
      },
    ],
  },
  {
    version: "0.57.9",
    date: "2026-10-13",
    heure: "15:10",
    pousseur: "Pierre",
    title: "Le lot 32 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 32, chacune avec deux sources.** Vingt et une portaient une erreur de fond&nbsp;: Elinor Ostrom y était la «&nbsp;seule&nbsp;» femme Nobel d’économie, quand Esther Duflo et Claudia Goldin l’ont suivie&nbsp;; Freud y était psychiatre, quand il était neurologue&nbsp;; la Coupe du monde de Fortnite y distribuait 100 millions de dollars, quand elle en distribuait 30&nbsp;; le Nobel de chimie y couronnait la structure de l’ADN, qui relève de celui de médecine&nbsp;; et neuf astuces apprenaient faux, de l’«&nbsp;Eurêka&nbsp;» d’Archimède à la «&nbsp;fin du monde&nbsp;» de Doom. Trois questions changent de sujet&nbsp;: la théorie atomique de Dalton devient la loi des proportions multiples, Titanic devient Jurassic Park, le prix Nobel devient l’Académie qui le décerne. Vingt-neuf énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Deux au CUBE font 8&nbsp;: autant que les sommets d’un CUBE&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 32 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; seize y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. La question vérifiée sur Mircea Eliade (lot 10) ne cite plus «&nbsp;Le Sacré et le Profane&nbsp;», réponse d’une question du lot.",
      },
    ],
  },
  {
    version: "0.57.8",
    date: "2026-10-13",
    heure: "13:30",
    pousseur: "Pierre",
    title: "Le lot 31 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 31, chacune avec deux sources.** Dix portaient une erreur de fond&nbsp;: Grothendieck y naissait apatride, quand il l’est devenu en 1940&nbsp;; Serre y recevait la première médaille Fields, quand il en est le plus jeune lauréat&nbsp;; Simone Biles y était la gymnaste la plus décorée de l’histoire olympique, quand Larissa Latynina compte dix-huit médailles&nbsp;; le blé y avait un génome de 32 milliards de paires de bases, quand c’est celui de l’axolotl&nbsp;; un piège citait «&nbsp;Ragazzi de vie&nbsp;», un titre qui n’existe pas. Deux questions en double changent de sujet&nbsp;: la fusion nucléaire devient le fer, l’anomie de Durkheim le suicide altruiste. Le Real Madrid reste à quinze Coupes d’Europe&nbsp;: le PSG a gagné les finales 2025 et 2026. Vingt-six énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Un XV de rugby aligne 15 joueurs&nbsp;: un par Coupe d’Europe du Real Madrid&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 31 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. La question sur André Breton, désormais tirée de «&nbsp;Nadja&nbsp;», ne nomme plus le surréalisme&nbsp;: une question du lot 27 perd ainsi sa marque.",
      },
    ],
  },
  {
    version: "0.57.7",
    date: "2026-10-13",
    heure: "13:25",
    pousseur: "Pierre",
    title: "Le lot 30 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 30, chacune avec deux sources.** Onze portaient une erreur de fond&nbsp;: la loi de Raoult y datait de 1882, quand elle date de 1887&nbsp;; Michel-Ange y peignait la Sixtine allongé sur un échafaudage, quand il travaillait debout, la tête renversée&nbsp;; le traité de Tordesillas y était arbitré par le pape, quand les deux couronnes l’ont négocié seules&nbsp;; les insectes y faisaient plus des trois quarts des espèces animales, quand ils en font deux tiers. Une question en double change de sujet&nbsp;: la mole devient la candela. Vingt-cinq énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Thorgal, le héros de BD, s’appelle ÆGIRsson&nbsp;: le fils d’Ægir, le géant de la mer&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 30 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; quatre y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. La question vérifiée sur Enkidu (lot 9) ne nomme plus Gilgamesh, réponse d’une question du lot.",
      },
    ],
  },
  {
    version: "0.57.6",
    date: "2026-10-13",
    heure: "12:10",
    pousseur: "Pierre",
    title: "Le lot 29 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 29, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: le Vatican y faisait 0,49&nbsp;km², quand il en fait 0,44&nbsp;; l’Eurêka d’Archimède y saluait la poussée qui porte son nom, quand il saluait la couronne de Hiéron&nbsp;; le premier transistor y était «&nbsp;bipolaire&nbsp;», quand il était à contact ponctuel&nbsp;; Golding y recevait le Nobel pour Sa Majesté des Mouches, quand le prix couronne l’ensemble de ses romans. Deux questions en double changent de sujet&nbsp;: Louis XVI devient Marie-Antoinette, l’acide du vinaigre la fermentation acétique. Trente-deux énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;Dans la Théorie générale, le multiplicateur se note k&nbsp;: un K comme KAHN&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 29 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; cinq y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. La question vérifiée sur Thétis (lot 9) ne nomme plus Achille, réponse d’une question du lot.",
      },
    ],
  },
  {
    version: "0.57.5",
    date: "2026-10-13",
    heure: "11:55",
    pousseur: "Pierre",
    title: "Le lot 28 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 28, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: Crozier y fondait la sociologie des organisations en 1977, quatorze ans trop tard&nbsp;; Jonathan Milan y était le premier sous les quatre minutes en poursuite, quand il est le quatrième&nbsp;; L’Oiseau dans l’espace de Brâncuși y comptait vingt-huit versions, quand il en a seize&nbsp;; l’énoncé sur Ceva donnait deux fois sa réponse. Un record est tombé&nbsp;: depuis sa ressortie, Avengers: Endgame a repris à Avatar la tête du box-office mondial, début octobre 2026. Vingt-six énoncés sont réécrits. Les astuces restent des crochets&nbsp;: «&nbsp;WEDNESday, le jour d’Odin, précède THURSday, celui de Thor&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 28 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; six y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Deux questions en double changent de sujet (le mouvement contraire, Niko Tinbergen), et deux questions déjà vérifiées ne soufflent plus de réponse&nbsp;: celles sur Hel (lot 8) et sur David (lot 6) ne nomment plus Angrboda ni le Serment des Horaces.",
      },
    ],
  },
  {
    version: "0.57.4",
    date: "2026-10-12",
    heure: "16:15",
    pousseur: "Pierre",
    title: "Le lot 27 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 27, chacune avec deux sources.** Douze portaient une erreur de fond&nbsp;: Epic Games y serait né «&nbsp;Epic MegaGames&nbsp;», quand Tim Sweeney publiait d’abord sous le nom de Potomac Computer Systems&nbsp;; Ganna y prenait le record de l’heure à Campenaerts, quand il le prit à Dan Bigham&nbsp;; l’abeille y pollinisait seule un tiers des cultures&nbsp;; Marco Bellocchio y était dit mort, quand il est vivant. Deux faits avaient vieilli&nbsp;: Klose n’a plus le record de buts en Coupe du monde depuis le Mondial 2026, et Tokyo n’est plus la plus grande agglomération du monde. Trente-deux énoncés sont réécrits, dont celui qui donnait sa réponse («&nbsp;de mai 1968&nbsp;» pour Mai 68). Les astuces restent des crochets&nbsp;: «&nbsp;il y a de l’EAU dans ThorEAU&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 27 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Une question déjà vérifiée ne souffle plus de réponse&nbsp;: celle sur le Nobel des Joliot-Curie ne donne plus l’année (lot 2). La question sur la sublimation, en double, demande désormais la condensation solide.",
      },
    ],
  },
  {
    version: "0.57.3",
    date: "2026-10-12",
    heure: "12:35",
    pousseur: "Pierre",
    title: "Le lot 26 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 26, chacune avec deux sources.** Douze portaient une erreur de fond&nbsp;: John Glenn y revérifiait les calculs de Katherine Johnson, quand c’est lui qui exigea qu’elle refasse ceux de l’ordinateur&nbsp;; Anselme y était archevêque de Cantorbéry en écrivant le Proslogion, quinze ans trop tôt&nbsp;; Hermès y portait un casque, quand c’est un chapeau&nbsp;; un match de tennis s’y jouait «&nbsp;en cinq sets gagnants&nbsp;». Deux faits avaient vieilli&nbsp;: selon l’ONU, la plus grande agglomération du monde est désormais Jakarta, et la Nouvelle-Zélande ne compte plus que quatre moutons par habitant. Vingt-trois énoncés sont réécrits, dont celui qui donnait sa réponse («&nbsp;la loi des 10&nbsp;%&nbsp;»). Les astuces restent des crochets&nbsp;: «&nbsp;Duel de STONE aux Oscars 2024&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 26 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; huit y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Deux questions déjà vérifiées ne soufflent plus de réponse&nbsp;: celle sur Balor ne nomme plus Lug (lot 6), celle sur les ventes de Terraria plus son studio.",
      },
    ],
  },
  {
    version: "0.57.2",
    date: "2026-10-12",
    heure: "11:25",
    pousseur: "Pierre",
    title: "Le lot 25 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 25, chacune avec deux sources.** Onze portaient une erreur de fond&nbsp;: Atlas y était un géant, quand c’est un Titan, et l’atlas des cartes lui devait son nom, quand Mercator honorait un roi de Maurétanie&nbsp;; le lac Toba y couvrait 1&nbsp;741&nbsp;km², quand l’UNESCO en compte 1&nbsp;100&nbsp;; le langage «&nbsp;client&nbsp;» y décrivait l’affichage et le «&nbsp;serveur&nbsp;» le comportement, quand ils se distinguent par l’endroit où ils s’exécutent. Deux faits avaient vieilli&nbsp;: le plus haut pont du monde est désormais celui du canyon de Huajiang, ouvert en 2025, et «&nbsp;Des chiffres et des lettres&nbsp;» a quitté l’antenne en 2024. Vingt-quatre énoncés sont réécrits, dont trois doublons déplacés sur un autre fait (le plus petit nombre premier, les Lusiades de Vasco de Gama, les périodes bleue et rose de Picasso). Les astuces restent des crochets&nbsp;: «&nbsp;WATTEAU rime avec BATEAU&nbsp;», sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 25 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; sept y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.57.1",
    date: "2026-10-12",
    heure: "09:55",
    pousseur: "Pierre",
    title: "Le lot 24 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 24, chacune avec deux sources.** Huit portaient une erreur de fond&nbsp;: Jørn Utzon n’aurait pas été invité à l’inauguration de son Opéra de Sydney, quand les archives gardent l’invitation et son refus&nbsp;; la grippe espagnole aurait «&nbsp;suivi&nbsp;» la Grande Guerre, quand elle frappe dès 1918&nbsp;; le rocher de Sisyphe redescendait une fois au sommet, quand il retombe juste avant&nbsp;; un studio proposé pour Metroid Dread n’existait pas. Vingt-huit énoncés sont réécrits&nbsp;: certains contenaient leur propre réponse (l’esprit de sel, les quatre carrés de Lagrange), d’autres écartaient leurs pièges ou soufflaient la réponse d’une autre question. Les astuces suivent la règle du 10 octobre&nbsp;: un crochet pour s’en souvenir (MAIman a tiré le premier laser en MAI), sinon rien.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 24 dans Debug › Corpus**, où son filtre retrouve les 50 questions&nbsp;; cinq y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Le doute du lot 19 sur Schumacher et Hamilton est levé&nbsp;: la question sur Hamilton ne nomme plus Schumacher.",
      },
    ],
  },
  {
    version: "0.57.0",
    date: "2026-10-11",
    heure: "11:50",
    pousseur: "Pierre",
    title: "La trappe, comme dans la maquette",
    entries: [
      {
        kind: "ajout",
        text: "**Les feintes de l’annonce**, une question sur quatre à partir de la première, jamais deux fois la même d’affilée&nbsp;: le faux vert, la trappe qui hésite, la coupure de courant, la pub Tricky Cola, le compte qui bégaie, l’éternuement, la mauvaise enveloppe, la musique d’attente, pile ou face et le générique de fin. Chacune ajoute trois secondes à sa question.",
      },
      {
        kind: "ajout",
        text: "**La ruée**, une question sur quatre entre deux feintes&nbsp;: avant la dernière trappe, une partie de ses figures se faufile dans la bonne case — « pardon… pardon… » —, la case serre les rangs en clignotant d’or, puis le vert les renvoie dans leur trou&nbsp;: «&nbsp;Pas ta case&nbsp;!&nbsp;». Jamais ta figure.",
      },
      {
        kind: "changement",
        text: "**Les boules de la trappe sont vivantes**&nbsp;: c’est la figure de chacun, qui se bouscule dans sa case, laisse une traînée en filant, cligne des yeux et regarde ce qui se passe — la case qui s’ouvre, la bonne réponse, puis qui parle. Sur sa dernière vie, une goutte de sueur lui glisse sur la tempe. Ta boule, cerclée de blanc, porte «&nbsp;toi&nbsp;».",
      },
      {
        kind: "changement",
        text: "**Le mot de la fin se dit au milieu**&nbsp;: la personne qui a eu juste s’avance entre les propositions, l’écran s’assombrit autour d’elle, et sa bulle se tient au-dessus d’elle — «&nbsp;Le savais-tu&nbsp;?&nbsp;», puis «&nbsp;Pour s’en souvenir&nbsp;». De préférence une figure à lunettes. **Une question signalée garde son «&nbsp;Le savais-tu&nbsp;?&nbsp;» pour elle**&nbsp;: seule l’astuce se dit.",
      },
      {
        kind: "changement",
        text: "**Le reste de la maquette**&nbsp;: «&nbsp;Et la bonne réponse est…&nbsp;» dans une pilule blanche, les lettres A, B, C, D en couleur devant les propositions (à la question comme à la trappe), une case tombée reste noire avec son libellé — «&nbsp;B · Jupiter&nbsp;» —, l’en-tête dit au vert «&nbsp;33 debout · 2 sortent&nbsp;», le ruban du bilan «&nbsp;33 debout · 17 à la trappe&nbsp;» se colle avant le mot de la fin, et les tuiles de dernière vie clignotent en rouge dans les colonnes.",
      },
    ],
  },
  {
    version: "0.56.0",
    date: "2026-10-11",
    heure: "10:05",
    pousseur: "Pierre",
    title: "L’atelier des figures",
    entries: [
      {
        kind: "ajout",
        text: "**Les figures dessinées remplacent les cinquante emoji.** Chacun compose la sienne dans l’atelier&nbsp;: quatorze couleurs, huit formes, huit paires d’yeux, huit bouches, sept coiffes et sept accessoires. On l’ouvre depuis sa figure, en haut à droite de l’écran à côté du volume, depuis le salon (« Modifier ma figure », ou « Au hasard ») et depuis Options › Compte. Une option se choisit en appuyant dessus&nbsp;; à la manette, LB et RB changent de catégorie, Y tire au hasard, B annule et Start garde — au clavier, Q et E, R, Échap et Entrée.",
      },
      {
        kind: "changement",
        text: "**La figure suit le compte, d’un appareil à l’autre**, et l’on s’assoit avec elle dans chaque partie&nbsp;: plus rien à choisir au salon, plus de grille de cinquante emoji à faire défiler. La retoucher au salon l’écrit pour la partie en cours et pour les suivantes.",
      },
      {
        kind: "changement",
        text: "**Les bots tirent leur figure au hasard, sans jamais prendre la silhouette d’une personne présente** — sa couleur et sa forme, ce à quoi on se repère dans une colonne de vingt-cinq. Si quelqu’un arrive ou se rhabille sous la silhouette d’un bot, c’est le bot qui en change.",
      },
      {
        kind: "changement",
        text: "**Partout, la figure a pris la place de l’emoji**&nbsp;: les colonnes du Battle Royale, les boules de la trappe, le projecteur et le classement du Multijoueur, le cahier de classe, Options. En petit, elle est cadrée serré, le corps plus gros d’un cinquième. Les parties d’avant gardent un visage&nbsp;: chaque ancien emoji devient une figure tirée de lui, toujours la même.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **une table `figure_joueur` dans la base de jeu**, migration 0018, à appliquer en production avant de servir cette version.",
      },
    ],
  },
  {
    version: "0.55.5",
    date: "2026-10-11",
    heure: "09:40",
    pousseur: "Pierre",
    title: "Les autocollants ne cachent plus rien",
    entries: [
      {
        kind: "correctif",
        text: "**Au projecteur du Multijoueur, les autocollants se rangent en pile en haut de l’écran** quand leur carte s’en va, entre les boutons des coins. Ils restaient à l’endroit où leur carte les avait laissés, et se posaient sur l’écran suivant — le podium, l’en-tête du classement, la colonne des points. Ils restent jusqu’à ce qu’on les décolle, le dernier sur le dessus, avec leur nombre à côté.",
      },
      {
        kind: "correctif",
        text: "**Collé sur sa carte, un autocollant a désormais sa place à lui**, à côté de ce qu’elle dit&nbsp;: à droite de l’énoncé, au bout des figures d’une tuile, à côté du nom d’une vedette, dans la ligne du classement. Il couvrait le compte d’une tuile, le haut des propositions ou la ligne du dessus.",
      },
    ],
  },
  {
    version: "0.55.4",
    date: "2026-10-10",
    heure: "18:45",
    pousseur: "Pierre",
    title: "Des volets, et plus de chargement",
    entries: [
      {
        kind: "changement",
        text: "**En partie, les passages sont des volets jaunes, sans un mot dessus**&nbsp;: un volet vertical vers la bonne réponse, un volet horizontal vers la question suivante. «&nbsp;Royale&nbsp;» n’est plus écrit sur le voile, et le choix du passage — voile, rideau ou travelling — quitte les Options.",
      },
      {
        kind: "changement",
        text: "**Au Battle Royale, le passage vers la trappe est plus court**&nbsp;: chaque volet dure une seconde au lieu de 1,6, et celui d’entrée ne se ferme qu’au dernier moment, quand la trappe est prête — la question reste à l’écran pendant ce temps, au lieu d’un écran jaune. Vingt secondes entre deux questions au lieu de vingt et une.",
      },
      {
        kind: "changement",
        text: "**Le mot de la fin se dit en deux bulles, l’une après l’autre**, comme dans la maquette&nbsp;: «&nbsp;Le savais-tu&nbsp;?&nbsp;» d’abord, puis «&nbsp;Pour s’en souvenir&nbsp;» à sa place. **Le crochet de l’astuce passe en gras rose** — «&nbsp;**SATUR**ne est **SATUR**ée de lunes&nbsp;» —, là comme dans la correction de l’Entraînement et dans Mes erreurs.",
      },
      {
        kind: "changement",
        text: "**Plus d’écran «&nbsp;Chargement&nbsp;» entre les menus**&nbsp;: l’écran d’avant reste affiché jusqu’à ce que le suivant soit prêt, puis passe la main en fondu, en trois dixièmes de seconde. L’attente d’une partie qui démarre n’affiche plus de mot non plus.",
      },
      {
        kind: "changement",
        text: "**Le bouton «&nbsp;Quitter&nbsp;» disparaît de l’en-tête de la question**&nbsp;: on quitte par le bouton d’accueil en haut à gauche, ou par Échap et Start, et c’est la confirmation qui dit ce que le départ coûte.",
      },
      {
        kind: "correctif",
        text: "**Le bouton «&nbsp;Auto&nbsp;» revient à côté de «&nbsp;Question suivante&nbsp;»** dans le projecteur du Multijoueur, pour la personne qui mène&nbsp;: allumé, la question suivante part seule à la fin du projecteur. L’appareil s’en souvient.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **Debug › Corpus marque une question vérifiée à la main**, par un bouton ou dès qu’une retouche est enregistrée&nbsp;: elle passe «&nbsp;vérifiée&nbsp;», sa note dit qui l’a relue et quand, en tête de l’ancienne, et un badge «&nbsp;✋ à la main&nbsp;» la signale. Le filtre d’origine les retrouve. Comme les retouches, ça s’écrit dans la base de Hyphe et se consigne dans le journal des retouches.",
      },
    ],
  },
  {
    version: "0.55.3",
    date: "2026-10-10",
    heure: "17:13",
    pousseur: "Pierre",
    title: "Le savais-tu, puis l’astuce",
    entries: [
      {
        kind: "changement",
        text: "**À la fin de la trappe, la figure qui a eu juste dit l’explication, puis l’astuce**, comme dans la maquette&nbsp;: «&nbsp;Le savais-tu&nbsp;?&nbsp;» d’abord, puis «&nbsp;Pour s’en souvenir&nbsp;» la rejoint dans la même bulle, en doré. Elle ne disait que l’astuce, et l’explication seulement à défaut. La trappe dure trois secondes de plus pour les lire&nbsp;: vingt et une secondes entre deux questions.",
      },
      {
        kind: "changement",
        text: "**Les astuces des 1&nbsp;150 questions vérifiées ont été revues**, lots 1 à 23&nbsp;: une astuce doit faire retrouver la réponse — un son, une étymologie, un nombre, une image —, pas redire l’explication. 570 restent, ramenées à leur crochet («&nbsp;BES se cache dans béBÉS&nbsp;», «&nbsp;Pavlov, ça bave&nbsp;»)&nbsp;; 580 qui n’étaient qu’une explication sont retirées, et 321 explications reprennent le fait qu’elles portaient. En ligne depuis le 10 octobre.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **Debug › Corpus ne compte plus une question vérifiée sans astuce comme un défaut**. C’est désormais un choix, quand il n’existe pas de vraie astuce&nbsp;; le filtre reste là pour les retrouver.",
      },
    ],
  },
  {
    version: "0.55.2",
    date: "2026-10-10",
    heure: "12:39",
    pousseur: "Pierre",
    title: "Les cases de la trappe à leur taille",
    entries: [
      {
        kind: "changement",
        text: "**Au Battle Royale, les cases de la trappe retrouvent leur taille**, celle de la trappe d’avant&nbsp;: la foule s’y tient sur plusieurs rangées, et les figures sont aussi grosses qu’alors. Le reste de l’écran garde le dessin et la taille de la question.",
      },
      {
        kind: "changement",
        text: "**Le mot de la fin se dit en bas**, sous les propositions&nbsp;: la figure qui a eu juste vient s’y tenir, l’astuce sort d’elle dans une bulle, et la question reste à l’écran au-dessus.",
      },
    ],
  },
  {
    version: "0.55.1",
    date: "2026-10-10",
    heure: "11:31",
    pousseur: "Pierre",
    title: "La trappe sur l’écran de la question",
    entries: [
      {
        kind: "changement",
        text: "**Au Battle Royale, la trappe se joue désormais sur l’écran même de la question**, à sa taille et avec son dessin&nbsp;: les mêmes colonnes, la même carte, les mêmes propositions. Chacune garde sa gélule et gagne, sous son texte, le plancher où la foule se tient — c’est lui qui s’ouvre à double battant. Le chrono se rejoue avec les trajets, les cœurs se vident dans les colonnes de la question, et l’astuce se dit dans une carte sous les propositions.",
      },
      {
        kind: "changement",
        text: "**Plus de grille après la trappe**&nbsp;: elle faisait une seconde révélation. La trappe reste à l’écran jusqu’au passage vers la question suivante, et il faut dix-huit secondes entre deux questions au lieu de vingt et une.",
      },
      {
        kind: "changement",
        text: "**Le voile doré redevient le passage du Battle Royale**, et l’iris — le cercle qui se refermait sur sa figure — quitte les Options&nbsp;: un appareil qui l’avait choisi passe au voile. Le rideau et le travelling restent au choix.",
      },
    ],
  },
  {
    version: "0.55.0",
    date: "2026-10-09",
    heure: "21:21",
    pousseur: "Pierre",
    title: "La trappe du Battle Royale",
    entries: [
      {
        kind: "ajout",
        text: "**Au Battle Royale, la bonne réponse se dit maintenant par la trappe.** Chaque figure sort de sa colonne et rejoue sa sélection comme elle s’est faite&nbsp;: en courbe et en clics à la souris, en sauts de case en case à la manette, changements d’avis compris. Puis «&nbsp;Et la bonne réponse est…&nbsp;», et les trappes des mauvaises réponses s’ouvrent l’une après l’autre, deux vantaux depuis le milieu, la case la plus pleine en dernier&nbsp;: qui s’y tenait tombe, et son cœur se vide dans sa colonne. Au vert, les figures sur leur dernière vie soufflent. Enfin une personne qui a eu juste s’avance et dit l’astuce de la question, ou à défaut son information complémentaire.",
      },
      {
        kind: "changement",
        text: "La scène remplace la roulette de la bonne réponse, **et la grille d’après ne rejoue plus les chutes une par une**&nbsp;: le gradin s’ouvre déjà résolu, le cœur qu’on vient de perdre s’y brise, et il salue les survivantes. Entre deux questions, il faut maintenant vingt et une secondes quel que soit le nombre de joueurs&nbsp;: six de plus qu’avant à dix, deux de plus à cinquante.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **chaque réponse de royale garde son trajet** — les cases choisies, leur instant, et ce qui les a choisies (souris, doigt, clavier ou manette). Une colonne de plus dans la base de jeu, à migrer avant de servir.",
      },
    ],
  },
  {
    version: "0.54.24",
    date: "2026-10-08",
    heure: "17:36",
    pousseur: "Pierre",
    title: "Le lot 23 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 23, chacune avec deux sources.** Dix-neuf portaient une erreur de fond&nbsp;: les arthropodes y formaient un «&nbsp;règne&nbsp;» du vivant, quand ils sont un embranchement du règne animal&nbsp;; les plaquettes y étaient des cellules, quand ce sont des fragments de cellules&nbsp;; Nadar y «&nbsp;prêtait&nbsp;» aux impressionnistes l’atelier qu’ils lui ont loué&nbsp;; le Mont-Saint-Michel y redevenait une île à chaque marée haute, quand seules les grandes marées l’encerclent. Trente-quatre énoncés sont réécrits, parce qu’ils écartaient d’eux-mêmes leurs pièges ou soufflaient une réponse. En ligne depuis le 8 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 23 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; cinq d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Deux doutes anciens s’allègent&nbsp;: la question sur Vernon Smith ne nomme plus Daniel Kahneman (lot 18), ni celle d’Orgueil et Préjugés Jane Austen (lot 15).",
      },
    ],
  },
  {
    version: "0.54.23",
    date: "2026-10-08",
    heure: "17:21",
    pousseur: "Pierre",
    title: "Le lot 22 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 22, chacune avec deux sources.** Quinze portaient une erreur de fond&nbsp;: le baseball y était surnommé «&nbsp;roi des sports&nbsp;», quand le surnom attesté est «&nbsp;passe-temps national&nbsp;»&nbsp;; les cinquante Danaïdes y avaient toutes tué leur mari, alors qu’Hypermnestre épargna le sien&nbsp;; le théorème de Stone-Weierstrass y était faux, faute d’une hypothèse&nbsp;; Keira Knightley y devenait la doublure de Natalie Portman, dont elle jouait le leurre. Trente-cinq énoncés sont réécrits, parce qu’ils écartaient d’eux-mêmes leurs pièges, soufflaient une réponse ou se prêtaient à deux lectures&nbsp;; celui du Styx porte désormais sur le serment des dieux, la barque de Charon passant l’Achéron chez la plupart des auteurs grecs. En ligne depuis le 8 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 22 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; onze d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Les doutes qu’ouvrait le Nobel de littérature 2026, allé à Anne Carson, sont relus&nbsp;: celui de Mahfouz est levé, ceux de Patrick White et de Houellebecq sont mis à jour, et celui de God of War (lot 19) tombe avec la question du studio, reformulée.",
      },
    ],
  },
  {
    version: "0.54.22",
    date: "2026-10-08",
    heure: "12:57",
    pousseur: "Pierre",
    title: "Le lot 21 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 21, chacune avec deux sources.** Six portaient une erreur de fond&nbsp;: le badminton s’y jouait «&nbsp;avec une crosse&nbsp;» et un volant «&nbsp;appelé plumet&nbsp;»&nbsp;; un piège, le «&nbsp;triangle de Fermat&nbsp;», n’existe pas, et un autre, le «&nbsp;triangle de Tartaglia&nbsp;», est le triangle de Pascal sous son nom italien&nbsp;; une astuce traduisait Witcher par «&nbsp;chasseur de sorts&nbsp;». Frank Gehry, mort en décembre 2025, y était encore vivant. Vingt-sept questions écartaient d’elles-mêmes leurs pièges ou soufflaient une réponse&nbsp;: elles sont réécrites. En ligne depuis le 8 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 21 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; dix d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.21",
    date: "2026-10-08",
    heure: "11:04",
    pousseur: "Pierre",
    title: "Le lot 20 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 20, chacune avec deux sources.** Dix portaient une erreur de fond&nbsp;: Berne y était la «&nbsp;capitale officielle&nbsp;» de la Suisse, qui n’en désigne aucune&nbsp;; Truffaut aurait sacrifié «&nbsp;tous les films de la Nouvelle Vague&nbsp;» pour «&nbsp;Les Enfants du paradis&nbsp;», quand il parlait des siens&nbsp;; Kipchoge n’aurait «&nbsp;jamais détenu&nbsp;» le record du monde du marathon, qu’il a battu deux fois. Deux faits avaient vieilli&nbsp;: Sébastien Ogier a rejoint Loeb à neuf titres en 2025, et la collision d’Andromède avec la Voie lactée n’est plus attendue dans 4,5 milliards d’années. Vingt-six questions écartaient d’elles-mêmes leurs pièges ou soufflaient une réponse&nbsp;: elles sont réécrites. En ligne depuis le 8 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 20 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; sept d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif. Celle de la question sur Sonic, au lot 19, est levée&nbsp;: la question sur Sega ne le nomme plus.",
      },
    ],
  },
  {
    version: "0.54.20",
    date: "2026-10-07",
    heure: "18:38",
    pousseur: "Pierre",
    title: "Le lot 19 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 19, chacune avec deux sources.** Dix-huit portaient une erreur de fond&nbsp;: Heath Ledger, australien, y était un «&nbsp;acteur américain&nbsp;»&nbsp;; le Greco s’installait à Tolède «&nbsp;vers 1585&nbsp;», huit ans trop tard&nbsp;; et un piège, «&nbsp;La Chasse des rois mages&nbsp;», ne désigne aucune œuvre connue. Le détroit d’Ormuz, presque fermé depuis la guerre de février 2026, n’est plus présenté comme le passage actuel d’un quart du pétrole mondial. Vingt-cinq questions écartaient d’elles-mêmes leurs pièges ou soufflaient une réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 19 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; treize d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.19",
    date: "2026-10-07",
    heure: "18:20",
    pousseur: "Pierre",
    title: "Le lot 18 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 18, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: les «&nbsp;Pensées&nbsp;» de Marc Aurèle y étaient un «&nbsp;texte fondateur du stoïcisme&nbsp;», école née quatre siècles plus tôt&nbsp;; Emily Dickinson, une «&nbsp;romancière&nbsp;» «&nbsp;recluse toute sa vie&nbsp;»&nbsp;; et un piège, la «&nbsp;révolution de Kronstadt&nbsp;», n’existe pas sous ce nom. Vingt-cinq questions écartaient d’elles-mêmes leurs pièges ou désignaient leur réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 18 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; dix d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.18",
    date: "2026-10-07",
    heure: "16:59",
    pousseur: "Pierre",
    title: "Le lot 17 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 17, chacune avec deux sources.** Quatorze portaient une erreur de fond&nbsp;: Engels y était coauteur du «&nbsp;Capital&nbsp;», que Marx a écrit seul&nbsp;; James Cameron, un «&nbsp;réalisateur américain&nbsp;», quand il est canadien&nbsp;; et un symbole chimique proposé, «&nbsp;Fn&nbsp;», n’existe pas. Une bonne réponse ne tenait pas&nbsp;: les «&nbsp;plus de 4 milliards de dollars&nbsp;» de Genshin Impact, qu’aucune mesure ne confirme. Dix-neuf questions écartaient d’elles-mêmes leurs pièges ou désignaient leur réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 17 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; onze d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.17",
    date: "2026-10-07",
    heure: "16:45",
    pousseur: "Pierre",
    title: "Le lot 16 de questions vérifiées, à deux sources",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 16.** Quatorze portaient une erreur de fond, dont une bonne réponse&nbsp;: les notes d’un accord n’y sont pas «&nbsp;les degrés 1, 3, 5 et 7 de la gamme&nbsp;». Deux pièges n’existaient pas, une «&nbsp;Marie-Sophie Corradi&nbsp;» et un «&nbsp;paradoxe de la corbeille&nbsp;»&nbsp;; et le livre de Turnbull sur les Mbuti n’a jamais paru sous le titre «&nbsp;La Forêt sacrée&nbsp;». Vingt et une questions écartaient d’elles-mêmes leurs pièges ou désignaient leur réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "changement",
        text: "**Une question n’est plus «&nbsp;vérifiée&nbsp;» sans deux sources distinctes**, Wikipédia ne comptant que pour une, en quelque langue qu’on la lise. Faute d’une seconde, elle part «&nbsp;à trancher&nbsp;», avec la raison. Les huit questions des lots 1 à 15 qui n’en avaient qu’une en ont reçu une seconde, et restent vérifiées.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 16 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; sept d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.16",
    date: "2026-10-07",
    heure: "13:00",
    pousseur: "Pierre",
    title: "Le lot 15 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 15.** Aucune bonne réponse n’était fausse, mais quinze portaient une erreur de fond&nbsp;: le surf était décrit «&nbsp;tiré par un bateau&nbsp;», ce qui est le wakeboard, proposé en piège&nbsp;; une note faisait partager à Tversky, mort en 1996, le Nobel de Kahneman&nbsp;; et un record d’escalade de vitesse, dit tenu «&nbsp;depuis mai 2025&nbsp;», était tombé le soir même. Vingt-sept questions écartaient d’elles-mêmes leurs pièges ou désignaient leur réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 15 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; six d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.15",
    date: "2026-10-07",
    heure: "11:50",
    pousseur: "Pierre",
    title: "Le lot 14 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 14.** Aucune bonne réponse n’était fausse, mais quinze portaient une erreur de fond&nbsp;: Shiffrin a battu le record de Stenmark en mars 2023 à Åre, pas en 2025&nbsp;; Kovalevskaïa n’a pas été la première professeure d’Europe, Laura Bassi l’avait précédée à Bologne&nbsp;; et Montaigne ne critique pas le relativisme culturel, il dénonce l’ethnocentrisme. Vingt-cinq questions écartaient d’elles-mêmes leurs pièges ou désignaient leur réponse&nbsp;: elles sont réécrites. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 14 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; sept d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.14",
    date: "2026-10-07",
    heure: "10:25",
    pousseur: "Pierre",
    title: "Le lot 13 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 13.** Aucune bonne réponse n’était fausse, mais dix-huit portaient une erreur de fond&nbsp;: Dada n’a pas été lancé par Duchamp, il naît à Zurich en 1916&nbsp;; L’Aurore était dirigée par Ernest Vaughan, Clemenceau en signait les éditoriaux&nbsp;; et Böhm-Bawerk fut ministre des Finances d’Autriche, pas de tout l’Empire austro-hongrois. Seize énoncés écartaient d’eux-mêmes leurs pièges&nbsp;: ils sont réécrits. En ligne depuis le 7 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 13 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher&nbsp;; neuf d’entre elles y portent la marque «&nbsp;pas sûre&nbsp;», avec leur motif.",
      },
    ],
  },
  {
    version: "0.54.13",
    date: "2026-10-06",
    heure: "19:20",
    pousseur: "Pierre",
    title: "Le lot 12, et les questions pas sûres",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 12.** Aucune bonne réponse n’était fausse, mais quatorze portaient une erreur de fond&nbsp;: Pierre et Marie Curie ont découvert le radium et le polonium, le radium n’ayant été isolé qu’en 1910&nbsp;; Girardelli compte cinq gros globes de cristal, pas six&nbsp;; et aucun texte antique ne dit qu’Hestia ait cédé sa place à Dionysos, l’anecdote vient de Robert Graves. Neuf énoncés écartaient d’eux-mêmes leurs pièges par une nationalité&nbsp;: ils sont réécrits. En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 12 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **les questions pas sûres dans Debug › Corpus.** Ce que les lots laissent ouvert y porte désormais une marque et son motif&nbsp;: une décision «&nbsp;à trancher&nbsp;» (question refaite, doublon, pièges inventés, choix de forme) ou un fait «&nbsp;daté&nbsp;» qui vieillira (record, palmarès, compte arrêté au jour de la vérification). Un filtre les rassemble, «&nbsp;Après vérification&nbsp;»&nbsp;: 96 questions des lots 1 à 12, pour 44 décisions et 58 faits datés. Les lots suivants y ajouteront les leurs.",
      },
    ],
  },
  {
    version: "0.54.12",
    date: "2026-10-06",
    heure: "18:05",
    pousseur: "Pierre",
    title: "Le lot 11 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 11.** Neuf portaient une erreur de fond&nbsp;: Budapest est née en 1873 de la fusion de trois villes, Óbuda comprise, pas de deux&nbsp;; d’un seul tenant, la Russie compte dix fuseaux horaires, l’exclave de Kaliningrad ajoutant le onzième&nbsp;; et le jury du prix Femina compte douze femmes, non vingt-deux. Deux questions qu’on réussissait sans rien savoir sont refaites, sur Wittgenstein et sur la loi Smoot-Hawley. En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 11 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.11",
    date: "2026-10-06",
    heure: "14:50",
    pousseur: "Pierre",
    title: "Le lot 10 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 10.** Vingt portaient une erreur de fond&nbsp;: les Springboks ne sont pas les premiers à avoir conservé la Coupe du monde de rugby, la Nouvelle-Zélande l’avait fait en 2011 et 2015&nbsp;; le nylon est la première fibre entièrement synthétique, mais la bakélite l’avait précédé comme plastique&nbsp;; et Saint-Marin est un micro-État, pas une «&nbsp;micro-nation&nbsp;». En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 10 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.10",
    date: "2026-10-06",
    heure: "14:22",
    pousseur: "Pierre",
    title: "Le lot 9 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 9.** Aucune bonne réponse n’était fausse, mais 17 portaient une erreur de fond&nbsp;: dans le mythe, c’est Pélée qui est mortel, pas Thétis&nbsp;; la Bibliothèque nationale achetait les tirages d’Atget de son vivant, elle n’a rien racheté à sa mort&nbsp;; et l’Ironman n’est pas le plus long des triathlons, l’Ultraman le dépasse. Onze énoncés écartaient d’eux-mêmes leurs pièges, comme un Chomsky «&nbsp;américain&nbsp;» face à trois Européens&nbsp;: ils sont réécrits. En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 9 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.9",
    date: "2026-10-06",
    heure: "14:13",
    pousseur: "Pierre",
    title: "Le lot 8 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 8.** Une bonne réponse était fausse&nbsp;: Humphry Davy a isolé le sodium et le potassium tous deux en 1807, pas «&nbsp;en 1807 et 1808&nbsp;». Seize autres portaient une erreur de fond ou un fait périmé&nbsp;: le capitaine des Bleus en 1998 était Didier Deschamps, pas Zinédine Zidane&nbsp;; Périclès n’était pas philosophe&nbsp;; et Van Gogh a vendu de son vivant une poignée d’œuvres, pas un seul tableau. En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 8 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.8",
    date: "2026-10-06",
    heure: "12:42",
    pousseur: "Pierre",
    title: "Le lot 7 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 7.** Aucune bonne réponse n’était fausse, mais 17 portaient une erreur de fond&nbsp;: «&nbsp;Les Quatre Cents Coups&nbsp;» n’ont pas ouvert le Festival de Cannes 1959, ils y concouraient&nbsp;; le rachat de Zynga valait 12,7 milliards de dollars à l’annonce, pas à la clôture&nbsp;; et une astuce ne comptait qu’un siècle entre 1789 et 1989. En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 7 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.7",
    date: "2026-10-06",
    heure: "11:11",
    pousseur: "Pierre",
    title: "Le lot 6 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 6.** Aucune bonne réponse n’était fausse, mais 17 portaient une erreur de fond&nbsp;: le Brésil ne monte pas jusqu’au tropique du Cancer, il s’arrête vers 5°&nbsp;nord&nbsp;; «&nbsp;Les Parapluies de Cherbourg&nbsp;» ont reçu en 1964 le Grand Prix, nom que portait alors la récompense suprême de Cannes&nbsp;; et «&nbsp;bande-annonce&nbsp;» ne vient pas de la bobine projetée «&nbsp;à la traîne&nbsp;», c’est l’histoire de l’anglais «&nbsp;trailer&nbsp;». En ligne depuis le 6 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 6 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.6",
    date: "2026-10-05",
    heure: "23:31",
    pousseur: "Pierre",
    title: "Le lot 5 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 5.** Aucune bonne réponse n’était fausse, mais 16 portaient une erreur de fond&nbsp;: une question d’Oscars demandait «&nbsp;quel réalisateur&nbsp;» quand la réponse en nommait deux&nbsp;; l’enquête de Paul Willis sur les «&nbsp;lads&nbsp;» ne s’est pas faite à Birmingham&nbsp;; et une astuce faisait naître la FIFA à Zurich, quand elle a été fondée à Paris. En ligne depuis le 5 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 5 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.5",
    date: "2026-10-05",
    heure: "21:38",
    pousseur: "Pierre",
    title: "Le lot 4 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 4.** Aucune bonne réponse n’était fausse, mais 16 portaient une erreur de fond&nbsp;: Gustave Eiffel n’a pas conçu sa tour, ce sont deux ingénieurs de son entreprise&nbsp;; le saut célèbre de Nijinski clôt «&nbsp;Le Spectre de la rose&nbsp;», pas «&nbsp;L’Après-midi d’un faune&nbsp;»&nbsp;; et le plus grand archipel du monde est l’archipel malais, que l’Indonésie partage. En ligne depuis le 5 octobre, comme les lots précédents.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 4 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.4",
    date: "2026-10-05",
    heure: "17:23",
    pousseur: "Pierre",
    title: "Le lot 3 de questions vérifiées",
    entries: [
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 3**, toujours sur pièces. Aucune bonne réponse n’était fausse, mais 21 portaient une erreur de fond&nbsp;: les «&nbsp;Feuillets d’Hypnos&nbsp;» de René Char datent de 1946 et non de 1948, le Boléro fait revenir deux mélodies et non une seule dix-huit fois, et un piège de la question sur le 500&nbsp;m en patinage nommait un patineur qui n’a jamais existé. En ligne depuis le 5 octobre, comme les lots 1 et 2.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le lot 3 dans Debug › Corpus**, où son filtre retrouve les 50 questions, à relire et à retoucher.",
      },
    ],
  },
  {
    version: "0.54.3",
    date: "2026-10-05",
    heure: "12:20",
    pousseur: "Pierre",
    title: "Des questions vérifiées, et retouchées depuis le Debug",
    entries: [
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **une question se retouche dans Debug › Corpus.** Énoncé, propositions et bonne réponse, notes, explication, astuce, niveau et variantes s’y corrigent, pour Pierre comme pour Tony. La question s’écrit dans la base de Hyphe, qui la joue aussi, et chaque retouche se consigne dans la base de jeu&nbsp;: qui, quand, avant, après. Si quelqu’un l’a retouchée entre-temps, l’enregistrement est refusé plutôt que d’écraser son travail.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le niveau et les lots de vérification dans Debug › Corpus.** Chaque fiche dit son niveau — Facile, Moyen ou Difficile —, un filtre retrouve un niveau ou ce qui n’en a pas encore, un autre un lot vérifié entier. Une fiche de signalement mène droit à la retouche de sa question.",
      },
      {
        kind: "changement",
        text: "**50 questions de culture générale vérifiées sur pièces**, chacune sur Wikipédia et, pour tout fait daté ou chiffré, sur une seconde source, puis dotée d’une astuce et d’un niveau. Aucune bonne réponse n’était fausse, mais 22 questions portaient une erreur autour&nbsp;: l’astuce de Canberra la disait bâtie «&nbsp;pile entre&nbsp;» Sydney et Melbourne, l’hélium était vu dans la couronne solaire, Verstappen n’avait jamais perdu. Ces corrections vivent dans la base, et sont en ligne depuis le 5 octobre.",
      },
      {
        kind: "changement",
        text: "**50 autres questions vérifiées, le lot 2**, de la même façon. Aucune bonne réponse n’était fausse, mais 14 portaient une erreur de fond&nbsp;: Ang Lee n’est pas américain, «&nbsp;l’Enfer du Nord&nbsp;» doit son nom au Nord dévasté de 1919 et non aux pavés, et le record des nominations aux Oscars est à Walt Disney, pas à Meryl Streep. Huit énoncés soufflaient aussi la réponse, comme «&nbsp;l’expression des émotions&nbsp;» pour l’expressionnisme. En ligne depuis le 5 octobre, comme le lot 1.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **les signalements de Hyphe se relisent dans Debug › Signalements.** Une troisième vue, «&nbsp;À relire (Hyphe)&nbsp;», rassemble les questions dont la relecture automatique de Hyphe n’a pas retrouvé la réponse dans la source citée — souvent un synonyme ou un tableau, parfois une vraie erreur. Chacune mène à sa retouche, ou retourne d’un bouton à la file des «&nbsp;à vérifier&nbsp;» quand c’était un faux positif&nbsp;; le geste s’inscrit dans l’historique de la question.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **Debug › Corpus ne montre plus que la culture générale**, la seule que le jeu tire&nbsp;: les fiches de Hyphe gonflaient les compteurs et prêtaient au Corpus des thèmes qu’aucune partie ne joue. Les compteurs disent combien de questions ont un niveau, la liste des thèmes qui doublait les filtres est partie, les chiffres des parties sont rangés dans Système, et deux filtres s’ajoutent&nbsp;: «&nbsp;Avec niveau&nbsp;», et l’origine d’une vérification — un lot vérifié à la main, Wikidata, ou une autre passe.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: dans Debug › Corpus, **l’adresse d’une source ne déborde plus de sa fiche** et l’explication garde ses paragraphes. Les filtres ouvrent une adresse au nom de l’onglet, «&nbsp;corpus&nbsp;», et non plus à l’ancien «&nbsp;questions&nbsp;».",
      },
    ],
  },
  {
    version: "0.54.2",
    date: "2026-10-04",
    heure: "18:52",
    pousseur: "Pierre",
    title: "Une sauvegarde d’un seul instant",
    entries: [
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la sauvegarde lit toute la base d’un seul lot.** Elle lisait les tables l’une après l’autre, une quarantaine de requêtes sur quelques secondes&nbsp;: une partie jouée pendant ce temps pouvait s’y retrouver à moitié, des réponses sans leur partie. Tout se lit maintenant dans une seule transaction en lecture — la base à un seul instant, et un aller-retour au lieu d’une quarantaine. Le fichier produit est le même, ligne pour ligne.",
      },
    ],
  },
  {
    version: "0.54.1",
    date: "2026-10-04",
    heure: "18:29",
    pousseur: "Pierre",
    title: "Un seul salon",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **un seul salon pour le Multijoueur, la Battle Royale et les Playoffs.** Les trois étaient recopiés aux trois quarts — les places, la figure retenue, les bots, le lancement, la sortie —, chaque retouche se faisait trois fois, et une copie oubliée avait fini par mentir, au bouton «&nbsp;Quitter&nbsp;». Il n’y en a plus qu’un, réglé par mode, et la sortie en pleine partie est commune elle aussi. Rien ne change à l’écran.",
      },
    ],
  },
  {
    version: "0.54.0",
    date: "2026-10-04",
    heure: "18:12",
    pousseur: "Pierre",
    title: "Le duel s’en va",
    entries: [
      {
        kind: "changement",
        text: "**Le duel est retiré.** On joue à deux dans le Multijoueur, qui l’avait déjà remplacé au menu&nbsp;: ses écrans, ses Playoffs et leur code sont partis. Les duels déjà joués restent comptés dans les Statistiques, Mes erreurs et la calibration — sans lien vers un écran qui n’existe plus — et ses anciennes adresses mènent au Multijoueur.",
      },
      {
        kind: "changement",
        text: "**Statistiques et Mes erreurs changent d’adresse**&nbsp;: `/statistiques` et `/erreurs`, au lieu de vivre sous `/duel`. Un marque-page sur l’ancienne y mène encore.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **«&nbsp;Jouer cette question&nbsp;», dans le mode debug, ouvre une séance d’Entraînement** au lieu d’un duel contre le bot — tenue comme lui hors des statistiques et de la liste des séances (migration 0015, à appliquer en production avant de servir cette version). La partie fabriquée et le simulateur de Playoffs, qui ouvraient des écrans du duel, sont partis avec lui. Le Banc d’essai reste.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours et les tests du duel et du Banc d’essai sont retirés.** Ceux qui jouaient un duel pour vérifier autre chose — le clavier, la manette, Mes erreurs, les Statistiques, la coupure réseau — jouent une partie de Multijoueur contre un bot. Le Banc d’essai reste sans test ni parcours, et c’est voulu. Le tirage des questions ne relit plus la table des duels à chaque partie.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la construction retire les types de routes qu’un ancien `next dev` a laissés.** Next 16.3 dit les écarter et les lit quand même&nbsp;: les neuf routes du duel retirées faisaient échouer le hook sur un fichier que personne n’avait touché, chez quiconque avait lancé `next dev` avant de tirer.",
      },
    ],
  },
  {
    version: "0.53.10",
    date: "2026-10-04",
    heure: "17:31",
    pousseur: "Pierre",
    title: "Un dixième de seconde de tolérance en Battle Royale",
    entries: [
      {
        kind: "changement",
        text: "**En Battle Royale, une réponse arrivée jusqu’à un dixième de seconde après la fin du chrono compte encore.** L’écran suit le chrono du serveur avec le retard du réseau, si bien qu’un clic donné dans les temps pouvait arriver trop tard&nbsp;: refusé, et une vie perdue. La question ne se ferme qu’une fois ce dixième passé, pour qu’une réponse acceptée ne puisse plus coûter de vie. Le temps retenu, lui, ne dépasse jamais le chrono.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Seules les parties de Pierre partent dans les statistiques de Hyphe.** La base de Hyphe est la sienne, et ses tables ne disent pas qui a répondu&nbsp;: les parties de Tony y comptaient comme si Pierre les avait jouées. Les autres comptes n’y envoient plus rien&nbsp;; leurs parties restent entières dans le jeu, Statistiques comprises.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la version de Node est écrite.** C’est la 24, celle que sert Vercel&nbsp;: `package.json` la déclare, `.nvmrc` la donne aux postes, et les types de Node la décrivent — ils décrivaient la 20. Un test les garde d’accord.",
      },
    ],
  },
  {
    version: "0.53.9",
    date: "2026-10-04",
    heure: "15:53",
    pousseur: "Pierre",
    title: "Des statistiques pour toutes les parties",
    entries: [
      {
        kind: "correctif",
        text: "**Les Statistiques comptent toutes tes parties.** Elles ne lisaient que le duel, sorti du menu&nbsp;: dix parties de Multijoueur et trois Battle Royale y donnaient «&nbsp;Aucun duel terminé pour l’instant&nbsp;». Une partie à plusieurs se gagne maintenant au premier rang — partagé, c’est un nul —, une Battle Royale en restant debout. Le rendement par question compte les parties classiques, et «&nbsp;Toutes les parties&nbsp;» liste chacune avec son rang.",
      },
      {
        kind: "correctif",
        text: "**«&nbsp;Mes erreurs&nbsp;», la calibration et «&nbsp;Ce que tu retiens&nbsp;» comptent les parties à plusieurs.** Une erreur faite en Multijoueur ou en Battle Royale n’apparaissait nulle part. Seules les parties terminées comptent&nbsp;: le verdict d’une réponse ne se montre qu’au projecteur.",
      },
      {
        kind: "correctif",
        text: "**La série en cours s’arrête au premier résultat qui la casse.** Victoire, défaite, victoire s’affichait comme deux victoires d’affilée.",
      },
      {
        kind: "correctif",
        text: "**Quitter en pleine partie dit ce qui va vraiment se passer.** Le bouton annonçait toujours «&nbsp;la partie continue sans toi&nbsp;», même quand partir l’arrêtait — à deux, ou seul face à des bots —, et disait l’inverse du menu pour le même geste. Il dit maintenant la même chose que lui.",
      },
      {
        kind: "correctif",
        text: "**L’écran Jouer annonce trois modes**, et non deux, au-dessus de ses trois tuiles. Outillage&nbsp;: la documentation dit enfin ce que fait le code — le jeu écrit ses statistiques de séance dans la base de Hyphe, la base de jeu compte une quinzaine de tables, le README présente le Multijoueur, le Battle Royale et l’Entraînement — et quelques commentaires orphelins ont retrouvé leur fonction.",
      },
    ],
  },
  {
    version: "0.53.8",
    date: "2026-10-04",
    heure: "15:34",
    pousseur: "Pierre",
    title: "Des fenêtres qui gardent le clavier, et des fonds clairs lisibles",
    entries: [
      {
        kind: "correctif",
        text: "**Les fenêtres retiennent le focus au clavier.** La confirmation «&nbsp;Quitter la partie&nbsp;?&nbsp;» et le tuto «&nbsp;Comment on marque des points&nbsp;» laissaient la tabulation ressortir vers la page cachée derrière — des propositions qu’on ne voit pas, un «&nbsp;Lancer la partie&nbsp;» sous le voile. La tabulation boucle maintenant dans la fenêtre, et le focus revient d’où il venait à la fermeture. Le tuto pose aussi son focus à l’ouverture&nbsp;: il restait sur le bouton qui l’avait ouvert.",
      },
      {
        kind: "correctif",
        text: "**Le tuto des points passe au-dessus de tout.** Il était dessiné à l’intérieur de l’écran qui l’ouvrait, si bien que la barre système, les stickers et la légende de la manette passaient par-dessus son voile, et restaient cliquables&nbsp;: un clic sur Menu quittait l’écran, le tuto encore ouvert.",
      },
      {
        kind: "correctif",
        text: "**Sur les fonds clairs, les petits textes rouges et verts se lisent.** Les messages d’erreur des écrans de création, «&nbsp;prochain&nbsp;: −3&nbsp;» et «&nbsp;2 sorties&nbsp;» tombaient sous 3:1 sur Guimauve, Papier et Ciel&nbsp;; ils passent à au moins 4,5:1. Et les couleurs prévues pour un fond sombre ne s’appliquent plus sur un fond clair&nbsp;: le jeu les posait partout, le vert d’un «&nbsp;juste&nbsp;» à 1,9:1 sur une carte blanche.",
      },
    ],
  },
  {
    version: "0.53.7",
    date: "2026-10-04",
    heure: "15:16",
    pousseur: "Pierre",
    title: "Des limites aux essais, et des sessions qu’on peut couper",
    entries: [
      {
        kind: "correctif",
        text: "**La connexion limite les essais.** Elle vérifiait un mot de passe à chaque appel, sans compteur ni délai, alors que les noms des comptes s’affichent en jeu&nbsp;: un dictionnaire ne coûtait rien. Dix essais ratés en un quart d’heure bloquent maintenant une adresse, et trente un compte nommé, d’où qu’ils viennent. Un identifiant inconnu prend aussi longtemps à refuser qu’un connu&nbsp;: le temps de réponse ne dit plus lequel existe.",
      },
      {
        kind: "correctif",
        text: "**Une session se coupe quand on retire le compte.** Seules la signature et l’échéance comptaient&nbsp;: retirer un compte, ou changer le mot de passe de démonstration, laissait les cookies déjà émis valables trois mois, et il fallait déconnecter tout le monde pour en couper un. Une session tombe maintenant avec son compte, et un champ `version` dans `AUTH_USERS` coupe celles d’un seul compte. Une session d’invité dure une semaine.",
      },
      {
        kind: "correctif",
        text: "**Un invité ne peut plus prendre le prénom d’un compte du jeu, ni imiter un bot.** La grille montrait deux «&nbsp;Pierre&nbsp;» sans moyen de savoir lequel fait le jeu, et «&nbsp;🤖 Bip&nbsp;» passait pour un bot.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Un signalement vient de qui a joué la question.** Il suffisait d’un identifiant de partie au bon format&nbsp;: des signalements fabriqués en nombre auraient fait sortir les vrais de la liste de l’équipe. La question doit maintenant avoir été posée dans une partie de qui signale, et une personne en pose au plus cinquante par jour. Si le serveur refuse, le drapeau «&nbsp;Signalée&nbsp;» retombe au lieu de rester levé.",
      },
      {
        kind: "correctif",
        text: "**Les comptes de démonstration ont un quota de créations.** Leur mot de passe, confié à qui teste, suffisait à créer en boucle des Battle Royale à quarante-neuf bots — de quoi épuiser la base de jeu en une journée. Une identité d’invité crée maintenant au plus dix parties par heure, et une adresse quarante&nbsp;; au-delà, l’écran le dit. Les comptes nommés n’ont pas de quota.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **les rapports d’erreur d’un navigateur sont limités** à soixante en dix minutes par adresse. Et toutes ces limites cèdent si la base ne répond pas&nbsp;: refuser toutes les connexions parce qu’un compteur est muet fermerait le jeu à tout le monde.",
      },
    ],
  },
  {
    version: "0.53.6",
    date: "2026-10-04",
    heure: "14:55",
    pousseur: "Pierre",
    title: "Moins de requêtes, et un écran de Royale plus sobre",
    entries: [
      {
        kind: "changement",
        text: "**Les parties à plusieurs demandent moins à la base.** Chaque relevé du Multijoueur relisait la partie et ses joueurs trois fois — sept allers-retours en série par seconde et par joueur, trois suffisent. Les réponses d’une question se trouvent maintenant par un index&nbsp;: elles se cherchaient parmi toutes celles de la partie, si bien qu’une longue Battle Royale coûtait de plus en plus cher à chaque question. Pendant une manche de Playoffs, le match ne se relève plus que toutes les cinq secondes&nbsp;: l’écran de la manche le fait déjà. Et la liste des matières se garde une minute au lieu d’être recomptée sur tout le contenu à chaque écran de réglages.",
      },
      {
        kind: "changement",
        text: "**L’écran du Battle Royale se redessine moins.** Ses figures, dessinées deux fois, se recalculaient dix fois par seconde pendant chaque question alors que seul le chrono bougeait&nbsp;: elles ne le font plus qu’à la grille. Et une fois le classement final affiché, l’écran ne se redessine plus du tout&nbsp;: il le faisait dix fois par seconde, sans fin.",
      },
      {
        kind: "changement", coulisses: true,
        text: "**Tes statistiques partent chez Hyphe en un seul envoi.** L’envoi ouvrait une transaction qui faisait un aller-retour par question et tenait la base de Hyphe verrouillée pendant tout ce temps — à toute la table en même temps, dès la fin d’une partie.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **la migration 0014 ajoute neuf index et la table des tentatives.** Les index servent les requêtes les plus fréquentes — les réponses d’un tour, les dernières parties pour le tirage, le salon ouvert de «&nbsp;Rejoindre&nbsp;» sans code, les duels et les réponses d’une personne —, et un test lit le plan de SQLite pour vérifier qu’ils sont bien pris. La table des tentatives servira à limiter les essais de connexion. **À appliquer en production avant de servir cette version.**",
      },
    ],
  },
  {
    version: "0.53.5",
    date: "2026-10-04",
    heure: "14:25",
    pousseur: "Pierre",
    title: "Une porte qui vérifie ce qui part",
    entries: [
      {
        kind: "changement",
        text: "**L’Entraînement se charge plus léger.** Ses deux écrans importaient une valeur d’un module qui parle à la base, et le navigateur recevait avec elle toute la couche de base de données — 63&nbsp;Ko de code jamais exécuté, plan des tables compris. Un test suit maintenant les imports de chaque écran et échoue si l’un d’eux tire la base.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **le hook refuse de pousser ce qu’il n’a pas vérifié.** Il lit le disque, et ce qui part, ce sont les commits&nbsp;: un fichier oublié dans `git add` laissait passer au vert une poussée qui ne construisait pas chez l’autre. Il refuse maintenant tant que des fichiers vérifiés ne sont pas commités (`PORTE_ARBRE_SALE=1` pour passer outre, et le dire).",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **les parcours du hook passent sous une porte** (`npm run e2e:porte`). Un serveur déjà levé sur le port est refusé au lieu d’être joué — le hook validait sinon la poussée sur le code de quelqu’un d’autre&nbsp;; la construction du hook est reprise au lieu d’être refaite&nbsp;; un `.only` oublié échoue&nbsp;; dix échecs arrêtent tout, et une action sans cible abandonne après 30&nbsp;secondes au lieu d’attendre la limite du parcours.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la base des parcours repart de zéro à chaque serveur.** Elle cumulait les parties de chaque poussée, et trois parcours passaient sur cet historique plutôt que sur ce qu’ils venaient de jouer — celui de l’Entraînement restait vert même si l’Entraînement n’écrivait plus rien. Il se joue maintenant avec un compte de démonstration neuf, et le premier parcours du Multijoueur rejoint avec le code au lieu de prendre le dernier salon ouvert, qui pouvait être celui de l’autre navigateur.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la base de Hyphe ne peut plus recevoir les parties par erreur.** Sans base de jeu déclarée, le jeu retombait sur la base de contenu, même distante&nbsp;: il y aurait écrit ses parties, et la migration de jeu y aurait appliqué ses migrations. Ce repli ne vaut plus que pour un fichier local, et lève sinon une erreur qui dit quoi faire. La migration et le semis de la base de contenu refusent eux aussi toute base distante, et la configuration drizzle du contenu ne s’appelle plus du nom que drizzle-kit prend par défaut.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le déploiement n’envoie plus que ce qui sert.** `.vercelignore` est devenu une liste blanche&nbsp;: les copies du dépôt faites par les agents, les captures et les notes de travail partaient chez Vercel à chaque déploiement. La version de la CLI Vercel est épinglée.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le code mort s’en va, et ne revient plus en silence.** Vingt classes et seize animations sans utilisateur dans la feuille de style (380&nbsp;lignes), neuf tables de Hyphe que le jeu ne lit jamais et quatre exports sans appelant. Un test exige désormais un utilisateur pour chaque classe et chaque animation.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **les textes de l’outillage disent la porte qui existe.** Le hook parlait encore d’une intégration continue disparue et de 42&nbsp;parcours, AGENTS.md de 108, le refus d’identité d’un «&nbsp;job deployer&nbsp;». Le nombre de parcours n’est plus écrit nulle part&nbsp;: Playwright l’annonce en partant. Et le schéma ne prête plus à `partie.match_id` une cascade que la base n’a pas&nbsp;: un test lit les vraies clés étrangères.",
      },
    ],
  },
  {
    version: "0.53.4",
    date: "2026-10-04",
    heure: "13:59",
    pousseur: "Pierre",
    title: "La dernière grille, et des écrans qui ne reculent plus",
    entries: [
      {
        kind: "correctif",
        text: "**La dernière question d’un Battle Royale a sa grille.** L’écran passait au classement dès la fin, et l’on ne voyait jamais tomber les dernières figures ni le vainqueur rester debout — le moment même qui décide de la partie. La fin se joue maintenant comme les autres questions&nbsp;: la bonne réponse, la grille, puis le classement. C’est aussi le cas quand la partie s’arrête parce que l’avant-dernière personne debout la quitte.",
      },
      {
        kind: "correctif",
        text: "**L’horloge de l’Entraînement ne dépend plus de celle de l’appareil.** L’écran comparait l’heure du serveur à celle de l’appareil&nbsp;: une pendule en avance d’une minute rendait chaque question «&nbsp;hors délai&nbsp;» dès son arrivée. Le serveur envoie maintenant le temps écoulé, comme dans les autres modes.",
      },
      {
        kind: "correctif",
        text: "**Les départs ne sont plus avancés d’une fraction de seconde.** Le départ d’une question s’écrivait en base sans sa fraction de seconde, donc jusqu’à une seconde trop tôt&nbsp;: le «&nbsp;3, 2, 1&nbsp;» et la lecture de l’énoncé raccourcis d’autant, la carte du projecteur entamée avant d’être montrée. Sept écritures sont arrondies à la seconde suivante, comme les autres l’étaient déjà, et un test refuse toute nouvelle écriture qui ne le serait pas.",
      },
      {
        kind: "correctif",
        text: "**Un écran de partie ne revient plus en arrière.** Le relevé lancé après un geste et le relevé régulier partaient chacun de leur côté&nbsp;: le premier parti pouvait revenir le dernier, et l’écran retrouvait un instant l’état d’avant — une question déjà passée, un salon dépassé. Une réponse plus ancienne que la dernière affichée est maintenant ignorée, dans le duel, le Multijoueur et les Playoffs à plusieurs.",
      },
      {
        kind: "correctif",
        text: "**La salle d’une partie à plusieurs renvoie qui n’y a pas sa place.** Ouvrir l’adresse d’une partie dont on ne fait pas partie laissait un écran de chargement tourner sans fin, et un code de Battle Royale tapé dans le Multijoueur dessinait le Multijoueur par-dessus. La salle renvoie maintenant vers l’accueil du mode, ou vers le bon écran, comme le faisait déjà celle du Battle Royale.",
      },
      {
        kind: "correctif",
        text: "**Les dates de l’historique sont à l’heure de qui les lit.** Elles étaient écrites dans le fuseau du serveur&nbsp;: une séance lancée le 1er octobre à 0&nbsp;h&nbsp;30, heure de Paris, s’affichait au 30 septembre. Statistiques, historiques, Mes erreurs et l’écran Debug les écrivent maintenant dans le fuseau de l’appareil.",
      },
      {
        kind: "correctif",
        text: "**Les figures tombées ne restent plus sous la page.** À la fin de leur chute, les figures du Battle Royale et les pièces perdues par le chrono restaient en place, très bas sous l’écran&nbsp;: la page s’allongeait pendant la grille, et les pièces attendaient en bas qu’on fasse défiler. Elles disparaissent maintenant à la fin de leur chute.",
      },
      {
        kind: "correctif",
        text: "**En mouvement réduit, le réglage à la manette ne clignote plus.** Le halo d’un curseur qu’on règle à la manette pulsait sans fin, même quand le système demande de réduire les animations&nbsp;; l’anneau seul suffit à montrer le réglage en cours. Un test vérifie désormais que chaque animation sans fin s’arrête en mouvement réduit.",
      },
      {
        kind: "correctif",
        text: "**Deux personnes qui rejoignent le même duel en même temps ne se bousculent plus.** Les deux voyaient la place libre, et la seconde arrivée effaçait la première, qui ne recevait plus ensuite que des refus. La place se prend maintenant d’un seul geste. De même, un abandon qui croisait la fin du duel ne la transforme plus en abandon, ce qui rendait le projecteur et le récapitulatif inaccessibles.",
      },
      {
        kind: "correctif",
        text: "**Créer une partie à plusieurs ou une manche de Playoffs se fait en un seul geste.** La salle et ses joueurs s’écrivaient l’un après l’autre&nbsp;: une coupure entre les deux laissait une salle vide, que «&nbsp;Rejoindre&nbsp;» sans code proposait ensuite, ou une manche sans personne, qui figeait le match pour toute la table. Les deux écritures passent maintenant ensemble, ou pas du tout.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Le vote du projecteur n’accepte plus que ses deux réponses.** Un appel fabriqué pouvait y écrire n’importe quel texte, renvoyé ensuite chez l’adversaire à chaque relevé.",
      },
    ],
  },
  {
    version: "0.53.3",
    date: "2026-10-04",
    heure: "13:11",
    pousseur: "Pierre",
    title: "Des pannes qu\u2019on voit, et qu\u2019on nomme",
    entries: [
      {
        kind: "correctif",
        text: "**Le bandeau dit quand c\u2019est le serveur qui ne va pas.** «&nbsp;Connexion perdue&nbsp;» s\u2019affichait aussi quand le serveur répondait en erreur, et chacun allait vérifier son réseau pour rien. Le bandeau dit maintenant «&nbsp;Le serveur a un souci — on réessaie…&nbsp;» quand c\u2019est le cas&nbsp;; on réessaie de la même façon.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **les pannes du serveur s\u2019écrivent au journal du jeu, avec leur cause.** Le journal ne gardait que ce que les navigateurs renvoyaient&nbsp;: en production, le message masqué de Next. Chaque erreur attrapée par le serveur y est maintenant écrite, cause la plus profonde en tête, avec la page touchée et le joueur, et la «&nbsp;réf.&nbsp;» de l\u2019écran «&nbsp;Ça a cassé&nbsp;» la retrouve. C\u2019est ce qui a manqué pour la panne de la 0.53.1&nbsp;: sa cause n\u2019était écrite nulle part où l\u2019on regarde. Une même panne ne s\u2019écrit qu\u2019une fois par minute.",
      },
    ],
  },
  {
    version: "0.53.2",
    date: "2026-10-04",
    heure: "12:13",
    pousseur: "Pierre",
    title: "Un Battle Royale plus juste, qu’on ne quitte plus par mégarde",
    entries: [
      {
        kind: "correctif",
        text: "**Un faux geste ne fait plus quitter un Battle Royale.** Un appui sur B, un stick de manette qui dérive, l’icône du menu ou «&nbsp;Retour au menu&nbsp;» faisaient sortir de la partie sans rien demander et sans prévenir le serveur&nbsp;: on restait en lice à perdre ses vies en silence, et si l’hôte quittait ainsi le salon, tout le monde y attendait un lancement qui ne viendrait plus. Ces gestes demandent maintenant «&nbsp;Quitter la partie&nbsp;?&nbsp;», comme dans les autres modes, et quitter prévient la partie. La confirmation compte les personnes encore debout, pas celles qui regardent depuis la table&nbsp;: à deux debout, elle annonce que partir arrête la partie. Depuis l’écran du Battle Royale, le retour ramène à Jouer, et la signature du coin s’efface pendant la partie, comme dans les autres modes.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Les comptes de démonstration n’écrivent plus dans les statistiques de Hyphe.** Seules les questions de démo étaient écartées&nbsp;: entré par code dans une vraie partie, un compte de démo y envoyait sa séance, et comme ces séances ne portent pas d’auteur, rien ne permettait de l’en retirer ensuite. Une partie jouée avec un compte de démo ne laisse plus rien chez Hyphe.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **une sauvegarde n’en écrase plus une autre.** Le fichier ne portait que le jour&nbsp;: relancer la sauvegarde après une opération ratée remplaçait la seule copie saine. Il porte maintenant la base lue et l’instant à la seconde, refuse de remplacer un fichier existant, et le script annonce LOCALE ou DISTANTE avant de lire. Une sauvegarde a été rejouée dans une base vierge&nbsp;: mêmes lignes, mêmes index, aucune clé étrangère orpheline.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **les secrets de production ne s’exportent plus dans le shell.** `npm run sauvegarde` et `npm run purger` lisent eux-mêmes `.env.secrets.local`. La consigne d’avant les exportait pour toute la session, et une variable du shell l’emportant sur un fichier, la commande «&nbsp;locale&nbsp;» suivante — une migration, `npm run dev` — visait la production. La purge annonce elle aussi la base qu’elle va toucher.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **`npm run deployer` vérifie ce qu’il s’apprête à servir.** Il téléversait le dossier tel quel&nbsp;: une retouche jamais commitée partait en production sans que main la porte, un dossier en retard sur main en retirait ce qu’on n’avait pas tiré, et une tête signée de Tony bloquait la construction en silence, comme le 19 septembre. Il refuse maintenant un dossier qui n’est pas exactement origin/main, dont le commit de tête n’est pas de Pierre, ou dont la base de production n’a pas reçu toutes les migrations — ce qui a manqué à la 0.53.1 —, avant que Vercel ne reçoive quoi que ce soit, et dit quoi faire.",
      },
      {
        kind: "correctif",
        text: "**Les parties s’ouvrent de nouveau.** La 0.53.1 a été servie avant que sa base de données ne soit prête&nbsp;: une colonne lui manquait, et toute page de partie affichait «&nbsp;Ça a cassé&nbsp;» jusqu’au 4 octobre, où la base l’a reçue. Rien de ce qui avait été joué n’est perdu.",
      },
      {
        kind: "correctif",
        text: "**Ce journal ne montre plus de code au milieu des phrases.** Les espaces insécables, devant les deux-points et dans les guillemets, s’affichaient sous la forme de leur code HTML, en toutes lettres — plus de trois cents fois. Ce sont maintenant de vraies espaces.",
      },
      {
        kind: "correctif",
        text: "**Une question retirée en pleine partie ne coûte plus de vie.** Le contenu des questions vit dans Hyphe, et une question peut y être retirée pendant un Battle Royale&nbsp;: plus personne ne pouvait alors y répondre, et ce silence comptait comme une erreur pour toute la table — jusqu’à une élimination générale. Le tour passe maintenant sans rien coûter.",
      },
      {
        kind: "correctif",
        text: "**Un clic donné dans les temps compte, même dans la dernière demi-seconde.** Le serveur lisait l’heure après avoir relu la partie et la question&nbsp;: sur une instance qui démarrait, ces lectures suffisaient à faire juger en retard un clic arrivé à temps, refusé sans un mot — et en Battle Royale, il coûtait une vie. L’heure retenue est maintenant celle de l’arrivée, et quand le serveur refuse vraiment une réponse, la tuile s’éteint au lieu de rester allumée.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Seules les propositions de la question peuvent s’afficher.** Rien ne vérifiait la réponse envoyée&nbsp;: un texte inventé, envoyé à la main, s’affichait comme une proposition sur les écrans de toute la table — cinquante en Battle Royale. Le serveur n’accepte plus qu’une proposition de la question, ou une réponse libre de deux cents caractères au plus, dans tous les modes.",
      },
      {
        kind: "correctif",
        text: "**«&nbsp;C’est fini&nbsp;» reste à l’écran.** À la fin d’un Battle Royale, le titre de l’attente s’effaçait au bout d’une seconde&nbsp;: il partageait l’animation du décompte, faite pour disparaître. Il arrive maintenant comme un chiffre du décompte, et il reste.",
      },
      {
        kind: "correctif",
        text: "**La légende de la manette se lit sur les fonds clairs.** «&nbsp;Valider&nbsp;» et «&nbsp;Retour&nbsp;» s’écrivaient en blanc sur une carte blanche avec Guimauve, Ciel et Papier. Ils prennent maintenant la couleur du texte&nbsp;; les ronds A et B gardent la leur.",
      },
      {
        kind: "correctif",
        text: "**À la manette, A ne signale plus la question pendant la lecture.** Avant les propositions, le drapeau «&nbsp;Signaler&nbsp;» était le seul bouton de l’écran&nbsp;: la manette s’y posait d’office, et un appui sur A signalait la question. Elle attend maintenant les propositions&nbsp;; le drapeau reste atteignable à la croix.",
      },
      {
        kind: "correctif",
        text: "**«&nbsp;Réessayer&nbsp;» réessaie vraiment.** Sur l’écran «&nbsp;Ça a cassé&nbsp;», le bouton refaisait l’affichage sans rien redemander au serveur&nbsp;: seul un rechargement de la page tirait d’affaire.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **une règle de style ne peut plus en réécrire une autre en silence.** Trois sélecteurs du Battle Royale étaient écrits deux fois, la seconde l’emportant sans le dire — d’où «&nbsp;C’est fini&nbsp;» —, et des images-clés aussi. Ils sont réunis, et un test relit la feuille de style pour que le cas ne revienne pas.",
      },
    ],
  },
  {
    version: "0.53.1",
    date: "2026-09-30",
    heure: "14:45",
    pousseur: "Pierre",
    title: "Un chrono qui tient parole, des passages plus courts, et un chargement sans accroc",
    entries: [
      {
        kind: "correctif",
        text: "**Le chrono dure ce qu\u2019on a réglé.** «&nbsp;10 secondes&nbsp;» duraient davantage sur les questions longues ou illustrées&nbsp;: le chrono s\u2019allongeait d\u2019une seconde tous les quinze caractères au-delà de quatre-vingt-dix, et de trois secondes pour une image, jusqu\u2019à deux fois et demie le réglage — sans rien en dire. Il dure maintenant exactement ce que la partie a réglé, dans tous les modes, et les écrans le disent — «&nbsp;10&nbsp;s par question&nbsp;» là où ils annonçaient «&nbsp;jusqu\u2019à 25&nbsp;s pour 10&nbsp;s de base&nbsp;». L\u2019énoncé garde son temps de lecture, avant que le chrono ne parte. **Les parties déjà jouées gardent le chrono qu\u2019elles ont eu**&nbsp;: les scores se recalculent à chaque lecture, et sans cette précaution tout l\u2019historique aurait changé — jusqu\u2019au vainqueur d\u2019une manche de Playoffs.",
      },
      {
        kind: "changement",
        text: "**Les passages du Battle Royale durent deux secondes de moins.** Le voile passe en 1,6&nbsp;s au lieu de 3,6&nbsp;; le rideau et l\u2019iris tiennent eux aussi en 1,6&nbsp;s, le travelling en une seconde.",
      },
      {
        kind: "correctif",
        text: "**L\u2019écran suivant attend d\u2019être découvert.** La roulette de la bonne réponse partait dès que le voile commençait à remonter, et la question suivante s\u2019écrivait sous le voile&nbsp;: on en ratait la première seconde. L\u2019une et l\u2019autre démarrent maintenant quand le passage est entièrement rouvert.",
      },
      {
        kind: "correctif",
        text: "**Sans plus de vie, on ne répond plus.** En Battle Royale, on pouvait encore choisir une proposition une fois hors jeu&nbsp;: la tuile se colorait, et la réponse était refusée en silence. Les propositions restent à l\u2019écran — on suit la partie —, mais fermées, et une phrase dit pourquoi.",
      },
      {
        kind: "correctif",
        text: "**«&nbsp;Chargement&nbsp;» ne repart plus de zéro à mi-chemin.** En ouvrant une partie, le chargement de la page prenait le relais de celui de l\u2019écran précédent, et ses lettres retombaient une seconde fois&nbsp;; le décor, lui, sautait d\u2019un écran à l\u2019autre. Le mot reprend maintenant où il en était, le décor ne bouge plus, et l\u2019attente se termine sous un voile doré qui passe de gauche à droite.",
      },
      {
        kind: "changement",
        text: "**«&nbsp;Soutenir le projet&nbsp;»** ne vit plus que dans l\u2019écran À propos&nbsp;: le bouton quitte le menu principal, qui ne garde que le jeu et ses écrans de service.",
      },
    ],
  },
  {
    version: "0.53.0",
    date: "2026-09-30",
    heure: "09:11",
    pousseur: "Pierre",
    title: "Un Battle Royale qui prend son temps, et une saignée qui se voit couler",
    entries: [
      {
        kind: "ajout",
        text: "**Le Battle Royale prend son temps.** Les passages allaient trop vite pour qu’on en profite&nbsp;: la bonne réponse reste maintenant 4,6&nbsp;s au lieu de 3,2, le balayage passe une figure toutes les 420&nbsp;ms au lieu de 250, et le repos qui le suit dure 4,8&nbsp;s. Une question dure ainsi quelques secondes de plus, sans toucher au chrono&nbsp;: c’est l’entre-deux qui respire. Au-delà de dix-neuf joueuses et joueurs, le pas se comprime pour que le balayage tienne en huit secondes.",
      },
      {
        kind: "ajout",
        text: "**Quatre passages au choix**, dans la nouvelle rubrique **Animations** des Options&nbsp;: le **rideau** de théâtre (par défaut), le **voile** doré, l’**iris** qui se referme sur ta figure puis se rouvre sur ta nouvelle place, et le **travelling**, un fondu enchaîné. Le passage vers la réponse part maintenant au chrono et tient fermé jusqu’à l’arrivée du résultat, au lieu de couvrir la fin de la question puis de laisser la réponse tomber d’un coup. Chacun choisit le sien&nbsp;: l’écran change au même instant pour toute la table.",
      },
      {
        kind: "ajout",
        text: "**La bonne réponse, en roulette.** Les tuiles gardent l’ordre dans lequel la question t’a été montrée — la bonne n’est plus rangée en premier, ce qui la trahissait —, s’allument tour à tour de plus en plus lentement, et la roue s’arrête sur la bonne. Le vert monte alors comme un liquide, la coche se trace, et les barres poussent avec des compteurs qui défilent.",
      },
      {
        kind: "ajout",
        text: "**La poursuite.** Pendant le balayage, la salle s’éteint et un projecteur passe de figure en figure&nbsp;; chacune se résout quand la lumière la touche. Sur une élimination, l’image gèle, puis la figure tombe au ralenti avec une traînée et des éclats de cœur. Quand la lumière arrive sur toi, la grille se rapproche et un bandeau dit ton sort — «&nbsp;sauve&nbsp;», «&nbsp;−1&nbsp;♥&nbsp;» ou «&nbsp;hors jeu&nbsp;». Une figure qui perd une vie encaisse à sa place avant de descendre d’une terrasse, et ses voisines glissent ensuite au lieu de sauter.",
      },
      {
        kind: "ajout",
        text: "**Le salut des survivantes.** Le repos après le balayage n’est plus un temps mort&nbsp;: celles et ceux qui restent sautent en cascade, le compte s’affiche en grand au milieu des rayons, file se ranger dans l’en-tête, puis les places laissées vides se replient et les figures grandissent.",
      },
      {
        kind: "ajout",
        text: "**La saignée se voit couler.** Passé le chrono, l’écran avait l’air figé&nbsp;: il montre maintenant la perte qui court. En Duel et en Multijoueur, un **compteur** rouge dit combien on a perdu et quand tombe le prochain tic, et les **bords de l’écran** rougissent à mesure. À l’Entraînement, où le score est affiché, les **points s’envolent pièce par pièce**. Une **barre qui saigne** et le texte seul restent au choix, dans Options › Animations, avec un aperçu de chacun.",
      },
      {
        kind: "correctif",
        text: "**Les animations du Battle Royale ne courent plus deux fois trop vite.** Le voile était remis à l’heure à chaque battement de l’horloge, et chaque correction s’ajoutait au temps déjà écoulé&nbsp;: il faisait son trajet en deux fois moins de temps que prévu. C’est en partie pour ça qu’il «&nbsp;allait trop vite&nbsp;». Chaque animation est maintenant remise à l’heure une seule fois, au moment où elle part.",
      },
      {
        kind: "correctif",
        text: "**La première question d’une royale ne s’affiche plus avant le «&nbsp;3, 2, 1&nbsp;».** Le salon et la première question partageaient la même clé d’horloge&nbsp;: au lancement, l’écran croyait un instant le chrono déjà parti, et montrait la question entière, propositions comprises.",
      },
      {
        kind: "correctif",
        text: "**Les comptes de la bonne réponse restent à l’écran.** Deux animations portaient le même nom&nbsp;: celle du décompte l’emportait, et «&nbsp;7 sur 9&nbsp;» s’effaçait au bout d’une seconde.",
      },
    ],
  },
  {
    version: "0.52.0",
    date: "2026-09-29",
    pousseur: "Pierre",
    title: "Le jeu à ses couleurs, les questions qu\u2019on signale, et la saignée qui ne bloque plus",
    entries: [
      {
        kind: "ajout",
        text: "**Le jeu se met à tes couleurs.** Nouvelle rubrique **Apparence** dans Options&nbsp;: dix fonds — sept sombres (Bonbon nuit, Minuit, Réglisse, Forêt, Cacao, Ardoise, Framboise) et trois clairs (Guimauve, Papier, Ciel) —, sept touches de couleur, et six décors d\u2019arrière-plan (Friandises, Savoirs, Espace, Jardin, Salle de jeux, Océan), ou aucun. Chaque choix s\u2019applique à l\u2019instant et reste sur l\u2019appareil. Les couleurs des joueurs et du verdict, elles, ne bougent pas&nbsp;: elles doivent dire la même chose sur tous les écrans.",
      },
      {
        kind: "ajout",
        text: "**Signaler une question.** Un drapeau ⚑ dans l\u2019en-tête de chaque question, en Multijoueur, en Battle Royale et à l\u2019Entraînement&nbsp;: un clic la signale, un second la retire. Rien à écrire pendant la partie — c\u2019est l\u2019écran de fin qui demande pourquoi, avec quelques motifs en un clic («&nbsp;La réponse est fausse&nbsp;», «&nbsp;Il y a une faute&nbsp;»…). Le récapitulatif de fin porte aussi le drapeau, là où l\u2019on découvre la bonne réponse — donc là où l\u2019on s\u2019aperçoit qu\u2019elle est fausse.",
      },
      {
        kind: "ajout",
        text: "**Un écran «&nbsp;À propos&nbsp;»** au menu&nbsp;: Tricky Quiz est un projet open source, fait pour s\u2019amuser et pour apprendre. Et un bouton **Soutenir le projet**, qui mènera à une page Patreon dès qu\u2019elle existera.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "Outillage&nbsp;: **l\u2019onglet Signalements du mode debug** regroupe les questions signalées — une carte par question, les raisons de chacun, «&nbsp;Marquer traitée&nbsp;», et un lien qui prépare un ticket GitHub sans rien envoyer. Une question traitée puis signalée à nouveau revient dans la liste&nbsp;: la correction n\u2019a pas suffi. **Une table de plus dans la base de jeu, `question_signalement`&nbsp;: à migrer sur la production avant de déployer.**",
      },
      {
        kind: "correctif",
        text: "**Passé le chrono, répondre compte vraiment.** L\u2019écran le disait — «&nbsp;la question reste ouverte, chaque seconde coûte&nbsp;» — et laissait cliquer, mais le serveur refusait toute réponse arrivée après le chrono, en Duel comme en Multijoueur. La proposition se perdait sans un mot, la certitude posée dessus ne notait rien, et l\u2019on restait devant «&nbsp;En attente…&nbsp;» jusqu\u2019au bout des quarante-cinq secondes de grâce, pour finir compté sans réponse — la table entière attendant avec soi. C\u2019était l\u2019écran qui semblait bloqué. Les réponses sont maintenant reçues jusqu\u2019à la fin de la grâce, et la saignée prend ce qu\u2019elle a eu le temps de prendre. La Battle Royale, qui n\u2019a pas de saignée, ferme toujours au chrono.",
      },
      {
        kind: "correctif",
        text: "**L\u2019Entraînement ne se fige plus au chrono.** Sans proposition choisie à temps, les réponses se verrouillaient, rien ne fermait la question, et il ne restait qu\u2019«&nbsp;Arrêter&nbsp;». La question reste jouable pendant la saignée, qui se chiffre maintenant à l\u2019écran comme en duel, puis se corrige d\u2019elle-même au bout de la grâce&nbsp;: «&nbsp;Trop tard&nbsp;», la bonne réponse, et la question suivante.",
      },
      {
        kind: "correctif",
        text: "**«&nbsp;Ce que tu retiens&nbsp;» ne compte plus les essais du mode debug.** Le panneau de l’Entraînement lisait toutes les réponses de duel, y compris celles des parties fabriquées ou jouées depuis le debug&nbsp;: chaque essai y ajoutait des questions «&nbsp;vues&nbsp;», et une erreur fabriquée y «&nbsp;résistait&nbsp;» — alors que «&nbsp;Mes erreurs&nbsp;» les écarte déjà. Ce sont des tests, pas des souvenirs.",
      },
      {
        kind: "correctif",
        text: "**L’écran de fin ne reste plus en chargement sur une connexion lente**, en Duel comme en Multijoueur. Les résultats sont demandés une fois la partie finie — c’est la partie lourde de l’état — et une réponse arrivée plus d’une seconde après sa demande était jetée au tour de sondage suivant, puis redemandée, puis jetée encore&nbsp;: le projecteur, le récapitulatif ou le classement n’arrivaient jamais. Ils arrivent maintenant quand ils arrivent. Et **un duel rouvert sur son récapitulatif** — depuis l’historique, une fois son projecteur fini — ne reste plus figé après une seule erreur passagère&nbsp;: le jeu cessait alors de sonder, et c’est le sondage qui relance une demande échouée. Il attend maintenant les résultats avant de s’arrêter, comme au Multijoueur.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le parcours «&nbsp;on se trompe aussi sur la question la plus longue&nbsp;» regarde là où l’erreur s’écrit.** Il la cherchait dans «&nbsp;Mes erreurs&nbsp;», qui écarte à dessein, depuis la 0.45.2, une question jouée depuis le debug&nbsp;: il ne passait que si une autre partie avait raté pour de vrai une question longue de même énoncé — joué seul sur une base de parcours neuve, il échouait à coup sûr. Il lit maintenant le verdict de Pierre sur le récapitulatif du duel qu’il vient de jouer, par le raccourci «&nbsp;Aller directement au récapitulatif&nbsp;», qu’aucun parcours n’exerçait. Et il retarde les résultats de trois secondes, comme le parcours à huit du Multijoueur, pour garder le correctif juste au-dessus.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **les gestes «&nbsp;répondre&nbsp;» des parcours ne restent plus suspendus sur l’écran de chargement de fin de duel.** Ils attendaient que la question tourne en relisant le compteur «&nbsp;Question x/y&nbsp;» d’une lecture qui attend l’élément&nbsp;; un tour de sondage tombé pendant ce chargement, où le compteur n’existe plus, attendait jusqu’à l’échéance, et le parcours concluait qu’une question n’avait pas tourné d’un duel fini. Le compteur se lit maintenant sans attendre&nbsp;: ce qui est là, ou rien. Le parcours du récapitulatif direct fait en outre échouer la première demande de résultats, pour garder le correctif du duel rouvert.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **un test des bots rougissait une fois sur trois cents sans défaut dans le jeu.** Il exigeait que deux exemplaires d’un même caractère ne répondent JAMAIS à la même milliseconde&nbsp;; or leurs instants sont tirés au hasard dans une fenêtre d’une seconde et demie, et la coïncidence arrive — mesurée sur vingt mille parties. Il en tolère une, et attrape toujours le câblage cassé, où toutes les paires coïncident.",
      },
      {
        kind: "correctif",
        text: "**Le score de l\u2019Entraînement ne tombe plus à zéro à chaque nouvelle question.** L\u2019en-tête comptait la question en cours comme un silence de quarante-cinq secondes dès qu\u2019elle paraissait, et ne remontait qu\u2019à la certitude posée.",
      },
    ],
  },
  {
    version: "0.51.3",
    date: "2026-09-28",
    heure: "13:01",
    pousseur: "Pierre",
    title: "La sortie tombe pour de bon, et le vert ne cache plus les cœurs",
    entries: [
      {
        kind: "changement",
        text: "**Les passages d\u2019écran sont bien plus longs, et il y en a un de plus.** Le voile passe de 2 à 2,8 secondes, et la révélation de la bonne réponse de 2,6 à 3,2 s. Surtout, **la fin d\u2019une question n\u2019avait aucun voile du tout**&nbsp;: le chrono tombait, il ne se passait plus rien pendant une à trois secondes — le temps que le serveur réponde — puis le résultat apparaissait d\u2019un coup. C\u2019était le passage le plus sec du mode. Il est maintenant couvert comme les autres.",
      },
      {
        kind: "correctif",
        text: "**Un joueur éliminé ne s\u2019efface plus&nbsp;: il tombe et sort de l\u2019écran.** Sa figure s\u2019estompait pendant sa chute, ce qui revenait à la faire disparaître plutôt que tomber — le mouvement ne racontait plus rien. Elle garde maintenant toute sa couleur sur tout le trajet et ne s\u2019éteint qu\u2019une fois hors du cadre, là où personne ne peut la voir changer. La chute dure 1,9 s au lieu de 1,4, et la grille attend qu\u2019elle soit finie.",
      },
      {
        kind: "correctif",
        text: "**Le rond vert de la bonne réponse masquait les cœurs.** Il débordait de huit pixels dans toutes les directions, par-dessus le nom et les vies juste en dessous. Ce n\u2019est plus un cerceau mais **un disque tendre posé derrière la figure**, enfermé dans une boîte de taille fixe&nbsp;: il ne peut plus en sortir. L\u2019éclair blanc de l\u2019encaissement est passé derrière lui aussi — devant, il blanchissait la figure au moment précis où l\u2019on veut voir qui prend le coup.",
      },
      {
        kind: "correctif",
        text: "**La liste des personnes sorties est en bas et centrée**, au lieu d\u2019être collée à gauche derrière son étiquette. Et les noms trop longs ne débordent plus de leur case sur la grille&nbsp;: « Circuit 3 » passait par-dessus son voisin au lieu d\u2019être coupé.",
      },
    ],
  },
  {
    version: "0.51.2",
    date: "2026-09-28",
    heure: "12:32",
    pousseur: "Pierre",
    title: "Un voile plus lent, et des bots qui fatiguent",
    entries: [
      {
        kind: "changement",
        text: "**La transition entre deux questions est plus lente et plus douce.** Le voile prend deux secondes au lieu d\u2019une et demie, et sa courbe est devenue symétrique&nbsp;: celle d\u2019avant freinait fort à l\u2019arrivée — parfaite pour un objet qui se pose, mais elle donnait à un voile l\u2019allure d\u2019un volet qui claque. Il porte maintenant le nom du mode, **Royale**, et non celui du jeu. Le décompte « 3, 2, 1 » a reçu le même traitement&nbsp;: il enfle et se pose au lieu de sursauter.",
      },
      {
        kind: "correctif",
        text: "**Le réglage du temps dit enfin que c\u2019est une base.** Une question longue s\u2019allonge d\u2019une seconde par quinze caractères au-delà de quatre-vingt-dix — énoncé et propositions comptés —, jusqu\u2019à deux fois et demie le réglage. À dix secondes choisies, une question dense en dure dix-huit&nbsp;: c\u2019était voulu, pour qu\u2019un énoncé dense ne devienne pas une épreuve de lecture rapide, mais rien ne le disait et ça ressemblait à un réglage ignoré. L\u2019écran de création l\u2019annonce maintenant, avec le maximum que ton réglage peut donner.",
      },
      {
        kind: "changement",
        text: "**Les bots fatiguent quand il ne reste plus grand monde.** La fin d\u2019une royale traînait, et c\u2019était de l\u2019arithmétique&nbsp;: trois bots avec trois vies font neuf vies à brûler, et les caractères réussissent de 30 % à 88 % — Circuit étant même **aidé** par les questions pièges. Il fallait six questions pour les départager, six questions qu\u2019on regarde sans pouvoir rien y faire quand on est déjà sorti. Leur assurance s\u2019effrite désormais à mesure que le champ se vide, Circuit compris. **Une royale à table pleine se joue exactement comme avant**&nbsp;: ce n\u2019est pas un rééquilibrage des caractères, c\u2019est une pression de fin de partie.",
      },
      {
        kind: "correctif",
        text: "**Le bouton « Ouvrir une royale » portait encore le rouge du « faux »** comme couleur, alors que le mode a pris l\u2019or. Il l\u2019a maintenant aussi.",
      },
    ],
  },
  {
    version: "0.51.1",
    date: "2026-09-28",
    heure: "10:48",
    pousseur: "Pierre",
    title: "Le compte se voit, et les survivantes grandissent",
    entries: [
      {
        kind: "correctif",
        text: "**Le compteur « en lice » sautait de cinquante à trente-huit sans qu\u2019on voie la différence** — alors que c\u2019est exactement l\u2019information que le Battle Royale raconte. Il suit désormais le balayage&nbsp;: chaque figure qui tombe en retire une, **au moment où elle tombe**, et le chiffre claque à chaque changement. On regarde la table se vider au lieu de lire le résultat.",
      },
      {
        kind: "correctif",
        text: "**Les figures grandissent enfin quand la table se vide.** Leur taille suit le nombre encore en lice — portrait, carte ou pastille — et le dépôt promettait en commentaire que « la promotion des survivantes se joue sur la grille, entre deux questions, là où le mouvement est attendu »&nbsp;: aucun mouvement n\u2019était écrit, et les tailles changeaient d\u2019un seul repaint au moment où la grille apparaissait. La grille garde maintenant le palier d\u2019AVANT tant qu\u2019elle balaie — sinon les figures auraient grandi avant que quiconque ne tombe — et promeut une fois le dernier pas passé, dans le temps de repos qui le suit. Les tailles y glissent au lieu de sauter.",
      },
    ],
  },
  {
    version: "0.51.0",
    date: "2026-09-28",
    heure: "10:06",
    pousseur: "Pierre",
    title: "Le Battle Royale apprend à respirer",
    entries: [
      {
        kind: "changement",
        text: "**Le mode ne coupe plus jamais net.** Une partie de Battle Royale tient dans une seule adresse&nbsp;: ses changements d\u2019écran n\u2019étaient donc pas des navigations, et le glissement que le jeu joue entre deux pages ne s\u2019y déclenchait jamais. L\u2019écran précédent disparaissait sur une image, le suivant apparaissait sur la suivante — et rien, nulle part dans le mode, ne portait d\u2019animation de sortie. Un **voile** couvre maintenant le passage de la grille à la question&nbsp;: il monte, **tient fermé 280 ms pendant lesquelles il n\u2019y a rien à lire**, puis s\u2019en va. Il ne part pas au moment du changement — il serait en retard d\u2019une image — mais avant&nbsp;: l\u2019instant du passage est connu de l\u2019horloge, donc le voile le recouvre vraiment.",
      },
      {
        kind: "ajout",
        text: "**Trois, deux, un.** Le décompte existait dans la date et pas à l\u2019écran&nbsp;: le serveur réservait bien ses trois secondes devant la première question, mais la royale n\u2019avait aucune phase pour les montrer. Huit secondes s\u2019écoulaient entre le clic « Lancer » et le premier geste jouable, sans rien qui compte à rebours. Elles se voient maintenant.",
      },
      {
        kind: "correctif",
        text: "**Deux joueurs sur trois ne voyaient jamais la bonne réponse.** La révélation durait 1 100 ms et partait sur l\u2019horloge du serveur — or un joueur qui n\u2019est pas meneur reçoit sa charge avec 700 à 2 700 ms de décalage&nbsp;: passé la fenêtre, il arrivait directement au milieu du balayage. Elle part désormais **à l\u2019arrivée de la charge chez chacun**, et dure **2,6 s** au lieu de 1,1&nbsp;: le temps de lire la solution ET la répartition des choix, ce qu\u2019une seconde ne permettait pas.",
      },
      {
        kind: "correctif",
        text: "**Les figures qui sortaient n\u2019avaient pas le temps de tomber.** Leur chute dure 1,4 s, quand leur case dans le balayage en valait 80 ms à cinquante — et la grille était démontée dès le dernier pas&nbsp;: la dernière éliminée partait au milieu de son mouvement. Le balayage garde maintenant **un temps de repos après son dernier pas**, assez long pour que la chute finisse. C\u2019est aussi un vide assumé&nbsp;: un moment où il ne se passe plus rien, juste après le moment fort, qui fait qu\u2019on a VU ce qui vient d\u2019arriver au lieu d\u2019enchaîner dessus.",
      },
      {
        kind: "changement",
        text: "**Le balayage redevient lisible à table pleine.** Le pas se comprimait jusqu\u2019à 80 ms à cinquante pour tenir dans quatre secondes&nbsp;: douze figures par seconde, où l\u2019œil ne lit plus une suite mais une vague. Il ne descend plus sous **140 ms**, et le balayage déborde de son budget plutôt que de devenir illisible — à cinquante, c\u2019est le moment où il y a le plus à regarder. Jusqu\u2019à vingt-quatre figures, le rythme ne change pas d\u2019un pouce.",
      },
      {
        kind: "correctif",
        text: "**Les deux colonnes de figures n\u2019avaient aucune animation**, dans trois cent trente lignes — et c\u2019est la moitié de l\u2019écran pendant une question. Elles arrivent maintenant **en cascade**, quarante-cinq millisecondes entre deux voisines&nbsp;: à vingt-cinq, la colonne se remplit en une seconde au lieu d\u2019apparaître d\u2019un bloc. La cascade est l\u2019information — on compte les gens en les regardant se poser.",
      },
      {
        kind: "correctif",
        text: "**On traversait un écran « Chargement » juste avant le couronnement.** Une partie finie dont le classement n\u2019est pas encore arrivé passe par un temps d\u2019attente&nbsp;; on y voyait la roue générique du cadriciel, la même qu\u2019au chargement d\u2019une page, au moment le plus important du mode. L\u2019attente n\u2019a pas changé de durée — ce qu\u2019elle montre, si. **Et la place laissée vide par une figure qui vient de tomber se voit enfin**&nbsp;: elle était écrite dans la feuille de style, commentée, et branchée nulle part.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **un seul ressort pour tout le mode.** Les durées et les courbes du Battle Royale étaient éparpillées&nbsp;; elles sont désormais nommées au même endroit, et tout ce qui arrive, rebondit ou se pose passe par un vrai ressort — raideur 170, amortissement 16, masse 1,3 — résolu une fois et figé en courbe. Il dépasse de 13 % puis revient&nbsp;: c\u2019est ce dépassement qu\u2019on reconnaît d\u2019un écran à l\u2019autre. Les courbes de Bézier ne servent plus qu\u2019aux fondus et aux chutes.",
      },
      {
        kind: "changement",
        text: "**Ce que tout ça coûte, et il vaut mieux le lire ici&nbsp;:** une question dure plus longtemps. Le cycle complet passe de 22,1 à **25,0 s à deux joueurs**, de 25,6 à **30,5 s à vingt-cinq**, et de 25,6 à **31,5 s à cinquante** — soit une à deux minutes de plus sur une partie de vingt questions. C\u2019est le prix de la respiration, et il est demandé&nbsp;: le mode allait trop vite et coupait sec. Le temps de lecture de l\u2019énoncé, lui, n\u2019a pas bougé d\u2019une milliseconde&nbsp;: il est partagé avec le Duel, le Multijoueur et l\u2019Entraînement, et le raccourcir aurait changé le rythme des quatre modes.",
      },
    ],
  },
  {
    version: "0.50.1",
    date: "2026-09-28",
    heure: "05:14",
    pousseur: "Pierre",
    title: "Deux fins de royale qui ne tombaient pas juste",
    entries: [
      {
        kind: "correctif",
        text: "**Quand une royale s'arrêtait faute de questions, tout le monde encore debout était déclaré ex aequo** — trois cœurs finissaient à hauteur d'un. Et ce n'était pas un cas rare&nbsp;: c'était la forme de TOUTE fin par épuisement du vivier, puisqu'une fin par élimination ne laisse qu'une personne debout. Les survivants se départagent désormais par leurs vies, et **l'ex aequo est réservé à celles et ceux qui ont perdu autant de fois** — comme il l'était déjà, à l'autre bout du classement, pour deux personnes tombées sur la même question. Une seule personne debout reste évidemment seule vainqueur&nbsp;: rien ne change pour la fin ordinaire.",
      },
      {
        kind: "correctif",
        text: "**Une royale ne se terminait pas quand un départ ne laissait qu'une personne debout**, s'il restait des éliminés assis à la table. Le décompte des « restants » ne retirait que les personnes parties, jamais celles à court de vies — or un éliminé reste et regarde, c'est la promesse du mode. À trois joueurs dont un éliminé, l'écran du dernier debout continuait donc d'attendre une question qui ne viendrait plus. Le mode compte maintenant les survivants, et le piège ne se voyait pas à deux&nbsp;: il a fallu une table de trois pour le démasquer, et c'est à trois que son test le garde.",
      },
    ],
  },
  {
    version: "0.50.0",
    date: "2026-09-27",
    heure: "23:19",
    pousseur: "Pierre",
    title: "Le Battle Royale se regarde enfin",
    entries: [
      {
        kind: "ajout",
        text: "**La bonne réponse est enfin dite.** Le Battle Royale était le seul mode à ne jamais la montrer&nbsp;: on perdait une vie sans savoir sur quoi. Entre la fin d'une question et la grille, la bonne proposition s'inonde de vert, la coche se trace, et celle que tu avais prise tressaille avec sa croix si tu t'es trompé. Sous chacune, **la part de la table qui l'a choisie** — « 13 sur 25 ». Ça n'a rien coûté au réseau&nbsp;: la réponse et la répartition des choix voyageaient déjà dans chaque échange du mode, et personne ne les lisait.",
      },
      {
        kind: "ajout",
        text: "**L'entre-deux-questions est devenu un écran, et les rangs y sont les vies.** La grille se jouait par-dessus la question suivante — carte vide, chrono plein, compteur déjà avancé&nbsp;; le moment le plus fort du mode se déroulait sur autre chose. Il a maintenant sa place&nbsp;: un gradin de terrasses, une par vie restante, la plus basse au bord avec sa lisière rouge. **Perdre une vie, c'est descendre d'un cran** — un éclair blanc, une secousse, le cœur qui se brise, puis la chute avec l'écrasement à l'atterrissage. Perdre la dernière, c'est **quitter l'écran par le bas** et laisser sa place vide. Une terrasse que plus personne n'occupe disparaît&nbsp;: le gradin se resserre avec la partie.",
      },
      {
        kind: "changement",
        text: "**Les figures sont beaucoup plus grandes, et elles grandissent encore à mesure que le champ se vide.** Les colonnes mesuraient 8,5 rem et leur sous-grille comptait deux ou trois colonnes FIXES quel que soit le monde restant&nbsp;: à six joueurs, six tuiles de 56 px flottaient dans 184 px, pour une figure de 18 px et un nom de 8 px que personne ne pouvait lire. La colonne passe à 21 rem — la question descend de 1024 à 768 px pour la financer — et la tuile **change de forme** selon le nombre encore en lice&nbsp;: un portrait par rangée jusqu'à douze, trois cartes jusqu'à vingt-huit, quatre pastilles au-delà. La figure va de 36 px au plus dense à 72 px au plus large, contre 18 px partout avant. Le palier se recalcule entre deux questions&nbsp;: **les survivantes grossissent**, et ça se voit.",
      },
      {
        kind: "changement",
        text: "**La grille ne met plus jamais plus de quatre secondes à se révéler.** Elle tombait une figure toutes les 250 ms sans borne&nbsp;: douze secondes et demie à cinquante joueurs, pendant lesquelles il n'y a plus rien à décider. Le pas se comprime désormais juste assez pour tenir dans quatre secondes — 181 ms à vingt-deux, 80 ms à cinquante — et **les parties de seize joueurs et moins gardent exactement le rythme d'avant**. Le suspense d'une figure à la fois reste&nbsp;; c'est sa longueur qui part. En échange, la révélation ajoute 1,1 s à chaque entre-deux-questions&nbsp;: les petites tables y perdent un peu, les grandes y gagnent beaucoup, et l'équilibre se fait autour de vingt figures.",
      },
      {
        kind: "correctif",
        text: "**Perdre une vie ou sortir du jeu n'était annoncé à personne.** Aucune région vivante sur ce trajet, et les cœurs sont masqués aux lecteurs d'écran&nbsp;: qui joue sans voir l'écran ne pouvait pas connaître ses propres vies, ni apprendre qu'il venait de sortir. Le mode le dit maintenant à voix haute, une fois par question.",
      },
      {
        kind: "correctif",
        text: "**Sur un téléphone, le bloc de la question recouvrait la bande des figures.** Une marge négative tirait la question vers le haut pour rattraper son propre décalage&nbsp;; sous 1024 px, où la mise en page n'est plus une grille, elle passait par-dessus la bande — et un clic destiné à une figure partait au milieu. La marge est retirée&nbsp;; il reste un peu de vide entre les deux, ce qui vaut mieux qu'un clic volé.",
      },
      {
        kind: "correctif",
        text: "**Trois textes du mode ne s'adressaient pas à tout le monde.** Le classement affichait « Éliminé » et « ex aequo, sortis sur la même question », deux participes accordés au masculin&nbsp;; et le vainqueur lisait « Tu finis 1ᵉ sur 50 », qui n'est pas un ordinal français. Le test qui garde l'écriture épicène ne pouvait pas les voir — sa liste ne les nommait pas, et ses motifs, écrits sans le drapeau Unicode, ne trouvaient même pas « Éliminé » entre guillemets. La liste et les motifs sont repris, et le test a été **vu rouge** sur ces trois textes avant qu'ils ne changent.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la cadence du balayage ne peut plus différer d'un côté à l'autre.** Le serveur date la question suivante et le navigateur joue la grille en recalculant la même formule, terme pour terme&nbsp;; une cadence qui dépend de l'effectif est exactement le cas qu'une docstring du mode redoutait. Plutôt que de la renseigner aux sept endroits qui l'appellent, on a **retiré son paramètre**&nbsp;: la fonction la calcule elle-même, et en passer une autre ne s'écrit plus. Le canari qui épingle le pire délai d'attente a rougi deux fois de suite comme il devait — 173 699 → 165 199 → 166 299 ms — et c'est sa consigne qui a été suivie à chaque fois. Le compte de trafic du mode monte de 3,2 à 4,3 requêtes par seconde à cinquante&nbsp;: c'est de l'arithmétique et non une régression, le même nombre de requêtes tenant dans un cycle plus court.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le Battle Royale prenait le rouge du « faux » comme couleur d'identité**, jusqu'à peindre « Lancer la royale » exactement comme le bouton « Quitter » posé juste à côté. Le mode prend l'or — la couleur du dernier debout, que la couronne du salon portait déjà — et le rouge est rendu au dégât.",
      },
    ],
  },
  {
    version: "0.49.0",
    date: "2026-09-27",
    heure: "13:09",
    pousseur: "Pierre",
    title: "Le Battle Royale ne parle plus qu'aux charnières",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le Battle Royale ne parle plus au serveur qu'aux charnières** — une fois par question au lieu d'une fois par seconde. Une seule charge porte tout ce qu'un tour a besoin de montrer, la question suivante comprise&nbsp;: le balayage de la grille se joue donc entièrement dans le navigateur, et la question d'après attend qu'il finisse avant de lancer son chrono — sans quoi elle expirait pendant que les figures tombaient encore, et personne ne la voyait. Le chrono fixe de la livraison précédente en est la clé de voûte&nbsp;: un client ne peut viser l'échéance que parce qu'elle ne bouge plus. Compté à cinquante joueurs, le mode passe de 53 à 3,2 requêtes par seconde et de 10 250 à 175 lignes lues — un compte, pas une mesure&nbsp;: il n'y aura pas de royale à cinquante à observer avant l'écran. Rien n'est encore jouable, et rien à migrer.",
      },
      {
        kind: "changement",
        text: "En Battle Royale, **une réponse partie trop tard coûte une vie**, comme un silence. Le serveur refuse ce qui arrive après l'échéance, et dans ce mode le silence comme l'erreur valent une vie&nbsp;: une réponse cliquée juste avant l'heure mais arrivée juste après est donc perdue, et elle coûte. On l'écrit ici plutôt que de laisser le découvrir en pleine partie&nbsp;; l'écran fermera les propositions un souffle avant l'heure, pour que la latence ne prenne la vie de personne.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **trois pièces internes que l'écran du Battle Royale trouvera posées.** L'état d'une partie dit maintenant les vies de chacun et qui est éliminé. Vérifier qu'un joueur est bien de la partie ne lit plus qu'une ligne au lieu de cinquante, sur le chemin le plus chaud du mode — cinquante réponses postées dans la dernière seconde du chrono. Et le repli qui laisse un autre joueur reprendre l'arbitrage passe de quarante-cinq secondes à quatre en royale&nbsp;: aux charnières le meneur est le seul à arbitrer, donc son onglet fermé figeait la salle entière.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le sondage aux charnières du Battle Royale redemandait bien plus souvent qu'une fois par question.** Un client qui demandait la résolution d'une question pas encore due s'entendait répondre « reviens dans quatre secondes » au lieu de « reviens à ton échéance », et repartait à ce rythme jusqu'à la fin de la question — trois requêtes là où le mode en promet une, et c'est le cas ordinaire&nbsp;: le sondage repart tout de suite à chaque retour d'onglet et de réseau. Le serveur rend désormais la charnière visée tant que la question n'est pas due, et le repli d'arbitrage seulement au-delà. La garde qui borne ce délai côté navigateur raisonnait, elle, depuis les crans proposés aux hôtes — trente secondes — alors qu'une création en accepte soixante&nbsp;: elle rognait dès trente-neuf, et c'est désormais **son test** qui lit cette borne plutôt qu'un nombre recopié — la garde elle-même reste un plafond écrit en dur.",
      },
      {
        kind: "correctif",
        text: "En Battle Royale, **une réponse ne peut plus arriver avant que la question soit à l'écran.** Le départ d'une question y est daté en avance du balayage de la grille et du temps de lecture — jusqu'à une vingtaine de secondes à cinquante — et l'énoncé suivant voyage déjà avec la résolution du tour précédent&nbsp;: une requête forgée pouvait donc répondre juste, en zéro milliseconde, à une question que personne ne voit encore, et l'enjeu y est une vie. Le mode refuse maintenant tout temps écoulé négatif, sans tolérance&nbsp;: ses propositions ne sont pas encore affichées, il n'y a donc aucun clic à protéger. Ailleurs rien ne bouge — dans le Multijoueur classique comme en duel, un clic pendant le décompte reste une réponse très rapide, parce que les propositions y sont déjà là.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le dernier balayage d'une royale n'avait pas sa piste.** À cinquante, la grille finale demande douze secondes et demie pour se révéler et n'en recevait qu'une et demie&nbsp;: le projecteur serait parti pendant que les figures tombaient encore, au moment le plus important du mode — la dernière élimination et le vainqueur. La date du projecteur réserve maintenant ce balayage aux deux endroits qui ferment une royale — `arbitrerPartie`, `quitterPartie` —, et le champ qui dit au navigateur depuis quand la grille court la suit — les deux se défont l'un l'autre, et l'un sans l'autre donne l'inverse du résultat voulu. Un troisième endroit écrit ce même champ, `avancerReveal`, qui fait simplement avancer le projecteur d'une diapositive et n'a pas de balayage à réserver. **Un déploiement en pleine partie coûtera un balayage**&nbsp;: une royale qui se termine pendant la bascule a été datée d'un côté et relue de l'autre, et sa grille finale part douze secondes et demie à côté — sautée, ou attendue immobile, selon le sens. Aucun ordre de livraison ne l'évite, et il n'y a rien à migrer.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **l'en-tête de ce journal affirmait le contraire de la règle qu'il applique.** Il disait encore que les refontes internes n'y figurent pas, alors que tout y va désormais, outillage compris — c'est ce journal que deux personnes à deux fuseaux d'écart lisent pour savoir ce que l'autre a fait. Le tri de ce qui ne regarde que le chantier se fera avant la sortie, d'un coup et en connaissance de cause.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **deux entrées de cette même livraison affirmaient plus que ce que le code faisait, et une relecture les a reprises.** L'une disait que `PLAFOND_DE_CHARNIERE_MS` « lit maintenant la borne elle-même » — c'est son **test** qui la lit, la constante reste un nombre écrit en dur. L'autre comptait deux endroits où `revealStartedAt` s'écrit pour une royale, quand il y en a trois&nbsp;: `arbitrerPartie`, `quitterPartie`, et `avancerReveal` qui la réécrit à l'instant présent.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **la docstring de `PLAFOND_DE_CHARNIERE_MS` pouvait devenir fausse en silence.** Elle chiffre le pire cas légitime à la main (173 699&nbsp;ms) alors que son test n'assertait qu'une inégalité, avec plus de soixante secondes de marge&nbsp;: `MAX_TIMER_FACTOR`, `plafondDe(\"royale\")` ou les constantes de frappe pouvaient bouger sans que rien ne rougisse, et la marge élargie de cette tranche rendait cette dérive plus probable, pas moins. Un second test, **canari**, épingle désormais ce même calcul à l'égalité&nbsp;: lui seul rougit si l'une de ces constantes change, et c'est le signal qu'il faut réécrire la phrase à la main plutôt qu'un défaut à corriger dans le code.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **le serveur n'avait plus aucun plafond sur le délai qu'il annonce à un client en avance sur sa charnière.** Le correctif de la veille avait retiré à raison le plafond qui mordait sur la mauvaise branche, mais n'en posait aucun à la bonne place&nbsp;: un `questionStartedAt` absurde — le cas même que la garde du navigateur existe pour attraper — pouvait faire attendre CE client jusqu'à quatre minutes, en silence, sans échec réseau donc sans bandeau hors ligne pour le dire. La borne vit maintenant là où le dégât se produit&nbsp;: le chrono de la question, sa marge, la gigue du demandeur, plus le pire balayage (cinquante joueurs) et la plus longue lecture qu'un énoncé puisse imposer. Et une ligne de plus à la docstring de la charge de résolution&nbsp;: elle ne porte pas le départ du projecteur, et dit désormais comment l'écran de royale devra le recomposer plutôt que de le laisser redécouvrir la formule.",
      },
      {
        kind: "ajout",
        text: "En Battle Royale, **la galerie de figures passe de dix à cinquante**&nbsp;: de quoi repérer la sienne d'un coup d'œil dans la grille à cinquante joueurs, deux colonnes de vingt-cinq, sans que cinq silhouettes ne se répètent. Renard, panda, poulpe et les sept autres restent en tête de liste&nbsp;; quarante figures nouvelles couvrent le reste du monde animal, du hérisson au dinosaure. Rien ne bouge côté validation serveur, figure du bot ou clé de stockage partagée avec les réglages.",
      },
      {
        kind: "correctif",
        text: "**Le sélecteur de figure défile désormais, plutôt que de pousser l'écran hors de portée.** À cinquante figures, sa grille gagnait environ 350&nbsp;px de haut sur un téléphone&nbsp;: de quoi repousser le bouton qui lance la partie sous la ligne de flottaison, dans le salon du Multijoueur comme dans celui du duel, et faire défiler Options › Compte alors que la page y tenait pile à l'écran. `AvatarPicker` — partagé par les deux salons — et sa copie dans Options reçoivent la même hauteur maximale, de l'ordre de quatre rangées, avec défilement&nbsp;: le clavier et la manette y atteignent toujours les figures du bas, le focus faisant défiler son conteneur comme ailleurs dans le jeu.",
      },
      {
        kind: "correctif",
        text: "**Le dromadaire laisse sa place au phoque, dans la galerie de figures.** Chameau et dromadaire ne sont, par construction Unicode, que le même animal à une bosse près, dans les mêmes teintes brunes&nbsp;: à quarante-quatre pixels dans une grille de cinquante, c'était la seule chose qui les distinguait, alors que repérer la sienne d'un coup d'œil est toute la raison d'être de cette liste. Loup/chien et souris/hamster restent&nbsp;: ils diffèrent par la couleur, ce qui se voit à cette taille.",
      },
      {
        kind: "ajout",
        text: "En Battle Royale, **une table de cinquante se réunit sans réunir cinquante personnes**&nbsp;: quarante-neuf bots, soit sept exemplaires de chacun des sept caractères. Un exemplaire est un joueur entier&nbsp;— son nom («&nbsp;🤖&nbsp;Bip&nbsp;2&nbsp;»), sa figure, et son plan à lui&nbsp;: deux Bip d'une même partie ne répondent plus à la même milliseconde, avec le même verdict et la même certitude. Personne n'y porte la figure d'un autre, et c'est à cela que servaient les cinquante figures de cette même livraison. Le Multijoueur classique et les Playoffs restent à sept bots, un par caractère, avec exactement les mêmes noms et les mêmes figures qu'avant. Rien n'est encore jouable&nbsp;— le mode ne s'ouvre depuis aucun écran, et c'est la pièce qui manque pour que les parcours puissent enfin éprouver une royale&nbsp;— et rien à migrer&nbsp;: ces noms tiennent dans la colonne qui les portait déjà, et le premier exemplaire continue de s'appeler `bot:bip`.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **deux hasards d'un bot devaient devenir les siens, deux autres surtout pas.** Son plan&nbsp;— heure de réponse, verdict, certitude&nbsp;— et la mauvaise réponse qu'il choisit «&nbsp;à soi&nbsp;» se tirent désormais de l'exemplaire et non du caractère&nbsp;: sans ça les sept Bip d'une royale décidaient tous la même chose, et deux qui se trompaient chacun pour son compte cochaient la même proposition. La question-piège et la mauvaise réponse du troupeau, elles, ne portent toujours aucun identifiant de bot&nbsp;— c'est précisément ce qui fait qu'un piège attrape tout le monde d'un coup et que les moutons se retrouvent groupés. Les individualiser «&nbsp;par cohérence&nbsp;» aurait cassé les deux mécaniques&nbsp;; deux tests de longue date les gardent, et on a vérifié qu'ils rougissent bien quand on s'y essaie.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **trois verrous indépendants tenaient le Multijoueur à sept bots**, et il fallait les ouvrir tous les trois&nbsp;— la borne de création, la découpe de la liste des caractères, et le «&nbsp;plus personne à faire entrer&nbsp;» du bouton du salon, qui rendait la main au huitième. Ils dépendent maintenant du mode, comme le plafond de joueurs l'a fait avant eux&nbsp;: quarante-neuf en royale, sept ailleurs. Le nombre d'exemplaires est lui-même borné par les figures disponibles, et non l'inverse&nbsp;— ce qu'on ne saurait pas distinguer dans la grille ne s'assoit pas&nbsp;—, avec un test qui rougit le jour où le plafond d'une royale dépasserait la galerie.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **l'écran du Battle Royale a maintenant ses règles pures, hors React**&nbsp;— le prochain délai de sondage, l'adresse à interroger, l'avancement du balayage, et une ligne de grille commune aux spectateurs comme aux joueurs actifs. Ce dépôt n'a aucun harnais de rendu React&nbsp;: c'est le seul endroit de cet écran où un rouge sera jamais visible, d'où l'extraire avant le composant plutôt qu'après. Le défaut que ce chantier venait attraper&nbsp;: une charge «&nbsp;pas encore arbitré&nbsp;» ne porte aucun `elapsedMs`, et la confondre avec une résolution rend un délai `NaN`, que la garde des charnières convertit en son plafond de secours (8&nbsp;s) sans un mot&nbsp;— rien ne plante, le mode devient juste trois fois plus bavard, à un rythme qui ressemble à un fonctionnement normal. Rien d'encore jouable&nbsp;: le composant suit. Rien à migrer.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le panneau de question partagé (`TourDeQuestion`) sait maintenant taire trois choses que la royale n'a pas**&nbsp;— un total de questions (le tampon rallonge la liste en cours de partie, un «&nbsp;4/50&nbsp;» ferait reculer la barre sous les yeux du joueur), la certitude (la royale n'en mise pas), et donc les deux phrases qui n'existent qu'à cause d'elle&nbsp;— une saignée en points, que la royale n'a pas, et «&nbsp;la question reste ouverte&nbsp;», qu'elle ferme au chrono. Le composant sait aussi fermer les propositions une avance choisie sur l'échéance plutôt qu'à la seule certitude&nbsp;: la marge que `lib/multi/royale.ts` réservait déjà à «&nbsp;l'écran, pas ce fichier&nbsp;» pour qu'une réponse partie à l'heure mais arrivée en retard ne coûte pas une vie. Les trois sont des props optionnelles&nbsp;: les deux écrans qui utilisent déjà ce panneau — duel et Multijoueur classique — ne les passent pas, et rien n'y change. Rien d'encore visible en jouant&nbsp;: aucun écran de royale ne les branche encore. Rien à migrer.",
      },
      {
        kind: "correctif",
        text: "**« Rejoindre » sans code ne peut plus t'asseoir dans une partie d'un autre mode.** La recherche de la dernière salle ouverte ne regardait pas le mode de jeu&nbsp;: avec un Battle Royale ouvert quelque part, quelqu'un qui demandait une partie à plusieurs pouvait tomber dedans, et l'inverse. Le défaut était déjà écrit&nbsp;; il dormait en attendant la première royale. Outillage, au passage&nbsp;: les vies initiales sont désormais bornées comme les autres réglages de création, et un mode de jeu inconnu ne peut plus ouvrir un salon sans plafond — une création est une adresse qu'on peut appeler avec n'importe quelle valeur.",
      },
      {
        kind: "ajout",
        text: "**Le Battle Royale se joue.** Après trois semaines de mécanique invisible, le mode a sa porte et son écran&nbsp;: `/royale` règle le temps, les vies (1, 2, 3 ou 5) et le nombre de bots, `/royale/<code>` ouvre le salon, et la royale s'enchaîne jusqu'à ce qu'il ne reste qu'une personne debout. Une erreur coûte une vie, le silence aussi&nbsp;; à zéro vie on reste à table, et regarder la suite fait partie du jeu. Pas de score, pas de certitude à poser, pas de nombre de questions annoncé&nbsp;— la liste se rallonge d'elle-même, et la jauge du mode est le compte de qui est encore en lice. Le salon montre les places prises, à dix par rangée&nbsp;: à cinquante, les tuiles du Multijoueur poussaient le bouton de lancement hors de l'écran. **Aucune tuile dans le menu pour l'instant**&nbsp;— on y va par un lien direct, comme le Duel&nbsp;— et rien à migrer. À la fin&nbsp;: les vainqueurs, puis le classement des cinquante, des survivants aux éliminés du plus tardif au plus tôt, ex aequo partagés pour qui est tombé sur la même question. Pas de projecteur&nbsp;: c'est lui qui remettrait cinquante onglets à une requête par seconde, alors qu'un classement se calcule une fois. Une royale de six questions à dix joueurs a demandé dix-neuf requêtes en tout, salon compris.",
      },
      {
        kind: "ajout",
        text: "**En Battle Royale, deux colonnes de figures encadrent la question, et elles racontent le tour.** Vingt-cinq par côté à table pleine, chacune avec ses cœurs&nbsp;: entre deux questions, la grille se révèle une figure à la fois — celles qui perdent une vie tressaillent, celles qui tombent basculent et passent au gris, et personne ne disparaît de l'écran en sortant. Le balayage court sur l'horloge de la partie et non sur un compte de battements&nbsp;: un onglet laissé de côté qui revient retrouve la bonne figure au lieu de rejouer douze secondes en accéléré. Sur un téléphone, les deux colonnes deviennent une bande de cinquante figures au-dessus de la question. Deux choses se disent plutôt que de se découvrir&nbsp;: **entre deux questions, les figures ne bougent plus** — c'est le prix du silence qu'on a acheté au réseau, pas un écran figé&nbsp;; et le compte « en lice » de l'en-tête affiche déjà le chiffre d'après pendant que la grille révèle encore qui vient de tomber. Les colonnes s'écartent toutes les deux du haut de l'écran pour passer sous la barre système&nbsp;: sans ça, les premières figures étaient recouvertes des deux côtés, et le clic partait au bouton d'accueil ou au réglage du volume.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le gain annoncé du transport de la royale est mesuré, et il tient.** Le mode a enfin son parcours de bout en bout — une royale s'ouvre, s'assoit à dix, se lance, élimine et rend son classement&nbsp;; une autre vérifie qu'à zéro vie on reste bel et bien à table à regarder la suite&nbsp;; une troisième compte les requêtes au fil des questions, sur les deux rôles de la table, celui qui arbitre et celui qui ne fait que lire. Le compte annoncé — 3,2 requêtes par seconde à cinquante joueurs, là où le mode en demandait cinquante-trois — n'avait jamais été observé&nbsp;: refait à la main trois fois, jamais joué. Le voici mesuré à deux requêtes par joueur et par question, exactement ce qu'il supposait, soit 3,17 par seconde à cinquante. Un supplément apparaît, d'une requête par personne et par partie, au passage du salon à la première question&nbsp;: la charge du salon arrive une seconde trop tôt pour la charnière visée, et c'est écrit tel quel dans le code. Trois choses restent hors de portée d'un parcours et se regardent donc à l'œil&nbsp;: la synchronie du balayage d'un écran à l'autre, les onze secondes d'écran immobile quand chacun a répondu vite, et l'allure des animations — nos navigateurs de parcours n'ont pas les polices d'emoji et affichent des carrés. Rien à migrer.",
      },
      {
        kind: "ajout",
        text: "**Le Battle Royale a sa tuile, entre le Multijoueur et l'Entraînement.** Jusqu'ici, seul un lien direct y menait&nbsp;; c'est la première fois qu'on peut le trouver en jouant. Insérée entre les deux tuiles existantes plutôt qu'en tête&nbsp;: `data-gamepad-default` reste sur le Multijoueur, et la manette continue de s'y poser en arrivant sur Jouer plutôt que de glisser sur le mode qui vient de s'ajouter.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **un mode de jeu inconnu ne s'écrit plus du tout en base, et trois lectures cessent d'affirmer sans vérifier.** Le plafond du salon a son repli depuis la ligne ci-dessus, et il couvre tout ce qui se compte&nbsp;; ce qui manquait encore, c'est qu'un mot inventé passé à la création s'inscrivait tel quel dans la colonne du mode et y restait pour la vie de la partie, et que trois lectures le ressortaient par une assertion de type&nbsp;— `(p.modeDeJeu ?? \"classique\") as ModeDePartie` —, laquelle ne regarde pas la valeur. La création replie désormais sur le Multijoueur classique, une fonction de lecture unique remplace les trois assertions, et la liste des modes se tire du tableau des plafonds plutôt que d'une seconde énumération à tenir à jour. Repli et non refus des deux côtés&nbsp;: une partie qui existe se lit, et on ne peut pas refuser son mode à ceux qui y sont déjà assis. Deux notes de chantier&nbsp;: le défaut d'origine était pire que «&nbsp;un salon sans plafond&nbsp;» — l'écriture qui assoit un arrivant partait avec ce plafond vide et la base la refusait, donc personne n'entrait, dès le deuxième joueur&nbsp;; et CINQ tests d'entrée ont été retirés après mesure — les quatre écrits pour ce correctif, que le repli de `plafondDe` rendait verts sans lui, et celui de la tranche précédente, que cette normalisation-ci rendait vert à son tour. Les deux gardes se recouvraient assez pour s'annuler l'une l'autre à ce niveau-là&nbsp;; chacune reste épinglée par son test unitaire, appelé en direct, et vue rouge contre sa propre mutation.",
      },
    ],
  },
  {
    version: "0.48.0",
    date: "2026-09-26",
    heure: "09:24",
    pousseur: "Pierre",
    title: "Une royale ne s'arrête plus au bout de sa liste",
    entries: [
      {
        kind: "correctif",
        text: "**La liste des musiques qui n'arrive pas ne laisse plus de trace dans le journal des erreurs.** Ce composant vit dans la mise en page du menu, donc sa requête part à chaque connexion — et repart en vol quand on quitte l'écran. Sans filet, Firefox la rejetait&nbsp;: quatre-vingt-sept lignes de « NetworkError » à pile vide dans la table des erreurs, au point qu'une enquête sur une panne de l'Entraînement a pris ce bruit pour sa meilleure piste. Une garde de dépôt vérifie désormais que toute requête du navigateur dit quoi faire quand elle rate.",
      },
      {
        kind: "correctif",
        text: "**Playoffs à plusieurs&nbsp;: plus de « Manche suivante » sur un match déjà joué.** Entre la fin d'une manche et la seconde où le match s'en aperçoit, le classement proposait de lancer la suivante alors que le match était décidé&nbsp;: le bouton se grisait trois secondes et rien n'arrivait — et passer par le menu principal à cet instant quittait la partie sans demander confirmation. Le pied du classement lisait un état venu d'un autre relevé que celui qui l'avait fait apparaître&nbsp;; il attend maintenant que le match ait compté la manche avant de proposer quoi que ce soit.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **une partie de Battle Royale ne s'arrête plus au bout de sa liste de questions**. Elle se rallonge d'elle-même par lots de vingt, sans jamais reposer une question déjà posée, et ne se termine plus que sur le dernier debout — ou faute de vivier, ce qui reste un résultat et non une panne. Une royale n'est donc plus bornée à trente questions. Au passage, le corpus n'est plus relu en entier à chaque tirage&nbsp;: il est gardé une minute en mémoire, sans quoi cinquante tirages simultanés liraient cent soixante-quinze mille lignes en un instant. Rien n'est encore jouable&nbsp;: le transport puis l'écran suivent. Rien à migrer, cette étape ne touche pas au schéma.",
      },
      {
        kind: "correctif",
        text: "**Une royale que termine tôt le départ d'un adversaire ne traîne plus ses questions jamais posées.** Sans ce correctif, le projecteur aurait fait défiler jusqu'à vingt-trois diapositives vides, et le classement aurait compté trente questions pour une partie qui n'en avait joué que sept. Le défaut vivait dans un mécanisme sans écran ni route&nbsp;: rien ne s'en voit encore en jouant, mais c'est bien de jeu qu'il s'agit. Outillage, au passage&nbsp;: une aide de test reculait l'horloge sur le mauvais chrono et rendait trois tests capricieux — cinq échecs sur vingt-cinq exécutions avant, zéro sur cinquante après.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "Outillage&nbsp;: **un test du tampon de royale portait un nom qui ne disait plus ce qu'il vérifiait, et une assertion `>= 3` qui ne pouvait presque jamais rougir.** Le rallongement tombe dès la première charnière (trois questions, marge de cinq) et porte la liste à vingt-trois&nbsp;: l'épuisement du vivier que le titre prétendait garder n'était jamais atteint dans ce test — il l'est, mais ailleurs, dans `royale-tampon.test.ts`. Renommé pour dire ce qu'il vérifie vraiment, et l'assertion épingle désormais vingt-trois, le compte exact d'un lot plein sur le pool de démonstration. Un commentaire de `jeu.ts` et le plan du Battle Royale disaient encore qu'une royale ne s'arrête que sur une élimination&nbsp;: les deux corrigés pour dire aussi la fin par vivier à sec, et pourquoi une question ne se rejoue jamais dans la même partie — la clé unique sur les réponses le rend impossible, pas seulement indésirable.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **une question de royale se ferme désormais à son chrono, jamais avant ni après.** `questionCloseMulti` accorde une grâce de quarante-cinq secondes après l'échéance — faite pour laisser poser une certitude, que la royale ne mise jamais — et ferme plus tôt dès que tout le monde s'est engagé, ce qu'une table de bots fait toujours en écrivant leur certitude au même instant que leur réponse. Sans une règle propre à la royale, une question serait restée ouverte trois quarts de minute après l'heure visée, ou aurait fermé à un instant qu'aucun client ne peut prévoir&nbsp;: dans les deux cas, le futur sondage aux charnières — où le client ne reparle au serveur qu'à l'échéance qu'il vise — retomberait sur un sondage ordinaire. Première d'une dizaine d'étapes vers ce transport&nbsp;; rien d'encore jouable, et rien à migrer.",
      },
    ],
  },
  {
    version: "0.47.1",
    date: "2026-09-25",
    heure: "21:06",
    pousseur: "Pierre",
    title: "Le moteur sait compter des vies",
    entries: [
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le moteur sait désormais compter des vies et éliminer**, en vue du Battle Royale — une mauvaise réponse ou le silence coûtent une vie, à zéro on est éliminé mais on continue de regarder, et la partie s'arrête au dernier debout. Le plafond de joueurs devient propre au mode, pour que le Multijoueur garde ses huit places pendant que la royale monte à cinquante. Rien n'est encore jouable&nbsp;: l'écran et le transport suivent. Deux colonnes sur `partie` et deux sur `partie_joueur` (migrations 0010 et 0011, purement additives)&nbsp;: à appliquer avant de déployer.",
      },
    ],
  },
  {
    version: "0.47.0",
    date: "2026-09-25",
    heure: "19:30",
    pousseur: "Pierre",
    title: "Jouer ne propose plus que deux modes, et les Playoffs entrent dans la configuration",
    entries: [
      {
        kind: "changement",
        text: "**L'écran Jouer passe de quatre tuiles à deux&nbsp;: Multijoueur et Entraînement.** Le Duel en sort — on joue à deux dans le Multijoueur — et ses Playoffs avec lui. Quatre entrées pour deux façons de jouer se lisaient comme quatre choix à peser, là où deux d'entre eux n'étaient qu'un réglage de l'autre. Les écrans du duel restent servis et joignables par adresse directe.",
      },
      {
        kind: "changement",
        text: "**Les Playoffs sont devenus un format de la partie, en tête de l'écran Multijoueur&nbsp;: Rapide, BO3, BO5 ou BO7.** Ils avaient leur propre écran, atteint par un lien en bas de celui-ci. Le choix commande tout le reste — le libellé des questions, le programme des thèmes, le bouton, et jusqu'au code qu'on tape pour rejoindre.",
      },
      {
        kind: "correctif",
        text: "**La certitude ferme la question à l'instant du clic.** Le verrou attendait le retour du serveur — deux cents millisecondes pendant lesquelles les propositions d'une question déjà engagée se laissaient recliquer. En recliquer une remontait le panneau de certitude pour le désactiver aussitôt, et il ne se rouvrait plus de la question. Le défaut vivait dans l'écran de jeu partagé&nbsp;: le duel et le Multijoueur l'avaient aussi, mais seuls les Playoffs à plusieurs recliquaient assez vite pour y tomber.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage&nbsp;: **le parcours de la manette se joue désormais sur le Multijoueur** — menu, configuration, salon, une question et sa certitude — au lieu du duel, qui a quitté le menu. Il garde ce qu'il gardait&nbsp;: que chaque écran pose le curseur quelque part d'utile, ce qui vaut maintenant aussi pour le nouvel axe « Format ».",
      },
    ],
  },
  {
    version: "0.46.1",
    date: "2026-09-25",
    heure: "18:02",
    pousseur: "Tony",
    title: "L'arrivée des écrans se choisit",
    entries: [
      {
        kind: "changement",
        text: "**Plus rien n'arrive en rebondissant, et l'arrivée se choisit dans Options › Affichage.** Le « boing » avait été retiré, mais la chute qui rebondit (titres de l'accueil, cartes de question, propositions, en-têtes de salon) restait. Tout passe maintenant par une seule animation, au choix : posé (par défaut), fondu montant, glissé, zoom doux, coup de tampon, bascule — ou aucune. Un aperçu la rejoue à chaque choix, et elle s'applique dès le chargement de la page.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage : au Banc, **le décompte, la course des temps et la courbe n'annoncent plus de réglage de chute** — ils arrivent avec l'animation choisie dans Options, et le curseur ne bougeait plus rien.",
      },
    ],
  },
  {
    version: "0.46.0",
    date: "2026-09-25",
    heure: "15:05",
    pousseur: "Tony",
    title: "Les stickers se décollent, comme des vrais",
    entries: [
      {
        kind: "ajout",
        text: "**On décolle un sticker à la souris, comme un autocollant.** On saisit la carte près d'un coin et on tire : le coin se replie par-dessus, montre son dos, et suit le geste. Lâchée soulevée à plus d'un tiers — ou arrachée d'un coup sec —, elle part ; sinon elle se recolle. Un simple clic la décolle aussi, depuis le coin le plus proche ; le clavier et la manette, depuis le coin corné.",
      },
      {
        kind: "changement",
        text: "**Un sticker ne s'en va plus que décollé.** Plus de déchirure en deux, plus de fondu au bout de deux secondes : il reste collé jusqu'à ce qu'on l'enlève, et les suivants s'empilent par-dessus. Décollé jusqu'au bout, on le lâche — il tombe en tournant. Seules les annonces, « Manche 2 » et « Dernière question ! », se décollent toutes seules : restées collées, elles cacheraient la question.",
      },
      {
        kind: "changement",
        text: "**Un sticker survit à ce sur quoi il est collé.** Quand le projecteur se termine, ou qu'une scène du projecteur à plusieurs passe, les stickers encore collés s'en détachent et restent à l'écran, à leur place — même sur l'écran suivant — jusqu'à ce qu'on les décolle. Les autocollants du multijoueur et les macarons du duel se décollent de la même façon.",
      },
      {
        kind: "ajout", coulisses: true,
        text: "**Un vinyle transparent pour les stickers**, au choix dans le Banc (bloc Stickers, « Son vinyle ») et dans l'outil « Les pièces du reveal » : là où le sticker était blanc, on voit ce qu'il y a dessous, et son dos laisse voir l'impression à l'envers quand on le décolle.",
      },
      {
        kind: "changement",
        text: "**Le « boing » laisse sa place au « posé »** : les titres et les boutons arrivent un peu grands et penchés, puis se plaquent à leur place, comme un sticker pressé du pouce — sans rebond. Au Banc, l'entrée « rebond » et l'animation de macaron du même nom sont remplacées ; un profil qui les utilisait reçoit le posé.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage : **le profil servi aux joueurs coche « reste indéfiniment » et « s'empile »** — c'est la règle du jeu. Les deux cases et la durée du sticker restent au Banc pour essayer autre chose. La mécanique du décollement vit dans `components/stickers/pelable.tsx`, la planche des stickers détachés dans `lib/stickers/planche.ts`.",
      },
    ],
  },
  {
    version: "0.45.2",
    date: "2026-09-25",
    heure: "14:02",
    pousseur: "Tony",
    title: "Une passe d'audit : ce qui trichait, ce qui comptait double, ce qui ne faisait rien",
    entries: [
      {
        kind: "correctif",
        text: "**Playoffs à plusieurs : la manche suivante ne démarre plus pendant le projecteur de la précédente.** Elle naissait déjà lancée à la dernière réponse, si bien qu'en regardant le projecteur on arrivait sur une première question expirée — perdue par tout le monde, à chaque manche après la première. Elle se lance maintenant depuis le classement : le bouton « Manche suivante » est chez qui mène, les autres le voient attendre et suivent d'eux-mêmes, et au bout de trente secondes chacun peut la lancer à sa place.",
      },
      {
        kind: "correctif",
        text: "**Entre deux manches de Playoffs, partir par le menu demande de nouveau confirmation** — et le serveur l'apprend. La manche finie se déclarait « plus en cours » alors que le match continuait : on s'en allait sans un mot, et sa place restait réservée aux manches suivantes.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Les statistiques de Hyphe ne comptent plus une partie à chaque fois qu'on la rouvre.** Revoir un duel depuis « Mes parties », ou recharger l'écran de fin, la renvoyait. C'est désormais le serveur qui relit les réponses corrigées et ne range la partie qu'une fois par personne — il écrivait jusqu'ici ce que le navigateur lui affirmait.",
      },
      {
        kind: "correctif",
        text: "**Les questions ne reviennent plus d'une partie à plusieurs à l'autre, ni d'une manche à l'autre d'un même Playoffs.** La mémoire des dernières questions posées ne regardait que les duels ; elle compte maintenant les parties à plusieurs, et un match écarte d'office les questions de ses manches précédentes.",
      },
      {
        kind: "correctif",
        text: "**Plus de neuvième place à une table de huit.** Deux arrivées au même instant, ou un bot ajouté pendant qu'une personne rejoignait, pouvaient toutes deux prendre la dernière chaise.",
      },
      {
        kind: "correctif",
        text: "**La confirmation « Quitter la partie ? » dit ce que le départ coûte vraiment** : l'hôte d'un salon apprend qu'il fermera pour tout le monde, le dernier adversaire que la partie s'arrêtera. Et après avoir quitté une manche de Playoffs, « Nouvelle partie » ramène aux Playoffs plutôt qu'à la partie rapide.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Mode debug : les parties fabriquées ne se mêlent plus aux vraies.** « Ouvrir le reveal », « Ouvrir le récapitulatif » et « Jouer cette question » ajoutaient chacun un duel à l'historique, une victoire ou une défaite au bilan, de fausses erreurs à rejouer et des points de calibration. Elles restent listées dans l'onglet Système, et nulle part ailleurs.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Mode debug : le brouilleur réseau atteint enfin une partie.** Il ne valait que pour la page du debug et se retirait en la quittant — il n'avait donc jamais rien brouillé. Il suit maintenant l'onglet de page en page, une bande le signale partout où il agit, et « Rétablir le réseau » le retire sur place.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Mode debug, le reste de la passe** : « erreurs différentes » donne bien deux mauvaises réponses différentes dans une partie fabriquée ; le simulateur de Playoffs s'arrête au verdict comme le serveur et sait montrer un match en cours ; les chiffres « Parties » de l'onglet Corpus ne comptent plus les manches, la démonstration ni les réponses des bots, et ajoutent Playoffs et multijoueur ; les boutons d'écriture des profils du Banc sont grisés en production, avec la raison.",
      },
      {
        kind: "correctif", coulisses: true,
        text: "**Sécurité et robustesse côté serveur** : les réglages de création (chrono, nombre de questions, de manches, de bots) sont bornés quoi qu'on envoie — un chrono à zéro fermait chaque question à l'instant où elle s'ouvrait ; une certitude inconnue est refusée — elle rendait le score NaN ; et la connexion ne renvoie plus vers un autre site quand on lui passe `//adresse` comme page de retour.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage : **migration 0009, purement additive** — une table `stats_envoyees` et une colonne `debug` sur `duel_session`. À appliquer avec `npm run db:migrate` avant de déployer, avec les 0006 à 0008 si ce n'est pas déjà fait. `npm run purger` nettoie aussi les parties à plusieurs et les salons de Playoffs jamais joués, sans jamais toucher un match qui a une manche terminée.",
      },
    ],
  },
  {
    version: "0.45.1",
    date: "2026-09-25",
    heure: "15:20",
    pousseur: "Pierre",
    title: "Le chemin des migrations est écrit noir sur blanc",
    entries: [
      { kind: "changement", coulisses: true, text: "**Les parcours du duel sortent de la porte.** Ils pesaient 42 % du travail d'une poussée — plus que tout le reste réuni — pour un mode qui sort du menu&nbsp;: on joue à deux dans le Multijoueur, et le duel ne reste joignable que par un lien direct. Ils ne sont pas supprimés&nbsp;: `npm run e2e:duel` les rejoue le jour où il faudra savoir ce que le duel est devenu." },
      { kind: "changement", coulisses: true, text: "**Les usages du dépôt disent maintenant comment on choisit la base qu'on migre.** Ils demandaient de migrer « la base visée » sans dire que ce choix se fait par le fichier d'environnement, et qu'aucun n'est chargé par défaut&nbsp;: avec le mauvais, on migre le fichier local et la commande répond exactement la même phrase que pour la vraie. Le piège a coûté une manœuvre le 22 septembre&nbsp;; il est décrit, avec les deux lignes de commande et l'ordre à tenir quand une poussée touche au schéma." },
    ],
  },
  {
    version: "0.45.0",
    date: "2026-09-23",
    heure: "16:18",
    pousseur: "Tony",
    title: "Les Playoffs s'ouvrent à plusieurs",
    entries: [
      {
        kind: "ajout",
        text: "**Un nouveau format pour le Multijoueur : les Playoffs, meilleur des 3, 5 ou 7 manches, de deux à huit joueurs.** Depuis l'écran Multijoueur, un lien mène à un salon de match — code à partager, figures, bots à régler — où l'effectif se fige pour tout le match dès que l'hôte lance. Chaque manche se joue exactement comme une partie rapide, projecteur compris, et se conclut sur son propre classement avant d'enchaîner.",
      },
      {
        kind: "ajout",
        text: "**Le thème de chaque manche se règle comme au duel** : tiré au hasard et révélé au fil de l'eau, ou choisi manche par manche — le programme reste secret jusqu'à ce que la manche commence, même pour qui l'a composé.",
      },
      {
        kind: "ajout",
        text: "**Qui quitte une manche n'est pas ré-invité aux suivantes** — le match continue sans lui, comme une partie rapide, mais son départ compte pour de bon plutôt que d'une manche à l'autre.",
      },
      {
        kind: "changement", coulisses: true,
        text: "Outillage : `MultiPlay` gagne les mêmes prises que `DuelPlay` pour s'insérer dans un match (badge, pied de page, abandon, fin de projecteur) — sans rien changer pour une partie rapide. **Deux tables neuves et deux colonnes sur `partie` (migration 0008, purement additive) : à appliquer avec `npm run db:migrate` avant de déployer.**",
      },
    ],
  },
  {
    version: "0.44.1",
    date: "2026-09-23",
    heure: "15:30",
    pousseur: "Tony",
    title: "Des bots à la table n'empêchent plus d'inviter",
    entries: [
      {
        kind: "correctif",
        text: "**Choisir des bots en créant une partie ne lance plus la partie toute seule.** La version du matin le faisait dès qu'il y avait de quoi jouer — pratique pour jouer seul, mais ça fermait la porte à qui rejoignait ensuite : un salon à trois bots n'accueillait plus jamais personne d'autre, alors qu'il restait cinq places. « Lancer la partie » crée maintenant toujours le salon et s'arrête là, quel que soit le nombre de bots choisi ; c'est l'hôte qui décide quand tout le monde est là.",
      },
    ],
  },
  {
    version: "0.44.0",
    date: "2026-09-23",
    heure: "14:33",
    pousseur: "Tony",
    title: "Régler la partie, puis lancer",
    entries: [
      { kind: "changement", text: "**L'écran de création du Multijoueur tient en un seul geste.** Le nombre de bots à la table devient un réglage comme les autres — plus une porte à part, figée à sept — et un seul bouton, « Lancer la partie », le termine. Avec au moins un bot, la partie démarre aussitôt, sans passer par le salon ; sans bot, on retrouve le salon d'avant, le temps qu'un code circule." },
      { kind: "changement", text: "**Le salon garde ses boutons**, pour qui préfère régler la table à la main — ajouter ou retirer un bot, attendre un code — avant de la lancer soi-même." },
    ],
  },
  {
    version: "0.43.0",
    date: "2026-09-22",
    heure: "00:54",
    pousseur: "Tony",
    title: "On joue à huit",
    entries: [
      { kind: "correctif", coulisses: true, text: "**La commande qui migre la base dit enfin laquelle elle vise.** Elle ne charge aucun fichier d'environnement&nbsp;: sans en nommer un, elle échouait sur « aucune adresse posée » sans dire où les trouver — et en nommant le mauvais, elle migrait la base locale en répondant « Migrations de jeu appliquées », mot pour mot comme pour la vraie. Elle annonce maintenant LOCALE ou DISTANTE, et son message d'échec donne les deux commandes." },
      { kind: "ajout", text: "**Un nouveau mode, Multijoueur : de deux à huit, les mêmes questions en même temps.** On crée une partie, on partage le code — ou les autres rejoignent le dernier salon ouvert —, chacun choisit sa figure, et l'hôte lance dès qu'il a quelqu'un en face. Les questions se jouent exactement comme en duel : l'énoncé qui s'écrit, la certitude qui engage, la saignée passé le chrono. Un bandeau de figures montre qui réfléchit, qui s'évalue et qui a fini, sans rien dévoiler des réponses." },
      { kind: "ajout", text: "**Un projecteur pensé pour la foule.** Chaque question se rejoue en trois temps : les figures tombent sur la proposition qu'elles ont choisie, puis la bonne s'allume ; une ou deux vedettes ont droit à leur carte et à leur sticker ; enfin le classement se réordonne sous vos yeux. Quand deux bonnes réponses se jouent à moins d'une seconde, une course départage le photo-finish. L'hôte mène, et chacun peut filer au classement de son côté." },
      { kind: "ajout", text: "**Des stickers de groupe** — Envers et contre tous, Le troupeau, Éclair, Hécatombe, Carton plein, Remontada, Nouveau leader, Dégringolade — avec leurs raretés, collés sur la personne, la tuile ou la ligne qu'ils concernent. Un joueur parti n'est jamais montré du doigt." },
      { kind: "ajout", text: "**La partie se termine sur un classement** — un podium, le tableau des points, des bonnes réponses et du temps moyen, le cahier de classe (une gommette par joueur et par question), puis chaque question avec sa réponse et qui l'a trouvée." },
      { kind: "ajout", text: "**Des bots pour jouer seul, ou compléter la table.** La porte « Avec des bots » installe sept bots, chacun son caractère — Bip, rapide ; Pixel, qui le talonne ; Watt, qui parie toujours à fond ; Boulon et Octet, qui suivent le troupeau ; Circuit, lent mais rarement piégé ; Rouille, qui oublie parfois de répondre. Assez pour que le projecteur ait toujours quelque chose à raconter. Au salon, l'hôte en ajoute ou en retire." },
      { kind: "ajout", text: "**Quitter une partie à plusieurs ne l'arrête pas** : les autres continuent sans attendre, et on figure quand même au classement. Elle ne s'arrête que s'il ne reste qu'une personne." },
      { kind: "changement", text: "**Le point de vitesse garde sa règle à plusieurs** : il départage des bonnes réponses, il ne paie pas la course. Il faut être au moins deux à avoir juste, et il va au plus rapide — personne s'ils sont ex æquo. À égalité de points, le classement départage aux bonnes réponses, puis au temps moyen." },
      { kind: "changement", coulisses: true, text: "Outillage : le panneau de question du duel devient un composant partagé avec le Multijoueur, sans changer de rendu. **Trois tables et deux colonnes nouvelles dans la base de jeu (migrations 0006 et 0007, purement additives) : à appliquer avec `npm run db:migrate` avant de déployer.**" },
    ],
  },
  {
    version: "0.42.0",
    date: "2026-09-21",
    heure: "21:17",
    pousseur: "Pierre",
    title: "Le chrono cesse de fermer les questions",
    entries: [
      { kind: "correctif", text: "**Passé le temps imparti, la question reste jouable — comme promis.** C'est la règle annoncée depuis la 0.25.0 et répétée par le tuto&nbsp;: le chrono ne ferme pas la question, il commence à manger le score. L'arbitre, lui, refermait le tour d'un joueur resté muet dès la fin du chrono&nbsp;: on passait à la question suivante à la seconde exacte où la saignée aurait dû commencer à courir. Elle court maintenant, et on peut encore répondre pendant qu'elle court." },
      { kind: "correctif", text: "**La saignée se voit enfin quand on n'a pas répondu.** La phrase qui la chiffre vivait dans le panneau de certitude, qui n'existe pas tant qu'on n'a rien choisi&nbsp;: on lisait « Temps écoulé », on croyait la question finie, et on perdait des points sans rien en savoir." },
      { kind: "correctif", text: "**Les stickers ne se déchirent plus en boucle à la fin du projecteur.** Sur la dernière question, deux cartes coexistent — l'annonce et le verdict — et elles se partageaient une seule case mémoire&nbsp;: décoller la seconde rendait l'écran à la première, qui se redéchirait, sans fin. Chaque carte a désormais la sienne." },
      { kind: "changement", text: "**L'écran de jeu revient en haut.** Le centrage vertical essayé vendredi est retiré&nbsp;: l'œil part chercher la question là où elle était à la manche précédente, et elle avait bougé — la hauteur du bloc change avec la longueur de l'énoncé." },
      { kind: "correctif", text: "**La tête de lecture suit la dernière lettre écrite.** Elle était posée après la place réservée au reste de l'énoncé, donc deux ou trois lignes plus loin que ce qui s'écrivait." },
      { kind: "correctif", text: "**Les questions fleuves s'affichent en entier au projecteur.** Elles étaient coupées au bout de trois lignes, points de suspension compris&nbsp;: on rejouait une question dont on ne pouvait pas lire la fin. Le texte rapetisse maintenant avec la longueur plutôt que d'être tronqué." },
      { kind: "changement", text: "**Le cahier prend toute sa marge.** Il était plafonné à 232 pixels quelle que soit la largeur de l'écran&nbsp;: un écran large lui offrait le double sans qu'il en profite. Chaque feuille remplit sa bande, et son texte comme ses gommettes suivent." },
    ],
  },
  {
    version: "0.41.0",
    date: "2026-09-21",
    heure: "19:11",
    pousseur: "Tony",
    title: "Les stickers sortent plus ou moins rares",
    entries: [
      { kind: "ajout", text: "**Chaque sticker du projecteur a désormais une rareté, comme une carte à collectionner.** La plupart sortent communs ; de temps en temps un foil, au reflet bleu acier, ou un holographique, rayé de rouge et de bleu ; et de loin en loin — trois fois sur cent — un légendaire doré, avec son halo, ses étoiles et un tintement en plus. Le reflet se balance tout seul, puisque personne ne tient la souris au projecteur. Les deux joueurs voient la même rareté : elle se tire de la question et du titre, pas au hasard de chaque écran." },
      { kind: "changement", text: "**Les stickers passent en vinyle blanc, à contour blanc découpé**, comme de vrais autocollants — c'est sur ce blanc que les reflets se lisent." },
      { kind: "ajout", coulisses: true, text: "**Au Banc, la rareté d'un sticker se force** pour la régler, et le panneau affiche les chances de chacune." },
    ],
  },
  {
    version: "0.40.1",
    date: "2026-09-21",
    heure: "18:52",
    pousseur: "Tony",
    title: "Treize entrées au choix, et une manette qui tient ses fenêtres",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Au Banc, chaque bloc du projecteur choisit son entrée.** Elle était écrite une fois pour toutes dans son composant — le rideau pour l'énoncé, la chute pour le décompte, rien pour le tableau. Le panneau d'un bloc propose maintenant treize entrées en plus de celle d'origine : rebond, fondu, montée, chute, par la gauche ou la droite, zoom, coup de tampon, tourbillon, bascule, élastique, mise au point et secousse. Elles respectent le placement réglé, et les macarons les ont aussi dans leur liste." },
      { kind: "correctif", text: "**À la manette, la croix ne sort plus d'une fenêtre ouverte.** Elle cherchait sa cible dans tout l'écran : au bord du menu de pause, elle passait sur les boutons cachés derrière le voile, et A les activait sans qu'on les voie. Le tuto des points, lui, s'ouvrait sans même prendre le curseur." },
      { kind: "correctif", text: "**B referme la fenêtre ouverte au lieu de quitter l'écran.** Dans le menu de pause, il déclenchait le retour de l'écran du dessous ; au salon, il ouvrait « Quitter la partie ? » par-dessus le tuto ; et dans cette confirmation, il la redemandait au lieu de l'annuler. Échap l'annule aussi, désormais, au lieu d'empiler le menu de pause par-dessus." },
      { kind: "correctif", text: "**Au projecteur, A déroule la carte temps par temps, comme l'espace.** Le curseur se pose sur « Question suivante » : A cliquait donc ce bouton, qui coupe tout ce qui reste à voir, et l'hôte sautait chaque carte d'un seul appui." },
      { kind: "correctif", text: "**Le volume du menu de pause se règle à la manette**, comme celui de la barre : A n'y faisait rien, et ◀ ▶ quittaient le curseur au lieu de le déplacer." },
      { kind: "ajout", text: "**La croix fait défiler les longues pages.** Elle ne savait que sauter d'un bouton à l'autre : sur les Nouveautés, passé les filtres du haut, le journal entier restait inatteignable à la manette." },
      { kind: "changement", text: "**Le sticker « Pari perdu » se colle du côté de celui qui a perdu son pari.** Il tombait au milieu, au-dessus des deux colonnes, et il fallait lire son bandeau pour savoir de qui il parlait. Il se pose maintenant sur la colonne concernée — à gauche si c'est toi, à droite si c'est l'adversaire." },
    ],
  },
  {
    version: "0.40.0",
    date: "2026-09-21",
    heure: "20:32",
    pousseur: "Pierre",
    title: "Chaque joueur tient son cahier, dans la marge",
    entries: [
      { kind: "ajout", text: "**Les deux bandes vides de chaque côté du projecteur deviennent une feuille par joueur.** Une ligne par question, tracée d'avance&nbsp;: dès la première image, les dix numéros et leurs cases vides sont là — on lit un exercice à faire, plus un cadre resté vide. La feuille se remplit et ne se vide jamais." },
      { kind: "ajout", text: "**Ce qu'elle apporte, c'est la colonne des mises.** Le récapitulatif d'après-partie liste déjà chaque question avec sa justesse et ses points&nbsp;; la certitude annoncée, elle, n'était nulle part. Dix emojis alignés disent un tempérament d'un coup d'œil — et les macarons cessent de flotter dans le vide&nbsp;: ils s'ancrent sur la ligne qui les a mérités." },
      { kind: "changement", text: "**La feuille écrit APRÈS la question, jamais pendant.** Le regard doit rester au milieu&nbsp;: tant que la question n'est pas réglée, la ligne en cours ne porte que son numéro. Une fois le décompte passé, elle prend sa mise, sa coche ou sa croix, et un lavis vert ou rouge sur toute sa largeur." },
      { kind: "changement", text: "**Le macaron s'adapte désormais à la largeur de la feuille** au lieu de lui passer en travers. Et le cahier ne paraît qu'au-delà de 1440 pixels&nbsp;: en dessous, la marge n'existe plus, et c'est le compte des bonnes réponses au tableau des scores qui porte seul ce qu'un petit écran doit garder." },
      { kind: "ajout", coulisses: true, text: "**Le Banc le règle comme les autres blocs** — largeur, hauteur de ligne, taille des gommettes, texte, et le temps qu'il laisse au décompte avant d'écrire." },
    ],
  },
  {
    version: "0.39.3",
    date: "2026-09-21",
    heure: "20:19",
    pousseur: "Pierre",
    title: "Le tableau dit enfin combien de réponses on a trouvées",
    entries: [
      { kind: "ajout", text: "**Sous chaque score, le nombre de bonnes réponses.** Le total est pondéré par la mise&nbsp;: 23 contre 21 ne dit pas qui a trouvé le plus de réponses, et c'est pourtant la première chose qu'on se demande devant le projecteur. Le chiffre n'existait qu'au récapitulatif, l'écran d'après. Il ne compte que les questions déjà révélées — ailleurs il dirait le résultat d'une question que le projecteur fait encore attendre." },
    ],
  },
  {
    version: "0.39.2",
    date: "2026-09-20",
    heure: "12:31",
    pousseur: "Pierre",
    title: "Le piège qui a retenu une livraison en coulisses",
    entries: [
      { kind: "correctif", coulisses: true, text: "**La livraison d'hier a mis une nuit à sortir, pour une raison écrite nulle part.** Vercel juge le dernier commit du dossier d'où part le déploiement : quand c'est celui de l'autre personne, il refuse de construire et ne le dit que sur son tableau de bord. Ailleurs, tout a l'air normal — « Building… » sans fin, une réponse 200, pas une ligne de journal. Le piège est maintenant écrit dans les usages du dépôt, avec ce qu'il faut faire : déployer demande un commit de soi en tête." },
      { kind: "correctif", coulisses: true, text: "**Le verrou des dépendances repart de la bonne version.** Il était resté quatre livraisons en arrière ; npm le resynchronise tout seul, et la correction traînait dans la copie de travail sans jamais partir." },
    ],
  },
  {
    version: "0.39.1",
    date: "2026-09-19",
    heure: "16:05",
    pousseur: "Tony",
    title: "Le panneau « Temps » du Banc règle enfin la scène",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Au Banc, le panneau « Temps » ne réglait plus la scène.** L'appel qui construit le scénario d'une carte omettait le réglage affiché, et retombait donc toujours sur celui du jeu, figé — les curseurs bougeaient, la valeur changeait dans l'état, rien n'atteignait le projecteur. Le seul à s'être fait remarquer : « Dernière question ! » gardait sa fenêtre de 2,4 s quel que soit le curseur." },
    ],
  },
  {
    version: "0.39.0",
    date: "2026-09-19",
    heure: "15:40",
    pousseur: "Tony",
    title: "Le sticker se décolle proprement, et se pousse vraiment",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Au Banc, régler la place gardée par un sticker en dessous de la durée de son animation ne le faisait plus disparaître en plein fondu.** L'entrée et la sortie d'un sticker sont la même animation, à durée fixe : une fenêtre plus courte démontait la carte à pleine opacité, d'un coup, au lieu de la laisser finir de s'effacer. Elle se décolle maintenant comme au clic, jamais plus tôt que son animation ne l'a jouée." },
      { kind: "ajout", text: "**Un sticker peut rester affiché indéfiniment, ou s'empiler d'une question à l'autre au lieu d'être remplacé.** Coché, il s'accumule avec les précédents plutôt que de les effacer — de quoi voir grossir la pile au fil du duel." },
      { kind: "ajout", text: "**Tous les blocs de la scène peuvent maintenant s'incliner, pas seulement les macarons.** Un quatrième curseur — l'inclinaison — s'ajoute au décalage et à l'échelle ; le sticker penche même un peu par défaut, comme un autocollant posé à la main." },
      { kind: "changement", text: "**Le sticker a l'allure d'un vrai autocollant.** Une bordure crème en découpe et un coin qui se soulève légèrement, sans toucher aux rayons, au mot ni au bandeau." },
      { kind: "changement", coulisses: true, text: "**Décaler un bloc au Banc le déplace vraiment.** Le curseur allait jusqu'à 100 %, qui ne déplaçait un petit bloc — un sticker, un macaron — que d'à peu près sa propre largeur. Il va maintenant jusqu'à 300 %, largement de quoi traverser l'écran." },
    ],
  },
  {
    version: "0.38.0",
    date: "2026-09-19",
    heure: "10:10",
    pousseur: "Pierre",
    title: "Le projecteur raconte la question au lieu de l'afficher",
    entries: [
      { kind: "changement", text: "**Chaque question se dévoile dans l'ordre qui lui va.** Les annonces, les réponses et le verdict tombaient d'un seul bloc sur neuf scénarios sur onze : il n'y avait pas de suspense à préserver, il n'y en avait pas du tout. Chacun des quinze récits a maintenant sa suite. « Le désert » montre la chute avant la petitesse de la mise, « Double faute » ouvre sur le bluff et garde l'énoncé pour après, « Le duel serré » garde les mises pour après le verdict — la vitesse est son sujet, elle s'entend dans son rythme." },
      { kind: "correctif", text: "**La teinte de l'écran ne vend plus la mèche.** L'ambiance d'une carte vient de son scénario, et son scénario du résultat : on voyait du rouge — un pari qui s'effondre — pendant que l'énoncé s'écrivait encore. Elle n'arrive plus qu'au verdict. C'était la dernière fuite du projecteur ; le nom du temps fort et les macarons obéissaient déjà à la règle." },
      { kind: "ajout", text: "**Se taire a enfin son récit.** Une question que personne n'a tentée prenait trois temps pleins pour une carte vide, alors que c'est devenu le cas le plus coûteux du barème. Elle a le sien, et l'abandon d'un seul aussi : celui qui a joué passe en premier, et le vide d'en face reste à l'écran." },
      { kind: "ajout", text: "**Deux erreurs différentes ne se racontent plus comme une erreur commune.** La même mauvaise réponse des deux côtés est une question piégeuse, dont la chute est partagée ; deux réponses différentes sont deux joueurs perdus chacun de son côté, et le projecteur les déroule l'un après l'autre. Même chose quand rien ne sépare les deux joueurs — même seconde et même mise : tout tombe par paires, et seul le verdict départage." },
      { kind: "correctif", coulisses: true, text: "**Au Banc, passer d'un curseur à la scène n'éteint plus la désignation.** Survoler un bloc allume le réglage qui le pilote, et inversement — sauf que le geste envoie une arrivée ET un départ, que les deux navigateurs n'ordonnent pas pareil : le départ effaçait ce que l'arrivée venait de poser. Un départ ne défait plus que sa propre désignation." },
      { kind: "changement", coulisses: true, text: "**Les temps du projecteur se règlent tous, et non plus deux.** Dix-sept curseurs appartenaient en propre à deux scénarios ; les onze autres n'avaient rien à régler. Un temps nomme désormais ce qu'il pose — une annonce, deux annonces, le verdict — et les quinze récits y puisent. Le Banc en compte sept au lieu de dix-sept." },
    ],
  },
  {
    version: "0.37.3",
    date: "2026-09-18",
    heure: "20:36",
    pousseur: "Pierre",
    title: "Le jeu se tient au milieu de l'écran",
    entries: [
      { kind: "changement", text: "**L'écran de jeu est centré, au lieu d'être collé en haut.** La question, les propositions et la certitude tenaient dans le tiers supérieur — deux cents pixels de vide en dessous. Même chose à l'entraînement. Une question trop longue repart du haut plutôt que de déborder par les deux bouts." },
      { kind: "correctif", text: "**L'énoncé ne remet plus la page en page à chaque lettre.** Le paragraphe grandissait d'une ligne à trois au fil de la frappe ; une fois l'écran centré, chaque lettre déplaçait aussi tout le bloc, soixante fois par seconde. La fin de l'énoncé est désormais déjà là, invisible, et tient sa place dès la première lettre." },
      { kind: "changement", text: "**Les fenêtres se referment par une croix, en haut à droite.** Un bouton « Fermer » écrit en toutes lettres se lit, donc se confond avec les autres boutons de la fenêtre — qui, eux, demandent une décision. « Reprendre » et « Quitter » restent des mots : ils ne referment pas, ils tranchent." },
    ],
  },
  {
    version: "0.37.2",
    date: "2026-09-18",
    heure: "18:20",
    pousseur: "Tony",
    title: "Trois curseurs du Banc se mettent enfin à servir",
    entries: [
      { kind: "correctif", coulisses: true, text: "**« Texte des scores » et « texte des colonnes » agissent enfin.** Les deux posaient bien leur valeur sur le bloc, mais ce qu'il y a dedans — le score, le nom du joueur, la mise — portait des tailles absolues, qui n'héritent de rien. On tournait deux curseurs sans que rien ne bouge, ce qui est pire que deux curseurs absents." },
      { kind: "correctif", coulisses: true, text: "**Le décompte se laisse enfin déplacer.** Son animation d'entrée anime la même propriété que le placement et la fige en dernière image : elle lui prenait la main, et ses trois curseurs ne déplaçaient rien. L'animation et le placement composent maintenant sur le même élément, au lieu de se disputer la propriété." },
      { kind: "ajout", coulisses: true, text: "**Un sticker peut rester posé pendant qu'on le règle** : une case le garde à l'écran quelle que soit la frise. Sa fenêtre dure quelques secondes, son animation moins encore — sans ça, il fallait reposer la frise dessus après chaque curseur touché." },
      { kind: "changement", coulisses: true, text: "**Les blocs disent mieux ce qu'ils sont** : les capsules des réponses, le tableau des scores, le décompte des points, le graph. Et le sticker ne promet plus ce qu'il ne tient pas — « la place gardée au sticker » réserve son temps, c'est son animation qui décide de combien de temps on le voit." },
      { kind: "changement", coulisses: true, text: "**Revenir à la liste des blocs se fait par une flèche**, à l'endroit où l'œil la cherche, au lieu d'un « tous les réglages » qui nommait la destination plutôt que le geste. L'onglet « Changements » s'appelle maintenant « Modifications »." },
    ],
  },
  {
    version: "0.37.1",
    date: "2026-09-18",
    heure: "17:59",
    pousseur: "Pierre",
    title: "Le projecteur peut enchaîner tout seul",
    entries: [
      { kind: "ajout", text: "**Une bascule « Auto », contre le bouton « Question suivante ».** Dix questions, c'était neuf relances à la main pour une séquence qui se déroule déjà toute seule entre deux clics. Le réglage est retenu sur l'appareil. **La dernière carte garde son clic** : « Voir le résultat » emmène les deux joueurs au récapitulatif, et cette sortie-là se décide." },
    ],
  },
  {
    version: "0.37.0",
    date: "2026-09-18",
    heure: "17:25",
    pousseur: "Pierre",
    title: "La courbe raconte enfin le renversement",
    entries: [
      { kind: "ajout", text: "**Le salon explique comment on marque des points.** Trois pages, dont celle qui manquait vraiment : l'échelle de certitude est **asymétrique** — « les yeux fermés » rapporte +2 mais coûte −5, et une question ratée les yeux fermés ne rapporte alors rien du tout. Rien dans le jeu ne le disait ; on le découvrait en perdant. Les chiffres du tuto sont lus dans le barème, jamais recopiés." },
      { kind: "correctif", text: "**La courbe surgit maintenant sur TOUT renversement.** Elle n'était posée que par le scénario « dépassement », qui est le dernier servi : un renversement qui était aussi un pari perdu ou une même mise n'avait pas de courbe — c'est-à-dire précisément les cas où elle a quelque chose à montrer." },
      { kind: "changement", text: "**Le graphe ressemble enfin au jeu.** Le croisement est nommé — « Pierre passe devant » — au lieu d'un trait pointillé anonyme ; l'échelle colle au score au lieu de monter au palier suivant, qui tassait les deux courbes dans le tiers bas ; les courbes se dessinent en arrivant, et un dégradé les habille." },
      { kind: "ajout", text: "**Survoler la courbe donne le détail d'une question** : le repère s'aimante sur la plus proche et affiche les deux scores à cet instant. Au doigt, un appui fait la même chose." },
    ],
  },
  {
    version: "0.36.0",
    date: "2026-09-18",
    heure: "16:36",
    pousseur: "Pierre",
    title: "Une question reste à l'écran le temps qu'on la lise",
    entries: [
      { kind: "changement", text: "**L'énoncé ne s'affiche plus trois secondes, quelle que soit sa longueur.** Il s'écrit à vingt caractères par seconde — de quoi lire en même temps — puis **deux secondes de silence** avant que les propositions et le chrono n'arrivent. Une question d'une ligne attend 4 s au lieu de 3 ; une de six lignes, 8 s au lieu de 3. On y mesurait la vitesse de lecture autant que le savoir." },
      { kind: "changement", text: "**Même rythme à l'entraînement**, qui partage ce temps de lecture avec le duel." },
    ],
  },
  {
    version: "0.35.3",
    date: "2026-09-18",
    heure: "16:02",
    pousseur: "Pierre",
    title: "Le temps de réponse ne se lit plus que dans la course",
    entries: [
      { kind: "changement", text: "**Le temps mis à répondre quitte la carte de chaque joueur.** Il s'y affichait sous la réponse, alors que la course le raconte quelques secondes plus tard : deux endroits pour la même information, et le plus discret arrivait le premier." },
      { kind: "changement", text: "**La course nomme d'abord la personne** : « Pierre a été plus rapide de 2,0 s », au lieu de « 2,0 s d'avance pour Pierre » — et elle ne donne plus le point de vitesse, que le décompte juste en dessous porte déjà." },
      { kind: "changement", text: "**Tous les points du décompte se lisent dans une pastille de couleur** : or pour ce qui rapporte, rouge pour ce que le temps reprend. Seul le point de vitesse en avait une, et elle était ailleurs." },
    ],
  },
  {
    version: "0.35.2",
    date: "2026-09-18",
    heure: "14:08",
    pousseur: "Tony",
    title: "Le sticker attend qu'on le regarde",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Au Banc d'essai, un sticker d'annonce ne s'efface plus tout seul.** Son animation raconte toute la vie de la carte — elle paraît, tient, puis s'efface — et elle courait sur l'horloge du navigateur : on arrêtait la frise pour régler la carte, et deux secondes et demie plus tard elle avait disparu, frise immobile. Elle est maintenant **posée par la frise** plutôt que déclenchée par elle, comme la course des temps et le décompte : une graduation donne toujours la même image. Rien ne change en partie, où c'est bien l'horloge qui doit commander." },
    ],
  },
  {
    version: "0.35.1",
    date: "2026-09-15",
    heure: "19:18",
    pousseur: "Tony",
    title: "Cinq macarons de plus sortent de l'ombre",
    entries: [
      { kind: "ajout", text: "**Cinq autocollants situationnels rejoignent la série au projecteur** : yeux fermés (une certitude annoncée au maximum), les deux (tout le monde juste), personne (tout le monde faux), pari perdu, et en tête (un changement de tête). Ils existaient déjà dans le code depuis un moment, en attente d'être activés." },
    ],
  },
  {
    version: "0.35.0",
    date: "2026-09-15",
    heure: "17:06",
    pousseur: "Pierre",
    title: "Se taire ne rapporte plus rien",
    entries: [
      { kind: "changement", text: "**Une question laissée sans réponse ne vaut plus sa base de 5.** Elle vaut zéro, et la saignée prend par-dessus ce qu'elle trouve. La base récompense d'avoir joué la question : se taire ne la mérite pas — et surtout, elle posait un plancher. Une fois à cinq points, chaque silence reprenait ces cinq points et les rendait aussitôt, donc ne coûtait plus rien : une partie de dix questions dont sept muettes perdait vingt-cinq points à la première et zéro aux six suivantes. Le score descend maintenant jusqu'à zéro, et s'y arrête — il ne devient jamais négatif." },
      { kind: "changement", text: "**Même règle à l'entraînement**, qui partage le barème du duel." },
      { kind: "correctif", coulisses: true, text: "**Les parcours ne dépendent plus de ce qui est branché sur la machine.** Une manette réelle — il y en a deux sur la machine de développement — envoyait « retour » en pleine partie, la fenêtre « Quitter la partie ? » s'ouvrait par-dessus, et le parcours cliquait dans le vide. Une poussée a été refusée pour ça, sur du code parfaitement sain." },
    ],
  },
  {
    version: "0.34.2",
    date: "2026-09-15",
    heure: "16:54",
    pousseur: "Pierre",
    title: "Les Playoffs rattrapent leur retard sur le duel",
    entries: [
      { kind: "correctif", text: "**Une salle de Playoffs qui n'arrive pas le dit.** La bannière « Connexion perdue » n'était montée que dans un écran sur quatre — ni au chargement, ni au résumé du match, ni sur « Préparation de la manche… », qui est pourtant celui où l'on attend le serveur." },
      { kind: "correctif", text: "**Les Playoffs respectent enfin le réglage des effets sonores.** C'était le seul écran du jeu à l'ignorer : le sticker entre deux manches et le verdict du match se jouaient même effets coupés. Le réglage n'a plus qu'une porte, et un garde empêche le prochain écran de l'oublier." },
      { kind: "changement", coulisses: true, text: "**Lire un match dont on n'est pas demande son droit d'abord**, comme la salle de duel depuis hier : l'état entier — toutes les manches, toutes leurs notes — se calculait avant que le refus ne tombe." },
      { kind: "changement", coulisses: true, text: "**Un parcours joue désormais un BO3 de bout en bout.** Le second mode de jeu n'en avait qu'un, qui ne quittait pas le formulaire de création : rien ne vérifiait en jouant la transition entre deux manches, le bandeau des manches ni le résumé du match." },
    ],
  },
  {
    version: "0.34.1",
    date: "2026-09-15",
    heure: "16:04",
    pousseur: "Pierre",
    title: "Le projecteur tourne au même rythme pour les deux",
    entries: [
      { kind: "correctif", text: "**Vous ne regardiez pas la même chose au même instant.** Le rythme du projecteur était réglé par appareil, mais il divisait une horloge partagée : entre « Rapide » et « Posé », l'un lisait deux fois plus loin dans la carte que l'autre — et comme c'est l'hôte qui passe à la question suivante, quand SON écran a fini, l'autre en perdait plus de la moitié, à chaque carte. Le rythme est désormais celui de la partie, posé par la personne qui lance le projecteur." },
      { kind: "changement", text: "**L'écran Options le dit maintenant** : le réglage vaut pour ce que tu lances. Ailleurs — banc d'essai, projecteur regardé seul — il sert directement, comme avant." },
    ],
  },
  {
    version: "0.34.0",
    date: "2026-09-15",
    heure: "14:48",
    pousseur: "Pierre",
    title: "La salle de duel ne dépend plus de ta pendule",
    entries: [
      { kind: "changement", text: "**Le chrono d'une question ne se lit plus sur l'horloge de ta machine.** L'écran comparait une date du serveur à l'heure du navigateur : une pendule fausse décalait la phase, la barre, le verrou des propositions et le temps annoncé en retour — en retard, l'écran croyait qu'il restait du temps pendant que le serveur refusait les réponses en silence ; en avance, la question paraissait expirée d'emblée. Le serveur envoie désormais une durée, comme il le faisait déjà pour le projecteur." },
      { kind: "correctif", text: "**Une réponse perdue en route ne verrouille plus le duel.** Le garde-fou contre les doubles envois ne se relevait qu'en cas de succès : après une coupure, les propositions restaient cliquables et ne faisaient plus rien, pour le reste de la partie. La tuile choisie se retire aussi, plutôt que d'afficher une réponse que le serveur n'a jamais reçue." },
      { kind: "correctif", text: "**Une salle qui n'arrive pas le dit.** La bannière « Connexion perdue » était montée sous l'écran de chargement : ouvrir un duel hors ligne donnait un chargement muet, pour toujours. Et les six gestes de la salle — se mettre en place, choisir sa figure, poser sa certitude, lancer et dérouler le projecteur — nomment ce qu'ils tentaient quand ils échouent." },
      { kind: "correctif", text: "**« Quitter » demande confirmation, et dit ce que ça coûte.** Un clic mettait fin au duel des deux joueurs, sans retour possible. Au passage : le bouton était **recouvert par le panneau des réglages** sur un écran de 1280 — le clic allait au volume." },
      { kind: "changement", coulisses: true, text: "**Lire une salle dont on n'est pas demande son droit d'abord.** L'état entier se calculait avant que le refus ne tombe." },
    ],
  },
  {
    version: "0.33.5",
    date: "2026-09-15",
    heure: "13:29",
    pousseur: "Pierre",
    title: "Les macarons n'ont plus qu'une porte",
    entries: [
      { kind: "changement", coulisses: true, text: "**Au Banc, un macaron se règle d'un seul endroit.** Il en avait deux qui se masquaient l'un l'autre : le cliquer sur la scène ouvrait son emoji, son côté et son déclencheur — sans sa taille ni son balancement ; le choisir dans la liste des blocs ouvrait sa taille — sans son emoji. Le panneau du bloc porte maintenant les deux, ce que les macarons ont en commun puis celui qu'on désigne, et l'onglet « Macarons » disparaît : c'est un bloc de la scène comme les neuf autres." },
    ],
  },
  {
    version: "0.33.4",
    date: "2026-09-15",
    heure: "12:41",
    pousseur: "Pierre",
    title: "Le projecteur compte comme le jeu",
    entries: [
      { kind: "correctif", text: "**Le projecteur annonçait un score que la partie ne comptait pas.** Le tableau, la courbe et la liste du récapitulatif additionnaient les points bruts de chaque question — sans la saignée, qui se prélève sur le score et non sur la question. Un duel pouvait s'afficher 62 à 44 au projecteur, puis 41 à 44 au récapitulatif : **le dernier sticker couronnait qui avait perdu**. Un seul cumul désormais, celui du barème." },
      { kind: "correctif", text: "**Un sticker décollé emportait un autre sticker, plus tard dans la partie.** Le projecteur retenait le titre de la carte, or les titres se répètent — « Personne », « Pari perdu », « Photo-finish ». Dans un duel de dix questions, cliquer une carte en supprimait une autre **neuf fois sur dix**. Une carte appartient maintenant à sa question." },
      { kind: "changement", coulisses: true, text: "**Au Banc, la course des temps et le décompte se parcourent enfin.** Ils s'animaient depuis leur apparition : tirer le curseur dessus ne montrait que la fin, soit 36 % de la durée d'une question — précisément les deux blocs dont le Banc règle le rythme. Et le décompte y affiche ses termes, qu'il laissait vides." },
      { kind: "correctif", coulisses: true, text: "**Les macarons se désignent sur la scène du Banc**, comme les neuf autres blocs ; et le sticker ne s'y entoure plus en triple." },
    ],
  },
  {
    version: "0.33.3",
    date: "2026-09-15",
    heure: "12:10",
    pousseur: "Pierre",
    title: "Ne pas répondre ne coûte plus tout",
    entries: [
      { kind: "changement", text: "**Une question laissée sans réponse décompte, elle n'efface plus.** Le score accumulé repartait de la base : à cent points, se taire en coûtait quatre-vingt-quinze quand se tromper n'en coûtait que cinq. Le temps prend maintenant ce qu'il a eu le temps de manger — la saignée de la grâce entière, plafonnée par ce qu'on possède. Un petit score y passe toujours en entier ; un gros n'y laisse que quarante-cinq points. Même règle à l'entraînement." },
      { kind: "correctif", text: "**Le bot était puni d'avoir répondu.** Il écrit sa réponse et sa certitude d'un seul geste, mais ne datait pas son engagement : l'arbitre le rattrapait comme un joueur resté muet et l'estampillait quarante-cinq secondes plus tard. Il y perdait la saignée à chaque question — cinq bonnes réponses lui valaient quinze points au lieu de soixante-cinq —, ne pouvait plus jamais gagner le point de vitesse, et le projecteur annonçait « Répondu en 83 s » sur une question de 38." },
      { kind: "correctif", text: "**Cinq parties de démonstration vidaient la mémoire des questions déjà posées.** Elles tirent dans leur propre lot, mais occupaient les cinq places de la fenêtre : le duel suivant pouvait reprendre les questions du précédent." },
      { kind: "changement", coulisses: true, text: "**Une manche de Playoffs terminée n'est plus renotée chaque seconde.** La salle rechargeait les réponses de toutes les manches jouées à chaque relevé — cent quarante réponses par seconde et par joueur en fin de match — pour un verdict qui ne changera plus." },
    ],
  },
  {
    version: "0.33.2",
    date: "2026-09-15",
    heure: "11:21",
    pousseur: "Pierre",
    title: "Le duel se range par métier",
    entries: [
      { kind: "changement", coulisses: true, text: "**Le moteur du duel tenait dans un fichier de mille lignes et trente exports** — la création, le salon, les réponses, le projecteur, l'arbitre et la lecture — qu'on ouvrait pour en changer un seul. Il est découpé par métier, et l'ancien nom reste comme façade : rien à retoucher ailleurs." },
      { kind: "changement", coulisses: true, text: "**La musique quitte la salle de duel.** Sept états, quatre effets et deux lecteurs vivaient au milieu d'un composant qui gère déjà le sondage, le chrono, les réponses et quatre écrans. Le mélange de Fisher-Yates, lui, était écrit trois fois." },
    ],
  },
  {
    version: "0.33.1",
    date: "2026-09-15",
    heure: "11:06",
    pousseur: "Pierre",
    title: "Regarder un match ne le pousse plus",
    entries: [
      { kind: "changement", coulisses: true, text: "**Lire l'état d'un match ne le fait plus avancer.** La création de la manche suivante se déclenchait au milieu d'une fonction que la salle interroge chaque seconde : l'arbitrage était multiplié par le nombre de lecteurs, et on ne pouvait pas observer un match sans le pousser. Le duel avait défait ce nœud ; les Playoffs suivent." },
      { kind: "changement", coulisses: true, text: "**Les quatre portes d'entrée — avec code et sans, duel et Playoffs — partagent enfin leur règle.** Elles étaient écrites deux fois à la table près, et avaient divergé : c'est exactement là que la garde manquante s'était glissée." },
    ],
  },
  {
    version: "0.33.0",
    date: "2026-09-15",
    heure: "10:56",
    pousseur: "Pierre",
    title: "Le projecteur ne se répète plus, et les trois écrans s'alignent",
    entries: [
      { kind: "correctif", text: "**L'hôte qui tapait son propre code devenait son propre invité.** Un seul compte des deux côtés, une seule ligne de réponse par question, et un duel qui ne se jouait plus. Le raccourci sans code s'en gardait déjà ; celui avec, non." },
      { kind: "correctif", text: "**Un duel ou des Playoffs terminés ne s'abandonnent plus.** Le projecteur et le récapitulatif se lisent dessus : les faire passer en « abandonné » les rendait inaccessibles, aux deux joueurs et sans retour." },
      { kind: "correctif", text: "**Un code ne fait plus entrer dans une salle morte** — abandonnée ou déjà jouée. Celui qui est déjà dans la partie, lui, y revient toujours." },
      { kind: "changement", coulisses: true, text: "**Le projecteur ne renvoie plus le détail de fin de partie à chaque seconde.** Il pèse 91 % de l'état et ne change plus une fois la partie finie : c'était près de deux mégaoctets d'octets identiques par joueur et par projecteur. La salle le réclame une fois et le garde." },
      { kind: "changement", text: "**Duel, Playoffs et Entraînement rangent leurs écrans de la même façon** : les réglages d'abord, le bouton qui lance en bas. On ne cherche plus le geste final d'un écran à l'autre." },
      { kind: "changement", text: "**Le programme des Playoffs se choisit en boutons**, comme tous les autres réglages. Une flèche cachait à l'autre mode qu'il existait — le texte dessous devait le dire à sa place." },
    ],
  },
  {
    version: "0.32.1",
    date: "2026-09-15",
    heure: "10:11",
    pousseur: "Pierre",
    title: "Le Banc dit ce qu'on a changé",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Un onglet « Changements ».** Une soirée de réglage, c'est quatre-vingts curseurs qu'on peut tourner et une dizaine qu'on a tournés : au bout d'une heure la question n'est plus « où est le réglage » mais « qu'est-ce que j'ai touché ». La liste le dit, avec l'avant et l'après — et permet de remettre UNE valeur sans défaire les autres." },
      { kind: "ajout", coulisses: true, text: "**Un onglet « Blocs ».** Les dix blocs de la scène, listés : on atteint enfin ceux qui n'y sont pas en ce moment — la course des temps, la courbe, un sticker. Il remplace « Placement », qui alignait trente curseurs sans dire à quoi ils appartenaient." },
      { kind: "correctif", coulisses: true, text: "**L'énoncé ne s'écrit plus tout seul au Banc.** La machine à écrire comble l'attente entre deux nouvelles du serveur en avançant sur sa propre horloge — ce qu'il faut en partie. Ici on se plaçait au début du reveal, on regardait ailleurs, et six secondes plus tard il était écrit en entier sans que la frise ait bougé." },
    ],
  },
  {
    version: "0.32.0",
    date: "2026-09-15",
    heure: "09:33",
    pousseur: "Pierre",
    title: "Debug en quatre portes, et trois curseurs qui servent enfin",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Trois curseurs du Banc ne changeaient rien à ce qu'on regardait.** La fenêtre d'un sticker et les deux temps de la frappe étaient lus sur le profil livré, hors du composant : on les tournait, le profil changeait, la scène restait la même. Trois curseurs pour rien, c'est-à-dire pire que trois curseurs absents." },
      { kind: "correctif", coulisses: true, text: "**Le Banc dessinait deux couches de macarons** — celle du brouillon dans le cadre, et celle du profil livré par-dessus toute la page." },
      { kind: "ajout", coulisses: true, text: "**Quatre temps du reveal entrent dans le profil** : le décalage entre les deux additions, le pas de l'addition, la durée de la course des temps et son plancher. Ils vivaient en dur dans trois composants — le Banc existe pour régler le rythme du reveal, et ceux-là demandaient encore d'éditer le code." },
      { kind: "changement", coulisses: true, text: "**Debug passe de neuf onglets à quatre** : Régler, Éprouver, Corpus, Système. Trois se recouvraient — « Projecteur » et « Récapitulatif » étaient le même formulaire au bouton près, « Corpus » et « Questions » deux vues du même sujet. Les quatre outils d'épreuve se choisissent dedans, un à la fois, et toutes les anciennes adresses continuent de mener où elles menaient." },
      { kind: "correctif", coulisses: true, text: "**Le debug ne paie plus les huit comptages du corpus sur tous ses onglets**, Banc compris — c'est-à-dire là où ils ne servaient à rien." },
    ],
  },
  {
    version: "0.31.4",
    date: "2026-09-14",
    heure: "23:41",
    pousseur: "Pierre",
    title: "Ce qui est vert part en ligne",
    entries: [
      { kind: "changement", coulisses: true, text: "**Le déploiement suit la poussée**, dès que les vérifications sont vertes. Le geste reste séparé — une poussée refusée ne déploie rien — mais il n'attend plus qu'on le demande." },
      { kind: "correctif", coulisses: true, text: "**La commande de déploiement marchait sur un outil absent** : elle appelait `vercel` en supposant qu'il soit installé sur le poste. Elle le télécharge maintenant à la version épinglée, comme le faisait l'ancienne intégration continue." },
    ],
  },
  {
    version: "0.31.3",
    date: "2026-09-14",
    heure: "23:29",
    pousseur: "Pierre",
    title: "Le décompte et les stickers se règlent aussi",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Le décompte est un bloc comme les autres** : il se clique sur la scène, porte son placement, et les temps qui font courir l'addition le désignent enfin — ils montraient le tableau, qui ne fait que suivre." },
      { kind: "correctif", text: "**Le décompte prend les couleurs du profil.** Ses deux teintes étaient écrites en dur : on réglait « ta couleur », toute la scène suivait, et l'addition restait bleue." },
      { kind: "ajout", coulisses: true, text: "**Les stickers ont leur onglet**, comme les macarons. On ne pouvait les régler qu'en cliquant l'un d'eux sur la scène — encore fallait-il qu'il y en ait un à l'écran, or « Dernière question ! » ne paraît que sur la dernière question et pendant deux secondes." },
    ],
  },
  {
    version: "0.31.2",
    date: "2026-09-14",
    heure: "23:20",
    pousseur: "Pierre",
    title: "Le jeu s'affiche pareil partout",
    entries: [
      { kind: "changement", text: "**Le corps du texte prend la police embarquée.** Il suivait celle que le système du joueur voulait bien fournir — Arial sous Windows, Helvetica sous macOS, autre chose ailleurs — soit trois métriques pour une mise en page réglée au pixel. Geist était déjà téléchargée et servie à chaque page sans que rien ne l'emploie." },
      { kind: "correctif", text: "**Le décompte ne passait plus sous la ligne de flottaison sur une question interminable**, là où la police de secours était plus large que prévu. Quatorze pixels, soit une ligne de texte." },
      { kind: "changement", coulisses: true, text: "**Tout se vérifie avant la poussée**, sur le poste : identité des commits, lint, tests, construction et les 42 parcours sur deux moteurs. L'intégration continue est retirée — elle coûtait vingt-quatre minutes de machine par poussée et son quota a lâché ce soir, laissant la production une version en arrière sans rien dire. Déployer devient un second geste, demandé." },
    ],
  },
  {
    version: "0.31.1",
    date: "2026-09-14",
    heure: "22:27",
    pousseur: "Pierre",
    title: "La scène suit la frise, dans les deux sens",
    entries: [
      { kind: "correctif", coulisses: true, text: "**L'énoncé se remet à s'écrire quand on remonte la frise.** Il s'écrivait une fois puis restait écrit : sa machine à écrire tenait sa propre horloge et s'arrêtait à la fin de la frappe. Revenir au début du reveal montrait donc la question entière." },
      { kind: "correctif", coulisses: true, text: "**Un sticker ne disparaît plus pour de bon au Banc d'essai.** Le clic qui ouvre ses réglages le décollait aussi — on perdait ce qu'on venait de désigner, sans retour possible. Sous horloge imposée, c'est la frise qui décide seule de ce qui est à l'écran." },
      { kind: "correctif", coulisses: true, text: "**Un bloc déplacé n'est plus coupé par la colonne de lecture.** Le rognage vivait sur elle : pousser un bloc vers les marges — là où vivent les macarons — le tronquait net. Il est passé au bord de l'écran, qui est la seule limite vraie." },
      { kind: "correctif", coulisses: true, text: "**Cliquer un macaron montre enfin ses réglages.** Le panneau d'un bloc couvrait les onglets, et masquait celui qu'on venait justement d'ouvrir." },
      { kind: "changement", coulisses: true, text: "**L'espace lit et met en pause**, comme partout ailleurs. Le temps suivant passe à la flèche droite — et la flèche gauche, qui manquait, revient au temps d'avant." },
      { kind: "ajout", coulisses: true, text: "**Les macarons ont leur catégorie**, comme les autres blocs : elle pousse la couche entière, là où leur onglet en place un seul. Essayer une bande plus haute ne demande plus de reprendre huit positions à la main." },
      { kind: "ajout", coulisses: true, text: "**Une palette d'emojis pour les macarons** : vingt-quatre à essayer d'un clic, sans ouvrir le sélecteur du système. Le champ reste libre." },
    ],
  },
  {
    version: "0.31.0",
    date: "2026-09-14",
    heure: "22:08",
    pousseur: "Pierre",
    title: "Ce que tu retiens",
    entries: [
      { kind: "ajout", text: "**L'entraînement dit ce qui tient.** Il disait combien de questions tu avais justes par séance — un score, pas un apprentissage : dix sur dix sur ce que tu savais déjà n'apprend rien, quatre sur dix dont trois que tu ratais la semaine dernière en apprend beaucoup. Le nouveau bloc compte les questions **acquises** (ratées un jour, justes la dernière fois), celles qui **résistent**, et celles que tu **savais** — trois choses différentes qu'un pourcentage mélangeait." },
      { kind: "ajout", text: "**Le duel compte autant que l'entraînement.** Une question ratée en duel puis retrouvée seul est retenue : c'est la personne qui apprend, pas le mode de jeu." },
      { kind: "ajout", text: "**Le bloc dit ce qu'il ignore.** Une question vue une seule fois ne prouve rien — tu la savais peut-être, tu l'as peut-être devinée — alors il la compte à part et l'écrit, au lieu de la ranger avec les acquises pour gonfler le seul chiffre qui compte. Et il mène droit aux questions qui résistent." },
    ],
  },
  {
    version: "0.30.12",
    date: "2026-09-14",
    heure: "21:47",
    pousseur: "Pierre",
    title: "Le dépôt vérifie qui signe ses commits",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Huit commits portaient une adresse qu'aucun compte GitHub ne connaît**, et Vercel refusait de les construire — sans que rien ne le dise ici : la CI restait verte et le déploiement attendait dans le vide. Le hook d'avant poussée le vérifie maintenant en premier." },
      { kind: "correctif", coulisses: true, text: "**L'étape de déploiement rend la main au bout de quinze minutes.** Un déploiement refusé n'échoue pas, il n'est jamais construit : le job attendait jusqu'à la limite de six heures, et ça ressemblait à de la lenteur." },
    ],
  },
  {
    version: "0.30.11",
    date: "2026-09-14",
    heure: "21:20",
    pousseur: "Pierre",
    title: "Les parcours du Banc retrouvent leur champ",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Quatre parcours du Banc visaient deux éléments à la fois** depuis que la roue chromatique a son bouton : lui et le champ portent tous deux le nom du réglage, ce qu'un lecteur d'écran demande. Les parcours visent maintenant le rôle, et non le seul nom." },
    ],
  },
  {
    version: "0.30.10",
    date: "2026-09-14",
    heure: "21:05",
    pousseur: "Pierre",
    title: "Passe de revue sur le Banc",
    entries: [
      { kind: "correctif", coulisses: true, text: "**Les curseurs de temps ont les gestes des autres** : double-clic pour revenir au défaut, double-clic sur la valeur pour la taper. Ils avaient leur propre curseur, resté en arrière — et ce sont ceux qu'on tourne le plus." },
      { kind: "correctif", coulisses: true, text: "**Espace sur la bande de boucle ne fait plus deux choses** : il marquait le passage ET avançait d'un temps. Les raccourcis du Banc se taisent aussi tant qu'une fenêtre est ouverte." },
      { kind: "correctif", coulisses: true, text: "**Dupliquer deux fois le même macaron donnait deux fois le même identifiant.** Rien ne le disait, et les dégâts arrivaient ailleurs : le halo désignait les deux quand on en survolait un." },
      { kind: "correctif", coulisses: true, text: "**Un macaron ne peut plus perdre son identifiant.** Vidé, il disparaissait au rechargement suivant — le champ le dit maintenant, et rend le nom d'avant." },
      { kind: "changement", coulisses: true, text: "**La marque de boucle s'oublie en changeant de question**, où le même intervalle ne désignait plus rien. L'interrupteur reste mis, et la lecture boucle alors sur la scène entière." },
      { kind: "changement", coulisses: true, text: "**Le délai d'entrée d'un macaron est un curseur comme les autres**, et les bornes de chaque réglage sont écrites une seule fois : deux panneaux proposaient le même curseur avec les siennes." },
    ],
  },
  {
    version: "0.30.9",
    date: "2026-09-14",
    heure: "21:01",
    pousseur: "Pierre",
    title: "Un réglage, un nom",
    entries: [
      { kind: "changement", coulisses: true, text: "**Chaque réglage du Banc porte un seul nom.** La même fenêtre s'appelait « un sticker à l'écran » dans l'onglet des temps et « le sticker reste à l'écran » en cliquant le bloc ; l'arrondi était « des blocs » d'un côté et « de la carte » de l'autre. À deux, sur un vocal, ça coûtait dix minutes à chercher ce que l'autre venait de nommer." },
      { kind: "correctif", coulisses: true, text: "**Trois animations étaient mal décrites.** « Le claquement » annonçait un verdict au milieu des colonnes alors qu'il n'entre jamais dans le projecteur ; « le balancement » ne disait pas qu'il appartient aux macarons. On tournait le curseur en cherchant l'effet ailleurs." },
      { kind: "changement", coulisses: true, text: "**Les temps des deux scénarios particuliers se distinguent enfin.** Trois curseurs s'appelaient « le décompte » et deux « le verdict » : ils portent maintenant le nom de leur scénario, et chacun dit ce qu'il déplace." },
    ],
  },
  {
    version: "0.30.8",
    date: "2026-09-14",
    heure: "20:58",
    pousseur: "Pierre",
    title: "Deux blocs de plus se laissent cliquer",
    entries: [
      { kind: "ajout", coulisses: true, text: "**La carte de la bonne réponse et la capsule s'ouvrent au clic** dans le Banc, comme les autres blocs. La première n'était atteignable par aucun chemin : sa pulsation — le point d'interrogation qui attend — se réglait sans qu'on sache à quoi elle appartenait." },
      { kind: "changement", coulisses: true, text: "**Les teintes du verdict appartiennent à la capsule**, qui est ce qu'elles peignent, et non plus aux colonnes. On clique ce qu'on veut changer." },
    ],
  },
  {
    version: "0.30.7",
    date: "2026-09-14",
    heure: "20:56",
    pousseur: "Pierre",
    title: "Le Banc rejoue un passage en boucle",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Une boucle sur la frise du Banc.** Juger une animation de trois cents millisecondes en relançant la scène depuis le début, c'est attendre douze secondes pour en regarder une demie — et décider sur un souvenir. Un clic sous la piste boucle le temps qu'on désigne, un glisser trace un passage libre, et le curseur qu'on tourne pendant ce temps-là se juge tout de suite." },
      { kind: "ajout", coulisses: true, text: "**Un interrupteur de boucle** (touche L) : la marque reste posée pendant qu'on revoit la scène entière, au lieu d'être à refaire." },
    ],
  },
  {
    version: "0.30.6",
    date: "2026-09-14",
    heure: "20:53",
    pousseur: "Pierre",
    title: "Le Banc rejoue la partie qu'on lui pose",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Une partie sur mesure dans le Banc d'essai.** Les cas écrits d'avance couvrent les situations remarquables, et c'est leur limite : le réglage qui coince est souvent celui d'une situation qu'aucun cas ne décrit. Le tableau du projecteur s'ouvre en fenêtre, on pose qui a répondu quoi et à quelle seconde, et la scène le rejoue aussitôt." },
      { kind: "changement", text: "**Le niveau de confiance se choisit d'un clic**, dans le Banc comme dans le projecteur : les cinq niveaux sont à l'écran au lieu d'être cachés dans une liste déroulante qu'il fallait ouvrir, lire, viser." },
      { kind: "correctif", coulisses: true, text: "**Le format d'une partie montre toujours sa longueur.** Les cas du Banc font quatre questions, que les formats proposés ignoraient : le réglage restait éteint, comme s'il ne savait pas ce qu'il affichait." },
    ],
  },
  {
    version: "0.30.5",
    date: "2026-09-14",
    heure: "20:48",
    pousseur: "Pierre",
    title: "Une roue chromatique dans le Banc",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Les couleurs se choisissent à la roue.** On les écrivait à la main, ce qui revenait à deviner : la roue montre la teinte, ce qui lui fait face, ses voisines et sa triade, et un clic suffit. Les jetons du jeu restent proposés — ce sont eux qui suivent le thème clair ou sombre." },
      { kind: "ajout", coulisses: true, text: "**Le Banc dit si une couleur se voit.** Son contraste sur le fond, aux seuils des WCAG, et son écart avec les autres couleurs du même bloc. Il prévient aussi quand deux couleurs ne se distinguent que par la teinte : c'est le cas qu'une personne sur douze ne voit pas." },
      { kind: "ajout", coulisses: true, text: "**Une pipette prend une couleur n'importe où à l'écran** — sur Chrome et Edge, seuls navigateurs à la proposer ; ailleurs le Banc le dit plutôt que d'afficher un bouton mort." },
    ],
  },
  {
    version: "0.30.4",
    date: "2026-09-14",
    heure: "20:43",
    pousseur: "Pierre",
    title: "Les cartons deviennent des stickers",
    entries: [
      { kind: "changement", text: "**Le « carton » s'appelle maintenant le « sticker »**, partout : dans le Banc d'essai, dans le projecteur et jusque dans le code. C'est le nom qu'on emploie en parlant du jeu, et l'interface disait l'autre — on cherchait « les stickers » dans une liste qui annonçait « les cartons »." },
      { kind: "correctif", coulisses: true, text: "**Un brouillon du Banc écrit avant ce changement se relit sans rien perdre.** Le réglage vit dans le navigateur : renommer le bloc aurait fait retomber ses valeurs au défaut en silence, ce qui est la pire façon de renommer quelque chose." },
    ],
  },
  {
    version: "0.30.3",
    date: "2026-09-14",
    heure: "20:37",
    pousseur: "Pierre",
    title: "Le Banc se règle au doigt et au clavier",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Un double-clic sur un curseur le remet à son défaut.** Un curseur se pousse et ne se repousse jamais tout à fait là où il était : on tâtonne, on s'éloigne, et il n'y avait plus de chemin de retour. La teinte du rail dit maintenant s'il est au défaut ou non." },
      { kind: "ajout", coulisses: true, text: "**Un double-clic sur la valeur l'ouvre à la frappe.** Viser 2400 ms au pixel près sur une piste de quatre secondes demandait une adresse que personne n'a — et c'est le seul moyen de retomber exactement sur la valeur de la veille. Entrée valide, Échap annule." },
      { kind: "changement", coulisses: true, text: "**Le journal consigne désormais l'outillage aussi**, et non plus seulement ce qui se voit en jouant : à deux fuseaux d'écart, c'est ici qu'on lit ce que l'autre a fait. Le tri se fera avant la sortie du jeu." },
    ],
  },
  {
    version: "0.30.2",
    date: "2026-09-14",
    heure: "19:25",
    pousseur: "Pierre",
    title: "L'onglet a enfin une tête",
    entries: [
      { kind: "ajout", text: "**Le jeu a une icône d'onglet** — une carte sombre et un point d'interrogation doré. De quoi le retrouver parmi quinze onglets ouverts, ce qui n'était jusqu'ici possible qu'en lisant leurs titres." },
    ],
  },
  {
    version: "0.30.1",
    date: "2026-09-13",
    heure: "13:15",
    pousseur: "Pierre",
    title: "Les réglages montrent tous leurs crans",
    entries: [
      { kind: "changement", text: "**Les réglages affichent toutes leurs valeurs d'un coup** — 5, 10, 15, 20 — au lieu de les cacher derrière deux flèches. Il n'y en a que quatre ou six : passer de 5 à 20 demandait trois clics pour un choix qui tient sur une ligne." },
      { kind: "correctif", text: "**Deux réglages côte à côte s'alignent enfin.** Leur largeur dépendait de la valeur affichée, si bien que « 10 » et « 15 s » donnaient deux boîtes différentes. Elle dépend maintenant des choix proposés, qui ne bougent pas." },
      { kind: "changement", text: "**Les flèches disparaissent, et avec elles leur poids** : deux pavés colorés encadraient un petit nombre qu'ils écrasaient. La manette et le clavier n'y perdent rien — gauche et droite font toujours défiler les valeurs, et le réglage reste une seule cible à viser." },
    ],
  },
  {
    version: "0.30.0",
    date: "2026-09-13",
    heure: "12:42",
    pousseur: "Pierre",
    title: "Les écrans de lancement prennent leur place",
    entries: [
      { kind: "changement", text: "**Le bouton qui lance une partie est enfin le plus gros objet de l'écran.** Il était une pilule en bas d'un panneau, sous deux curseurs qu'on ne touche presque jamais — on voyait d'abord les réglages, et on cherchait le départ. Duel et Playoffs ont maintenant deux grandes portes de même poids : créer une partie, ou jouer contre le bot tout de suite." },
      { kind: "changement", text: "**Chaque porte écrit sur elle ce qu'elle va lancer** — « 10 questions · 15 s · toutes les matières ». Plus besoin de relire les réglages d'à côté pour savoir ce qu'on déclenche." },
      { kind: "changement", text: "**Les réglages tiennent sur une rangée** au lieu d'une colonne de gros curseurs, et **l'historique occupe enfin toute sa colonne** : la moitié basse de ces écrans ne servait à rien. L'issue d'un duel se lit à sa couleur avant de se lire à son score." },
      { kind: "changement", text: "**Le format des Playoffs devient trois cartes**, et chacune dit ce qu'il faut gagner : « le premier à 3 manches ». Un « BO5 » dans un pas-à-pas ne l'annonçait à personne." },
      { kind: "ajout", text: "**Les dernières séances d'entraînement disent ce qu'elles ont donné**, et mènent quelque part : une séance finie ouvre son récapitulatif, une séance laissée en cours se reprend. Les deux écrans existaient déjà, rien n'y menait." },
    ],
  },
  {
    version: "0.29.5",
    date: "2026-09-13",
    heure: "11:48",
    pousseur: "Pierre",
    title: "La manette ne pilote que ce qu'on regarde",
    entries: [
      { kind: "correctif", text: "**La manette ne joue plus à Tricky Quiz pendant qu'on joue à autre chose.** Le jeu laissé ouvert derrière, ce sont les boutons de l'autre partie qui naviguaient dans le menu, enchaînaient le projecteur et répondaient aux questions — une manette ne demande le focus à personne, et rien à l'écran ne disait ce qui se passait. La page doit désormais avoir la main." },
      { kind: "correctif", text: "**Et rien ne se rattrape au retour** : une touche restée enfoncée pendant l'absence est déjà connue comme telle, elle ne déclenche donc rien en revenant. Sans ce trait, le problème n'aurait été que décalé d'une seconde." },
    ],
  },
  {
    version: "0.29.4",
    date: "2026-09-13",
    heure: "11:46",
    pousseur: "Pierre",
    title: "Un menu qui ne s'explique plus",
    entries: [
      { kind: "changement", text: "**Les boutons de l'accueil perdent leur sous-titre.** « plein écran · son · manette », « revoir et retenir » : cinq lignes alignées à droite qui paraphrasaient des libellés se comprenant très bien seuls, et qui formaient une seconde colonne qu'on parcourait comme s'il y avait là quelque chose à choisir. Le menu pose une question courte, il n'a pas à l'expliquer." },
      { kind: "changement", text: "**Le numéro de version reste sur « Nouveautés ».** Celui-là ne paraphrase rien : il dit ce qu'on ne peut pas deviner, et c'est lui qu'on vient chercher pour savoir si la dernière livraison a déjà été lue." },
    ],
  },
  {
    version: "0.29.3",
    date: "2026-09-11",
    heure: "18:17",
    pousseur: "Pierre",
    title: "L'annonce précède le verdict",
    entries: [
      { kind: "correctif", text: "**Une certitude annoncée trop tard n'est plus comptée.** Passé le temps imparti et sa grâce, la question se referme et la réponse reste engagée telle quelle. L'annonce arrivée après coup était encore acceptée : c'était parier en connaissant déjà le résultat, et cela effaçait au passage tout ce que l'attente avait coûté." },
      { kind: "correctif", text: "**En entraînement, la certitude ne se révise plus** et ne se pose plus sur une question déjà corrigée. C'est ce qui donne son sens à la courbe de calibration : elle compare ce qu'on croyait savoir à ce qu'on savait, et une annonce faite après la correction ne compare plus rien." },
    ],
  },
  {
    version: "0.29.2",
    date: "2026-09-11",
    heure: "13:12",
    pousseur: "Tony",
    title: "Des bananes dans le décor",
    entries: [
      { kind: "changement", text: "**L'écran d'accueil perd son rappel des commandes.** Entrée, Échap, la manette : tout ça vit déjà dans Options, à jour celui-là — le redire en bas de l'accueil n'aidait personne." },
      { kind: "ajout", text: "**Des bananes flottent dans le décor**, aux côtés des bonbons, des dés et des ballons — sans autre raison qu'elles amusent." },
    ],
  },
  {
    version: "0.29.1",
    date: "2026-09-11",
    heure: "12:45",
    pousseur: "Pierre",
    title: "Les faits ressortent d'une explication",
    entries: [
      { kind: "changement", text: "**Dans une explication, les grandeurs passent en gras** — « 90 % des séismes », « les trois quarts des volcans », « 1789 ». On lit une explication après coup, quand on vient de se tromper ou de tomber juste : l'œil y cherche le fait à retenir, pas la phrase qui le porte." },
      { kind: "changement", text: "**Trois au maximum, et rien quand il n'y a pas de grandeur.** Une phrase toute grasse ne souligne plus rien, et un surlignage qui se trompe attire l'œil sur du vide — pire, il laisse croire que l'essentiel est ailleurs." },
    ],
  },
  {
    version: "0.29.0",
    date: "2026-09-11",
    heure: "10:00",
    pousseur: "Pierre",
    title: "Ses erreurs se rejouent",
    entries: [
      { kind: "ajout", text: "**« Mes erreurs » se joue au lieu de se lire** : un bouton ouvre une séance d'entraînement bâtie sur les questions ratées, corrigées une à une. Relire une réponse donne surtout l'impression de la connaître — c'est de se la rappeler qui l'ancre, et le jeu savait déjà faire ça sans qu'aucune porte n'y mène." },
      { kind: "ajout", text: "**Le bouton rejoue ce que le filtre montre** : toutes les erreurs, celles qui restent à revoir, ou les seules annoncées haut. La liste sous les yeux est la promesse du bouton." },
      { kind: "ajout", text: "**Chaque erreur dit avec quelle certitude elle a été commise**, et un filtre isole celles qu'on avait annoncées haut. Une erreur assénée « J'y crois » est une croyance fausse — la plus coûteuse, puisqu'on ne la remet pas en question — là où une erreur au hasard n'est qu'un trou qu'on sait avoir." },
    ],
  },
  {
    version: "0.28.5",
    date: "2026-09-11",
    heure: "08:49",
    pousseur: "Tony",
    title: "Le journal fait signe",
    entries: [
      { kind: "ajout", text: "**Un petit point doré cligne sur « Nouveautés » quand une livraison n'a pas encore été lue.** Le numéro de version affiché à côté ne se remarquait pas : une nouveauté pouvait passer inaperçue de qui elle concernait le plus. Il s'éteint dès qu'on ouvre le journal, et revient à la livraison suivante." },
      { kind: "ajout", text: "**Discret à dessein** — un clignement toutes les trois secondes, pas un badge rouge qui bat sans arrêt. Le journal est une invitation, pas une alerte ; et sur un appareil réglé pour réduire les animations, le point reste simplement allumé." },
    ],
  },
  {
    version: "0.28.4",
    date: "2026-09-11",
    heure: "02:41",
    pousseur: "Tony",
    title: "Le journal se trie",
    entries: [
      { kind: "ajout", text: "**Les Nouveautés se trient**, par qui a livré et par nature du changement. Vingt livraisons et cent cinquante entrées : « qu'est-ce qui a été corrigé cette semaine » demandait de tout relire." },
      { kind: "ajout", text: "**Un seul clic suffit** : tout est affiché au départ, et choisir « Pierre » ne garde que ses livraisons. On désigne ce qu'on veut voir, jamais ce qu'on veut cacher." },
      { kind: "ajout", text: "**Chaque pastille annonce son rendement** — le nombre d'entrées qu'elle laissera passer, et la couleur qu'elle donnera. On voit avant de cliquer, au lieu d'en essayer quatre pour tomber sur celle qui dit quelque chose." },
    ],
  },
  {
    version: "0.28.3",
    date: "2026-09-11",
    heure: "02:28",
    pousseur: "Tony",
    title: "D'où et à quelle heure",
    entries: [
      { kind: "ajout", text: "**Chaque livraison dit son heure et son lieu** — celle-ci est partie à 02 h 28, de Rennes ; celle d'en dessous à 00 h 20, de Géorgie. Les deux qui poussent ne sont pas dans le même fuseau : une heure sans son lieu ne dit pas si c'était une pause déjeuner ou une nuit blanche." },
      { kind: "changement", text: "**Les livraisons les plus anciennes n'affichent pas d'heure**, et c'est voulu : elles ont été écrites en lot, après coup. Leur inventer une heure ferait dire au journal quelque chose qui n'est pas arrivé." },
      { kind: "changement", coulisses: true, text: "**Deux livraisons peuvent désormais partager une journée.** Le journal n'en acceptait qu'une par jour — une règle que personne n'avait décidée, et qui ne tenait plus à deux : quand l'un pousse le soir à Rennes, il est déjà le lendemain chez l'autre." },
    ],
  },
  {
    version: "0.28.2",
    date: "2026-09-11",
    heure: "00:20",
    pousseur: "Pierre",
    title: "La source d'une erreur se clique",
    entries: [
      { kind: "changement", text: "**Sur « Mes erreurs », la source d'une explication est devenue un mot sur lequel appuyer** — « Wikipédia » plutôt que cent vingt caractères d'adresse. Elle s'affichait en entier au bout de chaque carte : illisible, incliquable, et sans coupure où revenir à la ligne." },
    ],
  },
  {
    version: "0.28.1",
    date: "2026-09-10",
    heure: "19:54",
    pousseur: "Tony",
    title: "La signature du studio",
    entries: [
      { kind: "correctif", text: "**La connexion accepte son identifiant écrit avec une majuscule.** « Tony » se voyait répondre « Identifiant ou mot de passe incorrect » — un message qui envoie chercher l'erreur du mauvais côté. Les espaces d'un copier-coller passent aussi. La partie reste enregistrée sous l'identifiant du compte, pas sous ce qui a été tapé." },
      { kind: "ajout", text: "**« La singerie grecque » et le numéro de version s'affichent discrètement dans un coin**, sur tous les écrans sauf pendant une partie — au milieu d'un duel, personne n'a besoin de cette distraction." },
      { kind: "ajout", text: "**Chaque version du journal dit qui l'a livrée**, Tony ou Pierre. Le dépôt se pousse à deux, directement : savoir qui a mis une version en ligne, c'est savoir à qui poser une question dessus." },
    ],
  },
  {
    version: "0.28.0",
    date: "2026-09-09",
    heure: "10:53",
    pousseur: "Pierre",
    title: "Des options qu'on parcourt du regard",
    entries: [
      { kind: "changement", text: "**L'écran Options se range en cinq rubriques** — Audio, Affichage, Manette, Clavier, Profil — choisies dans une colonne qui reste visible. Ses sept blocs se suivaient jusqu'ici sur deux colonnes, tout déplié en même temps, sans que rien ne dise lequel appartenait à quoi." },
      { kind: "ajout", text: "**Les raccourcis clavier sont enfin écrits quelque part.** Ils existaient tous — Échap pour la pause, Espace pour avancer le projecteur, les flèches sur un réglage — mais il fallait les deviner. La manette avait sa fiche depuis toujours ; le clavier, non." },
      { kind: "changement", text: "**« Couper les bruitages » devient un interrupteur**, comme le plein écran et le masquage du code. Un bouton qui bascule un état sans en avoir la forme oblige à lire son libellé pour savoir dans quel sens il va." },
      { kind: "changement", text: "**La fiche des boutons de manette a sa propre rubrique.** Elle occupait le tiers de l'écran au milieu des réglages, alors qu'elle ne se règle pas : c'est de la documentation." },
    ],
  },
  {
    version: "0.27.0",
    date: "2026-09-08",
    heure: "10:04",
    pousseur: "Pierre",
    title: "Un menu qui pose la question courte",
    entries: [
      { kind: "ajout", text: "**Un écran « Jouer » réunit les trois modes** — Duel, Playoffs et Entraînement. On y arrive d'une entrée depuis le menu, et les trois s'y comparent d'un coup d'œil au lieu d'ouvrir la liste." },
      { kind: "changement", text: "**Le menu principal est passé de sept entrées à cinq.** Les modes de jeu tenaient la tête de la liste : il fallait la parcourir en entier pour en choisir un, alors qu'on arrive presque toujours pour jouer. Le menu pose maintenant la question courte — jouer, ou autre chose." },
      { kind: "changement", text: "**Quitter un mode ramène à « Jouer », plus au menu.** Changer d'avis entre un duel et une séance d'entraînement ne demande plus de traverser l'accueil." },
    ],
  },
  {
    version: "0.26.1",
    date: "2026-09-07",
    heure: "20:20",
    pousseur: "Pierre",
    title: "L'entraînement s'ouvre aussi aux comptes de démonstration",
    entries: [
      { kind: "correctif", text: "**Une séance d'entraînement s'ouvre depuis un compte de démonstration.** Elle répondait « Aucune question disponible pour ces matières » : le mode allait chercher le corpus partagé, auquel ces comptes n'ont délibérément pas accès. Il tire maintenant du même petit lot de questions que leurs duels." },
    ],
  },
  {
    version: "0.26.0",
    date: "2026-09-05",
    heure: "19:38",
    pousseur: "Pierre",
    title: "L'entraînement, seul et à ton rythme",
    entries: [
      { kind: "ajout", text: "**Un mode Entraînement, sans adversaire** : une série de 5 à 30 questions, dans les matières de ton choix, qu'on joue quand on veut et qu'on peut arrêter en cours de route. Jusqu'ici il fallait être deux pour toucher une seule question." },
      { kind: "ajout", text: "**La correction arrive tout de suite après ta réponse** — l'astuce pour retenir d'abord, puis pourquoi la proposition que tu as choisie était fausse, puis l'explication. En duel il faut attendre la fin de la partie ; ici c'est ce qu'on vient chercher." },
      { kind: "ajout", text: "**Un bilan de séance question par question** à la fin : les points, les justes, ta meilleure série et ton temps moyen." },
      { kind: "changement", text: "**Le barème est celui du duel, moins le bonus de vitesse** — sans adversaire, il n'y a personne à devancer. La certitude compte toujours, la série aussi, et le temps se paie de la même façon : une séance vaut donc ce qu'elle vaudrait en partie." },
      { kind: "changement", text: "**Tes séances d'entraînement nourrissent ton journal des erreurs et ta calibration**, au même titre que tes duels : réviser seul compte pour de vrai." },
      { kind: "changement", text: "**La correction reste fermée tant que tu n'as pas annoncé ta certitude.** Sans cette règle, on lirait la réponse avant de s'engager, et l'annonce ne mesurerait plus rien." },
    ],
  },
  {
    version: "0.25.2",
    date: "2026-09-02",
    heure: "16:55",
    pousseur: "Pierre",
    title: "Un bilan qui dit d'où viennent les points",
    entries: [
      { kind: "ajout", text: "L'écran de statistiques **ouvre sur ce qu'une question te rapporte en moyenne**, et sur l'écart entre tes dix dernières parties et les dix précédentes. Trois compteurs de parties ne répondaient pas à la question qu'on se pose en arrivant là." },
      { kind: "ajout", text: "« **D'où viennent tes points** » : la base, les bonnes réponses, ce que tes annonces ajoutent ou retirent, la vitesse, les séries, et ce que le temps perdu reprend. Le barème pesait six choses par question et l'écran n'en montrait aucune." },
      { kind: "ajout", text: "**Ce que chaque matière rapporte, par question et non par partie** — la seule façon de comparer une matière jouée deux fois à une jouée trente fois — avec la plus coûteuse nommée." },
      { kind: "ajout", text: "**La calibration matière par matière** : on peut être juste en moyenne et s'avancer bien trop sur un seul sujet, ce que la calibration globale ne montre pas." },
      { kind: "changement", text: "Cette page se parcourt du regard : **une puce par changement**, et l'essentiel de chaque paragraphe en gras. Les entrées disent le pourquoi, ce qui est bien le but — mais l'œil qui survole n'avait rien pour accrocher." },
      { kind: "correctif", text: "**L'écran Options ne se recharge plus de travers** quand tes réglages diffèrent des valeurs par défaut. Le volume s'affichait en toutes lettres, lu de l'appareil au premier rendu que le serveur, lui, ne pouvait pas connaître : le jeu se reconstruisait entièrement à l'arrivée sur cet écran." },
      { kind: "changement", coulisses: true, text: "**Le serveur travaille moins pendant une partie** : l'arbitrage ne tourne plus que sur le sondage de l'hôte — l'invité reprend la main si la question reste ouverte au-delà de la grâce — et les questions ne sont plus relues à chaque seconde." },
    ],
  },
  {
    version: "0.25.1",
    date: "2026-09-01",
    heure: "00:15",
    pousseur: "Pierre",
    title: "Une course pour départager, et la dernière question annoncée",
    entries: [
      { kind: "changement", text: "Dans la course des temps de réponse, **le coureur est ton avatar et son chrono monte** pendant qu'il avance — c'est lui qui dit à quel moment de la question on en est, et son arrêt est ce qu'on guette. Le nom a disparu : à deux couloirs, l'avatar suffit." },
      { kind: "changement", text: "Au projecteur, **seule la réponse se peint en vert ou en rouge**. La carte entière du joueur avait été essayée : la couleur portait plus loin, mais tout ce qui vivait dessus devenait illisible." },
      { kind: "changement", text: "**Le décompte des points quitte la carte du joueur pour un panneau à lui**, sous les colonnes. Il y partageait six centimètres de large avec la certitude et la réponse, et arrivait en dernier — tassé, au moment précis où le jeu demande de le lire. Les deux additions se lisent maintenant l'une sous l'autre, à la même hauteur." },
      { kind: "changement", text: "**L'énoncé s'écrit plus doucement**, chaque lettre se posant en fondu derrière une tête de lecture qui s'efface une fois la question complète. Même effet en partie et au projecteur." },
      { kind: "changement", text: "**Passer à la question suivante appartient à qui a créé la partie** : quelqu'un doit donner le rythme d'une séance qu'on regarde à deux. Filer au récapitulatif reste une décision commune — elle escamote ce que l'autre n'a peut-être pas fini de lire." },
      { kind: "correctif", text: "Les réglages à flèches — nombre de questions, chrono, thèmes — **se manœuvrent au clavier**. Ils étaient sélectionnables et muets : leurs deux flèches sont hors de l'ordre de tabulation, si bien qu'on ne pouvait rien régler sans souris." },
      { kind: "correctif", text: "La fenêtre de pause **garde la tabulation à l'intérieur**, et rend le curseur là où il était en se refermant. Elle le laissait filer derrière elle, sur des boutons qu'on ne voit pas." },
      { kind: "correctif", text: "**Échap referme un seul cran à la fois** : le menu des matières ouvert se referme sans ouvrir la pause par-dessus, et rend le curseur à son bouton." },
      { kind: "ajout", coulisses: true, text: "Le mode debug **garde les erreurs rencontrées et les montre dans son onglet Système** : où, quoi, chez qui et quand. Elles ne partaient que dans le journal de l'hébergeur, qu'il fallait penser à aller consulter." },
      { kind: "ajout", coulisses: true, text: "Le mode debug sait aussi **brouiller le réseau** — retarder, perdre ou couper les appels au serveur — pour regarder le jeu s'en sortir sans avoir à débrancher quoi que ce soit." },
      { kind: "ajout", text: "Quand la connexion lâche, **le jeu le dit au lieu de se figer** : une bande apparaît en haut, le sondage ralentit sans renoncer, et tout repart de soi-même dès la première réponse du serveur. Il retente aussi tout de suite quand le navigateur signale le retour du réseau, ou quand tu reviens sur l'onglet." },
      { kind: "ajout", text: "**Une erreur ne laisse plus une page nue** : un écran en français, un bouton pour réessayer sur place, un autre pour rentrer au menu, et une référence à citer. Les adresses inconnues ont enfin leur 404 à eux." },
      { kind: "correctif", text: "Les questions et les réponses interminables **ne cassent plus la mise en page**. Le corps du texte suit sa longueur — une définition de deux cents caractères ne s'affiche plus au corps d'une réponse d'un mot — et rien n'est tronqué : une réponse coupée ne se vérifie plus, et c'est ce qu'on vient lire." },
      { kind: "correctif", text: "Les gélules du jeu — propositions, capsules de réponse — **restent des rectangles arrondis** quand leur texte tient sur plusieurs lignes. Leur arrondi infini les transformait en ellipses, dont la courbe rognait le texte." },
      { kind: "correctif", text: "Au projecteur, l'explication de la bonne réponse **se réduit à sa description** : plus de source ni d'adresse Wikipédia, qui débordaient de la carte faute d'endroit où revenir à la ligne. Le texte entier, source comprise, reste sur l'écran « Mes erreurs » — c'est là qu'on vient vérifier." },
      { kind: "ajout", text: "**Un rythme au choix pour le reveal** — posé, normal ou rapide — dans les Options, retenu comme le son. Une carte passe de 24 à 11 secondes entre les deux extrêmes : la dixième question n'a plus besoin du même suspense que la première." },
      { kind: "correctif", text: "Le temps mis pour répondre **n'apparaît plus sur la carte du joueur avant le décompte**. Affiché avec la réponse, il vendait la course : quand les deux ont juste, on lisait les deux temps avant que les coureurs ne soient partis." },
      { kind: "changement", text: "Pendant le reveal, **l'invité voit dire que l'autre lit** plutôt qu'un écran qui semble figé." },
      { kind: "correctif", text: "**Le temps de réponse est celui de ta certitude**, pas celui du clic sur la proposition. Cliquer une réponse ne termine rien — on peut encore en changer — si bien que le duel se départageait sur une hésitation. C'est le geste qui ferme la question qui compte, et c'est lui que la course fait courir." },
      { kind: "correctif", text: "**Le temps est mesuré par ton navigateur**, à l'instant du clic. Il l'était à la réception par le serveur, si bien que chacun payait sa latence réseau sur son temps de réponse — et deux joueurs inégalement connectés ne jouaient pas la même partie." },
      { kind: "changement", text: "**Le projecteur tient en trois temps** : la question, puis tout ce que les deux joueurs ont fait avec la bonne réponse, puis le décompte. S'y ajoutent la course des temps quand les deux ont juste, et la courbe sur la dernière question. Il en fallait sept pour une question sans histoire — le déroulé prenait le pas sur ce qu'il déroulait. La capsule se pose toujours avant de se peindre : l'ordre est conservé, mais par l'animation." },
      { kind: "changement", text: "**Le projecteur n'a plus qu'un bouton**, celui qui fait avancer la partie. Dérouler les temps d'une carte se fait à l'espace ou à la croix : c'est un geste qu'on répète, il n'a pas à occuper une cible à l'écran." },
      { kind: "changement", text: "Au projecteur, l'espace et la croix de la manette **avancent d'un temps à la fois** — la question, puis les annonces, puis les réponses. Une pression déroulait tout d'un coup, ce qui escamotait précisément ce que le projecteur raconte." },
      { kind: "changement", text: "Le macaron de série ne clignote plus une seconde par question : **il est collé dans la marge, en grand**, et tient tant que la série tient. Un autocollant se colle et reste collé — et il y a de la place à côté de la scène pour en empiler d'autres." },
      { kind: "correctif", text: "La peinture du verdict ne passe plus par un état où elle ressemblait à un rectangle vert aux coins mous. **La capsule prend une teinte dès l'annonce**, les éclaboussures sont plus petites, et la vague arrive plus tôt." },
      { kind: "correctif", text: "Dans les Playoffs, **le choix des matières par manche n'est plus coupé** : le menu déroulant se déployait hors d'un cadre qui le rognait, et le contour de sélection de la première ligne était tronqué de même." },
      { kind: "changement", text: "Quand les deux ont juste, le projecteur ne pose plus deux points sur une frise : **il fait courir deux couloirs**. Chacun avance sur l'axe du temps et s'arrête à l'instant où son joueur a répondu — le premier arrêté est le plus rapide. Le nom voyage au-dessus du point, le temps s'affiche à l'arrivée, et le couloir se colore jusque-là." },
      { kind: "changement", text: "**Les deux coureurs n'ont pas la même allure** : l'un part en trombe et s'essouffle, l'autre traîne et revient. À vitesse égale le meneur ne changeait jamais, et on connaissait l'issue au premier cinquième. L'allure est tirée de la question, donc identique sur les deux écrans." },
      { kind: "ajout", text: "**Un carton « Dernière question ! »** s'affiche avant de dérouler la dernière, sur un temps où rien d'autre ne bouge." },
      { kind: "correctif", text: "Deux appuis rapprochés sur l'espace **ne font plus sauter une carte du projecteur**. La seconde demande partait avant que la première ne soit revenue du serveur, et les deux s'ajoutaient." },
    ],
  },
  {
    version: "0.25.0",
    date: "2026-08-31",
    heure: "22:23",
    pousseur: "Pierre",
    title: "Un nouveau barème, et un projecteur qui se regarde à deux",
    entries: [
      { kind: "correctif", text: "**Le projecteur ne vend plus la mèche**. Le nom du temps fort — « Le désert », « Pari perdu » — s'affichait dès la première seconde : on savait ce qui allait arriver avant même de voir les réponses. Il n'apparaît qu'une fois la bonne réponse donnée." },
      { kind: "changement", text: "**La certitude s'affiche dès qu'on a cliqué sur une proposition**, sans attendre que le serveur confirme. Il y avait jusqu'à une seconde de vide, pile au moment où le jeu demande d'aller vite." },
      { kind: "changement", text: "Les Playoffs **n'ont plus que deux façons de fixer les thèmes** : au hasard par manche, ou choisis. « Un seul thème pour tout le match » a disparu — qui veut un thème unique le choisit, et qui accepte le hasard le préfère renouvelé." },
      { kind: "ajout", text: "En mode « Je choisis », une manche peut être **ouverte à « Toutes les matières »** — sans thème, elle pioche dans tout le corpus." },
      { kind: "changement", text: "**Les points se comptent désormais de tête**. Toute question vaut 5, une bonne réponse en ajoute 5, et l'annonce ajuste : de −2 à +2 quand elle se vérifie, de +2 à −5 quand elle se dément. L'ancien barème empilait des multiplicateurs et personne ne pouvait dire d'où venaient ses points." },
      { kind: "changement", text: "**Se tromper les yeux fermés efface la base entière** : c'est le seul cas où une question ne rapporte rien. Se tromper en l'ayant annoncé rapporte au contraire davantage que de se taire — l'aveu vaut mieux que le silence." },
      { kind: "changement", text: "**La vitesse ne récompense plus de courir : elle départage**. Un seul point, au plus rapide, et seulement si les deux ont juste. On était jusqu'ici payé pour se précipiter contre quelqu'un qui se trompait, ce qui punissait de réfléchir." },
      { kind: "changement", text: "**La série donne +1 à la deuxième bonne réponse d'affilée**, puis +2, +3, +4 — et s'arrête là. Une seule erreur la brise désormais, sans deuxième chance." },
      { kind: "ajout", text: "Le chrono ne ferme plus la question : **il commence à manger le score**. Passé le temps imparti, un point toutes les trois secondes, puis deux, puis trois — la question reste jouable, mais chaque hésitation coûte plus cher que la précédente. Elle se ferme quand il ne reste plus rien à perdre." },
      { kind: "changement", text: "Une question laissée sans réponse vaut toujours sa base de 5, mais **vide le score accumulé et brise la série**." },
      { kind: "changement", text: "**L'énoncé s'écrit d'abord, seul à l'écran**, comme au projecteur. Les propositions n'arrivent qu'ensuite — et le chrono ne part qu'avec elles. Lire la question coûtait jusqu'ici du temps de réponse, si bien que le plus rapide était souvent celui qui lisait en diagonale plutôt que celui qui savait." },
      { kind: "ajout", text: "Le projecteur **détaille les points terme à terme** : la base, la bonne réponse, ce que l'annonce ajoute ou retire, le point de vitesse, la série, le temps perdu. Un « +11 » sans son détail se croit sans se vérifier." },
      { kind: "ajout", text: "Quand les deux ont juste, **le projecteur s'arrête sur la frise des temps** : les deux marqueurs courent jusqu'à leur réponse, et l'écart désigne qui prend le point de vitesse. C'est le seul cas où le chrono décide de quelque chose, et il se jouait jusqu'ici hors champ." },
      { kind: "ajout", coulisses: true, text: "Le mode debug **fabrique une partie entière** — réglée à la main ou tirée au sort — et ouvre son projecteur. Regarder un enchaînement complet demandait de jouer cinq questions à chaque essai." },
      { kind: "changement", text: "Le chrono ne s'arrête plus à la réponse : **il court jusqu'à ce que tu engages ta certitude**. Passé le temps imparti, l'hésitation se paie — l'écran chiffre ce qu'elle coûte pendant qu'elle court. La barre gèle une fois l'annonce posée." },
      { kind: "changement", text: "Le projecteur **ne bouge plus tant que les deux joueurs ne l'ont pas demandé**, pour la question suivante comme pour le récapitulatif. Une seule pression le faisait avancer, et coupait la parole à celui qui lisait encore son décompte. On voit ce que l'autre a demandé, et on le lui accorde d'un bouton." },
      { kind: "ajout", text: "**La barre espace et la croix de la manette** font avancer le projecteur, sans avoir à viser un bouton." },
      { kind: "changement", text: "Le bouton « Passer au récapitulatif » **descend en bas à droite**, en vrai bouton : c'était un lien souligné qu'on ne trouvait qu'en le cherchant." },
      { kind: "changement", text: "Les matières se choisissent **dans une liste à cocher, et on peut en prendre plusieurs**. Le pas-à-pas d'avant demandait une trentaine de clics pour atteindre la dernière, et n'en laissait jouer qu'une. Le nombre de questions de chaque matière est affiché en face." },
      { kind: "changement", text: "Au projecteur, c'est **la carte entière du joueur qui vire au vert ou au rouge**, éclaboussée puis recouverte de peinture. La couleur se voit du coin de l'œil, ce qu'une capsule de deux centimètres ne permettait pas." },
      { kind: "ajout", text: "**Un macaron collé de travers annonce la série en cours** à côté du joueur. Elle se lisait dans une ligne du décompte, noyée entre cinq autres, alors que c'est elle qu'on suit d'une question à l'autre." },
      { kind: "changement", text: "Les titres et les boutons **arrivent plus doucement**. Ils rebondissaient quatre fois : sur un menu entier, il fallait attendre que ça se calme pour lire." },
    ],
  },
  {
    version: "0.24.0",
    date: "2026-08-30",
    heure: "09:53",
    pousseur: "Pierre",
    title: "Un mode debug, et des versions qui tiennent la distance",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Un mode debug, réservé aux comptes nommés** : l'état du corpus en chiffres, les cartons du projecteur rejouables un à un selon qui a juste et ce qu'il avait annoncé, les animations relançables, le diagnostic manette et un accès direct aux derniers duels. Rien n'y est simulé — ce sont les composants du jeu, montés à la demande." },
      { kind: "ajout", coulisses: true, text: "**Le mode debug se fouille** : une recherche dans le corpus par thème, par état de vérification, ou par texte de l'énoncé et de la réponse. Chaque question s'ouvre sur tout ce qu'elle porte — la bonne réponse, les notes par proposition, l'explication et l'astuce, ou son absence." },
      { kind: "ajout", coulisses: true, text: "Depuis la fiche d'une question du mode debug, **un bouton la joue seule contre le bot** : c'est le seul moyen de voir une question précise rendue en jeu — sa longueur dans la carte, ses propositions dans la grille, son explication au projecteur — sans attendre qu'elle tombe au tirage." },
      { kind: "ajout", coulisses: true, text: "**Un simulateur de Playoffs** dans le mode debug : on décide l'issue de chaque manche et le vrai résumé de fin de match se recompose. Vérifier une ligne de verdict demandait jusqu'ici de jouer trois manches entières." },
      { kind: "correctif", coulisses: true, text: "Dans le mode debug, le carton du projecteur **ne couvre plus les commandes**. Il se pose en plein écran comme en partie, et dès qu'on faisait défiler la page il venait avaler les clics." },
      { kind: "ajout", coulisses: true, text: "**Un barème manipulable** dans le mode debug : on règle le temps de réponse, le chrono, la série et la certitude, et l'on voit ce que la réponse rapporte, décomposé. C'est la vraie fonction du jeu qui calcule." },
      { kind: "changement", coulisses: true, text: "Le mode debug **se range en onglets** — corpus, questions, projecteur, barème, système — et chaque onglet vit dans l'adresse : une vue se partage d'un lien et survit à un rechargement." },
      { kind: "changement", text: "**Les versions prennent un troisième nombre**. Le dernier avance pour une journée de corrections ou de confort, le deuxième pour un écran ou une mécanique, et le premier passera à 1 quand tous les modes de jeu seront jouables. De quoi avancer sans s'approcher de la v1 par accumulation." },
    ],
  },
  {
    version: "0.23.4",
    date: "2026-08-29",
    pousseur: "Pierre",
    title: "Le repère ne bouge plus, et le journal se range",
    entries: [
      { kind: "changement", text: "Cette page **range les nouveautés par nature** : ce qui est neuf, puis ce qui a changé, puis ce qui est réparé. Une livraison de vingt lignes se parcourt autrement quand les trois ne s'entremêlent plus." },
      { kind: "changement", text: "Le bouton du menu est **présent sur tous les écrans**, et le retour vient à sa droite quand il y a un cran de plus à remonter — dans une salle de duel, par exemple. Sur un écran de menu, revenir et rentrer étaient le même geste : un seul bouton suffit." },
      { kind: "changement", text: "Le bouton du menu est **là aussi sur le menu principal**. Un coin qui se vide d'un écran à l'autre se cherche à chaque fois ; un repère qui ne bouge jamais s'atteint sans regarder." },
      { kind: "correctif", text: "Le choix du thème manche par manche **se voit enfin**. Il existait, mais rien ne l'annonçait : le sélecteur affiche « Aléatoire par manche » et il fallait deviner qu'un troisième choix se cachait deux crans plus loin." },
    ],
  },
  {
    version: "0.23.3",
    date: "2026-08-28",
    heure: "17:26",
    pousseur: "Pierre",
    title: "Onze parcours joués à chaque changement",
    entries: [
      { kind: "ajout", coulisses: true, text: "**Neuf parcours joués automatiquement à chaque changement du code** : un duel complet contre le bot, le chrono qui referme une question, la navigation à la manette, la barre du haut écran par écran. Ils vérifient qu'on peut encore jouer — ce qu'aucune autre vérification ne dit." },
    ],
  },
  {
    version: "0.23.2",
    date: "2026-08-27",
    pousseur: "Pierre",
    title: "Les livraisons prennent un numéro",
    entries: [
      { kind: "ajout", text: "Chaque livraison porte **un numéro de version**, ici et dans le menu. Il dit une distance plutôt qu'un état : la v1 sera atteinte quand tous les modes de jeu prévus seront jouables." },
    ],
  },
  {
    version: "0.23.1",
    date: "2026-08-26",
    pousseur: "Pierre",
    title: "Le journal des erreurs, et des Playoffs à la mesure du corpus",
    entries: [
      { kind: "correctif", text: "À la manette, l'élément sélectionné **porte toujours son anneau doré**, épousant sa forme. Le navigateur refusait de l'afficher dès qu'on avait cliqué une fois à la souris : la navigation marchait, mais sans qu'on voie où l'on était." },
      { kind: "changement", text: "À la manette, **le curseur se pose sur le geste qu'on est venu faire** : Duel au menu, « Créer un duel » à la création, « Je suis en place » au salon, la première proposition pendant une question, puis la certitude une fois la réponse donnée. Jamais sur les boutons de la barre du haut, qui restent atteignables à la croix mais ne sont plus le point de départ." },
      { kind: "ajout", text: "**Un bouton « Chercher la manette »** dans les Options, qui interroge le navigateur depuis un vrai clic. Certains réservent l'accès aux périphériques aux actions déclenchées par la personne, et la boucle du jeu n'en est pas une." },
      { kind: "correctif", text: "La manette **n'a plus à être débranchée puis rebranchée** pour être vue. Firefox ne met en route sa lecture des manettes que si la page écoute l'événement de connexion — le jeu se contentait de l'interroger en boucle, et n'obtenait rien." },
      { kind: "correctif", text: "**Les manettes que le navigateur ne reconnaît pas fonctionnent enfin**. Beaucoup arrivent sous Linux avec un modèle inconnu : les numéros de boutons ne veulent alors plus rien dire, et la croix directionnelle se retrouve sur un axe. Le jeu lit maintenant les trois dispositions courantes." },
      { kind: "correctif", text: "Le mode manette **s'allume au premier geste**, quel qu'il soit. Il attendait A, B, Start ou une direction : appuyer sur X ou pousser une gâchette ne produisait rien, et la manette paraissait morte alors qu'elle était bien lue." },
      { kind: "ajout", text: "Les Options **montrent en direct ce que le navigateur voit de la manette** : modèle, nombre de boutons et d'axes, boutons enfoncés, direction lue, et si la fenêtre est au premier plan. De quoi distinguer une manette invisible d'une manette mal comprise." },
      { kind: "correctif", text: "Le bandeau « Manette détectée » **ne passe plus par-dessus le réglage de volume**." },
      { kind: "changement", text: "Pendant une partie, **le bouton du menu reste accessible** — seul le retour disparaît. Il faut toujours une sortie visible ; celle-ci demande confirmation." },
      { kind: "correctif", text: "La manette **n'a plus besoin d'être débranchée** pour être reconnue. Sous Linux, une même manette se présente souvent deux fois au navigateur — le vrai périphérique et un doublon muet — et le jeu écoutait la première entrée venue. Il écoute désormais celle qui répond." },
      { kind: "ajout", text: "Les Options rappellent que les navigateurs **ne révèlent une manette qu'après un premier appui**, fenêtre au premier plan. C'est la seconde raison pour laquelle elle semblait parfois absente." },
      { kind: "correctif", text: "Le tableau des résultats **ne demande plus de confirmer l'abandon d'une partie déjà terminée**. La barre s'en tenait à l'adresse, qui est la même pendant et après le duel." },
      { kind: "changement", text: "Au projecteur, la réponse de chaque joueur **se pose dans une capsule vide**, bordée de gris — le temps où l'on ne sait pas encore. Quand la bonne réponse tombe, la couleur se remplit depuis les deux bords et se referme au milieu : vert si c'est juste, rouge sinon. Le verdict se voit du fond de la pièce." },
      { kind: "ajout", text: "Les 237 questions déjà vérifiées **ont reçu leur moyen mnémotechnique** : une étymologie, un motif de chiffres, un élément de drapeau, une élimination. C'est ce que « Mes erreurs » met en avant, au-dessus de l'explication." },
      { kind: "ajout", text: "« Mes erreurs » : **toutes les questions ratées**, avec ce qui manquait au moment de répondre — la bonne réponse, pourquoi la proposition choisie était fausse, et surtout l'astuce pour la retenir. Trois filtres : toutes, à revoir, répétées. Une question rattrapée depuis reste au journal, en retrait." },
      { kind: "changement", text: "**Les Playoffs s'arrêtent au BO7**. Les formats plus longs promettaient ce qu'un thème ne peut pas tenir : un BO21 de vingt questions en demande 420, et les mêmes questions revenaient dans le même match." },
      { kind: "correctif", coulisses: true, text: "Le moyen mnémotechnique et les notes par proposition **ne sont plus envoyés au navigateur pendant la partie**. Une astuce pour retenir une réponse la nomme, et une note qui dit pourquoi une proposition est fausse désigne les autres." },
      { kind: "correctif", text: "Le rectangle clair au milieu de l'écran du projecteur **a disparu pour de bon**. Il ne venait pas de la couleur d'ambiance mais de la colonne elle-même, que Firefox composait à part et recouvrait d'un voile gris." },
      { kind: "correctif", text: "Au projecteur, la teinte que prend l'écran selon le moment du duel — le pari perdu, le coup de chance — **couvre toute la scène**. Elle était peinte sur la colonne de texte : sur un écran large, elle dessinait un rectangle plus clair au milieu, aux bords nets, au lieu de colorer la partie." },
      { kind: "correctif", text: "Le menu, le salon et le projecteur réservaient en haut la hauteur de la barre de réglages audio, retirée depuis. **La bande morte qu'elle laissait** en bas de page a disparu." },
    ],
  },
  {
    version: "0.23.0",
    date: "2026-08-25",
    pousseur: "Pierre",
    title: "Aux quatre coins de l'écran, et à voix haute",
    entries: [
      { kind: "changement", text: "**Le jeu ne suppose plus le genre de qui joue**. Le salon annonce « Je suis en place », la mise haute devient « J'y crois » : des tournures qui vont à tout le monde. Sans point médian — un lecteur d'écran l'énonce, et le texte devient moins lisible en voulant être plus accueillant." },
      { kind: "ajout", text: "**Le temps restant s'annonce** : dix secondes, cinq secondes, temps écoulé. La barre qui se vide ne disait rien à qui ne la voit pas." },
      { kind: "ajout", text: "Chaque changement d'écran **est nommé à voix haute**, et le clavier repart du contenu de la nouvelle page au lieu de rester accroché au lien précédent." },
      { kind: "correctif", text: "Quitter une partie depuis la barre du haut **l'abandonne vraiment**. La confirmation l'annonçait, mais l'adversaire restait devant un salon que plus personne ne regardait." },
      { kind: "ajout", text: "Un retour et un accès au menu, **toujours au même endroit en haut à gauche**. Le retour va vers l'écran d'où l'on vient — la salle d'un duel remonte à la création d'un duel, pas à l'historique du navigateur." },
      { kind: "ajout", text: "Start à la manette, Échap au clavier : **un menu de pause** avec le son, les options, les nouveautés et la sortie. Le chrono, lui, continue de tourner : l'arbitrage reste au serveur." },
      { kind: "ajout", text: "**Un volume général en haut à droite**, qui commande la musique et les bruitages d'un seul geste. Le clic sur l'icône coupe le son et le rétablit au niveau qu'on avait choisi." },
      { kind: "changement", text: "Les curseurs de son **quittent le haut de l'écran de jeu**, où ils traînaient au milieu de la partie. Leur dosage reste dans les Options ; le volume général est dans la barre." },
      { kind: "ajout", text: "Quitter une partie en cours **demande confirmation**. Un retour malencontreux ne l'abandonne plus." },
      { kind: "correctif", text: "**Un volume mis à zéro reste à zéro**. Il remontait à fond au rechargement, chez qui avait justement coupé le son." },
    ],
  },
  {
    version: "0.22.0",
    date: "2026-08-22",
    pousseur: "Pierre",
    title: "Les figures, et un projecteur qui ne cache plus rien",
    entries: [
      { kind: "ajout", text: "Chaque joueur **choisit sa figure dans le salon**, parmi dix. Elle le suit ensuite partout : au duel, au projecteur, sur le résumé du match." },
      { kind: "changement", text: "Le projecteur **ne fait plus défiler les informations une par une** pour les ranger ensuite. Question, mises et réponses restent à l'écran côte à côte, du début à la fin." },
      { kind: "changement", text: "**La certitude s'affiche en grand**, à la taille de la question. C'est ce que le duel met en jeu : ce qu'on a osé annoncer avant de savoir." },
      { kind: "changement", text: "La courbe des scores est **réservée à la dernière question**, où elle résume le duel, au lieu de clore chacune d'elles." },
      { kind: "ajout", text: "L'écran de chargement **prend la typographie du jeu**, sur le décor plutôt qu'à sa place. Il ne s'affiche pas du tout quand l'attente est brève." },
      { kind: "changement", text: "Le résumé du match **dit qui a remporté chaque manche**, avec le nombre de bonnes réponses et la meilleure série." },
      { kind: "correctif", text: "**Les scores redeviennent lisibles** : les chiffres étaient dessinés dans la police des titres, où un zéro ressemble à tout sauf à un zéro." },
      { kind: "correctif", text: "Le décor **ne recouvre plus le contenu** sur les écrans de fin de duel et de projecteur." },
      { kind: "correctif", text: "L'historique **nomme les adversaires** au lieu d'afficher leur identifiant technique." },
      { kind: "changement", text: "**Réglages à la manette** : A pour entrer dans un curseur, ◀ ▶ pour changer, B pour en sortir. Avant, les flèches réglaient sans qu'on l'ait demandé, ce qui rendait la navigation horizontale impossible." },
      { kind: "changement", text: "Les écrans de configuration n'affichent plus **que les cinq dernières parties**. L'historique complet vit dans les statistiques." },
      { kind: "correctif", text: "L'historique des duels **ne compte plus les manches de Playoffs comme des duels** à part entière." },
      { kind: "changement", text: "**Le mode « Texte libre » est retiré** : aucune question de culture générale n'y était rattachée, et le choisir échouait à tous les coups." },
      { kind: "correctif", coulisses: true, text: "La bonne réponse **ne transite plus par le navigateur pendant la partie**. Elle n'arrive qu'au projecteur, quand elle ne décide plus de rien." },
    ],
  },
  {
    version: "0.21.0",
    date: "2026-08-21",
    pousseur: "Pierre",
    title: "Le jeu passe en grand écran",
    entries: [
      { kind: "changement", text: "Tous les écrans sont **repensés pour un écran d'ordinateur** : menu en liste verticale, configurations en deux colonnes, salon en vis-à-vis, propositions en 2×2." },
      { kind: "ajout", text: "**Un écran Options** : plein écran, volumes de la musique et des bruitages, rappel des commandes manette, et le compte." },
      { kind: "ajout", text: "**Un bouton plein écran** en haut à droite, présent sur tous les écrans." },
      { kind: "ajout", text: "Le code du salon **se copie d'un clic**, et se masque pour qui diffuse sa partie — le bouton copier continue de fonctionner." },
      { kind: "correctif", text: "Playoffs : **le code affiché est enfin celui qui fait entrer**. On peut aussi rejoindre sans code, comme pour un duel." },
      { kind: "ajout", text: "Playoffs : le thème de chaque manche est **annoncé sur un carton**, au démarrage de la manche." },
      { kind: "correctif", text: "Playoffs : un match gagné **n'est plus déclaré nul** quand personne n'atteint le nombre de manches requis." },
      { kind: "correctif", text: "Playoffs : la partie **ne reste plus bloquée après la dernière manche**, et le résultat du match redevient atteignable." },
      { kind: "ajout", text: "Playoffs : le thème de chaque manche peut être **tiré au sort, unique pour tout le match, ou choisi manche par manche**." },
    ],
  },
];

/** La version qui tourne, c'est-à-dire celle de la dernière livraison. */
export const VERSION = CHANGELOG[0].version;
