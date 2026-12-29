// Ce qu'il faut obtenir dans un dossier, en mots. Les objectifs sont les besoins du dossier, rendus lisibles.
import { AXES, C, OFFRES, VERBES } from './contenu.ts'
import type { Axe } from './contenu.ts'
import { reglage } from './etat.ts'
import type { Etat, Situation } from './etat.ts'
import { ampleur, modele } from './situations.ts'

const SEUIL = .22, FAIT = .8
export interface Objectif { axe: Axe; nom: string; part: number; blocs: 0 | 1 | 2 | 3 | 4; fait: boolean; cache: boolean }
export const nomObjectif = (s: Situation, x: Axe): string => C.objectifs.dossiers[s.id]?.[x] ?? C.objectifs.axes[x].nom
export const butDe = (s: Situation): string => C.objectifs.dossiers[s.id]?.but ?? C.objectifs.familles[modele(s).famille]!
export const blocsDe = (part: number): 0 | 1 | 2 | 3 | 4 => (part >= FAIT ? 4 : part >= .55 ? 3 : part >= .3 ? 2 : part >= .06 ? 1 : 0)

export function objectifs(e: Etat, s: Situation): Objectif[] {
  const g = ampleur(s.k), l = AXES.filter(x => (s.besoins[x] ?? 0) > SEUIL).sort((a, b) => s.besoins[b]! - s.besoins[a]!)
  // Au niveau complet, un dossier ordinaire se découvre en agissant. Une crise montre tout.
  const vus = s.crise || reglage(e).besoins === 'clairs' ? 99 : 2 + s.gestes.length
  return l.map((axe, i) => { const part = Math.min(1, (s.faits[axe] ?? 0) / (s.besoins[axe]! * g)); return { axe, nom: nomObjectif(s, axe), part, blocs: blocsDe(part), fait: part >= FAIT, cache: i >= vus && part < .06 } })
}
export const tousFaits = (e: Etat, s: Situation): boolean => { const l = objectifs(e, s); return l.length > 0 && l.every(o => o.fait) }
// Ce qui aggraverait le dossier.
export const pieges = (s: Situation): string[] => AXES.filter(x => (s.besoins[x] ?? 0) < -SEUIL).map(x => C.objectifs.axes[x].contre)

// Les leviers qui servent un objectif, du plus utile au moins utile. Sert au conseil du niveau doux.
export function sertObjectif(verbe: string, axe: Axe, offre?: string): number { return (VERBES.get(verbe)!.apport[axe] ?? 0) + (offre ? OFFRES.get(offre)!.apport[axe] ?? 0 : 0) }
