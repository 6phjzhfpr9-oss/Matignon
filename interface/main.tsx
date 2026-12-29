import { options, render } from 'preact'
import type { ComponentType } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import './style.css'
import * as D from './decors/scenes.js'
import { transition } from './decors/trame.js'
import { typo } from '../moteur/index.ts'
import type { Etat } from '../moteur/index.ts'
import { garder, lireRoute, M, prevenir, reprendre, useMagasin } from './magasin.ts'
import type { Route } from './magasin.ts'
import { Demis, dessinRetombees, Lien } from './composants.tsx'
import { aBandeau, Bandeau, EcranBilan, Retombees } from './ecrans/reperes.tsx'
import { Budget } from './ecrans/budget.tsx'
import { Depart, Gouvernement, Parties, Regles, Titre } from './ecrans/debut.tsx'
import { Bureau, Courrier, Dossiers, Lundi, titreDate, Une } from './ecrans/mois.tsx'
import { Dossier } from './ecrans/dossier.tsx'
import { Appel, Telephone } from './ecrans/contacts.tsx'
import { Agir, Equipe, Parlement } from './ecrans/pouvoir.tsx'
import { Carnet, Opinion } from './ecrans/savoir.tsx'
import { classesVeille, Crise, Fin, Irruption, Veille, Vote } from './ecrans/moments.tsx'

// La typographie française s'applique à tout ce qui s'affiche : espaces insécables, apostrophes courbes.
const propres = new Map<string, string>(), propre = (x: unknown) => { if (typeof x !== 'string' || x.length < 2) return x; let t = propres.get(x); if (t === undefined) { if (propres.size > 4000) propres.clear(); propres.set(x, t = typo(x)) } return t }
const avant = options.vnode
options.vnode = v => { const p = v.props as { children?: unknown } | null; if (p && typeof v.type === 'string') p.children = Array.isArray(p.children) ? p.children.map(propre) : propre(p.children); avant?.(v) }

type Decor = 'facade' | 'jour' | 'nuit' | 'hemi'
interface Ecran { C: ComponentType<any>; decor?: Decor; decal?: number; sombre?: boolean; nu?: boolean }
const ECRANS: Record<string, Ecran> = {
  titre: { C: Titre, decor: 'facade', nu: true }, regles: { C: Regles, decor: 'jour', decal: .3, nu: true }, parties: { C: Parties, decor: 'facade', decal: .3, nu: true }, depart: { C: Depart, nu: true }, gouvernement: { C: Gouvernement, nu: true },
  lundi: { C: Lundi, decor: 'jour', decal: .3 }, bureau: { C: Bureau, decor: 'jour', decal: -.11 }, dossiers: { C: Dossiers, decor: 'jour', decal: .3 }, dossier: { C: Dossier, decor: 'jour', decal: .3 }, bilan: { C: EcranBilan, decor: 'jour', decal: .3 }, courrier: { C: Courrier, decor: 'jour', decal: .3 }, presse: { C: Une },
  telephone: { C: Telephone }, appel: { C: Appel }, parlement: { C: Parlement }, budget: { C: Budget }, agir: { C: Agir, decor: 'jour', decal: .3 }, equipe: { C: Equipe },
  opinion: { C: Opinion, decor: 'jour', decal: .3 }, carnet: { C: Carnet, decor: 'jour', decal: .3 },
  crise: { C: Crise, decor: 'nuit', decal: .3 }, veille: { C: Veille, decor: 'hemi', decal: .17, sombre: true }, vote: { C: Vote, sombre: true }, fin: { C: Fin, decor: 'facade', decal: .3 },
}
const MENU: [string, string][] = [['bureau', 'Bureau'], ['dossiers', 'Dossiers'], ['parlement', 'Parlement'], ['budget', 'Budget'], ['agir', 'Agir'], ['telephone', 'Téléphone'], ['equipe', 'Équipe'], ['opinion', 'Opinion'], ['presse', 'Presse'], ['carnet', 'Carnet']]
const ACTIF: Record<string, string> = { dossier: 'dossiers', bilan: 'dossiers', courrier: 'bureau', lundi: 'bureau', appel: 'telephone' }

const decors: Partial<Record<string, any>> = {}
let scene: any = null, cleHemi = '', sansDecor = false
function decorer(canvas: HTMLCanvasElement, x: Ecran, e: Etat | null): void {
  if (sansDecor) return
  try {
    canvas.style.visibility = x.decor ? 'visible' : 'hidden'; canvas.classList.toggle('hemi', x.decor === 'hemi')
    scene ??= new (D as any).Scene3D(canvas)
    if (!x.decor) { scene.d = null; return }
    let k: string = x.decor
    if (k === 'hemi') { const c = classesVeille(e!), h = c.map(s => s[0]).join(''); if (h !== cleHemi) { decors.hemi?.s.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose?.() }); decors.hemi = (D as any).hemicycle(c); cleHemi = h } }
    const d = decors[k] ??= k === 'facade' ? (D as any).facade() : (D as any).bureau(k === 'nuit')
    const decal = innerWidth > 1000 ? x.decal ?? 0 : 0
    if (scene.d !== d || scene.decal !== decal || scene.H !== canvas.clientHeight) { scene.r.shadowMap.autoUpdate = true; scene.montre(d, decal) }
  } catch (y) { console.warn('Décor impossible', y); sansDecor = true; canvas.style.visibility = 'hidden' }
}
function Barre({ e, actif }: { e: Etat; actif: string }) {
  const bloque = e.mode !== 'mois'
  return <nav id="nav" aria-label="Menu du jeu"><Lien vers="titre" class="marque">Matignon</Lien>
    {MENU.map(([k, n]) => (!bloque || (e.mode === 'crise' && ['telephone', 'equipe', 'opinion', 'presse', 'carnet'].includes(k)) || (e.mode === 'fin' && ['opinion', 'presse', 'carnet'].includes(k))) && <Lien key={k} vers={k} {...(k === actif ? { 'aria-current': 'page' as const } : {})}>{n}{k === 'dossiers' && e.situations.length ? <small>{e.situations.length}</small> : null}</Lien>)}
    {e.mode === 'crise' && <Lien vers="crise" class="urgent" {...(actif === 'crise' ? { 'aria-current': 'page' as const } : {})}>Cellule de crise</Lien>}
    <span class="temps"><span>{titreDate(e)}</span>{e.mode === 'mois' && <Demis e={e} />}</span><Lien vers="parties">Partie</Lien></nav>
}
// Le temps que la trame couvre l'écran, le vote ou la veille gardent l'état qu'ils montraient.
const montrable = (nom: string, e: Etat | null) => nom === 'vote' ? !!e?.motion?.resultat : nom === 'veille' ? !!e?.motion : nom === 'fin' ? !!e?.fin : true
let fige: Etat | null = null
const ecranDe = (nom: string): Ecran => ECRANS[nom] ?? ECRANS.titre!
dessinRetombees.f = x => <Retombees r={x.r!} crise={x.crise} />
function App() {
  const m = useMagasin(), r = m.route, x = ecranDe(r.nom), toile = useRef<HTMLCanvasElement>(null), zone = useRef<HTMLElement>(null), e = montrable(r.nom, m.e) ? (fige = m.e) : fige
  useEffect(() => { decorer(toile.current!, x, e) })
  useEffect(() => { zone.current!.scrollTop = 0; zone.current!.focus({ preventScroll: true }) }, [r.nom, r.arg])
  const projeter = (f: ((p: (n: string) => [number, number] | null) => void) | null) => { requestAnimationFrame(() => { if (!scene) return; scene.apres = f && ((pr: any) => f(n => (scene.d?.ancres?.[n] ? pr(scene.d.ancres[n]) : null))); scene.demande() }) }
  const bande = !x.nu && aBandeau(e, r), nav = !!e && !x.nu && r.nom !== 'veille' && r.nom !== 'vote' && !(e.mode === 'veille')
  return <div class={'jeu' + (nav ? ' avec-barre' : '') + (bande ? ' avec-bandeau' : '')}><canvas id="scene" ref={toile} aria-hidden="true" />{nav && <Barre e={e!} actif={ACTIF[r.nom] ?? r.nom} />}
    <main id="ecran" ref={zone} tabIndex={-1} class={x.sombre || e?.mode === 'veille' ? 'sombre' : ''}>{m.erreur && <p class="erreur" role="alert">{m.erreur}</p>}<x.C key={r.nom} e={e} arg={r.arg} projeter={projeter} /></main>
    {bande && <Bandeau e={e!} route={r} />}
    {e && !x.nu && <Irruption e={e} />}<canvas id="voile" aria-hidden="true" /></div>
}

// La trame couvre l'écran quand on change de lieu ; d'un document à l'autre, on tourne juste la page.
const poserRoute = (r: Route) => { M.route = r; prevenir() }
function naviguer(): void {
  const r = garder(lireRoute())
  if ('#' + r.nom !== location.hash.split('/')[0]) { history.replaceState(null, '', '#' + r.nom + (r.arg ? '/' + r.arg : '')) }
  if (r.nom === M.route.nom && r.arg === M.route.arg) { prevenir(); return }
  const a = ecranDe(M.route.nom), b = ecranDe(r.nom)
  if (a.decor === b.decor && !!a.sombre === !!b.sombre && r.nom !== 'lundi') poserRoute(r)
  else (transition as any)(document.getElementById('voile'), a.sombre || b.sombre || b.decor === 'nuit' ? '#0A1A31' : '#14243A', () => poserRoute(r))
}
addEventListener('keydown', ev => { if (ev.key === 'Escape' && M.e && M.e.mode === 'mois' && !(ev.target as HTMLElement).closest('input,textarea,select')) location.hash = '#bureau' })
function lancer(d?: { id?: string; etat?: Etat }): void {
  if (d?.etat && d.id) reprendre(d.id, d.etat)
  M.route = garder(lireRoute())
  addEventListener('hashchange', naviguer)
  document.fonts.ready.then(() => { render(<App />, document.getElementById('app')!); (window as any).pret = true })
}
const chaud = (window as any).claude?.hot
if (chaud?.ready) chaud.ready(lancer); else lancer(chaud?.data)
chaud?.snapshot?.(() => (M.e ? { id: M.id, etat: M.e } : {}))
