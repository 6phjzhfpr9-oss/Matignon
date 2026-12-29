# Matignon

Vous êtes Premier ministre, sans majorité. Il faut tenir.

Simulation politique en français, semaine par semaine. Site statique, sans service payant ni compte.

## Jouer sur son ordinateur

```
npm install
npm run dev
```

Il faut Node 22. Le terminal affiche l'adresse à ouvrir.

## Où trouver quoi

| Dossier | Contenu |
|---|---|
| `contenu/` | Événements, leviers, personnages, textes, réglages. Rien à programmer. |
| `moteur/` | Les règles. Elles tournent sans écran. |
| `interface/` | Les écrans, les décors et les portraits. |
| `tests/` | Vérifications automatiques. |
| `outils/` | Compilation du contenu, joueurs simulés, mesure des répétitions. |
| `docs/` | Décisions, recherche, conception. |

Pour ajouter un événement, un levier ou des phrases : [`docs/ajouter-du-contenu.md`](docs/ajouter-du-contenu.md).

## Vérifier

| Commande | Ce qu'elle fait |
|---|---|
| `npm test` | Règles, comptes, sauvegardes, contenu |
| `npm run contenu:verifier` | Cherche une variable inconnue, un texte incomplet, un accord manquant |
| `npm run simuler -- 170` | Fait jouer 170 parties à chacun des six joueurs simulés |
| `npx tsx outils/repetitions.ts` | Liste les phrases qui reviennent trop souvent |

## Mettre en ligne

`.github/workflows/publier.yml` vérifie, construit et publie sur GitHub Pages à chaque modification de `main`. Il faut un dépôt public et, dans Settings, Pages, la source « GitHub Actions ».

Les personnes, partis, entreprises et médias sont inventés. Les règles constitutionnelles et les ordres de grandeur viennent des sources citées dans `docs/recherche/`.

Sous la direction de Nathaël Garcia Cambour.
