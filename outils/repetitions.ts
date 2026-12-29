// Quelles phrases reviennent trop souvent dans une longue partie ? Moyenne de passages par phrase sur cent semaines.
import { partieRobot } from './robots.ts'
import { journal } from '../moteur/texte.ts'
const n: Record<string, number> = {}, N = +(process.argv[2] ?? 6); let sem = 0
journal.note = t => { n[t] = (n[t] ?? 0) + 1 }
for (let g = 1; g <= N * 2 && sem < N * 100; g++) sem += partieRobot(g * 31 + 7, 'tacticien', 100).semaine
const l = Object.entries(n).map(([t, x]) => [t, x / sem * 100] as const).sort((a, b) => b[1] - a[1])
console.log(`${sem} semaines ; ${l.length} phrases vues ; plus de 6 fois : ${l.filter(x => x[1] > 6).length} ; plus de 4 fois : ${l.filter(x => x[1] > 4).length}`)
for (const [t, x] of l.slice(0, +(process.argv[3] ?? 45))) console.log(x.toFixed(1).padStart(5), t.slice(0, 110))
