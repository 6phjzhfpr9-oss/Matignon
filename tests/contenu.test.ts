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
    const ecrit = new RegExp(`(ecrire|bouger|vers)\\(e, '${n}|e\\.v\\['${n}[:']?[^\\]]*\\] ?[-+]?=[^=]|(?:["'\`]|>> |// |, )${n}(:[\\w{}$.]+)? ?[-+*=]`).test(tout)
    if (v.id.startsWith('op.cat.')) { expect(usages).toBeGreaterThan(0); continue } // lues et écrites ensemble, catégorie par catégorie
    if (usages < 2 || !ecrit) orphelines.push(`${v.id} (${usages} usages, ${ecrit ? 'modifiée' : 'jamais modifiée'})`)
  }
  expect(orphelines).toEqual([])
})
test('assez de matière : des dossiers différents, chacun avec plusieurs déroulés et plusieurs fins', () => {
  expect(C.situations.length).toBeGreaterThanOrEqual(120)
  for (const m of C.situations) { expect(m.deroules.length, m.id).toBeGreaterThanOrEqual(2); expect(m.issues.length, m.id).toBeGreaterThanOrEqual(4); expect(m.sources.length, m.id).toBeGreaterThan(0); expect(m.reel.length, m.id).toBeGreaterThan(0) }
})
test('les noms ne se répètent pas', () => { const n = [...C.deputes, ...C.personnes, ...C.ministrables].map(x => x.nom); expect(new Set(n).size).toBe(n.length) })
