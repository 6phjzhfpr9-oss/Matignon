# Registre des variables

Le registre compte 124 variables. Il est la seule source : le moteur le lit dans `contenu/registre.tsv`, et les tests refusent toute variable qui n'y figure pas.

## Qui voit quoi

| Statut | Nombre | Ce que le joueur en sait |
|---|---|---|
| Publiée | 43 | Le chiffre officiel, avec son retard |
| Estimée | 54 | Une note, un sondage, un avis, avec une erreur possible |
| Cachée | 27 | Rien. Il en voit seulement les effets |

Dans la première version, 107 variables fonctionnent pleinement et 16 sont simplifiées. Les valeurs de départ sont celles de la majorité relative. Quand une source officielle existe, elle figure dans `docs/recherche/02-ordres-de-grandeur.md`. Les autres sont des réglages de jeu, à corriger par simulation.

## Opinion

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Popularité du Premier ministre | Estimée | Part des Français qui approuvent l'action du Premier ministre. 0 à 100 % | 33 | Moyenne pondérée des catégories ; usure ; ralliement ; scandales | Seuil de renvoi (10 %), loyauté des députés, capital politique, audace des opposants |
| Popularité chez les agriculteurs | Estimée | Approbation dans la catégorie (0,7 % des 15 à 89 ans). 0 à 100 % | 24 | Prix agricoles, normes, accords commerciaux, épizooties | Popularité globale, risque de blocages |
| Popularité chez les artisans, commerçants et chefs d'entreprise | Estimée | Approbation dans la catégorie (3,7 %). 0 à 100 % | 38 | Impôts, cotisations, activité, prix de l'énergie | Popularité globale, ton du patronat |
| Popularité chez les cadres et professions intellectuelles | Estimée | Approbation dans la catégorie (13,2 %). 0 à 100 % | 43 | Impôt sur le revenu, crédibilité budgétaire, Europe | Popularité globale, couverture de la presse nationale |
| Popularité chez les professions intermédiaires | Estimée | Approbation dans la catégorie (14,3 %). 0 à 100 % | 33 | Salaires publics, école, hôpital, pouvoir d'achat | Popularité globale, participation aux grèves publiques |
| Popularité chez les employés | Estimée | Approbation dans la catégorie (14,2 %). 0 à 100 % | 25 | Pouvoir d'achat, services publics, prix | Popularité globale, colère sociale |
| Popularité chez les ouvriers | Estimée | Approbation dans la catégorie (10,5 %). 0 à 100 % | 21 | Emploi industriel, carburant, retraites | Popularité globale, colère sociale |
| Popularité chez les retraités, étudiants et autres inactifs | Estimée | Approbation dans le reste de la population (43,3 %), scindée en jeu entre retraités et étudiants. 0 à 100 % | 36 | Pensions, santé, sécurité ; études et logement pour les étudiants | Popularité globale, contagion étudiante |
| Climat dans les métropoles | Estimée | Écart d'approbation par rapport à la moyenne nationale. −20 à +20 points | 4 | Transports, logement, sécurité | Émeutes, élections |
| Climat périurbain et rural | Estimée | Écart d'approbation par rapport à la moyenne nationale. −20 à +20 points | −4 | Carburant, services publics, médecins, normes | Blocages, mouvements sans organisation |
| Climat outre-mer | Estimée | Écart d'approbation par rapport à la moyenne nationale. −20 à +20 points | −8 | Vie chère, eau, réformes locales | Crises ultramarines |
| Confiance dans la parole publique | Estimée | Part de ceux qui jugent crédible ce que dit le gouvernement. 0 à 100 % | 27 | Promesses tenues ou trahies, mensonges révélés, transparence en crise | Efficacité de toute communication, adhésion aux consignes en crise |
| Colère sociale | Cachée | Niveau de tension accumulée, qui ne se voit qu'à l'approche de la rupture. 0 à 100 | 48 | Inflation, injustice ressentie, humiliations, mesures impopulaires ; baisse lente | Probabilité et ampleur des mobilisations |
| Sentiment d'injustice | Cachée | Écart perçu entre l'effort demandé aux uns et aux autres. 0 à 100 | 55 | Répartition fiscale, privilèges révélés, exemptions | Multiplie la colère sociale |
| Usure du pouvoir | Cachée | Perte lente liée au temps passé en fonction. 0 à 20 points | 0 | Temps, répétition des crises | Popularité |
| Ralliement national | Cachée | Bonus temporaire après un choc extérieur, qui retombe en quelques mois. 0 à 25 points | 0 | Attentat, guerre, catastrophe bien gérée | Popularité, retenue des opposants |
| Priorités des Français | Estimée | Sujet jugé le plus important, par poids relatif. Répartition sur 12 thèmes | Pouvoir d'achat en tête | Agenda des médias, événements, prix | Amplifie les effets des décisions sur ce thème |

## Parlement

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Sièges par groupe | Publiée | Effectif de chaque groupe à l'Assemblée. 577 sièges, 11 groupes | Voir tableau des groupes | Élections, partielles, changements de groupe | Majorités, seuils de censure |
| Sièges vacants | Publiée | Sièges non pourvus, qui abaissent le seuil de censure. 0 à 15 | 3 | Décès, démissions, annulations, nominations | Seuil de censure |
| Cohésion de chaque groupe | Estimée | Part des membres qui suivent la consigne. 0 à 100 % par groupe | De 55 à 98 | Consignes contestées, faveurs, élections proches | Résultat de tous les votes |
| Relation de chaque groupe avec le Premier ministre | Estimée | Disposition générale du groupe et de son chef. −100 à +100 | De −85 à +60 | Concessions, promesses, attaques, égards | Consigne de vote, prix demandé |
| Consigne du groupe sur le vote en cours | Estimée | Position annoncée, qui peut différer de la position réelle. Contre, liberté de vote, pour | Selon le texte | Négociation, base militante, sondages | Vote de chaque député |
| Intérêt du groupe à des élections | Cachée | Gain ou perte de sièges attendu en cas de dissolution. −100 à +100 | Selon les sondages | Intentions de vote, date des dernières élections | Audace en matière de censure |
| Loyauté des députés clés | Estimée | Pour environ 60 députés nommés : disposition personnelle. 0 à 100 | De 10 à 85 | Rencontres, faveurs locales, menaces, rancunes | Vote individuel, défections, fuites |
| Fragilité en circonscription | Cachée | Risque personnel de perdre son siège. 0 à 100 | Tirage par député | Popularité locale, fermeture d'usine, sondages | Peur de la dissolution, prix demandé |
| Prix du député | Cachée | Ce que chaque député veut vraiment (projet local, poste, texte, considération). Liste d'intérêts | Tirage par député | Événements locaux, ambitions | Efficacité des offres |
| Probabilité de censure | Cachée | Probabilité qu'une motion atteigne la majorité des membres. 0 à 1 | Environ 0,08 par motion | Somme des votes individuels probables | Chute du gouvernement, nervosité des marchés |
| Motions encore possibles | Publiée | Droit de signature restant par député (trois par session ordinaire, hors 49.3). 0 à 3 | 3 | Dépôts de motions | Fréquence des motions spontanées |
| 49.3 restant hors budget | Publiée | Un texte par session peut passer par 49.3, en plus des textes budgétaires. 0 ou 1 | 1 | Utilisation, ouverture d'une session | Voies d'adoption des textes |
| Obstruction | Publiée | Nombre d'amendements déposés rapporté au temps disponible. 0 à 100 | 45 | Tension, textes clivants | Délais, article 47, recours au 49.3 |
| Disposition du Sénat | Estimée | Attitude de la majorité sénatoriale. −100 à +100 | 10 | Collectivités, rapport avec la droite | Commission mixte paritaire, commissions d'enquête |
| Textes en cours | Publiée | Étape, délais et amendements de chaque projet de loi. File de textes | Deux textes budgétaires | Dépôt, navette, blocage | Réalisation du programme |

## Exécutif

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Relation avec le président | Estimée | Confiance personnelle et politique du chef de l'État. −100 à +100 | 45 | Loyauté, réussite, ombre portée, fuites | Nominations, soutien public, dissolution |
| Popularité du président | Estimée | Approbation du chef de l'État. 0 à 100 % | 24 | Politique étrangère, usure, contagion du Premier ministre | Autorité du président, tentation de dissoudre |
| Tentation de dissoudre | Cachée | Probabilité que le président dissolve (interdit pendant l'année qui suit des législatives anticipées). 0 à 1 | 0,03 par trimestre | Blocage, sondages, relation | Nouvelles élections |
| Loyauté de chaque ministre | Estimée | Fidélité au Premier ministre plutôt qu'à son parti ou à lui-même. 0 à 100 | De 35 à 85 | Arbitrages, considération, ambitions | Fuites, démissions, couacs |
| Compétence de chaque ministre | Estimée | Capacité à conduire son ministère et une crise. 0 à 100 | De 30 à 90 | Expérience, fatigue | Exécution des décisions, risque d'erreur |
| Ambition de chaque ministre | Cachée | Désir de Matignon ou de l'Élysée. 0 à 100 | De 10 à 95 | Sondages personnels, calendrier | Déloyauté, fuites, candidatures |
| Risque personnel de chaque ministre | Cachée | Affaire possible non encore connue. Rien, mineure, grave | Tirage | Vérification préalable (HATVP), enquêtes de presse | Scandales, démissions |
| Capital politique | Estimée | Réserve d'autorité qui permet d'imposer un arbitrage. 0 à 100 | 50 | Victoires, défaites, popularité | Coût et succès des leviers d'autorité |
| Solidarité de la coalition | Estimée | Capacité des partis alliés à tenir ensemble. 0 à 100 | 52 | Répartition des postes, textes clivants | Votes, démissions groupées |
| Réactivité de l'administration | Estimée | Vitesse et qualité d'exécution des services. 0 à 100 | 58 | Moyens, directeurs, réformes, grèves | Délai réel des mesures |

## Économie

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Croissance annuelle | Publiée | Variation du PIB en volume, publiée avec retard puis révisée. −10 à +7 % | 0,3 | Demande, effort budgétaire, énergie, taux, confiance | Recettes, chômage, opinion |
| Croissance potentielle | Cachée | Rythme soutenable à moyen terme. 0 à 2 % | 1,2 | Investissement, travail, réformes | Trajectoire longue |
| Inflation | Publiée | Glissement annuel des prix à la consommation. −1 à 12 % | 2,8 | Énergie, change, salaires, taxes indirectes | Pouvoir d'achat, dépenses indexées, colère |
| Taux de chômage | Publiée | Au sens du BIT, publié chaque trimestre. 4 à 14 % | 8,2 | Croissance, emploi industriel, règles d'indemnisation | Opinion, dépenses, cotisations |
| Pouvoir d'achat | Publiée | Évolution annuelle par unité de consommation. −5 à +5 % | −0,4 | Prix, salaires, prestations, impôts | Popularité, colère |
| Prix du pétrole | Publiée | Baril de Brent. 30 à 180 dollars | 90 | Conflits, demande mondiale | Inflation, carburant, croissance |
| Prix à la pompe | Publiée | Prix moyen du litre. 1,2 à 2,8 euros | 1,94 (gazole) | Pétrole, taxes, blocages | Colère périurbaine |
| Taux d'emprunt à dix ans | Publiée | Rendement de l'OAT à dix ans. 0 à 10 % | 4,4 | Taux allemand, écart français | Charge de la dette, crédit, investissement |
| Écart avec l'Allemagne | Publiée | Prime demandée à la France par rapport au Bund. 0 à 500 points de base | 130 | Crédibilité budgétaire, instabilité, notation, contagion | Taux d'emprunt, titres de presse |
| Confiance des marchés | Estimée | Jugement des investisseurs sur la trajectoire. 0 à 100 | 38 | Déficit, votes, déclarations, surprises | Écart avec l'Allemagne |
| Note de la dette | Publiée | Moyenne des agences et perspective. De AAA à D | A+, perspective négative | Revues semestrielles, déficit, blocages | Écart avec l'Allemagne, crédibilité |

## Budget

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Recettes publiques | Publiée | Toutes administrations. % du PIB | 52,2 | Croissance, impôts, fraude | Solde public |
| Dépenses publiques | Publiée | Toutes administrations. % du PIB | 57,3 | Missions, prestations, intérêts, crises | Solde public, services publics |
| Crédits par mission | Publiée | 34 lignes du budget général, reprises du projet de loi de finances pour 2027. Milliards d'euros | 474,9 au total | Arbitrages, gels, amendements | État de chaque politique publique |
| Déficit public | Publiée | Au sens de Maastricht. % du PIB | 5,4 | Recettes moins dépenses | Dette, marchés, Bruxelles |
| Dette publique | Publiée | Au sens de Maastricht. % du PIB | 119,6 | Déficit, croissance, inflation | Charge d'intérêts, marchés |
| Charge d'intérêts | Publiée | Toutes administrations. Milliards d'euros par an | 79 | Taux, stock de dette, inflation | Marges de manœuvre |
| Effort budgétaire | Estimée | Mesures nouvelles nettes, en part de PIB. −2 à +2 points | 0 | Loi de finances, gels, annonces | Croissance, colère, marchés |
| Crédits gelés | Publiée | Crédits mis en réserve et annulations en cours d'année. 0 à 15 milliards d'euros | 6 | Décision du Premier ministre | Déficit, colère des ministres |
| Promesses non financées | Cachée | Coût cumulé des engagements pris sans gage. 0 à 50 milliards d'euros | 0 | Concessions, annonces | Déficit futur, crédibilité |
| Niches fiscales | Publiée | Coût des dépenses fiscales. Milliards d'euros | 91,7 | Suppressions, créations | Recettes, lobbies |
| Régime budgétaire | Publiée | Loi de finances, loi spéciale ou ordonnance. 3 états | Loi de finances | Censure, délais, rejet | Gel des dépenses, marchés |

## Société

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Relation avec chaque syndicat | Estimée | Cinq organisations inventées. −100 à +100 | De −70 à +15 | Concertation, promesses, méthode | Appels à la grève, signatures |
| Unité syndicale | Estimée | Capacité à agir ensemble. 0 à 100 | 40 | Mesure commune contestée, division négociée | Ampleur des grèves |
| Contrôle de la base | Cachée | Capacité des directions à arrêter un mouvement. 0 à 100 | 45 | Accords déçus, réseaux sociaux | Efficacité des accords |
| Relation avec le patronat | Estimée | Trois organisations inventées. −100 à +100 | 10 | Fiscalité, coût du travail, stabilité | Emploi, investissement, campagnes d'opinion |
| Mobilisation en cours | Publiée | Ampleur, durée, secteurs et territoires. 0 à 100 par mouvement | 8 | Colère, unité, réponse du gouvernement | Économie, popularité, ordre public |
| Blocage du pays | Publiée | Transports, carburant, ports, écoles. 0 à 100 | 2 | Mobilisation, réquisitions | Croissance, soutien de l'opinion |
| Soutien de l'opinion au mouvement | Estimée | Part des Français favorables au mouvement principal. 0 à 100 % | 0 | Violences, gêne, justesse perçue | Coût politique du refus ou de la force |
| Maintien de l'ordre | Estimée | Fatigue et moral des forces. 0 à 100 | 62 | Durée des mobilisations, moyens | Bavures, efficacité |
| État de l'hôpital | Estimée | Lits ouverts, délais, personnels. 0 à 100 | 44 | Crédits, épidémies, recrutements | Mortalité en crise, grèves, opinion |
| Déserts médicaux | Publiée | Accès à un médecin. 0 à 100 | 42 | Installation, formation (effet à dix ans) | Climat rural |
| État de l'école | Estimée | Remplacements, postes, climat. 0 à 100 | 47 | Crédits, réformes, salaires | Grèves, opinion des familles |
| Tension du logement | Publiée | Offre par rapport à la demande. 0 à 100 | 68 | Taux, construction, encadrement | Étudiants, métropoles, pauvreté |
| Pauvreté | Publiée | Part de la population sous le seuil. % de la population | 15,4 | Emploi, prestations, prix | Colère, associations |
| Sécurité ressentie | Estimée | Sentiment de sécurité. 0 à 100 | 45 | Faits divers, moyens, médias | Opinion, extrêmes |
| Équilibre des retraites | Publiée | Solde du système. Milliards d'euros | −5,1 (hors charges financières) | Indexation, emploi, réforme | Budget social, rue |

## Médias

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Tonalité de la couverture | Estimée | Par média, neuf titres inventés. −100 à +100 | −10 | Relations, scandales, résultats | Popularité, confiance |
| Agenda médiatique | Estimée | Part de chaque sujet dans l'actualité. Répartition sur 12 thèmes | Budget et pouvoir d'achat | Événements, communications, saturation | Priorités des Français, visibilité des actions |
| Crédibilité du Premier ministre | Estimée | Crédit accordé par les journalistes. 0 à 100 | 52 | Exactitude, démentis, mensonges révélés | Efficacité des démentis et du contre-récit |
| Surexposition | Cachée | Lassitude créée par trop de prises de parole. 0 à 100 | 20 | Interviews, allocutions ; baisse lente | Effet décroissant de la communication |
| Enquêtes en cours | Cachée | Dossiers sur lesquels travaillent des rédactions. Liste | Deux au tirage | Fuites, ennemis, archives | Révélations |
| Scandales actifs | Publiée | Affaire, personnes, preuves, stade. Liste | Aucun | Révélations, mensonges, justice | Popularité, démissions |
| Niveau de fuites | Estimée | Fréquence des informations sorties du cabinet et des ministères. 0 à 100 | 35 | Loyauté, taille des réunions, rancunes | Secret des négociations |
| Emballement en ligne | Cachée | Vitesse de diffusion d'une polémique. 0 à 100 | 50 | Images choc, ingérences | Durée de réaction disponible |

## International

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Relation avec chaque pays | Estimée | 18 pays suivis. −100 à +100 | De −60 à +70 | Déclarations, votes, contrats, visites | Coopération, crises, contrats |
| Dépendance envers chaque pays | Estimée | Énergie, matières, clients, renseignement. 0 à 100 | Selon le pays | Diversification, accords | Coût d'une rupture |
| Crédit à Bruxelles | Estimée | Confiance des institutions et des partenaires européens. 0 à 100 | 42 | Budget, alliances, respect des règles | Procédure de déficit, dérogations, aides |
| Procédure de déficit excessif | Publiée | Stade de la procédure ouverte en 2024. 5 stades | Ouverte, en suspens | Dépense nette, avis de la Commission | Marchés, politique intérieure |
| Dépense nette | Publiée | Écart au plafond fixé avec le Conseil de l'Union. Points de croissance | Proche du plafond | Loi de finances | Procédure européenne |
| Français exposés à l'étranger | Estimée | Otages, détenus, zones de guerre. Liste | Un détenu au tirage | Crises, voyages | Pression médiatique |
| Opérations militaires | Publiée | Théâtres, effectifs, pertes. Liste | Une présence limitée | Décisions du président, parlement après quatre mois | Coût, opinion, menaces |
| État des armées | Estimée | Disponibilité, stocks, moral. 0 à 100 | 55 | Loi de programmation, engagements | Options militaires, crédibilité |

## Sécurité

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Menace terroriste | Estimée | Niveau réel, distinct du niveau affiché. 0 à 100 | 55 | International, services, contagion | Attentats |
| Posture de sécurité | Publiée | Niveau de vigilance affiché. 3 niveaux | Intermédiaire | Décision du Premier ministre | Prévention, fatigue des forces |
| Qualité du renseignement | Cachée | Capacité à détecter et à attribuer. 0 à 100 | 60 | Moyens, coopération, erreurs | Fiabilité des notes, prévention |
| Menace informatique | Estimée | Pression des attaques, criminelles ou étatiques. 0 à 100 | 60 | Tensions internationales, valeur des cibles | Pannes, vols de données |
| Résistance informatique | Estimée | Par secteur : hôpitaux, collectivités, énergie, transports. 0 à 100 | 45 | Investissement, normes, incidents | Durée et gravité des pannes |
| Ingérences étrangères | Cachée | Campagnes de manipulation en cours. 0 à 100 | 45 | Élections, crises, relations | Emballement en ligne, confiance |
| Stabilité outre-mer | Estimée | Par territoire. 0 à 100 | 50 | Vie chère, institutions, eau, sécurité | Crises ultramarines |

## Industrie

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Emploi industriel | Publiée | Par filière et bassin. Milliers d'emplois | 2 790 (T3 2026, hors intérim) | Énergie, commandes, aides, délocalisations | Ouvriers, climat local |
| Sites menacés | Estimée | Usines en difficulté, avec propriétaire et élus. Liste | Six au tirage | Conjoncture, groupe étranger, normes | Conflits, députés locaux |
| Production d'électricité | Publiée | Marge du parc et prix. 0 à 100 | 68 | Maintenance, météo, investissements | Factures, industrie, pannes |
| État des infrastructures | Cachée | Rail, ponts, eau, réseaux. 0 à 100 | 57 | Entretien, climat, âge | Accidents, pannes |
| Dépendances critiques | Estimée | Médicaments, puces, terres rares, logiciels. 0 à 100 | 66 | Stocks, relocalisation, alliances | Pénuries, chantage étranger |
| Revenu agricole | Publiée | Par filière. 0 à 100 | 42 | Prix, climat, maladies, accords commerciaux | Colère agricole |

## Technologies

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Position technologique | Estimée | Intelligence artificielle, quantique, spatial. 0 à 100 | 52 | Recherche, capitaux, énergie | Croissance potentielle, souveraineté |
| Effet de l'intelligence artificielle sur l'emploi | Cachée | Pression sur certains métiers. 0 à 100 | 25 | Diffusion mondiale, règles | Chômage des employés et cadres, débats |

## Environnement

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Tension climatique | Publiée | Sécheresse, chaleur, sols, saison. 0 à 100 | Selon la saison | Saison, tirage | Catastrophes, récoltes, énergie |
| Préparation aux risques | Cachée | Digues, alerte, plans, stocks. 0 à 100 | 46 | Investissement, exercices, retours d'expérience | Bilan des catastrophes |

## Premier ministre

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Temps disponible | Publiée | Demi-journées libres dans la semaine, ou heures en crise. 0 à 12 | 10 | Crises, déplacements, délégation | Nombre de leviers utilisables |
| Fatigue | Estimée | Usure physique, signalée par l'entourage. 0 à 100 | 15 | Nuits, crises ; repos | Erreurs, dérapages, qualité des notes lues |
| Réputation | Estimée | Traits perçus : parole, fermeté, écoute, compétence, honnêteté. 5 traits de 0 à 100 | Selon le profil | Décisions répétées, promesses, affaires | Réactions de tous les acteurs |
| Réseau | Estimée | Milieux où le Premier ministre a des relais. 8 milieux de 0 à 100 | Selon le profil | Rencontres, services rendus, limogeages | Canaux ouverts, informations avancées |
| Passé du Premier ministre | Cachée | Éléments anciens pouvant ressortir. Liste | Selon le profil | Enquêtes, rancunes | Scandales |
| Santé | Cachée | Risque d'incident en cas d'épuisement. 0 à 100 | 90 | Fatigue prolongée | Indisponibilité, rumeurs |

## Mémoire

| Variable | Statut | Définition et échelle | Départ | Modifiée par | Influence |
|---|---|---|---|---|---|
| Promesses | Publiée | Qui, quoi, échéance, coût, témoins, état. Liste | Vide | Leviers, échéances | Confiance, relations, affaires |
| Rancunes et dettes | Cachée | Fait, personne, intensité, durée d'oubli. Liste | Selon le profil | Humiliations, trahisons, services | Votes, fuites, alliances |
| Secrets | Cachée | Fait vrai, personnes informées, preuves. Liste | Selon le profil | Négociations, dissimulations | Chantage, révélations |
| Journal des faits | Publiée | Tout ce qui s'est passé, daté, avec ses causes. Liste | Vide | Tout le moteur | Reprises dans la presse, cohérence des textes |
| Fiabilité réelle des conseillers | Cachée | Compétence par domaine, biais, loyauté. 0 à 100 par conseiller | Tirage | Expérience, flatterie, surcharge | Justesse des notes et des pointages |
