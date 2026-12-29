import { describe, expect, test } from 'vitest'
import { agir, avancer, C, closDe, compter, budgetNeutre, demandeDe, enMots, enNegociation, negociation, voixCensure, financable, GESTES_MAX, lire, marges, memeBudget, NIVEAUX, objectifs, phaseBudget, prevoir, facons, refusGeste, repondreSansIA, statutBudget, statutDossier, suivante, taches, temps, verbesPour, ciblesPour, offresPour } from '../moteur/index.ts'
import type { Etat, GesteDemande, NiveauId, Situation } from '../moteur/index.ts'
import { commencerCrise, completer } from '../moteur/partie.ts'
import { creer } from '../moteur/situations.ts'
import { partieRobot } from '../outils/robots.ts'
import { etatNeuf } from '../outils/verifier.ts'

const NIV: NiveauId[] = ['doux', 'moyen', 'complet']
function naufrage(niveau: NiveauId, graine = 4, lieu = 'boulogne'): { e: Etat; s: Situation } {
  const e = etatNeuf(graine, niveau); e.situations = []; e.surprises = []
  const s = creer(e, 'migrants_mer', { lieu }); commencerCrise(e, s); return { e, s }
}
// Tous les gestes possibles, du plus prometteur au moins prometteur selon le cabinet.
function gestes(e: Etat, s: Situation): GesteDemande[] {
  const rang = ['percee', 'avance', 'statu', 'recul', 'rupture']
  return verbesPour(e, s).flatMap(v => { const c = ciblesPour(s, v); return (c.length ? c : [undefined]).flatMap(cible => { const o = offresPour(e, s, v, cible); return (o.length ? o.map(x => x.id) : [undefined]).map(offre => ({ verbe: v.id, ton: 'cordial', ...(cible ? { cible } : {}), ...(offre ? { offre } : {}) })) }) })
    .filter(g => !refusGeste(e, s, g)).sort((a, b) => rang.indexOf(prevoir(e, s, a)) - rang.indexOf(prevoir(e, s, b)))
}

describe('Trois niveaux', () => {
  test('trois niveaux, une ligne chacun, le même seuil de dix pour cent', () => { expect(C.niveaux.map(n => n.id)).toEqual(NIV); for (const n of C.niveaux) { expect(n.ligne.length).toBeGreaterThan(20); expect(n.ligne).not.toContain('\n') } })
  test('chaque niveau tient sa limite de dossiers et se joue jusqu’au bout', () => {
    for (const n of NIV) { let pire = 0; const e = partieRobot(33, 'prudent', 90, x => { pire = Math.max(pire, x.situations.length) }, n); expect(e.niveau).toBe(n); expect(pire).toBeLessThanOrEqual(NIVEAUX.get(n)!.dossiers + 1); expect(e.semaine).toBeGreaterThan(3) }
  }, 60000)
  test('Doux offre moins de leviers que Moyen, et Moyen moins que Complet', () => { const n = NIV.map(x => { const { e, s } = naufrage(x); return verbesPour(e, s).length }); expect(n[0]).toBeLessThan(n[1]!); expect(n[1]).toBeLessThan(n[2]!) })
  test('une partie d’avant les niveaux continue en Complet', () => { const e = etatNeuf(3) as Partial<Etat>; delete e.niveau; delete e.clos; delete e.brouillon; delete e.copie; delete e.entretiens; const x = completer(e as Etat); expect(x.niveau).toBe('complet'); avancer(x); expect(x.clos).toBeDefined() })
})
describe('Naufrage au large de Boulogne', () => {
  for (const n of NIV) test(`${n} : objectifs, retours, limites, bilan`, () => {
    const { e, s } = naufrage(n)
    expect(e.mode).toBe('crise'); expect(s.lieu).toBe('boulogne'); expect(s.pays).toBe('royaume_uni'); expect(s.k).toBeGreaterThanOrEqual(2)
    const but = objectifs(e, s); expect(but.length).toBeGreaterThanOrEqual(2); expect(but.every(o => !o.cache && o.nom.length > 5)).toBe(true)
    const max = e.crise!.max; let jours = 0, actions = 0, retours = 0
    while (e.mode === 'crise' && jours < 12) {
      for (let i = 0; i < 9 && e.mode === 'crise' && e.crise!.temps >= 1; i++) {
        const g = gestes(e, s)[0]; if (!g) break
        const r = agir(e, { type: 'geste', no: s.no, geste: g }); if (r.refus) break
        actions++; expect(r.cout!.temps).toBeGreaterThanOrEqual(0); if (r.effets!.length || r.progres!.length || r.tension) retours++
        // Le même ordre ne se redonne pas.
        if (e.mode === 'crise') expect(agir(e, { type: 'geste', no: s.no, geste: g }).refus).toBeTruthy()
      }
      jours++; if (e.mode === 'crise') avancer(e)
    }
    expect(jours).toBeLessThanOrEqual(max); expect(actions).toBeGreaterThan(1); expect(retours).toBeGreaterThan(actions * .6)
    expect(e.mode).toBe('semaine')
    const c = closDe(e, s.no)!; expect(c.crise).toBe(true); expect(c.texte.length).toBeGreaterThan(10); expect(c.objectifs.length).toBeGreaterThanOrEqual(2); expect(c.gestes).toBe(actions); expect(enMots(c.cumul).length).toBeGreaterThan(0)
    expect(statutDossier(e, s).id).toBe('termine')
  })
  test('sans rien faire, la crise se termine aussi, et cela se voit', () => { const { e, s } = naufrage('complet'), max = e.crise!.max; for (let i = 0; i < max; i++) avancer(e); expect(e.mode).toBe('semaine'); expect(closDe(e, s.no)!.issue).not.toBe('reglee') })
  test('l’enveloppe d’urgence est limitée', () => { const { e, s } = naufrage('complet'); e.crise!.enveloppe.reste = 0; const g = gestes(e, s); expect(g.some(x => x.verbe === 'debloquer')).toBe(false) })
  test('lever la cellule met fin à la crise', () => { const { e, s } = naufrage('moyen'); agir(e, { type: 'lever' }); expect(e.mode).toBe('semaine'); expect(closDe(e, s.no)).toBeDefined() })
})
describe('Limites et statuts des dossiers', () => {
  test('trois gestes par semaine et par dossier, puis on attend', () => {
    const e = etatNeuf(6), s = e.situations[0]!; e.surprises = []; s.k = 3; s.tension = 40; for (const x in s.besoins) s.besoins[x as 'verite']! *= 4
    expect(statutDossier(e, s).id).toBe('a_traiter'); expect(taches(e)[0]!.statut).toBe('a_traiter')
    let n = 0; for (const v of verbesPour(e, s)) { if (n >= GESTES_MAX) break; e.v['pm.temps'] = 10; const c = ciblesPour(s, v)[0], g = { verbe: v.id, ton: 'cordial', ...(c ? { cible: c } : {}), ...(v.offre ? { offre: 'rien' } : {}) }; if (!agir(e, { type: 'geste', no: s.no, geste: g }).refus) n++; if (n === 1) expect(statutDossier(e, s).id).toBe('en_cours') }
    expect(n).toBe(GESTES_MAX); expect(statutDossier(e, s).id).toBe('en_attente')
    expect(agir(e, { type: 'geste', no: s.no, geste: { verbe: 'deleguer', ton: 'cordial' } }).refus).toBeTruthy()
  })
  test('un dossier mis de côté attend lundi, puis revient', () => { const e = etatNeuf(7), s = e.situations[0]!; agir(e, { type: 'ranger', no: s.no }); expect(statutDossier(e, s).id).toBe('en_attente'); expect(suivante(e)?.arg).not.toBe(s.no); s.fin = 99; s.tension = 30; avancer(e); if (e.mode === 'semaine' && e.situations.some(x => x.no === s.no)) expect(statutDossier(e, e.situations.find(x => x.no === s.no)!).id).toBe('a_traiter') })
  test('quand tout est traité, le jeu ne propose plus que de finir la semaine', () => { const e = etatNeuf(8); for (const s of e.situations) agir(e, { type: 'ranger', no: s.no }); agir(e, { type: 'valider_budget' }); e.courrier = null; expect(suivante(e)).toBeNull() })
  test('au niveau doux, chaque objectif ouvert propose au moins un geste au départ', () => { for (let g = 1; g < 9; g++) { const e = etatNeuf(g, 'doux'); for (const s of e.situations) { const l = objectifs(e, s); if (l.length) expect(l.some(o => facons(e, s, o.axe).length > 0)).toBe(true) } } })
})
describe('Marge de manœuvre', () => {
  test('cinq lignes, courtes, et l’argent dépensé la réduit', () => {
    const e = etatNeuf(5), m = marges(e); expect(m.map(x => x.id)).toEqual(['gouvernement', 'president', 'elus', 'parlement', 'budget']); for (const x of m) expect(x.phrase.length).toBeLessThan(75)
    const avant = m[4]!.niveau; e.v['bu.ponctuel'] = 20; expect(marges(e)[4]!.niveau).toBeLessThan(avant); expect(marges(e)[4]!.niveau).toBe(0); expect(financable(e, .1)).toBe('non')
  })
  test('lire les repères ne change rien à la partie', () => { const e = etatNeuf(5), t = JSON.stringify(e); marges(e); taches(e); suivante(e); for (const s of e.situations) { objectifs(e, s); facons(e, s, objectifs(e, s)[0]!.axe) } expect(JSON.stringify(e)).toBe(t) })
})
describe('Copie du budget', () => {
  test('le brouillon ne compte qu’une fois validé, et reste modifiable', () => {
    const e = etatNeuf(5); expect(statutBudget(e).id).toBe('a_traiter')
    agir(e, { type: 'budget', volet: 'missions', id: 'justice', valeur: .4 }); expect(e.budget.missions.justice).toBe(0); expect(statutBudget(e).id).toBe('en_cours')
    const r = agir(e, { type: 'valider_budget' }); expect(r.reactions!.length).toBe(C.postes.length); expect(e.budget.missions.justice).toBe(.4); expect(e.copie!.no).toBe(1); expect(statutBudget(e).id).toBe('en_attente')
    expect(agir(e, { type: 'valider_budget' }).refus).toBeTruthy()
    agir(e, { type: 'budget', volet: 'missions', id: 'justice', valeur: .2 }); agir(e, { type: 'valider_budget' }); expect(e.copie!.no).toBe(2)
  })
  test('la copie survit à une sauvegarde', () => { const e = etatNeuf(5); agir(e, { type: 'budget', volet: 'recettes', id: 'niches', valeur: 1 }); agir(e, { type: 'valider_budget' }); agir(e, { type: 'budget', volet: 'secu', id: 'hopital', valeur: 1 }); const b = completer(JSON.parse(JSON.stringify(e)) as Etat); expect(memeBudget(b.budget, e.budget)).toBe(true); expect(b.brouillon.secu.hopital).toBe(1); expect(b.copie).toEqual(e.copie) })
  test('au Parlement, un changement passe par amendement et prend du temps', () => { const e = etatNeuf(5); agir(e, { type: 'valider_budget' }); for (const t of e.textes) t.etape = 'an'; expect(phaseBudget(e, 'missions')).toBe('debat'); agir(e, { type: 'budget', volet: 'missions', id: 'defense', valeur: -1 }); const t = temps(e); agir(e, { type: 'valider_budget' }); expect(temps(e)).toBe(t - .5); expect(e.budget.missions.defense).toBe(-1) })
  test('valider deux fois la même chose ne rapporte rien de plus', () => { const e = etatNeuf(5), l = () => C.postes.map(p => lire(e, 'ex.min.loyaute:' + p.id)); agir(e, { type: 'valider_budget' }); const a = l(); agir(e, { type: 'budget', volet: 'recettes', id: 'tva', valeur: C.recettes.find(r => r.id === 'tva')!.crans.at(-1)! }); agir(e, { type: 'valider_budget' }); agir(e, { type: 'budget', volet: 'recettes', id: 'tva', valeur: 0 }); agir(e, { type: 'valider_budget' }); expect(l()).toEqual(a) })
  test('le budget voté, la feuille de l’année suivante est blanche', () => { const e = etatNeuf(5); agir(e, { type: 'budget', volet: 'missions', id: 'justice', valeur: .4 }); agir(e, { type: 'valider_budget' }); for (let i = 0; i < 25 && e.mode !== 'fin' && !e.textes.some(t => t.type === 'plf' && t.etape === 'fait'); i++) { e.situations = []; e.surprises = []; e.v['pa.motions_restantes'] = 0; for (const g in C.groupes) e.v['pa.gr.relation:' + g] = 90; avancer(e) } if (e.textes.some(t => t.type === 'plf' && t.etape === 'fait')) { expect(e.budget.missions.justice).toBe(0); expect(lire(e, 'bu.missions:justice')).toBeGreaterThan(C.missions.justice!.montant) } expect(e.mode).not.toBe('fin') })
})
describe('Entretiens avec les ministres', () => {
  test('chaque ministre demande, argumente et répond', () => { const e = etatNeuf(5); for (const p of C.postes) for (const quoi of ['ecouter', 'chiffre', 'moins', 'economie', 'accorder', 'refuser'] as const) { const t = agir(e, { type: 'entretien', poste: p.id, quoi }).retour!.paras[0]!; expect(t).toMatch(/^«/); expect(t).not.toMatch(/[{}]|undefined/) } })
  test('accorder écrit la demande dans le brouillon ; se dédire coûte', () => {
    const e = etatNeuf(5), d = demandeDe(e, 'justice'); agir(e, { type: 'entretien', poste: 'justice', quoi: 'accorder' }); expect(e.brouillon.missions.justice).toBe(d.missions[0]!.montant); expect(e.budget.missions.justice).toBe(0)
    const f = structuredClone(e); agir(e, { type: 'valider_budget' }); f.brouillon.missions.justice = 0; const r = agir(f, { type: 'valider_budget' }); expect(r.reactions!.find(x => x.poste === 'justice')!.avis).toBe('mal'); expect(lire(f, 'ex.min.loyaute:justice')).toBeLessThan(lire(e, 'ex.min.loyaute:justice'))
  })
  test('sans IA, une phrase libre reçoit une réponse et ne change rien', () => { const e = etatNeuf(5), t = JSON.stringify(e); for (const m of ['Bonjour', 'Il faut réduire vos crédits', 'Que pense votre parti ?', 'azerty', '', 'Avez-vous parlé à la presse ?']) for (const p of C.postes) { const r = repondreSansIA(e, p.id, m); expect(r).toMatch(/^«/); expect(r).not.toMatch(/[{}]|undefined/) } expect(JSON.stringify(e)).toBe(t) })
})
test('une copie neutre ne coûte ni ne rapporte', () => { const e = etatNeuf(5); expect(compter(e, budgetNeutre(), []).effortMd).toBe(0) })
describe('Trouver des voix', () => {
  test('avant le vote, le jeu propose de négocier ; une concession fait bouger le compte ; laisser le texte clôt la tâche', () => {
    for (const n of NIV) { let e = etatNeuf(7, n); agir(e, { type: 'valider_budget' }); for (let i = 0; i < 40 && !e.textes.some(t => enNegociation(e, t)); i++) { e.situations = []; avancer(e) }
      const t = e.textes.find(t => enNegociation(e, t) && negociation(e, t).vent !== 'passe')!; expect(t, n).toBeDefined()
      expect(taches(e).some(x => x.vers === 'parlement' && x.arg === t.id && x.statut === 'a_traiter'), n).toBe(true)
      const N = negociation(e, t), avant = voixCensure(e, t), pop = e.v['op.pop']; expect(N.demandes.length).toBeGreaterThan(0); expect(N.demandes[0]!.gain).toBeGreaterThanOrEqual(N.demandes.at(-1)!.gain); expect(e.v['op.pop']).toBe(pop)
      agir(e, { type: 'laisser_texte', texte: t.id }); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(false); agir(e, { type: 'laisser_texte', texte: t.id }); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(true)
      agir(e, { type: 'demande', texte: t.id, id: N.demandes[0]!.d.id }); expect(voixCensure(e, t), n).toBeLessThan(avant); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(false) }
  })
})
