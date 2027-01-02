// Les repères du joueur : où en est chaque dossier, quoi faire ensuite, quelle marge il reste.
// Tout se déduit de l'état. Rien ici ne le modifie.
import { C, MINISTRABLES } from './contenu.ts'
import { dateFr, lire } from './etat.ts'
import type { Etat, Situation, Texte } from './etat.ts'
import { memeBudget, phaseBudget } from './budget.ts'
import { actionsDe, debutMois, gestesDuMois, GESTES_MAX, porte, quandFr, visible } from './dossiers.ts'
import { aDecider, enNegociation, estimer, seuilCensure, vents, voixMotion } from './parlement.ts'
import { estRange, temps } from './partie.ts'
import { maj, typo } from './texte.ts'

// ——— Statuts ———
export type StatutId = 'a_traiter' | 'en_cours' | 'en_attente' | 'termine'
export const STATUTS: Record<StatutId, string> = { a_traiter: 'À traiter', en_cours: 'En cours', en_attente: 'En attente', termine: 'Terminé' }
export interface Statut { id: StatutId; nom: string; phrase: string }
const statut = (id: StatutId, phrase: string): Statut => ({ id, nom: STATUTS[id], phrase: typo(phrase) })
export function statutDossier(e: Etat, s: Situation): Statut {
  if (!e.situations.includes(s) && !e.situations.some(x => x.no === s.no)) return statut('termine', 'Le dossier est refermé.')
  if (s.crise && e.crise) return e.crise.temps >= 1 ? statut('en_cours', `Jour ${e.crise.jour} sur ${e.crise.max}. La cellule attend vos décisions.`) : statut('en_attente', 'La journée est finie. Passez au lendemain.')
  const att = [...s.attente].sort((a, b) => a.j - b.j)[0], reponse = att ? `Réponse attendue ${quandFr(e, s, att.j)}.` : ''
  if (estRange(e, s)) return statut('en_attente', 'Mis de côté jusqu’au mois prochain.')
  if (!s.lu) return statut('a_traiter', s.fil.length ? 'Du nouveau, pas encore lu.' : 'Note non lue.')
  if (gestesDuMois(e, s) >= GESTES_MAX) return statut('en_attente', reponse || 'Trois démarches ce mois-ci. La suite le mois prochain.')
  const libres = actionsDe(s).filter(x => !x.id.startsWith('sonder:') && visible(e, s, x) && porte(e, s, x).id === 'libre').length
  if (!libres) return statut('en_attente', reponse || 'Rien d’utile à tenter pour l’instant. Attendez du nouveau.')
  if (temps(e) < .5) return statut('en_attente', reponse || 'Votre mois est plein.')
  if (att) return statut('en_cours', reponse + ' D’autres démarches sont possibles.')
  return statut('a_traiter', s.mois.some(j => j >= debutMois(e)) ? 'Le dossier attend votre prochaine décision.' : 'Aucune démarche ce mois-ci.')
}
export function statutTexte(e: Etat, t: Texte): Statut {
  if (t.etape === 'fait') return statut('termine', 'Adopté.')
  if (t.etape === 'rejete') return statut('termine', 'Rejeté.')
  if (aDecider(e).includes(t)) return statut('a_traiter', 'Le vote est imminent. À vous de décider.')
  if (t.etape === 'arbitrage') { const b = statutBudget(e); return b.id === 'en_attente' ? statut('en_attente', `Copie validée. Dépôt vers le ${dateFr(t.echeance, 0, false, false)}.`) : b }
  if (enNegociation(e, t)) { const v = vents(estimer(e, t)).vent, quand = `Vote vers le ${dateFr(t.echeance, 0, false, false)}.`
    if (v !== 'passe' && t.revu !== e.semaine && temps(e) >= .5) return statut('a_traiter', `${v === 'juste' ? 'Le texte se joue à quelques voix.' : 'Il manque des voix.'} ${quand}`)
    if (v !== 'passe') return statut('en_cours', `${v === 'juste' ? 'Encore à quelques voix près.' : 'Il manque encore des voix.'} ${quand}`)
    return statut('en_attente', `Le texte passerait. ${quand}`) }
  return statut('en_attente', t.etape === 'senat' ? 'Au Sénat. Rien à faire pour le moment.' : `Vote vers le ${dateFr(t.echeance, 0, false, false)}. Vous pouvez encore négocier.`)
}
// Le budget : une copie validée est en attente ; un brouillon qui a changé est à traiter.
export function statutBudget(e: Etat): Statut {
  const change = !memeBudget(e.budget, e.brouillon), t = e.textes.find(t => t.type !== 'loi' && t.etape === 'arbitrage'), prep = !!t
  if (prep && !e.copie) return statut(change ? 'en_cours' : 'a_traiter', change ? `Copie commencée, pas encore validée. Dépôt vers le ${dateFr(t!.echeance, 0, false, false)}.` : `Aucune copie validée. Dépôt vers le ${dateFr(t!.echeance, 0, false, false)}.`)
  if (change) return statut('en_cours', 'Vous avez changé la copie sans la valider.')
  if (e.copie) return statut('en_attente', `Copie n° ${e.copie.no} validée. Elle reste modifiable.`)
  return statut('en_attente', phaseBudget(e, 'missions') === 'suivante' ? "Rien ne presse. Vous pouvez préparer l'année suivante." : 'Le budget est au Parlement.')
}

// ——— Et maintenant ———
export interface Tache { titre: string; sous: string; vers: string; arg?: string | number; statut: StatutId; urgent?: boolean; bouton: string }
const urgence = (s: Situation) => s.tension + s.k * 14 + (s.lu ? 0 : 30)
export const parUrgence = (e: Etat): Situation[] => [...e.situations].sort((a, b) => urgence(b) - urgence(a))
// Les tâches du mois, dans l'ordre où il est raisonnable de les prendre.
export function taches(e: Etat): Tache[] {
  const l: Tache[] = [], b = statutBudget(e), t0 = e.textes.find(t => t.type !== 'loi' && t.etape === 'arbitrage'), presse = !!t0 && t0.echeance - e.semaine <= 5
  if (e.crise) { const s = e.situations.find(s => s.no === e.crise!.no); if (s) l.push({ titre: s.titre, sous: statutDossier(e, s).phrase, vers: 'crise', statut: 'en_cours', urgent: true, bouton: 'Revenir à la cellule de crise' }) }
  if (!e.crise) for (const c of e.clos) if (!c.lu && c.fin >= e.semaine - 5) l.push({ titre: c.titre, sous: c.nom ? c.nom + '. Le bilan est prêt.' : 'Le bilan est prêt.', vers: 'bilan', arg: c.no, statut: 'a_traiter', urgent: c.crise, bouton: 'Lire le bilan' })
  for (const t of aDecider(e)) l.push({ titre: t.nom, sous: 'Le vote est imminent. Décidez, sinon il part aux voix sans vous.', vers: 'parlement', arg: t.id, statut: 'a_traiter', urgent: true, bouton: 'Décider du vote' })
  if (e.campagne) l.push({ titre: 'Campagne législative', sous: `Vote dans ${e.campagne.semaines} ${e.campagne.semaines > 1 ? 'semaines' : 'semaine'}.`, vers: 'agir', statut: temps(e) >= 1.5 ? 'a_traiter' : 'en_attente', urgent: true, bouton: 'Faire campagne' })
  for (const p of e.promesses) if (p.etat === 'ouverte' && p.echeance <= e.semaine + 5) l.push({ titre: 'Une promesse arrive à terme', sous: maj(p.texte) + '.', vers: 'carnet', statut: temps(e) >= .5 ? 'a_traiter' : 'en_attente', urgent: p.echeance <= e.semaine + 4, bouton: 'Tenir ou renoncer' })
  const budget: Tache = { titre: t0 ? t0.nom.replace(/ de l'État| de la Sécurité sociale/, '') : 'Votre copie du budget', sous: b.phrase, vers: 'budget', statut: b.id === 'en_cours' ? 'a_traiter' : b.id, urgent: presse && b.id !== 'en_attente', bouton: e.copie || b.id === 'en_cours' ? 'Valider la copie du budget' : 'Préparer le budget' }
  if ((t0 || b.id === 'en_cours') && presse && b.id !== 'en_attente') l.push(budget)
  for (const t of e.textes) if (enNegociation(e, t) && !aDecider(e).includes(t)) { const x = statutTexte(e, t); if (x.id === 'a_traiter') l.push({ titre: t.nom, sous: x.phrase, vers: 'parlement', arg: t.id, statut: 'a_traiter', urgent: t.echeance - e.semaine <= 5, bouton: 'Négocier le texte' }) }
  for (const s of parUrgence(e)) if (!(e.crise && s.no === e.crise.no)) { const x = statutDossier(e, s); l.push({ titre: s.titre, sous: x.phrase, vers: 'dossier', arg: s.no, statut: x.id, urgent: (!s.lu && s.k > 1) || s.tension > 70, bouton: s.lu ? 'Ouvrir ce dossier' : 'Lire la note' }) }
  if ((t0 || b.id === 'en_cours') && !l.includes(budget)) l.push(budget)
  if (e.courrier) l.push({ titre: 'Courrier du jour', sous: maj(e.courrier.de) + '.', vers: 'courrier', statut: 'a_traiter', bouton: 'Ouvrir le courrier' })
  const ordre: StatutId[] = ['a_traiter', 'en_cours', 'en_attente', 'termine']
  return l.map((t, i) => ({ t, i })).sort((x, y) => ordre.indexOf(x.t.statut) - ordre.indexOf(y.t.statut) || +!!y.t.urgent - +!!x.t.urgent || x.i - y.i).map(x => ({ ...x.t, titre: typo(x.t.titre), sous: typo(x.t.sous) }))
}
// La suite proposée. « ici » : l'écran ouvert, qu'on ne propose pas à nouveau.
export function suivante(e: Etat, ici?: { vers: string; arg?: string | number }): Tache | null {
  return taches(e).find(t => t.statut === 'a_traiter' && !(ici && t.vers === ici.vers && String(t.arg ?? '') === String(ici.arg ?? ''))) ?? null
}

// ——— Marge de manœuvre ———
export type MargeId = 'gouvernement' | 'president' | 'elus' | 'parlement' | 'budget'
export interface Marge { id: MargeId; nom: string; niveau: 0 | 1 | 2 | 3 | 4; mot: string; phrase: string; vers: string }
const MOTS = ['nulle', 'étroite', 'moyenne', 'bonne', 'large']
const palier = (x: number, l: [number, number, number, number]): Marge['niveau'] => l.filter(s => x >= s).length as Marge['niveau']
// Ce que l'État peut encore financer cette année sans que les prêteurs s'en mêlent, en milliards.
export function reserve(e: Etat): number {
  return 6 - lire(e, 'bu.ponctuel') * .55 - lire(e, 'bu.promesses') * .5 + (lire(e, 'bu.gels') - 6) * .7 - (lire(e, 'bu.deficit') - 5.4) * 2.4 + (lire(e, 'ec.confiance_marches') - 38) * .07 - (lire(e, 'bu.regime') > 0 ? 2.5 : 0)
}
export type Finance = 'oui' | 'juste' | 'non'
export const financable = (e: Etat, md: number): Finance => { const r = reserve(e); return r <= .05 || md > r ? 'non' : md > r * .45 ? 'juste' : 'oui' }
export function marges(e: Etat): Marge[] {
  const loy = C.postes.map(p => ({ p, x: e.v['ex.min.loyaute:' + p.id]! })).sort((a, b) => a.x - b.x), moyenne = loy.reduce((s, y) => s + y.x, 0) / loy.length, faible = loy[0]!
  const min = MINISTRABLES.get(e.ministres[faible.p.id]!)!, gouv = moyenne * .5 + lire(e, 'ex.solidarite') * .5 - (faible.x < 25 ? 6 : 0)
  const pr = lire(e, 'ex.president'), socle = C.deputes.filter(d => C.groupes[d.groupe]!.bloc === 'socle')
  const elus = e.v['pm.reseau:elus']! * .55 + socle.reduce((s, d) => s + e.v['pa.dep.loyaute:' + d.id]!, 0) / socle.length * .45
  const seuil = seuilCensure(e), marge = seuil - Math.max(voixMotion(e, 'gauche'), voixMotion(e, 'patriote')), bud = e.textes.find(t => t.type === 'plf' && !['fait', 'rejete'].includes(t.etape)), margeBud = bud ? seuil - voixMotion(e, 'gauche', bud.id) : 99
  const nPa = palier(marge, [1, 12, 28, 60]), nBud = palier(margeBud, [1, 12, 28, 60]), r = reserve(e)
  const ligne = (id: MargeId, nom: string, niveau: Marge['niveau'], phrase: string, vers: string): Marge => ({ id, nom, niveau, mot: MOTS[niveau]!, phrase: typo(phrase), vers })
  const ng = palier(gouv, [28, 44, 56, 68]), np = palier(pr, [-25, 5, 35, 62]), ne = palier(elus, [22, 36, 48, 62]), nf = palier(r, [.05, 1.8, 6.5, 10]), npa = Math.min(nPa, bud ? nBud + 1 : 4) as Marge['niveau']
  return [
    ligne('gouvernement', 'Gouvernement', ng, faible.x < 32 ? `${min.nom} peut partir.` : ng >= 3 ? 'Vos ministres vous suivent.' : ng === 2 ? 'Vos ministres tiennent, avec des réserves.' : 'Vos ministres se couvrent.', 'equipe'),
    ligne('president', 'Président', np, ['Il cherche votre successeur.', 'Il prend ses distances.', "Il vous laisse faire, et regarde.", 'Il vous soutient.', 'Il vous défend en public.'][np]!, 'telephone'),
    ligne('elus', 'Élus', ne, ['Maires et députés ne répondent plus.', 'Maires et députés de votre camp grognent.', 'Maires et députés de votre camp attendent.', 'Maires et députés de votre camp relaient.', 'Maires et députés de votre camp vous portent.'][ne]!, 'telephone'),
    ligne('parlement', 'Parlement', npa, nPa === 0 ? 'Une censure passerait aujourd’hui.' : bud && nBud === 0 ? 'Un 49.3 sur le budget vous ferait tomber.' : nPa === 1 ? 'La censure est à quelques voix.' : bud && nBud === 1 ? 'Le budget se joue à quelques voix.' : nPa === 2 ? 'La censure échouerait, sans éclat.' : 'La censure est loin.', 'parlement'),
    ligne('budget', 'Argent', nf, ['Non : tout euro neuf manquera ailleurs.', 'De petits gestes seulement.', 'Un ou deux milliards, pas plus.', 'Quelques milliards sont possibles.', 'Vous pouvez financer.'][nf]!, 'budget'),
  ]
}
