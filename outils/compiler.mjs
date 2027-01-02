// Lit contenu/ (YAML, tableaux, textes) et produit un seul fichier que le moteur charge.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { parse } from 'yaml'
import { lireFiches } from './fiche.mjs'
const R = new URL('../contenu/', import.meta.url)
const lire = f => readFileSync(new URL(f, R), 'utf8')
const yaml = f => { try { return parse(lire(f)) } catch (x) { throw new Error(`${f} : ${x.message}`) } }
const lignes = (f, champs) => lire(f).split('\n').filter(l => l.trim() && !l.startsWith('#')).map((l, i) => {
  const p = l.split('|').map(x => x.trim())
  if (p.length !== champs.length) throw new Error(`${f}, ligne utile ${i + 1} : ${p.length} champs au lieu de ${champs.length}`)
  return Object.fromEntries(champs.map((c, j) => [c, p[j]]))
})
const [tete, ...reg] = lire('registre.tsv').trimEnd().split('\n').map(l => l.split('\t'))
const registre = reg.map(l => { const o = Object.fromEntries(tete.map((c, i) => [c, l[i] ?? ''])); return { id: o.id, nom: o.nom, forme: o.forme, min: +o.min, max: +o.max, valeur: +o.valeur } })
const nombre = (o, ...c) => { for (const k of c) o[k] = +o[k]; return o }
// Un dossier par bloc ; ce qui n'est pas écrit prend ici sa valeur courante.
const lien = x => /^\w\w:/.test(x) ? `https://${x.slice(0, 2)}.wikipedia.org/wiki/${encodeURIComponent(x.slice(3).replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':')}` : x
const situations = readdirSync(new URL('dossiers/', R)).filter(f => /\.(yaml|txt)$/.test(f)).sort().flatMap(f => (f.endsWith('.txt') ? lireFiches(lire('dossiers/' + f), f) : yaml('dossiers/' + f)).map(s => ({
  famille: f.replace(/\.\w+$/, ''), scene: 'palais', duree: 5, alertes: [], notes: [], ...s, sources: (s.sources ?? []).map(lien),
})))
const doublon = situations.map(s => s.id).find((x, i, a) => a.indexOf(x) !== i)
if (doublon) throw new Error('Deux situations portent le nom ' + doublon)
const contenu = {
  registre, situations, ...yaml('monde.yaml'), lieux: yaml('lieux.yaml'), pays: yaml('pays.yaml'),
  conversation: yaml('conversation.yaml'),
  niveaux: yaml('niveaux.yaml'), dotations: yaml('budget.yaml'), entretiens: yaml('entretiens.yaml'),
  reformes: yaml('reformes.yaml'), initiatives: yaml('initiatives.yaml'), crise: yaml('crise.yaml'),
  presse: yaml('presse.yaml'), courriers: yaml('courriers.yaml'), creation: yaml('creation.yaml'), recit: yaml('recit.yaml'),
  deputes: lignes('deputes.txt', ['nom', 'genre', 'age', 'groupe', 'dep', 'caractere', 'enjeux', 'bio']).map((d, i) => ({ ...nombre(d, 'age'), id: 'd' + i, enjeux: d.enjeux.split(';').map(x => x.trim()) })),
  personnes: lignes('personnes.txt', ['id', 'nom', 'genre', 'age', 'role', 'caractere', 'bio']).map(p => nombre(p, 'age')),
  ministrables: lignes('ministrables.txt', ['nom', 'genre', 'age', 'parti', 'postes', 'competence', 'loyaute', 'ambition', 'dossier', 'bio', 'note']).map((m, i) => ({ ...nombre(m, 'age', 'competence', 'loyaute', 'ambition', 'dossier'), id: 'm' + i, postes: m.postes.split(',') })),
}
// Les variantes s'ajoutent aux listes désignées par leur chemin.
for (const [chemin, ajouts] of Object.entries(yaml('variantes.yaml'))) {
  let o = contenu
  for (const p of chemin.split('.')) o = Array.isArray(o) ? o.find(x => x.id === p) : o?.[p]
  if (!Array.isArray(o)) throw new Error('variantes.yaml : liste introuvable, ' + chemin)
  for (const x of ajouts) { if (o.includes(x)) throw new Error(`variantes.yaml : phrase en double dans ${chemin}, « ${x} »`); o.push(x) }
}
mkdirSync(new URL('../moteur/genere/', import.meta.url), { recursive: true })
writeFileSync(new URL('../moteur/genere/contenu.json', import.meta.url), JSON.stringify(contenu))
console.log(`Contenu : ${registre.length} variables, ${situations.length} situations, ${contenu.reformes.reformes.length} réformes, ${contenu.deputes.length} députés.`)
