# Le système combinatoire

## Une situation est une phrase

Un événement se compose de huit briques. Chacune porte des étiquettes qui disent avec quoi elle s'accorde.

| Brique | Question | Exemple |
|---|---|---|
| Archétype | Que se passe-t-il ? | Rupture d'infrastructure |
| Cause | Pourquoi ? | Défaut d'entretien signalé il y a deux ans |
| Lieu | Où ? | Grenoble |
| Objet | Quoi, qui ? | La principale conduite d'eau |
| Révélateur | Comment l'apprenez-vous ? | Vidéo devenue virale |
| Complication | Qu'est-ce qui aggrave ? | Vos services étaient prévenus |
| Intensité | Jusqu'où ? | Majeure |
| Contexte | Que vit déjà le pays ? | Semaine du vote du budget |

Changer une brique change le problème. Avec un défaut d'entretien, on cherche un responsable. Avec une tempête, on cherche des secours.

## Ce que donne le premier essai

Un prototype mesure le principe avec 191 briques, sans rien extrapoler. Il se lance par `node prototypes/combinatoire/generer.mjs`.

| Mesure | Nombre |
|---|---|
| Combinaisons sans aucune règle | 1 284 921 792 |
| Noyaux cohérents (archétype, cause, lieu, objet) | 1 823 |
| Situations avec au plus une complication | 139 329 |
| Situations avec au plus deux complications | 539 577 |

**Comment lire ces nombres.** Le premier n'a aucune valeur : il compte des absurdités, comme des pêcheurs en grève à Belfort. Les 1 823 noyaux sont la mesure honnête de la variété. Les autres multiplient ces noyaux par la façon dont ils arrivent et s'aggravent.

Ce compte ignore encore l'essentiel : le contexte du pays, les personnages et votre passé avec eux.

### Trois tirages, sans retouche

- **Contrat rompu.** Télégramme diplomatique. Le contrat de réacteurs nucléaires signé en Algérie est remis en cause. Lecture du ministère : un moyen de pression dans une négociation en cours. Bruxelles demande des explications.
- **Projet contesté.** Vidéo devenue virale. Occupation du chantier de l'autoroute dans le Grand Est. Déclencheur : une norme européenne applicable au 1er janvier. Le député du secteur appartient à votre majorité et vacille.
- **Rupture d'infrastructure.** Vidéo devenue virale. La principale conduite d'eau a cédé à Grenoble. Première hypothèse : un défaut d'entretien signalé il y a deux ans. L'opposition demande une commission d'enquête.

Le premier montre aussi une faiblesse : Bruxelles n'a rien à demander sur ce contrat. Le vrai moteur devra lier chaque complication à la cause, pas seulement à l'archétype.

## Quand une situation apparaît

Rien n'est tiré au hasard pur. Chaque archétype a un poids qui dépend du pays.

| Si | Alors |
|---|---|
| Les infrastructures se dégradent et l'hiver est rude | Une panne ou une rupture devient probable |
| Une promesse aux soignants n'est pas tenue | La grève hospitalière gagne en probabilité, et en dureté |
| Un ministre a un passé caché et un ennemi | Un journaliste appelle |
| La même famille d'événement vient de sortir | Son poids chute pendant plusieurs mois |
| Rien de grave depuis longtemps | La probabilité d'un choc extérieur remonte lentement |

Certains chocs n'annoncent rien. C'est voulu : une crise diplomatique peut surgir un mardi ordinaire.

## Les leviers se composent aussi

Une action assemble un verbe, une cible, un objet, une contrepartie et un ton. Exemple : **appeler** la députée Solène Kerhervé, **promettre** un amendement sur la pêche, **contre** son abstention, d'un ton **ferme**.

| Famille | Verbes |
|---|---|
| Parler | Appeler, recevoir, écrire, envoyer un émissaire, réunir |
| Donner | Promettre un amendement, céder un budget, nommer, décorer, soutenir une candidature |
| Contraindre | Menacer, limoger, réquisitionner, geler des crédits, engager le 49.3 |
| Montrer | Allocution, déplacement, entretien, conférence de presse, silence |
| Manœuvrer | Laisser fuiter, démentir, diviser, gagner du temps, saisir un juge |
| Gouverner | Décret, projet de loi, budget, audit, réforme, moyens d'urgence |

Le jeu ne dit jamais combien une action rapporte. Il montre qui sera content, qui sera furieux, et ce que votre conseiller en pense. Il peut se tromper.

## Une chaîne, pas à pas

| Semaine | Ce qui se passe | Pourquoi |
|---|---|---|
| 3 | Vous gelez les crédits des routes pour tenir le déficit | Votre choix |
| 9 | Les départements protestent, un député d'élu local s'éloigne | Relation avec les élus en baisse |
| 21 | Un pont ferme près de Montluçon | Infrastructures dégradées, tirage |
| 22 | Un journal publie l'alerte de vos services, datée de la semaine 7 | La note existait ; vous ne l'aviez pas ouverte |
| 23 | Le ministre dément. Vous savez qu'il ment | Secret créé dans la mémoire |
| 24 | L'usine voisine annonce du chômage partiel | Transport coupé |
| 31 | Motion de censure. Le député du secteur vote contre vous | Rancune, circonscription |

## La mémoire

| Souvenir | Naît quand | Ressort quand |
|---|---|---|
| Promesse | Vous vous engagez | L'échéance passe, ou un rival la cite |
| Rancune | Vous trahissez, humiliez, limogez | Un vote serré, une enquête, un livre |
| Dette | On vous rend service | On vous le rappelle, au pire moment |
| Secret | Vous cachez, vous mentez | Une fuite, un juge, un ancien conseiller |

Un souvenir s'efface lentement. Une trahison publique ne s'efface pas.

## Les règles de cohérence

- Une usine ne ferme que là où elle existe, et une seule fois.
- Un mort ne rappelle pas. Un ministre limogé perd son bureau, pas son téléphone.
- Deux crises majeures ne commencent pas la même semaine, sauf si l'une cause l'autre.
- Un texte cite un fait seulement si le joueur a pu l'apprendre.
- Aucune phrase ne revient à l'identique avant vingt semaines.
- Tout effet a une cause enregistrée : la partie peut être expliquée de bout en bout.

## Ajouter du contenu sans toucher au code

Un nouvel événement tient dans un fichier. Voici une version simplifiée :

```
id: conduite_eau_rompue
famille: infrastructures
poids: 0.4 + (60 - id.infra) / 40
exige: lieu.ville ou lieu.outremer
causes: [defaut, climat, cyber]
effets:
  - so.blocage: +6 pendant 2 semaines
  - op.terr[lieu]: -3, puis s'efface en 10 semaines
  - me.credibilite: -5 si la note d'alerte existait
textes: textes/infrastructures/eau.txt
```

La commande `npm run contenu:verifier` lit le fichier. Elle signale une variable inconnue, une borne dépassée, un texte incomplet ou un événement impossible à déclencher.
