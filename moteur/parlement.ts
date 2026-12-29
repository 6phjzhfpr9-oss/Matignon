// L'Assemblée : positions des groupes, votes, 49.3, motions, navette.
import { chance, empreinte, entre, gauss, hasard, pondere } from './alea.ts'
import { C, DEMANDES, GROUPES, REFORMES } from './contenu.ts'
import type { AxesPolitiques, Demande } from './contenu.ts'
import { borne, bouger, dateDe, ecrire, lire, reglage, semaineDe } from './etat.ts'
import type { Etat, Motion, Pointage, ResultatMotion, Scrutin, Texte } from './etat.ts'
import { appliquer, chocCategorie } from './effets.ts'
import { avisHautConseil, budgetNeutre, compter, copierBudget, presenter, promulguer } from './budget.ts'
import { noter, titreDePresse } from './situations.ts'
import { dire, maj, nombre } from './texte.ts'

const logi = (x: number) => 1 / (1 + Math.exp(-x))
export const produit = (a: AxesPolitiques, b: AxesPolitiques) => { let s = 0; for (const k in a) s += (a[k as 'eco'] ?? 0) * (b[k as 'eco'] ?? 0); return s }
export const sieges = (e: Etat, g: string) => e.v['pa.sieges:' + g]!
export const pourvus = (e: Etat) => GROUPES.reduce((s, g) => s + sieges(e, g), 0)
export const seuilCensure = (e: Etat) => Math.floor(pourvus(e) / 2) + 1
export const ouverte = (e: Etat) => { const d = dateDe(e.semaine), m = d.getUTCMonth(); return m >= 9 || m <= 5 || (m === 6 && d.getUTCDate() < 14) }
const deputesDe = (g: string) => C.deputes.filter(d => d.groupe === g)

export const axesTexte = (e: Etat, t: Texte): AxesPolitiques => {
  if (t.type === 'loi') { const o = orientation(t), p = C.reformes.portees.find(x => x.id === t.reforme!.portee)!; return Object.fromEntries(Object.entries(o.axes).map(([k, x]) => [k, x! * p.axes])) }
  return compter(e, e.budget, [], t.type).axes
}
export const orientation = (t: Texte) => REFORMES.get(t.reforme!.id)!.orientations.find(o => o.id === t.reforme!.orientation)!
export const pacte = (e: Etat, ref: string) => e.pactes.filter(p => p.ref === ref && p.jusqua >= e.semaine).reduce((s, p) => s + p.force, 0)

// Soutien d'un groupe à un texte : au-dessus de 6 il vote pour, au-dessous de −6 contre.
export function soutien(e: Etat, g: string, t: Texte): number {
  const G = C.groupes[g]!, base = { gouvernement: 46, soutien: 22, libre: -9, opposition: -40 }[G.statut]!
  let x = base + e.v['pa.gr.relation:' + g]! * .42 + produit(axesTexte(e, t), G.axes) * 34 + t.bonus * (G.statut === 'opposition' ? .8 : 1)
  for (const d of t.demandes) x += DEMANDES.get(d)!.valeur[g] ?? 0
  if (t.type === 'loi') { x += (orientation(t).groupes?.[g] ?? 0) + 7; if (G.statut === 'opposition' && !G.pivot) x -= 6 } else if (G.statut === 'opposition') x -= 8
  if (t.cmp) x += G.bloc === 'socle' ? 6 : -3
  x += pacte(e, 'chef:' + g) * .45 + (lire(e, 'op.pop') - 30) * (G.statut === 'opposition' ? .3 : .5)
  return x + e.v['pa.gr.consigne:' + g]! * 12
}
export function voter(e: Etat, t: Texte, simule = false): Scrutin {
  const gr: Scrutin['groupes'] = {}
  let pour = 0, contre = 0, abstention = 0
  for (const g of GROUPES) {
    const n = sieges(e, g), s = soutien(e, g, t) + (simule ? 0 : gauss(e) * 4), coh = e.v['pa.gr.cohesion:' + g]! / 100
    const pp = logi((s - 6) / 4.5), pc = logi((-s - 6) / 4.5), pa = Math.max(0, 1 - pp - pc), maxi = Math.max(pp, pc, pa)
    // La cohésion pousse le groupe vers sa consigne ; le reste se disperse.
    const f = (p: number) => coh * (p === maxi ? 1 : 0) + (1 - coh) * p
    let a = f(pp), b = f(pc), c = f(pa); const tot = a + b + c, absent = .035
    a /= tot; b /= tot; c /= tot
    const P = Math.round(n * a * (1 - absent)), K = Math.round(n * b * (1 - absent)), A = Math.max(0, Math.round(n * (1 - absent)) - P - K)
    gr[g] = [P, K, A]; pour += P; contre += K; abstention += A
  }
  return { pour, contre, abstention, groupes: gr, adopte: pour > contre }
}

// Envie de censurer d'un groupe. Positive : il vote la motion.
export function envie(e: Etat, g: string, m: Pick<Motion, 'camp' | 'texte' | 'discours'>): number {
  const G = C.groupes[g]!
  if (m.camp === 'patriote' && G.bloc === 'gauche') return -90
  let x = G.principe - reglage(e).clemence - e.v['pa.gr.relation:' + g]! * .45 + (22 - lire(e, 'op.pop')) * .9 + (lire(e, 'op.colere') - 50) * .35 + e.v['pa.gr.interet_elections:' + g]! * .22
  const t = m.texte ? e.textes.find(t => t.id === m.texte) : undefined
  if (t) {
    x -= produit(axesTexte(e, t), G.axes) * 22
    for (const d of t.demandes) x -= DEMANDES.get(d)!.valeur[g] ?? 0
    if (t.type === 'loi') x -= (orientation(t).groupes?.[g] ?? 0) * .6
    if (G.pivot || G.statut === 'opposition') x += Math.min(12, 4 * (e.usages['493'] ?? []).filter(w => w > e.semaine - 20).length)
  } else x -= G.pivot ? 36 - Math.max(0, lire(e, 'op.colere') - 58) * .9 : G.statut === 'opposition' ? 4 : 0
  if (G.statut !== 'opposition') x -= (lire(e, 'ex.solidarite') - 50) * .35
  if (G.bloc === 'patriote' && m.camp === 'gauche') x -= 6
  const a = e.v['pa.gr.consigne:' + g]!
  x -= a * 10 + pacte(e, 'chef:' + g)
  // Plus l'élection présidentielle approche, moins l'on se fait de cadeaux.
  x += e.semaine * (G.statut === 'opposition' ? .075 : G.bloc === 'socle' && g !== e.pm.parti ? .035 : 0)
  const D = m.discours
  if (D === 'responsabilite') x -= G.pivot ? 5 : 1
  else if (D === 'offensif') x += G.bloc === 'socle' ? -7 : 4
  else if (D === 'humble') x -= G.bloc === 'gauche' || G.bloc === 'centre' ? 3 : -1
  return x
}
export function envieDepute(e: Etat, id: string, m: Pick<Motion, 'camp' | 'texte' | 'discours'>, sup?: Record<string, number>): number {
  const d = C.deputes.find(x => x.id === id)!, base = sup?.[d.groupe] ?? envie(e, d.groupe, m)
  const libre = 1 - e.v['pa.gr.cohesion:' + d.groupe]! / 100
  // Une circonscription fragile n'aime pas l'idée d'une dissolution.
  return base * (1 - libre * .35) - (e.v['pa.dep.loyaute:' + id]! - 50) * (.45 + libre) - (e.v['pa.dep.circo:' + id]! - 50) * .12 - pacte(e, 'dep:' + id)
}
function partGroupe(e: Etat, g: string, x: number): number {
  // Consigne nette : le groupe suit. Près de l'équilibre, il se déchire, et tout se joue là.
  const libre = Math.min(.62, (1 - e.v['pa.gr.cohesion:' + g]! / 100) * (1 + 2 * Math.exp(-((x / 9) ** 2))))
  return x >= 0 ? 1 - libre * logi(-(x - 9) / 9) * .9 : libre * .75 * logi((x + 16) / 9)
}
export function scruterMotion(e: Etat, m: Motion): ResultatMotion {
  const groupes: Record<string, number> = {}, deputes: Record<string, boolean> = {}
  let voix = 0
  for (const g of GROUPES) {
    const x = envie(e, g, m) + gauss(e) * 3.2, nommes = deputesDe(g), autres = Math.max(0, sieges(e, g) - nommes.length)
    let n = Math.round(borne(autres * partGroupe(e, g, x) * (.985 + hasard(e) * .015) + gauss(e) * .5, 0, autres))
    for (const d of nommes) { const oui = envieDepute(e, d.id, m, { [g]: x }) + gauss(e) * 4 > 0; deputes[d.id] = oui; if (oui) n++ }
    n = Math.min(n, sieges(e, g)); groupes[g] = n; voix += n
  }
  const seuil = seuilCensure(e)
  return { voix, seuil, groupes, deputes, tombe: voix >= seuil }
}
// Le pointage : ce que votre conseillère croit savoir. Elle se trompe surtout sur ceux qui ne répondent pas.
export function pointer(e: Etat, m: Motion): Pointage {
  const fiab = e.v['mm.conseillers:parlement']! / 100, groupes: Record<string, number> = {}, deputes: Pointage['deputes'] = {}
  let total = 0, flou = 0
  const doutes: [string, number][] = []
  for (const g of GROUPES) {
    const x = envie(e, g, m), nommes = deputesDe(g), autres = Math.max(0, sieges(e, g) - nommes.length)
    let n = Math.round(borne(autres * partGroupe(e, g, x + gauss(e) * 9 * (1 - fiab)), 0, autres))
    flou += autres * (1 - e.v['pa.gr.cohesion:' + g]! / 100) * (Math.abs(x) < 14 ? .8 : .12)
    for (const d of nommes) {
      const y = envieDepute(e, d.id, m, { [g]: x }), vu = y + gauss(e) * 12 * (1.2 - fiab)
      deputes[d.id] = Math.abs(vu) < 13 ? 'hesite' : vu > 0 ? 'pour' : 'contre'
      if (vu > 0) n++
      doutes.push([d.id, Math.abs(y) + entre(e, 0, 7)])
    }
    groupes[g] = n; total += n
  }
  doutes.sort((a, b) => a[1] - b[1])
  const hesitants = doutes.slice(0, 9).map(x => x[0])
  for (const h of hesitants) deputes[h] = 'hesite'
  return { total, marge: Math.max(3, Math.round(3 + flou)), groupes, hesitants, deputes }
}

// Déposer une motion : 58 signatures, puis quarante-huit heures. Le jeu saute à la veille du vote.
export function deposer(e: Etat, camp: Motion['camp'], motif: string, texte?: string): void {
  const auteur = camp === 'patriote' ? 'ap' : 'riposte'
  const m: Motion = { camp, auteur, motif, texte, appels: 4, discours: '', pointage: { total: 0, marge: 0, groupes: {}, hesitants: [], deputes: {} }, joues: [] }
  m.pointage = pointer(e, m)
  e.motion = m; e.mode = 'veille'
  if (!texte) { e.motionsCamp[camp] = (e.motionsCamp[camp] ?? 0) + 1; bouger(e, 'pa.motions_restantes', -1) }
  ecrire(e, 'pa.p_censure', borne(logi((m.pointage.total - seuilCensure(e)) / 9), 0, 1))
}
export function voteMotion(e: Etat): ResultatMotion {
  const m = e.motion!, r = scruterMotion(e, m)
  m.resultat = r; e.mode = 'vote'
  const marge = r.seuil - r.voix, P = C.presse.vote[r.tombe ? 'tombe' : marge < 16 ? 'juste' : 'large']!
  titreDePresse(e, dire(e, P.titres, { mots: { voix: r.voix, seuil: r.seuil, marge } }), dire(e, P.chapo, { mots: { voix: r.voix, seuil: r.seuil, marge } }), 'hemicycle', 20)
  noter(e, { type: 'motion', titre: r.tombe ? 'Motion adoptée' : 'Motion rejetée', texte: `${m.motif} : ${r.voix} voix sur ${r.seuil} nécessaires.`, poids: r.tombe ? 12 : 5, famille: 'politique' })
  return r
}
// Après une motion rejetée : le texte est adopté, les alliances se paient.
export function apresMotion(e: Etat): void {
  const m = e.motion!, r = m.resultat!
  appliquer(e, r.seuil - r.voix > 30 ? ['ex.capital +5', 'op.pop +.4', 'ec.confiance_marches +2'] : ['ex.capital +1', 'op.colere +1', 'ec.confiance_marches +.5'], { famille: 'politique' })
  bouger(e, 'pa.gr.relation:ptp', r.groupes.ptp! > sieges(e, 'ptp') / 2 ? -2 : 1)
  for (const p of e.pactes) if (p.ref.startsWith('dep:') && r.deputes[p.ref.slice(4)] === true) { bouger(e, 'pa.dep.loyaute:' + p.ref.slice(4), -10); e.rancunes.push({ ref: p.ref, texte: 'a voté la censure après vous avoir donné sa parole', poids: -2, semaine: e.semaine }) }
  const t = m.texte ? e.textes.find(t => t.id === m.texte) : undefined
  e.motion = null; e.mode = 'semaine'
  if (t) passerEtape(e, t, true)
}

// ——— Navette ———
export const calendrier = (annee: number) => ({ plf: semaineDe(annee, 10, 3), plfss: semaineDe(annee, 10, 10), anS: semaineDe(annee, 10, 31), anP: semaineDe(annee, 11, 14), finS: semaineDe(annee, 11, 28), finP: semaineDe(annee, 12, 18) })
export const texte = (e: Etat, id: string) => e.textes.find(t => t.id === id)
export function ouvrirAutomne(e: Etat, annee: number): void {
  const c = calendrier(annee)
  // Une copie validée pour cette année-là est reprise telle quelle ; sinon la feuille est blanche.
  if (e.copie?.annee !== annee + 1) { e.budget = budgetNeutre(); e.brouillon = budgetNeutre(); e.copie = null }
  e.entretiens = {}
  e.textes = e.textes.filter(t => t.type === 'loi' && t.etape !== 'fait' && t.etape !== 'rejete')
  e.textes.push({ id: 'plf' + annee, type: 'plf', nom: `Budget de l'État pour ${annee + 1}`, etape: 'arbitrage', echeance: c.plf, depot: c.plf, demandes: [], bonus: 0, annee: annee + 1 })
  e.textes.push({ id: 'plfss' + annee, type: 'plfss', nom: `Budget de la Sécurité sociale pour ${annee + 1}`, etape: 'arbitrage', echeance: c.plfss, depot: c.plfss, demandes: [], bonus: 0, annee: annee + 1 })
}
export const aDecider = (e: Etat): Texte[] => e.textes.filter(t => (t.etape === 'an' || t.etape === 'final') && t.echeance <= e.semaine)
export const moyens = (e: Etat, t: Texte): { id: string; nom: string; note: string }[] => {
  const l = [{ id: 'vote', nom: 'Laisser voter', note: 'Chacun prend ses responsabilités. Vous aussi.' }]
  if (t.type !== 'loi' || lire(e, 'pa.joker493') > 0) l.push({ id: '493', nom: 'Engager la responsabilité du gouvernement (49.3)', note: t.type === 'loi' ? "Un seul texte par session, hors budget. Le texte passe, sauf si une motion est adoptée." : 'Le texte passe sans vote, sauf si une motion est adoptée.' })
  if (t.type !== 'loi' && t.etape === 'an') l.push({ id: 'delai', nom: 'Laisser courir le délai', note: "Sans vote dans les temps, le Sénat reçoit votre version. L'Assemblée n'oubliera pas." })
  if (t.type === 'plf' && t.etape === 'final' && !t.relance) l.push({ id: 'ordonnance', nom: 'Mettre en œuvre par ordonnance', note: "Permis après soixante-dix jours sans décision. Personne ne l'a jamais fait." })
  if (t.type === 'loi') l.push({ id: 'retirer', nom: 'Retirer le texte', note: 'Mieux vaut parfois ne pas perdre que perdre.' })
  return l
}
export interface Decision { retour: string; scrutin?: Scrutin }
export function decider(e: Etat, t: Texte, moyen: string): Decision {
  const f = { famille: t.type === 'loi' ? 'reformes' : 'budget' }
  if (moyen === '493') {
    ;(e.usages['493'] ??= []).push(e.semaine)
    if (t.type === 'loi') ecrire(e, 'pa.joker493', 0)
    appliquer(e, ['ex.capital -6', 'op.colere +2.2', 'op.pop -.8', 'op.confiance -1', 'pa.obstruction -4', 'pa.gr.relation:tl -3', 'pa.gr.relation:ptp -4', 'pa.gr.relation:ecolos -3', 'pa.gr.relation:front -3', 'pa.gr.relation:riposte -2'], f)
    const P = C.presse.budget.force!
    titreDePresse(e, dire(e, P.titres, { mots: {} }), dire(e, [P.chapo], { mots: { heure: '16 h 52' } }), 'hemicycle', 12)
    deposer(e, 'gauche', `49.3 sur « ${t.nom} »`, t.id)
    return { retour: '' }
  }
  if (moyen === 'delai') { appliquer(e, ['pa.gr.relation -3', 'ex.capital -2', 'op.confiance -.6'], f); passerEtape(e, t, true, true); return { retour: "Le délai constitutionnel est passé. Le texte part au Sénat dans votre version, avec les amendements que vous avez choisis." } }
  if (moyen === 'ordonnance') {
    appliquer(e, ['ex.capital -14', 'op.pop -2.4', 'op.confiance -4', 'op.colere +5', 'pa.gr.relation -16', 'ex.president -5', 'ec.confiance_marches +3'], f)
    noter(e, { type: 'budget', titre: 'Budget par ordonnance', texte: t.nom, poids: 7, famille: 'budget' })
    passerEtape(e, t, true)
    deposer(e, 'gauche', 'Budget mis en œuvre par ordonnance')
    return { retour: '' }
  }
  if (moyen === 'retirer') { appliquer(e, ['ex.capital -5', 'op.pop -.5', 'pm.reputation:fermete -4'], f); t.etape = 'rejete'; noter(e, { type: 'reforme', titre: `${t.nom} : texte retiré`, texte: '', poids: 3, famille: 'reformes' }); return { retour: 'Le texte est retiré. Le communiqué parle de « concertation approfondie ».' } }
  const s = voter(e, t)
  e.resume?.scrutins.push({ nom: t.nom, scrutin: s })
  passerEtape(e, t, s.adopte)
  if (t.type === 'loi') {
    const P = C.presse.reforme[s.adopte ? 'adoptee' : 'rejetee']!, mots = { mots: { reforme: REFORMES.get(t.reforme!.id)!.nom, pour: s.pour, contre: s.contre } }
    titreDePresse(e, dire(e, P.titres, mots), dire(e, [P.chapo], mots), 'hemicycle', 9)
  }
  return { retour: s.adopte ? `Le texte est adopté par ${s.pour} voix contre ${s.contre}.` : `Le texte est rejeté par ${s.contre} voix contre ${s.pour}.`, scrutin: s }
}
function passerEtape(e: Etat, t: Texte, ok: boolean, delai = false): void {
  const f = { famille: t.type === 'loi' ? 'reformes' : 'budget' }
  if (t.type === 'loi') {
    t.etape = ok ? 'fait' : 'rejete'
    appliquer(e, ok ? ['ex.capital +5', 'pm.reputation:competence +2', 'ex.solidarite +2'] : ['ex.capital -8', 'op.pop -.8', 'ex.solidarite -4', 'pm.reputation:competence -2'], f)
    if (ok) entrerEnVigueur(e, t)
    noter(e, { type: 'reforme', titre: `${t.nom} : ${ok ? 'adoptée' : 'rejetée'}`, texte: '', poids: ok ? 6 : 5, famille: 'reformes' })
    return
  }
  const c = calendrier(t.annee - 1)
  if (t.etape === 'an') {
    if (!delai) appliquer(e, ok ? ['ex.capital +3', 'ec.confiance_marches +1.5'] : ['ex.capital -3', 'op.pop -.5', 'ec.confiance_marches -1.5'], f)
    t.etape = 'senat'; t.echeance = t.type === 'plf' ? c.finP - 2 : c.finS - 2
    return
  }
  // Lecture définitive
  if (ok) {
    t.etape = 'fait'; promulguer(e, t)
    appliquer(e, ['ex.capital +8', 'op.pop +.8', 'ec.confiance_marches +4', 'ex.solidarite +4', 'in.ue.credit +3', 'pm.reputation:competence +2'], f)
    const P = C.presse.budget.adopte!
    if (t.type === 'plf') titreDePresse(e, dire(e, P.titres, { mots: {} }), P.chapo, 'hemicycle', 14)
    noter(e, { type: 'budget', titre: `${t.nom} : adopté`, texte: '', poids: 8, famille: 'budget' })
    if (t.type === 'plf') e.eco.tendance = .5
  } else if (!t.relance) {
    t.relance = true; t.etape = 'final'; t.echeance = t.type === 'plf' ? semaineDe(t.annee, 2, 6) : semaineDe(t.annee, 1, 23); t.bonus += 6
    if (t.type === 'plf') ecrire(e, 'bu.regime', 1)
    appliquer(e, ['ex.capital -8', 'op.pop -1.2', 'ec.confiance_marches -6', 'ec.ecart +9', 'ex.solidarite -4', 'in.ue.credit -5', 'op.confiance -1.5', 'ex.administration -2'], f)
    const P = C.presse.budget.rejete!
    titreDePresse(e, dire(e, P.titres, { mots: {} }), P.chapo, 'hemicycle', 15)
    noter(e, { type: 'budget', titre: `${t.nom} : rejeté`, texte: 'Une loi spéciale assure la continuité.', poids: 7, famille: 'budget' })
  } else {
    t.etape = 'rejete'
    ecrire(e, 'bu.regime', t.type === 'plf' ? 2 : lire(e, 'bu.regime'))
    appliquer(e, ['ex.capital -10', 'op.pop -1.8', 'ec.confiance_marches -8', 'ec.ecart +14', 'in.ue.credit -7', 'op.confiance -2', 'ex.administration -4'], f)
    bouger(e, 'bu.depenses', e.eco.tendance * .5)
    noter(e, { type: 'budget', titre: `${t.nom} : abandonné`, texte: "Le pays vivra toute l'année sous la loi spéciale.", poids: 9, famille: 'budget' })
  }
}
function entrerEnVigueur(e: Etat, t: Texte): void {
  const o = orientation(t), p = C.reformes.portees.find(x => x.id === t.reforme!.portee)!, v = C.reformes.voies.find(x => x.id === t.reforme!.voie)!, k = p.force * v.effet
  for (const c in o.cat) chocCategorie(e, c, o.cat[c]! * k * .6, 'reformes')
  bouger(e, 'so.patronat', (o.patronat ?? 0) * k * .5)
  bouger(e, 'bu.depenses', o.cout * k / e.eco.pib * 100)
  // Une loi met des mois à se sentir : la moitié tout de suite, l'autre après les décrets.
  appliquer(e, o.durable.map(d => `${d}*k dans 3..8`), { famille: 'reformes', k: k * .5 })
  appliquer(e, o.durable.map(d => `${d}*k dans 18..34`), { famille: 'reformes', k: k * .6 })
}
export interface ReformeDemandee { id: string; orientation: string; portee: string; voie: string }
export function lancerReforme(e: Etat, r: ReformeDemandee): string {
  const R = REFORMES.get(r.id)!, o = R.orientations.find(x => x.id === r.orientation)!, p = C.reformes.portees.find(x => x.id === r.portee)!, v = C.reformes.voies.find(x => x.id === r.voie)!
  const t: Texte = { id: 'loi' + ++e.compteur, type: 'loi', nom: `${R.nom} : ${o.nom}`, etape: 'an', echeance: e.semaine + v.semaines, depot: e.semaine, demandes: [], bonus: v.bonus ?? 0, annee: 0, reforme: { ...r } }
  const f = { famille: 'reformes' }
  for (const c in o.cat) chocCategorie(e, c, o.cat[c]! * p.force * v.effet * .5, 'reformes')
  appliquer(e, [`op.colere + ${(o.colere * p.force * v.colere * .55).toFixed(2)}`, `so.syndicats.unite + ${(Math.max(0, o.colere) * p.force * v.colere * .5).toFixed(2)}`, `me.agenda:${R.theme} + ${8 * p.attention}`, `op.priorite:${R.theme} + ${3 * p.attention}`, `ex.capital - ${3 * p.force}`, 'pm.reputation:audace +2.5'], f)
  bouger(e, 'so.patronat', (o.patronat ?? 0) * p.force * .5)
  if (r.voie === 'negociation') appliquer(e, ['so.syndicats.relation:concorde +5', 'so.syndicats.relation:force_libre +2', 'pm.reputation:ecoute +3'], f)
  if (r.voie === 'ordonnance') appliquer(e, ['pa.gr.relation -3', 'pm.reputation:ecoute -3', 'pm.reputation:fermete +3'], f)
  if (o.colere * p.force * v.colere > 8 && chance(e, .65)) e.prevues.push({ id: 'mouvement_national', semaine: e.semaine + 2, k: o.colere * p.force * v.colere > 14 ? 3 : 2 })
  const P = C.presse.reforme.annonce!, mots = { mots: { reforme: R.nom, portee: p.nom, voie: v.phrase } }
  titreDePresse(e, dire(e, P.titres, mots), dire(e, [P.chapo], mots), 'hemicycle', 7)
  noter(e, { type: 'reforme', titre: `${t.nom} : annonce`, texte: '', poids: 3, famille: 'reformes' })
  e.repos['reforme:' + r.id] = e.semaine
  if (!v.vote) { t.etape = 'fait'; entrerEnVigueur(e, t); e.textes.push(t); return `Les décrets sont signés. ${maj(o.nom)} : le texte entre en vigueur, sans passer par l'Assemblée. On vous le fait remarquer.` }
  e.textes.push(t)
  return `Le texte est annoncé : ${o.nom}, version ${p.nom}, ${v.phrase}. Il viendra devant l'Assemblée dans ${v.semaines} semaines environ.`
}
export const retenir = (e: Etat, t: Texte, d: Demande): void => {
  t.demandes.push(d.id)
  for (const g in d.valeur) bouger(e, 'pa.gr.relation:' + g, d.valeur[g]! * .16)
  for (const c in d.cat) chocCategorie(e, c, d.cat[c]! * .3, 'budget')
  bouger(e, 'so.patronat', (d.patronat ?? 0) * .4); bouger(e, 'ex.capital', -1.5)
  if (d.cout > 1) bouger(e, 'ec.confiance_marches', -d.cout * .6)
  for (const p of e.promesses) if (p.etat === 'ouverte' && p.demande === d.id) { p.etat = 'tenue'; bouger(e, 'bu.promesses', -p.cout); appliquer(e, ['me.credibilite +2', 'pm.reputation:probite +2'], { famille: 'promesses' }); if (p.ref) e.pactes.push({ ref: p.ref, jusqua: e.semaine + 16, objet: 'abstention', force: 14 }) }
}
export function demandesOuvertes(e: Etat, t: Texte): Demande[] { return t.type === 'loi' || t.etape === 'fait' || t.etape === 'rejete' ? [] : C.demandes.filter(d => d.texte === t.type && !t.demandes.includes(d.id)) }

// Ce qui se passe au Parlement pendant la semaine, après vos décisions.
export function semaineParlement(e: Etat): void {
  for (const t of [...e.textes]) {
    if (t.etape === 'arbitrage' && t.echeance <= e.semaine) {
      // Sans copie validée, le brouillon part tel quel.
      if (!e.copie) { const b = copierBudget(e.brouillon); if (t.type === 'plf') { e.budget.recettes = b.recettes; e.budget.missions = b.missions } else e.budget.secu = b.secu; e.resume?.lignes.push({ titre: t.nom, texte: 'Le texte est déposé. Personne n’avait validé la copie : le brouillon est parti tel quel.', ton: 'neutre' }) }
      else e.resume?.lignes.push({ titre: t.nom, texte: 'Votre copie validée est déposée au Parlement. Vous pouvez encore la changer, par amendement.', ton: 'neutre' })
      presenter(e, t)
      t.etape = 'an'; const k = calendrier(t.annee - 1); t.echeance = t.type === 'plf' ? k.anP : k.anS
      if (t.type === 'plf') { const P = C.presse.budget.depot!, tout = compter(e, e.budget, e.textes); titreDePresse(e, dire(e, P.titres, { mots: { effort: nombre(Math.max(0, tout.effortMd), 0) } }), dire(e, [P.chapo], { mots: { deficit: nombre(tout.deficit, 1), avis: avisHautConseil(e, tout) } }), 'hemicycle', 11) }
    } else if (t.etape === 'senat' && t.echeance <= e.semaine) {
      bouger(e, 'pa.senat', (e.v['pa.gr.relation:conservateurs']! + e.v['pa.gr.relation:humanistes']!) * .03)
      t.cmp = chance(e, borne(.42 + lire(e, 'pa.senat') / 160 + e.v['pa.gr.relation:conservateurs']! / 260, .1, .85))
      const k = calendrier(t.annee - 1); t.etape = 'final'; t.echeance = t.type === 'plf' ? k.finP : k.finS
      e.resume?.lignes.push({ titre: t.nom, texte: t.cmp ? 'Députés et sénateurs se sont entendus en commission mixte. Le texte revient une dernière fois devant l’Assemblée.' : 'La commission mixte a échoué. L’Assemblée aura le dernier mot.', ton: t.cmp ? 'bon' : 'neutre' })
    }
  }
  for (const g of GROUPES) { ecrire(e, 'pa.gr.consigne:' + g, e.v['pa.gr.consigne:' + g]! * .7); const n = 'pa.gr.relation:' + g; ecrire(e, n, e.v[n]! + (C.groupes[g]!.relation - e.v[n]!) * .012 + gauss(e) * .5); ecrire(e, 'pa.gr.interet_elections:' + g, e.v['pa.gr.interet_elections:' + g]! * .97 + .03 * (C.groupes[g]!.elections + (C.groupes[g]!.bloc === 'socle' ? (lire(e, 'op.pop') - 33) * 1.2 : (30 - lire(e, 'op.pop')) * .8))) }
  for (const g of GROUPES) if (C.groupes[g]!.bloc === 'socle') ecrire(e, 'pa.gr.cohesion:' + g, e.v['pa.gr.cohesion:' + g]! + (C.groupes[g]!.cohesion + (lire(e, 'ex.solidarite') - 50) * .25 - e.v['pa.gr.cohesion:' + g]!) * .05)
  for (const d of C.deputes) { const n = 'pa.dep.loyaute:' + d.id; ecrire(e, n, e.v[n]! + (50 - e.v[n]!) * .02 + e.v['pa.gr.relation:' + d.groupe]! * .008); ecrire(e, 'pa.dep.circo:' + d.id, e.v['pa.dep.circo:' + d.id]! + gauss(e) * .6) }
  ecrire(e, 'pa.obstruction', lire(e, 'pa.obstruction') + (42 + (lire(e, 'op.colere') - 50) * .4 + (e.textes.some(t => t.etape === 'an') ? 12 : 0) - lire(e, 'pa.obstruction')) * .1)
  if (chance(e, .008) && lire(e, 'pa.vacants') < 9) { const g = pondere(e, GROUPES, g => sieges(e, g))!; bouger(e, 'pa.sieges:' + g, -1); bouger(e, 'pa.vacants', 1) }
  else if (chance(e, .02) && lire(e, 'pa.vacants') > 0) { const g = pondere(e, GROUPES.filter(g => g !== 'ni'), g => sieges(e, g) * (C.groupes[g]!.bloc === 'socle' ? lire(e, 'op.pop') / 40 : 1))!; bouger(e, 'pa.sieges:' + g, 1); bouger(e, 'pa.vacants', -1); e.resume?.lignes.push({ titre: 'Élection partielle', texte: `${C.groupes[g]!.nom} gagne un siège.`, ton: C.groupes[g]!.bloc === 'socle' ? 'bon' : 'neutre' }) }
  e.pactes = e.pactes.filter(p => p.jusqua >= e.semaine)
}

// Les voix qu'une motion réunirait aujourd'hui, sans le hasard du scrutin.
export function voixMotion(e: Etat, camp: Motion['camp'], texte?: string): number {
  const m = { camp, discours: '', texte }
  return GROUPES.reduce((s, g) => s + sieges(e, g) * partGroupe(e, g, envie(e, g, m)), 0)
}
// Une motion spontanée : rare tant qu'elle n'a aucune chance, probable quand elle en a.
export function motionSpontanee(e: Etat): boolean {
  if (!ouverte(e) || e.mode !== 'semaine' || e.motion || lire(e, 'pa.motions_restantes') <= 0 || e.semaine < 5) return false
  if ((e.usages.motion ?? []).some(w => w > e.semaine - 6)) return false
  let mieux: { camp: Motion['camp']; voix: number } | null = null
  for (const camp of ['gauche', 'patriote'] as const) {
    if ((e.motionsCamp[camp] ?? 0) >= 2) continue
    const voix = voixMotion(e, camp)
    if (!mieux || voix > mieux.voix) mieux = { camp, voix }
  }
  if (!mieux) return false
  const seuil = seuilCensure(e), p = mieux.voix > seuil - 12 ? .5 : mieux.voix > seuil - 45 ? .11 : .025
  if (!chance(e, p * (e.situations.some(s => s.tension > 70) ? 1.4 : .8))) return false
  ;(e.usages.motion ??= []).push(e.semaine)
  const s = [...e.situations].sort((a, b) => b.tension - a.tension)[0]
  deposer(e, mieux.camp, s ? s.titre : 'Politique générale du gouvernement')
  return true
}
export function nouvelleSession(e: Etat): void { ecrire(e, 'pa.joker493', 1); ecrire(e, 'pa.motions_restantes', 3); e.motionsCamp = {} }

// Ce que votre conseillère parlementaire annonce avant un vote : une fourchette, parfois fausse.
export interface Estimation { pour: [number, number]; contre: [number, number]; motion: [number, number]; seuil: number; groupes: Record<string, 'pour' | 'contre' | 'partage'> }
export function estimer(e: Etat, t: Texte): Estimation {
  const fiab = e.v['mm.conseillers:parlement']! / 100, copie: Etat = { ...e, alea: empreinte(t.id + e.semaine + t.demandes.join()) | 0 }
  const s = voter(copie, t, true), flou = Math.round(8 + 26 * (1.1 - fiab)), autour = (x: number): [number, number] => { const c = Math.round(x + gauss(copie) * flou * .45); return [Math.max(0, c - flou), Math.min(577, c + flou)] }
  const m: Motion = { camp: 'gauche', auteur: 'riposte', motif: '', texte: t.id, appels: 0, discours: '', joues: [], pointage: { total: 0, marge: 0, groupes: {}, hesitants: [], deputes: {} } }
  copie.usages = { ...e.usages, 493: [...(e.usages['493'] ?? []), e.semaine] }
  const p = pointer(copie, m)
  return { pour: autour(s.pour), contre: autour(s.contre), motion: [p.total - p.marge, p.total + p.marge], seuil: seuilCensure(e), groupes: Object.fromEntries(GROUPES.map(g => { const [a, b] = s.groupes[g]!; return [g, a > sieges(e, g) * .6 ? 'pour' : b > sieges(e, g) * .6 ? 'contre' : 'partage'] })) }
}

// ——— Négocier un texte financier avant le vote ———
export type Vent = 'passe' | 'juste' | 'tombe'
export interface Negociation { vote: Vent; censure: Vent; vent: Vent; x: Estimation; demandes: { d: Demande; gain: number }[]; chefs: string[] }
export const enNegociation = (e: Etat, t: Texte): boolean => t.type !== 'loi' && (t.etape === 'an' || t.etape === 'final') && t.echeance - e.semaine <= 4
// Le texte passe s'il a une majorité, ou si la censure échoue. La conseillère compte ; elle se trompe parfois.
export function vents(x: Estimation): Pick<Negociation, 'vote' | 'censure' | 'vent'> {
  const censure: Vent = x.motion[1] < x.seuil ? 'passe' : x.motion[0] >= x.seuil ? 'tombe' : 'juste', vote: Vent = x.pour[0] > x.contre[1] ? 'passe' : x.pour[1] < x.contre[0] ? 'tombe' : 'juste'
  return { censure, vote, vent: [censure, vote].includes('passe') ? 'passe' : [censure, vote].includes('juste') ? 'juste' : 'tombe' }
}
const milieu = (x: Estimation): number => (x.motion[0] + x.motion[1]) / 2
// Chaque concession est essayée sur une copie de la partie : on classe selon les voix retirées à la censure.
export function negociation(e: Etat, t: Texte): Negociation {
  const x = estimer(e, t), motion: Motion = { camp: 'gauche', auteur: 'riposte', motif: '', texte: t.id, appels: 0, discours: '', joues: [], pointage: { total: 0, marge: 0, groupes: {}, hesitants: [], deputes: {} } }
  const compte = (id?: string): number => { const c = structuredClone(e), u = c.textes.find(y => y.id === t.id)!; if (id) retenir(c, u, C.demandes.find(d => d.id === id)!); c.alea = empreinte(t.id + e.semaine) | 0; c.usages = { ...c.usages, 493: [...(c.usages['493'] ?? []), e.semaine] }; return pointer(c, motion).total }
  const base = compte(), demandes = demandesOuvertes(e, t).map(d => ({ d, gain: base - compte(d.id) })).filter(y => y.gain > 0).sort((a, b) => b.gain - a.gain || a.d.cout - b.d.cout)
  const chefs = GROUPES.filter(g => C.groupes[g]!.chef && C.groupes[g]!.bloc !== 'socle' && !e.pactes.some(p => p.ref === 'chef:' + g && p.jusqua > t.echeance)).map(g => ({ g, y: envie(e, g, motion) })).filter(z => z.y > -12 && z.y < 45).sort((a, b) => a.y - b.y).slice(0, 3).map(z => z.g)
  return { ...vents(x), x, demandes, chefs }
}
export const voixCensure = (e: Etat, t: Texte): number => Math.round(milieu(estimer(e, t)))
