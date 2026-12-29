// Le budget de l'État et celui de la Sécurité sociale. Montants en milliards d'euros, soldes en points de richesse nationale.
import { C, DEMANDES } from './contenu.ts'
import type { AxesPolitiques } from './contenu.ts'
import { borne, bouger, ecrire, lire } from './etat.ts'
import type { ArbitrageBudget, Etat, Texte } from './etat.ts'
import { appliquer, chocCategorie } from './effets.ts'

export const budgetNeutre = (): ArbitrageBudget => ({
  recettes: Object.fromEntries(C.recettes.map(r => [r.id, 0])), secu: Object.fromEntries(C.secu.map(r => [r.id, 0])),
  missions: Object.fromEntries(Object.keys(C.missions).map(m => [m, 0])),
})
export const copierBudget = (b: ArbitrageBudget): ArbitrageBudget => ({ recettes: { ...b.recettes }, secu: { ...b.secu }, missions: { ...b.missions } })
export const memeBudget = (a: ArbitrageBudget, b: ArbitrageBudget): boolean => (['recettes', 'secu', 'missions'] as const).every(v => Object.keys(b[v]).every(k => Math.abs((a[v][k] ?? 0) - b[v][k]!) < .01))
// Les textes budgétaires encore ouverts : les demandes déjà votées ne se comptent pas deux fois.
export const textesOuverts = (e: Etat): Texte[] => e.textes.filter(t => t.type !== 'loi' && t.etape !== 'fait' && t.etape !== 'rejete')
export type Volet = 'recettes' | 'secu' | 'missions'
// preparation : le texte n'est pas parti. debat : il est au Parlement, vos changements passent par des amendements. suivante : on prépare l'année d'après.
export type PhaseBudget = 'preparation' | 'debat' | 'suivante'
export function phaseBudget(e: Etat, volet: Volet): PhaseBudget {
  const t = e.textes.find(t => t.type === (volet === 'secu' ? 'plfss' : 'plf'))
  return !t || t.etape === 'fait' || t.etape === 'rejete' ? 'suivante' : t.etape === 'arbitrage' ? 'preparation' : 'debat'
}
// Vos changements en cours de débat pèsent sur l'opinion comme ils l'auraient fait au dépôt.
export function amender(e: Etat, avant: ArbitrageBudget): void {
  for (const type of ['plf', 'plfss'] as const) {
    if (phaseBudget(e, type === 'plf' ? 'missions' : 'secu') !== 'debat') continue
    const a = compter(e, avant, e.textes, type), b = compter(e, e.budget, e.textes, type)
    for (const k in b.cats) chocCategorie(e, k, (b.cats[k]! - (a.cats[k] ?? 0)) * .42, 'budget')
    bouger(e, 'op.colere', borne((b.colere - a.colere) * .32, -4, 7)); bouger(e, 'so.patronat', (b.patronat - a.patronat) * .4)
    if (type === 'plf') { bouger(e, 'ec.confiance_marches', borne((b.effortMd - a.effortMd) * .3, -6, 5)); bouger(e, 'in.ue.credit', borne((b.effortMd - a.effortMd) * .35, -6, 5)) }
  }
  ecrire(e, 'bu.effort', compter(e, e.budget, e.textes).effort)
}
export interface Compte { nouvelles: number; economies: number; effort: number; effortMd: number; deficit: number; deficitSansRien: number; recettes: number; depenses: number; menages: number; croissance: number; axes: AxesPolitiques; cats: Record<string, number>; patronat: number; colere: number }

// type : 'plf' (impôts et missions), 'plfss' (Sécurité sociale) ou les deux.
export function compter(e: Etat, b: ArbitrageBudget, textes: Texte[], type?: 'plf' | 'plfss'): Compte {
  let nouvelles = 0, economies = 0, menages = 0, croissance = 0, patronat = 0, colere = 0
  const axes: AxesPolitiques = { eco: 0, ordre: 0, europe: 0, ecologie: 0, territoires: 0 }, cats: Record<string, number> = {}
  const pousse = (a: AxesPolitiques, f: number) => { for (const k in a) axes[k as 'eco'] = (axes[k as 'eco'] ?? 0) + a[k as 'eco']! * f }
  const touche = (c: Record<string, number>, f: number) => { for (const k in c) cats[k] = (cats[k] ?? 0) + c[k]! * f }
  if (type !== 'plfss') {
    for (const r of C.recettes) { const n = b.recettes[r.id]!; nouvelles += r.gain * n; menages += r.menages * n; croissance += (r.croissance ?? 0) * n; patronat += (r.patronat ?? 0) * n; pousse(r.axes, n * .28); touche(r.cat, n) }
    for (const id in C.missions) {
      const m = C.missions[id]!, d = b.missions[id]!, part = d / m.montant
      economies -= d; pousse(m.axes, borne(part * 5, -.5, .5)); croissance += d * .008
      const t = C.themes[m.theme]!
      touche(Object.fromEntries(Object.entries(t.sensibles).map(([k, x]) => [k, x * .55])), borne(part * 10, -1.6, 1.4))
      if (d < 0) colere += -part * 14
    }
  }
  if (type !== 'plf') for (const r of C.secu) { const n = b.secu[r.id]!; if (r.id === 'cotisations') nouvelles += r.gain * n; else economies += r.gain * n; menages += r.menages * n; patronat += (r.patronat ?? 0) * n; colere += (r.colere ?? 0) * Math.max(0, n) - (r.colere ?? 0) * .5 * Math.max(0, -n); pousse(r.axes, n * .28); touche(r.cat, n) }
  for (const t of textes) if (t.type !== 'loi' && (!type || t.type === type)) for (const id of t.demandes) {
    const d = DEMANDES.get(id)!
    if (d.cout < 0) nouvelles -= d.cout; else economies -= d.cout
    touche(d.cat, 1); patronat += d.patronat ?? 0
  }
  const pib = e.eco.pib, effortMd = nouvelles + economies, effort = effortMd / pib * 100
  const sansRien = lire(e, 'bu.depenses') - lire(e, 'bu.recettes') + e.eco.tendance
  return { nouvelles, economies, effort, effortMd, deficitSansRien: sansRien, deficit: sansRien - effort * .82, recettes: lire(e, 'bu.recettes') + nouvelles / pib * 100, depenses: lire(e, 'bu.depenses') + e.eco.tendance - economies / pib * 100, menages, croissance: croissance - effort * .55, axes, cats, patronat, colere }
}
export const avisHautConseil = (e: Etat, c: Compte): string => { const optimiste = c.effortMd > 42 || c.economies > 30, vague = lire(e, 'bu.promesses') > 4; return optimiste ? 'difficilement atteignable' : vague ? 'fragile' : c.deficit > 5.6 ? 'insuffisant' : c.effortMd > 24 ? 'exigeant et plausible' : 'plausible' }

// À la présentation : l'opinion, les marchés et Bruxelles réagissent à ce qu'ils lisent.
export function presenter(e: Etat, t: Texte): Compte {
  const c = compter(e, e.budget, e.textes, t.type as 'plf')
  const f = { famille: 'budget' }
  for (const k in c.cats) chocCategorie(e, k, c.cats[k]! * .42, 'budget')
  bouger(e, 'op.colere', borne(c.colere * .32, -5, 9)); bouger(e, 'so.patronat', c.patronat * .4)
  if (t.type === 'plf') {
    const tout = compter(e, e.budget, e.textes)
    bouger(e, 'ec.confiance_marches', borne((tout.effortMd - 17) * .32, -9, 7)); bouger(e, 'in.ue.credit', borne((tout.effortMd - 16) * .4, -10, 8))
    if (tout.effortMd > 34) appliquer(e, ['ex.administration -2'], f)
  }
  ecrire(e, 'bu.effort', compter(e, e.budget, e.textes).effort)
  return c
}
// À la promulgation : le budget devient réel, au 1er janvier.
export function promulguer(e: Etat, t: Texte): void {
  const c = compter(e, e.budget, [t], t.type as 'plf'), pib = e.eco.pib
  for (const k in c.cats) chocCategorie(e, k, c.cats[k]! * .5, 'budget')
  bouger(e, 'so.patronat', c.patronat * .5); bouger(e, 'op.colere', borne(c.colere * .25, -4, 8))
  bouger(e, 'bu.recettes', c.nouvelles / pib * 100 * .82); bouger(e, 'bu.depenses', -c.economies / pib * 100 * .82)
  bouger(e, 'ec.pouvoir_achat', c.menages); bouger(e, 'ec.inflation', C.recettes.reduce((s, r) => s + (r.inflation ?? 0) * (t.type === 'plf' ? e.budget.recettes[r.id]! : 0), 0))
  bouger(e, 'ec.croissance', c.croissance * .6)
  if (t.type === 'plf') {
    bouger(e, 'ec.carburant', (e.budget.recettes.carburants ?? 0) * .08); bouger(e, 'bu.niches', -(e.budget.recettes.niches ?? 0) * 3.2)
    for (const id in C.missions) {
      const m = C.missions[id]!, d = e.budget.missions[id]!
      bouger(e, 'bu.missions:' + id, d)
      const x = borne(d / m.montant * 60, -9, 9)
      if (m.service && d) appliquer(e, [m.service === 'so.pauvrete' ? `so.pauvrete - ${(x * .1).toFixed(3)}` : m.service === 'so.logement' ? `so.logement - ${(x * .8).toFixed(3)}` : `${m.service} + ${x.toFixed(3)}`], { famille: 'budget' })
      if (d < 0) bouger(e, 'ex.min.loyaute:' + m.poste, d / m.montant * 60)
    }
    ecrire(e, 'bu.regime', 0)
  } else {
    bouger(e, 'so.sante', (e.budget.secu.hopital ?? 0) * 3.2); bouger(e, 'ec.chomage', (e.budget.secu.cotisations ?? 0) * .06); bouger(e, 'so.retraites', (e.budget.secu.age ?? 0) * 2.6 + (e.budget.secu.indexation ?? 0) * 3)
    bouger(e, 'so.pauvrete', (e.budget.secu.franchises ?? 0) * .08)
  }
  for (const id of t.demandes) appliquer(e, DEMANDES.get(id)!.plus, { famille: 'budget' })
  // Le budget est voté : les crédits de base ont changé, la feuille de l'année suivante repart de zéro.
  const neuf = budgetNeutre()
  if (t.type === 'plf') e.entretiens = {}
  for (const b of [e.budget, e.brouillon]) if (t.type === 'plf') { b.recettes = { ...neuf.recettes }; b.missions = { ...neuf.missions } } else b.secu = { ...neuf.secu }
}
