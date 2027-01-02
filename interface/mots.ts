// Le jeu ne montre pas ses jauges : il les dit avec des mots.
import { C, nombre, typo } from '../moteur/index.ts'
const echelle = (x: number, l: [number, string][], dernier: string) => l.find(([s]) => x < s)?.[1] ?? dernier
export const relation = (x: number) => echelle(x, [[-60, 'hostile'], [-28, 'mauvaise'], [-5, 'froide'], [22, 'correcte'], [60, 'bonne']], 'excellente')
export const loyaute = (x: number) => echelle(x, [[25, 'sur le départ'], [42, 'loyauté fragile'], [58, 'loyauté correcte'], [74, 'loyauté solide']], 'loyauté entière')
export const fermete = (x: number) => echelle(x, [[25, 'calme'], [50, 'à surveiller'], [72, 'tendu']], 'au bord')
export const humeur = (x: number) => echelle(x, [[-45, 'rompue ou presque'], [-18, 'mauvaise'], [8, 'réservée'], [35, 'correcte']], 'bonne')
export const forme = (f: number, s: number) => (s < 35 ? 'Votre médecin a laissé deux messages.' : f > 75 ? 'Vous tenez au café. Cela se voit.' : f > 55 ? 'Vous dormez mal et vous le savez.' : f > 35 ? 'La fatigue commence à se voir.' : 'Vous avez dormi.')
export const duree = (n: number) => (n === 0 ? 'aucun temps' : n === .5 ? 'deux heures' : n === 1 ? 'une demi-journée' : n === 1.5 ? 'une matinée et deux heures' : n === 2 ? 'une journée' : n === 2.5 ? 'une journée et deux heures' : `${nombre(n, n % 1 ? 1 : 0)} demi-journées`)
export function euros(md: number): string {
  if (md <= 0) return ''
  if (md >= .95) return typo(`environ ${nombre(md, md < 10 && Math.abs(md - Math.round(md)) > .05 ? 1 : 0)} ${md >= 1.95 ? 'milliards' : 'milliard'} d'euros`)
  const m = md * 1000, p = m >= 100 ? 50 : m >= 20 ? 10 : 5
  return typo(`environ ${nombre(Math.max(5, Math.round(m / p) * p))} millions d'euros`)
}
export const signe = (x: number, d = 0) => (x > 0 ? '+' : '') + nombre(x, d)
export const media = (id: string) => C.medias.find(m => m.id === id)?.nom ?? 'La presse'
export const conseil = (id: string) => C.conseillers.find(c => c.id === id)!
export const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
