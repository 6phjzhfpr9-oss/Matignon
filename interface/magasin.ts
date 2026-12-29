// L'état de l'interface : une partie, un écran. Chaque action travaille sur une copie ; une erreur ne casse jamais la partie.
import { useEffect, useState } from 'preact/hooks'
import { agir, avancer, completer, faireCampagne, nouvellePartie } from '../moteur/index.ts'
import type { Action, Etat, Options, Suite } from '../moteur/index.ts'
import * as S from './sauvegarde.ts'

export interface Route { nom: string; arg: string }
// r : ce que l'action a changé, affiché sous la réplique.
export interface Replique { c: '' | 'v' | 'c' | 'n' | 'r'; t: string; r?: Suite; crise?: boolean }
interface Magasin { e: Etat | null; id: string; route: Route; erreur: string | null; irruption: boolean; tue: number | null; fils: Map<string, Replique[]> }
export const M: Magasin = { e: null, id: '', route: { nom: 'titre', arg: '' }, erreur: null, irruption: false, tue: null, fils: new Map() }
const abonnes = new Set<() => void>()
export const prevenir = () => abonnes.forEach(f => f())
export function useMagasin(): Magasin { const [, f] = useState(0); useEffect(() => { const g = () => f(x => x + 1); abonnes.add(g); return () => { abonnes.delete(g) } }, []); return M }

export const lienDe = (nom: string, arg: string | number = '') => '#' + nom + (arg === '' ? '' : '/' + arg)
export function aller(nom: string, arg: string | number = ''): void { const h = lienDe(nom, arg); if (location.hash === h) prevenir(); else location.hash = h }
export const lireRoute = (): Route => { const [nom, ...r] = location.hash.slice(1).split('/'); return { nom: nom || 'titre', arg: decodeURIComponent(r.join('/')) } }

// Certains moments ne se quittent pas : la crise, la veille, le vote, la fin.
const LIBRES = ['titre', 'depart', 'gouvernement', 'parties', 'regles']
const PERMIS: Record<string, string[]> = { crise: ['crise', 'bilan', 'appel', 'telephone', 'opinion', 'carnet', 'equipe', 'presse'], veille: ['veille', 'appel'], vote: ['vote'], fin: ['fin', 'bilan', 'opinion', 'carnet', 'presse'] }
export function garder(r: Route): Route {
  if (LIBRES.includes(r.nom)) return r
  const e = M.e
  if (!e) return { nom: 'titre', arg: '' }
  const p = PERMIS[e.mode]
  if (p) return p.includes(r.nom) ? r : { nom: p[0]!, arg: '' }
  return ['crise', 'veille', 'vote', 'fin'].includes(r.nom) && r.nom !== M.route.nom ? { nom: 'bureau', arg: '' } : r
}
let attente = 0
const ecrire = () => { clearTimeout(attente); if (M.e && M.id) void S.sauver(M.id, M.e) }
function poser(e: Etat): void { M.e = e; prevenir(); clearTimeout(attente); attente = window.setTimeout(ecrire, 300) }
addEventListener('pagehide', ecrire)
function essayer<T>(f: (e: Etat) => T): T | null {
  if (!M.e) return null
  const copie = structuredClone(M.e)
  try { const r = f(copie); M.erreur = null; poser(copie); return r } catch (x) { console.error(x); M.erreur = `Une erreur a interrompu cette action (${(x as Error).message}). Votre partie n’a pas changé.`; prevenir(); return null }
}
export function faire(a: Action): Suite {
  const avant = M.e?.mode, r = essayer(e => agir(e, a)) ?? { refus: M.erreur ?? 'Rien n’a changé.' }
  if (M.e && M.e.mode !== avant) {
    if (M.e.mode === 'crise') { M.irruption = true; prevenir() } // on laisse lire la réponse en cours ; un huissier attend à la porte
    else if (M.e.mode !== 'semaine') suivreMode()
  }
  return r
}
export const campagne = (id: string): Suite => essayer(e => faireCampagne(e, id)) ?? { refus: M.erreur ?? '' }
export function passer(): void {
  const avant = M.e?.semaine, mode = M.e?.mode
  if (essayer(e => { avancer(e); return true }) === null || !M.e) return
  if (M.e.semaine !== avant) { void S.photographier(M.id, M.e); M.fils.clear() }
  if (mode === 'crise' && M.e.mode === 'semaine') { if (M.route.nom !== 'crise') aller('bilan', [...M.e.clos].reverse().find(c => c.crise)?.no ?? ''); return } // l'écran de crise montre le bilan
  if (mode === 'crise' && M.e.mode === 'crise') M.fils.clear() // un nouveau jour : les ordres d'hier restent dans la liste
  if (M.e.mode === 'semaine') aller(M.e.semaine !== avant ? 'lundi' : 'parlement'); else suivreMode()
}
export function suivreMode(): void { M.irruption = false; const m = M.e?.mode; aller(m === 'crise' || m === 'veille' || m === 'vote' || m === 'fin' ? m : 'bureau') }
const ouvrir = (id: string, e: Etat) => { M.id = id; M.fils.clear(); M.irruption = false; M.erreur = null; M.tue = null; poser(completer(e)) }
const nouvelId = () => 'p' + Date.now().toString(36)
export function commencer(o: Options): void { ouvrir(nouvelId(), nouvellePartie(o)); void S.photographier(M.id, M.e!); aller('lundi') }
export function reprendre(id: string, e: Etat): void { ouvrir(id, structuredClone(e)); suivreMode() }
export async function importerPartie(t: string): Promise<void> { const e = await S.importer(t); ouvrir(nouvelId(), e); void S.photographier(M.id, e); suivreMode() }
export async function revenir(id: string, i: S.Instantane): Promise<void> { await S.rembobiner(id, i.semaine); ouvrir(id, structuredClone(i.etat)); suivreMode() }
export const dire = (cle: string, ...l: Replique[]) => { M.fils.set(cle, [...(M.fils.get(cle) ?? []), ...l.filter(x => x.t || x.r)]); prevenir() }
