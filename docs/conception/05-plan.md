# Tests et étapes

## Les tests

| Niveau | Ce qui est vérifié | Quand |
|---|---|---|
| Règles | Chaque règle de droit : délais du budget, seuil de censure, trois motions par session, 49.3, dissolution | À chaque modification |
| Comptes | Le budget s'équilibre : recettes, dépenses, dette et intérêts se répondent | À chaque modification |
| Contenu | Aucune variable inconnue, aucun texte incomplet, aucun événement impossible | À chaque modification |
| Cohérence | Aucun mort ne parle, aucune usine ne ferme deux fois, aucune valeur ne sort de ses bornes | À chaque modification |
| Reprise | Une partie sauvegardée puis rechargée donne exactement la même suite | À chaque modification |
| Parties simulées | Quelques centaines de parties complètes | À chaque modification |
| Grande simulation | Plusieurs milliers de parties, avec un rapport | Avant chaque version |
| Écrans | Parcours complet sur ordinateur et tablette | Avant chaque version |

### Les joueurs simulés

Aucune combinaison n'est testée à la main. Des joueurs automatiques jouent à la place : un prudent, un autoritaire, un dépensier, un absent, un tacticien, un joueur au hasard. Le rapport répond à cinq questions :

- Combien de temps dure une partie, selon le style ?
- Quelles fins se produisent, et à quelle fréquence ?
- Un levier gagne-t-il à tous les coups ? Si oui, il est mal réglé.
- Quels événements ne sortent jamais, ou trop souvent ?
- Le modèle retrouve-t-il les votes de censure réels de 2022 à 2026 ?

Objectif de départ : un joueur au hasard tombe en quelques mois, un joueur attentif peut tenir plusieurs années, et personne ne gagne toujours.

## La première version

| Domaine | Première version |
|---|---|
| Parlement | Complet : budget, amendements, 49.3, motions, soixante députés nommés |
| Budget | Complet : missions, recettes, gels, dette, loi spéciale |
| Popularité | Complète : sept catégories, sondages, seuil de 10 % |
| Équipe | Nommer, limoger, rancunes, fuites |
| Rue, économie, médias | Simplifiés, mais liés au reste |
| International, sécurité, santé, industrie, technologies | Quelques familles d'événements chacun |
| Départ | Majorité relative |

## Les étapes

| Étape | Résultat visible |
|---|---|
| 1. Moteur | Une partie complète se joue sans écran, testée |
| 2. Bureau | Une semaine se joue à l'écran, de la note à la réaction |
| 3. Parlement et budget | Le premier budget peut vous faire tomber |
| 4. Contenu | Assez de situations pour cinq heures sans répétition gênante |
| 5. Réglage | Rapport des parties simulées, corrections |
| 6. Mise en ligne | Adresse publique, sauvegarde, export |

Viennent ensuite la cohabitation, la majorité absolue, les campagnes électorales, puis l'enrichissement domaine par domaine.

## Ce que j'attends de vous

- Votre avis sur les maquettes : trame, portraits, lisibilité.
- Le choix du seuil de 10 % : baromètre publié, comme proposé, ou valeur cachée.
- Un accord sur les trois dates et sur les noms de partis.
- Tout ce qui manque au registre des variables.

Le développement commence après votre validation.
