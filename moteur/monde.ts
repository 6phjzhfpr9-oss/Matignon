// Ce que fait le pays quand vous ne faites rien : économie, société, médias, monde, exécutif, opinion. Le calcul avance par semaine ; un tour de jeu en compte quatre ou cinq.
import { chance, gauss } from './alea.ts'
import { C, CATEGORIES, THEMES } from './contenu.ts'
import { borne, bouger, dateDe, ecrire, lire, poidsCat, reglage } from './etat.ts'
import type { Etat } from './etat.ts'
import { appliquer } from './effets.ts'

const vers = (e: Etat, n: string, cible: number, vitesse: number, bruit = 0) => ecrire(e, n, lire(e, n) + (cible - lire(e, n)) * vitesse + (bruit ? gauss(e) * bruit : 0))

export function economie(e: Etat): void {
  const L = (n: string) => lire(e, n)
  // Chocs et retours à la moyenne : le pétrole a ses sautes.
  vers(e, 'ec.petrole', 88, .035, 1.7); if (chance(e, .012)) bouger(e, 'ec.petrole', gauss(e) * 9)
  const taxe = e.v['ec.carburant']! - .62 - L('ec.petrole') * .0088
  vers(e, 'ec.carburant', .62 + L('ec.petrole') * .0088 + borne(taxe * .15 + .53 * .85, .3, .8), .22, .004)
  vers(e, 'ec.inflation', 1.75 + (L('ec.petrole') - 78) * .028 + (L('ec.croissance') - 1) * .12 + (100 - L('id.agriculture')) * .003, .035, .02)
  const saison = Math.sin((e.semaine + 6) / 52 * 6.283) * .1
  const cible = L('ec.potentiel') * .72 - L('bu.effort') * .5 - L('so.blocage') * .032 - (L('ec.taux') - 3.5) * .22 - (L('ec.petrole') - 88) * .011 + (L('so.patronat') - 5) * .006 + (e.eco.pib > 0 ? saison : 0) + (L('id.energie') - 65) * .01 + (L('me.couverture') > 0 ? .02 : 0)
  vers(e, 'ec.croissance', cible, .06, .035)
  vers(e, 'ec.potentiel', 1.1 + (L('id.techno') - 50) * .008 + (L('so.ecole') - 47) * .006 + (L('id.infra') - 57) * .004 - (L('id.dependance') - 66) * .003 + (L('id.emploi') - 2790) * .0006, .02)
  bouger(e, 'ec.chomage', (-(L('ec.croissance') - .85) * .34 + (L('id.ia_emploi') - 25) * .006) / 52 + gauss(e) * .012)
  const salaires = 2.1 + (8.2 - L('ec.chomage')) * .3
  vers(e, 'ec.pouvoir_achat', salaires - L('ec.inflation') * .85 - .1, .04, .03)
  // Dette et marchés
  const def = L('bu.deficit')
  const confiance = 58 - (def - 3.2) * 7.5 + (L('ec.croissance') - .5) * 5 + (L('ex.solidarite') - 50) * .16 - L('pa.p_censure') * 9 + (L('me.credibilite') - 50) * .12 - L('bu.regime') * 4 + (L('in.ue.credit') - 42) * .1 + (L('ec.notation') - 16) * 1.5 - (L('bu.dette') - 119) * .35
  vers(e, 'ec.confiance_marches', confiance, .055, .9)
  vers(e, 'ec.ecart', 34 + (100 - L('ec.confiance_marches')) * 1.45, .16, 2.4)
  e.eco.bund = borne(e.eco.bund + (3.05 - e.eco.bund) * .02 + gauss(e) * .035, 1.8, 4.6)
  ecrire(e, 'ec.taux', e.eco.bund + L('ec.ecart') / 100)
  e.eco.apparent += (L('ec.taux') - e.eco.apparent) * .17 / 52
  e.eco.pib *= 1 + (L('ec.croissance') + L('ec.inflation') * .8) / 5200
  ecrire(e, 'bu.interets', e.eco.pib * L('bu.dette') / 100 * e.eco.apparent / 100)
  // Déficit : structure, conjoncture, imprévus, moins ce qui est gelé.
  const conj = -(L('ec.croissance') - .9) * .28 + (L('bu.ponctuel') - (L('bu.gels') - 6) * .7) / e.eco.pib * 100 + (L('ec.chomage') - 8.2) * .2 - (L('bu.niches') < 85 ? .05 : 0)
  vers(e, 'bu.deficit', L('bu.depenses') - L('bu.recettes') + conj, .12)
  bouger(e, 'bu.dette', (L('bu.deficit') - L('bu.dette') * (L('ec.croissance') + L('ec.inflation') * .8) / 100) / 52)
  bouger(e, 'bu.depenses', (L('bu.interets') - 79) / e.eco.pib * .02)
  vers(e, 'in.ue.depense_nette', 1.2 + (L('bu.deficit') - 4.8) * .5 + L('bu.ponctuel') * .02, .05)
  // Bruxelles et les agences
  if (e.semaine % 26 === 12) {
    const proc = L('in.ue.procedure'), hors = L('in.ue.depense_nette') > 1.7 || L('bu.deficit') > 5.4
    if (hors && L('in.ue.credit') < 34 && proc < 4) { ecrire(e, 'in.ue.procedure', proc + 1); appliquer(e, ['ec.confiance_marches -4', 'op.pop -.4'], { famille: 'economie' }); e.resume?.lignes.push({ titre: 'Bruxelles durcit la procédure', texte: 'La Commission demande des mesures nouvelles sous trois mois. Le mot « sanction » est écrit en entier.', ton: 'mauvais' }) }
    else if (!hors && proc > 0 && L('bu.deficit') < 4) { ecrire(e, 'in.ue.procedure', proc - 1); e.resume?.lignes.push({ titre: 'Bruxelles desserre la procédure', texte: 'La trajectoire est jugée crédible. L’adjectif a fait la joie du Trésor.', ton: 'bon' }) }
  }
  if (e.semaine % 26 === 9) {
    const c = L('ec.confiance_marches'), n = L('ec.notation')
    if (c < 27 && n > 11) { ecrire(e, 'ec.notation', n - 1); appliquer(e, ['ec.ecart +11', 'ec.confiance_marches -3', 'op.pop -.5'], { famille: 'economie' }); e.resume?.lignes.push({ titre: 'La note de la France est abaissée', texte: 'L’agence cite la dette, la croissance et « l’incertitude politique ». Vous êtes l’incertitude politique.', ton: 'mauvais' }) }
    else if (c > 60 && n < 20) { ecrire(e, 'ec.notation', n + 1); appliquer(e, ['ec.ecart -8', 'op.pop +.4'], { famille: 'economie' }); e.resume?.lignes.push({ titre: 'La note de la France est relevée', texte: 'Une première depuis longtemps. Bercy a relu le communiqué deux fois.', ton: 'bon' }) }
  }
  // Industrie et technique : des pentes lentes.
  bouger(e, 'id.emploi', (L('ec.croissance') - .7) * .45 + (L('so.patronat') - 5) * .008 - (L('id.dependance') - 66) * .01 + gauss(e) * .4)
  bouger(e, 'id.infra', -.035); bouger(e, 'id.energie', -.02 + (68 - L('id.energie')) * .006 + gauss(e) * .25)
  bouger(e, 'id.techno', (52 - L('id.techno')) * .004 + (L('so.ecole') - 47) * .0015); vers(e, 'id.dependance', 66 - (L('id.techno') - 52) * .5, .004)
  bouger(e, 'id.ia_emploi', .07); vers(e, 'id.agriculture', 42 - (L('en.climat') - 45) * .15 - (L('ec.petrole') - 88) * .05, .03, .5)
  // Janvier : un nouvel exercice.
  const d = dateDe(e.semaine)
  if (d.getUTCMonth() === 0 && d.getUTCDate() <= 7) {
    ecrire(e, 'bu.ponctuel', 0); ecrire(e, 'bu.gels', 6)
    if (L('bu.regime') === 2) bouger(e, 'bu.regime', -1)
    e.eco.tendance = .5
  }
}

export function societe(e: Etat): void {
  const L = (n: string) => lire(e, n)
  const conflits = e.situations.filter(s => s.tension > 60).length
  vers(e, 'op.injustice', 50 + (L('so.pauvrete') - 15) * 3 + (L('so.patronat') > 25 ? 4 : 0) + (L('ec.pouvoir_achat') < -.5 ? 3 : 0), .025, .4)
  vers(e, 'op.colere', 38 + (L('ec.inflation') - 2) * 3.2 - L('ec.pouvoir_achat') * 3 + (L('ec.chomage') - 8) * 2.2 + (L('op.injustice') - 50) * .28 + conflits * 2 + (50 - L('op.confiance')) * .12 + (L('ec.carburant') - 1.9) * 16 + (L('so.logement') - 65) * .1, .085, .9)
  vers(e, 'so.syndicats.unite', 36 + (L('op.colere') - 50) * .55 + (e.textes.some(t => t.type === 'loi' && t.etape === 'an') ? 5 : 0), .06, .8)
  vers(e, 'so.syndicats.controle', 46 + (lire(e, 'so.syndicats.relation') + 25) * .15 - (L('op.colere') - 50) * .25, .04, .5)
  for (const s of C.syndicats) vers(e, 'so.syndicats.relation:' + s.id, s.relation, .015, .5)
  vers(e, 'so.patronat', 8 + (L('ec.croissance') - .5) * 6, .015, .4)
  vers(e, 'so.mobilisation', 6 + Math.max(0, L('op.colere') - 55) * .5, .2, 1)
  // L'opinion soutient un mouvement tant qu'il dit quelque chose d'elle et ne dure pas trop.
  const vieux = Math.max(0, ...e.situations.filter(s => C.situations.find(m => m.id === s.id)!.famille === 'social').map(s => e.semaine - s.debut))
  ecrire(e, 'so.soutien_mouvement', L('so.mobilisation') < 12 ? 0 : borne(42 + (L('op.injustice') - 50) * .8 + (30 - L('op.pop')) * .7 - vieux * 2 - L('so.blocage') * .4, 5, 90))
  if (L('so.soutien_mouvement') > 55) { bouger(e, 'op.colere', .3); bouger(e, 'so.syndicats.unite', .4) }
  vers(e, 'so.blocage', 1 + Math.max(0, L('so.mobilisation') - 25) * .15, .28)
  // Services publics : usure lente, que seuls les budgets et les réformes compensent.
  bouger(e, 'so.sante', -.055 + (44 - L('so.sante')) * .004 - (L('bu.gels') - 6) * .008); bouger(e, 'so.ecole', -.03 + (47 - L('so.ecole')) * .005)
  bouger(e, 'so.deserts', .045); vers(e, 'so.logement', 68 + (L('ec.taux') - 4.4) * 3, .006)
  bouger(e, 'so.pauvrete', (L('ec.chomage') - 8) * .004 - L('ec.pouvoir_achat') * .006); bouger(e, 'so.retraites', -.03)
  vers(e, 'so.ordre', 62 - L('se.plan') * 3 - conflits * 1.4 - L('so.mobilisation') * .1, .05, .5)
  vers(e, 'so.securite', 45 + (L('so.ordre') - 60) * .35 + L('se.plan') * 1.5 - (L('se.terrorisme') - 50) * .1, .035, .4)
  // Climat : l'été est de plus en plus long.
  const ete = Math.max(0, Math.sin((e.semaine + 23) / 52 * 6.283))
  vers(e, 'en.climat', 38 + ete * 27 + e.semaine * .03, .16, 1.4)
  bouger(e, 'en.prevention', -.05 + (46 - L('en.prevention')) * .008); vers(e, 'se.terrorisme', 55, .02, .9); vers(e, 'se.cyber', 62 + e.semaine * .04, .03, .9)
  vers(e, 'se.ingerence', 45 + (e.textes.some(t => t.etape === 'an') ? 4 : 0) + (100 - L('se.renseignement')) * .05, .04, .8); bouger(e, 'se.renseignement', -.04 + (60 - L('se.renseignement')) * .01)
  bouger(e, 'se.cyber_resilience', -.03 + (45 - L('se.cyber_resilience')) * .004); vers(e, 'se.outremer', 50 + e.v['op.terr.outremer']! * .6, .02, .6)
  bouger(e, 'in.defense', (55 - L('in.defense')) * .004)
  if (L('se.ingerence') > 58) bouger(e, 'me.reseaux', 1.2)
}

export function medias(e: Etat): void {
  const L = (n: string) => lire(e, n)
  const nbMedias = C.medias.length
  vers(e, 'me.couverture', (L('op.pop') - 34) * 1.1 + (L('me.credibilite') - 50) * .5 + e.v['pm.reseau:medias']! * .15 - e.situations.filter(s => s.tension > 65).length * 5 - e.causes.affaires! * .1 * (nbMedias ? 1 : 0), .13, 2)
  vers(e, 'me.credibilite', 49 + (e.v['pm.reputation:probite']! - 50) * .3, .05, .4)
  bouger(e, 'me.exposition', -L('me.exposition') * .13)
  vers(e, 'me.fuites', 34 + (52 - L('ex.solidarite')) * .4 + (50 - lire(e, 'ex.min.loyaute')) * .25, .08, 1)
  vers(e, 'me.reseaux', 46 + (L('op.colere') - 50) * .4, .2, 2)
  for (const t of THEMES) {
    vers(e, 'me.agenda:' + t, C.themes[t]!.poids * .85, .14)
    // Ce dont on parle finit par compter.
    vers(e, 'op.priorite:' + t, C.themes[t]!.poids * .6 + e.v['me.agenda:' + t]! * .4, .06)
  }
}

export function monde(e: Etat): void {
  for (const p of C.pays) { const n = 'in.pays.relation:' + p.id; ecrire(e, n, e.v[n]! + (p.relation - e.v[n]!) * .012 + gauss(e) * .7); ecrire(e, 'in.pays.dependance:' + p.id, e.v['in.pays.dependance:' + p.id]! + (p.dependance + (lire(e, 'id.dependance') - 66) * .3 - e.v['in.pays.dependance:' + p.id]!) * .02) }
  const allies = C.pays.filter(p => p.ue).reduce((s, p) => s + e.v['in.pays.relation:' + p.id]! * e.v['in.pays.dependance:' + p.id]!, 0) / C.pays.filter(p => p.ue).reduce((s, p) => s + e.v['in.pays.dependance:' + p.id]!, 0)
  vers(e, 'in.ue.credit', 40 + (allies - 42) * .3 - (lire(e, 'bu.deficit') - 5) * 5 - lire(e, 'in.ue.procedure') * 1, .025, .5)
}

export function executif(e: Etat): void {
  const L = (n: string) => lire(e, n), pop = L('op.pop')
  vers(e, 'ex.pop_president', 24 + (pop - 30) * .15 + L('op.ralliement') * .3, .03, .5)
  // Un Premier ministre trop populaire agace, un impopulaire inquiète.
  vers(e, 'ex.president', 34 - Math.max(0, pop - L('ex.pop_president') - 14) * 1.1 - Math.max(0, 22 - pop) * 1.4 + (L('ex.solidarite') - 50) * .2, .035, .7)
  const loy = lire(e, 'ex.min.loyaute')
  vers(e, 'ex.solidarite', 47 + (pop - 30) * .45 + (loy - 50) * .25 + e.v['pa.gr.relation:conservateurs']! * .1 + L('ex.capital') * .06, .05, .7)
  vers(e, 'ex.capital', 38 + (pop - 30) * .8 + (L('ex.president') - 30) * .1, .045, .6)
  vers(e, 'ex.administration', 58 - (L('bu.gels') - 6) * 1.2 - (L('bu.regime') > 0 ? 5 : 0) + (e.v['pm.reseau:administration']! - 20) * .08, .035, .4)
  for (const p of C.postes) {
    const a = e.v['ex.min.ambition:' + p.id]!
    ecrire(e, 'ex.min.loyaute:' + p.id, e.v['ex.min.loyaute:' + p.id]! + (52 + (pop - 30) * .5 - (a - 50) * .3 - e.v['ex.min.loyaute:' + p.id]!) * .02 + gauss(e) * .5)
    if (a > 70 && chance(e, .025)) bouger(e, 'me.fuites', 5)
  }
  const pd = pop < 17 || L('ex.president') < -5 ? .16 : e.v['bu.regime']! > 0 ? .1 : .03
  vers(e, 'ex.p_dissolution', pd + Math.max(0, 5 - L('ex.president')) * .004, .08)
  vers(e, 'pa.p_censure', .06, .15)
}

export function opinion(e: Etat): void {
  const L = (n: string) => lire(e, n)
  bouger(e, 'op.usure', .075 * reglage(e).usure * (1 - L('op.usure') / 24))
  ecrire(e, 'op.ralliement', L('op.ralliement') * .86)
  const eco = L('ec.pouvoir_achat') * 2.4 + (L('ec.croissance') - .5) * 1.5 - (L('ec.chomage') - 8.2) * 2 - (L('ec.inflation') - 2.4) * 1.4 - (L('ec.carburant') - 1.92) * 6
  const services = (L('so.sante') - 44) * .1 + (L('so.ecole') - 47) * .08 + (L('so.securite') - 45) * .1 - (L('so.deserts') - 42) * .06
  const parole = L('me.couverture') * .05 + (L('op.confiance') - 27) * .1 + (e.v['pm.reputation:ecoute']! - 50) * .05 + (e.v['pm.reputation:probite']! - 50) * .05 + (e.v['pm.reputation:competence']! - 50) * .08
  const terr = (e.v['op.terr.metropoles']! * .4 + e.v['op.terr.periurbain']! * .5 + e.v['op.terr.outremer']! * .04) * .22
  for (const c of CATEGORIES) {
    const K = C.categories[c]!, n = 'op.cat.' + c
    const cible = e.ancres[c]! - L('op.usure') + eco * K.eco + services * K.services + parole + terr - (L('op.colere') - 50) * .09 - (L('op.injustice') - 55) * .06 * (c === 'cadres' || c === 'independants' ? .3 : 1.2)
    ecrire(e, n, e.v[n]! + (cible - e.v[n]!) * .075 + gauss(e) * .35)
  }
  const avant = L('op.pop')
  recalculerPop(e)
  // La dérive de la semaine est imputée à ses vraies causes, pour le récit final.
  const derive = L('op.pop') - avant
  e.causes.economie = (e.causes.economie ?? 0) + Math.min(0, eco) * .012
  if (derive < 0) e.causes.usure = (e.causes.usure ?? 0) + derive * .35
  vers(e, 'op.confiance', 27 + (L('me.credibilite') - 50) * .16 + (e.v['pm.reputation:probite']! - 50) * .1, .03, .25)
  for (const t of ['metropoles', 'periurbain', 'outremer']) vers(e, 'op.terr.' + t, { metropoles: 3, periurbain: -4 - (L('ec.carburant') - 1.92) * 8, outremer: -8 + (L('se.outremer') - 50) * .1 }[t]!, .03, .15)
}
// L'opinion de fond, sans l'élan d'union qui suit un drame : c'est elle qui juge les actes.
export const fondPop = (e: Etat): number => CATEGORIES.reduce((s, c) => s + e.v['op.cat.' + c]! * poidsCat[c]!, 0)
export function recalculerPop(e: Etat): void { ecrire(e, 'op.pop', fondPop(e) + lire(e, 'op.ralliement') * .6) }

export function premierMinistre(e: Etat): void {
  const L = (n: string) => lire(e, n)
  const libre = L('pm.temps') / 4.35
  bouger(e, 'pm.fatigue', 2.6 - libre * 1.35 - (e.pm.forces.includes('autorite') ? 1.6 : 0) + (L('pm.sante') < 60 ? 1 : 0) - L('pm.fatigue') * .045)
  bouger(e, 'pm.sante', L('pm.fatigue') > 72 ? -1.7 : L('pm.fatigue') > 55 ? -.3 : .35)
  for (const t in C.traits) { const n = 'pm.reputation:' + t; ecrire(e, n, e.v[n]! + (50 - e.v[n]!) * .022) }
  for (const m in C.milieux) { const n = 'pm.reseau:' + m; ecrire(e, n, e.v[n]! + (22 - e.v[n]!) * .012) }
  for (const c of C.conseillers) bouger(e, 'mm.conseillers:' + c.id, .05)
}
