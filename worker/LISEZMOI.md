# Brancher l'IA des dialogues

L'IA est facultative. Sans elle, les ministres répondent avec des textes écrits d'avance et le jeu est complet.
Comptez une vingtaine de minutes. Tout est gratuit et aucune carte bancaire n'est demandée, selon les sources consultées en décembre 2026.

**Ne donnez jamais votre clé à personne.** Ni dans un message, ni dans un fichier du dépôt, ni à un assistant. Elle se saisit à un seul endroit : le tableau de bord de Cloudflare (étape 3).

Les intitulés des boutons viennent de la documentation et de guides tiers. Ils n'ont pas été vérifiés dans les consoles de Mistral et de Cloudflare : un nom peut différer un peu.

## Comment cela marche

```
Navigateur du joueur  →  relais Cloudflare (ce dossier)  →  API de Mistral
     ne connaît que           garde la clé, compte
   l'adresse du relais        les messages, les borne
```

L'IA ne reçoit que des mots et ne renvoie que des mots. Budget, votes, crises et popularité restent calculés par le code du jeu.

## Étape 1. Le compte Mistral et la clé

1. Ouvrez <https://console.mistral.ai> et créez un compte.
2. Choisissez l'offre gratuite (« Experiment » ou « Free »). Un numéro de téléphone est demandé pour la vérification.
3. Regardez la page **Limits** : elle donne vos quotas exacts. Ils ne sont pas publiés ailleurs de façon officielle.
4. Facultatif : dans **Admin → Privacy**, vous pouvez refuser que vos échanges servent à l'entraînement. Le jeu prévient les joueurs dans tous les cas.
5. Dans **API Keys**, créez une clé. Elle ne s'affiche qu'une fois. Gardez la page ouverte jusqu'à l'étape 3.

## Étape 2. Le compte Cloudflare et le relais

À faire une fois la demande de fusion acceptée : Cloudflare lit la branche `main`.

1. Ouvrez <https://dash.cloudflare.com> et créez un compte gratuit.
2. Allez dans **Workers & Pages**, puis **Create**, puis **Import a repository**.
3. Autorisez Cloudflare à lire le dépôt `Matignon`, et lui seul.
4. Remplissez ainsi :

| Champ | Valeur |
| --- | --- |
| Nom du projet | `matignon-dialogues` (exactement celui de `wrangler.jsonc`) |
| Branche | `main` |
| Commande de construction | laisser vide |
| Commande de déploiement | `npx wrangler deploy` |
| Dossier racine (réglages avancés) | `worker` |

5. Lancez le déploiement. Cloudflare affiche l'adresse du relais, du type `https://matignon-dialogues.votre-compte.workers.dev`. Notez-la : elle n'a rien de secret.

## Étape 3. Enregistrer la clé

1. Dans Cloudflare, ouvrez le Worker `matignon-dialogues`, puis **Settings → Variables and Secrets**.
2. Ajoutez une entrée de type **Secret**. Choisissez bien « Secret » et non « Text ».
3. Nom : `CLE_MISTRAL`. Valeur : votre clé. Enregistrez et déployez.
4. Ouvrez l'adresse du relais dans votre navigateur. Vous devez lire `{"relais":"Matignon","pret":true}`. Si `pret` vaut `false`, la clé manque ou son nom est mal écrit.

## Étape 4. Donner l'adresse au jeu

1. Sur GitHub, ouvrez `interface/relais.json` et cliquez sur le crayon.
2. Écrivez l'adresse du relais, sans barre à la fin :

```json
{ "adresse": "https://matignon-dialogues.votre-compte.workers.dev" }
```

3. Enregistrez sur `main`. Le site se republie seul en quelques minutes.
4. Dans le jeu, ouvrez un ministre et écrivez-lui. Le jeu demande d'abord votre accord.

## Les limites en place

Elles se règlent dans `wrangler.jsonc`.

| Réglage | Valeur | Ce qu'il borne |
| --- | --- | --- |
| `PAR_MINUTE` | 6 | messages par joueur et par minute |
| `PAR_JOUR` | 60 | messages par joueur et par jour |
| `PAR_ADRESSE` | 150 | messages par connexion internet et par jour |
| `TOTAL_MINUTE` | 30 | messages de tout le site par minute |
| `TOTAL_JOUR` | 800 | messages de tout le site par jour |
| `JETONS` | 160 | longueur d'une réponse |
| `ORIGINES` | le site du jeu | seuls sites autorisés à appeler le relais |

Le relais ne journalise aucun message. Il garde des compteurs, avec une empreinte du jour à la place de l'adresse du joueur, et les efface.

**Ce que cela ne garantit pas.** Le contrôle de l'origine arrête les autres sites. Il n'arrête pas un programme écrit pour imiter un navigateur. Les limites par connexion et pour tout le site sont là pour ce cas : au pire, le quota du jour est consommé et le jeu passe aux réponses écrites d'avance.

## Si quelque chose ne marche pas

| Ce que vous voyez | Cause probable | Que faire |
| --- | --- | --- |
| Le jeu ne propose pas l'IA | `interface/relais.json` est vide | étape 4 |
| `pret` vaut `false` | clé absente ou mal nommée | étape 3 |
| « L'IA ne répond pas » à chaque fois | clé refusée par Mistral, ou adresse mal copiée | recréez une clé, vérifiez l'adresse |
| « Le quota gratuit est épuisé » | limite de Mistral atteinte | attendez, ou baissez `TOTAL_MINUTE` |
| « Vous avez beaucoup parlé » | limite du relais atteinte | normal ; réglable plus haut |
| Le déploiement échoue sur le nom | le projet Cloudflare porte un autre nom | renommez-le `matignon-dialogues` |

Pour couper l'IA à tout moment : videz l'adresse dans `interface/relais.json`, ou supprimez la clé chez Mistral. La partie continue sans elle.

## Si Mistral ne convient plus : Groq

Groq parle le même format. Dans Cloudflare, ajoutez la variable `ADRESSE_MISTRAL` avec `https://api.groq.com/openai/v1/chat/completions`, changez `MODELE` pour un modèle de leur liste et mettez leur clé dans `CLE_MISTRAL`. Changez aussi le texte d'accord dans `interface/ecrans/parole.tsx`, qui nomme Mistral. Ce branchement n'a pas été essayé.

## Essayer sur son ordinateur

Dans ce dossier, créez un fichier `.dev.vars` (ignoré par git) avec `CLE_MISTRAL=…` et `ORIGINES=http://localhost:4173`, puis `npm install` et `npm run dev`.
