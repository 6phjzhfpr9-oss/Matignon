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

## Une variable

Une ligne dans `contenu/registre.tsv`. Les tests refusent une variable que rien ne lit ou que rien ne modifie.

## Brancher une IA plus tard

Tous les textes de situation passent par la fonction `rediger`, dans `moteur/texte.ts`. C'est le seul endroit à modifier. Les règles n'en dépendent pas.
