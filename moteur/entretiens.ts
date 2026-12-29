// L'entretien budgétaire avec un ministre : ce qu'il demande, ce qu'il répond, ce qu'il pense de la copie.
// Les chiffres et les décisions sont ici, calculés par le code. L'IA, quand elle est active, ne fait que parler.
import { chance, empreinte } from './alea.ts'
import { C, MINISTRABLES, POSTES, VARS } from './contenu.ts'
import type { Caractere, EtatService } from './contenu.ts'
import { borne, bouger, lire, reglage } from './etat.ts'
import type { ArbitrageBudget, Entretien, Etat } from './etat.ts'
import { compter, textesOuverts } from './budget.ts'
import { interlocuteur } from './conversation.ts'
import { dire, nombre, rediger, typo } from './texte.ts'

export const missionsDe = (poste: string): string[] => Object.keys(C.missions).filter(m => C.missions[m]!.poste === poste)
// Au niveau doux, seules les grandes lignes se discutent. Les autres suivent les prix.
export const missionsVues = (e: Etat, poste: string): string[] => missionsDe(poste).filter(m => reglage(e).budget === 'tout' || C.dotations.missions[m]!.essentiel || !!e.brouillon.missions[m])
// L'état du service, comparé à ce qu'il était à votre arrivée : c'est ce qui dit ce qui manque.
const INVERSE = new Set(['so.pauvrete', 'so.logement'])
export function etatService(e: Etat, mission: string): EtatService {
  const v = C.missions[mission]!.service; if (!v) return 'moyen'
  const d = (lire(e, v) - VARS.get(v)!.valeur) * (INVERSE.has(v) ? -1 : 1) * (v === 'so.pauvrete' ? 8 : 1)
  return d < -4 ? 'bas' : d > 5 ? 'haut' : 'moyen'
}
export const pasMission = (id: string) => { const m = C.missions[id]!.montant; return m > 45 ? .5 : m > 15 ? .3 : m > 8 ? .2 : .1 }
export const limiteMission = (id: string) => C.missions[id]!.montant * .12
const arrondi = (id: string, x: number) => { const p = pasMission(id); return Math.round(borne(Math.max(p, Math.round(x / p) * p), 0, limiteMission(id)) * 10) / 10 }
export interface DemandeMinistre { missions: { id: string; montant: number }[]; total: number; phare: string | null }
export function demandeDe(e: Etat, poste: string): DemandeMinistre {
  const avide = .8 + e.v['ex.min.ambition:' + poste]! / 250
  const missions = missionsDe(poste).filter(id => C.dotations.missions[id]!.appetit >= .5 && (reglage(e).budget === 'tout' || C.dotations.missions[id]!.essentiel)).map(id => ({ id, montant: arrondi(id, C.missions[id]!.montant * C.dotations.missions[id]!.appetit / 100 * { bas: 1.5, moyen: 1, haut: .6 }[etatService(e, id)] * avide) }))
  const poids = (id: string) => C.dotations.missions[id]!.appetit * { bas: 2, moyen: 1, haut: .5 }[etatService(e, id)]
  return { missions, total: Math.round(missions.reduce((s, m) => s + m.montant, 0) * 10) / 10, phare: [...missions].sort((a, b) => poids(b.id) - poids(a.id))[0]?.id ?? null }
}
// Le ministre de l'Économie, lui, demande un effort.
export const effortVoulu = (e: Etat) => Math.round(borne(12 + (lire(e, 'bu.deficit') - 3.5) * 4, 10, 30))
const milliards = (x: number) => (x < 1 ? `${nombre(Math.round(x * 100) * 10)} millions d'euros` : `${nombre(x, x % 1 ? 1 : 0)} ${x >= 2 ? 'milliards' : 'milliard'} d'euros`)

export const entretienDe = (e: Etat, poste: string): Entretien => e.entretiens[poste] ?? { semaine: -1, accord: '', effet: 0, copie: 0 }
export const caractereDe = (e: Etat, poste: string): Caractere => interlocuteur(e, 'min:' + poste).caractere
export function motsEntretien(e: Etat, poste: string): Record<string, string> {
  if (poste === 'economie') { const E = C.entretiens.economie, montant = milliards(effortVoulu(e)); return { ...E, montant, demande: E.demande.replace('{montant}', montant), poste: POSTES.get(poste)!.nom } }
  const d = demandeDe(e, poste), D = C.dotations.missions[d.phare!]!
  return { demande: D.demande, argument: D.argument, moins: D.moins, economie: D.economie, montant: milliards(d.total), poste: POSTES.get(poste)!.nom }
}
export type Moment = 'ouverture' | 'chiffre' | 'moins' | 'economie' | 'accorde' | 'moitie' | 'refuse' | 'effort_oui' | 'effort_non' | 'deja' | 'copie_bien' | 'copie_moyen' | 'copie_mal'
export const replique = (e: Etat, poste: string, m: Moment): string => dire(e, C.entretiens.moments[m]![caractereDe(e, poste)], { mots: motsEntretien(e, poste) })

export type Geste = 'ecouter' | 'chiffre' | 'moins' | 'economie' | 'accorder' | 'moitie' | 'refuser' | 'effort'
const EFFET = { '': 0, accorde: 2, moitie: 0, refuse: -2, effort: -1, effort_non: -3 } as const
// Une décision prise en entretien s'écrit dans le brouillon. Elle ne vaut que validée.
export function entretenir(e: Etat, poste: string, g: Geste, ouvert: boolean): { texte: string; change: boolean } {
  if (g === 'ecouter' || g === 'chiffre' || g === 'moins' || g === 'economie') return { texte: replique(e, poste, g === 'ecouter' ? 'ouverture' : g), change: false }
  const x = entretienDe(e, poste), d = demandeDe(e, poste), poser = (f: number) => { if (ouvert) for (const m of d.missions) e.brouillon.missions[m.id] = f === 0 ? Math.min(0, e.brouillon.missions[m.id]!) : f > 0 ? arrondi(m.id, m.montant * f) : -arrondi(m.id, m.montant * -f) }
  let accord: Entretien['accord'], m: Moment
  if (g === 'accorder') { poser(1); accord = 'accorde'; m = 'accorde' }
  else if (g === 'moitie') { poser(.5); accord = 'moitie'; m = 'moitie' }
  else if (g === 'refuser') { poser(0); accord = 'refuse'; m = 'refuse' }
  else { const oui = chance(e, borne((e.v['ex.min.loyaute:' + poste]! - 25) / 50, .1, .95)); if (oui) poser(-.7); accord = oui ? 'effort' : 'effort_non'; m = oui ? 'effort_oui' : 'effort_non' }
  if (x.accord === accord) return { texte: replique(e, poste, 'deja'), change: false }
  // L'effet d'un accord ne s'additionne pas : changer d'avis remplace l'effet précédent.
  bouger(e, 'ex.min.loyaute:' + poste, EFFET[accord] - EFFET[x.accord])
  e.entretiens[poste] = { ...x, semaine: e.semaine, accord, effet: EFFET[accord] }
  return { texte: replique(e, poste, m), change: true }
}

// Ce qu'un ministre pense de sa ligne dans une copie.
export function jugerCopie(e: Etat, poste: string, b: ArbitrageBudget): 'bien' | 'moyen' | 'mal' {
  const x = entretienDe(e, poste).accord
  if (poste === 'economie') { const c = compter(e, b, textesOuverts(e)).effortMd, v = effortVoulu(e); return c >= v * .95 ? 'bien' : c >= v * .5 ? 'moyen' : 'mal' }
  const d = demandeDe(e, poste), eu = missionsDe(poste).reduce((s, m) => s + b.missions[m]!, 0), part = eu / Math.max(.1, d.total)
  if (x === 'accorde' && part < .9) return 'mal'
  if (x === 'moitie' && part < .4) return 'mal'
  if (x === 'effort') return part >= -.8 ? 'moyen' : 'mal'
  return part >= .85 ? 'bien' : part >= -.05 ? 'moyen' : 'mal'
}
export interface Reaction { poste: string; nom: string; avis: 'bien' | 'moyen' | 'mal'; texte: string }
export function reagirCopie(e: Etat): Reaction[] {
  return C.postes.map(p => {
    const avis = jugerCopie(e, p.id, e.budget), x = entretienDe(e, p.id), trahi = avis === 'mal' && (x.accord === 'accorde' || x.accord === 'moitie'), effet = avis === 'bien' ? 4 : avis === 'moyen' ? 0 : trahi ? -10 : -5
    bouger(e, 'ex.min.loyaute:' + p.id, effet - x.copie)
    e.entretiens[p.id] = { ...x, copie: effet }
    return { poste: p.id, nom: MINISTRABLES.get(e.ministres[p.id]!)!.nom, avis, texte: replique(e, p.id, ('copie_' + avis) as Moment) }
  })
}

// Sans IA : une phrase libre reçoit une réponse écrite d'avance, choisie selon ses mots. Rien ne change dans la partie.
export function repondreSansIA(e: Etat, poste: string, message: string): string {
  const nu = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), mots = new Set(nu(message).split(/[^a-z]+/)), phrase = ' ' + nu(message).replace(/[^a-z]+/g, ' ') + ' '
  const L = C.entretiens.libre, g = L.find(x => x.mots.some(m => (m.includes(' ') ? phrase.includes(' ' + nu(m) + ' ') : mots.has(nu(m))))) ?? L.at(-1)!
  const l = g[caractereDe(e, poste)], h = empreinte(message + poste)
  return rediger({ ...e }, l[h % l.length]!, { mots: motsEntretien(e, poste) })
}
export const montantFr = (x: number) => typo(milliards(x))
