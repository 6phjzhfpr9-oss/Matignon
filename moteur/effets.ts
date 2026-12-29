// Effets : « variable opération valeur [pendant N] [dans A..B] [si condition] ».
import { compiler } from './expr.ts'
import { entier } from './alea.ts'
import { CATEGORIES } from './contenu.ts'
import { bouger, ecrire, lire, poidsCat, borne, reglage } from './etat.ts'
import type { Etat } from './etat.ts'

export interface Contexte { famille: string; k?: number; q?: number; r?: number; tension?: number; subst?: Record<string, string>; locaux?: Record<string, number> }
export interface EffetLu { variable: string; op: string; expr: string; pendant?: number; dans?: [number, number]; si?: string }
const FORME = /^([\wÀ-ÿ.:{}]+)\s+([+\-*=])\s*(.+?)(?:\s+pendant\s+(\d+))?(?:\s+dans\s+(\d+)(?:\.\.(\d+))?)?(?:\s+si\s+(.+))?$/
const cache = new Map<string, EffetLu>()
export function lireEffet(t: string): EffetLu {
  let r = cache.get(t)
  if (!r) {
    const m = FORME.exec(t.trim())
    if (!m) throw new Error(`Effet illisible : « ${t} »`)
    r = { variable: m[1]!, op: m[2]!, expr: m[3]!, pendant: m[4] ? +m[4] : undefined, dans: m[5] ? [+m[5], +(m[6] ?? m[5])] : undefined, si: m[7] }
    cache.set(t, r)
  }
  return r
}
export function evaluer(e: Etat, expr: string, c?: Contexte): number {
  return compiler(expr)(n => {
    if (n === 'k') return c?.k ?? 1
    if (n === 'q') return c?.q ?? 1
    if (n === 'r') return c?.r ?? 1
    if (n === 'tension') return c?.tension ?? 50
    const l = c?.locaux?.[n]
    return l !== undefined ? l : lire(e, n)
  })
}

// Un choc sur une catégorie déplace aussi, pour un tiers, son point d'équilibre.
export function chocCategorie(e: Etat, cat: string, x: number, famille: string): void {
  const n = 'op.cat.' + cat, avant = e.v[n]!
  // Plus on est haut, plus on tombe vite ; plus on est bas, plus il reste d'irréductibles.
  const amorti = x < 0 ? borne(avant / 30, .25, 1.35) : borne((66 - avant) / 40, .12, 1.1)
  // Aux niveaux plus doux, une mauvaise nouvelle pèse moins.
  if (x < 0) x *= reglage(e).choc
  ecrire(e, n, avant + x * amorti)
  e.ancres[cat] = borne(e.ancres[cat]! + x * amorti * .36, 2, 85)
  e.causes[famille] = (e.causes[famille] ?? 0) + (e.v[n]! - avant) * poidsCat[cat]!
}
// Renvoie le changement obtenu. Près de sa borne, une grandeur sur cent résiste : le dixième geste vaut moins que le premier.
const SUR_CENT = /^(pm\.rep|pm\.reseau|me\.cred|en\.prev|ex\.(cap|sol|adm|min\.loy)|pa\.dep\.loy|se\.(ren|cyb)|so\.(sante|ecole|sec|ordre)|id\.(techno|infra|energie|agri)|in\.(def|ue\.cred))/
export function changer(e: Etat, variable: string, op: string, x: number, famille: string): number {
  const avant = lire(e, variable)
  let dx = op === '+' ? x : op === '-' ? -x : op === '=' ? x - avant : avant * x - avant
  if (op !== '=' && SUR_CENT.test(variable)) dx *= borne((dx > 0 ? 100 - avant : avant) / 48, .12, 1)
  if (variable === 'op.pop') { for (const c of CATEGORIES) chocCategorie(e, c, dx, famille); return dx }
  if (variable.startsWith('op.cat.')) { chocCategorie(e, variable.slice(7), dx, famille); return dx }
  if (op === '=') ecrire(e, variable, x)
  else bouger(e, variable, dx)
  return dx
}
export function appliquer(e: Etat, effets: readonly string[] | undefined, c: Contexte): void {
  if (!effets) return
  for (const brut of effets) {
    const t = c.subst ? brut.replace(/\{(\w+)\}/g, (m, n) => c.subst![n] ?? m) : brut
    if (t.includes('{')) continue // la cible n'existe pas dans ce cas : l'effet ne s'applique pas
    const f = lireEffet(t)
    if (f.dans) { e.differes.push({ semaine: e.semaine + entier(e, f.dans[0], f.dans[1]), effet: t.replace(/\s+dans\s+\d+(\.\.\d+)?/, ''), famille: c.famille, k: c.k ?? 1, q: c.q ?? 1, r: c.r ?? 1 }); continue }
    if (f.si && !evaluer(e, f.si, c)) continue
    const x = evaluer(e, f.expr, c)
    const dx = changer(e, f.variable, f.op, x, c.famille)
    if (f.pendant && f.op !== '=' && f.op !== '*') e.differes.push({ semaine: e.semaine + f.pendant, effet: `${f.variable} ${dx >= 0 ? '-' : '+'} ${Math.abs(dx).toFixed(4)}`, famille: c.famille, k: 1, q: 1, r: 1 })
  }
}
export function echoir(e: Etat): void {
  const dus = e.differes.filter(d => d.semaine <= e.semaine)
  if (!dus.length) return
  e.differes = e.differes.filter(d => d.semaine > e.semaine)
  for (const d of dus) appliquer(e, [d.effet], { famille: d.famille, k: d.k, q: d.q, r: d.r })
}
