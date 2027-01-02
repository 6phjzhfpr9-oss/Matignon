// Lit les dossiers écrits en texte simple (contenu/dossiers/*.txt). La notation est expliquée dans docs/ajouter-du-contenu.md.
import { parse } from 'yaml'
const SECTIONS = ['contexte', 'acteurs', 'deroules', 'actions', 'alertes', 'point', 'notes', 'issues', 'reel']
// « (condition) reste » : la condition est entre parenthèses équilibrées, en tête.
function condition(t) {
  t = t.trim(); if (t[0] !== '(') return [undefined, t]
  let n = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '(') n++; else if (t[i] === ')' && !--n) return [t.slice(1, i).trim(), t.slice(i + 1).trim()] }
  throw new Error('parenthèse ouverte : ' + t.slice(0, 60))
}
const net = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
const liste = t => (t ?? '').split(/,\s*(?=[a-z]+\.[a-z])/).map(x => x.trim()).filter(Boolean)
// « texte >> faits // registre // une // secret »
const registre = x => /^[a-z]+\.[a-z]/.test(x)
function effets(brut) { const t = brut.replace(/ >>$/, ''); let [texte, r = ''] = t.split(' >> '), [e, g, une, secret] = r.split('//').map(x => x.trim()); if (g && !registre(g) && !une) { une = g; g = '' } return net({ t: texte.trim(), e, g: liste(g), une, secret }) }
function reaction(t) { const [si, r] = condition(t); return net({ si, ...effets(r) }) }
const coupe = (t, sep) => { const i = t.indexOf(sep); if (i < 0) throw new Error(`« ${sep.trim()} » attendu : ${t.slice(0, 70)}`); return [t.slice(0, i).trim(), t.slice(i + sep.length).trim()] }
const options = l => { const o = { mots: [] }; for (const x of l) { const m = /^(\w+)=(.*)$/.exec(x); if (m) o[m[1]] = m[2]; else o.mots.push(x) } return o }
const nb = x => (x === undefined ? undefined : isNaN(+x) ? x : +x)
const LIRE = {
  contexte: (s, l) => s.contexte.push(l.replace(/^- /, '')), reel: (s, l) => s.reel.push(l.replace(/^- /, '')),
  acteurs: (s, l) => { const [id, r] = coupe(l, ': '), [nom, veut, refuse, o = ''] = r.split(' | ').map(x => x.trim()), p = options(o.split(' ').filter(Boolean)); s.acteurs[id] = net({ nom, veut, refuse, h: nb(p.h) ?? 0, touche: p.touche?.split(','), ref: p.ref, muet: p.mots.includes('muet') || undefined }) },
  deroules: (s, l) => { const [tete, t] = coupe(l, ' : '), [id, p, ...r] = tete.split(' '), [si, e] = condition(r.join(' ')); s.deroules.push(net({ id, p: +p, si, e, t })) },
  actions: (s, l) => {
    const a = s.actions.at(-1)
    if (l.startsWith('? ')) { const [si, sinon] = l.slice(2).split(' :: '); a.si = si.trim(); if (sinon) a.sinon = sinon.trim() }
    else if (l.startsWith('! ')) a.risque = l.slice(2).trim()
    else if (l.startsWith('+ ')) (a.oui ??= []).push(reaction(l.slice(2)))
    else if (l.startsWith('- ')) (a.non ??= []).push(reaction(l.slice(2)))
    else { const [tete, nom] = coupe(l, ' : '), [id, ...r] = tete.split(' '), o = options(r), qui = o.mots.find(x => x[0] === '@')?.slice(1), art = o.mots.find(x => /^[a-z]+$/.test(x)), d = o.mots.find(x => /^\d/.test(x)); s.actions.push(net({ id, nom, qui, art, d: d ?? 0, p: nb(o.p), temps: nb(o.t), argent: nb(o.a), ferme: o.ferme?.split(','), encore: o.encore?.split(','), de: o.de?.replace(/,/g, ' ') })) }
  },
  alertes: (s, l) => { const [tete, r] = coupe(l, ' : '), i = tete.indexOf('('), [si, reste] = i < 0 ? [undefined, tete] : (([c, x]) => [c, tete.slice(0, i) + x])(condition(tete.slice(i))), o = options(reste.split(/\s+/)), j = o.mots.find(x => /^\d/.test(x)), id = o.mots.find(x => x[0] === '#')?.slice(1); s.alertes.push(net({ id, j, si, p: nb(o.p), ...effets(r) })) },
  point: (s, l) => { const [si, t] = condition(l); s.point.push(net({ si, t })) },
  notes: (s, l) => { const m = /^(\w+)(?:>(\w+))?(\*?) (.*)$/.exec(l); if (!m) throw new Error('note illisible : ' + l.slice(0, 60)); const [si, t] = condition(m[4]); s.notes.push(net({ de: m[1], v: m[2], piege: m[3] ? true : undefined, si, t })) },
  issues: (s, l) => { const m = /^(\w+) (\w+) (.*)$/.exec(l), [si, r] = condition(m[3]), [nom, x] = coupe(r, ' :: '), [corps, eff = ''] = x.split(' >> '), [t, lecon] = corps.split(' || '), [g, une, suites] = eff.split('//').map(y => y.trim()); s.issues.push(net({ type: m[1], id: m[2], si, nom, t: t.trim(), lecon: lecon?.trim(), g: liste(g), une, suites: suites ? suites.split(';').map(y => { const [id, p, mois, ...faits] = y.trim().split(' '), [a, b] = mois.split('-').map(Number); return net({ id, p: +p, mois: [a, b], faits }) }) : undefined })) },
}
export function lireFiches(texte, fichier) {
  const L = []; let s, sec = ''
  texte.split('\n').forEach((brut, i) => {
    const l = brut.trim(); if (!l || l.startsWith('//')) return
    try {
      if (l.startsWith('### ')) { const [id, nom] = coupe(l.slice(4), ' : '); s = { id, nom, contexte: [], acteurs: {}, deroules: [], actions: [], alertes: [], point: [], notes: [], issues: [], reel: [] }; L.push(s); sec = ''; return }
      if (SECTIONS.includes(l.replace(/:$/, '')) && l.endsWith(':')) { sec = l.slice(0, -1); return }
      const m = /^(theme|scene|famille|ou|pays|poste|depute|poids|repos|suite|majeure|drame|crise|duree|k|tension|derive|de|titre|enjeu|une|nombres|objets|etat|effets|semaine|sources): (.*)$/.exec(l)
      if (m && (!sec || ['sources', 'semaine', 'effets'].includes(m[1]))) {
        const [, c, v] = m
        s[c] = (c === 'une' || c === 'objets') && v[0] !== '[' ? v.split(' | ').map(x => x.trim()) : c === 'sources' ? v.split(/;\s+/).map(x => x.trim()) : c === 'effets' || c === 'semaine' ? liste(v) : ['de', 'titre', 'enjeu', 'ou', 'pays', 'poste', 'poids', 'theme', 'scene', 'famille'].includes(c) ? v : parse(v); return
      }
      if (!sec) throw new Error('ligne hors section'); LIRE[sec](s, l)
    } catch (x) { throw new Error(`${fichier}, ligne ${i + 1} : ${x.message}`) }
  })
  for (const d of L) for (const a of d.actions) for (const k of ['oui', 'non']) if (a[k]?.length === 1) a[k] = a[k][0]
  return L
}
