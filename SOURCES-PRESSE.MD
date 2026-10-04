# Le registre de presse

`SOURCES.MD` dit **où chercher** : par domaine, quelles bases académiques
ouvrir. Ce fichier-ci répond à une autre question, que la première table ne
sait pas traiter : **cette source-là vaut-elle quelque chose ?**

Les deux ne se remplacent pas. On ne vérifie pas une question de chimie avec
*Le Monde*, et on ne vérifie pas une actualité avec ACS Publications. Verser
ces quatre cents entrées dans la carte des domaines l'aurait rendue inutile
des deux côtés.

## D'où vient cette liste

Du registre public de **Vera**, l'assistant de vérification, qui publie les
sources sur lesquelles il s'appuie. Trois familles s'y distinguent, et la
distinction compte :

- **fact-checking** — des équipes dont c'est le métier : rédactions de
  vérification au sein d'agences et de journaux, collectifs spécialisés,
  signataires des chartes de l'IFCN ou de l'EFCSN.
- **reference** — des rédactions réputées pour le sérieux de leur couverture
  et leur indépendance, disposant de journalistes et de procédures internes
  de validation. Beaucoup suivent la *Journalism Trust Initiative* de RSF ou
  appartiennent à des consortiums d'investigation.
- **expert** — des institutions publiques, organismes de recherche, groupes
  d'experts internationaux et associations reconnues pour la qualité de
  leurs données.

## Ce que ce registre ne dit pas

Il ne dit pas qu'une source y figurant a raison. Une rédaction sérieuse se
trompe, et une source absente peut être excellente — la liste est bornée par
ce que Vera couvre, soit surtout la presse et l'actualité. L'absence n'est
donc jamais une preuve de non-fiabilité, seulement un défaut d'information.

Il ne dispense pas non plus de lire. Une source reconnue citée de seconde
main reste une citation de seconde main : la règle de Wikipédia vaut ici
aussi, on remonte à ce qui est affirmé.

## Table lisible par les outils

Format : `domaine | nom | pays | famille`. Un domaine par ligne, familles
`fact-checking`, `reference` ou `expert`. Le domaine est la clé : c'est ce
qu'on extrait d'une adresse rencontrée en vérifiant. Quand un même domaine
porte deux entrées — une rédaction et sa rubrique de vérification — c'est la
plus exigeante qui est retenue.

```presse
africacheck.org | Africa Check | Africa | fact-checking
altnews.in | Alt News | Africa | fact-checking
disinfo.africa | DisinfoAfrica | Africa | fact-checking
naturenews.africa | NatureNews Africa - Fact-check | Africa | fact-checking
studiosifaka.org | Studio Sifaka - I-Verify | Africa | fact-checking
congocheck.net | CongoCheck | Afrique centrrale | fact-checking
civilnet.am | CivilNet | Armenia | fact-checking
aap.com.au | aap factcheck | Australie | fact-checking
mimikama.org | Mimikama | Austria | fact-checking
fact-watch.org | Fact Watch | Bangladesh | fact-checking
rumorscanner.com | Rumor Scanner | Bangladesh | fact-checking
raskrinkavanje.ba | Raskrinkavanje | Bosnie | fact-checking
agencialupa.org | Agência Lupa | Brazil | fact-checking
apublica.org | Agência Pública | Brazil | fact-checking
estadao.com.br | Estadão Verifica | Brazil | fact-checking
badona.info | Badona | Bénin | fact-checking
lanation.bj | La Nation - Fact-checking | Bénin | fact-checking
237check.org | 237Check | Cameroun | fact-checking
data-check.org | DataCheckOrg | Cameroun | fact-checking
ici.radio-canada.ca | Décrypteurs Radio-Canada | Canada | fact-checking
sciencepresse.qc.ca | SciencePresse-détecteur rumeurs | Canada | fact-checking
demagog.cz | Demagog.cz | Czech Republic | fact-checking
abidjanfactcheck.org | Abidjan Fact Check | Côte d'Ivoire | fact-checking
eburnietoday.com | Eburnie Today | Côte d'Ivoire | fact-checking
ivoirecheck.com | Ivoirecheck | Côte d'Ivoire | fact-checking
checkfirst.network | CheckFirst | EU | fact-checking
edmo.eu | EDMO (European Digital Media Observatory) | EU | fact-checking
euvsdisinfo.eu | EUVSDESINFO | EU | fact-checking
20minutes.fr | 20 Minutes - Fake Off | France | fact-checking
cestvraica.com | C'est vrai ça | France | fact-checking
conspiracywatch.info | Conspiracy Watch | France | fact-checking
defacto-observatoire.fr | DeFacto Fact-checks | France | fact-checking
desinfoxmigrations.fr | Désinfox-Migrations | France | fact-checking
france24.com | France 24 - Truth or Fake | France | fact-checking
francetvinfo.fr | France Info - Vrai ou Fake | France | fact-checking
intox-detox.fr | Intox-detox AxaPrevention | France | fact-checking
lanouvellerepublique.fr | La Nouvelle République - Désinfox | France | fact-checking
lefigaro.fr | Le Figaro - La Vérification | France | fact-checking
lemonde.fr | Le Monde - Les Décodeurs | France | fact-checking
lessurligneurs.eu | Les Surligneurs | France | fact-checking
liberation.fr | Libération - CheckNews | France | fact-checking
pharmacomedicale.org | Pharmacomedicale.org | France | fact-checking
presse.inserm.fr | Inserm : Canal Detox | France | fact-checking
sfpt-fr.org | SFPT (Pharmacologie et Thérapeutique) | France | fact-checking
tf1info.fr | TF1 - Les Vérificateurs | France | fact-checking
factcheck.afp.com | AFP Fact Check | France / International | fact-checking
factuel.afp.com | AFP Factuel | France / International | fact-checking
science.feedback.org | Science Feedback | France / International | fact-checking
factoscope.fr | Factoscope | Francophonie | fact-checking
mythdetector.com | Myth Detector | Georgia | fact-checking
br.de | FaktenFuchs | Germany | fact-checking
dpa-factchecking.com | Factchecking Deutsche Presse-Agentur | Germany | fact-checking
dfrlab.org | Lab DFR | Global | fact-checking
boomlive.in | BOOM | India | fact-checking
dubawa.org | Dubawa | India | fact-checking
factly.in | Factly | India | fact-checking
climatefeedback.org | Climate Feedback | International | fact-checking
healthfeedback.org | Health Feedback | International | fact-checking
infodemiology.com | Infodemiology | International | fact-checking
reuters.com | Reuters-FactCheck | International | fact-checking
un.org | Nations Unies - Faits concernant le climat et l'énergie | International | fact-checking
who.int | OMS / WHO | International | fact-checking
pagellapolitica.it | Pagella Politica | Italy | fact-checking
factcheck.kz | FactCheck.kz | Kazakhstan | fact-checking
pigafirimbi.africauncensored.online | Piga Firimbi | Kenya | fact-checking
benbere.org | Benbereverif | Mali | fact-checking
fatabyyano.net | Fatabyyano | monde arabe | fact-checking
misbar.com | Misbar | Monde arabe | fact-checking
factcheck.thecable.ng | CableCheck | Nigeria | fact-checking
factcheckafrica.net | FactCheck Africa | Nigeria | fact-checking
premiumtimesng.com | Premium Times Nigeria | Nigeria | fact-checking
factcheckni.org | FactCheckNI | Northern Ireland | fact-checking
verafiles.org | Verafiles | Philippines | fact-checking
ovd.info | OVD-Info | Russia | fact-checking
centrafriquecheck.org | Centrafrique Check | République Centre-africaine | fact-checking
balobakicheck.com | Balobaki Check | République Démocratique du Congo | fact-checking
elezafact.cd | Eleza Fact | République démocratique du Congo | fact-checking
lokutamabe.com | LokutaMabe | République démocratique du Congo | fact-checking
beamreports.com | Beam Reports | Soudan | fact-checking
maldita.es | Maldita.es | Spain | fact-checking
verificat.cat | Verificat | Spain | fact-checking
en.tfc-taiwan.org.tw | Taiwan FactCheck Center | Taiwan | fact-checking
mygopen.com | MyGoPen | Taiwan | fact-checking
tfc-taiwan.org.tw | Taiwan FactCheck Center | Taiwan | fact-checking
togocheck.com | TogoCheck | Togo | fact-checking
tsmliberia.com | The Stage Media | Turkey | fact-checking
bbc.com | BBC Verify | UK | fact-checking
fullfact.org | Full Fact | UK | fact-checking
aap.org | American Academy of Pediatrics (AAP) | US | fact-checking
allsides.com | AllSides | US | fact-checking
apnews.com | Associated Press Fact Check | US | fact-checking
factcheck.org | http://factcheck.org/ | US | fact-checking
leadstories.com | Lead stories | US | fact-checking
mediamatters.org | Media Matters | US | fact-checking
politifact.com | PolitiFact | US | fact-checking
poynter.org | Poynter 50 | US | fact-checking
snopes.com | Snopes | US | fact-checking
washingtonpost.com | The Washington Post Fact Checker | US | fact-checking
pesacheck.org | PesaCheck | West Africa | fact-checking
tamamedia.fr | Les Vérificateurs de Tama Média | West Africa | fact-checking
ec.europa.eu | Eurostat | EU | expert
medi-sphere.be | MediSphere | EU | expert
anses.fr | ANSES- Agence nationale de sécurité sanitaire de l’alimentation, de l’environnement et du travail | France | expert
ansm.sante.fr | ANSM-Agence nationale de sécurité du médicament et des produits de santé | France | expert
assurance-maladie.ameli.fr | Assurance-Maladie | France | expert
citizen4science.org | Citizen4Science | France | expert
clepsy.fr | CléPsy | France | expert
drees.solidarites-sante.gouv.fr | Drees-statistique publique santé et solidarités | France | expert
guichetdusavoir.org | Guichet du savoir | France | expert
has-sante.fr | Haute Autorité de Santé | France | expert
inegalites.fr | Observatoire des inégalités | France | expert
inrae.fr | INRAE | France | expert
insee.fr | INSEE | France | expert
inserm.fr | Magazine de l’Inserm | France | expert
interstices.info | Interstices.info | France | expert
larevuedesmedias.ina.fr | La Revue des médias (INA) | France | expert
leblob.fr | Le Blob (Universcience) | France | expert
lejournal.cnrs.fr | CNRS Le Journal | France | expert
medecinesciences.org | Médecine/sciences | France | expert
mnhn.fr | Muséum national d'Histoire naturelle | France | expert
news.cnrs.fr | CNRS News (édition anglaise) | France | expert
sante.fr | santé.fr | France | expert
santepubliquefrance.fr | Santé publique France | France | expert
statistiques.developpement-durable.gouv.fr | SDES-statistique publique environnement-energie-transports-logement | France | expert
tdah-france.fr | TDAH France | France | expert
corpwatchers.eu | European Network of Corporate Observatories (ENCO) | International | expert
hdr.undp.org | PNUD - Rapport sur le développement humain (HDR) | International | expert
ipbes.net | IPBES-Plateforme intergouvernementale scientifique et politique sur la biodiversité et les services écosystémiques | International | expert
kyoto-u.ac.jp | Université de Kyoto (research news) | International | expert
ourworldindata.org | Our World in data OWID | International | expert
pubmed.ncbi.nlm.nih.gov | PubMed (NIH) | International | expert
theconversation.com | The Conversation | International | expert
undp.org | PNUD-UNDP | International | expert
vaccineconfidence.org | Vaccine Confidence Project | International | expert
auschwitz.org | Stop Denial (Mémorial d'Auschwitz) | Pologne | expert
info-res.org | Centre for Information Resilience (CIR) | UK-international | expert
nature.com | Nature | UK-international | expert
reutersinstitute.politics.ox.ac.uk | Reuters Institute (Oxford University) | UK-international | expert
cjr.org | Columbia Journalism Review | US | expert
climate.us | Climate.us | US | expert
heart.org | American Heart Association | US | expert
publications.aap.org | AAP Publications (AAP News) | US | expert
publichealth.jhu.edu | Johns Hopkins School of Public Health | US | expert
smithsonianmag.com | Smithsonian Magazine | US | expert
theunbiasedscipod.substack.com | Unbiased Science | US | expert
usafacts.org | USA Facts | US | expert
yourlocalepidemiologist.substack.com | Your Local Epidemiologist | US | expert
msdmanuals.com | Manuels MSD | US-international | expert
scholarpedia.org | Scholarpedia | US-international | expert
science.org | Science | US-international | expert
statpearls.com | StatPearls | US-international | expert
africanews.com | Africa News | Afrique | reference
agenceecofin.com | Agence Ecofin | Afrique | reference
financialafrik.com | Financial Afrik | Afrique | reference
hirondelle-tchad.org | Studio Hirondelle Tchad | Afrique | reference
horizon-news.net | Horizon News | Afrique | reference
jeuneafrique.com | Jeune Afrique | Afrique | reference
radiondekeluka.org | Radio Ndeke Luka | Afrique | reference
studiohirondellerdc.org | Studio Hirondelle RDC | Afrique | reference
theeastafrican.co.ke | The EastAfrican | Afrique de l’Est | reference
mg.co.za | Mail & Guardian | Afrique du Sud | reference
faz.net | Frankfurter Allgemeine Zeitung | Allemagne | reference
spiegel.de | Der Spiegel | Allemagne | reference
sueddeutsche.de | Süddeutsche Zeitung | Allemagne | reference
zeit.de | Die Zeit | Allemagne | reference
derstandard.at | Der Standard | Allemand | reference
antiguaobserver.com | The Daily Observer | Anglais | reference
borneobulletin.com.bn | Borneo Bulletin | Anglais | reference
arabnews.com | Arab News | Arabie Saoudite | reference
aravot.am | Aravot | Arménien | reference
azatutyun.am | Azatutyun | Arménien | reference
evnreport.com | EVN Report | Arménien | reference
factor.am | Factor.am | Arménien | reference
hetq.am | Hetq | Arménien | reference
abc.net.au | ABC News Australia | Australie | reference
afr.com | The Australian Financial Review | Australie | reference
canberratimes.com.au | The Canberra Times | Australie | reference
heraldsun.com.au | Herald Sun | Australie | reference
smh.com.au | The Sydney Morning Herald | Australie | reference
theaustralian.com.au | The Australian | Australie | reference
azadliq.org | Azadliq | Azerbaïdjanais | reference
thenassauguardian.com | The Nassau Guardian | Bahamas | reference
tribune242.com | The Tribune | Bahamas | reference
thedailystar.net | The Daily Star | Bangladesh | reference
nationnews.com | Nation News | Barbade | reference
lalibre.be | La Libre Belgique | Belgique | reference
lavenir.net | L’Avenir | Belgique | reference
nieuwsblad.be | Het Nieuwsblad | Belgique | reference
rtbf.be | Faky-RTBF | Belgique | reference
lesoir.be | Le Soir | Belgium | reference
banouto.bj | Banouto.bj | Benin | reference
beninintelligent.bj | Bénin Intelligent | Benin | reference
bipradio.com | BipRadio | Benin | reference
leconomistebenin.bj | L'Économiste du Bénin | Benin | reference
srtb.bj | SRTB | Benin | reference
avaz.ba | Dnevni Avaz | Bosnien | reference
cnnbrasil.com.br | CNN Brasil | Brazil | reference
folha.uol.com.br | Folha de S.Paulo | Brazil | reference
globo.com | O Globo | Brazil | reference
intercept.com.br | Intercept Brasil | Brazil | reference
nexojornal.com.br | Nexo Jornal | Brazil | reference
valor.globo.com | Valor Econômico | Brazil | reference
veja.com.br | Veja | Brazil | reference
dnevnik.bg | Dnevnik | Bulgare | reference
sidwaya.info | Sidwaya | Burkina Faso | reference
studioyafa.bf | Studio Yafa | Burkina Faso | reference
cbc.ca | CBC News | Canada | reference
ledevoir.com | Le Devoir | Canada | reference
nationalpost.com | National Post | Canada | reference
quebecscience.qc.ca | Québec Science | canada | reference
theglobeandmail.com | Globe and Mail | Canada | reference
thestar.com | Toronto Star | Canada | reference
loopnews.com | Loop News Caribbean | Caraïbes | reference
en.yna.co.kr | Yonhap News | Corée du Sud | reference
koreaherald.com | The Korea Herald | Corée du Sud | reference
koreatimes.co.kr | The Korea Times | Corée du Sud | reference
jutarnji.hr | Jutarnji List | Croate | reference
cyprus-mail.com | Cyprus Mail | Cyprus | reference
politiken.dk | Politiken | Danois | reference
kuenselonline.com | Kuensel | Dzongkha | reference
abc.es | ABC | Espagne | reference
elmundo.es | El Mundo | Espagne | reference
elpais.com | El País | Espagne | reference
lavanguardia.com | La Vanguardia | Espagne | reference
busqueda.com.uy | Búsqueda | Espagnol | reference
clarin.com | Clarín | Espagnol | reference
cooperativa.cl | Radio Cooperativa | Espagnol | reference
df.cl | Diario Financiero | Espagnol | reference
elcomercio.com | El Comercio | Espagnol | reference
elespectador.com | El Espectador | Espagnol | reference
elmercurio.cl | El Mercurio | Espagnol | reference
elpais.com.uy | El País | Espagnol | reference
eltiempo.com | El Tiempo | Espagnol | reference
eluniversal.com.mx | El Universal | Espagnol | reference
excelsior.com.mx | Excélsior | Espagnol | reference
jornada.com.mx | La Jornada | Espagnol | reference
la-razon.com | La Razón | Espagnol | reference
larepublica.co | La República | Espagnol | reference
larepublica.pe | La República | Espagnol | reference
milenio.com | Milenio | Espagnol | reference
nacion.com | La Nación | Espagnol | reference
rpp.pe | RPP | Espagnol | reference
talcualdigital.com | Tal Cual | Espagnol | reference
postimees.ee | Postimees | Estonien | reference
euronews.com | Euronews | Europe | reference
europeanscientist.com | European Scientist | Europe | reference
voxeurop.eu | VoxEurop (en français) | Europe | reference
fijisun.com.fj | Fiji Sun | Fidji | reference
fijitimes.com | The Fiji Times | Fidji | reference
alternatives-economiques.fr | Alternatives Économiques | France | reference
capital.fr | Capital | France | reference
challenges.fr | Challenges | France | reference
cieletespace.fr | Ciel & Espace | France | reference
courrierinternational.com | Courrier International | France | reference
dna.fr | Dernières Nouvelles d’Alsace (DNA) | France | reference
epsiloon.com | Epsiloon | France | reference
estrepublicain.fr | L’Est Républicain | France | reference
exit.al | theExit | France | reference
france3-regions.francetvinfo.fr | France 3 régions (Franceinfo) | France | reference
la-croix.com | La Croix | France | reference
lalsace.fr | L’Alsace | France | reference
laprovence.com | La Provence | France | reference
larecherche.fr | La recherche | France | reference
latribune.fr | La Tribune | France | reference
lavoixdunord.fr | La Voix du Nord | France | reference
lci.fr | LCI | France | reference
ledauphine.com | Le Dauphiné Libéré | France | reference
legrandcontinent.eu | Le Grand Continent | France | reference
lemessager.fr | Le Messager | France | reference
lemondeinformatique.fr | Le Monde informatique | France | reference
leparisien.fr | Le Parisien | France | reference
lepoint.fr | Le Point | France | reference
leprogres.fr | Le Progrès | France | reference
lesechos.fr | Les Échos | France | reference
letudiant.fr | L’Étudiant | France | reference
lexpress.fr | L’Express | France | reference
lopinion.fr | L'Opinion | France | reference
marianne.net | Marianne | France | reference
mediacites.fr | Mediacités | France | reference
mediapart.fr | Médiapart | France | reference
next.ink | Next | France | reference
nouvelobs.com | Le Nouvel Obs | France | reference
ouest-france.fr | Ouest-France | France | reference
pourlascience.fr | Pour la science | France | reference
rfi.fr | RFI | France | reference
sudouest.fr | Sud-Ouest | France | reference
telerama.fr | Télérama | France | reference
telescopemag.fr | telescopemag | France | reference
trustmyscience.com | Trust My Science | France | reference
tv5monde.com | TV5Monde | France | reference
africaguinee.com | Africaguinee | Guinée | reference
agpguinee.com | AGP | Guinée | reference
guinee360.com | Guinee360 | Guinée | reference
guinee7.com | Guinee7 | Guinée | reference
guineematin.com | GuinéeMatin | Guinée | reference
guineenews.org | GuineeNews | Guinée | reference
visionguinee.info | Vision Guinée | Guinée | reference
kaieteurnewsonline.com | Kaieteur News | Guyana | reference
stabroeknews.com | Stabroek News | Guyana | reference
haiti24.net | Haiti 24 | Haïti | reference
haitilibre.com | Haiti Libre | Haïti | reference
lenouvelliste.com | Le Nouvelliste | Haïti | reference
scmp.com | South China Morning Post | Hong Kong | reference
thestandard.com.hk | The Standard | Hong Kong | reference
dailypioneer.com | The Pioneer | Inde | reference
hindustantimes.com | Hindustan Times | Inde | reference
indianexpress.com | The Indian Express | Inde | reference
indiatoday.in | India Today | Inde | reference
timesofindia.com | The Times of India | Inde | reference
tribuneindia.com | Tribune India | Inde | reference
aljazeera.com | Al Jazeera English | International | reference
economist.com | The Economist | International | reference
geo.fr | Geo | International | reference
justiceinfo.net | Justice Info | International | reference
irishexaminer.com | Irish Examiner | Irlande | reference
irishtimes.com | Irish Times | Irlande | reference
thejournal.ie | The Journal | Irlande | reference
haaretz.com | Haaretz English | Israël | reference
corriere.it | Corriere della Sera | Italie | reference
ilmessaggero.it | Il Messaggero | Italie | reference
ilsole24ore.com | Il Sole 24 Ore | Italie | reference
lastampa.it | La Stampa | Italie | reference
repubblica.it | La Repubblica | Italie | reference
jamaica-gleaner.com | The Gleaner | Jamaïque | reference
jamaicaobserver.com | Jamaica Observer | Jamaïque | reference
japantimes.co.jp | The Japan Times | Japon | reference
nhk.or.jp | NHK World | Japon | reference
jordantimes.com | Jordan Times | Jordanie | reference
nation.africa | Daily Nation | Kenya | reference
standardmedia.co.ke | The Standard Kenya | Kenya | reference
the-star.co.ke | The Star Kenya | Kenya | reference
phnompenhpost.com | Phnom Penh Post | Khmer | reference
iwacu-burundi.org | Iwacu | Kirundi | reference
timeskuwait.com | The Times Kuwait | Koweït | reference
zinfos974.com | Zinfos974 | La Réunion | reference
dailystar.com.lb | The Daily Star Lebanon | Liban | reference
lorientlejour.com | L’Orient-Le Jour | Liban | reference
localvoicesliberia.com | Local Voices  Liberia | Liberia | reference
macaubusiness.com | Macau Business | Macao | reference
thestar.com.my | The Star Malaysia | Malaisie | reference
studiotamani.org | Studio Tamani | Mali | reference
timesofmalta.com | The Times of Malta | Malte | reference
moroccoworldnews.com | Morocco World News | Maroc | reference
martinique.franceantilles.fr | France-Antilles | Martinique | reference
lemauricien.com | Le Mauricien | Maurice | reference
lexpress.mu | L’Express Maurice | Maurice | reference
lejournaldemayotte.com | Le Journal de Mayotte | Mayotte | reference
thearabweekly.com | Arab Weekly | Moyen-Orient | reference
frontiermyanmar.net | Frontier Myanmar | Myanmar | reference
dailytrust.com | Daily Trust | Nigeria | reference
punchng.com | The Punch | Nigeria | reference
saharareporters.com | Sahara Reporters | Nigeria | reference
studiokalangou.org | Studio Kalangou | Nigeria | reference
vanguardngr.com | Vanguard Nigeria | Nigeria | reference
kathmandupost.com | Kathmandu Post | Népal | reference
thehimalayantimes.com | The Himalayan Times | Népal | reference
monitor.co.ug | Daily Monitor | Ouganda | reference
dawn.com | Dawn Pakistan | Pakistan | reference
geo.tv | Geo News | Pakistan | reference
thenews.com.pk | The News International | Pakistan | reference
tribune.com.pk | The Express Tribune | Pakistan | reference
fd.nl | Het Financieele Dagblad | Pays-Bas | reference
nrc.nl | NRC Handelsblad | Pays-Bas | reference
telegraaf.nl | De Telegraaf | Pays-Bas | reference
volkskrant.nl | Volkskrant | Pays-Bas | reference
inquirer.net | Philippine Daily Inquirer | Philippines | reference
rappler.com | Rappler | Philippines | reference
ladepeche.pf | La Dépêche de Tahiti | Polynésie française | reference
tahiti-infos.com | Tahiti Infos | Polynésie française | reference
thepeninsulaqatar.com | The Peninsula Qatar | Qatar | reference
ft.com | Financial Times | Royaume-Uni | reference
independent.co.uk | Independent | Royaume-Uni | reference
newscientist.com | New Scientist | Royaume-Uni | reference
telegraph.co.uk | The Telegraph | Royaume-Uni | reference
theguardian.com | The Guardian | Royaume-Uni | reference
thetimes.co.uk | The Times | Royaume-Uni | reference
newtimes.co.rw | The New Times | Rwanda | reference
samoaobserver.ws | Samoa Observer | Samoa | reference
lamaisondesreporters.sn | La Maison des Reporters | Senegal | reference
lemediacitoyen.com | Le Média Citoyen | Senegal | reference
senenews.com | SeneNews | Senegal | reference
sudquotidien.sn | Sud Quotidien | Senegal | reference
channelnewsasia.com | Channel NewsAsia | Singapour | reference
straitstimes.com | Straits Times | Singapour | reference
sudantribune.com | Sudan Tribune | Soudan | reference
laliberte.ch | La Liberté | Suisse | reference
lematin.ch | Le Matin | Suisse | reference
letemps.ch | Le Temps | Suisse | reference
swissinfo.ch | Swissinfo | Suisse | reference
tdg.ch | Tribune de Genève | Suisse | reference
thecitizen.co.tz | The Citizen Tanzania | Tanzanie | reference
idnes.cz | Mladá fronta Dnes | Tchèque | reference
bangkokpost.com | Bangkok Post | Thaïlande | reference
nationthailand.com | The Nation Thailand | Thaïlande | reference
trinidadexpress.com | Trinidad Express | Trinité-et-Tobago | reference
axios.com | Axios | US | reference
bloomberg.com | Bloomberg | US | reference
cnn.com | CNN | US | reference
discovermagazine.com | Discover | US | reference
huffpost.com | HuffPost | US | reference
latimes.com | Los Angeles Times | US | reference
nationalgeographic.com | National Geographic | US | reference
nautil.us | Nautilus | US | reference
nbcnews.com | NBC News | US | reference
newsweek.com | Newsweek | US | reference
nytimes.com | The New York Times | US | reference
politico.com | Politico | US | reference
popsci.com | Popular Science | US | reference
sciencenews.org | Science News | US | reference
scientificamerican.com | Scientific American | US | reference
space.com | Space | US | reference
theverge.com | The Verge | US | reference
usatoday.com | USA Today | US | reference
vox.com | Vox | US | reference
wired.com | Wired | US | reference
wsj.com | The Wall Street Journal | US | reference
vietnamnews.vn | Viet Nam News | Vietnam | reference
herald.co.zw | The Herald Zimbabwe | Zimbabwe | reference
scotsman.com | The Scotsman | Écosse | reference
thenational.scot | The National | Écosse | reference
egyptindependent.com | Egypt Independent | Égypte | reference
gulfnews.com | Gulf News | Émirats Arabes Unis | reference
khaleejtimes.com | Khaleej Times | Émirats Arabes Unis | reference
solomontimes.com | The Solomon Times | Îles Salomon | reference
```
