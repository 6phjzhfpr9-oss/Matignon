import { expect, test } from 'vitest'
import { estimer } from '../moteur/index.ts'
import { exporter, importer } from '../interface/sauvegarde.ts'
import { partieRobot } from '../outils/robots.ts'
import { etatNeuf } from '../outils/verifier.ts'

test('une partie exportée puis importée est la même, au caractère près', async () => {
  const e = partieRobot(21, 'tacticien', 30), t = await exporter(e)
  expect(t.startsWith('MATIGNON1:')).toBe(true)
  expect(JSON.stringify(await importer(t))).toBe(JSON.stringify(e))
  // Un courriel coupe les lignes : le texte reste lisible.
  expect((await importer(t.replace(/(.{76})/g, '$1\n'))).semaine).toBe(e.semaine)
})
test('un texte étranger ou coupé est refusé avec une phrase claire', async () => {
  await expect(importer('bonjour')).rejects.toThrow('n’est pas une partie')
  const t = await exporter(etatNeuf(1))
  await expect(importer(t.slice(0, 400))).rejects.toThrow('incomplet')
})
test('estimer un vote ne change rien à la partie', () => {
  const e = etatNeuf(6), avant = JSON.stringify(e)
  for (const t of e.textes) { const x = estimer(e, t); expect(x.pour[0]).toBeLessThanOrEqual(x.pour[1]) }
  expect(JSON.stringify(e)).toBe(avant)
})
