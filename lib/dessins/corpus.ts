/**
 * Quelle question du corpus montre quel dessin, par son identifiant — celui
 * que montre Debug › Corpus.
 *
 * Les questions de culture générale vivent dans la base de questions, qui
 * appartient à Tricky Quiz depuis le 23 novembre 2026 ; la table reste ici
 * pourtant, et non dans un champ de la question, parce qu'un dessin est du
 * CODE : il part avec le déploiement, et une question qui le nommerait avant
 * qu'il existe n'aurait rien à montrer.
 *
 * Le premier lot (24 novembre 2026) relie surtout des questions du corpus aux
 * dessins de la maquette qui en disent la même chose : la baleine de trente
 * mètres, l'étrier de trois millimètres. Une paire n'y entre que si le dessin
 * montre ce que dit la question ou son information, sans la contredire — la
 * mer Morte de la maquette est à −430 m quand l'information dit 440 : elle
 * n'y est pas.
 */
export const DESSIN_DU_CORPUS: Readonly<Record<string, string>> = {
  "16e498cd-b9f7-4714-b50b-c675c5fe39b5": "araignee", // Combien de pattes possède une araignée adulte ?
  "69d94ae9-0926-41e5-9fa5-1b87f0ffde04": "peau", // Quel est le plus grand organe du corps humain ?
  "c27cc57f-2ffe-4ccc-8816-ddd71d1bc867": "baleine", // Quel est le plus gros animal ayant jamais existé sur Terre ?
  "1e966379-1622-47df-acc9-be5e55e1b30b": "eau", // Quelle est la formule chimique de l'eau ?
  "d47b2752-4010-48af-9dd7-41fc943c4da1": "ottawa", // Quelle est la capitale du Canada ?
  "25e9bc18-6586-4c8c-aa16-9ea7d3135d67": "ottawa", // Ottawa est la capitale de quel pays ?
  "2b9ee691-12df-4935-9e43-0c98cc4afa93": "femur", // Quel est le plus long et le plus solide os du corps humain, situé dans la cuisse
  "03f280aa-3d3a-40e6-917a-978a590415f9": "mercure", // Quel métal est liquide à température ambiante ?
  "79ce31e1-21ca-468b-889e-d1e2c158fdd9": "rugby", // Quel sport collectif se joue avec un ballon ovale, deux équipes de 15 joueurs, o
  "30af3463-56e1-4d00-af4f-5ea125f722a7": "saturne", // Quelle planète possède les anneaux les plus visibles et spectaculaires du Systèm
  "e7116923-3393-4983-ab59-16166c77034c": "groenland", // Quelle île, la plus grande au monde, est un territoire autonome rattaché au Dane
  "b5547704-8413-43af-a092-08d5533fdaf6": "azote", // Quel gaz représente environ 78 % de l'atmosphère terrestre ?
  "066735cc-cc85-484a-9ec8-fe5971ba3f1f": "azote", // Quel gaz est le plus abondant dans l'atmosphère terrestre, en volume ?
  "592449ea-397c-43d5-8d8c-9ecbd5a2a997": "azote", // Quel gaz représente environ 21 % de l'atmosphère terrestre ?
  "f696af7c-8feb-4d44-be8e-b3761eccd2c3": "girafe", // Combien de vertèbres cervicales possède une girafe ?
  "4338b70e-6194-4fc9-b39d-54dd1d635453": "chauve", // Quel est le seul mammifère capable de voler activement, et non simplement de pla
  "45e5b544-57cd-4da7-b9ea-5deaa38477ca": "mariannes", // Où se trouve le Challenger Deep, le point le plus profond des océans, à plus de 
  "f5db0594-750c-4b7d-b05b-17d1477cf3c2": "lumiere", // Quelle est la vitesse de la lumière dans le vide, arrondie ?
  "473d9ffe-ca55-4e3a-a8ad-2243d3630199": "fer", // Quel est le symbole chimique du fer ?
  "6038f309-b639-44cb-990a-a24811f13533": "sang", // Combien de litres de sang, en moyenne, un corps humain adulte contient-il ?
  "2ff5802a-e563-4047-97ef-145ff6084c94": "crabe", // Combien de pattes, pinces comprises, possède un crabe typique ?
  "b129af38-5158-47a3-9161-a66bf6701a4b": "etrier", // Quel est le nom du plus petit os du corps humain, situé dans l'oreille moyenne e
  "7a9a8f4c-9595-4d01-8bc3-c5a77817baf3": "eaucorps", // Quelle substance représente environ 60 % de la masse du corps humain adulte ?
  "91b830f5-31aa-41c6-a4e8-f48c300f0083": "argent", // Quel métal est le meilleur conducteur de l'électricité et de la chaleur ?
  "843c216a-8746-4b4d-b8bf-3cf4ef1abbc6": "anneelumiere", // Quelle unité mesure la distance parcourue par la lumière en une année ?
  "ede348cb-28eb-476d-8cfd-f3100cb9718f": "brasilia", // Quelle est la capitale du Brésil ?
  "53dbc36d-a092-4315-b277-f6a57ca1feb6": "brasilia", // Brasilia est la capitale de quel pays ?
  "6671b102-5179-4937-b343-0d4821c11e39": "ankara", // Quelle est la capitale de la Turquie ?
  "45ec2c22-9e75-4023-9814-66acbf0562e9": "ankara", // Ankara est la capitale de quel pays ?
  "270de938-66e5-4450-bd76-62ae126c31f1": "ankara", // Quelle ville, simple bourgade ottomane d'environ 30 000 habitants au début du XX
  "a45a4a82-5a2f-4d7e-b0bc-1a2a0717754b": "kilimandjaro", // Quel est le plus haut sommet d'Afrique, un volcan situé en Tanzanie ?
  "7a6b870f-4927-4e05-b27d-306732ef45de": "loire", // Quel est le plus long fleuve entièrement français, se jetant dans l'océan Atlant
  "03e66206-e23f-4845-b49c-94ad67f0260a": "fuseaux", // Quel pays possède, grâce à ses territoires ultramarins, le plus grand nombre de 
  "00180561-bf38-48d7-9405-55a135dbb6db": "arctique", // Quel est le plus petit des cinq océans du globe ?
  "1e009934-79fd-47e3-a179-ecd6cf138e5a": "berlin", // En quelle année le mur de Berlin est-il tombé ?
  "3baea461-636f-4479-bf6f-fe6b96da6bce": "colomb", // En quelle année Christophe Colomb atteint-il les Amériques pour la première fois
  "fdbc2a5b-4dd7-42e1-8105-4e88ec4a2fb0": "gagarine", // Qui a été le premier être humain à voyager dans l'espace, en 1961 ?
  "3805e729-22c0-43f6-b26d-7dfbf8538b2c": "gutenberg", // Vers quelle année Johannes Gutenberg a-t-il mis au point l'imprimerie à caractèr
  "5e1f7a04-0504-45e4-bd1f-e28b029b20d9": "uranus", // Quelle planète du Système solaire tourne « sur le côté », avec un axe de rotatio
  "af7a0901-6840-4ca6-965e-cfac0c5594a5": "voielactee", // Comment s'appelle la galaxie qui abrite le Système solaire ?
  "09d7bd42-ba9b-4911-bea3-06c52dea5581": "premiers", // Quel est le seul nombre premier pair ?
  "09572de7-0c9b-4073-b3eb-5878b8ebd762": "or1618", // Combien vaut le nombre d'or, cette proportion souvent associée à l'harmonie esth
  "7094845b-00bd-4425-ae55-e7dbe9e58b70": "alexandrin", // Comment appelle-t-on un vers de douze syllabes, particulièrement employé dans la
  "149f856a-5d40-461a-a73c-3f74e45c38bf": "canberra", // Quelle est la capitale de l'Australie ?
  "967c69db-985b-419a-be31-2974f0db762a": "canberra", // Canberra est la capitale de quel pays ?
  "c5919ee7-1272-43ee-aa31-c63bbdbddb77": "pacifique", // Quel est le plus vaste océan du globe ?
  "6326ee19-a990-420f-b8ab-df55b3f79033": "marches", // En quelle année a eu lieu la prise de la Bastille ?
  "ea577370-eb01-4067-8718-274b7565341f": "aurore", // Quel est le symbole chimique de l'or ?
  "1f2ee3b1-c206-443a-a283-bdc72ea2b711": "foot", // Combien de joueurs composent une équipe de football sur le terrain, gardien incl
  "459d20e0-62b6-4423-a191-7bf53ca40303": "mars", // Quelle planète est surnommée la « planète rouge » ?
  "1a828407-3cb1-4ccc-86bd-60d0b4b64ca4": "dents", // Combien de dents compte la denture définitive d'un adulte humain, dents de sages
  "7b17c15a-3f74-4dbb-a8d7-11ccc0dd313d": "vatican", // Quel est le plus petit État souverain du monde, enclavé dans la ville de Rome ?
  "c49cda54-aa4c-41d1-bbc4-1bcec9c2cecd": "os", // Combien d'os compte, en général, le squelette d'un adulte humain ?
  "02afa7fb-21b7-4220-9171-ad08d5280dc4": "soleil", // Quel roi de France, ayant régné 72 ans, a été surnommé le « Roi-Soleil » ?
  "8144606a-d3d5-4bc4-865c-f58505290acf": "arbre", // Quel gaz les plantes absorbent-elles principalement lors de la photosynthèse ?
  "cf9f3d54-05e0-4b54-9a6d-603143e5d09f": "sahara", // Quel est le plus grand désert chaud du monde ?

  // Dessinés pour elles (lib/dessins/lots/lot-05).
  "49b412c4-1d3f-4c89-ba1e-721c45d72dde": "cotes12", // Combien de paires de côtes compte le squelette humain ?
  "a193bd8f-5d7d-44e8-85d2-6a6c11bfda0b": "demivie64", // Comment définit-on la demi-vie (ou période radioactive) d'un isotope radioactif 
  "a1e84daa-53e8-469c-8cc6-ff9b2b93789f": "diviseur", // Comment appelle-t-on un entier par lequel un autre se partage exactement, sans r
  "62289ec8-6b1c-4740-8f11-3441f06b3785": "fibocolonnes", // Quel est le nom de la suite de nombres où chaque terme est la somme des deux pré
  "32a59885-8d60-4e4c-8880-35fdbb5c52ef": "huitplanetes", // Combien de planètes compte le Système solaire depuis la reclassification de Plut
  "0af2c097-5e33-4f88-9bb3-f279493d8c56": "hydrogene74", // Quel élément chimique représente à lui seul environ 74 % de la masse de la matiè
  "e173bdf7-6049-4ca9-aaf3-fac3f82631ed": "mediane", // Comment appelle-t-on la valeur centrale d'un ensemble de données ordonné ?
  "a43c3085-88d2-40e0-bbaf-fd9c44ce0e15": "nombrepremier", // Comment appelle-t-on un nombre entier supérieur à 1 qui n'est divisible que par 
  "1c77e98c-48d9-4ced-9856-b79940c22664": "pideroule", // Quelle est la valeur approximative du nombre pi (π) ?
  "95b78719-5516-425a-8e9c-e429881eb81a": "pourcent15", // Combien font 15 % de 200 ?
  "cecbbacb-f7b7-4bd4-b493-b0d2651e8c32": "pythagore", // Quel mathématicien grec est célèbre pour son théorème reliant les trois côtés d'
  "966202cd-dd53-4f2a-8153-b53373e28317": "son340", // Quelle est la vitesse du son dans l'air, approximativement, au niveau de la mer 
  "e8a78de4-53c8-42bf-92df-d90c4808d671": "tempsfort", // En solfège, quel temps d'une mesure à 4/4 est le plus fort ?
  "1a3d3fca-39f2-4429-a141-a6f261e822bd": "trisomie21", // Le syndrome de Down est dû à un chromosome surnuméraire sur quelle paire ?
  "d7b45c78-05a8-42d8-b90f-257ca1873a04": "victoria", // Quel navigateur portugais a dirigé la première expédition à faire le tour du mon

  // Dessinés pour elles (lib/dessins/lots/lot-06).
  "5f2c6659-5250-4a4b-a375-a74c8705d795": "drapeaugrece", // Quel pays correspond à ce drapeau ?
  "86d3ca36-e3db-41b3-ab9b-c671e31042dc": "gazco2", // Quel gaz est principalement responsable de l'effet de serre additionnel lié aux 
  "eb74086f-1276-4056-9486-118d8068a70a": "geomonaco", // Avec une densité d'environ 18 700 habitants au km² sur seulement 2,08 km², quel 
  "adf46f16-fe98-45ab-8859-b2ea2397ee04": "hydrogeneun", // Quel élément chimique a pour numéro atomique 1 ?
  "d697faab-0792-42fa-8deb-145117019585": "jeutetris", // Quel jeu de puzzle, créé en 1984 par le programmeur soviétique Alexey Pajitnov, 
  "0baa2062-f00f-4b56-a659-c575d71e6cb6": "massepoids", // Quelle est la différence fondamentale entre la masse et le poids d'un objet ?
  "c902f34d-cecd-4f49-9996-a9674a45ea47": "mathanniv", // Comment appelle-t-on le résultat contre-intuitif selon lequel, dans un groupe d'
  "0f40a3ec-bdd4-43e9-9d51-1762e806bce9": "mitosecopie", // Quel processus permet à une cellule de se diviser en deux cellules filles identi
  "f2a37937-5614-4cfa-83a0-d3aadf27c163": "neutralisationsel", // Comment appelle-t-on la réaction chimique entre un acide et une base, produisant
  "274ceea8-f399-45ee-9a9b-f160ca1f7d8e": "notationsci", // Comment appelle-t-on la représentation d'un nombre … entre 1 et 10, multiplié pa
  "5be48bc1-63a0-4611-9996-3fc6aad8c25d": "pascalsomme", // Comment appelle-t-on le triangle formé par l'empilement des coefficients binomia
  "68156947-abdb-4c9c-87bc-fe6ba9746d94": "phestomac", // Quel est le pH moyen du suc gastrique, le liquide digestif sécrété par l'estomac
  "1cd32395-7e13-42b7-a7f7-b78593d0f77c": "photosynthese6", // Quels sont, dans l'équation générale de la photosynthèse (6 CO2 + 6 H2O + lumièr
  "9dc1bad7-4a13-4b45-987d-6210217a7124": "psydunning", // Que désigne l'effet Dunning-Kruger ?
  "8eb57323-49ba-4419-89b2-2cb985739301": "varsoviereb", // Quelle capitale, bâtie sur la Vistule, a été détruite à plus de 80 % durant la S

  // Dessinés pour elles (lib/dessins/lots/lot-07).
  "d712b74d-ed38-4e20-98f6-e9d56f8a7a24": "adnhelice", // Quelle molécule porte l'information génétique dans les cellules ?
  "6d5540a9-1fd4-4869-a19d-d5dd4f17f2b1": "drapeauchine", // Quel pays correspond à ce drapeau ?
  "aacfb30d-6758-46fa-8d71-192c49deadf4": "drapeautcheque", // Quel pays correspond à ce drapeau ?
  "40966aab-61d2-479b-bf55-cd8206f759e6": "eautroisetats", // Quelle est la seule substance à exister naturellement dans les trois états de la
  "30a541aa-7084-4336-814e-58bd46f06314": "fuseauxrussie", // Quel pays possède le plus grand nombre de fuseaux horaires sur un territoire d'u
  "472643e9-e7c4-42fd-a4a6-782a5bba3dcb": "homerunbases", // Comment appelle-t-on, au baseball, un coup qui permet au batteur de faire le tou
  "b6e3e063-fcc3-4473-9573-8b88e7a1329d": "isotopecarbone", // Quel concept, désignant des atomes d'un même élément chimique de masses atomique
  "9245e06e-4801-44c7-9ff4-5c573da32a7f": "mareelune", // Qu'est-ce qui explique les marées océaniques sur Terre ?
  "f273965b-0724-4c42-846c-92992fb37121": "mathdivision", // Comment appelle-t-on l'opération mathématique inverse de la multiplication ?
  "e9e288c0-d3c0-49d7-b5ad-12a979301cae": "mathregulier", // Comment appelle-t-on un polygone dont tous les côtés et tous les angles sont éga
  "2507e452-08fb-4a1b-9a2d-e9cec301ea3d": "mercureannee", // Quelle est la planète la plus proche du Soleil ?
  "71b126a2-b675-47f2-9c82-79f10c99256c": "moutonsnz", // Quel pays insulaire d'Océanie, composé de deux îles principales, compte environ 
  "3d813259-cbf8-4087-b55f-426c231bb51a": "sonarecho", // Quelle paire réunit deux groupes d'animaux sans proche parenté qui ont, chacun d
  "9a16a7c6-e098-4a5d-bdec-ce59c6176892": "sportcurling", // Quel sport d'hiver consiste à faire glisser des pierres de granit sur une piste 
  "5f4c7022-6de6-4f9d-b691-2a19d04f7c02": "zeroabsolu", // Quelle est la température du zéro absolu, exprimée en degrés Celsius ?

  // Dessinés pour elles (lib/dessins/lots/lot-08).
  "7c10ebc9-abc2-495e-9a90-eceee983d54d": "baikaleau", // Quel lac, le plus profond du monde avec plus de 1 600 mètres, contient à lui seu
  "54f49c19-64ec-4814-b0b9-8f3a191dc26f": "bioretine", // La rétine humaine compte environ 120 millions de bâtonnets. Combien compte-t-ell
  "12dde886-4378-4415-bb4c-9add2c167cdc": "bioserpent", // Combien de vertèbres possède, approximativement, un serpent ?
  "4c4a17cc-33ee-4599-b715-6c64b0e02216": "chimiec14", // Quelle est la demi-vie (période radioactive) du carbone-14, isotope utilisé pour
  "8818f956-95ed-4bd7-b144-7b9cc9237f4d": "chimienaturels", // Environ combien d'éléments chimiques existent à l'état naturel sur Terre ?
  "044d1cdc-adf5-47b8-9984-1932ae11e13a": "ecopareto", // Quel économiste et sociologue italien est à l'origine du principe empirique selo
  "1e7daa36-fde0-4316-bfcf-8cacab447b32": "goncourtdix", // Quelle académie littéraire, née du testament d'un écrivain du XIXe siècle, réuni
  "2aaf1205-9f5d-461b-9fb7-53a0bc4b525f": "mathdodeca", // Quel est le seul solide de Platon dont les faces sont des pentagones réguliers ?
  "0611625b-a1bc-4089-975b-9adb293f98ac": "mathsyracuse", // Comment appelle-t-on la conjecture non résolue selon laquelle, en appliquant rép
  "6827f1a7-3d0b-416f-b676-432f667c8d95": "motoagostini", // Quel pilote moto détient le record absolu du plus grand nombre de titres de cham
  "1592467d-9fe5-41fd-82b3-fd91dfab1bb5": "physboyle", // Quelle loi physique énonce qu'à température constante, la pression et le volume 
  "5520392f-5b36-4a51-813d-d0074c69cd5a": "rallyeloeb", // Quel pilote a remporté neuf titres consécutifs de champion du monde des rallyes 
  "68b28d50-bd9e-44fe-abd2-54f19b71452b": "sportbrady", // Quel quarterback américain détient le record du plus grand nombre de victoires a
  "a562cf93-7a33-4b3a-97d8-438a46a41ef2": "tunnelgothard", // Inauguré en 2016 et long de 57,1 km, quel est le plus long tunnel ferroviaire du
  "52c69b0a-2ff1-409a-91af-011597b1ea2d": "vivantdomaines", // Combien de domaines du vivant la classification de Carl Woese (1990) distingue-t

  // Dessinés pour elles (lib/dessins/lots/lot-09).
  "3d51e1bc-e8d1-4cff-aac6-9caeb4659abe": "bellpartitions", // Que comptent les nombres de Bell (1, 1, 2, 5, 15, 52...) en combinatoire ?
  "63d93370-b4f7-403d-b071-b2bdeba03064": "bioarthropodes", // Quel embranchement du règne animal, qui regroupe insectes, arachnides et crustac
  "44d0fd6e-a2e8-4eb0-9356-f80057c4d1c4": "biogrenouille", // Combien de cavités possède le cœur d'un amphibien comme la grenouille ?
  "5b2e8b46-d539-468e-8d2e-ade1f25d2bcb": "catalanhuitneuf", // Démontrée par Preda Mihăilescu en 2002, quelle conjecture de 1844 affirme que 8 
  "fdbe4419-aeca-416c-a7b9-46f26e458e64": "chimieazote", // À quelle température approximative l'azote devient-il liquide, sous pression atm
  "61bad35e-e3aa-4d80-8d10-43f5e2c45e5b": "chimiebrome", // Quel est le seul non-métal liquide à température ambiante ?
  "7d4122e9-6a1d-4f7d-b11b-395bcd66311a": "fusionhelium", // Au cœur du Soleil, quel est le bilan de la chaîne proton-proton, la suite de fus
  "b30b3464-00f6-466d-911b-e626de573369": "keplerorange", // Formulée en 1611 par un astronome allemand, quelle conjecture sur l'empilement d
  "df7e4167-4bea-4667-898e-7f73aab984cd": "luneganymede", // Quel est le plus grand satellite naturel de Jupiter, aussi la plus grande lune d
  "ff6db08e-0233-43a0-8f7c-31e32da3228f": "musiquesixhuit", // Le 6/8, une mesure composée, regroupe ses croches en groupes de combien ?
  "d74c443f-066d-4d54-90c7-36585aaeea13": "phsangetroit", // Quelle est la plage normale du pH sanguin chez l'être humain ?
  "7b3e65ea-650a-40be-b0e1-b6318bc0cf77": "probamonty", // Dans le paradoxe de Monty Hall, quelle est la probabilité de gagner la voiture e
  "f39bb67c-630d-4c93-897e-9db681ca3f06": "quarksix", // Combien de saveurs (types) de quarks compte le modèle standard de la physique de
  "c40bab00-778b-415e-9795-97292ccabd7f": "tclgalton", // Quel théorème de probabilités énonce que la somme d'un grand nombre de variables
  "dcce85e2-4d87-4af6-b4bc-7913a15c6125": "uraniumdose", // Pour le combustible des réacteurs nucléaires civils à eau légère, à quel taux d'

  // Dessinés pour elles (lib/dessins/lots/lot-10).
  "9292e01d-5777-4ffe-b438-3f030fcde76e": "aabachanson", // Quelle structure de chanson, illustrée par « Over the Rainbow », fait entendre t
  "895ac02e-082e-468f-8684-e01c803d1655": "archimedeacier", // Quel principe physique énonce que tout corps plongé dans un fluide subit une for
  "30ab4a41-abe1-47a3-b180-64871820a46f": "cricketcent", // Quel joueur de cricket est le seul de l'histoire à avoir marqué 100 centuries (a
  "71e95c24-abf8-43b4-8a37-3ffd6d967eb7": "crococoeur", // Combien de cavités compte le cœur des crocodiliens ?
  "2ca45bc8-d8f9-476c-bea1-247819f0098d": "curlingcanada", // Quelle nation détient le record du plus grand nombre de titres au championnat du
  "1e4239b4-6bd6-4caf-9fde-122ef39c043f": "drepanofaucille", // La drépanocytose (anémie falciforme) résulte d'une mutation ponctuelle touchant 
  "7f675e7e-e737-476d-b710-a4af5ea0314c": "entomodeuxtiers", // Quel est le nom scientifique de la discipline qui étudie les insectes ?
  "7b033772-d780-4941-9f73-499ff6a537d2": "gammaplomb", // Parmi les trois principaux types de rayonnement radioactif, lequel correspond à 
  "94a9119d-46a7-4653-9506-37b7262d63ee": "glaceiceberg", // Comment appelle-t-on la grandeur physique qui mesure la masse contenue dans un v
  "6c7dd773-69d6-4a1e-97f8-f8f34b974b27": "haberbosch", // Quel procédé industriel du début du XXe siècle permet de synthétiser l'ammoniac 
  "b716d630-74c9-4339-8714-ff6983066f29": "marsupialnaissance", // Quelle est la principale différence de reproduction entre les marsupiaux et les 
  "3f0f30bb-1fa2-43bd-9a75-c03d2e4c94a0": "matricediag", // Comment appelle-t-on une matrice carrée dont tous les éléments sont nuls, à l'ex
  "69d0b821-393a-439a-81cf-3d4787cf4c83": "metamorphosenymphe", // Quelle est la différence entre métamorphose complète et incomplète chez les inse
  "1a59bd85-cc04-46b5-827b-a7206a8f34b6": "ondesligo", // Le 14 septembre 2015, LIGO détecte pour la première fois des ondes gravitationne
  "40d109a7-9c02-4852-80b2-4cb98a014819": "ozonecfc", // Quel type de composés chimiques, aujourd'hui interdits par le protocole de Montr

  // Dessinés pour elles (lib/dessins/lots/lot-11).
  "b8e3e8e4-896e-4c2b-aac9-3b21fcaa0569": "abeilledanse", // Quel scientifique autrichien a décrypté la « danse frétillante » des abeilles, d
  "f932b9e4-4af2-4ef5-808b-7028009eb5b7": "abeillesexe", // Chez les abeilles, comment le sexe d'un individu est-il généralement déterminé ?
  "0d88bab2-89c5-49c6-96c3-82827b733ac1": "adnokazaki", // Comment appelle-t-on les courts segments d'ADN synthétisés de façon discontinue 
  "5d6e2dfa-f047-436d-8066-c629f75ae4d7": "chimiefullerene", // Quelle forme du carbone, aux molécules de 60 atomes dessinant un ballon de footb
  "f587cc0e-0275-4bf9-9aea-be8447f695e2": "geomorley", // Quel théorème de géométrie, découvert à la fin du XIXe siècle, énonce que les po
  "72e9fe67-10da-4c55-bee0-79b17e22b04e": "geonapoleon", // Quel théorème de géométrie énonce que les centres des triangles équilatéraux con
  "82b07f43-2b55-4063-93c9-84130998601d": "geopick", // Quel théorème de géométrie permet de calculer l'aire d'un polygone dont tous les
  "b347d415-e778-4856-bfd4-42438abd9861": "geovarignon", // Quel théorème de géométrie énonce que les milieux des côtés d'un quadrilatère qu
  "1d981e38-5516-43bf-b764-d0a941c584b3": "geoviviani", // Quel théorème de géométrie, dû à un disciple de Galilée, énonce que pour tout po
  "c88c5d27-b3dc-429c-88f3-7bf412b90e99": "musiqueaccords", // Dans une gamme majeure, quels sont les trois accords dits « primaires » qui, à e
  "e73d5156-3de5-44d0-96b5-623c3ea62ee3": "musiquesyncope", // Comment appelle-t-on une note attaquée sur un temps faible et prolongée sur le t
  "e18c6b6d-53ae-408e-a533-c2a1c13aff2b": "ondedoppler", // Comment appelle-t-on le phénomène par lequel la fréquence perçue d'une onde chan
  "f6e5751c-8480-4b43-9d00-d74c23cbfdea": "ondesantibruit", // Comment appelle-t-on le phénomène ondulatoire par lequel deux ou plusieurs ondes
  "0b1bbc73-ee87-472d-8c35-0e930daf51e1": "opticmalus", // Que décrit la loi de Malus en optique, formulée I = I₀cos²θ ?
  "d2aa8eec-0770-4a5a-a9df-70c3d1b12bec": "optiquefermat", // Quel mathématicien français du XVIIe siècle a énoncé le principe d'optique « du 

  // Dessinés pour elles (lib/dessins/lots/lot-12).
  "834218f1-1c72-498a-a12b-fc308f2d48b4": "atomethomson", // En 1904, quel physicien propose le modèle atomique dit du « plum pudding » (pudd
  "adf29521-e59f-4cc2-b312-af398c5468eb": "biocleserrure", // Quel modèle historique (Emil Fischer, 1894) décrit la spécificité entre une enzy
  "d698b4d8-f992-4a85-a92e-f9b47aca2835": "chimieionique", // Quel type de liaison chimique unit le sodium et le chlore dans le sel de cuisine
  "595a519a-d198-44f2-998c-c49af02c82ee": "chimierutherford", // Quel scientifique a proposé, en 1911, un modèle « planétaire » de l'atome avec u
  "82af06e4-62ed-4e5e-b1cd-873d4be367b6": "fusionfer", // Au cœur des étoiles massives, la chaîne des fusions s'arrête à quel élément, don
  "19f908b8-c75a-4cb1-b89d-a7aadbba9e75": "geosemblables", // Comment appelle-t-on, en géométrie, deux figures qui ont exactement la même form
  "61782319-b4dd-4625-a3b3-c849b95753a1": "mathstopologie", // Comment appelle-t-on la branche des mathématiques qui étudie les propriétés des 
  "dd5823aa-f869-4f5c-b159-cb4fe890ad90": "musiqueaugmentation", // Comment appelle-t-on le procédé de composition qui reprend une mélodie ou un mot
  "0d38c5d0-2da4-4e85-a3e8-7363f46e4551": "musiquerenversement", // En harmonie, comment appelle-t-on le fait de placer à la basse une autre note de
  "0ac06415-c454-443e-a65d-c8444883ec3e": "ondediffraction", // Comment appelle-t-on le phénomène par lequel une onde change de direction en con
  "62a41f58-65e9-49b7-ba36-4b54a71efc1a": "optiquereflexion", // Qu'est-ce que la réflexion totale interne, phénomène à la base des fibres optiqu
  "3982e4a7-0552-462a-a1cd-8d8e8e643447": "photoeinstein", // Albert Einstein a reçu le prix Nobel de physique 1921 non pour la relativité, ma
  "49248e4a-a547-4c1c-91e3-9a4bf9650ac3": "physiquebernoulli", // Selon le théorème de Bernoulli pour un fluide parfait en écoulement stationnaire
  "dd9b98e2-3d6c-47a2-8565-85cfa8315907": "physiqueyoung", // Au début du XIXe siècle, quel savant montre, en faisant passer la lumière par de
  "046999d7-8d3e-4ec7-a61c-c1762e73b917": "physpascal", // Quel est l'énoncé du principe de Pascal, à la base des presses et freins hydraul

  // Dessinés pour elles (lib/dessins/lots/lot-13).
  "864a9dee-f821-4411-81a7-79bed219d972": "biodalton", // Quel est le mode de transmission génétique du daltonisme rouge-vert, sa forme la
  "1ee85901-cbb0-4398-af30-312649be4d5e": "bioethylene", // Quelle phytohormone gazeuse déclenche la maturation des fruits dits « climactéri
  "90b0f04d-b883-4aad-9ed3-9db03bcd9b9e": "chimiebeer", // Quelle loi physique relie l'absorbance d'une solution à sa concentration, base d
  "75341591-cb77-44c6-9b9e-b6826e9aac11": "chimiecondsolide", // Comment appelle-t-on le passage direct de l'état gazeux à l'état solide, sans pa
  "ab311d95-5e67-40dd-9a89-a64628130574": "chimiemillikan", // Quelle expérience, menée par Robert Millikan à partir de 1908 et publiée en 1913
  "07949343-883e-4a1e-9d94-69cc8eeb935c": "gaylussacboites", // Quelle loi physico-chimique énonce qu'à volume constant, la pression d'un gaz es
  "291e942c-2458-4405-8d08-46de8fe9b882": "henrybouteilles", // En quelle année le chimiste britannique William Henry formule-t-il la loi énonça
  "6cc9d97c-00de-490b-b78d-8cf90ced28c5": "meissnerchamp", // L'effet Meissner, découvert en 1933 par Walther Meissner et Robert Ochsenfeld, d
  "6e303023-99e4-416b-9cd9-babe8876cd11": "physfoucault", // En 1851, dans quel monument parisien Léon Foucault installe-t-il son pendule pou
  "8bc01a2b-1943-4434-9862-902bdf7454eb": "physfraunhofer", // Que sont les raies de Fraunhofer, que l'opticien bavarois observe dans le spectr
  "a3090144-374b-407c-a96e-d16b57d2bf50": "physlenz", // Que stipule la loi de Lenz à propos du courant électrique induit par la variatio
  "3e8337d7-bdb1-4293-aaeb-33ca34416c12": "physoersted", // En avril 1820, quelle découverte capitale Hans Christian Ørsted fait-il devant s
  "f1deef01-3129-4baf-93b3-36af9cdb7062": "regressionnotes", // Le phénomène statistique par lequel une mesure extrême a tendance à être suivie 
  "0f95b213-d56a-4ffc-82a8-87f23d43f454": "statvariance", // Comment appelle-t-on, en statistiques, la moyenne des carrés des écarts à la moy
  "f64635e5-91c7-4eba-9eda-3fdad917be02": "wienpic", // La loi du déplacement de Wien, formulée en 1893, relie la température d'un corps

  // Dessinés pour elles (lib/dessins/lots/lot-14).
  "3495e8e3-e059-49c3-a4d4-20a0f31cb31f": "bioarterepulmonaire", // Après la naissance, quel vaisseau, à la différence de toutes les autres artères 
  "e9ead7c2-182b-47ca-b54a-8adc434a0113": "biocrispr", // Avant d'être détourné en outil de biotechnologie, le système CRISPR est un mécan
  "2b94cee6-ab1c-43bb-b2cf-af2f15f6045d": "bioendosymbiose", // Quelle théorie explique que les mitochondries et les chloroplastes descendraient
  "6f724925-8e2f-4056-acc1-ce6b5bb0ba02": "bioglycolyse", // Dans quel compartiment de la cellule se déroule la glycolyse, première étape de 
  "46f9b961-4122-480d-a1da-05d0e3db2931": "chimiefluor", // Quel élément chimique possède la plus haute électronégativité de tous, avec une 
  "42cf224b-20a4-4213-9b8d-01521506ed2f": "cosmoaccelere", // En 2011, Saul Perlmutter, Brian Schmidt et Adam Riess reçoivent le prix Nobel de
  "96fa620c-2cab-4829-a18c-3b3426cec39d": "cosmorubin", // Dans les années 1970, quelle observation de Vera Rubin apporte une preuve déterm
  "0cab1073-a072-40ad-b9ee-a138d30966f1": "detecteurcharpak", // En 1992, Georges Charpak reçoit le prix Nobel de physique pour l'invention de qu
  "0ddbb574-8932-4cd5-bcef-b472e9427aba": "ptolemeecordes", // Quel théorème de géométrie, attribué à un astronome grec du IIe siècle, énonce q
  "d8406390-c52e-4b14-941d-b720ceee3841": "quadraturepi", // Quel problème géométrique célèbre, vieux de plus de 2000 ans, la démonstration p
  "f382f558-feba-479d-a110-0aac01bad1fe": "ramseysix", // Quel théorème de combinatoire énonce que, dans tout graphe complet suffisamment 
  "f99b48bd-831d-435b-8326-5260893ea9e0": "rayonsxmain", // Que montre la célèbre radiographie prise le 22 décembre 1895 par le découvreur d
  "56fe2847-1223-4be8-ac91-0e687bacd834": "sonfletcher", // Que montrent les courbes de Fletcher-Munson, établies dans les années 1930 ?
  "073ff174-3576-46d0-8349-2fd3785a08e2": "thermelezard", // Quelle est la différence entre un animal homéotherme et un animal poïkilotherme 
  "84f61421-312a-447a-8ad1-8bc8f1736bfd": "tvidichotomie", // Quel théorème d'analyse énonce que toute fonction continue sur un intervalle [a,

  // Dessinés pour elles (lib/dessins/lots/lot-15).
  "82010b74-d3ca-4d16-8d20-f62a2c15dd6f": "biocalvin", // Dans quelle partie du chloroplaste se déroule le cycle de Calvin, par opposition
  "8446efcc-aedd-4ae9-8825-eb5275c22913": "biocapillaire", // Quelle particularité de paroi des capillaires sanguins permet les échanges de ga
  "dce0c034-704f-4465-9b72-19bbe51fa4fd": "biophotoeau", // Quelle équation-bilan simplifiée résume la façon dont les plantes vertes fabriqu
  "305bdd46-0414-472d-b132-d55c4e4aabae": "biosalivaires", // Combien de paires de glandes salivaires principales possède l'être humain ?
  "20a354f5-4ce5-4927-bcd0-5e2d2c33800c": "chimieostwald", // Wilhelm Ostwald reçoit le prix Nobel de chimie 1909 pour ses travaux sur quel ph
  "fd292562-73e7-4714-8163-f2102ccc11c6": "chimieoxydation", // Quel gaz, quasi absent de l'atmosphère de la jeune Terre, a commencé à s'y accum
  "56b78cab-395f-432a-9d99-6d120a0cf810": "chimieredox", // Comment appelle-t-on une réaction chimique impliquant un transfert d'électrons e
  "5a531890-2ba6-4f90-8dc2-fdc12f46eb08": "f1polesrecord", // Quel pilote détient le record du plus grand nombre de pole positions en Formule 
  "dee8aaa0-1c28-426f-9c2f-3b5153b6d005": "keplerellipse", // Quel astronome a formulé les lois du mouvement des planètes, en particulier leur
  "98e57f93-8702-478b-b545-c72708f45557": "mathrsa", // Sur quelle difficulté mathématique repose la sécurité du chiffrement RSA, publié
  "2f0eae38-f66f-4b31-a889-9b37ad18a3d9": "mythomaat", // Quelle déesse égyptienne, personnification de la vérité et de l'ordre cosmique, 
  "0ce8a641-ab2d-461b-835f-09f6453f100b": "physiquebroglie", // En 1929, Louis de Broglie reçoit le prix Nobel de physique pour quelle découvert
  "a58f80fa-2b70-49e0-b5b0-6aa9e3980dd0": "physmichelson", // Quelle expérience d'optique de 1887 a échoué à détecter l'« éther luminifère » e
  "bf43c957-d5d7-45a9-b497-7349e4ff1f23": "psytauxdebase", // Comment appelle-t-on l'erreur de raisonnement qui consiste à ignorer la fréquenc
  "3b7962ca-b543-4ea6-ae64-cd4530191d3e": "tennisdjokovic", // Quel joueur de tennis détient, à ce jour, le record masculin du plus grand nombr

  // Dessinés pour elles (lib/dessins/lots/lot-16).
  "c2c23be3-329b-45ac-8a67-36cd8009642f": "analysebolzano", // Quel théorème d'analyse énonce que toute suite réelle bornée admet au moins une 
  "2bd7d3e8-c229-44e0-a065-eab4c86a1296": "artcoupole", // Quel architecte florentin, ayant conçu la coupole de la cathédrale Santa Maria d
  "b45b1a75-f9ed-415f-ad1c-690b3725295b": "biotransfert", // Comment appelle-t-on le phénomène par lequel des bactéries échangent du matériel
  "77a79e10-8174-4485-974e-00a6fca6675e": "bioveineporte", // Qu'a de particulier la veine porte hépatique par rapport à la plupart des veines
  "86f97e24-069d-4bb7-8ba2-6433b93356c9": "chimiedalton", // Quelle loi de la chimie, énoncée au début du XIXe siècle, veut que lorsque deux 
  "528837d9-5efd-41fc-8557-96af767e228e": "chutesvictoria", // Larges d'environ 1 700 mètres, quelles chutes d'eau sont souvent qualifiées de p
  "6e0bed8c-594a-4b8d-be75-a185bdf3fcb6": "cinemaplanseq", // Comment appelle-t-on, au cinéma, une scène entière filmée en un seul plan, sans 
  "65a65758-2e7e-451c-91df-2fbf73f937b2": "cinemascopefox", // Comment appelle-t-on le procédé de projection en écran large développé par la 20
  "450154f4-c638-4422-a641-0c7e086a0289": "coliseran", // Culminant à 2 764 mètres, quel est le plus haut col routier de montagne (« col »
  "14649f3c-894c-48e0-85ca-4cc0b8dc4366": "esportti10", // Quelle cagnotte record la 10e édition de The International (Dota 2), le tournoi 
  "39acafb0-bbad-4a82-b5fb-dfd66e153611": "murailleming", // Quelle dynastie chinoise a fait construire la majeure partie de la Grande Murail
  "920082d2-498e-4642-9509-36c4d181eb8c": "pluiemawsynram", // Quel village du nord-est de l'Inde, dans l'État du Meghalaya, est réputé recevoi
  "6d7c69c8-6c09-4574-8655-8ad51c04507f": "ponthuajiang", // Avec un tablier à 625 mètres au-dessus de la rivière Beipan, quel pont chinois, 
  "30003f8d-b7e4-4ff4-96c2-ea7bc303c0de": "psychomacro", // Dans la théorie bio-écologique d'Urie Bronfenbrenner, comment appelle-t-on l'ens
  "3c9b8dfb-832d-4138-9b9e-043693bfb829": "statsimpson", // Comment appelle-t-on le paradoxe statistique dans lequel une tendance observée s

  // Dessinés pour elles (lib/dessins/lots/lot-17).
  "26176568-94c9-43d4-aa78-a01f0add6806": "archiogive", // Quel type de voûte, emblématique de l'art gothique, repose sur des arcs entrecro
  "db52d899-2390-48fa-a351-4800cd445274": "astrojupiter", // Quelle est la plus grande planète du Système solaire ?
  "3dd4c568-6748-4912-8c8e-541274395037": "berlinilot", // Quel ouvrage de 155 km, élevé par la RDA, encerclait entièrement la partie occid
  "9b6ae2c1-5a9b-43ce-8876-a62ffa450438": "biophasme", // Comment appelle-t-on, en biologie, l'ensemble des moyens par lesquels un animal 
  "7abcc5ce-cbe1-494c-9204-bdccd9c9ac49": "cerveauhypo", // Quelle structure du cerveau régule la température, la faim et de nombreuses horm
  "a0bc206c-d7a7-4109-9afa-a4375351ece0": "chimiealambic", // Quelle technique permet de séparer les constituants d'un mélange liquide selon l
  "d982b217-2399-4e66-9ef3-6406f0d303e4": "cinemafondu", // Comment appelle-t-on la transition qui superpose progressivement la fin d'un pla
  "a88a71fd-7fbe-4b95-aebf-84e4df9af98e": "decochrysler", // Quel style artistique et architectural, en vogue dans les années 1920-1930, se d
  "6ce3f17d-0f92-4d78-a95f-58b81ed8ffee": "geotoba", // Avec plus de 1 100 km², quel lac de caldeira est le plus grand lac volcanique du
  "9ee084f7-8049-4142-be0c-87bcae87a3a4": "gravinappe", // Comment appelle-t-on le champ physique qui décrit l'attraction entre deux masses
  "8bdcce53-419d-46de-9ada-5633cdaacc9d": "psychobougie", // Comment appelle-t-on le blocage mental qui empêche de percevoir un objet en deho
  "096aecd4-7476-4081-ae0e-66f73b7c46f4": "quantiquechat", // Quelle expérience de pensée illustre le paradoxe de la superposition quantique a
  "b6adfe71-d7df-411e-b2cd-a27edffb1caa": "quantiquenuage", // Comment appelle-t-on la branche de la physique qui étudie les phénomènes à l'éch
  "e5e22324-6420-479b-8b84-a9e99a86eea7": "vesuvecendres", // Quel volcan italien a enseveli Pompéi et Herculanum ?
  "b0ffe062-75c7-46a0-8692-ebbb72f21b0d": "webresponsive", // Quelle est la différence entre un site « responsive » et une application « nativ

  // Dessinés pour elles (lib/dessins/lots/lot-18).
  "df45a498-4ed3-4691-bed7-ebcadf681255": "anatolcr", // Quel est le nom du fluide clair qui entoure et amortit le cerveau et la moelle é
  "d3ee4497-3d60-4ce6-a4dc-390839724f4a": "astrosupernova", // Comment appelle-t-on l'explosion d'une étoile massive en fin de vie ?
  "8bfe7ff1-c861-41e9-9720-0cfdbd669484": "biaisbiblio", // Comment appelle-t-on le fait de juger un événement probable simplement parce qu'
  "ec2fd6e2-9307-4eae-8d2f-8afd938723bd": "biolymphe", // Quelles sont les deux fonctions principales du système lymphatique ?
  "a655d490-80e2-4073-ab75-e876a8bb1e1c": "botaniquec4", // Pourquoi les plantes en C4 (maïs, canne à sucre, sorgho) sont-elles avantagées p
  "55bda665-dc8a-4e1c-8a69-e54b190a6d4e": "botaniqueracine", // Quel organe végétal est principalement responsable de l'absorption de l'eau et d
  "c4c3f761-ca45-40b8-bd9b-2fc6693e3aa9": "chimiepotcata", // Quel élément de la ligne d'échappement d'une voiture transforme le monoxyde de c
  "b34a07bc-72c5-40f8-9f00-21212276998f": "coeurvaisseaux", // Quel est l'organe central du système circulatoire humain ?
  "d23ec46a-1684-4e24-9b96-8730187c7f99": "elastressort", // Comment appelle-t-on la propriété d'un matériau à retrouver sa forme initiale ap
  "f5b7b6f3-f260-427a-8023-6152a8c12072": "mathcourbe", // Comment appelle-t-on la représentation graphique d'une fonction mathématique dan
  "91d161b1-dab1-45cb-8311-390cc03bc646": "physiquelhc", // Le Grand collisionneur de hadrons (LHC) du CERN, le plus grand accélérateur de p
  "48daf142-0784-4114-bcf4-375946c0584b": "probaindependants", // Comment appelle-t-on, en probabilités, deux événements dont la réalisation de l'
  "ca924eae-4913-4998-90c5-356756903cee": "socioprophetie", // Quel concept sociologique, nommé ainsi en 1948 par un sociologue américain, dési
  "4028deab-136d-4af1-bccd-904e84c85c09": "trounoirm87", // En avril 2019, une collaboration internationale reliant des radiotélescopes du m
  "eb962b2b-e997-46b6-8c42-bb7c31b90e9b": "vivantancetre", // En biologie de l'évolution, comment appelle-t-on l'idée que tous les êtres vivan

  // Dessinés pour elles (lib/dessins/lots/lot-19).
  "5745ab9b-1e22-4d53-b15b-44a85b5be347": "astroandromede", // Quelle est la grande galaxie spirale la plus proche de la nôtre, visible à l'œil
  "5c7dc8a6-9b8a-42cf-80ad-8652eb1e3a4d": "baseballlosange", // Quel sport, surnommé le « passe-temps national » des États-Unis, se joue avec un
  "d1f2008a-7f70-4e59-8f14-338879b6fbd8": "chimiebullesbiere", // Quel gaz, produit par fermentation, donne ses bulles au champagne et à la bière 
  "b3403d71-4324-4f9c-91e2-6cb8eb265022": "ecoinstitutions", // Le prix Nobel d'économie 2024, attribué à Daron Acemoglu, Simon Johnson et James
  "d3cf458d-a434-40bc-ac07-c7a2f16d3a89": "forcenewton", // Quelle est l'unité de mesure de la force dans le Système international ?
  "71959f4b-18e7-48a0-89b5-eb08b75b5702": "hannibalalpes", // Quel général carthaginois a traversé les Alpes avec des éléphants de guerre en 2
  "cf1af805-9431-4d60-b93f-0a2551638e4c": "histokheops", // Quelle civilisation a construit les pyramides de Gizeh ?
  "05ab3756-2966-4171-8738-4b6ecd348079": "mathplaton", // Comment appelle-t-on une figure géométrique à trois dimensions dont toutes les f
  "0f19b5a9-3c83-447e-9fa2-38c5fd102733": "mayakukulkan", // Quelle cité sacrée maya, aujourd'hui célèbre site archéologique du Yucatán, est 
  "e91b31ac-0434-493d-af36-33a56dc21c41": "metrobeck", // Quel plan de transport, dessiné par Harry Beck sans respecter les distances réel
  "e62d59de-8798-4d1f-9ec5-72be47ca6086": "moscoviciminorite", // Quel psychologue social roumano-français a théorisé le concept d'« influence min
  "222a2249-ccdf-47d7-a4ce-0a2211d8d43a": "ohmcircuit", // Quelle loi physique énonce que dans un circuit électrique, l'intensité du couran
  "137d3778-27bd-4714-a518-f183ad62fd48": "pluieacide", // Quels polluants atmosphériques, émis notamment par la combustion de combustibles
  "fa518fec-3106-4732-98e1-b14aab215785": "psycorrelation", // Le fait que deux phénomènes évoluent ensemble (soient corrélés) ne prouve pas :
  "005b2d30-4da0-432f-9eb4-6fe7a22947de": "rutherfordecran", // Quel physicien néo-zélandais a proposé en 1911 le modèle atomique d'un noyau den

  // Dessinés pour elles (lib/dessins/lots/lot-20).
  "f756d404-44ee-43ec-a0f5-97666dece1c9": "biofoie", // Quel est l'organe qui produit la bile, nécessaire à la digestion des graisses ?
  "d948d254-92a5-42a5-979a-86dc1b97d302": "biomitochondrie", // Quelle structure cellulaire, surnommée la « centrale énergétique de la cellule »
  "94b4c1a2-59b9-4fe0-90d0-9706437b414e": "cinemaserkis", // Comment appelle-t-on la technique numérique qui enregistre les gestes d'un acteu
  "3ce95523-cdac-4c5d-a4d0-ed210127fac0": "diabetebeta", // Quelle maladie auto-immune se caractérise par une attaque du système immunitaire
  "d7db9c40-04e5-48c6-a8ce-d4d6c1aa9d38": "gothiquevitrail", // Quel style architectural, aux arcs brisés, domine les grandes cathédrales europé
  "6b2ac4f0-d8ea-4b26-947f-d4d55443e889": "infoclientserveur", // Quelle est la différence entre un langage « client » (HTML, CSS, JavaScript) et 
  "f56b4436-8311-45bd-92de-e14483722569": "murailletotale", // Selon les mesures officielles chinoises publiées en 2012, incluant embranchement
  "d831b571-c43d-461c-9856-451e7df1aa73": "physheisenberg", // En 1927, quel principe formulé par Werner Heisenberg établit qu'il est impossibl
  "66224cbf-83e3-4692-92b0-4bfe4e16b35f": "physiquecourbure", // Qui a formulé la théorie de la relativité générale ?
  "498f0aff-33bf-4f06-b839-676cdbf93a7e": "psytemoin", // Comment appelle-t-on le phénomène, mis en évidence en 1968 par John Darley et Bi
  "920a7c20-7aab-4772-b33b-30ba2961f190": "sportluge", // Quel sport de glisse hivernal se pratique allongé sur le dos, les pieds en avant
  "5980f8a7-8be9-4b4f-ac5c-0061df29f2f7": "tendonbiceps", // Comment appelle-t-on le tissu conjonctif fibreux qui relie un muscle à un os ?
  "7fac3cb8-3743-4796-a2f4-5ab1804f4646": "vaccinmemoire", // Sur quel principe immunologique repose la vaccination ?
  "ef967550-fd24-4a32-8ec4-c1df8f186547": "voltaghana", // Avec 8 502 km², quel lac artificiel ghanéen, formé par le barrage d'Akosombo, es
  "5c6fcb47-ba0a-40b4-b71d-0161f09d5150": "webclientserveur", // Sur le Web, quelle est la différence entre un « client » et un « serveur » ?

  // Dessinés pour elles (lib/dessins/lots/lot-21).
  "e91dfa34-a1df-44ad-bc92-c023067a8e56": "arabiefrontieres", // Avec plus de 2 millions de km², quel est le plus grand pays du Moyen-Orient par 
  "206d1f2b-fa26-44ac-8c40-bea981329c7c": "fosseportorico", // Atteignant 8 376 mètres dans la fosse de Milwaukee, quelle fosse océanique est l
  "2fbb6f9b-2d46-4a2f-b494-9980a4324d35": "geog20pologne", // Lequel de ces pays n'est pas membre du G20 ?
  "51409557-16a2-4f26-874b-d1f61cab951b": "geohispaniola", // Quelle île des Caraïbes est partagée entre deux pays, Haïti à l'ouest et la Répu
  "df2df1fb-9ccd-4d30-a823-2936f03e6fc9": "geokazakhstan", // Quel pays d'Asie centrale, le plus vaste sans accès à la mer, est riche en resso
  "631b9e19-cd2e-4e30-9df9-deeb27d47958": "geomontmichel", // Quel îlot rocheux normand, surmonté d'une abbaye médiévale et que la mer encercl
  "6dcb4aa8-fd03-4060-b210-10cfb51da37b": "geonil", // Quel fleuve traverse l'Égypte du sud au nord ?
  "cb1a64c5-9fb8-4db4-864f-2a2dddc44a2b": "georeykjavik", // Quelle est la capitale d'État souverain la plus septentrionale du monde ?
  "914159cd-44bb-43e5-a1dc-09305c4c71bf": "geoukraine", // Avec environ 603 500 km², quel est le plus grand pays entièrement situé sur le c
  "71d4aa83-1e2a-4bee-a774-3fdefc9c4e00": "geowellington", // Wellington est la capitale de quel pays ?
  "d4277af2-e663-41eb-9ce6-231345a36412": "ilemanitoulin", // Quelle île canadienne du lac Huron, avec 2 766 km², est considérée comme la plus
  "4db0fd3b-699a-4158-900a-4afd0d026cd8": "lesothoenclave", // Quel pays africain est entièrement enclavé dans le territoire de l'Afrique du Su
  "0b7bd4cd-4b89-43ca-9912-121c1604ac74": "mathdescartes", // Quelle règle énonce que le nombre de racines strictement positives d'un polynôme
  "3b999a28-add3-444f-9d25-9029849308fc": "mexicotexcoco", // Quelle capitale du continent américain est construite à haute altitude, sur un a
  "787f4a1a-08fd-4b28-a5bc-0972e8a9c843": "musiquecontraire", // En contrepoint, comment appelle-t-on le déplacement où une voix monte tandis que

  // Dessinés pour elles (lib/dessins/lots/lot-22).
  "c4e3e3f9-cd9b-4509-82d4-20bd3e4f53a4": "alaskatroisetats", // Avec plus de 1,7 million de km², soit plus de trois fois la superficie de la Fra
  "2f407004-7741-4763-8f58-5e78e7066a0a": "budapestfusion", // Quelle capitale européenne, traversée par le Danube, est née en 1873 de la fusio
  "24d5d19b-d59b-46a8-8f97-518476d323eb": "cetaceshippo", // De quel groupe de mammifères terrestres les baleines et autres cétacés descenden
  "5d9444de-cc83-4e4b-9e47-aa4f2b4786b3": "drapeaubelgique", // Quel pays correspond à ce drapeau ?
  "4d78177c-1b70-464c-beab-1bdfed38b9fb": "drapeauislande", // Quel pays correspond à ce drapeau ?
  "774e06dc-1510-4ab8-95f1-01ae5ce98492": "drapeauslovaquie", // Quel pays correspond à ce drapeau ?
  "2c5a0407-a5b3-4051-a395-05da7b574688": "equateurecuador", // Quel pays d'Amérique du Sud tire son nom de la ligne géographique imaginaire qui
  "940161c9-59cb-4f29-8885-c2559128f854": "geocaspienne", // Quelle mer est en réalité un lac salé, le plus grand plan d'eau intérieur du mon
  "0276061b-6c43-4f96-a6ae-18c75a358d1f": "geovredefort", // Avec un diamètre initial estimé entre 250 et 300 km, quel astroblème sud-africai
  "bd9c36fb-7227-4155-8b0c-7e31b521b86e": "ilesoceanie", // Quelle est l'île la plus vaste d'Océanie ?
  "fa137025-c5e1-41bf-af69-e6226c3b31c1": "lasercpa", // En 2018, Gérard Mourou partage le prix Nobel de physique avec Donna Strickland p
  "8da28315-df43-4a81-aa73-118a7bde4d9f": "liechtensteinmer", // Avec l'Ouzbékistan, quel est l'unique autre pays au monde entièrement entouré de
  "0790f8e6-8b1a-4a95-817d-ff1c149fe3da": "montelbrouz", // Quel est le plus haut sommet d'Europe, culminant à environ 5 642 mètres dans le 
  "e8d4d927-7484-4486-8201-9dfb964e395f": "psypetitmonde", // Décrite par son auteur en 1967, quelle expérience de psychologie sociale demanda
  "87fce39a-762d-422b-9fa7-2f84272f8460": "pyramidessoudan", // Quel pays d'Afrique compte davantage de pyramides antiques que l'Égypte, avec pl

  // Dessinés pour elles (lib/dessins/lots/lot-23).
  "1a541b18-55e9-4137-96ea-b8e7d48b80aa": "anthropokula", // Comment se nomme le système d'échange cérémoniel décrit par Malinowski entre les
  "f4d71f22-3ab0-4d87-b361-2e00df52e56e": "autricheacre", // Quel pays correspond à ce drapeau ?
  "22956159-f2af-4770-89e0-7fb5c8e50dc0": "bangladensite", // Parmi les pays de plus de 10 millions d'habitants, quel est le plus densément pe
  "b15776cf-0b11-4839-86f9-fc3c64995f32": "beringdetroit", // Quel détroit, large d'un peu plus de 80 km à son point le plus étroit, sépare l'
  "eb3c60fa-7246-4c1d-84e0-7c538c3d6f3b": "cloudserveurs", // Que désigne le « cloud » en informatique, au sens le plus large ?
  "8f34e667-9b20-4ea1-936b-30dd634ebcc0": "drapeauroyaumeuni", // Quel pays correspond à ce drapeau ?
  "b96ae824-fc24-409d-b006-9d7dcc5fc584": "drapeauturquie", // Quel pays correspond à ce drapeau ?
  "3d6df854-e064-4053-927a-fba096ee6e3f": "ecoelephant", // Comment appelle-t-on la représentation graphique, élaborée par Branko Milanovic 
  "c6df6487-c205-4909-b348-3ce077ba844e": "fleuvemissouri", // Quel est le plus long système fluvial d'Amérique du Nord, long d'environ 6 000 k
  "170ec7b3-9666-4793-b551-0942b0d4e173": "geobresiltropiques", // Quel pays d'Amérique du Sud est le seul au monde à être traversé à la fois par l
  "79f7f41d-d22c-4a0b-b247-7b107e484929": "geodanube", // Quel fleuve, le deuxième plus long d'Europe, traverse ou longe dix pays, dont l'
  "283ad0d5-9d65-4997-b6da-dda35e6388cc": "geofrontierecanada", // Quels deux pays partagent la plus longue frontière terrestre du monde ?
  "39b0b90e-0c5e-4a9a-a21c-f37ae2317b7e": "geojava", // Avec plus de 150 millions d'habitants, quelle île indonésienne est la plus peupl
  "2c64a3f3-7a0b-414a-9528-74cc0ce95eeb": "geomalte", // Quelle île méditerranéenne, ancienne colonie britannique, a donné son nom au plu
  "57d8b377-52a9-4d20-a878-13eaf2b68e2d": "littoralcanada", // Quel pays possède le plus long littoral du monde, en comptant l'ensemble de ses 

  // Dessinés pour elles (lib/dessins/lots/lot-24).
  "b8e217bd-7dd1-472a-93cd-e3a594e370fd": "altilapaz", // Quelle ville d'Amérique du Sud, à plus de 3 600 mètres d'altitude, passe pour la
  "614045e6-2927-4aca-a111-a8f0c4eb5320": "baffinespagne", // Avec 507 451 km², quelle île canadienne est la plus grande du pays et la cinquiè
  "a8ecd94f-d7f7-4162-838c-6b06a1d79bc0": "bosphoreistanbul", // Quel détroit, séparant l'Europe de l'Asie, relie la mer de Marmara à la mer Noir
  "ef3bc938-fe4d-44df-853a-2bc5853c5312": "chinevoisins", // Quel pays possède le plus grand nombre de voisins terrestres au monde, à égalité
  "39a5cccd-8a8a-4490-a55a-bc0637a2caa5": "detroitgibraltar", // Quel détroit sépare l'Europe de l'Afrique entre l'Espagne et le Maroc ?
  "0c68a844-74be-4940-b028-90a7fd18e101": "drapeauethiopie", // Quel pays correspond à ce drapeau ?
  "56398514-653d-4ab9-94ed-bd149b9c78ac": "drapeaukenya", // Quel pays correspond à ce drapeau ?
  "d077a5e1-7104-4ada-885b-f68017be79be": "drapeaupologne", // Quel pays correspond à ce drapeau ?
  "8850c6cc-2f85-4fc7-9cc9-0a550567e8b1": "geoarabie", // Quelle est la plus grande péninsule du monde, avec une superficie d'environ 3,1 
  "dbacd6bf-6720-4514-a858-b46881bf30e3": "geomexico", // Quelle est la capitale du Mexique ?
  "ef70a9de-627e-4fde-84aa-e3dc08c8463a": "geotamise", // Quelle capitale européenne est traversée par la Tamise ?
  "21862fba-4ca9-4425-b374-f7424e0e3351": "hongkongbail", // Quelle métropole asiatique, ancienne colonie britannique rétrocédée à la Chine e
  "b6556b18-4950-452f-b41e-de44e4834f1d": "lactchad", // Quel grand lac d'Afrique a perdu plus de 90 % de sa surface en eau libre entre l
  "5dc6d2b4-7869-457e-9ef6-16b5234f7fe5": "mercalypso", // Laquelle de ces mers bordant l'Europe est la plus profonde, avec plus de 5 000 m
  "679b0287-62d5-43ee-b1cc-9cf3697bf446": "quitopichincha", // Bâtie sur les flancs du volcan Pichincha à environ 2 850 mètres d'altitude, quel

  // Dessinés pour elles (lib/dessins/lots/lot-25).
  "4f78bfe7-5094-49de-97dd-bdd8bb7f7d8f": "gamaepices", // Quel explorateur a été le premier Européen à atteindre l'Inde par voie maritime,
  "6d28e13e-06fc-4117-b914-19e1830d6fd6": "gamalusiades", // Quel navigateur est la figure centrale des « Lusiades », l'épopée que Luís de Ca
  "3aba721d-7e32-4d9e-8e14-aa16aab30883": "golfebengale", // Quel golfe, d'une superficie de plus de 2 millions de km², est bordé par l'Inde,
  "6c50943d-b440-49bb-8949-49ab136af3a3": "guineefrontiere", // Quelle est la deuxième plus grande île du monde, partagée entre deux pays, avec 
  "10bf9240-6200-4869-aa2e-c11bb28e5dd2": "indoarchipel", // Quel est le plus grand État archipel du monde, composé de plus de 17 000 îles ?
  "9db8117d-9fa3-4e32-a837-a134af36b170": "indovolcans", // Quel pays possède le plus grand nombre de volcans en activité historique, ceux d
  "7d4cf129-4946-4e69-b481-502640a6d077": "marconipoldhu", // Le 12 décembre 1901, entre quels deux points Guglielmo Marconi réalise-t-il la p
  "a12f5391-2a8d-474b-9752-74ecd47211d5": "merjaponest", // Quelle mer sépare la péninsule coréenne de l'archipel japonais ?
  "391b8a10-0bf4-43ca-b3bf-6e59c3453b18": "murhadrien", // Quel mur défensif antique, construit par les Romains dans le nord de l'actuelle 
  "c978adc6-e04d-4920-871c-f2c22185a5e9": "normandieplages", // Quel événement du 6 juin 1944 a marqué le début de la libération de la France co
  "01bd2159-6061-4ffa-b1d4-4ba6c770d95c": "panamahorn", // Quel pays d'Amérique centrale est traversé par un canal interocéanique majeur, a
  "d5cb8240-997f-432c-8177-76feb2a140e9": "royaumecapitales", // Quelle est la capitale du Royaume-Uni ?
  "61e3b77c-9f48-4aba-a3b2-31eeecef6f60": "royaumenations", // Londres est la capitale de quel pays ?
  "b919139f-62fc-4449-8131-345c6de2a0b5": "suezdetour", // Quel canal artificiel, achevé en 1869, relie la mer Méditerranée à la mer Rouge 
  "02f206c2-7028-46b0-b3e6-3231d2e25c77": "sykespicotligne", // Quel texte secret, conclu en 1916 entre la France et le Royaume-Uni, a défini, e

  // Dessinés pour elles (lib/dessins/lots/lot-26).
  "8009a2c4-8879-47ee-b5a3-1f189e4760c7": "algeriesoudan", // Quel est le plus grand pays d'Afrique par la superficie ?
  "c66fcafd-7684-4d41-b74b-53b8edd4d201": "baltiquekaliningrad", // Quelle exclave russe sur la mer Baltique, coincée entre la Pologne et la Lituani
  "09899647-7b3b-43c5-9029-30f4a405d7a6": "congoforetsixpays", // Quel massif forestier tropical d'Afrique centrale est le deuxième plus grand du 
  "e459cdad-ae7d-4961-ab17-0ce62ff2c0dd": "congokinshasa", // Kinshasa est la capitale de quel pays ?
  "32ecfcaf-121e-405e-9dff-03d073292da0": "espagnemadrid", // Quelle est la capitale de l'Espagne ?
  "12c7e012-ebec-4ef3-8dd5-9254358c206d": "estonietallinn", // Tallinn est la capitale de quel pays ?
  "f001427d-ea80-4fcc-858f-89f9ab016df4": "jutlanddanemark", // Quel pays d'Europe du Nord est constitué de la péninsule du Jutland et de centai
  "d8cdbc63-21cf-4023-825b-603530240b9b": "lettonieriga", // Riga est la capitale de quel pays ?
  "1b0477cb-b33c-4777-84fd-720c1e33586d": "merionienne", // Quelle mer de la Méditerranée, bordée par l'Italie, la Grèce et l'Albanie, s'ouv
  "dc09625b-cdad-432c-b971-6b897dff79d9": "nigeriaabuja", // Abuja est la capitale de quel pays ?
  "231f45ac-d515-4915-8b34-f1b4343924f0": "nigeriaunsursept", // Quel est le pays le plus peuplé d'Afrique ?
  "86daacbf-07fe-4d57-b80f-483cd006983b": "scandinaviesuede", // Lequel des pays scandinaves a le plus vaste territoire en Europe ?
  "2e75312f-e4ef-477b-bb28-5cef86a18468": "slovaquiebratislava", // Bratislava est la capitale de quel pays ?
  "c645dcfc-39c2-4691-a8cc-d1890fda4710": "soleilminuitnorvege", // Quel pays d'Europe du Nord est surnommé le « pays du soleil de minuit », en rais
  "582d42d8-1ad2-4a80-8ac4-b098c1bb35f4": "suisseberne", // Quelle ville, moins peuplée que Zurich ou Genève, fait office de capitale de la 

  // Dessinés pour elles (lib/dessins/lots/lot-27).
  "aebc49f3-5210-4784-8514-a91105fd61e7": "andescordillere", // Quelle chaîne de montagnes continentale, la plus longue du monde, s'étend le lon
  "405edf9f-fc2c-40ea-9fea-17ff7ca9e1fa": "bolivielittoral", // Quel est le plus vaste pays enclavé (sans accès à la mer) d'Amérique du Sud ?
  "49d074bd-9928-42e0-8d1b-0d9223422085": "capitalewashington", // Quelle est la capitale des États-Unis ?
  "74257865-3181-48a5-a542-0fdeff60f5bd": "desertmojave", // Quel désert, le plus petit des quatre grands déserts d'Amérique du Nord, abrite 
  "cf15d543-ecf9-414d-a641-5809db0660bd": "empiremongol", // Quel empire, fondé par Gengis Khan au XIIIe siècle, est devenu le plus vaste emp
  "79a26983-453b-4abf-8a11-08b6afa8434b": "exclavenakhitchevan", // Quelle république autonome, exclave de l'Azerbaïdjan séparée du reste du pays pa
  "7d1447a6-905d-47bb-9de0-8ec542eee82a": "frontierekazakhe", // Quelle frontière constitue la plus longue frontière terrestre continue (d'un seu
  "02c64c44-c6c6-4db3-b95b-16a969664011": "hudsonglace", // Quelle vaste étendue d'eau salée du nord du Canada, parfois classée comme mer in
  "b2a708fe-6bbc-4192-9ccf-5c4673e9a349": "isthmenicaragua", // Quel est le pays le plus vaste d'Amérique centrale ?
  "5fc86b77-beb2-418b-aea5-226a2aa49934": "ouzbektachkent", // Quel pays d'Asie centrale, le plus peuplé de la région, a pour capitale Tachkent
  "d7873572-491e-4d35-aa35-102c4da423d6": "pacifiqueceinturefeu", // Comment appelle-t-on la zone volcanique et sismique en forme de fer à cheval qui
  "79df47bd-f6dc-433e-961a-6091f27d56db": "siberieplaine", // Avec environ 2,6 à 3 millions de km², quelle immense plaine, l'une des plus vast
  "cf731746-88bc-4bed-83e9-331ac3c40277": "surinamepetit", // Quel est le plus petit État indépendant d'Amérique du Sud par la superficie ?
  "88e380ad-bee6-44fb-9200-ef034218e736": "usasecession", // Quelle guerre civile américaine (1861-1865) a opposé les États du Nord à ceux du
  "f8e96611-e335-4986-84db-b1c507839493": "ushuaiabeagle", // Située à environ 54°48' de latitude sud, quelle ville argentine est généralement

  // Dessinés pour elles (lib/dessins/lots/lot-28).
  "e00ada5c-a23b-41c6-9244-7be63400ca2c": "atlantiquedorsale", // Quel océan borde à la fois la côte est des Amériques et la côte ouest de l'Europ
  "71b6c29c-9f7c-4b57-bf6f-cce9540830fb": "australieoutback", // Comment surnomme-t-on familièrement la vaste région désertique et peu peuplée qu
  "ecb822f2-5c48-43eb-8fb8-b8dfd01f835e": "banjulgambie", // Banjul est la capitale de quel pays ?
  "773804a4-7b07-43ef-bb7d-89e755873f56": "canariesteide", // Quel archipel volcanique, situé à une centaine de kilomètres des côtes africaine
  "02e7773a-2d0f-4915-927e-cc26123fd0f3": "chongqingautriche", // Quelle municipalité chinoise, directement rattachée au gouvernement central et c
  "fe9ff3c7-90be-4c69-a6cf-b7e3c140b52f": "ethiopieerythree", // Quel pays est le plus peuplé de tous les pays sans accès à la mer ?
  "106d4de9-7498-4bee-87db-4dbc075f706e": "g20egypte", // Lequel de ces pays n'est pas membre du G20 ?
  "9f0eeb3f-b59c-4483-a177-461ae60cb7a1": "kalaharisavane", // Quel désert semi-aride, qui couvre une large partie du Botswana et s'étend vers 
  "570012c7-2c7b-4ac6-a3e9-8596643354e0": "kenyamont", // Quel est le deuxième plus haut sommet d'Afrique, qui culmine à 5 199 mètres ?
  "3774ef05-9784-4406-b519-e22cc94a976f": "legnanoligue", // Quelle coalition a infligé une défaite décisive à l'empereur Frédéric Barberouss
  "e369e23f-1352-4a7e-a8d4-1416d943b42f": "mekongsixpays", // Quel fleuve d'Asie du Sud-Est, long de plus de 4 000 km, traverse ou borde succe
  "dcbbe0a8-15cf-40f3-8577-49b208c66dbf": "siciledetroit", // Quelle est la plus grande île de la mer Méditerranée, avec environ 25 700 km², a
  "d8e33ede-1503-49bb-9d58-527eb0889226": "tchadsansmer", // Avec environ 1 284 000 km², quel est le plus grand pays enclavé (sans accès à la
  "88f27a9d-0248-4c9e-97c1-1aa0749bd687": "vietnamhanoi", // Hanoï est la capitale de quel pays ?

  // Dessinés pour elles (lib/dessins/lots/lot-29).
  "9e732702-3e3f-4cb2-b153-8536a36678a1": "arcencielsixbandes", // Combien de bandes de couleur compte la version la plus courante du drapeau arc-e
  "dfb9e3cd-bf54-4975-89f0-1465be5ad6ea": "mariageamsterdam", // Quel pays a été le premier au monde à ouvrir le mariage civil aux couples de mêm
  "c0135ce9-1b0c-4886-b04f-c39bc31ba636": "sapphofragments", // Quelle poétesse grecque, qui vivait sur l'île de Lesbos vers 600 av. J.-C., a ch
  "5bdc06f9-2286-45c7-9cef-f76ca4fd8ca1": "sidaobelisque", // Quelle association a coiffé d'un préservatif rose géant l'obélisque de la Concor
  "2beb2438-3f36-4f86-80af-1cc9c4b49fae": "spatialsallyride", // Quelle astronaute est devenue en 1983 la première Américaine à voler dans l'espa
  "c87b6f72-41d8-4cb1-9441-69a41d90d026": "stonewallnewyork", // Dans quelle ville les émeutes de Stonewall, point de départ du mouvement moderne
  "7a25b818-5021-4983-b3dc-301d6c8cde3c": "transhelms", // Quelle militante américaine a créé en 1999 le drapeau des fiertés trans, aux ban
  "45e2016c-a426-4ea7-833e-e07a6f5c8ba9": "turinggrace", // Quel mathématicien britannique, pionnier de l'informatique, condamné en 1952 pou
};
