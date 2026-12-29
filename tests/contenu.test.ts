import { expect, test } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { verifier } from '../outils/verifier.ts'
import { C, VARS } from '../moteur/index.ts'

test('le contenu est valide de bout en bout', () => { expect(verifier()).toEqual([]) }, 30000)
test('chaque variable du registre est lue et modifiée par le jeu', () => {
  const R = new URL('../', import.meta.url), lire = (d: string): string => readdirSync(new URL(d, R), { withFileTypes: true }).filter(f => f.name !== 'genere' && f.name !== 'registre.tsv').map(f => (f.isDirectory() ? lire(d + f.name + '/') : readFileSync(new URL(d + f.name, R), 'utf8'))).join('\n')
  const code = lire('moteur/'), tout = code + lire('contenu/') + lire('interface/'), orphelines: string[] = []
  for (const v of VARS.values()) {
    if (v.forme === 'liste') continue
    const n = v.id.replace(/\./g, '\\.'), usages = (tout.match(new RegExp(`(?<![\\w.])${n}(?![\\w])`, 'g')) ?? []).length
    const ecrit = new RegExp(`(ecrire|bouger|vers)\\(e, '${n}|e\\.v\\['${n}[:']?[^\\]]*\\] ?[-+]?=[^=]|["'\`]${n}(:[\\w{}$.]+)? ?[-+*=]`).test(tout)
    if (v.id.startsWith('op.cat.')) { expect(usages).toBeGreaterThan(0); continue } // lues et écrites ensemble, catégorie par catégorie
    if (usages < 2 || !ecrit) orphelines.push(`${v.id} (${usages} usages, ${ecrit ? 'modifiée' : 'jamais modifiée'})`)
  }
  expect(orphelines).toEqual([])
})
test('assez de matière pour cinq heures', () => {
  expect(C.situations.length).toBeGreaterThanOrEqual(50); expect(C.leviers.verbes.length).toBeGreaterThanOrEqual(25)
  // Causes, complications et lieux multiplient chaque modèle.
  const variantes = C.situations.reduce((s, m) => s + m.causes.length * ((m.complications?.length ?? 0) + 1) * (m.ou ? C.lieux.filter(l => l.t.includes(m.ou!)).length : m.pays ? C.pays.filter(p => p.t.includes(m.pays!)).length : 1) * 3, 0)
  expect(variantes).toBeGreaterThan(5000)
})
test('les noms ne se répètent pas', () => { const n = [...C.deputes, ...C.personnes, ...C.ministrables].map(x => x.nom); expect(new Set(n).size).toBe(n.length) })
