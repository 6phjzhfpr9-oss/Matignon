import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { C, GROUPES, nombre, sieges, temps, typo } from '../moteur/index.ts'
import type { Etat } from '../moteur/index.ts'
import { portrait } from './decors/trame.js'
import { photo } from './decors/presse.js'
import { visage } from './visages.ts'
import { lienDe, M } from './magasin.ts'
import type { Replique } from './magasin.ts'

// Les dessins lourds passent un par un, pour ne jamais bloquer un clic.
const file: (() => void)[] = []; let enCours = false, aveugle = false
function plusTard(f: () => void): void { if (aveugle) return; file.push(f); if (enCours) return; enCours = true; const suite = () => { const g = file.shift(); if (!g) { enCours = false; return } try { g() } catch (x) { console.warn('Dessin impossible', x); aveugle = true; file.length = 0 } requestAnimationFrame(suite) }; requestAnimationFrame(suite) }
function useLargeur(r: { current: HTMLElement | null }): number { const [l, f] = useState(0); useLayoutEffect(() => { const x = r.current!; const o = new ResizeObserver(() => f(Math.round(x.clientWidth))); o.observe(x); f(Math.round(x.clientWidth)); return () => o.disconnect() }, []); return l }

export interface Personnage { nom: string; genre: 'm' | 'f'; age: number }
export function Portrait({ qui, haut, nuit, zoom, pas, atelier }: { qui: Personnage; haut?: number; nuit?: boolean; zoom?: number; pas?: number; atelier?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null), l = useLargeur(r)
  useEffect(() => { let vif = true; const c = r.current; if (c && l) plusTard(() => { if (vif) portrait(c, visage(qui.nom, qui.genre, qui.age, atelier ? 'atelier' : 'ville'), { nuit, zoom, pas }) }); return () => { vif = false } }, [qui.nom, l, nuit, zoom])
  return <canvas ref={r} class="portrait" style={haut ? { height: haut + 'px' } : undefined} role="img" aria-label={`Portrait de ${qui.nom}`} />
}
export function Photo({ scene, graine }: { scene: string; graine: number }) {
  const r = useRef<HTMLCanvasElement>(null), l = useLargeur(r)
  useEffect(() => { let vif = true; const c = r.current; if (c && l) plusTard(() => { if (vif) photo(c, scene, graine, l) }); return () => { vif = false } }, [scene, graine, l])
  return <canvas ref={r} class="photo" aria-hidden="true" />
}

export function Puces<T extends string | number>({ choix, valeur, change, nom }: { choix: { id: T; nom: string; titre?: string; off?: boolean }[]; valeur: T | T[] | undefined; change: (x: T) => void; nom: string }) {
  return <div class="puces" role="group" aria-label={nom}>{choix.map(c => <button key={c.id} type="button" disabled={c.off} title={c.titre} aria-pressed={Array.isArray(valeur) ? valeur.includes(c.id) : valeur === c.id} onClick={() => change(c.id)}>{c.nom}</button>)}</div>
}
export const Rang = ({ nom, children }: { nom: string; children: ComponentChildren }) => <div class="l"><span>{nom}</span>{children}</div>
export const Feuille = ({ large, children, etroite }: { large?: boolean; etroite?: boolean; children: ComponentChildren }) => <article class={'feuille' + (large ? ' large' : '') + (etroite ? ' etroite' : '')}>{children}</article>
export const Lien = ({ vers, arg, children, ...p }: { vers: string; arg?: string | number; children: ComponentChildren; class?: string; 'aria-current'?: 'page' }) => <a href={lienDe(vers, arg)} {...p}>{children}</a>
// Branché au démarrage : le dessin des retombées vit avec les autres repères.
export const dessinRetombees: { f: ((x: Replique) => ComponentChildren) | null } = { f: null }
export function Fil({ cle, dessin }: { cle: string; dessin?: (x: Replique) => ComponentChildren }) {
  const l = M.fils.get(cle) ?? [], fin = useRef<HTMLDivElement>(null), n = useRef(l.length)
  useEffect(() => { if (l.length > n.current) fin.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); n.current = l.length })
  return <div class="fil" aria-live="polite">{l.map((x: Replique, i) => <div key={i} class={x.r ? 'r' : x.c} ref={i === l.length - 1 ? fin : undefined}>{x.r ? (dessin ?? dessinRetombees.f)?.(x) : <p>{x.t}</p>}</div>)}</div>
}
export function Demis({ e }: { e: Etat }) {
  const t = temps(e), max = e.mode === 'crise' ? 3 : Math.max(20, Math.ceil(t)), prises = max - t
  return <span class="dj" role="img" aria-label={`Il reste ${nombre(t, t % 1 ? 1 : 0)} demi-journées sur ${max}`}>{Array.from({ length: max }, (_, i) => <i key={i} class={prises >= i + 1 ? 'p' : prises > i ? 'm' : ''} />)}</span>
}

// Courbes : un repère, des séries nommées au bout de la ligne, une lecture au survol. Le trait et la forme distinguent autant que la couleur.
export interface Serie { nom: string; valeurs: number[]; genre: 0 | 1 | 2 }
const TRAITS = [{ c: '#7A2E3A', d: '' }, { c: '#4F6D8A', d: '7 5' }, { c: '#A6762B', d: '2 4' }]
export function Courbe({ series, etiquettes, longues, seuil, unite = '', titre, source, d = 0, haut = 280 }: { series: Serie[]; etiquettes: string[]; longues: string[]; seuil?: { y: number; nom: string }; unite?: string; titre: string; source: string; d?: number; haut?: number }) {
  const r = useRef<HTMLDivElement>(null), W = useLargeur(r), [i, pointe] = useState<number | null>(null)
  const n = etiquettes.length, tout = series.flatMap(s => s.valeurs).concat(seuil ? [seuil.y] : []), brutMin = Math.min(...tout), brutMax = Math.max(...tout), ecart = Math.max(brutMax - brutMin, d ? .4 : 4)
  const pas = [.1, .2, .25, .5, 1, 2, 5, 10, 20, 25, 50].find(p => ecart / p <= 5.2) ?? 100, bas = Math.floor((brutMin - ecart * .08) / pas) * pas, hautY = Math.ceil((brutMax + ecart * .08) / pas) * pas
  const g = 46, dr = 138, t = 12, b = 32, X = (k: number) => g + (n < 2 ? 0 : (W - g - dr) * k / (n - 1)), Y = (v: number) => t + (haut - t - b) * (1 - (v - bas) / (hautY - bas || 1))
  const lignes: number[] = []; for (let v = bas; v <= hautY + 1e-9; v += pas) lignes.push(Math.round(v * 100) / 100)
  const tous = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((W - g - dr) / 62))))
  // Les noms de fin de ligne s'écartent s'ils se touchent.
  const bouts = [...series.map((s, k) => ({ y: Y(s.valeurs.at(-1)!), t: `${s.nom}, ${nombre(s.valeurs.at(-1)!, d)}`, k })), ...(seuil ? [{ y: Y(seuil.y), t: seuil.nom, k: -1 }] : [])].sort((a, z) => a.y - z.y)
  for (let k = 1; k < bouts.length; k++) if (bouts[k]!.y - bouts[k - 1]!.y < 18) bouts[k]!.y = bouts[k - 1]!.y + 18
  return <figure><figcaption>{typo(titre)}</figcaption><div ref={r}>{W > 0 && <svg viewBox={`0 0 ${W} ${haut}`} style={{ height: haut + 'px' }} role="img" aria-label={series.map(s => `${s.nom} : de ${nombre(s.valeurs[0]!, d)} à ${nombre(s.valeurs.at(-1)!, d)}`).join('. ')}
    onPointerMove={ev => { const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left; pointe(Math.max(0, Math.min(n - 1, Math.round((x - g) / (W - g - dr) * (n - 1) || 0)))) }} onPointerLeave={() => pointe(null)}>
    {lignes.map(v => <g key={v}><line x1={g} x2={W - dr} y1={Y(v)} y2={Y(v)} stroke="#B9C6D4" stroke-width=".7" /><text x={g - 8} y={Y(v) + 5} text-anchor="end">{nombre(v, pas < 1 ? (pas < .25 || pas === .25 ? 2 : 1) : 0)}</text></g>)}
    {seuil && <line x1={g} x2={W - dr} y1={Y(seuil.y)} y2={Y(seuil.y)} stroke="#14243A" stroke-width="1.3" />}
    {etiquettes.map((m, k) => (n - 1 - k) % tous === 0 && <text key={k} x={X(k)} y={haut - 8} text-anchor="middle">{m}</text>)}
    {i !== null && <line x1={X(i)} x2={X(i)} y1={t} y2={haut - b} stroke="#14243A" stroke-width=".8" />}
    {series.map((s, k) => { const T = TRAITS[s.genre]!; return <g key={k}><path d={s.valeurs.map((v, j) => `${j ? 'L' : 'M'}${X(j).toFixed(1)} ${Y(v).toFixed(1)}`).join('')} fill="none" stroke={T.c} stroke-width="2.2" stroke-dasharray={T.d} />{s.valeurs.map((v, j) => (n <= 16 || j === i || j === n - 1) && (s.genre ? <rect key={j} x={X(j) - 4} y={Y(v) - 4} width="8" height="8" fill="#fff" stroke={T.c} stroke-width="2" /> : <circle key={j} cx={X(j)} cy={Y(v)} r="4.6" fill={T.c} stroke="#fff" stroke-width="1.5" />))}</g> })}
    {bouts.map(x => <text key={x.t} x={W - dr + 14} y={x.y + 5}>{x.t}</text>)}
  </svg>}</div><p class="note9" aria-live="polite">{i === null ? source : `${longues[i]} : ${series.map(s => `${s.nom.toLowerCase()} ${nombre(s.valeurs[i]!, d)}${unite}`).join(', ')}.`}</p></figure>
}

// L'hémicycle à plat : un siège, un point. marque(i, groupe) donne la classe du siège.
export const placesHemi = (() => { const R = 12, pl: [number, number][] = [], som = Array.from({ length: R }, (_, k) => .4 + k * .052).reduce((a, b) => a + b); let reste = 577; for (let k = 0; k < R; k++) { const r = .4 + k * .052, m = k === R - 1 ? reste : Math.round(577 * r / som); reste -= m; for (let j = 0; j < m; j++) pl.push([Math.PI * j / (m - 1), r]) } return pl.sort((a, b) => a[0] - b[0] || a[1] - b[1]) })()
export function Hemi({ classes, sombre, libelle }: { classes: string[]; sombre?: boolean; libelle: string }) {
  return <svg class={'hemi' + (sombre ? ' nuit' : '')} viewBox="0 0 1000 512" role="img" aria-label={libelle}>{placesHemi.map(([a, r], i) => <circle key={i} cx={(500 - Math.cos(a) * r * 505).toFixed(1)} cy={(500 - Math.sin(a) * r * 495).toFixed(1)} r="8.6" class={classes[i] ?? 'vide'} />)}</svg>
}
export const suiteSieges = (e: Etat, f: (g: string, n: number) => string[]): string[] => GROUPES.flatMap(g => { const n = sieges(e, g), l = f(g, n); return Array.from({ length: n }, (_, i) => l[i] ?? '') })
export const Bloc = ({ g }: { g: string }) => <span class={'bloc ' + blocDe(g)} aria-hidden="true" />
export const blocDe = (g: string) => { const b = C.groupes[g]!.bloc; return b === 'centre' ? 'pivot' : b }
export const useCalcul = useMemo
