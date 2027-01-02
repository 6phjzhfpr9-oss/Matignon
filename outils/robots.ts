// Des joueurs automatiques. Ils ne voient que ce que voit un joueur : notes du cabinet, avis, pointages. Jamais ce qui est caché.
import { C } from '../moteur/contenu.ts'
import type { NiveauId } from '../moteur/contenu.ts'
import { choix, chance, hasard, entier } from '../moteur/alea.ts'
import type { Source } from '../moteur/alea.ts'
import { lire } from '../moteur/etat.ts'
import type { Etat, Situation } from '../moteur/etat.ts'
import { agir, avancer, faireCampagne, nouvellePartie, temps, GESTES_CAMPAGNE } from '../moteur/partie.ts'
import { argentAction, coutAction, modele, noteCabinet, porte, pronostics, visible } from '../moteur/dossiers.ts'
import { estRange } from '../moteur/partie.ts'
import type { ActionDossier } from '../moteur/contenu.ts'
import { aDecider, demandesOuvertes, moyens, seuilCensure } from '../moteur/parlement.ts'
import { compter } from '../moteur/budget.ts'

export type Style = 'hasard' | 'absent' | 'prudent' | 'autoritaire' | 'depensier' | 'tacticien'
export const STYLES: Style[] = ['hasard', 'absent', 'prudent', 'autoritaire', 'depensier', 'tacticien']
// Ce qu'un joueur préfère : ce que conseille le cabinet, ce qui a des chances d'aboutir, et sa propre pente.
function note(e: Etat, s: Situation, x: ActionDossier, st: Style): number {
  const conseils = noteCabinet(e, s), i = conseils.findIndex(n => n.vers === x.id), l = pronostics(e, s, x), espoir = l.length ? l.reduce((a, p) => a + p.niveau, 0) / l.length / 4 : .55
  let n = espoir + (i >= 0 ? 1.4 - i * .3 : 0) - coutAction(s, x) * .08
  if (st === 'autoritaire') n += x.art === 'autorite' ? 1.5 : 0
  if (st === 'depensier') n += argentAction(s, x) > 0 || x.art === 'argent' ? 1.2 : 0
  if (st === 'prudent') n -= x.risque ? .15 : 0
  return n
}
export function robotMois(e: Etat, st: Style, S: Source): void {
  if (e.courrier) agir(e, { type: 'courrier', geste: Object.keys(C.courriers.find(c => c.id === e.courrier!.id)!.gestes)[0]! })
  if (e.campagne) { for (const g of GESTES_CAMPAGNE) if (st !== 'absent') faireCampagne(e, g.id) }
  // Budget
  if (e.textes.some(t => t.type === 'plf' && t.etape === 'arbitrage') && !e.copie) {
    const pose = (volet: 'recettes' | 'secu' | 'missions', id: string, valeur: number) => agir(e, { type: 'budget', volet, id, valeur })
    if (st === 'hasard') { for (const r of C.recettes) pose('recettes', r.id, choix(S, r.crans)); for (const r of C.secu) pose('secu', r.id, choix(S, r.crans)); for (const m in C.missions) pose('missions', m, entier(S, -2, 2) * C.missions[m]!.montant * .02) }
    else if (st === 'autoritaire') { pose('secu', 'indexation', 1); pose('secu', 'franchises', 1); pose('recettes', 'niches', 1); for (const m in C.missions) if (m !== 'defense' && m !== 'securites') pose('missions', m, -C.missions[m]!.montant * .04) }
    else if (st === 'depensier') { pose('secu', 'hopital', 1); pose('recettes', 'patrimoine', 1) }
    else if (st !== 'absent') { pose('recettes', 'entreprises', 1); pose('recettes', 'niches', 1); pose('recettes', 'patrimoine', 1); pose('secu', 'franchises', 1); pose('secu', 'indexation', st === 'prudent' ? 0 : 1); for (const m of ['territoires', 'ecologie', 'travail', 'recherche', 'solidarite']) pose('missions', m, -C.missions[m]!.montant * .03) }
    // Les joueurs soigneux écoutent leurs ministres, puis valident la copie ; les autres laissent partir le brouillon.
    if (st === 'tacticien') for (const p of C.postes) if (!e.entretiens[p.id]?.accord) agir(e, { type: 'entretien', poste: p.id, quoi: p.id === 'economie' ? 'accorder' : 'effort' })
    if (st !== 'absent' && st !== 'depensier') agir(e, { type: 'valider_budget' })
  }
  // Concessions et textes
  for (const t of e.textes.filter(t => t.type !== 'loi' && (t.etape === 'an' || t.etape === 'final')))
    if (st === 'tacticien' || st === 'prudent') { const l = demandesOuvertes(e, t).sort((a, b) => (b.valeur.ptp ?? 0) + (b.valeur.tl ?? 0) - (a.valeur.ptp ?? 0) - (a.valeur.tl ?? 0)); if (l[0] && (l[0].valeur.ptp ?? 0) > 12 && t.demandes.length < 2 && t.echeance - e.semaine <= 5) agir(e, { type: 'demande', texte: t.id, id: l[0].id }) }
    else if (st === 'hasard' && chance(S, .12)) { const l = demandesOuvertes(e, t); if (l.length) agir(e, { type: 'demande', texte: t.id, id: choix(S, l).id }) }
  if (st === 'tacticien') for (const p of e.promesses.filter(p => p.etat === 'ouverte' && p.echeance - e.semaine < 6 && !p.demande)) agir(e, { type: 'promesse', id: p.id, tenir: true })
  if ((st === 'tacticien' || st === 'prudent') && e.semaine % 52 > 6 && e.semaine % 52 < 15) for (const [ref, sujet] of [['chef:ptp', 0], ['chef:tl', 0]] as const) if (!e.pactes.some(p => p.ref === ref && p.jusqua > e.semaine + 2)) agir(e, { type: 'appel', ref, appel: { verbe: 'promettre', sujet, demande: 'abstention', ton: 'franc' } })
  // Dossiers, du plus tendu au moins tendu
  for (let i = 0; i < 24 && e.mode === 'mois' && st !== 'absent'; i++) {
    const l = [...e.situations].filter(s => !estRange(e, s) && libres(e, s).length).sort((a, b) => b.tension * b.k - a.tension * a.k)
    const s = st === 'hasard' ? (l.length ? choix(S, l) : undefined) : l[0]
    if (!s || (st === 'hasard' && chance(S, .1)) || !jouer(e, s, st, S)) break
  }
  if (e.mode !== 'mois') return
  if (st !== 'absent') {
    const I: Record<Style, string[]> = { hasard: C.initiatives.initiatives.map(i => i.id), absent: [], prudent: ['repos', 'prevention', 'elus', 'conference', 'seminaire', 'syndicats'], autoritaire: ['allocution', 'vigipirate', 'gel', 'entretien', 'repos'], depensier: ['cheque', 'ristourne', 'deplacement', 'degel', 'repos'], tacticien: ['repos', 'elus', 'entretien', 'deplacement', 'syndicats', 'bruxelles', 'conference', 'president', 'seminaire', 'prevention'] }
    for (let j = 0; j < 6; j++) {
      if (e.mode !== 'mois' || temps(e) < 1) break
      let id = choix(S, I[st]); if (lire(e, 'pm.fatigue') > 50 && st !== 'hasard') id = 'repos'
      const i = C.initiatives.initiatives.find(x => x.id === id)!
      if (st !== 'hasard' && (e.usages['ini:' + id] ?? []).some(w => w > e.semaine - (id === 'repos' ? 1 : 9))) continue
      const pri = Object.keys(C.themes).sort((a, b) => e.v['op.priorite:' + b]! - e.v['op.priorite:' + a]!)
      agir(e, { type: 'initiative', id, cible: i.cible === 'theme' ? (st === 'hasard' ? choix(S, Object.keys(C.themes)) : pri[0]) : i.cible === 'territoire' ? choix(S, C.lieux).id : i.cible === 'groupe' ? choix(S, ['conservateurs', 'tl', 'cap']) : i.cible === 'pays' ? choix(S, C.pays).id : undefined })
    }
    if (chance(S, st === 'hasard' ? .2 : st === 'autoritaire' ? .2 : .1) && e.mode === 'mois') { const r = choix(S, C.reformes.reformes); agir(e, { type: 'reforme', reforme: { id: r.id, orientation: choix(S, r.orientations).id, portee: st === 'prudent' ? 'prudente' : choix(S, C.reformes.portees).id, voie: st === 'autoritaire' ? 'urgence' : st === 'hasard' ? choix(S, C.reformes.voies).id : 'negociation' } }) }
  }
  for (const t of aDecider(e)) {
    const l = moyens(e, t).map(m => m.id)
    const m = st === 'hasard' ? choix(S, l) : st === 'autoritaire' || st === 'depensier' ? '493' : st === 'absent' ? 'vote' : t.type === 'loi' ? 'vote' : t.etape === 'an' ? (st === 'prudent' ? 'delai' : 'vote') : ptpCalme(e) ? '493' : 'vote'
    if (e.mode === 'mois') agir(e, { type: 'texte', texte: t.id, moyen: l.includes(m) ? m : 'vote' })
  }
}
const ptpCalme = (e: Etat) => e.pactes.some(p => p.ref === 'chef:ptp') || e.v['pa.gr.relation:ptp']! > -14
const libres = (e: Etat, s: Situation) => modele(s).actions.filter(x => visible(e, s, x) && porte(e, s, x).id === 'libre' && coutAction(s, x) <= temps(e))
function jouer(e: Etat, s: Situation, st: Style, S: Source): boolean {
  const l = libres(e, s); if (!l.length) return false
  const x = st === 'hasard' ? choix(S, l) : l.map(x => [note(e, s, x, st) + hasard(S) * .25, x] as const).sort((a, b) => b[0] - a[0])[0]![1]
  return !agir(e, { type: 'dossier', no: s.no, act: x.id }).refus
}
export function robotCrise(e: Etat, st: Style, S: Source): void {
  for (let i = 0; i < 3 && e.mode === 'crise' && st !== 'absent'; i++) { const s = e.situations.find(s => s.no === e.crise!.no)!; if (!jouer(e, s, st, S)) break }
}
export function robotVeille(e: Etat, st: Style, S: Source): void {
  if (st === 'absent') return
  const m = e.motion!
  agir(e, { type: 'discours', id: st === 'autoritaire' ? 'offensif' : st === 'hasard' ? choix(S, ['responsabilite', 'offensif', 'humble']) : 'responsabilite' })
  if (st === 'tacticien' && m.texte && m.pointage.total > seuilCensure(e) - 14) { const t = e.textes.find(t => t.id === m.texte)!; const d = demandesOuvertes(e, t).sort((a, b) => (b.valeur.ptp ?? 0) - (a.valeur.ptp ?? 0))[0]; if (d) agir(e, { type: 'demande', texte: t.id, id: d.id }) }
  for (let i = 0; i < 4 && e.motion && e.motion.appels > 0; i++) {
    const h = m.pointage.hesitants.filter(d => !e.motion!.joues.includes('dep:' + d)); if (!h.length) break
    agir(e, { type: 'appel', ref: 'dep:' + choix(S, h.slice(0, 4)), appel: { verbe: st === 'autoritaire' ? 'menacer' : choix(S, ['promettre', 'agir']), sujet: st === 'hasard' ? entier(S, 0, 2) : chance(S, .6) ? 0 : 1, demande: 'abstention', ton: choix(S, C.conversation.tons).id } })
  }
}
export function partieRobot(graine: number, st: Style, max = 188, chaque?: (e: Etat) => void, niveau: NiveauId = 'complet'): Etat {
  const S: Source = { alea: graine * 7919 + 13 }, pris = new Set<string>(), min: Record<string, string> = {}
  for (const p of [...C.postes].sort((a, b) => C.ministrables.filter(m => m.postes.includes(a.id)).length - C.ministrables.filter(m => m.postes.includes(b.id)).length)) { const l = C.ministrables.filter(m => m.postes.includes(p.id) && !pris.has(m.id)); const m = st === 'tacticien' ? l.sort((a, b) => b.competence + b.loyaute - b.dossier * 25 - a.competence - a.loyaute + a.dossier * 25)[0]! : choix(S, l); min[p.id] = m.id; pris.add(m.id) }
  const e = nouvellePartie({ graine, niveau, ministres: min, pm: { prenom: 'Camille', nom: 'Aubrey', genre: graine % 2 ? 'f' : 'm', parcours: choix(S, C.creation.parcours).id, parti: choix(S, C.creation.partis).id, forces: ['negociation', 'technique'], faiblesse: choix(S, C.creation.faiblesses).id } })
  for (let i = 0; i < 4000 && e.mode !== 'fin' && e.semaine < max; i++) {
    if (e.mode === 'mois') { robotMois(e, st, S); if (e.mode === 'mois') { chaque?.(e); avancer(e); continue } }
    if ((e.mode as string) === 'crise') { robotCrise(e, st, S); if ((e.mode as string) === 'crise') avancer(e) }
    else if ((e.mode as string) === 'veille') { robotVeille(e, st, S); avancer(e) }
    else if ((e.mode as string) === 'vote') avancer(e)
  }
  return e
}
export { compter }
