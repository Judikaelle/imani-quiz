# Audit inclusif du corpus — export du 10 novembre 2026

*Fait le 27 novembre 2026, en lecture seule, sur
`data/corpus/questions-2026-11-10.json` (4 042 questions). Rien n'a été
modifié. Les identifiants sont donnés par leurs huit premiers caractères.*

**Le périmètre.** Les chiffres portent sur les **3 218 questions de culture
générale** (thèmes `cg-*`), celles que le jeu pose. Les 824 questions de la
base de connaissance, restées chez Hyphe, ont seulement été balayées pour les
points 2 et 3 ; ce qu'on y a vu est signalé à part.

**Ce que cet audit ne sait pas.** L'export date du 10 novembre. Des retouches
de Debug › Corpus ou des lots d'astuces appliqués depuis ont pu changer un
texte : relire chaque question dans Debug › Corpus avant de la corriger.

**Appliqué le 28 novembre 2026.** Les corrections des sections 2, 3 et 4 —
« à corriger d'abord » comme « de moindre priorité », 19 questions — ont été
écrites dans la base de questions, par le chemin de Debug › Corpus (journal
des retouches, signé `pierre`). Deux formulations ont changé en route : Pierre
Curie a reçu « avec Marie Curie […] la moitié du prix » (Becquerel l'a aussi
partagé avec elle), et Toulouse-Lautrec est présenté par l'affiche « Moulin
Rouge – La Goulue » (Jules Chéret, l'une des propositions, a lui aussi fait
une affiche du Moulin Rouge). Hamilton se promène « le long du Royal Canal »,
le nom de son épouse n'ayant pas été vérifié.

## En bref

| | |
|---|---|
| Questions dont la réponse est une personne réelle ou un groupe de personnes | **1 080** |
| … dont un homme seul | **941** (907 hommes différents) |
| … dont une femme seule | **117** (116 femmes différentes) |
| **Part des femmes**, parmi les réponses d'une seule personne genrée | **11 %** (117 sur 1 058), à ± 1 point |
| Ancien nom d'une personne trans | **aucun** trouvé |
| Mégenrage | **aucun** avéré ; **1** question à reformuler par prudence (Judith Butler) |
| Contenu blessant ou stéréotypé | **aucun** franchement ; **6** tournures à reprendre, de faible priorité |
| Femmes présentées par leur conjoint | **5** à corriger d'abord, **4** de moindre priorité |
| Virginia Woolf présentée par son mari | **non** : le signalement ne se vérifie pas dans cet export |
| Questions qui parlent d'homosexualité, de bisexualité ou de transidentité | **1** sur 3 218 (Karla Sofía Gascón, `278ce33f`) |

## 1. La parité des réponses

### La méthode, et sa marge

Une liste de prénoms seule aurait mal servi : beaucoup de réponses sont des
noms uniques (Rembrandt, Hakuhō, Hypatie, Molière). On a donc procédé en
trois temps :

1. **Un filtre sur la forme de la réponse** : commence par une majuscule, sans
   article (« Le », « La »…), sans chiffre, cinq mots au plus — 1 764 réponses
   retenues.
2. **Une relecture de chacune**, thème par thème, pour écarter ce qui n'est
   pas une personne (pays, œuvres, studios, éléments chimiques, planètes) et
   donner le genre de chaque personne d'après ce qu'on sait d'elle — pas
   d'après son prénom. La géographie (287 réponses retenues par le filtre) n'a
   donné que des lieux.
3. **Une seconde passe sur ce que le filtre écarte** : réponses à article
   (« Le Caravage », « Le Corbusier », « Le Titien », « Le Greco »,
   « Le Bernin »), réponses longues qui nomment plusieurs personnes
   (« John Bardeen, William Shockley et Walter Brattain »…), « Les frères
   Lumière ». Seize réponses ajoutées ainsi.

Le script de classement est resté hors du dépôt, dans le brouillon de la
session.

**La marge.** Le classement d'une personne relue a très peu de chances d'être
faux. Le risque est dans ce que le filtre a pu laisser passer sans que la
seconde passe le rattrape — de l'ordre d'une à deux dizaines de réponses
sur 1 080. Cela ne déplace la part des femmes que d'un point au plus :
**11 %, entre 10 et 12 %**.

**Les conventions.**

- Une **personne trans** est comptée selon son genre : Karla Sofía Gascón
  parmi les femmes.
- **Judith Butler** (`5cc7a5d5`) est comptée à part, comme personne non
  binaire ; **Banksy** (`1cbf7082`) comme personne d'identité inconnue.
- Un **pseudonyme** compte pour la personne qui l'a porté : « Currer Bell »
  (`a3058b26`) pour Charlotte Brontë, « Vernon Sullivan » pour Boris Vian.
- Les **groupes** sont comptés à part : 16 d'hommes seuls (dont huit en
  physique, souvent des Nobel partagés), 3 mixtes (Christo et Jeanne-Claude,
  Lise Meitner et Otto Frisch, Michel Pinçon et Monique Pinçon-Charlot), 1 de
  femmes (Kerri Walsh Jennings et Misty May-Treanor).
- Les **figures mythologiques** et les **personnages de fiction** ne sont pas
  des personnes réelles : comptés à part, plus bas.

### Les chiffres, par thème

| Thème | Hommes | Femmes | Part des femmes | Autres |
|---|---:|---:|---:|---|
| Anthropologie | 53 | 13 | 20 % | |
| Art | 150 | 9 | 6 % | 1 inconnu (Banksy), 1 groupe mixte |
| Biologie | 14 | 1 | 7 % | |
| Chimie | 37 | 1 | 3 % | |
| Cinéma | 85 | 24 | 22 % | 1 groupe d'hommes |
| Économie | 76 | 5 | 6 % | 1 groupe d'hommes |
| Histoire | 61 | 3 | 5 % | 1 groupe d'hommes |
| Informatique | 2 | 0 | 0 % | |
| Jeux vidéo | 17 | 0 | 0 % | 1 groupe d'hommes |
| Littérature | 111 | 22 | 17 % | |
| Mathématiques | 29 | 8 | 22 % | |
| Philosophie | 36 | 1 | 3 % | 1 personne non binaire |
| Physique | 39 | 0 | 0 % | 8 groupes d'hommes, 1 groupe mixte |
| Psychologie | 65 | 6 | 8 % | |
| Sociologie | 76 | 7 | 8 % | 1 groupe d'hommes, 1 groupe mixte |
| Sport | 89 | 17 | 16 % | 1 groupe de femmes, 2 groupes d'hommes |
| Mythologie (personne réelle : Akhenaton) | 1 | 0 | | |
| **Total** | **941** | **117** | **11 %** | |

Les groupes d'hommes du tableau en font 15 ; le seizième, « Les frères
Lumière », a été trouvé par la seconde passe.

**Par niveau**, la part ne bouge guère : 12 % en facile (25 sur 217), 12 % en
moyen (53 sur 444), 10 % en expert (39 sur 393) ; 4 questions sans niveau,
toutes avec un homme pour réponse.

**Mythologie** (hors chiffres ci-dessus) : 98 figures masculines, 58 féminines
et 2 couples mixtes (Geb et Nout, Deucalion et Pyrrha), soit **37 %** de
figures féminines. **Personnages de fiction ou de la Bible**, hors thème
mythologie : 10 masculins (James Bond, Mario, Victor Frankenstein, Abraham…),
1 féminin (Samus Aran).

### Ce qui ressort

- **Une réponse-personne sur neuf est une femme.** Les écarts tiennent aux
  thèmes : physique, informatique et jeux vidéo n'en ont aucune ; chimie,
  philosophie, histoire, économie et art restent sous 7 %.
- **Les femmes arrivent en grappes.** Dans plusieurs thèmes (anthropologie,
  mathématiques, sport, sociologie), elles sont regroupées dans une même série
  de questions, souvent formulées « première femme à… ». Ce n'est pas faux,
  mais cela fait de leur genre le sujet plus que leur œuvre.
- La physique en est l'exemple net : 39 hommes, aucune femme seule ; Marie
  Curie est rangée en chimie, Lise Meitner n'apparaît qu'en duo avec Otto
  Frisch, et Jocelyn Bell Burnell (`b6d92f71`) est nommée dans l'énoncé d'une
  question dont la réponse est son directeur de thèse — question bien écrite,
  qui raconte justement cette omission.

**Ce qu'on proposerait** : demander à Hyphe des questions dont la réponse est
une femme d'abord en physique, chimie, informatique, histoire, économie et
philosophie, sur leur œuvre plutôt que sur leur rang de « première femme ».

## 2. Anciens noms et mégenrage

**Recherche.** Les noms d'une quarantaine de personnes trans ou non binaires
connues, et leurs anciens noms quand ils sont fréquemment cités (les
réalisatrices Wachowski, Elliot Page, Caitlyn Jenner, Wendy Carlos, Lili Elbe,
Chelsea Manning, Lynn Conway, Sophie Wilson, Audrey Tang, Jan Morris, Renée
Richards…), plus les mots « transgenre », « transsexuel », « travesti »,
« non binaire », « intersexe », dans tous les champs des 4 042 questions —
énoncé, propositions, réponse, explication, astuce, notes des propositions.

**Résultat : aucun ancien nom.** Une seule question de culture générale parle
d'une personne trans : `278ce33f`, Karla Sofía Gascón, nommée par son nom et
accordée au féminin, sans faute. Les Wachowski n'apparaissent que dans une
question de la base de connaissance (`a8d2d31d`, « Le collectif des
Wachowski »), sans prénom ni genre.

**À reformuler par prudence : une question.**

| id | Énoncé | Ce qui pose problème | Proposition |
|---|---|---|---|
| `5cc7a5d5` | « Quelle philosophe a théorisé, dans « Trouble dans le genre » (1990), la performativité du genre… » | Judith Butler se dit non binaire et emploie en anglais le pronom *they* (à vérifier sur une source datée, l'usage ayant évolué depuis 2019 environ). « Quelle philosophe » n'est pas faux selon toutes les sources, mais genre la réponse. | « Qui a théorisé, dans « Trouble dans le genre » (1990)… ». La note de `75597ec1` (« Philosophe américaine de la performativité… ») pourrait suivre : « Figure américaine de la théorie de la performativité du genre… ». |

## 3. Contenus stéréotypés ou blessants

**Recherche.** Des listes de mots par domaine, dans tous les champs : genre
(« les femmes sont », « sexe faible », « instinct », « naturellement »,
« viril »…), origine (« race », « sauvage », « primitif », « indigène »,
« esquimau », « pygmée », « Indiens », « tribu », « nègre », « exotique »…),
handicap (« handicap », « nain », « aveugle », « sourd », « fauteuil »,
« cloué », « souffre de », « malgré son »…), santé mentale (« fou »,
« démence », « hystérie », « autisme », « trisomie »…). Chaque occurrence a été
relue dans son contexte ; la plupart sont des titres d'œuvres (« Les Maîtres
fous », « Moi, un Noir »), des concepts historiques présentés comme tels
(« sociétés dites primitives », la « dialectique du maître et de l'esclave »)
ou des faits médicaux neutres (`1a3d3fca`, trisomie 21).

**Résultat : aucune question blessante, aucun stéréotype de genre affirmé.**
Six tournures méritent d'être reprises, sans urgence :

| id | Où | Le texte | Ce qui pose problème | Proposition |
|---|---|---|---|---|
| `41f9d689` | énoncé | « Quel dieu égyptien nain, à l'apparence grotesque mais bienveillante… » (Bès) | Accole « nain » et « grotesque ». | « …dieu égyptien représenté en nain au visage grimaçant, protecteur… » — l'astuce dit déjà « grimaçant ». |
| `4615d093` | note d'une proposition | « James Stewart, photographe cloué dans un fauteuil roulant » | « Cloué dans un fauteuil » est une tournure validiste ; et le personnage a surtout une jambe dans le plâtre. | « …photographe immobilisé par une jambe dans le plâtre… ». |
| `770bcc05` | explication | « Cloué au lit dans les dernières années de sa vie » (Matisse) | Même tournure. | « Alité dans les dernières années de sa vie… ». |
| `45030209`, `ba7ca0b4` (et la note de `61f64901`) | énoncés | « les pygmées Mbuti », « les Mbuti (pygmées) » | Exonyme contesté par une partie des personnes concernées ; le nom du peuple suffit. | « les Mbuti de la forêt d'Ituri » — à trancher : Wikipédia garde « Pygmées » comme titre. |
| `ec5db5c3` | explication | « ses séjours chez les Indiens du Brésil » (Tristes Tropiques) | Terme daté. | « …chez des peuples autochtones du Brésil (Caduveo, Bororo, Nambikwara) » — les trois noms à vérifier. |
| `8f6f177a` | énoncé | « Quel peintre français, affecté d'une maladie osseuse qui limita sa croissance… » | Pour une question facile, le handicap sert d'indice d'identification. À discuter plutôt qu'à corriger : c'est un trait très connu de Toulouse-Lautrec, et l'explication le traite sobrement. | Laisser, ou commencer par l'œuvre : « Quel peintre français, affichiste du Moulin Rouge… ». |

**Base de connaissance (non jouée)** : rien de blessant relevé ; ses questions
sur la masculinité et l'homophobie (`05c28ed6`, `0463ef26`, `c419fa97`)
présentent des thèses de sociologie comme telles.

## 4. Femmes présentées par leur conjoint ou leur père

**Le signalement sur Virginia Woolf ne se vérifie pas dans cet export.** Sa
seule question, `d48ed91d`, la présente par ses romans (« Mrs Dalloway »,
« Vers le phare ») et le groupe de Bloomsbury ; Leonard Woolf n'apparaît nulle
part dans les 4 042 questions. Il a pu exister dans une version antérieure,
ou dans une autre base : à vérifier dans Debug › Corpus si le signalement
venait d'une partie jouée.

**Recherche.** « son épouse », « sa femme », « son mari », « sa fille »,
« sa veuve », « épouse de », « femme de », « fille de », « mariée à »,
« compagne de », « muse de », « maîtresse de », dans tous les champs, hors
mythologie ; puis la relecture de toutes les questions qui nomment Marie
Curie, Frida Kahlo, Simone de Beauvoir, Camille Claudel, Lee Krasner, et
d'autres artistes et scientifiques souvent citées par leur conjoint.

### À corriger d'abord

| id | Le texte | Ce qui pose problème | Proposition |
|---|---|---|---|
| `b25b3a5e` | « Quelle peintre mexicaine, célèbre pour ses autoportraits, était mariée à Diego Rivera ? » (Frida Kahlo) | Le seul indice qui la distingue est son mari. | « Quelle peintre mexicaine, qui apprit à peindre alitée après un grave accident de bus en 1925, a laissé 55 autoportraits ? » — l'explication actuelle porte déjà ces faits ; elle dirait alors autre chose (Rivera peut y figurer). |
| `6167dcc3` | « Quel physicien français a partagé avec son épouse le prix Nobel de physique 1903 ? » (Pierre Curie) | Marie Curie, lauréate du même prix, n'est pas nommée : elle n'est que « son épouse ». La note de Becquerel répète « pas avec son épouse ». | « Quel physicien français a partagé le prix Nobel de physique 1903 avec Marie Curie ? » ; la note de Becquerel : « A reçu l'autre moitié du même prix, pour la radioactivité spontanée ». |
| `0ac8963b` | note : « Simone de Beauvoir : Compagne de Sartre, jamais lauréate ni concernée par un refus du Nobel. » | Beauvoir n'est définie que par Sartre. | « Philosophe et romancière, prix Goncourt 1954 pour « Les Mandarins », jamais lauréate du Nobel. » |
| `f99b48bd` | réponse : « La main de son épouse, bague au doigt » (radiographie de Röntgen) | Anna Bertha Röntgen n'est nommée que dans l'explication ; dans la réponse et les quatre propositions, elle est « son épouse ». | Réponse : « La main d'Anna Bertha, son épouse, bague au doigt » ; « Le crâne d'Anna Bertha », etc. |
| `03c78e53` | note : « Lee Krasner : Peintre américaine abstraite, épouse de Jackson Pollock, style différent. » | Krasner, figure de l'expressionnisme abstrait, présentée par son mari. | « Peintre de l'expressionnisme abstrait new-yorkais, sans ces fleurs ni ces déserts. » |

### De moindre priorité

| id | Le texte | Proposition |
|---|---|---|
| `6779c1c1` | « …deux reines à la France, Catherine, épouse d'Henri II, et Marie, épouse d'Henri IV ? » | « …Catherine et Marie, toutes deux reines puis régentes ? » — Catherine régente pour Charles IX, Marie pour Louis XIII. |
| `336020fe` | « Quelle scientifique est célèbre pour avoir découvert le radium et le polonium avec son mari Pierre ? » | « …avec Pierre Curie ? » — elle est la réponse, mais le parallèle avec `6167dcc3` gagne à être symétrique. |
| `0441cf8b` | « …lors d'une promenade avec son épouse ? » (Hamilton, 1843) | Nommer Helen Hamilton (née Bayly), ou retirer le détail — le nom à vérifier. |
| `1b270761` | « Quelle épouse de Thor vit sa chevelure d'or coupée par Loki… ? » (Sif, mythologie) | « Quelle déesse nordique vit sa chevelure d'or… ? » — la mythologie présente souvent ses déesses par leur union (Parvati `6e8804ca`, Échidna `a801fb67`, Draupadi `4d58fa74`) ; ces trois-là suivent leurs sources et n'ont pas besoin de changer. |

### Relues et laissées telles quelles

Elles nomment la femme et disent ce qu'elle a fait : Marie-Anne Paulze,
« épouse et collaboratrice » qui dessine les planches de Lavoisier
(`c43af009`) ; Yelizaveta Svilova, monteuse de « L'Homme à la caméra »
(`d236f9c4`) ; Anna Freud, « fille de Sigmund Freud », mais réponse pour son
propre livre (`45524d64`) ; Hypatie, « fille de Théon » (`d70d75f6`) ; Camille
Claudel, « élève, assistante et compagne de Rodin, sculptrice de « La Valse »
et de « L'Âge mûr » » (note de `4172feef`) ; Kathryn Bigelow, dont l'explication
rappelle qu'elle devançait son ex-mari James Cameron (`1f320107`) ; Émilie du
Châtelet et Voltaire (`420ffed3`).

**Base de connaissance (non jouée)** : `c04641c5` (Marc Bloch, entré au
Panthéon « avec son épouse Simonne ») — Simonne Bloch pourrait y être présentée
pour elle-même, et non comme « son épouse ».

## Ce qui manque au corpus

Une seule question sur 3 218 aborde l'homosexualité, la bisexualité ou la
transidentité, et c'est par la nomination de Karla Sofía Gascón aux Oscars.
Ni Stonewall, ni le drapeau arc-en-ciel, ni la condamnation d'Alan Turing (sa
question, `563ac0d1`, porte sur la machine de Turing), ni le mariage pour
tous n'y figurent. C'est ce que vient combler la proposition voisine,
[`2026-11-27-fiertes.json`](2026-11-27-fiertes.json) : vingt questions, dont
onze ont une personne pour réponse — cinq femmes, six hommes.
