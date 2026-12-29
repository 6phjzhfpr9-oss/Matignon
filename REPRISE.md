# Reprise de la V3

Travail arrêté le 29 décembre 2026, à la demande de Nathaël. Branche `claude/practical-volta-7kvisz`. Rien n'est fusionné, rien n'est publié, aucune pull request n'est ouverte pour la V3.
Aucun fichier n'est à moitié écrit. Le lot 3 n'a pas de code : seulement des lectures, des recherches et la conception notée plus bas.

## Fait
- **Lot 1** : logique des actions (répéter n'apporte rien, insister coûte, les réponses prennent du temps), dossiers à étapes, tours d'un mois.
- **Lot 2** : 120 dossiers, 1129 actions propres, notes des conseillers, plusieurs déroulés et plusieurs fins.
- Contrôles du dernier commit de code (`1d88de5`) : vérificateur sans faute, 74 tests sur 74, `tsc` sans erreur, `npm run build` réussi.

## Reste à faire
1. **Lot 3** : trajectoire budgétaire sur plusieurs années et sanctions qui s'aggravent.
2. **Lot 4** : contraintes du président, du Sénat, du Conseil constitutionnel, des alliés, de l'Europe, des marchés et de la rue. Règles réelles à vérifier avant de coder (49.3, loi spéciale, pouvoirs du président).
3. **Lot 5** : guidage, trois niveaux, départs en cohabitation (9 juillet 2029, 301 sièges) et en majorité absolue (28 juin 2027, 334 sièges).
4. **Fin** : essais de triche, parties complètes, équilibrage, affichage ordinateur et tablette, documentation, puis une seule pull request, sans fusion.

## Fichiers modifiés depuis `main`
59 fichiers avant cette note. Liste : `git diff --stat origin/main...HEAD`.
- Contenu : `contenu/dossiers/*.txt` et `international.yaml`, `contenu/variantes.yaml`.
- Moteur : `moteur/dossiers.ts` (nouveau), `partie.ts`, `reperes.ts`, `conversation.ts`, `etat.ts`, `contenu.ts` ; `situations.ts`, `leviers.ts` et `objectifs.ts` supprimés.
- Écrans : `interface/ecrans/dossier.tsx` et `mois.tsx` (nouveaux), et les autres écrans ; `semaine.tsx` supprimé.
- Outils : `outils/fiche.mjs`, `banc.ts` (nouveaux), `verifier.ts`, `robots.ts`, `simuler.ts`. Tests : `tests/`.

## Erreurs et points ouverts
- **Sources non contrôlées.** Les rubriques `reel` et `sources` des 120 dossiers ont été écrites de mémoire. Aucune n'a été vérifiée. Des liens peuvent être faux.
- **Hausse spontanée des dépenses jamais appliquée** : `e.eco.tendance` sert à la prévision (`budget.ts`, `compter`), mais `promulguer` ne l'ajoute pas à `bu.depenses`. Le déficit réalisé ne peut donc pas rejoindre le déficit prévu.
- **Taux d'emprunt presque sans effet sur le déficit** : dans `monde.ts`, `(bu.interets - 79) / pib * .02` est trop faible et mélange fraction et pourcentage.
- **Équilibre à revoir** (12 parties par style). Moyen : hasard 12 semaines, prudent 109, tacticien 188. Complet : hasard 12, prudent 52, tacticien 119. Le niveau Complet est sans doute trop dur.
- **Dossiers absents des deux simulations** : panne_electrique, accident_train, alliance_menace, cyber_hopital, mouvement_national. Échantillon petit, à refaire avec plus de parties.
- `outils/simuler.ts` affiche les noms internes des fins au lieu des types (réussite, compromis, échec, pourrissement).
- Participes accordés avec « vous » (« On vous a sifflé ») à relire dans tous les dossiers, avec `<p:masculin|féminin>`.
- Répétition des sujets sur deux ans : pas encore mesurée.
- Documentation à écrire : `docs/recherche/05-dossiers.md`, `docs/ajouter-du-contenu.md` (nouvelle notation), `docs/00-decisions.md`.

## Lot 3 : conception, rien n'est codé
Fichiers prévus : `moteur/trajectoire.ts`, `contenu/trajectoire.yaml`, une partie de `interface/ecrans/budget.tsx`, des tests.
- **Objectif de déficit par année**, avec trois rythmes : lent (−0,25 point par an), graduel (−0,4), ferme (−0,6). Hausse spontanée ramenée de 0,5 à 0,3 point. L'effort demandé (`effortVoulu`) se déduit de l'objectif de l'année suivante.
- **Prévu, voté, réalisé** : affichage permanent, avec les causes de l'écart (croissance, dépenses imprévues, chômage, budget).
- **Deux revues par an** : avril (chiffre réalisé de l'année passée) et novembre (année en cours et budget suivant). Alerte deux mois avant.
- **Six crans** : alerte de Bercy ; avertissement public du Haut Conseil ; mise en demeure européenne ; note dégradée et gel ; coupes imposées et amende ; crise de la dette. Un cran au plus par revue au début ; on redescend si l'objectif est tenu.
- **Majorité** : à partir du quatrième cran, l'envie de censurer monte (`envie`, dans `parlement.ts`).
- **Corrections possibles** : geler, annuler par décret (une fois par an), renégocier la trajectoire à Bruxelles (une fois par an), faire une réforme qui rapporte.
- **Ministres** : ils menacent de partir quand leur loyauté est basse, et partent si la copie les coupe quand même.
- **Coût de la rigueur** : croissance, colère, popularité.

Règles réelles lues dans des résumés de recherche. Ouvrir les pages avant de les citer dans le jeu :
- Amende européenne : jusqu'à 0,05 % du PIB, tous les six mois ([règlement 2024/1264](https://eur-lex.europa.eu/eli/reg/2024/1264/oj/eng)).
- Recommandation du Conseil du 21 janvier 2025 : fin du déficit excessif d'ici 2029 ([page du Conseil](https://www.consilium.europa.eu/fr/policies/excessive-deficit-procedure/)).
- Annulation de crédits par décret : 1,5 % des crédits au plus, article 14 de la LOLF ; 10 milliards annulés en février 2024 ([vie-publique](https://www.vie-publique.fr/en-bref/293127-10-milliards-deuros-deconomie-au-budget-2024)).
- L'Insee publie le déficit de l'année passée fin mars ; 5,1 % du PIB en 2025 ([Insee](https://www.insee.fr/fr/statistiques/8956575)).
- Écart « important » relevé par le Haut Conseil : mécanisme de correction, loi organique du 17 décembre 2012, reprise dans la LOLF en 2021 ([vie-publique](https://www.vie-publique.fr/loi/20646-loi-organique-du-17-decembre-2012-relative-la-programmation-et-la-go)). Numéro d'article actuel à vérifier.

## Commandes utiles
- Contrôle : `node outils/compiler.mjs`, `npx tsx outils/verifier.ts`, `npx tsc --noEmit`, `npx vitest run`.
- Banc d'un dossier : `npx tsx outils/banc.ts identifiant 40`. Cibles de réussite : rien 0 %, ordre 55 % au plus, hasard 35 % au plus, notes de 25 à 92 %.
- Simulation : `NIVEAU=moyen npx tsx outils/simuler.ts 12 prudent,hasard,tacticien`.

## Première étape à reprendre
Corriger les deux erreurs de calcul du déficit (`moteur/budget.ts`, `promulguer` ; `moteur/monde.ts`, `economie`), avec un test « prévu proche du réalisé ». Puis écrire `moteur/trajectoire.ts`.
