# Ajouter du contenu

Tout se passe dans `contenu/`. Après chaque ajout : `npm run contenu:verifier`. Le programme dit ce qui manque, et où.

## Des phrases

`contenu/variantes.yaml` ajoute des formulations à une liste existante, désignée par son chemin.

```yaml
retours.issues.reglee:
  - "Réglé. La chemise change de couleur et d'étage."
situations.fuite.presse.debut:
  - "Matignon : le document de travail, page à page"
```

Accords : `<p:venu|venue>` suit le genre du joueur, `<m:il|elle>` celui du ministre concerné. `[a|b]` tire l'un des deux au hasard.

## Un événement

Une entrée de plus dans un fichier de `contenu/situations/`. Le moteur combine ensuite cause, lieu, objet, complication et gravité.

| Champ | Rôle |
|---|---|
| `id`, `nom`, `theme`, `famille` | Identité |
| `poids` | Chance d'apparaître. Une formule peut lire toute variable du registre |
| `repos` | Semaines avant un retour possible |
| `ou` | Type de lieu accepté |
| `acteurs` | Qui l'on peut voir, et son poids |
| `besoins` | Ce que la situation réclame, sur neuf axes : dialogue, argent, autorité, vérité, présence, expertise, diplomatie, règle, temps |
| `causes`, `complications` | Briques qui modifient les besoins |
| `titre`, `note`, `presse` | Textes |
| `semaine`, `regle`, `pourrit` | Effets chaque semaine, une fois réglé, ou si l'on échoue |
| `suites` | Autres événements déclenchés plus tard |

Les noms des neuf axes s'écrivent sans accent. Le plus simple est de copier un événement voisin.

## Un levier

`contenu/leviers.yaml` : verbes, offres et tons. Un levier déclare ses interlocuteurs possibles (`cibles`), ce qu'il apporte sur les neuf axes (`apport`), son coût en demi-journées et ses effets. Il apparaît aussitôt dans tous les dossiers qui l'acceptent. Ses réactions s'écrivent dans `contenu/retours.yaml`.

## Un objectif, un niveau, un poste du budget

| Fichier | Ce qu'il contient |
|---|---|
| `contenu/objectifs.yaml` | L'objectif de chaque situation, et le nom de ses étapes |
| `contenu/niveaux.yaml` | Les réglages des trois niveaux, expliqués en tête de fichier |
| `contenu/budget.yaml` | Pour chaque poste : à quoi il sert, ce qui manque, ce qui se passe avec plus ou avec moins |
| `contenu/entretiens.yaml` | Les demandes, arguments et réactions de chaque ministre |

Une nouvelle situation sans objectif propre reprend celui de sa famille. Le jeu marche, mais le texte est moins parlant.

## Une variable

Une ligne dans `contenu/registre.tsv`. Les tests refusent une variable que rien ne lit ou que rien ne modifie.

## L'IA des dialogues

Elle ne sert qu'à parler librement aux ministres. Le jeu lui envoie le portrait du ministre (`contexte`, dans `interface/ia.ts`), jamais le nom du joueur. La consigne est écrite dans `worker/src/regles.js`. Un champ ajouté d'un côté doit l'être de l'autre : un test le vérifie.
