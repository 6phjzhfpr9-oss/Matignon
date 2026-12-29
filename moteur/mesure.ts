// Ce qu'une action a changé, pour qui, et à quel point. On photographie quelques grandeurs avant et après, et on répond avec des mots.
import { GROUPES } from './contenu.ts'
import { lire } from './etat.ts'
import { fondPop } from './monde.ts'
import type { Clos, Etat } from './etat.ts'

interface Temoin { id: string; nom: string; adj: string; lire: (e: Etat) => number; pas: [number, number, number]; inverse?: boolean }
const v = (n: string) => (e: Etat) => lire(e, n)
// adj : « un peu plus … », « bien moins … ». pas : seuils d'un changement petit, net, fort.
export const TEMOINS: Temoin[] = [
  { id: 'opinion', nom: "L'opinion", adj: 'favorable', lire: e => fondPop(e), pas: [.12, .7, 1.8] },
  { id: 'colere', nom: 'La colère du pays', adj: 'forte', lire: v('op.colere'), pas: [.7, 2.4, 6], inverse: true },
  { id: 'president', nom: 'Le président', adj: 'favorable', lire: v('ex.president'), pas: [.8, 3, 8] },
  { id: 'gouvernement', nom: 'Votre gouvernement', adj: 'uni', lire: v('ex.solidarite'), pas: [.7, 2.4, 6] },
  { id: 'autorite', nom: 'Votre autorité', adj: 'solide', lire: v('ex.capital'), pas: [.6, 2.4, 6] },
  { id: 'assemblee', nom: "L'Assemblée", adj: 'favorable', lire: e => GROUPES.reduce((s, g) => s + e.v['pa.gr.relation:' + g]! * e.v['pa.sieges:' + g]!, 0) / 574, pas: [.35, 1.4, 4] },
  { id: 'elus', nom: 'Les élus locaux', adj: 'favorables', lire: v('pm.reseau:elus'), pas: [.7, 2.2, 5] },
  { id: 'syndicats', nom: 'Les syndicats', adj: 'favorables', lire: v('so.syndicats.relation'), pas: [.8, 3, 7] },
  { id: 'patronat', nom: 'Le patronat', adj: 'favorable', lire: v('so.patronat'), pas: [.9, 3.5, 9] },
  { id: 'preteurs', nom: 'Les prêteurs', adj: 'confiants', lire: v('ec.confiance_marches'), pas: [.45, 2, 5] },
  { id: 'parole', nom: 'Votre parole', adj: 'crédible', lire: v('me.credibilite'), pas: [.6, 2.2, 5.5] },
  { id: 'administration', nom: "L'administration", adj: 'disponible', lire: v('ex.administration'), pas: [.5, 1.8, 5] },
  { id: 'fuites', nom: 'Les fuites', adj: 'nombreuses', lire: v('me.fuites'), pas: [1.4, 4, 9], inverse: true },
]
export type Photo = Record<string, number>
export interface Effet { id: string; nom: string; mot: string; bon: boolean; force: 1 | 2 | 3 }
export const photo = (e: Etat): Photo => Object.fromEntries(TEMOINS.map(t => [t.id, t.lire(e)]))
export const ecart = (a: Photo, b: Photo): Photo => Object.fromEntries(Object.keys(b).map(k => [k, b[k]! - (a[k] ?? b[k]!)]))
export function cumuler(dans: Photo, d: Photo): void { for (const k in d) if (Math.abs(d[k]!) > .02) dans[k] = Math.round(((dans[k] ?? 0) + d[k]!) * 100) / 100 }
export function enMots(d: Photo, max = 5): Effet[] {
  const l: (Effet & { poids: number })[] = []
  for (const t of TEMOINS) {
    const x = d[t.id] ?? 0, a = Math.abs(x); if (a < t.pas[0]) continue
    const force = a >= t.pas[2] ? 3 : a >= t.pas[1] ? 2 : 1
    l.push({ id: t.id, nom: t.nom, mot: `${['', 'un peu ', '', 'bien '][force]}${x > 0 ? 'plus' : 'moins'} ${t.adj}`, bon: x > 0 !== !!t.inverse, force, poids: a / t.pas[1] })
  }
  return l.sort((a, b) => b.poids - a.poids).slice(0, max).map(({ poids: _, ...x }) => x)
}
export const closDe = (e: Etat, no: number): Clos | undefined => e.clos.find(c => c.no === no)
