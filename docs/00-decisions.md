# Décisions

## Prises par Nathaël

| Sujet | Décision |
|---|---|
| Équipe | Le joueur choisit et limoge ses ministres et ses conseillers. |
| Profil | Création guidée : nom, parcours, parti compatible avec le départ, deux forces, une faiblesse. |
| Première version | Majorité relative. Parlement, budget et popularité complets, autres domaines simplifiés. |
| Hébergement | GitHub Pages, dépôt public. |
| Sauvegarde | Automatique dans le navigateur, export et import, plusieurs parties, retour en arrière. |
| Calendrier | Date variable selon le départ. |
| Élections | Le joueur mène la campagne. La partie continue si son camp peut gouverner et si le président le renomme. |
| Monde | Vrais pays, dirigeants fictifs. Entreprises, médias et syndicats français inventés. |
| Renvoi | Sous 10 % de popularité, le président demande la démission et le joueur l'accepte. Choix de jeu assumé. |

## Validées le 29 décembre 2026

| Sujet | Décision |
|---|---|
| Mesure des 10 % | Au baromètre mensuel publié. La valeur cachée ne renvoie personne. |
| Dates de départ | Majorité relative : 4 septembre 2028. Cohabitation : 9 juillet 2029. Majorité absolue : 28 juin 2027. |
| État du pays | Économie de fin 2026, reprise pour les trois départs. |
| Direction artistique | Trame, portraits et lisibilité des maquettes. |

## Prises pendant le développement

| Sujet | Choix | Pourquoi |
|---|---|---|
| Registre | Une variable de plus, `bu.ponctuel` (dépenses imprévues de l'année) | Les aides d'urgence doivent compter dans le déficit sans gonfler les années suivantes |
| Terme d'une partie | 188 semaines | L'Assemblée arrive au bout de son temps ; un joueur qui tient jusque-là a gagné |
| Élection | Quatre semaines de campagne, quatre gestes | Version simple, à enrichir |
| Base militaire | Djibouti seulement | La France n'a plus de troupes au Tchad ni au Niger. Le traité avec Djibouti court vingt ans depuis 2024 |
| Noms | Aucun personnage ne porte le nom d'un député, d'un sénateur ou d'une personne citée dans la liste des députés | Comparé le 29 décembre 2026 |

## Version 2, demandée le 29 décembre 2026

Fil conducteur : à tout moment, le joueur sait où il en est, ce qu'il peut faire, ce qu'il doit faire ensuite, ce que son action a changé, et quand c'est terminé.

| Sujet | Choix |
|---|---|
| Niveaux | Doux, Moyen, Complet, choisis au départ. Réglages dans `contenu/niveaux.yaml`. Les parties déjà commencées passent en Complet. Le seuil de 10 % est le même partout. |
| Objectifs | Les besoins d'un dossier, dits en mots. Tous atteints, le dossier est réglé. |
| Limites | Crise : 4 ou 5 jours, trois créneaux par jour, enveloppe d'urgence bornée, un ordre donné ne se redonne pas. Dossier ordinaire : trois gestes par semaine. |
| Retours | En mots, sans chiffre exact : un peu plus, plus, bien plus. L'élan d'union qui suit un drame est compté à part : il ne vient pas du joueur. |
| Budget | Un brouillon et une copie validée. Seule la copie part au Parlement. Ensuite, un changement passe par amendement et prend deux heures. Sans validation, le brouillon part tel quel. |
| Votes | Quatre semaines avant un vote, le jeu dit s'il manque des voix. En Doux et en Moyen, le cabinet classe les concessions et donne son avis sur chaque issue. |
| Naufrage | Une vraie crise, à Boulogne ou à Dunkerque, avec le Royaume-Uni. |
| IA | Mistral, par un relais Cloudflare. Facultative. Aucun effet sur les règles. |

### Les noms des partis

Composition de l'Assemblée relevée le 29 décembre 2026. Règle unique : le nom réel, un détail changé, aucun jugement.

| Parti ou groupe réel | Dans le jeu |
|---|---|
| La France insoumise | La Gauche insoumise |
| Parti communiste français (groupe GDR) | Parti communiste de France |
| Les Écologistes | Le Parti écologiste |
| Parti socialiste | Parti des socialistes |
| LIOT (Libertés, indépendants, outre-mer et territoires) | Libertés, Outre-mer et Territoires |
| Renaissance (groupe EPR) | Nouvelle Renaissance |
| Mouvement démocrate (MoDem) | Mouvement des démocrates |
| Horizons | Nouveaux Horizons |
| Les Républicains (groupe Droite républicaine) | Les Républicains de France |
| Union des droites pour la République | Alliance des droites pour la République |
| Rassemblement national | Rassemblement pour la nation |
| Non-inscrits | Non-inscrits |

## Reste à faire par Nathaël

Pour l'IA, si vous la voulez : suivre [`worker/LISEZMOI.md`](../worker/LISEZMOI.md). Sans cela, le jeu fonctionne entièrement sans IA.
