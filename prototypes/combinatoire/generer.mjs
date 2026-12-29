// Preuve de principe : combine les briques sous contraintes, compte les cas valides, en tire quelques-uns.
import { readFileSync } from 'node:fs'
const B = JSON.parse(readFileSync(new URL('./briques.json', import.meta.url)))
const inter = (a, b) => a.some(x => b.includes(x))
const ok = (b, arch) => !(b.sauf ?? []).includes(arch.id)

function* situations() {
  for (const A of B.archetypes) {
    const C = B.causes.filter(c => inter(c.t, A.causes) && ok(c, A))
    const L = B.lieux.filter(l => inter(l.t, A.lieux) && ok(l, A))
    const O = B.objets.filter(o => inter(o.t, A.objets))
    const X = B.complications.filter(x => inter(x.t, A.comp))
    for (const cause of C) for (const lieu of L) for (const objet of O) {
      if (objet.sites && !objet.sites.includes(lieu.id)) continue   // une filière n'existe que là où elle est implantée
      yield { A, cause, lieu, objet, X }
    }
  }
}
// Leviers utilisables dans une situation : verbe × cible × contrepartie × ton, filtrés par domaine
function leviers(A) {
  let n = 0
  for (const v of B.leviers.verbes) {
    if (v.dom && !v.dom.includes(A.dom)) continue
    n += v.vers.length * (v.contre ? B.leviers.contreparties.length : 1) * B.leviers.tons.length
  }
  return n
}
const parArch = {}; let noyaux = 0, sit = 0, sit2 = 0, dec = 0
const tous = []
for (const s of situations()) {
  const r = s.A.revel.length, i = B.intensites.length, x = s.X.length
  const n = r * i * (1 + x), n2 = r * i * (1 + x + x * (x - 1) / 2)
  noyaux++; sit += n; sit2 += n2; dec += n2 * leviers(s.A)
  parArch[s.A.titre] = (parArch[s.A.titre] ?? 0) + n2; tous.push(s)
}
const nb = Object.fromEntries(['archetypes','causes','lieux','objets','revelateurs','complications','intensites'].map(k => [k, B[k].length]))
const brut = Object.values(nb).reduce((a, b) => a * b, 1)
const f = n => n.toLocaleString('fr-FR').replace(/\u202f/g, ' ')
console.log('Briques', nb, 'total', Object.values(nb).reduce((a, b) => a + b))
console.log('Produit brut sans règles      :', f(brut))
console.log('Noyaux cohérents              :', f(noyaux))
console.log('Situations, 0 ou 1 complication :', f(sit), '(part du produit brut :', (100 * sit / brut).toFixed(3), '%)')
console.log('Situations, 0 à 2 complications :', f(sit2))
console.log('Situation × un premier levier   :', f(dec))
console.log('Par archétype', parArch)

// Tirage reproductible
let g = Number(process.argv[2] ?? 1958)
const alea = () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const tirer = l => l[Math.floor(alea() * l.length)]
const majus = t => t[0].toUpperCase() + t.slice(1)
const rendre = (p, c) => p.replace(/\{(\w+)\.(\w+)\}/g, (m, a, b) => { const v = c[a]?.[b]; if (v == null) throw new Error(`brique sans « ${b} » : ${m} ${JSON.stringify(c[a])}`); return v })
for (const a of B.archetypes) for (const id of a.revel) if (!B.revelateurs.some(r => r.id === id)) throw new Error('révélateur inconnu ' + id)
// contrôle : toutes les phrases de tous les noyaux se composent sans trou
for (const s of tous) for (const intensite of B.intensites) rendre(s.A.phrase, { ...s, intensite })
console.log('\nToutes les phrases se composent. Dix tirages :\n')
const vus = new Set()
while (vus.size < 10) {
  const s = tirer(tous.filter(t => !vus.has(t.A.id))); vus.add(s.A.id)
  const intensite = tirer(B.intensites), rid = tirer(s.A.revel), r = B.revelateurs.find(v => v.id === rid), x = tirer(s.X)
  console.log(`— ${s.A.titre} (${intensite.nom}). ${r.nom}.\n  ${majus(rendre(s.A.phrase, { ...s, intensite }))} ${x.txt}`)
}
