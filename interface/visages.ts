// Un visage par nom : tiré du nom, du genre et de l'âge. Le même nom donne toujours le même visage.
import { empreinte } from '../moteur/index.ts'
export interface Visage { tete: number[]; traits: number[]; poil: number[]; habit: number[]; pose: number[]; cravate?: string; peau?: number }
const connus: Record<string, Visage> = {
  'Mathilde Aubertin': { tete: [.92, .84, 1.02, 1.1], traits: [.45, .85, .7, .95], poil: [2, .98, 0, .42], habit: [1, 2, .6, .84], pose: [-.36, .02, 0] },
  'Gérard Lestang': { tete: [1.04, 1.12, .97, 1], traits: [.9, 1.2, 1.3, 1.05], poil: [1, 1.03, 0, .3], habit: [0, 0, .9, 1.1], pose: [.28, 0, 0], cravate: '#011F5B' },
}
export function visage(nom: string, genre: 'm' | 'f', age: number, tenue: 'ville' | 'atelier' = 'ville'): Visage {
  if (connus[nom]) return connus[nom]
  let h = empreinte(nom + genre) | 0
  const r = () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
  const e = (a: number, b: number) => a + r() * (b - a), f = genre === 'f', vieux = Math.max(0, Math.min(1, (age - 34) / 36))
  const gris = Math.max(0, vieux - .35) * 1.5 * e(.3, 1.2), ton = Math.min(.66, (r() < .28 ? e(.3, .46) : e(.05, .2)) + gris * .5)
  const c = r(), coiffure = f ? (c < .3 ? 2 : c < .55 ? 3 : c < .8 ? 4 : 0) : c < .2 + vieux * .38 ? 1 : 0, l = r()
  const tete = f ? [e(.9, .98), e(.8, .92), e(.97, 1.04), e(1, 1.12)] : [e(.98, 1.08), e(.95, 1.14), e(.96, 1.04), e(.95, 1.08)]
  const traits = f ? [e(.25, .6), e(.82, .98), e(.6, .95), e(.92, 1.12)] : [e(.45, .95), e(.95, 1.22), e(.95, 1.35), e(.95, 1.08)]
  return { tete, traits, poil: [coiffure, e(.97, 1.035), !f && r() < .3 ? 1 : 0, ton], habit: [tenue === 'atelier' ? 2 : f ? (r() < .82 ? 1 : 2) : r() < .9 ? 0 : 2, l < .28 ? 1 : l < .42 ? 2 : 0, vieux, f ? e(.82, .9) : e(1, 1.12)], pose: [(r() < .5 ? -1 : 1) * e(.2, .44), e(-.03, .04), 0], cravate: r() < .5 ? '#011F5B' : '#762C39', peau: r() < .22 ? e(.42, .6) : e(.74, .86) }
}
