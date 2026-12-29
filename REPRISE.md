# Reprise du travail

En pause depuis le 29 décembre 2026, à la demande de Nathaël. Reprise à sa demande.
Branche `claude/practical-volta-7kvisz`. La version en ligne (`main`) n'est pas touchée.

## La mission

Matignon est un jeu web où l'on est Premier ministre. La version 1 plaît : « la profondeur et le réalisme sont ce que je voulais ». Il ne s'agit ni de repartir de zéro ni d'appauvrir le jeu, mais de le rendre bien plus clair et de l'enrichir.

Fil conducteur : à tout moment, le joueur sait où il en est, ce qu'il peut faire, ce qu'il doit faire ensuite, ce que son action a changé, et quand c'est terminé.

1. **Décor.** Jardin bien plus détaillé (arbres variés, allées, massifs, bassin, profondeur), bureau moins vide, interface toujours lisible.
2. **Partis.** Noms des vrais partis d'aujourd'hui à un détail près. Tous les bords, même traitement, aucun nom moqueur. Personnages fictifs. Donner le tableau des correspondances.
3. **Trois niveaux** choisis au début : Doux, Moyen, Complet (la version actuelle). Une ligne d'explication chacun.
4. **Crises** (cas du naufrage à Boulogne) : objectif clair et avancement ; retour visible après chaque action (quoi, pour qui, à quel coût) ; limites crédibles ; fin nette avec bilan.
5. **Marge de manœuvre** dans le bureau, brève et approximative : gouvernement, président, élus, Parlement, liberté budgétaire.
6. **Budget** : besoins de chaque poste, effet de plus ou de moins, discussion avec chaque ministre (demandes, arguments, réaction), bouton pour valider et sauvegarder la copie, modifiable au fil des semaines.
7. **Navigation** : plus de retour en arrière manuel ; statut de chaque dossier (à traiter, en cours, en attente, terminé) ; le jeu dit quand c'est fini et propose la suite.
8. **IA pour les dialogues**, optionnelle : GitHub Pages, relais Cloudflare Worker gratuit, API gratuite de Mistral. Réponses pré-écrites en secours, sans bloquer la partie. Guide pas à pas pour les comptes et la clé. Vérifier les quotas et conditions de Mistral ; s'ils ne conviennent pas, proposer Groq.

## Les consignes de Nathaël

- Faire les points 1 à 7, puis le point 8. Tous les points sont à réaliser.
- Budget zéro. Ordinateur et tablette. Tout en français.
- Direction artistique en dither selon sa charte : EB Garamond, encre `#14243A`, titres `#011F5B`, intertitres `#762C39`, textes nets non tramés. L'écran titre porte son nom en rouge vin.
- Les règles sont calculées par le code. L'IA ne décide de rien et ne modifie aucune variable.
- La clé est un secret du Worker : jamais dans le dépôt ni dans le code envoyé au navigateur. Ne jamais lui demander de la coller.
- Protéger le quota : réponses courtes, limite par joueur, Worker réservé au site.
- Avant le premier dialogue, prévenir que les messages vont à Mistral et peuvent servir à l'entraînement. Le joueur peut refuser et jouer sans IA.
- Le seuil de 10 % se mesure sur le baromètre mensuel. C'est un choix de jeu à conserver.
- Signaler les incertitudes, ne rien inventer. Ne pas tester chaque combinaison à la main.
- Avant de rendre : une partie dans chaque niveau, Boulogne jusqu'au bout, le budget après rechargement, le jeu avec puis sans IA, l'affichage ordinateur et tablette.
- Ouvrir une pull request vers `main`, sans la fusionner, avec un résumé point par point (1 à 8) et ce qui reste à améliorer.

## Les décisions prises

Ce sont mes choix de conception. Nathaël a reçu le plan court, pas le détail ci-dessous.

- **Partis.** La France insoumise → La Gauche insoumise ; Parti communiste français → Parti communiste de France ; Les Écologistes → Le Parti écologiste ; Parti socialiste → Parti des socialistes ; LIOT → Libertés, Outre-mer et Territoires ; Renaissance → Nouvelle Renaissance ; MoDem → Mouvement des démocrates ; Horizons → Nouveaux Horizons ; Les Républicains → Les Républicains de France ; UDR → Alliance des droites pour la République ; Rassemblement national → Rassemblement pour la nation. Les non-inscrits ne changent pas.
- **Niveaux.** Réglages dans `contenu/niveaux.yaml`. Les parties déjà commencées passent en Complet. Le seuil de 10 % est le même partout.
- **Objectifs.** Ce sont les besoins du dossier, dits en mots (`contenu/objectifs.yaml`). Tous atteints, le dossier est réglé.
- **Limites.** Crise : 4 ou 5 jours selon la gravité, 3 créneaux par jour, un ordre donné ne se redonne pas, enveloppe d'urgence limitée, action « lever la cellule ». Dossier ordinaire : 3 gestes par semaine, puis attente.
- **Retours en mots**, sans chiffres exacts : un peu plus, plus, bien plus.
- **Budget.** Un brouillon (`e.brouillon`) et une copie validée (`e.budget`, `e.copie`). Au Parlement, un changement passe par amendement et coûte une demi-journée. Sans validation, le brouillon part tel quel.
- **Naufrage.** Il est devenu une vraie crise, à Boulogne ou Dunkerque, avec le Royaume-Uni.
- **IA.** Mistral reste préférable à Groq. Quotas connus par des sources secondaires seulement : les sites de Mistral, Cloudflare et Groq sont injoignables d'ici. À signaler à Nathaël.

## Ce qui est terminé

- Les noms des partis dans le contenu et dans le moteur.
- Les textes : `contenu/niveaux.yaml`, `objectifs.yaml`, `budget.yaml`, `entretiens.yaml`.
- Le moteur, écrit et compilé, mais sans test propre : niveaux, objectifs (`moteur/objectifs.ts`), retours (`moteur/mesure.ts`), limites, bilans (`e.clos`), copie du budget, entretiens (`moteur/entretiens.ts`).

État des contrôles à la pause : compilation, types, vérificateur de contenu et construction du site passent. Tests : 36 sur 37. Les parties automatiques ne jouent que le niveau Complet. La simulation d'équilibre n'a pas été relancée.

## Ce qui est en cours ou cassé

- **Cassé : l'écran Budget.** Il lit encore `e.budget` (`interface/ecrans/pouvoir.tsx`, ligne 52), alors que les curseurs écrivent dans `e.brouillon`. Ils semblent donc sans effet. **Ne pas fusionner cette branche en l'état.**
- **Un test échoue, c'est attendu** : « un volet déposé ne se modifie plus » (`tests/regles.test.ts`) vérifie l'ancienne règle. À réécrire.
- **Rien du nouveau moteur n'est visible.** Pas de choix du niveau, ni d'objectifs, de retours, de bilans, d'entretiens ou de validation à l'écran.
- **Pas encore écrits dans le moteur** : marges de manœuvre, statuts des dossiers, liste « Et maintenant ».
- **Réglages de niveau sans effet** pour l'instant : `tons`, `prevision`, `facons`, `budget`.
- **Équilibre à revoir** : crises plus courtes, tension recalculée, y compris au niveau Complet.
- **Partis, restes** : phrase « réclame ce poste » (`debut.tsx`), « bloc patriote » dans un test, mention « partis inventés » (`debut.tsx`, `README.md`), tableau de `docs/recherche/02-ordres-de-grandeur.md`.
- **Pas commencés** : le décor (point 1), l'IA (point 8, aucun dossier `worker/`).

## Les prochaines étapes, dans l'ordre

1. Finir le moteur : marges, statuts, liste des suites. Réécrire le test du budget. Ajouter des tests pour les niveaux, une crise bornée avec bilan, la copie du budget et les statuts. Faire jouer les robots aux trois niveaux, puis relancer la simulation.
2. Refaire l'écran Budget : ministères, besoins, plus ou moins, entretien, validation.
3. Refaire les écrans de crise et de dossier : objectifs, retours, limites, bilan. Ajouter le choix du niveau, les marges dans le bureau, le bandeau « Et maintenant » et le passage au dossier suivant.
4. Finir les restes des partis.
5. Décor du jardin et du bureau (`interface/decors/scenes.js`).
6. IA : dossier `worker/` (secret `CLE_MISTRAL`, contrôle de l'origine, limites, réponses courtes), accord du joueur, secours par `repondreSansIA`, guide pas à pas. Tester avec un faux serveur Mistral.
7. Essais demandés avant de rendre, captures ordinateur et tablette, documentation, puis pull request sans fusion.

## Les commandes

Node 22. Une seule fois : `npm ci`.

| But | Commande |
|---|---|
| Jouer en local | `npm run dev` |
| Construire le site | `npm run build` |
| Voir le site construit (port 4173) | `npx vite preview --port 4173` |
| Tests | `npm test` |
| Vérifier le contenu | `npm run contenu:verifier` |
| Vérifier les types | `npx tsc --noEmit` |
| Simuler 24 parties | `npm run simuler 24` |

Un nouveau fichier de contenu se déclare dans `outils/compiler.mjs` et se type dans `moteur/contenu.ts`. `dist/` et `moteur/genere/` sont produits par la construction et ne sont pas dans git. Le site se publie à chaque envoi sur `main`.
