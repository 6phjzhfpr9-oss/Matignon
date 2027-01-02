import { describe, expect, test } from 'vitest'
import { C, GROUPES, lire, VARS, avancer, agir } from '../moteur/index.ts'
import type { Etat } from '../moteur/index.ts'
import { partieRobot, STYLES } from '../outils/robots.ts'
import { etatNeuf } from '../outils/verifier.ts'

function sain(e: Etat): void {
  for (const n in e.v) { const x = e.v[n]!, d = VARS.get(n.split(':')[0]!) ?? VARS.get(n); if (!Number.isFinite(x)) throw new Error(n + ' = ' + x); if (d && (x < d.min - 1e-6 || x > d.max + 1e-6)) throw new Error(`${n} hors bornes : ${x}`) }
  if (e.situations.length > 9) throw new Error('trop de dossiers')
  const s = GROUPES.reduce((x, g) => x + e.v['pa.sieges:' + g]!, 0) + lire(e, 'pa.vacants'); if (s !== 577) throw new Error('sièges : ' + s)
  if (new Set(e.situations.map(s => s.id)).size !== e.situations.length) throw new Error('deux dossiers identiques')
}
describe('des parties entières', () => {
  for (const st of STYLES) test(`joueur ${st} : rien ne casse, l’état reste sain`, () => { for (let g = 1; g <= 4; g++) { const e = partieRobot(g * 97, st, 188, sain); sain(e); expect(e.mode === 'fin' || e.semaine >= 188).toBe(true); if (e.fin) { expect(e.fin.recit.length).toBeGreaterThan(1); expect(e.fin.recit.join(' ')).not.toMatch(/undefined|NaN|[{}]/) } } }, 60000)
})
test('même graine, mêmes gestes : même partie', () => { const a = partieRobot(11, 'tacticien', 40), b = partieRobot(11, 'tacticien', 40); expect(JSON.stringify(a)).toBe(JSON.stringify(b)) })
test('une partie reprise après sauvegarde continue à l’identique', () => {
  const a = etatNeuf(21); for (let i = 0; i < 3; i++) avancer(a)
  const b = JSON.parse(JSON.stringify(a)) as Etat
  for (let i = 0; i < 6; i++) { const s = a.situations[0]; if (s && a.mode === 'mois') for (const e of [a, b]) agir(e, { type: 'dossier', no: s.no, act: C.situations.find(m => m.id === s.id)!.actions[0]!.id }); avancer(a); avancer(b) }
  expect(JSON.stringify(b)).toBe(JSON.stringify(a))
})
test('une sauvegarde reste légère', () => { expect(JSON.stringify(partieRobot(5, 'tacticien', 100)).length).toBeLessThan(400_000) })
test('des parties de graines différentes ne se ressemblent pas', () => {
  const vues = [1, 2, 3, 4, 5].map(g => { const e = etatNeuf(g); return e.situations.map(s => s.id + s.lieu + s.pays + s.deroule).join() }); expect(new Set(vues).size).toBe(5)
})
