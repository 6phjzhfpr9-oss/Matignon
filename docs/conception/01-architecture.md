# Architecture

## Le principe

Le joueur ne choisit jamais une réponse dans une liste. Il agit sur un pays simulé, et le pays réagit. Un moteur calcule l'état de la France semaine après semaine. Les événements naissent de cet état. Les documents posés sur le bureau racontent ce que vos services en ont compris, avec leurs erreurs.

Trois séparations tiennent l'ensemble :

- **Le moteur ne connaît pas l'écran.** Il tourne aussi sans navigateur, pour jouer des milliers de parties de test.
- **Le contenu est hors du code.** Événements, leviers, personnages et textes sont des fichiers. En ajouter ne demande pas de programmer.
- **La réalité est séparée de ce que vous en savez.** Le joueur ne lit jamais une variable cachée, seulement un document qui l'estime.

## Une semaine de jeu

| Moment | Ce qui se passe |
|---|---|
| Lundi matin | Le moteur avance d'une semaine. Les effets différés tombent. De nouvelles situations naissent. |
| Le bureau | Trois à six dossiers arrivent : note, appel, dépêche, courrier, journal. |
| L'agenda | Dix à douze demi-journées à répartir. Recevoir un syndicat prend du temps que vous n'aurez pas pour un député. |
| Les leviers | Vous composez vos actions. Les réactions arrivent dans la semaine, ou des mois plus tard. |
| Le vendredi | Clôture. Ce que vous n'avez pas traité évolue sans vous. |
| Fin de mois | Bilan : baromètre, comptes, état de la majorité. |

Une crise majeure fait passer le temps au jour, puis à l'heure pour la veille d'une motion. Une semaine calme dure environ trois minutes réelles. Cinq heures de jeu couvrent donc environ cent semaines.

## Les modules

| Module | Rôle |
|---|---|
| Monde | Contient les 124 variables du registre et vérifie leurs bornes. |
| Calendrier | Fait avancer le temps, applique les délais légaux, déclenche les effets différés. |
| Situations | Assemble les briques en événements cohérents avec l'état du pays. |
| Leviers | Compose les actions du joueur et vérifie qu'elles sont légales et possibles. |
| Réactions | Décide ce que fait chaque personnage. |
| Conséquences | Modifie le monde, tout de suite et plus tard, d'un domaine à l'autre. |
| Mémoire | Garde promesses, rancunes, dettes et secrets. |
| Parlement | Gère textes, amendements, 49.3, motions et votes, député par député. |
| Économie | Relie croissance, chômage, prix, taux et comptes publics. |
| Information | Transforme le réel en notes, sondages et articles, avec leurs erreurs. |
| Texte | Écrit les documents à partir de fragments, avec accords et élisions. |
| Scène | Affiche le bureau, les portraits et les photos de presse en trame. |

## Le Parlement

Onze groupes inventés occupent 574 sièges sur 577. Trois sont vacants au départ.

Ce document date de la conception. Les partis ont changé de nom depuis : voir [`00-decisions.md`](../00-decisions.md).

| Groupe | Sièges | Position | Relation au départ |
|---|---|---|---|
| Élan démocrate | 89 | Gouvernement | Votre parti ou votre allié |
| Convention humaniste | 37 | Gouvernement | Allié exigeant sur l'école et l'Europe |
| Cap républicain | 35 | Gouvernement | Allié qui pense à la présidentielle |
| Les Conservateurs | 48 | Gouvernement, sans enthousiasme | Le groupe qui peut vous lâcher |
| Territoires et Libertés | 24 | Libre | Se décide au cas par cas |
| Parti du travail et du progrès | 67 | Opposition | Votre abstention la plus précieuse |
| Écologie et Solidarité | 39 | Opposition | Hostile, sauf sur quelques textes |
| La Riposte populaire | 70 | Opposition | Censure de principe |
| Front ouvrier et des Outre-mer | 17 | Opposition | Sensible aux territoires |
| Alliance patriote | 120 | Opposition | Choisit le moment qui lui profite |
| Droite des libertés | 17 | Opposition | Suit l'Alliance patriote |
| Non-inscrits | 11 | Dispersés | Achetables un par un, ou pas du tout |

Votre socle compte 209 sièges. La censure demande 288 voix. Toute la gauche en réunit 193, l'Alliance patriote et son allié 137 : ensemble, ils vous renversent. Votre survie dépend du Parti du travail et du progrès, ou d'une division des oppositions.

Une soixantaine de députés ont un nom, un visage, une circonscription et une histoire. Les autres sont simulés par groupe.

### Le vote de censure

Chaque député reçoit une probabilité de voter la motion. Elle dépend de :

| Facteur | Effet |
|---|---|
| Consigne du groupe et cohésion | Fixe la base |
| Relation avec vous, promesses tenues ou trahies | Déplace fortement un député clé |
| Fragilité en circonscription | Éloigne d'un gouvernement impopulaire, mais fait craindre une dissolution |
| Popularité du Premier ministre | Plus elle baisse, plus les alliés s'éloignent |
| Texte en cause et accords passés | Peut faire basculer tout un groupe |
| Mot de la dernière heure | Appel, menace, amendement, poste |

Réglage : le modèle doit retrouver les votes réels de 2022 à 2026, de 119 à 331 voix, quand on lui donne le contexte de chaque motion.

## L'opinion

La popularité est la moyenne de sept catégories sociales, pondérées par leur poids réel. Chaque mois, elle bouge selon quatre forces : l'usure, l'économie ressentie, les événements et la confiance dans votre parole.

Vous ne voyez que des sondages. Sur mille personnes, l'erreur tourne autour de trois points. Un baromètre à 11 % peut donc cacher un vrai 9 %, ou un vrai 13 %.

Une hausse après un drame est possible, jamais certaine. Elle dépend de l'unité du pays et de votre conduite, puis s'efface en quelques semaines ou quelques mois.

## L'économie et le budget

Le budget se construit par mission et par recette, avec les montants réels du projet pour 2027. Chaque décision passe par trois canaux :

- **Les comptes** : dépense, recette, déficit, dette, intérêts.
- **L'activité** : un demi-point d'effort retire environ un demi-point de croissance.
- **Les gens** : chaque mission a ses usagers, ses agents et ses élus.

Une hausse des taux coûte peu la première année et beaucoup la troisième. Le jeu applique ce décalage.

## Les réactions

Chaque acteur a des intérêts, une ligne rouge, un caractère, une base à satisfaire et une mémoire. Devant votre geste, il compare ses options : accepter, négocier, refuser, trahir, se taire, parler à la presse. Il choisit le plus souvent celle qui le sert, avec une part d'imprévu réglée par son caractère.

Le même geste donne donc des effets opposés. Recevoir un syndicat uni avant la grève l'apaise. Le recevoir après l'échec du mouvement le remet en selle.

## L'information

| Niveau | Contenu | Visible |
|---|---|---|
| Réalité | Les variables du moteur | Jamais |
| Perception | Ce que savent vos services, avec retard et biais | Dans les notes |
| Récit public | Ce que la presse et les réseaux en font | Dans les journaux |

Un conseiller a une fiabilité cachée et un penchant. L'un minimise pour vous rassurer, l'autre pousse son réseau. Vous l'apprenez à l'usage.

## Les fins

| Fin | Condition |
|---|---|
| Censure | La motion atteint la majorité des membres, quelle que soit votre popularité |
| Démission demandée | Le baromètre mensuel passe sous 10 % |
| Défaite électorale | Votre camp ne peut plus gouverner, ou le président choisit un autre nom |

La rue, une grève ou un scandale ne vous renvoient jamais directement. Ils usent votre popularité et vos alliés, ce qui revient souvent au même. Une dernière page raconte votre passage à Matignon, avec les décisions qui ont compté.

## Choix techniques

| Besoin | Choix | Coût |
|---|---|---|
| Langage | TypeScript, compilé en site statique | Zéro |
| Interface | Preact, léger | Zéro |
| Décors en trame | three.js, avec une trame posée sur les volumes | Zéro |
| Moteur | Code pur, dans un fil séparé pour garder l'écran fluide | Zéro |
| Hasard | Suite reproductible à partir d'une graine : une partie peut être rejouée à l'identique | Zéro |
| Sauvegarde | Base locale du navigateur, plus un fichier exportable | Zéro |
| Mise en ligne | GitHub Pages, publication automatique après les tests | Zéro |

### Une IA plus tard

Un seul point de branchement est prévu : le module Texte. Une IA pourrait réécrire une note ou improviser une réplique. Elle ne déciderait jamais d'un effet. Le moteur reste seul juge, et le jeu fonctionne sans elle.

### Rangement du dépôt

| Dossier | Contenu |
|---|---|
| `moteur/` | Règles et simulation, sans écran |
| `contenu/` | Registre, événements, leviers, personnages, textes |
| `interface/` | Écrans et scènes en trame |
| `tests/` | Règles, propriétés, parties simulées |
| `docs/` | Recherche, conception, décisions |

## Limites

- Le jeu est un modèle, pas une prévision. Il doit rendre les enchaînements crédibles, pas prédire un chiffre.
- Plusieurs forces n'ont aucune mesure publiée, comme l'effet d'un scandale. Elles seront réglées par simulation, et signalées comme telles.
- La sauvegarde vit dans le navigateur. Effacer ses données l'efface. L'export protège contre cela.
