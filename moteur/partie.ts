// Une partie : la nomination, vos gestes, la semaine qui passe, la crise, la veille, la chute.
import { chance, choix, entier, entre, gauss, melange, pondere } from './alea.ts'
import { C, CATEGORIES, GROUPES, INITIATIVES, LIEUX, MINISTRABLES, POSTES, SITUATIONS, THEMES } from './contenu.ts'
import { borne, bouger, dateDe, dateFr, ecrire, entites, lire, MOIS, moisFr, reglage } from './etat.ts'
import type { Barometre, Etat, IssueId, PM, Situation } from './etat.ts'
import { appliquer, chocCategorie, echoir, evaluer } from './effets.ts'
import { creer, finir, modele, motsSituation, naissances, noter, passer, poidsDe, prendreTitres, REGLE, titreDePresse } from './situations.ts'
import { agirSituation, argentGeste, coutGeste, refusGeste } from './leviers.ts'
import type { GesteDemande, Retour } from './leviers.ts'
import { aDecider, apresMotion, decider, demandesOuvertes, lancerReforme, motionSpontanee, nouvelleSession, ouvrirAutomne, pointer, retenir, semaineParlement, voteMotion } from './parlement.ts'
import type { Decision, ReformeDemandee } from './parlement.ts'
import { amender, budgetNeutre, copierBudget, memeBudget, phaseBudget } from './budget.ts'
import type { Volet } from './budget.ts'
import { entretenir, reagirCopie } from './entretiens.ts'
import type { Geste as GesteEntretien, Reaction } from './entretiens.ts'
import { nomObjectif, objectifs } from './objectifs.ts'
import { closDe, cumuler, ecart, enMots, photo } from './mesure.ts'
import type { Effet } from './mesure.ts'
import type { NiveauId } from './contenu.ts'
import { appeler } from './conversation.ts'
import type { Appel, RetourAppel } from './conversation.ts'
import { economie, executif, medias, monde, opinion, premierMinistre, recalculerPop, societe } from './monde.ts'
import { choisir, de, dire, maj, nombre, rediger, typo } from './texte.ts'

export interface Options { graine: number; pm: PM; ministres: Record<string, string>; niveau?: NiveauId }
// Donne sa valeur de départ à toute variable absente. Une partie enregistrée survit ainsi à l'ajout d'une variable ou d'un pays.
export function completer(e: Etat): Etat {
  const poser = (n: string, x: number) => { if (e.v[n] === undefined) e.v[n] = x }
  for (const g of GROUPES) { const G = C.groupes[g]!; poser('pa.sieges:' + g, G.sieges); poser('pa.gr.cohesion:' + g, G.cohesion); poser('pa.gr.relation:' + g, G.relation); poser('pa.gr.interet_elections:' + g, G.elections) }
  for (const s of C.syndicats) poser('so.syndicats.relation:' + s.id, s.relation)
  for (const p of C.pays) { poser('in.pays.relation:' + p.id, p.relation); poser('in.pays.dependance:' + p.id, p.dependance) }
  for (const m in C.missions) poser('bu.missions:' + m, C.missions[m]!.montant)
  for (const t of THEMES) { poser('op.priorite:' + t, C.themes[t]!.poids); poser('me.agenda:' + t, C.themes[t]!.poids * .85) }
  for (const d of C.registre) {
    if (d.forme === 'nombre') poser(d.id, d.valeur)
    else if (d.forme.startsWith('par:')) for (const k of entites(d.forme)) poser(d.id + ':' + k, d.valeur)
  }
  // Une partie commencée avant les niveaux se poursuit au niveau d'origine.
  e.niveau ??= 'complet'; e.clos ??= []; e.entretiens ??= {}; e.copie ??= null; e.brouillon ??= copierBudget(e.budget)
  for (const s of e.situations) { s.cumul ??= {}; s.temps ??= 0; s.argent ??= 0 }
  if (e.crise) e.crise.enveloppe ??= enveloppeDe(e.situations.find(s => s.no === e.crise!.no)!)
  return e
}
export function nouvellePartie(o: Options): Etat {
  const e: Etat = {
    format: 1, graine: o.graine, alea: o.graine | 0, depart: 'relative', niveau: o.niveau ?? 'complet', semaine: 0, mode: 'semaine', pm: o.pm, v: {}, ancres: {}, depute: {}, ministres: { ...o.ministres }, anciens: [],
    situations: [], compteur: 0, repos: {}, prevues: [], surprises: [], alerte: null, textes: [], budget: budgetNeutre(), brouillon: budgetNeutre(), copie: null, entretiens: {}, clos: [], motion: null, motionsCamp: {}, pactes: [], crise: null, campagne: null,
    promesses: [], rancunes: [], secrets: [], faits: [], enquetes: [], differes: [], recus: {}, usages: {}, vus: {}, causes: { affaires: 0 }, barometres: [], histoire: {}, titres: [],
    une: { titre: '', chapo: '', scene: 'palais', media: 'heure', autres: [], breves: [], reseau: [] }, resume: null, courrier: null, eco: { bund: 3.1, apparent: 2.17, pib: 3036, tendance: .55 }, popPrec: 33, servicesPrec: 0, derniereCrise: -9, fin: null,
  }
  completer(e)
  for (const d of C.deputes) { e.v['pa.dep.loyaute:' + d.id] = borne(50 + gauss(e) * 13, 10, 90); e.v['pa.dep.circo:' + d.id] = borne(50 + gauss(e) * 18, 5, 95) }
  for (const c of C.conseillers) e.v['mm.conseillers:' + c.id] = entier(e, 54, 84)
  for (const p of C.postes) installer(e, p.id, o.ministres[p.id]!)
  // Vos alliés regardent ce que vous leur avez donné.
  for (const p of C.postes) for (const [i, g] of p.demande.entries()) { const eu = MINISTRABLES.get(o.ministres[p.id]!)!.parti === g; bouger(e, 'pa.gr.relation:' + g, eu ? 3.2 - i : -1.2) }
  const K = C.creation, f = { famille: 'politique' }
  const poser = (l: { id: string; effets: string[] }[], id: string) => appliquer(e, l.find(x => x.id === id)?.effets, f)
  poser(K.parcours, o.pm.parcours); poser(K.partis, o.pm.parti); for (const x of o.pm.forces) poser(K.forces, x); poser(K.faiblesses, o.pm.faiblesse)
  for (const c of CATEGORIES) e.ancres[c] = e.v['op.cat.' + c]!
  recalculerPop(e); e.popPrec = lire(e, 'op.pop'); e.causes = { affaires: 0 }
  ouvrirAutomne(e, 2028)
  e.resume = { semaine: 0, lignes: [], scrutins: [] }
  noter(e, { type: 'nomination', titre: 'Votre nomination', texte: '', poids: 6, famille: 'politique' })
  const depart = Math.min(3, reglage(e).dossiers - 1); naissances(e); while (e.situations.length < depart) naissances(e)
  // La première grande secousse arrive tôt, sans qu'on sache laquelle.
  e.surprises = []
  presser(e); suivre(e)
  return e
}
function installer(e: Etat, poste: string, id: string): void {
  const m = MINISTRABLES.get(id)!
  e.ministres[poste] = id
  ecrire(e, 'ex.min.loyaute:' + poste, m.loyaute); ecrire(e, 'ex.min.competence:' + poste, m.competence); ecrire(e, 'ex.min.ambition:' + poste, m.ambition); ecrire(e, 'ex.min.dossier:' + poste, m.dossier)
  if (m.dossier && chance(e, .35 + m.dossier * .2)) e.enquetes.push({ cible: poste, semaine: e.semaine + entier(e, 8, 40) })
}
export const candidats = (e: Pick<Etat, 'ministres' | 'anciens'> | null, poste: string) => { const pris = new Set(e ? [...Object.values(e.ministres), ...e.anciens] : []); return C.ministrables.filter(m => m.postes.includes(poste) && !pris.has(m.id)) }

// ——— Vos gestes ———
export type Action =
  | { type: 'geste'; no: number; geste: GesteDemande }
  | { type: 'appel'; ref: string; appel: Appel }
  | { type: 'initiative'; id: string; cible?: string }
  | { type: 'reforme'; reforme: ReformeDemandee }
  | { type: 'budget'; volet: Volet; id: string; valeur: number }
  | { type: 'valider_budget' }
  | { type: 'reprendre_budget' }
  | { type: 'entretien'; poste: string; quoi: GesteEntretien }
  | { type: 'ranger'; no: number }
  | { type: 'lever' }
  | { type: 'demande'; texte: string; id: string }
  | { type: 'texte'; texte: string; moyen: string }
  | { type: 'laisser_texte'; texte: string }
  | { type: 'remanier'; poste: string; ministre: string }
  | { type: 'promesse'; id: number; tenir: boolean }
  | { type: 'courrier'; geste: string }
  | { type: 'discours'; id: string }
  | { type: 'lu'; no: number }
  | { type: 'demissionner' }
// Ce que l'action a changé, en mots, et ce qu'elle a coûté. clos : le dossier qu'elle vient de refermer.
export interface Progres { nom: string; avant: number; apres: number; fait: boolean; neuf?: boolean }
export interface Suite { retour?: Retour; appel?: RetourAppel; decision?: Decision; refus?: string; effets?: Effet[]; cout?: { temps: number; argent: number; fatigue: boolean }; progres?: Progres[]; tension?: 'baisse' | 'monte' | null; clos?: number; reactions?: Reaction[] }

const COUT_APPEL = .5
export const temps = (e: Etat) => (e.mode === 'crise' && e.crise ? e.crise.temps : lire(e, 'pm.temps'))
function depenser(e: Etat, n: number): boolean {
  if (temps(e) + 1e-9 < n) return false
  if (e.mode === 'crise' && e.crise) e.crise.temps -= n
  else { bouger(e, 'pm.temps', -n); surprendre(e) }
  bouger(e, 'pm.fatigue', n * .55)
  return true
}
// Ce qui n'attend pas lundi.
function surprendre(e: Etat): void {
  if (e.mode !== 'semaine') return
  const s = e.surprises.find(x => lire(e, 'pm.temps') <= x.seuil)
  if (!s || e.situations.length > reglage(e).dossiers) return
  e.surprises = e.surprises.filter(x => x !== s)
  if (poidsDe(e, SITUATIONS.get(s.id)!) <= 0) return
  const n = creer(e, s.id, { k: s.k, surprise: true })
  e.alerte = n.no
  commencerCrise(e, n)
}
const TROP_TARD = 'Il ne vous reste pas assez de temps.'
// Les actions dont on raconte l'effet. Les autres (lire, régler un curseur) n'en ont pas.
const RACONTEES = new Set<Action['type']>(['geste', 'appel', 'initiative', 'reforme', 'demande', 'remanier', 'promesse', 'courrier', 'valider_budget', 'entretien'])
export function agir(e: Etat, x: Action): Suite {
  if (!RACONTEES.has(x.type)) return executer(e, x)
  const avant = photo(e), fatigue = lire(e, 'pm.fatigue'), reste = temps(e), depense = lire(e, 'bu.ponctuel'), s = x.type === 'geste' ? e.situations.find(s => s.no === x.no) : undefined
  const but = s && objectifs(e, s), t0 = s?.tension ?? 0, crise = e.mode === 'crise'
  const r = executer(e, x)
  if (r.refus) return r
  const d = ecart(avant, photo(e)); r.effets = enMots(d)
  r.cout = { temps: Math.max(0, crise && e.mode !== 'crise' ? 0 : reste - temps(e)), argent: Math.max(0, lire(e, 'bu.ponctuel') - depense), fatigue: lire(e, 'pm.fatigue') - fatigue > 2.5 }
  if (s) {
    const clos = closDe(e, s.no); cumuler(clos?.cumul ?? s.cumul, d); if (clos) r.clos = s.no
    r.cout.argent = argentGeste(s, (x as { geste: GesteDemande }).geste); r.cout.temps = coutGeste({ ...e, crise: crise ? e.crise ?? ({} as Etat['crise']) : null }, s, (x as { geste: GesteDemande }).geste)
    r.progres = objectifs(e, s).filter(o => !o.cache).map(o => { const v = but!.find(y => y.axe === o.axe); return { nom: o.nom, avant: v?.blocs ?? 0, apres: o.blocs, fait: o.fait, ...(v ? {} : { neuf: true }) } }).filter(o => o.apres !== o.avant || o.neuf)
    r.tension = s.tension < t0 - 4 ? 'baisse' : s.tension > t0 + 3 ? 'monte' : null
  }
  return r
}
function executer(e: Etat, x: Action): Suite {
  if (e.mode === 'fin') return { refus: 'La partie est terminée.' }
  switch (x.type) {
    case 'geste': {
      const s = e.situations.find(s => s.no === x.no)
      if (!s) return { refus: 'Ce dossier est refermé.' }
      const non = refusGeste(e, s, x.geste); if (non) return { refus: typo(non) }
      const c = coutGeste(e, s, x.geste)
      if (temps(e) + 1e-9 < c) return { refus: TROP_TARD }
      const retour = agirSituation(e, s, x.geste); recalculerPop(e)
      if (c) depenser(e, c)
      s.range = undefined
      if (e.crise && !e.situations.some(s => s.no === e.crise!.no)) cloreCrise(e, retour.classe !== 'rupture')
      return { retour }
    }
    case 'appel': {
      if (e.mode === 'veille') { if (!e.motion || e.motion.appels <= 0) return { refus: 'Il est trop tard pour un autre appel.' }; const appel = appeler(e, x.ref, x.appel); e.motion.pointage = pointer(e, e.motion); return { appel } }
      if (!depenser(e, COUT_APPEL)) return { refus: TROP_TARD }
      const appel = appeler(e, x.ref, x.appel); recalculerPop(e)
      return { appel }
    }
    case 'initiative': return initiative(e, x.id, x.cible)
    case 'reforme': {
      const v = C.reformes.voies.find(v => v.id === x.reforme.voie)!
      if ((e.repos['reforme:' + x.reforme.id] ?? -99) > e.semaine - 26) return { refus: 'Ce chantier vient d’être ouvert. Laissez passer quelques mois.' }
      if (e.textes.filter(t => t.type === 'loi' && t.etape === 'an').length >= 2) return { refus: 'L’Assemblée examine déjà deux de vos projets de loi.' }
      if (!depenser(e, v.cout)) return { refus: TROP_TARD }
      const t = lancerReforme(e, x.reforme); recalculerPop(e)
      return { retour: { titre: C.reformes.reformes.find(r => r.id === x.reforme.id)!.nom, paras: [typo(t)] } }
    }
    // Le brouillon se change à tout moment. Rien n'est engagé tant que la copie n'est pas validée.
    case 'budget': e.brouillon[x.volet][x.id] = x.valeur; return {}
    case 'reprendre_budget': e.brouillon = copierBudget(e.budget); return {}
    case 'valider_budget': return validerBudget(e)
    case 'entretien': { const r = entretenir(e, x.poste, x.quoi, true); return { retour: { titre: '', paras: [r.texte] } } }
    case 'ranger': { const s = e.situations.find(s => s.no === x.no); if (s) { s.range = s.range === e.semaine ? undefined : e.semaine; s.lu = true } return {} }
    case 'lever': { if (!e.crise) return { refus: 'La cellule est déjà levée.' }; const s = e.situations.find(s => s.no === e.crise!.no); if (s) conclure(e, s); else cloreCrise(e, true); return {} }
    case 'laisser_texte': { const t = e.textes.find(t => t.id === x.texte); if (t) t.revu = t.revu === e.semaine ? undefined : e.semaine; return {} }
    case 'demande': {
      const t = e.textes.find(t => t.id === x.texte), d = t && demandesOuvertes(e, t).find(d => d.id === x.id)
      if (!t || !d) return { refus: 'Cette demande n’est plus d’actualité.' }
      if (e.mode === 'semaine' && !depenser(e, .5)) return { refus: TROP_TARD }
      retenir(e, t, d); recalculerPop(e); t.revu = e.semaine
      if (e.motion) e.motion.pointage = pointer(e, e.motion)
      return { retour: { titre: t.nom, paras: [typo(`Vous retenez ${d.nom}. ${d.cout > 0 ? `Coût : ${nombre(d.cout, 1)} milliards d'euros par an.` : d.cout < 0 ? `Rendement attendu : ${nombre(-d.cout, 1)} milliards d'euros par an.` : ''} Ceux qui l'ont obtenu le savent déjà. Les autres aussi.`)] } }
    }
    case 'texte': { const t = e.textes.find(t => t.id === x.texte); if (!t || !aDecider(e).includes(t)) return { refus: 'Ce texte n’est pas à l’ordre du jour.' }; const decision = decider(e, t, x.moyen); recalculerPop(e); return { decision } }
    case 'remanier': return remanier(e, x.poste, x.ministre)
    case 'promesse': return tenir(e, x.id, x.tenir)
    case 'courrier': {
      const c = e.courrier && C.courriers.find(c => c.id === e.courrier!.id)
      if (!c) return { refus: 'Le courrier est déjà rangé.' }
      const l = LIEUX.get(e.courrier!.lieu)!, m = { mots: { lieu: l.nom, 'lieu.nom': l.nom, 'lieu.a': l.a, 'lieu.de': l.de } }, g = c.gestes[x.geste]
      appliquer(e, c.effets[x.geste], { famille: 'parole' }); if (c.secret?.[x.geste]) e.secrets.push({ id: ++e.compteur, texte: typo("Vous avez gardé un cadeau d'entreprise."), semaine: e.semaine, gravite: 1.6, etat: 'cache' })
      if (g) noter(e, { type: 'lettre', titre: rediger(e, c.de, m), texte: rediger(e, g, m), poids: 1, famille: 'parole' })
      e.courrier = null; recalculerPop(e)
      return g ? { retour: { titre: rediger(e, c.de, m), paras: [rediger(e, g, m)] } } : {}
    }
    case 'discours': if (e.motion && !e.motion.discours) { e.motion.discours = x.id; appliquer(e, x.id === 'offensif' ? ['pm.reputation:fermete +2', 'op.colere +.6'] : x.id === 'humble' ? ['pm.reputation:probite +2', 'pm.reputation:fermete -1'] : ['pm.reputation:competence +1.5'], { famille: 'parole' }); e.motion.pointage = pointer(e, e.motion) } return {}
    case 'lu': { const s = e.situations.find(s => s.no === x.no); const c = closDe(e, x.no); if (s) s.lu = true; if (c) c.lu = true; if (e.alerte === x.no) e.alerte = null; return {} }
    case 'demissionner': terminer(e, 'volontaire'); return {}
  }
}
// Valider la copie : elle devient celle du gouvernement. On peut recommencer la semaine suivante.
function validerBudget(e: Etat): Suite {
  if (e.copie && memeBudget(e.budget, e.brouillon)) return { refus: 'Cette copie est déjà validée. Rien n’a changé depuis.' }
  const debat = (['missions', 'secu'] as const).some(v => phaseBudget(e, v) === 'debat' && !memeBudget({ ...e.budget, ...(v === 'secu' ? { recettes: e.brouillon.recettes, missions: e.brouillon.missions } : { secu: e.brouillon.secu }) }, e.brouillon))
  if (debat && !depenser(e, .5)) return { refus: TROP_TARD }
  const avant = e.budget, t = e.textes.find(t => t.type === 'plf' && t.etape !== 'fait' && t.etape !== 'rejete'), d = dateDe(e.semaine)
  e.budget = copierBudget(e.brouillon)
  e.copie = { no: (e.copie?.no ?? 0) + 1, semaine: e.semaine, annee: t?.annee ?? (d.getUTCMonth() >= 8 ? d.getUTCFullYear() + 2 : d.getUTCFullYear() + 1) }
  if (debat) { amender(e, avant); appliquer(e, ['ex.capital -1', 'ex.solidarite -.6'], { famille: 'budget' }) }
  const reactions = reagirCopie(e); recalculerPop(e)
  return { reactions, retour: { titre: `Copie n° ${e.copie.no}`, paras: [debat ? 'Vos changements partent au Parlement sous forme d’amendements du gouvernement.' : 'La copie est enregistrée. Vous pourrez la rouvrir quand vous voudrez.'] } }
}
function initiative(e: Etat, id: string, cible?: string): Suite {
  const i = INITIATIVES.get(id)!, f = { famille: i.parole ? 'parole' : 'politique' }
  if (e.mode === 'crise') return { refus: 'Tout votre temps va à la crise.' }
  if (i.si && !evaluer(e, i.si, f)) return { refus: 'Ce n’est pas possible maintenant.' }
  if (!depenser(e, i.cout)) return { refus: TROP_TARD }
  const passes = e.usages['ini:' + id] ?? [], recents = passes.filter(w => w > e.semaine - 8).length
  let r = 1 - recents * .33 - Math.max(0, lire(e, 'pm.fatigue') - 55) / 110 + gauss(e) * .17
  if (i.parole) {
    r *= 1.18 - lire(e, 'me.exposition') / 130 + (lire(e, 'me.credibilite') - 50) / 170 + (e.pm.forces.includes('franchise') ? .16 : 0) - (e.pm.faiblesse === 'medias' ? .2 : 0)
    // Parler de ce qui préoccupe les gens, ou de ce qui vous arrange : le pays fait la différence.
    if (cible) r *= .72 + borne(e.v['op.priorite:' + cible]! / Math.max(4, Math.max(...THEMES.map(t => e.v['op.priorite:' + t]!))), 0, 1) * .5
  }
  if (id === 'cheque' || id === 'ristourne') r *= 1 - passes.length * .06
  r = borne(r, .15, 1.6)
  if (i.argent) { bouger(e, 'bu.ponctuel', i.argent) }
  const L = cible && i.cible === 'territoire' ? LIEUX.get(cible) : undefined
  appliquer(e, i.effets, { ...f, r, subst: { ...(i.cible === 'theme' && cible ? { theme: cible } : {}), ...(i.cible === 'groupe' && cible ? { groupe: cible } : {}), ...(i.cible === 'pays' && cible ? { pays: cible } : {}) } })
  if (i.cible === 'theme' && cible && i.parole) for (const c of CATEGORIES) chocCategorie(e, c, (C.themes[cible]!.sensibles[c]! - .9) * r * .7, 'parole')
  if (L) { bouger(e, 'op.terr.' + L.terr, 1.6 * r); e.recus['lieu:' + L.id] = { semaine: e.semaine, n: 1 } }
  ;(e.usages['ini:' + id] ??= []).push(e.semaine)
  const paras = [dire(e, C.initiatives.resultats[r > 1.02 ? 'fort' : r > .6 ? 'moyen' : 'faible'], { mots: {} })]
  if (i.risque === 'chahut') paras.unshift(dire(e, C.initiatives.chahut, { mots: {} }))
  if (i.etude) paras.splice(0, 1, ...etude(e))
  if (id === 'renseignement' || id === 'prevention') paras.push(typo(risques(e)))
  if (L) paras.unshift(typo(`Journée ${L.a}, ${L.dep}. Le préfet avait prévu un parapluie de trop.`))
  recalculerPop(e)
  return { retour: { titre: i.nom, paras } }
}
// Une étude confidentielle dit pourquoi, pas combien.
function etude(e: Etat): string[] {
  const pr = [...THEMES].sort((a, b) => e.v['op.priorite:' + b]! - e.v['op.priorite:' + a]!).slice(0, 3).map(t => C.themes[t]!.le)
  const ecarts = CATEGORIES.map(c => [c, e.v['op.cat.' + c]! - e.ancres[c]! + gauss(e) * 1.5] as const).sort((a, b) => a[1] - b[1])
  const traits = Object.keys(C.traits).sort((a, b) => e.v['pm.reputation:' + b]! - e.v['pm.reputation:' + a]!)
  const M: Record<string, string> = { fermete: 'votre fermeté', ecoute: 'votre écoute', probite: 'votre honnêteté', competence: 'votre compétence', audace: 'votre audace' }
  return [typo(`Les Français parlent d'abord de trois sujets : ${pr[0]}, ${pr[1]} et ${pr[2]}.`), typo(`On vous reconnaît surtout ${M[traits[0]!]}. On doute surtout de ${M[traits.at(-1)!]}.`), typo(`Le décrochage le plus net se trouve chez les ${C.categories[ecarts[0]![0]]!.court}. ${lire(e, 'op.colere') > 60 ? 'Le mot qui revient est « ras-le-bol ».' : lire(e, 'op.confiance') < 25 ? 'Le mot qui revient est « promesses ».' : 'Le mot qui revient est « attendre ».'}`)]
}
function risques(e: Etat): string {
  const l: [string, number][] = [["l'état des ponts et des réseaux d'eau", 60 - lire(e, 'id.infra')], ["les systèmes informatiques des hôpitaux", 55 - lire(e, 'se.cyber_resilience')], ["le réseau électrique cet hiver", 70 - lire(e, 'id.energie')], ["une menace d'attentat jugée sérieuse", lire(e, 'se.terrorisme') - 48], ["des ingérences étrangères en ligne", lire(e, 'se.ingerence') - 42], ["la fatigue des forces de l'ordre", 60 - lire(e, 'so.ordre')], ["la préparation aux crues et aux feux", 55 - lire(e, 'en.prevention')], ["l'état des stocks de l'armée", 56 - lire(e, 'in.defense')]]
  l.sort((a, b) => b[1] - a[1] + gauss(e) * 3)
  return `Deux points inquiètent vos services : ${l[0]![0]} et ${l[1]![0]}.`
}
function remanier(e: Etat, poste: string, id: string): Suite {
  if (!candidats(e, poste).some(m => m.id === id)) return { refus: 'Cette personne n’est pas disponible.' }
  if (!depenser(e, 1)) return { refus: TROP_TARD }
  const vieux = MINISTRABLES.get(e.ministres[poste]!)!, neuf = MINISTRABLES.get(id)!, affaire = e.situations.find(s => s.poste === poste && modele(s).cible_ministre), f = { famille: 'politique' }
  e.anciens.push(vieux.id); installer(e, poste, id)
  appliquer(e, affaire ? ['ex.capital -1', 'me.credibilite +3', 'pm.reputation:fermete +2'] : ['ex.capital -5', 'ex.solidarite -3', 'me.fuites +4', 'pm.reputation:fermete +2'], f)
  if (vieux.parti !== 'sans') bouger(e, 'pa.gr.relation:' + vieux.parti, vieux.parti === neuf.parti ? -2 : -7)
  if (neuf.parti !== 'sans' && neuf.parti !== vieux.parti && GROUPES.includes(neuf.parti)) bouger(e, 'pa.gr.relation:' + neuf.parti, 5)
  e.rancunes.push({ ref: 'ministre:' + vieux.id, texte: typo(`${vieux.nom} a quitté le gouvernement${vieux.genre === 'f' ? ' contre son gré' : ' contre son gré'}`), poids: -1.5, semaine: e.semaine })
  if (vieux.ambition > 60) e.differes.push({ semaine: e.semaine + entier(e, 4, 12), effet: 'me.fuites + 8', famille: 'politique', k: 1, q: 1, r: 1 })
  e.enquetes = e.enquetes.filter(x => x.cible !== poste)
  noter(e, { type: 'remaniement', titre: typo(`${neuf.nom} remplace ${vieux.nom}`), texte: '', poids: 3, famille: 'politique' })
  titreDePresse(e, typo(`${neuf.nom} remplace ${vieux.nom}`), typo(`Le remaniement a tenu dans un communiqué de quatre lignes. ${vieux.nom} l'a appris ${affaire ? 'en la demandant' : 'par un appel de huit minutes'}.`), 'palais', 6)
  const paras = [typo(`${vieux.nom} quitte le gouvernement. ${neuf.nom} prend le portefeuille « ${POSTES.get(poste)!.nom} ».`)]
  if (affaire) { affaire.avance = borne(affaire.avance + 62, 0, 130); affaire.tension = borne(affaire.tension - 25, 0, 110); affaire.gestes.push({ verbe: 'sanctionner', ton: 'ferme', semaine: e.semaine, classe: 'percee' }); if (affaire.avance >= REGLE) finir(e, affaire, 'reglee'); paras.push('L’affaire perd son principal personnage. Elle continue sans lui, plus bas dans la page.') }
  recalculerPop(e)
  return { retour: { titre: 'Remaniement', paras } }
}
function tenir(e: Etat, id: number, ok: boolean): Suite {
  const p = e.promesses.find(p => p.id === id && p.etat === 'ouverte')
  if (!p) return { refus: 'Cette promesse est soldée.' }
  if (ok) {
    if (!depenser(e, .5)) return { refus: TROP_TARD }
    p.etat = 'tenue'; bouger(e, 'bu.ponctuel', p.cout); bouger(e, 'bu.promesses', -p.cout)
    appliquer(e, ['me.credibilite +1.6', 'pm.reputation:probite +1.8', 'op.confiance +.5', 'op.pop +.25'], { famille: 'promesses' })
    if (p.ref) { e.rancunes.push({ ref: p.ref, texte: 'se souvient que vous avez tenu parole', poids: 1, semaine: e.semaine }); if (p.ref.startsWith('dep:')) bouger(e, 'pa.dep.loyaute:' + p.ref.slice(4), 7); if (p.ref.startsWith('chef:')) bouger(e, 'pa.gr.relation:' + p.ref.slice(5), 5); if (p.ref.startsWith('syn:')) bouger(e, 'so.syndicats.relation:' + p.ref.slice(4), 6) }
    noter(e, { type: 'promesse', titre: typo(`Promesse tenue : ${p.texte.toLowerCase()}`), texte: '', poids: 1, famille: 'promesses' })
    return { retour: { titre: 'Promesse tenue', paras: [typo(`C'est fait : ${p.texte.toLowerCase()}. ${maj(p.a)} l'a reconnu, du bout des lèvres.`)] } }
  }
  trahir(e, p)
  return { retour: { titre: 'Promesse abandonnée', paras: ['Vous l’avez dit vous-même. C’est plus honnête, et presque aussi cher.'] } }
}
function trahir(e: Etat, p: Etat['promesses'][number]): void {
  p.etat = 'trahie'; bouger(e, 'bu.promesses', -p.cout)
  appliquer(e, ['me.credibilite -3', 'pm.reputation:probite -3.5', 'op.confiance -1', 'op.pop -.5', 'op.colere +.6'], { famille: 'promesses' })
  if (p.ref) { e.rancunes.push({ ref: p.ref, texte: typo(`attend toujours : ${p.texte}`), poids: -2, semaine: e.semaine }); e.pactes = e.pactes.filter(x => x.ref !== p.ref); if (p.ref.startsWith('dep:')) bouger(e, 'pa.dep.loyaute:' + p.ref.slice(4), -16); if (p.ref.startsWith('chef:')) bouger(e, 'pa.gr.relation:' + p.ref.slice(5), -11); if (p.ref.startsWith('syn:')) bouger(e, 'so.syndicats.relation:' + p.ref.slice(4), -12) }
  noter(e, { type: 'trahison', titre: typo(`Promesse non tenue : ${p.texte.toLowerCase()}`), texte: '', poids: 3, famille: 'promesses' })
  if (p.situation && chance(e, .6)) e.prevues.push({ id: p.situation, semaine: e.semaine + entier(e, 1, 5), k: 2, lieu: p.lieu })
}

// ——— Crise : jour par jour ———
export function commencerCrise(e: Etat, s: Situation): void {
  const m = modele(s)
  if (!m.crise || s.k < 2 || e.crise || e.mode !== 'semaine' || e.semaine - e.derniereCrise < 4) return
  s.crise = true; s.jours = 0
  e.crise = { no: s.no, jour: 1, max: 2 + s.k, temps: 3, fil: [], vus: [], semaineTemps: lire(e, 'pm.temps'), enveloppe: enveloppeDe(s) }
  e.mode = 'crise'; e.derniereCrise = e.semaine
  if (m.drame) bouger(e, 'op.ralliement', 2 * s.k)
  e.crise.fil.push({ jour: 1, h: 'Maintenant', texte: dire(e, C.crise.ouvertures, { mots: {} }) })
  depecher(e, s)
}
// L'argent que Bercy débloque sans discussion pendant une crise. Au-delà, il faudra attendre le budget.
const enveloppeDe = (s: Situation) => { const total = Math.round(modele(s).prix * s.k * 2.2 * 1000) / 1000; return { total, reste: total } }
function depecher(e: Etat, s: Situation): void {
  const c = e.crise!, L = C.crise.depeches, libres = L.map((_, i) => i).filter(i => !c.vus.includes(i))
  const h = (t: string) => { const [a, b] = t.split(' h '); const x = +a! + +b! / 60; return x < 5.5 ? x + 24 : x }
  const pris = melange(e, libres).slice(0, 2).sort((a, b) => h(L[a]!.h) - h(L[b]!.h))
  for (const i of pris) {
    const d = L[i]!; c.vus.push(i); c.fil.push({ jour: c.jour, h: typo(d.h), texte: rediger(e, d.texte, motsSituation(e, s)) })
    // Une dépêche peut alourdir un objectif encore ouvert. Elle n'en rouvre aucun : sinon, c'est la tension qui monte.
    const o = d.besoin && objectifs(e, s).find(o => o.axe === d.besoin)
    if (o && !o.fait) s.besoins[d.besoin!]! += .12; else if (d.besoin) s.tension = borne(s.tension + 2 * reglage(e).tension, 0, 99)
    appliquer(e, d.effets, { famille: modele(s).famille, k: s.k })
  }
}
export function jourSuivant(e: Etat): void {
  const c = e.crise!, s = e.situations.find(s => s.no === c.no)
  if (!s) { cloreCrise(e, true); return }
  const agi = c.temps < 3, avant = photo(e), connus = objectifs(e, s).map(o => o.axe)
  s.tension = borne(s.tension + (4 + s.k * 1.9 + (agi ? 0 : 3)) * reglage(e).tension - (agi ? 5 : 0) - s.avance * .05 + gauss(e) * 3, 0, 110)
  appliquer(e, modele(s).semaine, { famille: modele(s).famille, k: s.k * .22 * (.5 + s.tension / 100) }); recalculerPop(e)
  if (s.compl >= 0 && !s.complVue && c.jour >= 2) { const m = modele(s).complications![s.compl]!; s.complVue = true; for (const a in m.besoins) s.besoins[a as 'verite'] = (s.besoins[a as 'verite'] ?? 0) + m.besoins![a as 'verite']!; const t = rediger(e, m.texte, motsSituation(e, s)); s.suivi.push({ semaine: e.semaine, texte: t }); c.fil.push({ jour: c.jour + 1, h: '5 h 30', texte: t }); appliquer(e, m.effets, { famille: modele(s).famille, k: s.k })
    for (const o of objectifs(e, s)) if (!connus.includes(o.axe)) c.fil.push({ jour: c.jour + 1, h: 'Nouveau', texte: typo(`Un objectif s'ajoute : ${nomObjectif(s, o.axe).charAt(0).toLowerCase() + nomObjectif(s, o.axe).slice(1)}.`) }) }
  s.jours = c.jour
  const fini = passer(e, s, true) === 'finie'
  cumuler(closDe(e, s.no)?.cumul ?? s.cumul, ecart(avant, photo(e)))
  if (fini || c.jour >= c.max) { conclure(e, s); return }
  c.jour++; c.temps = 3
  depecher(e, s)
}
// Ce que donnerait une fermeture de la cellule maintenant.
export const verdict = (s: Situation): IssueId => (s.avance > 82 ? 'reglee' : s.avance >= 60 ? 'reglee_faible' : s.tension > 62 ? 'degenere' : 'enlisee')
// La fin d'une crise : on juge ce qui a été obtenu, et on le dit.
function conclure(e: Etat, s: Situation): void {
  const avant = photo(e)
  s.jours = e.crise?.jour ?? s.jours
  if (e.situations.includes(s)) { s.fin = e.semaine; finir(e, s, verdict(s)) }
  recalculerPop(e)
  const clos = closDe(e, s.no); if (clos) cumuler(clos.cumul, ecart(avant, photo(e)))
  cloreCrise(e, !!clos && clos.issue.startsWith('reglee'))
}
function cloreCrise(e: Etat, bonne: boolean): void {
  const c = e.crise
  if (!c) return
  e.crise = null; e.mode = 'semaine'; e.alerte = null
  e.resume ??= { semaine: e.semaine, lignes: [], scrutins: [] }
  e.resume.lignes.push({ titre: 'Fin de la cellule de crise', texte: dire(e, C.crise.clotures[bonne ? 'bonne' : 'mauvaise'], { mots: {} }), ton: bonne ? 'bon' : 'mauvais' })
  // La semaine a filé pendant ce temps.
  ecrire(e, 'pm.temps', Math.max(0, c.semaineTemps - Math.min(c.semaineTemps, c.jour * 1.6))); bouger(e, 'pm.fatigue', 2 + c.jour)
}

// ——— La semaine passe ———
export function avancer(e: Etat): void {
  if (e.mode === 'fin') return
  if (e.mode === 'crise') { jourSuivant(e); return }
  if (e.mode === 'veille') { voteMotion(e); return }
  if (e.mode === 'vote') {
    const r = e.motion!.resultat!
    if (r.tombe) { terminer(e, 'censure', { voix: r.voix, seuil: r.seuil }) } else { apresMotion(e); recalculerPop(e) }
    return
  }
  e.resume = { semaine: e.semaine, lignes: [], scrutins: [] }
  // Un texte à l'ordre du jour que vous n'avez pas tranché est mis aux voix.
  for (const t of aDecider(e)) decider(e, t, 'vote')
  for (const s of [...e.situations]) { const avant = photo(e); passer(e, s); cumuler(closDe(e, s.no)?.cumul ?? s.cumul, ecart(avant, photo(e))) }
  soldes(e)
  semaineParlement(e)
  economie(e); societe(e); medias(e); monde(e); executif(e); premierMinistre(e); opinion(e)
  if (e.campagne) { e.campagne.semaines--; if (e.campagne.semaines <= 0 && voterLegislatives(e)) return }
  // Lundi suivant.
  e.semaine++; e.alerte = null; e.surprises = []
  const d = dateDe(e.semaine), an = d.getUTCFullYear(), jour1 = d.getUTCDate() <= 7
  echoir(e)
  if (d.getUTCMonth() === 8 && jour1) ouvrirAutomne(e, an)
  if (d.getUTCMonth() === 9 && jour1) nouvelleSession(e)
  const f = lire(e, 'pm.fatigue')
  ecrire(e, 'pm.temps', 10 - (f > 78 ? 2 : f > 62 ? 1 : 0) - (e.campagne ? 3 : 0) + (e.pm.forces.includes('autorite') ? .5 : 0))
  if (jour1) { barometre(e); if (e.mode as string === 'fin') return }
  if (lire(e, 'pm.sante') < 12) { terminer(e, 'sante'); return }
  if (e.semaine >= 188) { terminer(e, 'terme'); return }
  if (!e.campagne) {
    const nees = naissances(e)
    if (jour1) dissoudre(e)
    if (!e.campagne && motionSpontanee(e)) { presser(e); suivre(e); recalculerPop(e); return }
    const crise = nees.find(s => modele(s).crise && s.k >= 2)
    if (crise) { commencerCrise(e, crise); if (e.crise) e.alerte = crise.no }
  }
  courrier(e); presser(e); suivre(e); recalculerPop(e)
}
function soldes(e: Etat): void {
  const S = e.semaine
  for (const p of e.promesses) if (p.etat === 'ouverte' && p.echeance <= S) { trahir(e, p); e.resume!.lignes.push({ titre: 'Promesse non tenue', texte: typo(`${maj(p.a)} rappelle votre engagement ${de(moisFr(p.semaine))} : ${p.texte.charAt(0).toLowerCase() + p.texte.slice(1)}.`), ton: 'mauvais' }) }
  e.promesses = e.promesses.filter(p => p.etat === 'ouverte' || p.semaine > S - 60)
  let sorti = false
  for (const s of e.secrets) if (!sorti && s.etat === 'cache' && S > s.semaine && chance(e, .011 * s.gravite * (lire(e, 'me.fuites') / 35) * (S - s.semaine > 50 ? .3 : 1))) {
    s.etat = 'sorti'; sorti = true
    appliquer(e, ['me.credibilite -4*k', 'pm.reputation:probite -4*k', 'op.confiance -1*k', 'op.pop -.9*k', 'me.reseaux +8'], { famille: 'affaires', k: s.gravite })
    noter(e, { type: 'revelation', titre: 'Une manœuvre révélée', texte: s.texte, poids: 4, famille: 'affaires' })
    titreDePresse(e, dire(e, C.presse.secret.titres, { mots: {} }), rediger(e, C.presse.secret.chapo, { mots: { fait: s.presse ?? s.texte } }), 'palais', 10)
    e.resume!.lignes.push({ titre: 'Un secret est sorti', texte: s.texte, ton: 'mauvais' })
  }
  for (const q of e.enquetes.filter(q => q.semaine <= S)) if (!e.situations.some(s => s.id === 'affaire_ministre')) { creer(e, 'affaire_ministre', { poste: q.cible, k: e.v['ex.min.dossier:' + q.cible]! >= 2 ? 3 : 2 }); e.v['ex.min.dossier:' + q.cible] = .3; e.causes.affaires! -= .1 }
  e.enquetes = e.enquetes.filter(q => q.semaine > S)
  // Un ministre qui n'y croit plus s'en va.
  for (const p of C.postes) if (e.v['ex.min.loyaute:' + p.id]! < 14 && chance(e, .2)) {
    const vieux = MINISTRABLES.get(e.ministres[p.id]!)!, l = candidats(e, p.id); if (!l.length) continue
    const neuf = choix(e, l); e.anciens.push(vieux.id); installer(e, p.id, neuf.id)
    appliquer(e, ['ex.capital -5', 'ex.solidarite -6', 'op.pop -.8', 'me.couverture -4'], { famille: 'politique' })
    noter(e, { type: 'demission', titre: typo(`${vieux.nom} démissionne`), texte: '', poids: 4, famille: 'politique' })
    e.resume!.lignes.push({ titre: typo(`${vieux.nom} démissionne`), texte: typo(`La lettre a été publiée avant d'être reçue. ${neuf.nom} assure la suite.`), ton: 'mauvais' })
    titreDePresse(e, typo(`${vieux.nom} claque la porte`), 'La lettre fait une page. Votre nom n’y figure pas, on ne voit que lui.', 'palais', 11)
  }
  e.rancunes = e.rancunes.filter(r => r.semaine > S - 70)
}
// Le baromètre mensuel : ce que le pays pense, à quelques points près. Sous dix, le président appelle.
function barometre(e: Etat): void {
  recalculerPop(e)
  const m = 2.4, mesure = (x: number) => Math.round(borne(x + gauss(e) * m * .55, 1, 95))
  const b: Barometre = { semaine: e.semaine, pop: mesure(lire(e, 'op.pop')), president: mesure(lire(e, 'ex.pop_president')), cats: Object.fromEntries(CATEGORIES.map(c => [c, Math.round(borne(e.v['op.cat.' + c]! + gauss(e) * 2, 1, 95))])), marge: Math.round(m), interet: [...THEMES].sort((a, b) => e.v['op.priorite:' + b]! - e.v['op.priorite:' + a]!)[0]! }
  const av = e.barometres.at(-1); e.barometres.push(b)
  e.resume!.barometre = b; e.resume!.bilan = bilan(e, b, av)
  const d = b.pop - (av?.pop ?? 33), P = C.presse.sondage[d >= 2 ? 'hausse' : d <= -2 ? 'baisse' : 'stable']!
  if (Math.abs(d) >= 2 || chance(e, .3)) titreDePresse(e, dire(e, P, { mots: { pop: b.pop, ecart: Math.abs(d) } }), typo(`Le baromètre ${de(MOIS[dateDe(e.semaine).getUTCMonth()]!)} donne ${b.pop} % d'approbation. Le président est à ${b.president} %.`), 'palais', 3 + Math.abs(d))
  if (b.pop < 10) terminer(e, 'demission')
}
function bilan(e: Etat, b: Barometre, av?: Barometre): string[] {
  const R = C.recit.bilan, ref = av ?? { pop: 33, cats: b.cats }, d = b.pop - ref.pop
  const e2 = CATEGORIES.filter(c => c !== 'agriculteurs').map(c => [c, b.cats[c]! - (ref.cats[c] ?? 0)] as const).sort((x, y) => x[1] - y[1]), nom = (c: string) => C.categories[c]!.court
  const niveau = (x: number, bas: number, haut: number) => (x < bas ? 'mauvais' : x > haut ? 'bon' : 'moyen'), m = { mots: { pire: nom(e2[0]![0]), meilleure: nom(e2.at(-1)![0]) } }
  return [dire(e, R.pop![d >= 2 ? 'hausse' : d <= -2 ? 'baisse' : 'stable']!, m), dire(e, R.parlement![niveau(lire(e, 'ex.solidarite') + lire(e, 'ex.capital') * .3, 58, 74)]!, m), dire(e, R.economie![niveau(lire(e, 'ec.croissance'), .1, .9)]!, m), dire(e, R.rue![lire(e, 'op.colere') > 60 ? 'mauvais' : lire(e, 'op.colere') > 47 ? 'moyen' : 'bon']!, m)]
}
function courrier(e: Etat): void {
  if (e.courrier || !chance(e, .3)) { if (e.courrier && chance(e, .6)) e.courrier = null; return }
  const l = C.courriers.filter(c => (e.recus['courrier:' + c.id]?.semaine ?? -999) < e.semaine - (c.une_fois ? 999 : 70))
  if (!l.length) return
  const c = choix(e, l), li = choix(e, C.lieux), m = { mots: { lieu: li.nom, 'lieu.nom': li.nom, 'lieu.a': li.a, 'lieu.de': li.de } }
  e.recus['courrier:' + c.id] = { semaine: e.semaine, n: 1 }
  e.courrier = { id: c.id, de: rediger(e, c.de, m), texte: rediger(e, c.texte, m), lieu: li.id }
}
// La une : le fait le plus lourd, sinon l'humeur du pays.
function presser(e: Etat): void {
  const l = prendreTitres(e), mots = { mots: { pop: Math.round(e.barometres.at(-1)?.pop ?? lire(e, 'op.pop')), taux: nombre(lire(e, 'ec.taux'), 1), inflation: nombre(lire(e, 'ec.inflation'), 1), chomage: nombre(lire(e, 'ec.chomage'), 1), croissance: nombre(lire(e, 'ec.croissance'), 1), deficit: nombre(lire(e, 'bu.deficit'), 1) } }
  for (const s of e.situations) if (!l.some(t => t.no === s.no) && (s.debut === e.semaine || (s.tension > 72 && chance(e, .5)))) l.push({ no: s.no, titre: dire(e, s.tension > 72 ? modele(s).presse.pire : modele(s).presse.debut, motsSituation(e, s)), chapo: s.tension > 72 && s.suivi.length ? s.suivi.at(-1)!.texte : s.note[0]!, scene: modele(s).scene, poids: 3 + s.k * 2 + s.tension / 25 + entre(e, 0, 2), lieu: s.lieu })
  const fond = C.presse.unes.filter(u => !u.si || evaluer(e, u.si, { famille: 'medias' })), u = pondere(e, fond, u => (u.poids ?? 1.4) * (u.titres.some(t => (e.vus[clef(t)] ?? -99) > e.semaine - 14) ? .06 : 1))!
  l.push({ titre: dire(e, u.titres, mots), chapo: rediger(e, u.chapo, mots), scene: u.scene, poids: u.si ? 5 : 2 })
  l.sort((a, b) => b.poids - a.poids)
  const t = l[0]!, pente = lire(e, 'me.couverture'), dispo = melange(e, C.medias), villes = C.lieux.filter(l => l.a.startsWith('à ') || l.a.startsWith('au ')), li = () => { const x = choix(e, villes); return { mots: { 'lieu.a': x.a, 'lieu.de': x.de, 'lieu.nom': x.nom } } }
  const breve = () => rediger(e, choisir(e, C.presse.breves), li())
  const autres = l.slice(1, 4).map((x, i) => ({ titre: x.titre, media: dispo[(i + 1) % dispo.length]!.id }))
  const humeur = pente > 12 ? 'positif' : pente < -8 ? 'negatif' : 'neutre'
  e.une = { titre: t.titre, chapo: t.chapo, scene: t.scene, media: dispo[0]!.id, lieu: t.lieu, autres, breves: [breve(), breve()], reseau: [dire(e, C.presse.reseau[humeur], { mots: {} })] }
  // La presse nourrit l'opinion à son tour.
  if (t.poids > 9) bouger(e, 'me.reseaux', 3)
}
const clef = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) }
const SUIVIES = ['op.pop', 'ex.pop_president', 'op.colere', 'ec.croissance', 'ec.chomage', 'ec.inflation', 'ec.taux', 'bu.deficit', 'bu.dette', 'ec.carburant', 'ex.solidarite', 'pm.fatigue']
function suivre(e: Etat): void { for (const n of SUIVIES) (e.histoire[n] ??= []).push(Math.round(lire(e, n) * 100) / 100) }

// ——— Dissolution et législatives (version simple) ———
function dissoudre(e: Etat): void {
  if (e.semaine < 30 || e.campagne || e.textes.some(t => t.etape === 'final')) return
  const bloque = lire(e, 'bu.regime') > 0 || lire(e, 'op.pop') < 18
  if (!chance(e, lire(e, 'ex.p_dissolution') * (bloque ? .85 : .33))) return
  e.campagne = { semaines: 4, elan: 0, gestes: [] }
  noter(e, { type: 'dissolution', titre: "Le président dissout l'Assemblée", texte: '', poids: 9, famille: 'politique' })
  e.resume!.lignes.push({ titre: 'L’Assemblée est dissoute', texte: 'Le président vous a prévenu à 19 h 40, pour une allocution à 20 heures. Les Français votent dans quatre semaines. Vous menez la campagne.', ton: 'neutre' })
  titreDePresse(e, 'Dissolution', 'Le président a rendu la parole aux électeurs. Il en a gardé un peu pour lui.', 'palais', 25)
}
function voterLegislatives(e: Etat): boolean {
  const pop = lire(e, 'op.pop'), base = 209, r = 1 + (pop - 33) * .021 + e.campagne!.elan * .02 + (24 - Math.abs(24 - lire(e, 'ex.pop_president'))) * 0 + gauss(e) * .07
  const socle = Math.round(borne(base * r, 60, 330)), reste = 577 - socle, blocs = { gauche: 193 * (1 + (lire(e, 'op.colere') - 50) * .006 + gauss(e) * .08), patriote: 137 * (1.22 + (45 - lire(e, 'so.securite')) * .008 + (lire(e, 'op.injustice') - 50) * .008 + gauss(e) * .1), centre: 35 * (1 + gauss(e) * .15) }
  const tot = blocs.gauche + blocs.patriote + blocs.centre
  const donner = (bloc: string, n: number) => { const l = GROUPES.filter(g => C.groupes[g]!.bloc === bloc), s = l.reduce((x, g) => x + C.groupes[g]!.sieges, 0); let rest = n; l.forEach((g, i) => { const k = i === l.length - 1 ? rest : Math.round(n * C.groupes[g]!.sieges / s); ecrire(e, 'pa.sieges:' + g, k); rest -= k }) }
  const G = Math.round(reste * blocs.gauche / tot), P = Math.round(reste * blocs.patriote / tot)
  donner('socle', socle); donner('gauche', G); donner('patriote', P); donner('centre', reste - G - P); ecrire(e, 'pa.vacants', 0)
  e.campagne = null
  const gagne = socle >= G * .92 && socle >= P * .92 && socle >= 165
  noter(e, { type: 'election', titre: gagne ? `Législatives : ${socle} sièges, vous restez` : `Législatives : ${socle} sièges`, texte: `Gauche : ${G}. Droite nationale : ${P}.`, poids: 11, famille: 'politique' })
  if (!gagne) { terminer(e, 'election', { sieges: socle }); return true }
  appliquer(e, ['ex.capital +18', 'ex.president +6', 'op.usure -1.5', 'ex.p_dissolution = 0', 'ec.confiance_marches +5', 'ex.solidarite +8'], { famille: 'politique' })
  e.resume!.lignes.push({ titre: 'Vous restez à Matignon', texte: typo(`Votre camp obtient ${socle} sièges. La gauche en a ${G}, la droite nationale ${P}. Le président vous a renommé avant minuit.`), ton: 'bon' })
  return false
}
export const GESTES_CAMPAGNE: { id: string; nom: string; note: string; cout: number }[] = [
  { id: 'meeting', nom: 'Tenir une réunion publique', note: 'Une salle pleine, des drapeaux, une voix qui lâche.', cout: 2 },
  { id: 'circo', nom: 'Soutenir un député menacé', note: 'Un marché, un café, une photo pour son affiche.', cout: 1.5 },
  { id: 'debat', nom: 'Débattre à la télévision', note: 'Deux heures contre trois adversaires. On retiendra dix secondes.', cout: 2.5 },
  { id: 'accord', nom: 'Négocier des désistements', note: 'Une carte de France, un crayon, des regrets.', cout: 2 },
]
export function faireCampagne(e: Etat, id: string): Suite {
  const g = GESTES_CAMPAGNE.find(g => g.id === id), c = e.campagne
  if (!g || !c) return { refus: 'Aucune campagne en cours.' }
  if (!depenser(e, g.cout)) return { refus: TROP_TARD }
  const deja = c.gestes.filter(x => x === id).length, r = (1 - deja * .22) * (1 + gauss(e) * .35) * (id === 'debat' ? .4 + lire(e, 'me.credibilite') / 70 : id === 'accord' ? .6 + lire(e, 'ex.solidarite') / 110 : 1)
  c.gestes.push(id); c.elan += { meeting: .9, circo: .8, debat: 1.6, accord: 1.2 }[id]! * r
  if (id === 'debat') { chocCategorie(e, choix(e, CATEGORIES), 2 * (r - .5), 'parole'); bouger(e, 'me.exposition', 9) }
  recalculerPop(e)
  return { retour: { titre: g.nom, paras: [typo(r > 1 ? "La salle a répondu. Vos adversaires ont changé leur discours du lendemain." : r > .5 ? "Correct. Personne n'a changé d'avis, quelques-uns ont changé de ton." : "Rien n'a pris. Le micro non plus, au début.")] } }
}

// ——— La fin ———
export function terminer(e: Etat, type: string, plus: { voix?: number; seuil?: number; sieges?: number } = {}): void {
  const R = C.recit, F = R.fin[type]!, sem = e.semaine, mots = { mots: { date: dateFr(e.semaine, type === 'censure' ? 1 : 0), semaines: sem, pop: e.barometres.at(-1)?.pop ?? 0, voix: plus.voix, sieges: plus.sieges } as Record<string, string | number | undefined> }
  const recit: string[] = [rediger(e, choix(e, F.ouverture), mots), rediger(e, choix(e, R.duree[sem < 20 ? 'court' : sem < 80 ? 'moyen' : 'long']!), mots)]
  // Pourquoi : les causes les plus lourdes, dans l'ordre, et les moments que l'on retiendra.
  const pires = Object.entries(e.causes).filter(([k, x]) => x < -1.2 && R.causes[k]).sort((a, b) => a[1] - b[1]).slice(0, 3)
  if (pires.length) recit.push(typo(pires.map(([k]) => rediger(e, R.causes[k]!, { mots: {} })).join('. ') + '.'))
  const mieux = Object.entries(e.causes).filter(([k, x]) => x > 1.5 && R.causes[k]).sort((a, b) => b[1] - a[1])[0]
  const temps = [...e.faits].sort((a, b) => b.poids - a.poids).filter(f => f.titre && f.type !== 'nomination' && f.type !== 'motion').slice(0, 6).sort((a, b) => a.semaine - b.semaine)
  if (temps.length) recit.push(typo('On retiendra : ' + temps.map(f => `${f.titre} (${moisFr(f.semaine)})`).join(' ; ') + '.'))
  if (mieux) recit.push(typo(`Une chose a tenu, malgré tout : ${({ securite: 'le pays s’est senti gardé', catastrophe: 'on vous a vu là où il fallait être', social: 'on se parlait encore', international: 'la voix de la France a porté', reformes: 'quelques lois vous survivront', parole: 'on vous écoutait', politique: 'votre camp vous a suivi', economie: 'les comptes ont résisté', sante: 'des services ont rouvert', promesses: 'vous avez tenu parole', budget: 'il y avait un budget', territoires: 'on vous a vu loin de Paris', medias: 'la presse vous respectait', numerique: 'l’État a repris la main sur ses machines' } as Record<string, string>)[mieux[0]] ?? 'le travail'}.`))
  const tenues = e.promesses.filter(p => p.etat === 'tenue').length, trahies = e.promesses.filter(p => p.etat === 'trahie').length
  if (tenues + trahies > 1) recit.push(typo(!trahies ? `Vous avez tenu vos promesses. Toutes. Personne ne l'a relevé.` : !tenues ? `Vous n'avez tenu aucune de vos ${trahies} promesses. Cela, on l'a relevé.` : `Vous avez tenu ${tenues} ${tenues > 1 ? 'promesses' : 'promesse'} et oublié ${trahies > 1 ? `les ${trahies} autres` : "l'autre"}.`))
  e.fin = { type, titre: rediger(e, F.titre, { mots: {} }), semaine: sem, recit, voix: plus.voix, seuil: plus.seuil }
  e.mode = 'fin'; e.motion = null; e.crise = null; e.campagne = null
}
