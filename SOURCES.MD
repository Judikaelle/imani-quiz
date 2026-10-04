# Où chercher

Par domaine, les sources par lesquelles commencer — et l'ordre dans lequel les
consulter. Ce fichier est la seule référence : le code le lit, la page
« Où chercher » de Hyphe l'affiche, et rien n'en est recopié ailleurs.

Il n'est pas arrêté. Il a vocation à s'allonger, et l'ordre d'une ligne se
discute comme le reste.

## Comment le lire

Le rang est un **ordre de consultation, pas un classement de qualité**. Il dit
par quoi commencer, non ce qui est le meilleur.

Quatre marqueurs disent de quelle nature est une source :

| | | |
|---|---|---|
| ⭐ | **point d'entrée** | par où commencer quand on ne connaît pas encore le sujet |
| 🔬 | **recherche** | articles, revues, bases bibliographiques |
| 🏛️ | **institution** | données, archives, collections, textes officiels |
| 📚 | **encyclopédie** | synthèses, pour comprendre avant d'approfondir |

## Quatre règles qui priment sur la table

**Wikipédia est un point d'entrée, jamais une preuve.** Sa force est de ne rien
publier sans référence : on s'en sert pour situer un sujet et surtout pour
**atteindre les références qu'elle cite**, et l'on vérifie sur la source citée,
pas sur l'article. Un fait confirmé par la référence est vérifié ; un fait tiré
de Wikipédia sans que sa référence ait été ouverte ne l'est pas.

**Aucune source n'est la meilleure pour tout.** *Nature* est remarquable en
sciences et sans pertinence en histoire de l'art, où un catalogue du Met vaudra
davantage. Cairn est excellent en sciences humaines francophones et n'a rien à
dire en chimie. La table donne un ordre de départ, pas une hiérarchie absolue.

**Un site fiable ne rend pas fiable tout ce qu'il publie.** Une institution
reconnue publie aussi des tribunes, des données provisoires et de la
vulgarisation, qui ne valent pas un article relu par les pairs.

**Une base de données n'est pas une synthèse.** JSTOR, Persée ou Google Scholar
servent à *trouver* des travaux. Pour apprendre un sujet depuis zéro, un manuel
universitaire, une encyclopédie spécialisée ou une bonne synthèse va plus vite.

## Le socle — vingt sites

Si l'on ne devait en retenir que vingt, ceux-ci couvrent l'essentiel :

| | | |
|---|---|---|
| **Persée** | sciences humaines francophones | persee.fr |
| **OpenEdition** | revues, livres et carnets en SHS | search.openedition.org |
| **Cairn** | revues et ouvrages francophones | shs.cairn.info |
| **Google Scholar** | recherche académique générale | scholar.google.com |
| **HAL** | archive ouverte, textes intégraux | hal.science |
| **JSTOR** | recherche internationale | jstor.org |
| **Stanford Encyclopedia** | philosophie | plato.stanford.edu |
| **PubMed** | médecine, biologie, psychologie | pubmed.ncbi.nlm.nih.gov |
| **Cochrane** | synthèses médicales | cochranelibrary.com |
| **OpenStax** | manuels scientifiques libres | openstax.org |
| **MIT OpenCourseWare** | cours universitaires | ocw.mit.edu |
| **GIEC** | climat | ipcc.ch |
| **Our World in Data** | données mondiales, sources exposées | ourworldindata.org |
| **INSEE** | France, société, économie | insee.fr |
| **Géoconfluences** | géographie | geoconfluences.ens-lyon.fr |
| **Gallica** | patrimoine, histoire, littérature | gallica.bnf.fr |
| **NASA** | astronomie, espace, climat | science.nasa.gov |
| **PubChem** | chimie | pubchem.ncbi.nlm.nih.gov |
| **MacTutor** | histoire des mathématiques | mathshistory.st-andrews.ac.uk |
| **CNRTL** | langue française, étymologie | cnrtl.fr |

## La table

Ce bloc est la partie que le code lit. Une ligne de domaine s'écrit
`# slug [types de fiches]`, une sous-section `## Titre`, une source
`marqueur Nom | adresse`. Ajouter une source, c'est l'écrire au bon rang ;
ajouter un domaine, c'est ajouter un bloc.

```sources

# Transversal
> Les portails à connaître avant tout, quel que soit le domaine. Persée, OpenEdition et Cairn pour les sciences humaines francophones ; Google Scholar et HAL pour élargir ; JSTOR pour l'international.
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
⭐ Cairn | https://shs.cairn.info/
⭐ Google Scholar | https://scholar.google.com/
⭐ HAL | https://hal.science/
🔬 JSTOR | https://www.jstor.org/
🔬 DOAJ | https://doaj.org/
🔬 Project MUSE | https://muse.jhu.edu/
🔬 Annual Reviews | https://www.annualreviews.org/
🏛️ Internet Archive | https://archive.org/
🏛️ CNRS | https://www.cnrs.fr/fr

# Histoire [histoire]
> La notion de source primaire est ici capitale : archives d'abord, puis revues, puis synthèses.
## Histoire générale
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition Books | https://books.openedition.org/
⭐ Cairn | https://shs.cairn.info/
🔬 JSTOR | https://www.jstor.org/
🔬 Gallica | https://gallica.bnf.fr/
🏛️ Archives nationales | https://www.archives-nationales.culture.gouv.fr/
🏛️ BnF | https://www.bnf.fr/
📚 Encyclopaedia Britannica | https://www.britannica.com/
## Antiquité et Moyen Âge
🔬 L'Année philologique | https://www.annee-philologique.com/
🔬 IRHT | https://www.irht.cnrs.fr/
🔬 Ménestrel | http://www.menestrel.fr/
🔬 Perseus Digital Library | https://www.perseus.tufts.edu/hopper/
## Histoire moderne et contemporaine
⭐ Institut d'histoire de la Révolution française | https://ihrf.pantheonsorbonne.fr/
🔬 Institut d'histoire du temps présent | https://www.ihtp.cnrs.fr/
🔬 Histoire@Politique | https://journals.openedition.org/histoirepolitique/
🏛️ INA | https://www.ina.fr/
🏛️ Vie publique | https://www.vie-publique.fr/
🏛️ Mémorial de la Shoah | https://www.memorialdelashoah.org/
## Histoire mondiale et aires culturelles
🔬 Encyclopaedia of Islam | https://referenceworks.brill.com/display/db/ei3o
🔬 Encyclopaedia Iranica | https://www.iranicaonline.org/
🔬 China Biographical Database | https://projects.iq.harvard.edu/cbdb
🏛️ UNESCO | https://www.unesco.org/
## Sources primaires et patrimoine
🏛️ Europeana | https://www.europeana.eu/
🏛️ Archives départementales | https://francearchives.gouv.fr/fr/annuaire/services

# Sociologie [sociologie]
## Sociologie générale
⭐ Persée | https://www.persee.fr/
⭐ Cairn | https://shs.cairn.info/
⭐ OpenEdition Journals | https://journals.openedition.org/
🔬 JSTOR | https://www.jstor.org/
🔬 Google Scholar | https://scholar.google.com/
🔬 HAL | https://hal.science/
🔬 Sociological Abstracts | https://www.proquest.com/socabs
🔬 SAGE Journals | https://journals.sagepub.com/
🔬 Annual Reviews | https://www.annualreviews.org/
## Sociologie politique
🔬 Revue française de science politique | https://shs.cairn.info/revue-francaise-de-science-politique
🔬 Politix | https://shs.cairn.info/revue-politix
🔬 Raisons politiques | https://shs.cairn.info/revue-raisons-politiques
🏛️ Sciences Po | https://www.sciencespo.fr/
## Travail et organisations
🔬 Sociologie du travail | https://journals.openedition.org/sdt/
🔬 Travail et emploi | https://journals.openedition.org/travailemploi/
🔬 La Revue de l'IRES | https://www.ires.fr/publications/la-revue-de-l-ires/
🏛️ DARES | https://dares.travail-emploi.gouv.fr/
🏛️ INSEE | https://www.insee.fr/
## Culture et médias
🔬 Réseaux | https://shs.cairn.info/revue-reseaux
🔬 Questions de communication | https://journals.openedition.org/questionsdecommunication/
🔬 Culture & Musées | https://journals.openedition.org/culturemusees/
🔬 Sociologie de l'Art | https://shs.cairn.info/revue-sociologie-de-l-art
🏛️ Ministère de la Culture | https://www.culture.gouv.fr/
🏛️ CNC | https://www.cnc.fr/
## Données et enquêtes
⭐ Eurostat | https://ec.europa.eu/eurostat
⭐ OCDE | https://www.oecd.org/fr/
🔬 UK Data Service | https://ukdataservice.ac.uk/
🔬 ICPSR | https://www.icpsr.umich.edu/
🔬 World Values Survey | https://www.worldvaluessurvey.org/
🔬 European Social Survey | https://www.europeansocialsurvey.org/
🔬 Our World in Data | https://ourworldindata.org/

# Philosophie [philosophie]
## Philosophie générale et histoire des idées
⭐ Stanford Encyclopedia of Philosophy | https://plato.stanford.edu/
⭐ Internet Encyclopedia of Philosophy | https://iep.utm.edu/
⭐ PhilPapers | https://philpapers.org/
🔬 Persée | https://www.persee.fr/
🔬 Cairn | https://shs.cairn.info/
🔬 OpenEdition | https://search.openedition.org/
📚 Encyclopaedia Britannica | https://www.britannica.com/
## Philosophie antique
🔬 Perseus Digital Library | https://www.perseus.tufts.edu/hopper/
🔬 Loeb Classical Library | https://www.loebclassics.com/
🔬 L'Année philologique | https://www.annee-philologique.com/
## Philosophie politique et morale
🔬 JSTOR | https://www.jstor.org/
🔬 Raison publique | https://raison-publique.fr/
## Sciences, esprit et langage
🔬 Philosophy of Science Association | https://philsci.org/
🔬 The British Journal for the Philosophy of Science | https://www.journals.uchicago.edu/journals/bjps
🔬 Philosophy of Science | https://www.cambridge.org/core/journals/philosophy-of-science

# Psychologie [psychologie]
## Psychologie générale et cognitive
⭐ APA Dictionary of Psychology | https://dictionary.apa.org/
⭐ APA PsycNet | https://psycnet.apa.org/
🔬 PubMed | https://pubmed.ncbi.nlm.nih.gov/
🔬 Google Scholar | https://scholar.google.com/
🔬 Cairn | https://shs.cairn.info/
🔬 HAL | https://hal.science/
🔬 Annual Review of Psychology | https://www.annualreviews.org/journal/psych
🔬 Psychological Bulletin | https://www.apa.org/pubs/journals/bul
## Neurosciences et cognition
⭐ Nature Reviews Neuroscience | https://www.nature.com/nrn/
⭐ Annual Review of Neuroscience | https://www.annualreviews.org/journal/neuro
🔬 PubMed Central | https://pmc.ncbi.nlm.nih.gov/
🔬 Nature Neuroscience | https://www.nature.com/neuro/
🔬 Trends in Cognitive Sciences | https://www.cell.com/trends/cognitive-sciences/home
🔬 Neuroscience Online | https://nba.uth.tmc.edu/neuroscience/
📚 BrainFacts | https://www.brainfacts.org/
## Psychologie sociale
🔬 Journal of Personality and Social Psychology | https://www.apa.org/pubs/journals/psp
🔬 Social Psychology Quarterly | https://journals.sagepub.com/home/spq
🔬 Persée | https://www.persee.fr/
🔬 PsycINFO | https://www.apa.org/pubs/databases/psycinfo
## Clinique et santé mentale
🏛️ Haute Autorité de santé | https://www.has-sante.fr/
🏛️ OMS | https://www.who.int/fr
🏛️ INSERM | https://www.inserm.fr/

# Économie [economie]
> Pour une donnée, l'organisme producteur passe avant l'article de presse qui la cite.
## Économie générale
⭐ INSEE | https://www.insee.fr/
⭐ OCDE | https://www.oecd.org/fr/
⭐ FMI | https://www.imf.org/fr
⭐ Banque mondiale | https://donnees.banquemondiale.org/
🔬 RePEc | https://ideas.repec.org/
🔬 NBER | https://www.nber.org/
🔬 EconPapers | https://econpapers.repec.org/
🔬 AEA | https://www.aeaweb.org/
## Macroéconomie et finance
🏛️ Banque centrale européenne | https://www.ecb.europa.eu/
🏛️ Banque de France | https://www.banque-france.fr/
🏛️ BIS | https://www.bis.org/
🔬 CEPR | https://cepr.org/
## Travail et inégalités
⭐ DARES | https://dares.travail-emploi.gouv.fr/
🔬 World Inequality Database | https://wid.world/
🔬 IZA World of Labor | https://wol.iza.org/
🔬 World Bank Open Data | https://data.worldbank.org/
## Histoire de la pensée économique
🔬 JSTOR | https://www.jstor.org/
🔬 Persée | https://www.persee.fr/
🔬 Cairn | https://shs.cairn.info/
📚 New Palgrave Dictionary of Economics | https://link.springer.com/referencework/10.1057/978-1-349-95121-5

# Politique [politique]
## Science politique générale
⭐ Sciences Po | https://www.sciencespo.fr/
⭐ Persée | https://www.persee.fr/
⭐ Cairn | https://shs.cairn.info/
🔬 JSTOR | https://www.jstor.org/
🔬 Political Science Complete | https://www.ebsco.com/products/research-databases/political-science-complete
🔬 International Political Science Abstracts | https://journals.sagepub.com/home/ips
🔬 APSA | https://www.apsanet.org/
## Institutions, démocratie, élections
🏛️ Vie publique | https://www.vie-publique.fr/
🏛️ Conseil constitutionnel | https://www.conseil-constitutionnel.fr/
🏛️ Assemblée nationale | https://www.assemblee-nationale.fr/
🏛️ Sénat | https://www.senat.fr/
🏛️ Parlement européen | https://www.europarl.europa.eu/
🏛️ International IDEA | https://www.idea.int/
🏛️ V-Dem | https://v-dem.net/
## Relations internationales
⭐ IFRI | https://www.ifri.org/
⭐ IRIS | https://www.iris-france.org/
⭐ CERI | https://www.sciencespo.fr/ceri/
🔬 Foreign Affairs | https://www.foreignaffairs.com/
🔬 International Security | https://direct.mit.edu/isec
🏛️ ONU | https://www.un.org/fr/
🏛️ CICR | https://www.icrc.org/fr
## Opinion et données politiques
⭐ European Social Survey | https://www.europeansocialsurvey.org/
⭐ World Values Survey | https://www.worldvaluessurvey.org/
⭐ Eurobaromètre | https://europa.eu/eurobarometer/
🔬 Pew Research Center | https://www.pewresearch.org/

# Géographie [geographie]
## Géographie générale
⭐ Géoconfluences | https://geoconfluences.ens-lyon.fr/
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
🔬 JSTOR | https://www.jstor.org/
🔬 GeoRef | https://information.americangeosciences.org/georef
🔬 RGS | https://www.rgs.org/
## Physique et environnement
⭐ USGS | https://www.usgs.gov/
⭐ NASA Earth Observatory | https://earthobservatory.nasa.gov/
🔬 Copernicus | https://www.copernicus.eu/fr
🔬 GIEC | https://www.ipcc.ch/
🏛️ Météo-France | https://meteofrance.com/
## Géographie humaine et urbaine
🔬 Métropolitiques | https://metropolitiques.eu/
🔬 Cairn | https://shs.cairn.info/
🔬 OpenEdition Journals | https://journals.openedition.org/
🏛️ ONU-Habitat | https://unhabitat.org/
🏛️ INSEE | https://www.insee.fr/
## Cartes et données
⭐ OpenStreetMap | https://www.openstreetmap.org/
⭐ Natural Earth | https://www.naturalearthdata.com/
⭐ Géoportail | https://www.geoportail.gouv.fr/
🔬 Data.gouv.fr | https://www.data.gouv.fr/
🔬 Eurostat | https://ec.europa.eu/eurostat
🏛️ IGN | https://www.ign.fr/
🏛️ NASA Worldview | https://worldview.earthdata.nasa.gov/

# Biologie [biologie]
## Biologie générale
⭐ OpenStax | https://openstax.org/
⭐ Nature | https://www.nature.com/
🔬 PubMed | https://pubmed.ncbi.nlm.nih.gov/
🔬 PubMed Central | https://pmc.ncbi.nlm.nih.gov/
🔬 BioMed Central | https://www.biomedcentral.com/
🔬 Science | https://www.science.org/
📚 Encyclopedia of Life | https://eol.org/
📚 Encyclopaedia Britannica | https://www.britannica.com/
## Évolution et génétique
⭐ Understanding Evolution | https://evolution.berkeley.edu/
⭐ Nature Education | https://www.nature.com/scitable
🔬 NCBI | https://www.ncbi.nlm.nih.gov/
🔬 Ensembl | https://www.ensembl.org/
🔬 GenBank | https://www.ncbi.nlm.nih.gov/genbank/
## Zoologie et botanique
🔬 Catalogue of Life | https://www.catalogueoflife.org/
🔬 Plants of the World Online | https://powo.science.kew.org/
🔬 GBIF | https://www.gbif.org/
🔬 INPN | https://inpn.mnhn.fr/

# Écologie [ecologie, climat]
## Climat
⭐ GIEC | https://www.ipcc.ch/
⭐ NASA Climate | https://science.nasa.gov/climate-change/
⭐ NOAA Climate | https://www.climate.gov/
⭐ Météo-France | https://meteofrance.com/
🔬 Copernicus Climate Change Service | https://climate.copernicus.eu/
🔬 Our World in Data | https://ourworldindata.org/
🏛️ NOAA | https://www.noaa.gov/
## Biodiversité et écosystèmes
⭐ IPBES | https://www.ipbes.net/
⭐ IUCN Red List | https://www.iucnredlist.org/
⭐ GBIF | https://www.gbif.org/
🏛️ OFB | https://www.ofb.gouv.fr/
🏛️ INPN | https://inpn.mnhn.fr/
## Énergie et transition
⭐ Agence internationale de l'énergie | https://www.iea.org/
⭐ RTE — Bilan électrique | https://analysesetdonnees.rte-france.com/
🔬 Ember | https://ember-energy.org/
🔬 IRENA | https://www.irena.org/
🏛️ ADEME | https://www.ademe.fr/
🏛️ INRAE | https://www.inrae.fr/
## Écologie politique
🔬 Cairn | https://shs.cairn.info/
🔬 Persée | https://www.persee.fr/
🔬 OpenEdition | https://search.openedition.org/
🔬 Environmental Justice Atlas | https://ejatlas.org/
🏛️ ONU Environnement | https://www.unep.org/fr

# Physique [physique]
> arXiv est une prépublication, non un article relu par les pairs — la distinction se garde.
## Physique générale
⭐ OpenStax | https://openstax.org/
⭐ HyperPhysics | http://hyperphysics.phy-astr.gsu.edu/hbase/index.html
⭐ MIT OpenCourseWare | https://ocw.mit.edu/
🔬 arXiv | https://arxiv.org/
🔬 APS | https://journals.aps.org/
🔬 Nature | https://www.nature.com/
🔬 INSPIRE-HEP | https://inspirehep.net/
## Physique quantique et particules
🔬 CERN | https://home.cern/
⭐ Stanford Encyclopedia of Philosophy | https://plato.stanford.edu/
## Matériaux et mesures
🏛️ NIST | https://www.nist.gov/
🔬 Nature Materials | https://www.nature.com/nmat/
🔬 Materials Project | https://next-gen.materialsproject.org/

# Astronomie [astronomie]
## Apprendre
⭐ OpenStax | https://openstax.org/
⭐ NASA Space Place | https://spaceplace.nasa.gov/
⭐ ESA Education | https://www.esa.int/Education
⭐ Astrobites | https://astrobites.org/
⭐ Astronomy Cast | https://www.astronomycast.com/
## Observer
⭐ Stellarium | https://stellarium-web.org/
⭐ Heavens-Above | https://www.heavens-above.com/
🏛️ Observatoire de Paris | https://www.observatoiredeparis.psl.eu/
🏛️ UAI | https://www.iau.org/
## Chercher
🔬 NASA ADS | https://ui.adsabs.harvard.edu/
🔬 arXiv | https://arxiv.org/
🔬 SIMBAD | https://simbad.cds.unistra.fr/simbad/
🔬 VizieR | https://vizier.cds.unistra.fr/
🔬 NASA Exoplanet Archive | https://exoplanetarchive.ipac.caltech.edu/
🔬 ESA Gaia Archive | https://gea.esac.esa.int/archive/
🔬 Astronomy & Astrophysics | https://www.aanda.org/
🔬 Monthly Notices of the RAS | https://academic.oup.com/mnras
🔬 Astrophysical Journal | https://iopscience.iop.org/journal/0004-637X
## Données et missions
🏛️ NASA | https://science.nasa.gov/
🏛️ ESA | https://www.esa.int/

# Chimie [chimie]
## Chimie générale
⭐ OpenStax | https://openstax.org/
⭐ ChemLibreTexts | https://chem.libretexts.org/
⭐ Royal Society of Chemistry | https://www.rsc.org/
🔬 PubChem | https://pubchem.ncbi.nlm.nih.gov/
🔬 NIST Chemistry WebBook | https://webbook.nist.gov/chemistry/
🔬 ACS Publications | https://pubs.acs.org/
🔬 Nature Chemistry | https://www.nature.com/nchem/
## Organique et moléculaire
🔬 Organic Chemistry Portal | https://www.organic-chemistry.org/
## Matériaux
🔬 Materials Project | https://next-gen.materialsproject.org/
🔬 Nature Materials | https://www.nature.com/nmat/
🏛️ NIST | https://www.nist.gov/

# Mathématiques [mathematiques]
> En mathématiques, les livres et les monographies pèsent autant que les articles.
## Mathématiques générales
⭐ OpenStax | https://openstax.org/
⭐ MIT OpenCourseWare | https://ocw.mit.edu/
⭐ 3Blue1Brown | https://www.3blue1brown.com/
⭐ Khan Academy | https://fr.khanacademy.org/
🔬 arXiv | https://arxiv.org/
🔬 MathSciNet | https://mathscinet.ams.org/
🔬 zbMATH Open | https://zbmath.org/
## Statistiques et mathématiques appliquées
⭐ OpenIntro | https://www.openintro.org/
⭐ Seeing Theory | https://seeing-theory.brown.edu/
⭐ StatQuest | https://statquest.org/
🔬 NIST/SEMATECH e-Handbook | https://www.itl.nist.gov/div898/handbook/
🔬 Cross Validated | https://stats.stackexchange.com/
## Histoire et philosophie
⭐ MacTutor | https://mathshistory.st-andrews.ac.uk/
⭐ Stanford Encyclopedia of Philosophy | https://plato.stanford.edu/
🔬 JSTOR | https://www.jstor.org/
🔬 Persée | https://www.persee.fr/

# Informatique [numerique, technologie, informatique]
## Informatique générale
⭐ MIT OpenCourseWare | https://ocw.mit.edu/
⭐ CS50 | https://cs50.harvard.edu/
⭐ Computer Science Field Guide | https://www.csfieldguide.org.nz/
⭐ OpenStax | https://openstax.org/
🔬 ACM Digital Library | https://dl.acm.org/
🔬 IEEE Xplore | https://ieeexplore.ieee.org/
## Intelligence artificielle
⭐ Google Machine Learning Crash Course | https://developers.google.com/machine-learning/crash-course
⭐ DeepLearning.AI | https://www.deeplearning.ai/
🔬 arXiv | https://arxiv.org/
🔬 Papers with Code | https://paperswithcode.com/
🔬 NeurIPS | https://papers.nips.cc/
🔬 ICML | https://icml.cc/
🔬 ACL Anthology | https://aclanthology.org/
## Sécurité, réseaux, systèmes
⭐ OWASP | https://owasp.org/
🏛️ NIST | https://www.nist.gov/
🏛️ ANSSI | https://cyber.gouv.fr/
🏛️ RFC Editor | https://www.rfc-editor.org/

# Jeu vidéo [jeu-video]
🔬 DiGRA | https://dl.digra.org/
🔬 Game Studies | https://gamestudies.org/
🔬 ACM Digital Library | https://dl.acm.org/
🔬 JSTOR | https://www.jstor.org/

# Médecine [medecine, sante]
> Recommandations institutionnelles et revues systématiques d'abord ; les sites de conseils généralistes ne sont pas une source.
## Médecine et recherche biomédicale
⭐ PubMed | https://pubmed.ncbi.nlm.nih.gov/
⭐ Cochrane Library | https://www.cochranelibrary.com/
⭐ MSD Manuals | https://www.msdmanuals.com/fr/accueil
🔬 PubMed Central | https://pmc.ncbi.nlm.nih.gov/
🔬 The Lancet | https://www.thelancet.com/
🔬 BMJ | https://www.bmj.com/
🔬 NEJM | https://www.nejm.org/
🔬 JAMA | https://jamanetwork.com/
🔬 Nature Medicine | https://www.nature.com/nm/
## Santé publique et épidémiologie
⭐ OMS | https://www.who.int/fr
⭐ Santé publique France | https://www.santepubliquefrance.fr/
⭐ CDC | https://www.cdc.gov/
⭐ ECDC | https://www.ecdc.europa.eu/
🔬 Our World in Data | https://ourworldindata.org/
## Nutrition
🏛️ ANSES | https://www.anses.fr/
🏛️ EFSA | https://www.efsa.europa.eu/

# Droit [droit]
> Texte de loi, commentaire juridique et article universitaire ne sont pas la même chose. Pour la loi française, Légifrance passe avant tout le reste.
## Droit général et institutions
⭐ Légifrance | https://www.legifrance.gouv.fr/
⭐ EUR-Lex | https://eur-lex.europa.eu/
⭐ Dalloz | https://www.dalloz.fr/
🔬 Cairn | https://shs.cairn.info/
🔬 OpenEdition | https://search.openedition.org/
🔬 HeinOnline | https://home.heinonline.org/
## International et droits humains
🏛️ Cour européenne des droits de l'homme | https://www.echr.coe.int/
🏛️ Cour internationale de Justice | https://www.icj-cij.org/fr
🏛️ ONU | https://www.un.org/fr/
🏛️ CICR | https://www.icrc.org/fr
🔬 HUDOC | https://hudoc.echr.coe.int/
## Constitutionnel et administratif
🏛️ Conseil constitutionnel | https://www.conseil-constitutionnel.fr/
🏛️ Conseil d'État | https://www.conseil-etat.fr/

# Linguistique [linguistique]
## Linguistique générale
⭐ Glottolog | https://glottolog.org/
⭐ WALS Online | https://wals.info/
⭐ Linguistic Society of America | https://www.linguisticsociety.org/
🔬 JSTOR | https://www.jstor.org/
🔬 Cairn | https://shs.cairn.info/
🔬 OpenEdition | https://search.openedition.org/
🔬 Glossa | https://www.glossa-journal.org/
## Étymologie et lexicographie
⭐ CNRTL | https://www.cnrtl.fr/
⭐ TLFi | https://www.cnrtl.fr/definition/
⭐ Dictionnaire de l'Académie française | https://www.dictionnaire-academie.fr/
⭐ Oxford English Dictionary | https://www.oed.com/
⭐ Etymonline | https://www.etymonline.com/
## Langues anciennes
⭐ Perseus Digital Library | https://www.perseus.tufts.edu/hopper/
🔬 L'Année philologique | https://www.annee-philologique.com/
🔬 Dictionnaire des Antiquités grecques et romaines | https://dagr.univ-tlse2.fr/
## Apprentissage des langues et corpus
⭐ Wiktionary (anglais) | https://en.wiktionary.org/
⭐ Wiktionnaire (français) | https://fr.wiktionary.org/
🏛️ CEFR-J | https://www.cefr-j.org/download.html
🏛️ Cadre européen commun de référence, volume complémentaire | https://www.coe.int/fr/web/common-european-framework-reference-languages
🏛️ Wikimedia Commons | https://commons.wikimedia.org/
🏛️ Common Voice | https://commonvoice.mozilla.org/
🔬 English Vocabulary Profile | https://www.englishprofile.org/wordlists
🔬 Tatoeba | https://tatoeba.org/

# Littérature [litterature, ouvrage]
## Littérature générale
⭐ Gallica | https://gallica.bnf.fr/
⭐ OpenEdition Books | https://books.openedition.org/
⭐ Persée | https://www.persee.fr/
⭐ Cairn | https://shs.cairn.info/
🔬 JSTOR | https://www.jstor.org/
🔬 MLA International Bibliography | https://www.mla.org/Publications/MLA-International-Bibliography
## Littérature française
⭐ BnF | https://www.bnf.fr/
⭐ Bibliothèque électronique de Lisieux | http://www.bmlisieux.com/
⭐ Wikisource | https://fr.wikisource.org/
🔬 Classiques Garnier | https://classiques-garnier.com/
## Comparée et mondiale
🔬 Project MUSE | https://muse.jhu.edu/
🔬 OpenEdition | https://search.openedition.org/
🏛️ Internet Archive | https://archive.org/

# Art [art]
> Le musée qui détient l'œuvre vaut souvent mieux qu'une base généraliste.
## Histoire de l'art
⭐ JSTOR | https://www.jstor.org/
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
⭐ Cairn | https://shs.cairn.info/
🔬 Oxford Art Online | https://www.oxfordartonline.com/
🔬 Artstor | https://www.jstor.org/artstor
📚 Metropolitan Museum | https://www.metmuseum.org/toah/
## Musées et collections
🏛️ Louvre | https://www.louvre.fr/
🏛️ Musée d'Orsay | https://www.musee-orsay.fr/
🏛️ Centre Pompidou | https://www.centrepompidou.fr/
🏛️ Rijksmuseum | https://www.rijksmuseum.nl/
🏛️ Tate | https://www.tate.org.uk/
🏛️ Getty | https://www.getty.edu/research/
🏛️ Google Arts & Culture | https://artsandculture.google.com/
🏛️ Joconde | https://pop.culture.gouv.fr/

# Design [design]
⭐ Design Issues | https://direct.mit.edu/desi
⭐ Journal of Design History | https://academic.oup.com/jdh
🏛️ Victoria and Albert Museum | https://www.vam.ac.uk/
🏛️ Cooper Hewitt | https://www.cooperhewitt.org/
🔬 JSTOR | https://www.jstor.org/

# Architecture [architecture]
🔬 Avery Index | https://library.columbia.edu/libraries/avery/avery-index.html
🏛️ RIBA | https://www.architecture.com/
🔬 JSTOR | https://www.jstor.org/
🏛️ Centre Pompidou | https://www.centrepompidou.fr/
🏛️ UNESCO | https://www.unesco.org/

# Musique [musique]
## Musicologie et histoire
⭐ Grove Music Online | https://www.oxfordmusiconline.com/
⭐ RILM | https://www.rilm.org/
🔬 JSTOR | https://www.jstor.org/
🔬 Persée | https://www.persee.fr/
🔬 Cairn | https://shs.cairn.info/
🔬 OpenEdition | https://search.openedition.org/
## Théorie et analyse
⭐ Open Music Theory | https://viva.pressbooks.pub/openmusictheory/
⭐ Musictheory.net | https://www.musictheory.net/
⭐ Dolmetsch Online | https://www.dolmetsch.com/
## Musiques populaires
🔬 Popular Music | https://www.cambridge.org/core/journals/popular-music
🔬 Popular Music and Society | https://www.tandfonline.com/journals/rpms20
🏛️ BnF | https://www.bnf.fr/

# Cinéma [cinema, film, serie]
> Séparer l'information sur le film, la recherche universitaire et les archives.
⭐ FIAF | https://www.fiafnet.org/
⭐ BFI | https://www.bfi.org.uk/
🔬 JSTOR | https://www.jstor.org/
🔬 Project MUSE | https://muse.jhu.edu/
🏛️ INA | https://www.ina.fr/
🏛️ CNC | https://www.cnc.fr/

# Anthropologie [anthropologie]
## Anthropologie générale
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
⭐ Cairn | https://shs.cairn.info/
🔬 JSTOR | https://www.jstor.org/
🔬 AnthroSource | https://anthrosource.onlinelibrary.wiley.com/
🔬 Anthropology Plus | https://www.ebsco.com/products/research-databases/anthropology-plus
## Culturelle et sociale
⭐ Gradhiva | https://journals.openedition.org/gradhiva/
🔬 Journal of the Royal Anthropological Institute | https://rai.onlinelibrary.wiley.com/journal/14679655
🔬 Current Anthropology | https://www.journals.uchicago.edu/journals/ca
## Biologique et archéologique
🏛️ INRAP | https://www.inrap.fr/

# Archéologie [archeologie]
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
⭐ JSTOR | https://www.jstor.org/
🔬 L'Année philologique | https://www.annee-philologique.com/
🔬 Archaeology Data Service | https://archaeologydataservice.ac.uk/
🔬 The Digital Archaeological Record | https://core.tdar.org/
🏛️ INRAP | https://www.inrap.fr/
🏛️ Ministère de la Culture — Archéologie | https://www.culture.gouv.fr/Thematiques/Archeologie
🏛️ Louvre | https://www.louvre.fr/

# Éducation [education]
⭐ ERIC | https://eric.ed.gov/
⭐ Cairn | https://shs.cairn.info/
⭐ Persée | https://www.persee.fr/
🔬 JSTOR | https://www.jstor.org/
🔬 HAL | https://hal.science/
🔬 OECD Education | https://www.oecd.org/en/topics/education-and-skills.html
🔬 EEF | https://educationendowmentfoundation.org.uk/
🏛️ UNESCO | https://www.unesco.org/
🏛️ DEPP | https://www.education.gouv.fr/les-statistiques-de-la-depp-3134

# Communication [communication, medias]
⭐ Cairn | https://shs.cairn.info/
⭐ OpenEdition | https://search.openedition.org/
⭐ Persée | https://www.persee.fr/
🔬 JSTOR | https://www.jstor.org/
🔬 Communication & Langages | https://shs.cairn.info/revue-communication-et-langages
🔬 Réseaux | https://shs.cairn.info/revue-reseaux
🏛️ ARCOM | https://www.arcom.fr/
🏛️ INA | https://www.ina.fr/
🏛️ Reuters Institute | https://reutersinstitute.politics.ox.ac.uk/

# Religion [religion]
## Histoire et religions comparées
⭐ Encyclopaedia of Religion | https://www.gale.com/ebooks/9780028659978/encyclopedia-of-religion
⭐ Oxford Research Encyclopedia of Religion | https://oxfordre.com/religion
🔬 JSTOR | https://www.jstor.org/
🔬 Persée | https://www.persee.fr/
🔬 OpenEdition | https://search.openedition.org/
🔬 Cairn | https://shs.cairn.info/
🔬 Brill | https://brill.com/
## Traditions particulières
🔬 Encyclopaedia of Islam | https://referenceworks.brill.com/display/db/ei3o
🔬 Encyclopaedia Judaica | https://www.gale.com/ebooks/9780028660974/encyclopaedia-judaica
🔬 New Testament Gateway | https://www.ntgateway.com/

# Genre [genre]
⭐ Cairn | https://shs.cairn.info/
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
🔬 JSTOR | https://www.jstor.org/
🔬 Gender Studies Database | https://www.ebsco.com/products/research-databases/gender-studies-database
🔬 Women's Studies International | https://www.ebsco.com/products/research-databases/womens-studies-international
🏛️ ONU Femmes | https://www.unwomen.org/fr
🏛️ INED | https://www.ined.fr/

# Démographie [demographie]
⭐ INED | https://www.ined.fr/
⭐ INSEE | https://www.insee.fr/
⭐ ONU — Population Division | https://www.un.org/development/desa/pd/
⭐ Population Reference Bureau | https://www.prb.org/
🔬 Demographic Research | https://www.demographic-research.org/
🔬 Our World in Data | https://ourworldindata.org/

# Sciences cognitives [sciences-cognitives, neurosciences, biais-cognitifs]
⭐ Stanford Encyclopedia of Philosophy | https://plato.stanford.edu/
⭐ PubMed | https://pubmed.ncbi.nlm.nih.gov/
⭐ Cognitive Science Society | https://cognitivesciencesociety.org/
🔬 Cognitive Science | https://onlinelibrary.wiley.com/journal/15516709
🔬 APA PsycNet | https://psycnet.apa.org/
🔬 arXiv | https://arxiv.org/
🔬 Frontiers | https://www.frontiersin.org/
🔬 Nature Reviews Neuroscience | https://www.nature.com/nrn/

# Géologie [geologie]
⭐ USGS | https://www.usgs.gov/
⭐ BRGM | https://www.brgm.fr/
🔬 GeoRef | https://information.americangeosciences.org/georef
🔬 EarthArXiv | https://eartharxiv.org/
🔬 Nature Geoscience | https://www.nature.com/ngeo/
🏛️ CNRS Terre & Univers | https://www.insu.cnrs.fr/
📚 Geology.com | https://geology.com/

# Histoire des sciences [histoire-des-sciences, epistemologie]
⭐ Stanford Encyclopedia of Philosophy | https://plato.stanford.edu/
⭐ Internet Encyclopedia of Philosophy | https://iep.utm.edu/
⭐ MacTutor | https://mathshistory.st-andrews.ac.uk/
🔬 Persée | https://www.persee.fr/
🔬 JSTOR | https://www.jstor.org/
🔬 IsisCB Explore | https://data.isiscb.org/
🔬 British Society for the History of Science | https://www.bshs.org.uk/
🏛️ Musée des Arts et Métiers | https://www.arts-et-metiers.net/

# Statistiques [statistiques]
> L'organisme qui produit la donnée passe avant la revue qui la commente.
⭐ INSEE | https://www.insee.fr/
⭐ Eurostat | https://ec.europa.eu/eurostat
⭐ OCDE | https://www.oecd.org/fr/
⭐ Banque mondiale | https://donnees.banquemondiale.org/
⭐ Our World in Data | https://ourworldindata.org/
🏛️ UNESCO | https://www.unesco.org/
🏛️ OMS | https://www.who.int/fr
🏛️ FMI | https://www.imf.org/fr

# Sport [sport]
🏛️ World Athletics | https://worldathletics.org/
🏛️ CIO | https://olympics.com/cio
🔬 Olympedia | https://www.olympedia.org/
🔬 JSTOR | https://www.jstor.org/

# Mythologie [mythologie]
⭐ Theoi | https://www.theoi.com/
⭐ Oxford Classical Dictionary | https://oxfordre.com/classics
🔬 Perseus Digital Library | https://www.perseus.tufts.edu/hopper/
🔬 JSTOR | https://www.jstor.org/

# Sciences humaines [sciences-humaines]
⭐ Cairn | https://shs.cairn.info/
⭐ Persée | https://www.persee.fr/
⭐ OpenEdition | https://search.openedition.org/
🔬 JSTOR | https://www.jstor.org/
🔬 HAL | https://hal.science/
🔬 Google Scholar | https://scholar.google.com/

# Vulgarisation
> Pour entrer dans un sujet qu'on ne connaît pas : elles donnent un plan et signalent ce qui est disputé. Elles ne remplacent jamais la référence primaire.
📚 The Conversation | https://theconversation.com/fr
📚 Les Essentiels de la BnF | https://essentiels.bnf.fr/fr
📚 Universalis | https://www.universalis.fr/
📚 Encyclopaedia Britannica | https://www.britannica.com/
📚 Larousse | https://www.larousse.fr/encyclopedie
📚 Quanta Magazine | https://www.quantamagazine.org/
📚 Aeon | https://aeon.co/
📚 Nautilus | https://nautil.us/
📚 National Geographic | https://www.nationalgeographic.fr/
📚 Our World in Data | https://ourworldindata.org/
📚 CIA World Factbook | https://www.cia.gov/the-world-factbook/
📚 Scribbr | https://www.scribbr.fr/
```

## Entrer dans un sujet qu'on ne connaît pas

Le domaine `vulgarisation` ci-dessus ne dit pas où trouver **la preuve** mais
où trouver **le plan** : par quoi commencer, et comment un sujet est
habituellement problématisé. Ces sources ne remplacent jamais la référence
primaire. Elles font deux choses qu'aucune base académique ne fait : donner un
ordre d'exposition, et signaler ce qui est disputé.

*The Conversation* publie des chercheurs sur leur propre travail, avec les
références. *Les Essentiels de la BnF* construisent des dossiers comme des
expositions — articles, documents d'époque, chronologies. *Universalis* offre
en prime une taxonomie éprouvée : ses vingt et une rubriques de premier niveau
sont une bonne liste de contrôle quand on cherche ce qu'un classement oublie.

## Histoire de l'art : les livres d'abord

C'est le domaine où les bases académiques servent le moins pour débuter.

**Manuels** — les quatre volumes Flammarion par période (Préhistoire et
Antiquité, Moyen Âge, Temps modernes, Époque contemporaine), plus de cinq cents
pages chacun. Les petits manuels de l'École du Louvre, plus pointus, organisés
par fiches d'œuvre. Ernst Gombrich, *Histoire de l'Art* (Phaidon, 2001), pour
une vue d'ensemble condensée.

**Auteurs** — André Chastel, *La Renaissance italienne*. Daniel Arasse,
*On n'y voit rien*. Erwin Panofsky, *L'œuvre d'art et ses significations*,
pour l'approche iconologique. Leon Battista Alberti, *De Pictura*, le traité
fondateur sur la perspective.

Pour une œuvre ou un artiste précis, l'ordre est : le musée qui la détient,
puis le catalogue raisonné, puis JSTOR.
