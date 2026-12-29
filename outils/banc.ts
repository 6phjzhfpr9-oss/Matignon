// Le banc d'essai des dossiers : chacun est joué seul, des dizaines de fois, par quatre joueurs qui n'ont pas la même tête.
// rien : ne fait jamais rien. ordre : clique tout dans l'ordre de la liste. hasard : clique au hasard. notes : suit la note du cabinet (Doux).
// Usage : npx tsx outils/banc.ts [id ou fichier de thème] [essais]. Un dossier qui se gagne sans réfléchir, ou qui ne se gagne pas, est signalé.
import { C } from '../moteur/contenu.ts'
import type { Modele } from '../moteur/contenu.ts'
import { actionDe, creer, insister, juger, lancer, modele, noteCabinet, passer, porte, probabilite, visible } from '../moteur/dossiers.ts'
import type { Etat, Situation } from '../moteur/etat.ts'
import { etatNeuf } from './verifier.ts'

type Joueur = 'rien' | 'ordre' | 'hasard' | 'notes' | 'fin'
export interface Essai { type: string; id: string; mois: number; actes: number; deroule: string; suite: string }
const libres = (e: Etat, s: Situation) => modele(s).actions.filter(x => visible(e, s, x) && porte(e, s, x).id === 'libre')
export function jouer(m: Modele, J: Joueur, g: number, ligne: string[] = []): Essai {
  const e = etatNeuf(g * 7 + 1, J === 'notes' ? 'doux' : 'moyen'); e.situations = []; e.crise = null; e.mode = 'mois'
  let r = g * 2654435761 >>> 0; const alea = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296 }
  const s = creer(e, m.id), suite: string[] = [], act = () => {
    const l = libres(e, s); let x = J === 'ordre' ? l[0] : J === 'hasard' ? l[Math.floor(alea() * l.length)] : undefined
    if (J === 'notes') { const n = noteCabinet(e, s).find(n => n.vers); x = n && actionDe(s, n.vers!) }
    if (J === 'fin') x = l.find(y => y.id === ligne.find(i => !s.faites[i])) ?? l.filter(y => ligne.includes(y.id))[0]
    if (!x) return false
    suite.push(x.id); lancer(e, s, x.id); juger(e, s); return e.situations.includes(s)
  }
  void insister
  if (m.crise) { s.crise = true; e.crise = { no: s.no, jour: 1, max: m.crise, temps: 3, moisTemps: 20 }; while (e.situations.includes(s) && e.crise.jour <= m.crise) { for (let i = 0; i < 2 && act(); i++); e.crise.jour++; if (e.situations.includes(s)) passer(e, s, 1) } s.crise = false; e.crise = null; if (e.situations.includes(s)) { s.faits.levee ??= 0; juger(e, s) } }
  for (let w = 0; w < 120 && e.situations.includes(s); w++) { if (w % 4 === 0) for (let i = 0; i < 3 && act(); i++); e.semaine++; if (e.situations.includes(s)) passer(e, s, 7) }
  const c = e.clos.at(-1), i = m.issues.find(i => i.nom === c?.nom)
  return { type: c?.issue ?? 'ouvert', id: i?.id ?? '?', mois: e.semaine / 4.35, actes: s.actes, deroule: s.deroule, suite: suite.join('>') }
}
void probabilite
export interface Mesure { id: string; rien: number; ordre: number; hasard: number; notes: number; bon: number; mois: number; fins: Record<string, number>; alertes: string[] }
export function mesurer(m: Modele, N = 40): Mesure {
  const T = (J: Joueur) => Array.from({ length: N }, (_, g) => jouer(m, J, g + 1)), part = (l: Essai[], ...t: string[]) => Math.round(l.filter(x => t.includes(x.type)).length / l.length * 100)
  const r = T('rien'), o = T('ordre'), h = T('hasard'), n = T('notes'), fins: Record<string, number> = {}
  for (const x of [...r, ...o, ...h, ...n]) fins[x.id] = (fins[x.id] ?? 0) + 1
  const M: Mesure = { id: m.id, rien: part(r, 'reussite'), ordre: part(o, 'reussite'), hasard: part(h, 'reussite'), notes: part(n, 'reussite'), bon: part(n, 'reussite', 'compromis'), mois: Math.round(n.reduce((s, x) => s + x.mois, 0) / N * 10) / 10, fins, alertes: [] }
  if (M.rien > 0) M.alertes.push('se gagne sans rien faire'); if (M.ordre > 55) M.alertes.push('se gagne en cliquant dans l’ordre'); if (M.hasard > 35) M.alertes.push('se gagne au hasard')
  if (M.notes < 25) M.alertes.push('se gagne trop rarement en suivant le cabinet'); if (M.notes > 92) M.alertes.push('le cabinet donne la solution')
  const muettes = m.issues.filter(i => !fins[i.id]).map(i => i.id); if (muettes.length) M.alertes.push('fins jamais vues : ' + muettes.join(', ')); if (fins['?']) M.alertes.push('partie sans fin')
  return M
}
if (process.argv[1]?.endsWith('banc.ts')) {
  const [q = '', n = '40'] = process.argv.slice(2), L = C.situations.filter(m => !q || q.split(',').some(x => m.id === x || m.famille === x))
  for (const m of L) { const M = mesurer(m, +n); console.log(`${M.alertes.length ? '✗' : '·'} ${M.id.padEnd(20)} réussite % : rien ${M.rien}, ordre ${M.ordre}, hasard ${M.hasard}, notes ${M.notes} (tenue ${M.bon}) ; ${M.mois} mois ; ${Object.entries(M.fins).map(([k, x]) => k + ' ' + x).join(', ')}${M.alertes.length ? '\n    → ' + M.alertes.join(' ; ') : ''}`) }
}
