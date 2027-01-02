import { describe, expect, test } from 'vitest'
import { aDecider, agir, avancer, C, closDe, compter, budgetNeutre, demandeDe, enNegociation, estRange, gestesDuMois, GESTES_MAX, modele, negociation, noteCabinet, pointDe, porte, pronostics, voixCensure, financable, lire, marges, memeBudget, NIVEAUX, phaseBudget, repondreSansIA, statutBudget, statutDossier, suivante, taches, temps, visible } from '../moteur/index.ts'
import type { Etat, NiveauId, Situation } from '../moteur/index.ts'
import { commencerCrise, completer } from '../moteur/partie.ts'
import { creer, passer } from '../moteur/dossiers.ts'
import { partieRobot } from '../outils/robots.ts'
import { etatNeuf } from '../outils/verifier.ts'

const NIV: NiveauId[] = ['doux', 'moyen', 'complet']
function ouvrir(id: string, niveau: NiveauId = 'moyen', graine = 4, o = {}): { e: Etat; s: Situation } {
  const e = etatNeuf(graine, niveau); e.situations = []; e.surprises = []; const s = creer(e, id, o); if (modele(s).crise) commencerCrise(e, s); return { e, s }
}
const libres = (e: Etat, s: Situation) => modele(s).actions.filter(x => visible(e, s, x) && porte(e, s, x).id === 'libre')

describe('Trois niveaux', () => {
  test('trois niveaux, une ligne chacun, le même seuil de dix pour cent', () => { expect(C.niveaux.map(n => n.id)).toEqual(NIV); for (const n of C.niveaux) { expect(n.ligne.length).toBeGreaterThan(20); expect(n.ligne).not.toContain('\n') } })
  test('chaque niveau tient sa limite de dossiers et se joue jusqu’au bout', () => {
    for (const n of NIV) { let pire = 0; const e = partieRobot(33, 'prudent', 90, x => { pire = Math.max(pire, x.situations.length) }, n); expect(e.niveau).toBe(n); expect(pire).toBeLessThanOrEqual(NIVEAUX.get(n)!.dossiers + 1); expect(e.semaine).toBeGreaterThan(3) }
  }, 60000)
  test('en Doux, on sait ce que veulent les gens ; en Complet, il faut le chercher', () => { const a = ouvrir('contrat', 'doux').s, b = ouvrir('contrat', 'complet').s; expect(a.connus.length).toBe(Object.keys(modele(a).acteurs).length); expect(b.connus.length).toBe(0) })
  test('une partie d’avant les niveaux continue en Complet', () => { const e = etatNeuf(3) as Partial<Etat>; delete e.niveau; delete e.clos; delete e.brouillon; delete e.copie; delete e.entretiens; const x = completer(e as Etat); expect(x.niveau).toBe('complet'); avancer(x); expect(x.clos).toBeDefined() })
})
// Ce que le document de la version 3 exige : répéter ne sert à rien, attendre fait partie du jeu, aucune recette ne vaut partout.
describe('La logique des actions', () => {
  const tous = C.situations.map(m => m.id)
  test('répéter une démarche n’avance aucun dossier et abîme la relation', () => {
    for (const id of tous) {
      const { e, s } = ouvrir(id), n = structuredClone(s.faits)
      for (const x of libres(e, s)) { const f = structuredClone(e), S = f.situations[0]!; f.v['pm.temps'] = 20; if (f.crise) f.crise.temps = 3
        if (agir(f, { type: 'dossier', no: S.no, act: x.id }).refus) continue
        const S2 = f.situations.find(y => y.no === s.no); if (!S2) continue
        const etat = JSON.stringify([S2.etat, S2.faits]), h = { ...S2.humeurs }; f.v['pm.temps'] = 20; if (f.crise) f.crise.temps = 3
        const p = porte(f, S2, x).id; expect(p, `${id}/${x.id}`).not.toBe('libre')
        const r = agir(f, { type: 'dossier', no: S2.no, act: x.id }), S3 = f.situations.find(y => y.no === s.no)
        if (S3) { expect(JSON.stringify([S3.etat, S3.faits]), `${id}/${x.id}`).toBe(etat); if (!r.refus && x.qui) expect(S3.humeurs[x.qui]!).toBeLessThan(h[x.qui]!) } }
      expect(s.faits).toEqual(n)
    }
  }, 60000)
  test('les réponses prennent du temps : une démarche qui en demande ne change rien le jour même', () => {
    for (const id of tous) { const { e, s } = ouvrir(id); for (const x of libres(e, s).filter(x => /[sm]$/.test(String(x.d ?? '')) && !x.de)) { const f = structuredClone(e), S = f.situations[0]!, a = JSON.stringify([S.etat, S.faits]); f.v['pm.temps'] = 20; if (!agir(f, { type: 'dossier', no: S.no, act: x.id }).refus) { expect(JSON.stringify([S.etat, S.faits]), `${id}/${x.id}`).toBe(a); expect(S.attente.length).toBe(1) } } }
  })
  test('trois démarches par mois et par dossier, puis on attend', () => {
    const { e, s } = ouvrir('contrat'); expect(statutDossier(e, s).id).toBe('a_traiter')
    for (let i = 0; i < 9; i++) { const x = libres(e, s)[0]; if (!x) break; e.v['pm.temps'] = 20; agir(e, { type: 'dossier', no: s.no, act: x.id }) }
    expect(gestesDuMois(e, s)).toBeLessThanOrEqual(GESTES_MAX); expect(libres(e, s).length).toBe(0); expect(statutDossier(e, s).id).toBe('en_attente')
  })
  test('deux appels au président ne règlent pas un contrat', () => {
    for (let g = 1; g < 30; g++) { const { e, s } = ouvrir('contrat', 'doux', g); for (let m = 0; m < 14 && e.situations.includes(s); m++) { e.v['pm.temps'] = 20; agir(e, { type: 'dossier', no: s.no, act: 'president' }); for (let i = 0; i < 4 && e.situations.includes(s); i++) { e.semaine++; passer(e, s, 7) } } const c = closDe(e, s.no); expect(c?.issue).not.toBe('reussite'); expect(c?.issue).not.toBe('compromis') }
  })
  test('ignorer un dossier ne le règle jamais bien', () => { for (const id of tous) for (let g = 1; g < 6; g++) { const { e, s } = ouvrir(id, 'doux', g); for (let i = 0; i < 90 && !closDe(e, s.no); i++) { e.semaine++; passer(e, s, 7) }; expect(closDe(e, s.no), id).toBeDefined(); expect(closDe(e, s.no)!.issue, id).not.toBe('reussite') } })
  test('chaque dossier a sa note de conseillers, son point de situation et plusieurs fins', () => {
    for (const id of tous) for (const n of NIV) { const { e, s } = ouvrir(id, n); expect(noteCabinet(e, s).length, id).toBeGreaterThan(0); expect(pointDe(e, s).length, id).toBeGreaterThan(0); const T = new Set(modele(s).issues.map(x => x.type)); expect(T.has('reussite') && T.has('echec'), id).toBe(true) }
  })
  test('aucun dossier ne reprend les démarches d’un autre', () => {
    const vus = new Map<string, string>(); for (const m of C.situations) for (const x of m.actions) { const k = x.nom.toLowerCase(); expect(vus.get(k), `${m.id} : ${x.nom}`).toBeUndefined(); vus.set(k, m.id) }
  })
  test('les pronostics existent pour tout ce qui est incertain', () => { for (const id of tous) { const { e, s } = ouvrir(id); for (const x of libres(e, s)) if (x.p !== undefined) { const l = pronostics(e, s, x); expect(l.length, `${id}/${x.id}`).toBeGreaterThan(0); for (const p of l) { expect(p.niveau).toBeGreaterThanOrEqual(0); expect(p.niveau).toBeLessThanOrEqual(4) } } } })
})
describe('Crise', () => {
  for (const n of NIV) test(`${n} : le naufrage se joue jour par jour, puis mois par mois`, () => {
    const { e, s } = ouvrir('migrants_mer', n, 4, { lieu: 'boulogne' }); expect(e.mode).toBe('crise'); expect(s.lieu).toBe('boulogne'); expect(s.pays).toBe('royaume_uni')
    let jours = 0; while (e.mode === 'crise' && jours < 12) { const x = libres(e, s)[0]; if (x) expect(agir(e, { type: 'dossier', no: s.no, act: x.id }).refus).toBeFalsy(); jours++; if ((e.mode as string) === 'crise') avancer(e) }
    expect(e.mode).toBe('mois'); expect(jours).toBeLessThanOrEqual(5); expect(e.situations.includes(s) || !!closDe(e, s.no)).toBe(true)
  })
  test('lever la cellule rend le dossier au rythme du mois', () => { const { e, s } = ouvrir('migrants_mer'); agir(e, { type: 'lever' }); expect(e.mode).toBe('mois'); expect(e.situations).toContain(s) })
})
describe('Statuts des dossiers', () => {
  test('un dossier mis de côté attend le mois prochain, puis revient', () => { const { e, s } = ouvrir('contrat'); agir(e, { type: 'ranger', no: s.no }); expect(estRange(e, s)).toBe(true); expect(statutDossier(e, s).id).toBe('en_attente'); expect(suivante(e)?.arg).not.toBe(s.no); avancer(e); if (e.arret === 'mois' && e.situations.includes(s)) expect(statutDossier(e, s).id).toBe('a_traiter') })
  test('quand tout est traité, le jeu ne propose plus que de passer au mois suivant', () => { const e = etatNeuf(8); for (const s of e.situations) agir(e, { type: 'ranger', no: s.no }); agir(e, { type: 'valider_budget' }); e.courrier = null; expect(suivante(e)).toBeNull() })
  test('rappeler un chef de groupe sans rien de neuf ne donne rien et agace', () => { const e = etatNeuf(3), a = { verbe: 'conseil', sujet: 0, demande: 'rien', ton: 'cordial' }; agir(e, { type: 'appel', ref: 'chef:tl', appel: a }); const r = e.v['pa.gr.relation:tl']!; const x = agir(e, { type: 'appel', ref: 'chef:tl', appel: a }); expect(x.appel?.issue).toBe('lasse'); expect(e.v['pa.gr.relation:tl']!).toBeLessThan(r) })
})
describe('Marge de manœuvre', () => {
  test('cinq lignes, courtes, et l’argent dépensé la réduit', () => {
    const e = etatNeuf(5), m = marges(e); expect(m.map(x => x.id)).toEqual(['gouvernement', 'president', 'elus', 'parlement', 'budget']); for (const x of m) expect(x.phrase.length).toBeLessThan(75)
    const avant = m[4]!.niveau; e.v['bu.ponctuel'] = 20; expect(marges(e)[4]!.niveau).toBeLessThan(avant); expect(marges(e)[4]!.niveau).toBe(0); expect(financable(e, .1)).toBe('non')
  })
  test('lire les repères ne change rien à la partie', () => { const e = etatNeuf(5), t = JSON.stringify(e); marges(e); taches(e); suivante(e); for (const s of e.situations) { noteCabinet(e, s); pointDe(e, s); for (const x of modele(s).actions) { porte(e, s, x); pronostics(e, s, x) } } expect(JSON.stringify(e)).toBe(t) })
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
  test('le budget voté, la feuille de l’année suivante est blanche', () => { const e = etatNeuf(5); agir(e, { type: 'budget', volet: 'missions', id: 'justice', valeur: .4 }); agir(e, { type: 'valider_budget' }); for (let i = 0; i < 14 && e.mode !== 'fin' && !e.textes.some(t => t.type === 'plf' && t.etape === 'fait'); i++) { e.situations = []; e.surprises = []; e.v['pa.motions_restantes'] = 0; for (const g in C.groupes) e.v['pa.gr.relation:' + g] = 90; avancer(e) } if (e.textes.some(t => t.type === 'plf' && t.etape === 'fait')) { expect(e.budget.missions.justice).toBe(0); expect(lire(e, 'bu.missions:justice')).toBeGreaterThan(C.missions.justice!.montant) } expect(e.mode).not.toBe('fin') })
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
    for (const n of NIV) { let e = etatNeuf(7, n); agir(e, { type: 'valider_budget' }); for (let i = 0; i < 14 && !e.textes.some(t => enNegociation(e, t) && !aDecider(e).includes(t)); i++) { e.situations = []; avancer(e) }
      const t = e.textes.find(t => enNegociation(e, t) && !aDecider(e).includes(t))!; expect(t, n).toBeDefined(); for (const g of ['ptp', 'tl', 'conservateurs']) e.v['pa.gr.relation:' + g] = -45; e.v['pm.temps'] = 20
      expect(taches(e).some(x => x.vers === 'parlement' && x.arg === t.id && x.statut === 'a_traiter'), n).toBe(true)
      const N = negociation(e, t), avant = voixCensure(e, t), pop = e.v['op.pop']; expect(N.demandes.length).toBeGreaterThan(0); expect(N.demandes[0]!.gain).toBeGreaterThanOrEqual(N.demandes.at(-1)!.gain); expect(e.v['op.pop']).toBe(pop)
      agir(e, { type: 'laisser_texte', texte: t.id }); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(false); agir(e, { type: 'laisser_texte', texte: t.id }); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(true)
      agir(e, { type: 'demande', texte: t.id, id: N.demandes[0]!.d.id }); expect(voixCensure(e, t), n).toBeLessThan(avant); expect(taches(e).some(x => x.arg === t.id && x.statut === 'a_traiter')).toBe(false) }
  })
})
