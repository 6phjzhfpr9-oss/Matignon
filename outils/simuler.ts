// Fait jouer des centaines de parties et résume : durée, fins, popularité, situations jamais vues.
// Usage : npm run simuler -- [parties par style] [styles séparés par des virgules]. NIVEAU=doux, moyen ou complet. Un processus par cœur.
import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { writeFileSync } from 'node:fs'
import { partieRobot, STYLES } from './robots.ts'
import type { Style } from './robots.ts'
import { C } from '../moteur/contenu.ts'
import type { NiveauId } from '../moteur/contenu.ts'

const NIVEAU = (process.env.NIVEAU ?? 'complet') as NiveauId
interface Bilan { st: Style; semaines: number; fin: string; pop: number[]; deficit: number; vues: Record<string, number>; causes: Record<string, number>; issues: Record<string, number>; classes: Record<string, number>; temps: number }
function jouer(g: number, st: Style): Bilan {
  const t0 = performance.now(), e = partieRobot(g * 31 + 7, st, 188, undefined, NIVEAU), issues: Record<string, number> = {}, classes: Record<string, number> = {}
  for (const f of e.faits) if (f.type === 'issue') issues[f.issue!] = (issues[f.issue!] ?? 0) + 1
  return { st, semaines: e.semaine, fin: e.fin?.type ?? 'en cours', pop: e.histoire['op.pop']!, deficit: e.v['bu.deficit']!, vues: Object.fromEntries(C.situations.map(s => [s.id, e.recus['modele:' + s.id]?.n ?? 0])), causes: e.causes, issues, classes, temps: performance.now() - t0 }
}
if (process.env.LOT) { const [a, b, s] = process.env.LOT.split(';') as [string, string, string]; const r: Bilan[] = []; for (const st of s.split(',') as Style[]) for (let g = +a; g < +b; g++) r.push(jouer(g, st)); process.send!(r, () => process.exit(0)) }
else {
  const N = +(process.argv[2] ?? 60), styles = (process.argv[3]?.split(',') as Style[]) ?? STYLES, K = Math.min(availableParallelism(), N), t0 = performance.now()
  const lots = await Promise.all(Array.from({ length: K }, (_, i) => new Promise<Bilan[]>((ok, non) => { const a = 1 + Math.floor(N * i / K), b = 1 + Math.floor(N * (i + 1) / K), p = fork(new URL(import.meta.url), { env: { ...process.env, LOT: `${a};${b};${styles.join(',')}` }, execArgv: process.execArgv }); p.on('message', m => ok(m as Bilan[])); p.on('error', non); p.on('exit', c => c && non(new Error('Une partie a échoué'))) })))
  const tout = lots.flat(), med = (l: number[], q = .5) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)] ?? 0
  const lignes: string[] = []; const dire = (t: string) => { console.log(t); lignes.push(t) }
  dire('style        durée méd. (q1–q3)  | fins                                                       | pop sem.10  25  50  100 | déficit | dossiers/sem')
  for (const st of styles) {
    const l = tout.filter(b => b.st === st), F: Record<string, number> = {}; for (const b of l) F[b.fin] = (F[b.fin] ?? 0) + 1
    const D = l.map(b => b.semaines), w = (n: number) => { const x = l.map(b => b.pop[n]).filter(x => x !== undefined) as number[]; return (x.length > 2 ? med(x).toFixed(0) : '–').padStart(4) }
    dire([st.padEnd(12), `${med(D)} (${med(D, .25)}–${med(D, .75)})`.padEnd(20), '| ' + Object.entries(F).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round(n / l.length * 100)} %`).join(', ').padEnd(58), '|      ', [10, 25, 50, 100].map(w).join(' '), '|', med(l.map(b => b.deficit)).toFixed(1).padStart(6), ' |', (l.reduce((s, b) => s + Object.values(b.vues).reduce((x, y) => x + y, 0), 0) / Math.max(1, D.reduce((a, b) => a + b, 0))).toFixed(2)].join(' '))
    const I: Record<string, number> = {}; let ti = 0; for (const b of l) for (const k in b.issues) { I[k] = (I[k] ?? 0) + b.issues[k]!; ti += b.issues[k]! }
    dire('   issues : ' + Object.entries(I).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round(n / ti * 100)} %`).join(', '))
    const Ca: Record<string, number> = {}; for (const b of l) for (const k in b.causes) Ca[k] = (Ca[k] ?? 0) + b.causes[k]! / b.semaines
    dire('   popularité par semaine et par cause : ' + Object.entries(Ca).map(([k, x]) => [k, x / l.length] as const).filter(([, x]) => Math.abs(x) > .004).sort((a, b) => a[1] - b[1]).map(([k, x]) => `${k} ${x.toFixed(2)}`).join(', '))
  }
  const vues: Record<string, number> = {}; for (const b of tout) for (const k in b.vues) vues[k] = (vues[k] ?? 0) + b.vues[k]!
  const l = Object.entries(vues).sort((a, b) => b[1] - a[1]), somme = l.reduce((s, x) => s + x[1], 0), sem = tout.reduce((s, b) => s + b.semaines, 0)
  dire(`\n${tout.length} parties, ${sem} semaines, ${((performance.now() - t0) / 1000).toFixed(0)} s (${(tout.reduce((s, b) => s + b.temps, 0) / sem).toFixed(1)} ms de calcul par semaine, robots compris).`)
  dire('Jamais vues : ' + (l.filter(x => !x[1]).map(x => x[0]).join(', ') || 'aucune'))
  dire('Les plus fréquentes : ' + l.slice(0, 8).map(([k, n]) => `${k} ${(n / somme * 100).toFixed(1)} %`).join(', ')); dire('Les plus rares : ' + l.slice(-10).map(([k, n]) => `${k} ${(n / somme * 100).toFixed(2)} %`).join(', '))
  if (process.env.RAPPORT) writeFileSync(process.env.RAPPORT, lignes.join('\n') + '\n')
}
