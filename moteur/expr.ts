// Petit langage de calcul pour les fichiers de contenu : « 0.4 + (60 - id.infra) / 40 ».
// Aucun code n'est exécuté depuis les fichiers : seulement ces opérations.
export type Lecteur = (nom: string) => number
type Noeud = (l: Lecteur) => number

const FONCTIONS: Record<string, (...a: number[]) => number> = {
  min: Math.min, max: Math.max, abs: Math.abs, borne: (x, a, b) => Math.max(a!, Math.min(b!, x!)), arrondi: Math.round,
}
const JETONS = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-zÀ-ÿ_][\w.:À-ÿ]*)|(<=|>=|!=|[-+*/()<>=,]))/y

const memoire = new Map<string, Noeud>()
export const noms = new Map<string, string[]>()

export function compiler(texte: string): Noeud {
  const deja = memoire.get(texte)
  if (deja) return deja
  const j: { t: 'n' | 'i' | 'o'; v: string }[] = []
  JETONS.lastIndex = 0
  const fin = texte.trimEnd().length
  while (JETONS.lastIndex < fin) {
    const p = JETONS.lastIndex, m = JETONS.exec(texte)
    if (!m) throw new Error(`Expression illisible « ${texte} » vers « ${texte.slice(p, p + 12)} »`)
    j.push(m[1] ? { t: 'n', v: m[1] } : m[2] ? { t: 'i', v: m[2] } : { t: 'o', v: m[3]! })
  }
  const vus: string[] = []
  let i = 0
  const est = (v: string) => j[i]?.v === v && (i++, true)
  const exige = (v: string) => { if (!est(v)) throw new Error(`« ${v} » attendu dans « ${texte} »`) }
  const ou = (): Noeud => { let a = et(); while (est('ou')) { const x = a, y = et(); a = l => (x(l) || y(l) ? 1 : 0) } return a }
  const et = (): Noeud => { let a = non(); while (est('et')) { const x = a, y = non(); a = l => (x(l) && y(l) ? 1 : 0) } return a }
  const non = (): Noeud => { if (est('non')) { const x = non(); return l => (x(l) ? 0 : 1) } return comp() }
  const comp = (): Noeud => {
    const a = somme(), o = j[i]?.v
    if (o && ['<', '>', '=', '!=', '<=', '>='].includes(o)) {
      i++
      const b = somme()
      return { '<': (l: Lecteur) => +(a(l) < b(l)), '>': (l: Lecteur) => +(a(l) > b(l)), '=': (l: Lecteur) => +(a(l) === b(l)), '!=': (l: Lecteur) => +(a(l) !== b(l)), '<=': (l: Lecteur) => +(a(l) <= b(l)), '>=': (l: Lecteur) => +(a(l) >= b(l)) }[o]!
    }
    return a
  }
  const somme = (): Noeud => { let a = produit(); for (;;) { const x = a; if (est('+')) { const y = produit(); a = l => x(l) + y(l) } else if (est('-')) { const y = produit(); a = l => x(l) - y(l) } else return a } }
  const produit = (): Noeud => { let a = unaire(); for (;;) { const x = a; if (est('*')) { const y = unaire(); a = l => x(l) * y(l) } else if (est('/')) { const y = unaire(); a = l => x(l) / y(l) } else return a } }
  const unaire = (): Noeud => { if (est('-')) { const x = unaire(); return l => -x(l) } return atome() }
  const atome = (): Noeud => {
    if (est('(')) { const x = ou(); exige(')'); return x }
    const k = j[i++]
    if (!k) throw new Error(`Expression incomplète « ${texte} »`)
    if (k.t === 'n') { const n = +k.v; return () => n }
    if (k.t === 'i') {
      if (est('(')) {
        const f = FONCTIONS[k.v]
        if (!f) throw new Error(`Fonction inconnue « ${k.v} » dans « ${texte} »`)
        const a: Noeud[] = [ou()]
        while (est(',')) a.push(ou())
        exige(')')
        return l => f(...a.map(x => x(l)))
      }
      vus.push(k.v)
      return l => l(k.v)
    }
    throw new Error(`« ${k.v} » inattendu dans « ${texte} »`)
  }
  const r = ou()
  if (i < j.length) throw new Error(`Fin inattendue dans « ${texte} »`)
  memoire.set(texte, r)
  noms.set(texte, vus)
  return r
}
