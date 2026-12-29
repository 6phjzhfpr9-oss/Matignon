// Toute la mise en mots passe par ici. C'est aussi le seul point où l'on pourrait brancher une IA plus tard :
// « rediger » reçoit un gabarit et un contexte, et rend une phrase. Le reste du jeu n'en saurait rien.
import { choix, empreinte } from './alea.ts'
import type { Etat, Genre } from './etat.ts'

export interface Mots { [cle: string]: string | number | undefined }
export interface ContexteTexte { mots: Mots; ministre?: Genre }

const voyelle = /^[aeiouyhàâéèêëîïôöûüœæ]/i
export function de(x: string): string {
  if (/^le /i.test(x)) return 'du ' + x.slice(3)
  if (/^les /i.test(x)) return 'des ' + x.slice(4)
  if (/^(la |l['’])/i.test(x)) return 'de ' + x
  return (voyelle.test(x) ? "d'" : 'de ') + x
}
export function a(x: string): string {
  if (/^le /i.test(x)) return 'au ' + x.slice(3)
  if (/^les /i.test(x)) return 'aux ' + x.slice(4)
  return 'à ' + x
}
export const maj = (x: string) => x.replace(/^([«“]\s*)?(.)/u, (_, g = '', c) => g + c.toLocaleUpperCase('fr'))
export function nombre(x: number, d = 0): string {
  const s = x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })
  return s.replace(/[\u202f\u00a0 ]/g, '\u202f').replace('-', '−')
}
// Typographie française : espaces insécables et apostrophes courbes.
export function typo(t: string): string {
  return t.replace(/'/g, '’').replace(/ ([;!?])/g, '\u202f$1').replace(/ ([:»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ {2,}/g, ' ').replace(/(\d) (milliards?|millions?|points?|sièges?|voix|euros|hectares|kilomètres|semaines?|jours?|%)/g, '$1\u00a0$2')
}

// Les contractions que l'assemblage peut créer : « de le », « de des », « de octobre ».
// Seules les jointures comptent (repère \u0001) : « avant de le dire » reste intact.
const contracter = (t: string) => t.replace(/ de \u0001des /g, ' de ').replace(/ de \u0001les /gi, ' des ').replace(/ de \u0001le /g, ' du ').replace(/ à \u0001les /gi, ' aux ').replace(/ à \u0001le /g, ' au ').replace(/( |^|\u0001)de \u0001(?=[aeiouyâàéèêëîïôû])(?!onz|oui|un\b|une\b|yaourt|yacht)/g, "$1d'").replace(/( |^)que \u0001?(?=il\b|elle\b|on\b|un\b|une\b)/g, "$1qu'").replace(/\u0001/g, '')

export function pmMots(e: Etat): Mots {
  const f = e.pm.genre === 'f', n = `${e.pm.prenom} ${e.pm.nom}`
  return { 'pm.nom': n, 'pm.court': e.pm.nom, 'pm.le': f ? 'la Première ministre' : 'le Premier ministre', 'pm.Le': f ? 'La Première ministre' : 'Le Premier ministre', 'pm.du': f ? 'de la Première ministre' : 'du Premier ministre', 'pm.au': f ? 'à la Première ministre' : 'au Premier ministre', 'pm.titre': f ? 'Madame la Première ministre' : 'Monsieur le Premier ministre' }
}
export function rediger(e: Etat, gabarit: string, c: ContexteTexte): string {
  const mots = { ...pmMots(e), ...c.mots }
  let t = gabarit.replace(/\[([^\]|]+(?:\|[^\]]+)+)\]/g, (_, l: string) => choix(e, l.split('|')))
  const accorder = () => { t = t.replace(/<p:([^|>]*)\|([^>]*)>/g, (_, m, f) => (e.pm.genre === 'f' ? f : m)).replace(/<m:([^|>]*)\|([^>]*)>/g, (_, m, f) => (c.ministre === 'f' ? f : m)) }
  accorder()
  for (let i = 0; i < 3 && t.includes('{'); i++) t = t.replace(/\{([^{}]+)\}/g, (_, n: string, ou: number, tout: string) => {
    let v = mots[n]
    if (v === undefined) { const m = n.charAt(0).toLocaleLowerCase('fr') + n.slice(1); if (mots[m] !== undefined) v = maj(String(mots[m])) }
    if (v === undefined && n.endsWith('.A')) { const w = mots[n.slice(0, -1) + 'a']; if (w !== undefined) v = maj(String(w)) }
    if (v === undefined) throw new Error(`Mot inconnu « ${n} » dans « ${gabarit.slice(0, 80)} »`)
    // Après un point, la majuscule revient.
    const u = typeof v === 'number' ? nombre(v) : v
    return '\u0001' + (/[.!?…] $/.test(tout.slice(0, ou)) ? maj(u) : u)
  })
  accorder()
  return typo(contracter(t))
}
// Un relevé facultatif des formules employées, pour mesurer les répétitions.
export const journal: { note: ((t: string) => void) | null } = { note: null }
// Une même formule ne revient pas avant vingt semaines, sauf s'il ne reste qu'elle.
export function choisir(e: Etat, l: readonly string[]): string {
  const cle = (t: string) => empreinte(t).toString(36)
  const frais = l.filter(t => (e.vus[cle(t)] ?? -99) < e.semaine - 20)
  let t: string
  if (frais.length) t = choix(e, frais)
  else { const vieux = Math.min(...l.map(x => e.vus[cle(x)] ?? -99)); t = choix(e, l.filter(x => (e.vus[cle(x)] ?? -99) === vieux)) }
  e.vus[cle(t)] = e.semaine
  journal.note?.(t)
  return t
}
export const dire = (e: Etat, l: readonly string[], c: ContexteTexte) => maj(rediger(e, choisir(e, l), c))
