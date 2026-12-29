import { describe, expect, test } from 'vitest'
import { agir, aDecider, avancer, C, calendrier, compter, dateDe, dateFr, GROUPES, lire, moyens, pourvus, seuilCensure, sieges } from '../moteur/index.ts'
import type { Etat } from '../moteur/index.ts'
import { deposer, scruterMotion, voteMotion } from '../moteur/parlement.ts'
import { recalculerPop } from '../moteur/monde.ts'
import { budgetNeutre } from '../moteur/budget.ts'
import { etatNeuf } from '../outils/verifier.ts'

const copie = (e: Etat) => structuredClone(e)
const med = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!
function motions(prep: (e: Etat) => void, n = 60): number[] {
  return Array.from({ length: n }, (_, i) => { const e = etatNeuf(i + 1); prep(e); return scruterMotion(e, e.motion!).voix })
}
const sur493 = (e: Etat) => { const t = e.textes.find(t => t.type === 'plfss')!; t.etape = 'an'; deposer(e, 'gauche', 'essai', t.id) }

describe('Assemblée nationale', () => {
  test('577 sièges, et la majorité absolue des sièges pourvus', () => {
    const e = etatNeuf(), v = lire(e, 'pa.vacants')
    expect(pourvus(e) + v).toBe(577); expect(seuilCensure(e)).toBe(Math.floor(pourvus(e) / 2) + 1)
    e.v['pa.sieges:ap']! -= 1; e.v['pa.vacants']! += 1; expect(seuilCensure(e)).toBe(Math.floor((577 - v - 1) / 2) + 1)
  })
  test('aucun groupe ne donne plus de voix que de sièges', () => { for (let i = 0; i < 40; i++) { const e = etatNeuf(i); sur493(e); const r = scruterMotion(e, e.motion!); for (const g of GROUPES) { expect(r.groupes[g]).toBeLessThanOrEqual(sieges(e, g)); expect(r.groupes[g]).toBeGreaterThanOrEqual(0) } expect(Object.values(r.groupes).reduce((a, b) => a + b, 0)).toBe(r.voix) } })
  test('un 49.3 sans aucune négociation fait tomber le gouvernement, comme en décembre 2024', () => { const m = med(motions(sur493)); expect(m).toBeGreaterThan(300); expect(m).toBeLessThan(345) })
  test('avec un accord de non-censure à gauche, la motion échoue de peu, comme en octobre 2025', () => {
    const m = med(motions(e => { e.v['pa.gr.relation:ptp'] = -8; e.pactes.push({ ref: 'chef:ptp', jusqua: 99, objet: 'abstention', force: 26 }); sur493(e) })); expect(m).toBeGreaterThan(245); expect(m).toBeLessThan(288)
  })
  test('la gauche ne vote pas une motion du bloc patriote', () => { const e = etatNeuf(3); deposer(e, 'patriote', 'essai'); const r = scruterMotion(e, e.motion!); for (const g of ['riposte', 'front', 'ecolos', 'ptp']) expect(r.groupes[g]).toBeLessThan(6); expect(r.tombe).toBe(false) })
  test('une motion adoptée met fin à la partie', () => { const e = etatNeuf(4); for (const g of GROUPES) e.v['pa.gr.relation:' + g] = -90; sur493(e); expect(voteMotion(e).tombe).toBe(true); avancer(e); expect(e.mode).toBe('fin'); expect(e.fin!.type).toBe('censure'); expect(e.fin!.voix).toBeGreaterThanOrEqual(e.fin!.seuil!) })
  test('une motion rejetée fait passer le texte', () => { const e = etatNeuf(4); for (const g of GROUPES) e.v['pa.gr.relation:' + g] = 80; sur493(e); expect(voteMotion(e).tombe).toBe(false); avancer(e); expect(e.mode).toBe('semaine'); expect(e.textes.find(t => t.type === 'plfss')!.etape).toBe('senat') })
  test('hors budget, un seul 49.3 par session', () => {
    const e = etatNeuf(2); agir(e, { type: 'reforme', reforme: { id: C.reformes.reformes[0]!.id, orientation: C.reformes.reformes[0]!.orientations[0]!.id, portee: 'prudente', voie: C.reformes.voies.find(v => v.vote)!.id } })
    const t = e.textes.find(t => t.type === 'loi')!; expect(moyens(e, t).some(m => m.id === '493')).toBe(true); e.v['pa.joker493'] = 0; expect(moyens(e, t).some(m => m.id === '493')).toBe(false)
  })
})
describe('Calendrier budgétaire', () => {
  test('dépôt au plus tard le premier mardi d’octobre, délais de vingt, quarante, cinquante et soixante-dix jours', () => {
    for (const an of [2028, 2029, 2030, 2031]) {
      const c = calendrier(an), j = (s: number) => dateDe(s).getTime() / 864e5
      expect(dateDe(c.plf).getUTCMonth()).toBeGreaterThanOrEqual(8); expect(j(c.anS) - j(c.plfss)).toBeLessThanOrEqual(28); expect(j(c.anP) - j(c.plf)).toBeGreaterThanOrEqual(35); expect(j(c.finP) - j(c.plf)).toBeLessThanOrEqual(84); expect(dateDe(c.finP).getUTCMonth()).toBe(11)
    }
  })
  test('la partie commence le lundi 4 septembre 2028', () => { expect(dateFr(0, 0, true)).toBe('lundi 4 septembre 2028') })
  test('un texte que l’on n’a pas tranché est mis aux voix', () => { const e = etatNeuf(8); for (let i = 0; i < 40 && !(aDecider(e).length && e.mode === 'semaine'); i++) { if (e.mode === 'semaine') e.situations = []; avancer(e); if (e.mode === 'fin') return } const t = aDecider(e)[0]!; expect(t).toBeTruthy(); avancer(e); expect(t.etape).not.toBe('an') })
})
describe('Comptes publics', () => {
  test('ne rien changer laisse filer le déficit', () => { const e = etatNeuf(), c = compter(e, budgetNeutre(), []); expect(c.effortMd).toBe(0); expect(c.deficit).toBeGreaterThan(lire(e, 'bu.depenses') - lire(e, 'bu.recettes')) })
  test('économies et recettes s’additionnent', () => { const e = etatNeuf(), b = budgetNeutre(); b.missions.defense = -2; b.recettes.niches = 1; const c = compter(e, b, []); expect(c.economies).toBeCloseTo(2); expect(c.nouvelles).toBeCloseTo(C.recettes.find(r => r.id === 'niches')!.gain); expect(c.deficit).toBeLessThan(compter(e, budgetNeutre(), []).deficit) })
  test('un volet déposé ne se modifie plus', () => { const e = etatNeuf(); for (const t of e.textes) t.etape = 'an'; expect(agir(e, { type: 'budget', volet: 'recettes', id: 'niches', valeur: 1 }).refus).toBeTruthy() })
})
describe('Popularité', () => {
  const jusquAuMois = (e: Etat) => { const m = dateDe(e.semaine).getUTCMonth(); for (let i = 0; i < 6 && dateDe(e.semaine).getUTCMonth() === m && e.mode !== 'fin'; i++) { e.situations = []; e.mode = 'semaine'; e.crise = null; e.motion = null; avancer(e) } }
  const poser = (e: Etat, x: number) => { for (const c in C.categories) { e.v['op.cat.' + c] = x; e.ancres[c] = x } e.v['op.ralliement'] = 0; recalculerPop(e) }
  test('sous dix pour cent au baromètre du mois, le président demande la démission', () => { const e = etatNeuf(9); poser(e, 5); e.v['pa.motions_restantes'] = 0; jusquAuMois(e); expect(e.barometres.at(-1)!.pop).toBeLessThan(10); expect(e.fin?.type).toBe('demission') })
  test('entre deux baromètres, une popularité très basse ne renvoie pas', () => { const e = etatNeuf(9); poser(e, 5); e.v['pa.motions_restantes'] = 0; avancer(e); expect(e.barometres.length).toBe(0); expect(e.mode).not.toBe('fin') })
  test('au-dessus de dix, on ne tombe pas par la rue', () => { const e = etatNeuf(10); poser(e, 22); e.v['op.colere'] = 100; e.v['pa.motions_restantes'] = 0; jusquAuMois(e); expect(e.mode).not.toBe('fin') })
  test('la popularité est la moyenne pondérée des catégories', () => { const e = etatNeuf(1); poser(e, 40); expect(lire(e, 'op.pop')).toBeCloseTo(40, 5) })
})
test('une action n’est jamais acceptée sans temps', () => { const e = etatNeuf(3); e.v['pm.temps'] = 0; const s = e.situations[0]!; expect(agir(copie(e), { type: 'geste', no: s.no, geste: { verbe: 'recevoir', cible: Object.keys(C.situations.find(m => m.id === s.id)!.acteurs)[0], ton: 'franc' } }).refus).toBeTruthy(); expect(agir(copie(e), { type: 'initiative', id: 'repos' }).refus).toBeTruthy() })
