// Naissance, évolution et fin des dossiers. Un dossier assemble un modèle, une cause, un lieu, une complication.
import { chance, choix, entier, entre, gauss, hasard, melange, pondere } from './alea.ts'
import { AXES, C, LIEUX, PAYS, SITUATIONS, MINISTRABLES, POSTES } from './contenu.ts'
import type { Axe, Modele, Vecteur } from './contenu.ts'
import { ajouter, borne, dateDe, dateFr, JOURS, lire, moisFr, reglage } from './etat.ts'
import type { Etat, IssueId, Situation, TitreCandidat } from './etat.ts'
import { objectifs } from './objectifs.ts'
import { appliquer, evaluer } from './effets.ts'
import { a, choisir, de, dire, maj, nombre, rediger, typo } from './texte.ts'
import type { ContexteTexte, Mots } from './texte.ts'

export const modele = (s: Situation): Modele => SITUATIONS.get(s.id)!
export const causeDe = (s: Situation) => modele(s).causes.find(c => c.id === s.cause)!
export const ministreDe = (e: Etat, poste: string) => MINISTRABLES.get(e.ministres[poste]!)!
export const ampleur = (k: number) => [1, 1.12, 1.68, 2.35][k]!

// Nombres : arrondis comme dans une note, avec une petite incertitude.
function arrondir(e: Etat, x: number): number {
  const v = x > 100 ? x * entre(e, .86, 1.16) : x > 12 ? x + entier(e, -2, 2) : x
  const p = v >= 1e5 ? 1e4 : v >= 1e4 ? 1e3 : v >= 1e3 ? 100 : v >= 100 ? 10 : 1
  return Math.max(1, Math.round(v / p) * p)
}
export function motsSituation(e: Etat, s: Situation): ContexteTexte {
  const m = modele(s), l = s.lieu ? LIEUX.get(s.lieu) : undefined, p = s.pays ? PAYS.get(s.pays) : undefined
  const poste = s.poste ?? C.themes[m.theme]!.poste, min = ministreDe(e, poste), allie = PAYS.get('allemagne')!
  const mots: Mots = {
    jour: 'lundi', cause: causeDe(s).texte.replace(/\{h\}/g, nombre(s.n.h ?? 0)).replace(/\{c\}/g, nombre(s.n.c ?? 0)), objet: s.objet,
    'ministre.nom': min.nom, 'ministre.poste': POSTES.get(poste)!.ministre, 'ministre.le': min.genre === 'f' ? 'la ministre' : 'le ministre', 'ministre.Le': min.genre === 'f' ? 'La ministre' : 'Le ministre', 'ministre.a': min.genre === 'f' ? 'à la ministre' : 'au ministre',
    'pays_ue.nom': allie.nom, titre: s.titre, theme: C.themes[m.theme]!.le,
  }
  if (l) Object.assign(mots, { lieu: l.nom, 'lieu.nom': l.nom, 'lieu.a': l.a, 'lieu.de': l.de, 'lieu.dep': l.dep })
  if (p) Object.assign(mots, { pays: p.nom, 'pays.a': p.a, 'pays.de': p.de, 'pays.titre': p.titre, 'pays.chef': p.chef })
  if (s.depute) mots.depute = C.deputes.find(d => d.id === s.depute)?.nom
  for (const k in s.n) { mots[k] = nombre(s.n[k]!); mots[k + '+'] = nombre(arrondirSimple(s.n[k]! * 2.2)) }
  return { mots, ministre: min.genre }
}
const arrondirSimple = (x: number) => { const p = x >= 1e5 ? 1e4 : x >= 1e4 ? 1e3 : x >= 1e3 ? 100 : x >= 100 ? 10 : 1; return Math.round(x / p) * p }

// Le risque caché des ministres et le vôtre sont exposés aux formules de poids.
export function locaux(e: Etat): Record<string, number> {
  const postes = C.postes.map(p => p.id)
  return {
    'ministre.risque': Math.max(...postes.map(p => e.v['ex.min.dossier:' + p]!)),
    'ministre.competence_min': Math.min(...postes.map(p => e.v['ex.min.competence:' + p]!)),
    'pm.risque': e.pm.faiblesse === 'passe' ? 2.2 : .35,
  }
}
export function poidsDe(e: Etat, m: Modele): number {
  if (e.situations.some(s => s.id === m.id)) return 0
  if ((e.repos[m.id] ?? -99) + m.repos > e.semaine) return 0
  if (m.majeure && e.situations.some(s => modele(s).majeure)) return 0
  return Math.max(0, evaluer(e, m.poids, { famille: m.famille, locaux: locaux(e) }))
}

const SOURCES: Record<string, string> = {
  prefet: 'Note du préfet', depeche: "Dépêche d'agence", ministre: 'Appel du ministre', presse: 'Un journal, demain matin', courrier: 'Courrier signalé', reseau: 'Vidéo en ligne', depute: "Message d'un député", ambassade: "Télégramme d'ambassade", tresor: 'Note du Trésor', operateur: "Appel de l'opérateur", agence: "Note d'agence sanitaire", lettre: 'Lettre anonyme', journaliste: "Question d'une journaliste", parlement: 'Note parlementaire', president_bureau: "Appel de l'Élysée",
}
export const SOURCES_CONNUES = Object.keys(SOURCES)
export interface Options { k?: number; lieu?: string; pays?: string; poste?: string; surprise?: boolean; cause?: string; rappel?: string }
export function creer(e: Etat, id: string, o: Options = {}): Situation {
  const m = SITUATIONS.get(id)!
  const R = reglage(e)
  const k = Math.max(m.k_min ?? 1, o.k ?? (m.id === 'incident_diplomatique' || m.gaffe ? pondere(e, [1, 2], x => (x === 1 ? 3 : 1))! : pondere(e, [1, 2, 3], x => [0, 4.2, 3, 1.1 + lire(e, 'op.colere') / 90][x]!)!))
  const causes = m.causes.filter(c => !c.si || evaluer(e, c.si, { famille: m.famille }))
  const c = o.cause ? m.causes.find(x => x.id === o.cause)! : choix(e, causes.length ? causes : m.causes)
  const compl = m.complications && chance(e, .55 * R.complications) ? Math.floor(hasard(e) * m.complications.length) : -1
  const tagL = m.ou, tagP = m.pays
  const pris = new Set(e.situations.map(s => s.lieu))
  const lieux = tagL ? C.lieux.filter(l => l.t.includes(tagL)) : []
  const frais = lieux.filter(l => !pris.has(l.id) && (e.recus['lieu:' + l.id]?.semaine ?? -99) < e.semaine - 12)
  const lieu = o.lieu && LIEUX.get(o.lieu) ? o.lieu : lieux.length ? choix(e, frais.length ? frais : lieux).id : undefined
  const pays = o.pays ?? (tagP ? pondere(e, C.pays.filter(p => p.t.includes(tagP)), p => (tagP === 'tension' ? 1.6 - e.v['in.pays.relation:' + p.id]! / 80 : 1) * ((e.recus['pays:' + p.id]?.semaine ?? -99) > e.semaine - 15 ? .15 : 1))?.id : undefined)
  const poste = o.poste ?? (m.cible_ministre ? pondere(e, C.postes, p => e.v['ex.min.dossier:' + p.id]! + .02)!.id : m.gaffe ? pondere(e, C.postes, p => 105 - e.v['ex.min.competence:' + p.id]!)!.id : undefined)
  const s: Situation = {
    no: ++e.compteur, id, k, cause: c.id, compl, complVue: false, lieu, pays, objet: m.objets ? choix(e, m.objets) : undefined, poste,
    depute: m.acteurs.depute ? choix(e, C.deputes.filter(d => ['cap', 'conservateurs', 'elan', 'humanistes', 'tl'].includes(d.groupe))).id : undefined,
    n: {}, titre: '', note: [], source: SOURCES[choix(e, m.de)]!, avis: { conseiller: '', texte: '', juste: true }, debut: e.semaine, fin: e.semaine + entier(e, m.duree[0], m.duree[1]), avance: 0,
    tension: borne(26 + k * 9 + entre(e, -7, 7) + lire(e, 'op.colere') / 9, 15, 85), besoins: {}, faits: {}, gestes: [], lu: false, suivi: [], crise: false, surprise: !!o.surprise, popDebut: lire(e, 'op.pop'), cumul: {}, temps: 0, argent: 0,
  }
  for (const n in m.nombres) s.n[n] = arrondir(e, evaluer(e, String(m.nombres[n]), { famille: m.famille, k }))
  const b: Vecteur = ajouter(ajouter({}, m.besoins), c.besoins)
  // Chaque situation tire un peu d'un côté : deux grèves ne se règlent pas pareil.
  for (const x of AXES) if (b[x] !== undefined) b[x]! += gauss(e) * .13
  if (compteCessions(e, m.famille) > 0 && (b.argent ?? 0) > 0) b.argent! += .12 * compteCessions(e, m.famille)
  for (const x of AXES) if ((b[x] ?? 0) > 0) b[x]! *= R.exigence
  s.besoins = b
  const ctx = motsSituation(e, s)
  s.titre = maj(dire(e, [m.titre, ...(m.titres ?? [])].filter(Boolean), ctx))
  for (const p of m.note) s.note.push(dire(e, p, ctx))
  const memoire = o.rappel || chance(e, .7) ? souvenir(e, s, o.rappel) : null
  if (memoire) s.note.push(memoire)
  e.recus['modele:' + id] = { semaine: e.semaine, n: (e.recus['modele:' + id]?.n ?? 0) + 1, lieu }
  if (lieu) e.recus['lieu:' + lieu] = { semaine: e.semaine, n: 1 }
  if (pays) e.recus['pays:' + pays] = { semaine: e.semaine, n: 1 }
  appliquer(e, m.effets, { famille: m.famille, k, subst: subst(s) })
  appliquer(e, [`op.priorite:${m.theme} +2.5*k`, `me.agenda:${m.theme} +5*k`], { famille: m.famille, k })
  conseiller(e, s)
  e.situations.push(s)
  return s
}
export const subst = (s: Situation): Record<string, string> => ({ theme: modele(s).theme, ...(s.pays ? { pays: s.pays } : {}) })
const compteCessions = (e: Etat, famille: string) => Math.min(3, e.faits.filter(f => f.type === 'cession' && f.famille === famille && f.semaine > e.semaine - 26).length)

const quand = (e: Etat, s: number) => (e.semaine - s < 40 ? moisFr(s).split(' ')[0]! : moisFr(s))
// La mémoire dans le texte : un dossier qui revient, un lieu déjà touché, une promesse, une concession.
function souvenir(e: Etat, s: Situation, rappel?: string): string | null {
  const R = C.retours.memoire, ctx = motsSituation(e, s)
  const avec = (f: { semaine: number; geste?: string; issue?: string; lieu?: string }, l: string[]) => dire(e, l, { ...ctx, mots: { ...ctx.mots, 'fait.mois': quand(e, f.semaine), 'fait.geste': f.geste, 'fait.issue': f.issue, 'fait.lieu': f.lieu ? LIEUX.get(f.lieu)?.a ?? '' : 'ailleurs' } })
  if (rappel === 'promesse') { const p = [...e.promesses].reverse().find(x => x.etat === 'trahie' && x.situation === s.id); if (p) return avec({ semaine: p.semaine }, R.promesse!) }
  const issues = e.faits.filter(f => f.type === 'issue' && f.semaine > e.semaine - 60 && f.semaine < e.semaine - 4)
  const meme = [...issues].reverse().find(f => f.modele === s.id && f.geste)
  if (meme) return avec(meme, meme.lieu ? R.meme! : R.meme!.filter(t => !t.includes('{fait.lieu}')))
  const lieu = [...issues].reverse().find(f => f.lieu && f.lieu === s.lieu && f.geste)
  if (lieu) return avec(lieu, R.lieu!)
  const ces = [...e.faits].reverse().find(f => f.type === 'cession' && f.famille === modele(s).famille && f.semaine > e.semaine - 26 && f.semaine < e.semaine - 2)
  if (ces && chance(e, .4)) return avec(ces, R.ceder!)
  const men = [...e.faits].reverse().find(f => f.type === 'mensonge' && f.semaine > e.semaine - 40)
  if (men && (s.besoins.verite ?? 0) > .5 && chance(e, .6)) return avec(men, R.mensonge!)
  return null
}

// Besoins restants : ce qui a déjà été apporté ne compte plus.
export function reste(s: Situation): Vecteur {
  const g = ampleur(s.k), r: Vecteur = {}
  for (const x of AXES) { const b = s.besoins[x]; if (b === undefined) continue; r[x] = b > 0 ? Math.max(0, b * g - (s.faits[x] ?? 0)) : b * g }
  return r
}
export function plusFort(v: Vecteur, sauf: Axe[] = []): Axe | null {
  let m: Axe | null = null
  for (const x of AXES) if (!sauf.includes(x) && (v[x] ?? 0) > .12 && (m === null || v[x]! > v[m]!)) m = x
  return m
}
// Un conseiller voit juste avec une probabilité qui lui est propre. Sinon, il penche du côté qu'il préfère.
export function conseiller(e: Etat, s: Situation): void {
  const c = C.conseillers.find(x => x.id === C.themes[modele(s).theme]!.conseiller)!
  const vrai = plusFort(reste(s))
  // Un avis ne change que si le besoin a changé : un conseiller ne se répète pas chaque lundi.
  if (s.avis.texte && s.avis.vrai === vrai) return
  const juste = hasard(e) * 100 < e.v['mm.conseillers:' + c.id]!
  const axe = juste && vrai ? vrai : c.penchant
  // Un avis ne change que si le besoin a changé : un conseiller ne se répète pas chaque lundi.
  s.avis = { conseiller: c.id, texte: typo('« ' + choisir(e, C.axes_action[axe]!.avis) + ' »'), juste: axe === vrai, vrai }
}

export function noter(e: Etat, f: Omit<Etat['faits'][number], 'semaine'>): void { e.faits.push({ semaine: e.semaine, ...f }) }

// Une semaine (ou un jour de crise) passe sur un dossier.
export function passer(e: Etat, s: Situation, jour = false): 'reste' | 'finie' {
  const m = modele(s), c = { famille: m.famille, k: s.k, tension: s.tension, subst: subst(s) }
  const agi = s.gestes.some(g => g.semaine === e.semaine)
  if (!jour) {
    // Un problème pèse selon sa tension.
    const poids = .45 + s.tension / 110
    appliquer(e, m.semaine, { ...c, k: s.k * poids })
    const calme = Math.max(0, s.besoins.temps ?? 0)
    const monte = (3.5 + 2.6 * s.k) * reglage(e).tension
    s.tension = borne(s.tension + monte - calme * 9 - (agi ? 7 : 0) - s.avance * .06 + gauss(e) * 4 + (lire(e, 'op.colere') - 50) * .05, 0, 110)
    if (s.compl >= 0 && !s.complVue && (e.semaine - s.debut >= 1 || chance(e, .3))) reveler(e, s)
    conseiller(e, s)
  }
  if (s.avance >= REGLE) { finir(e, s, 'reglee'); return 'finie' }
  if (s.tension >= 100) { finir(e, s, 'degenere'); return 'finie' }
  if (!jour && !s.crise && e.semaine >= s.fin) {
    finir(e, s, s.avance >= 66 ? 'reglee_faible' : s.tension < 38 ? 'eteinte' : s.tension < 74 ? 'enlisee' : 'degenere')
    return 'finie'
  }
  return 'reste'
}
export function reveler(e: Etat, s: Situation): void {
  if (s.compl < 0 || s.complVue) return
  const x = modele(s).complications![s.compl]!
  s.complVue = true
  ajouter(s.besoins, x.besoins)
  s.suivi.push({ semaine: e.semaine, texte: rediger(e, x.texte, motsSituation(e, s)) })
  s.tension = borne(s.tension + 6, 0, 110)
  appliquer(e, x.effets, { famille: modele(s).famille, k: s.k, subst: subst(s) })
}
export type Issue = IssueId
const MOTS_ISSUE: Record<Issue, string> = { reglee: 'un accord', reglee_faible: 'un accord bancal', eteinte: "l'affaire s'est éteinte d'elle-même", enlisee: "rien, pendant des semaines", degenere: 'cela a mal fini' }
export const REGLE = 90
export function finir(e: Etat, s: Situation, issue: Issue): void {
  const m = modele(s), q = issue === 'reglee' ? borne(.62 + (s.avance - REGLE) / 140 + (48 - s.tension) / 170, .4, 1) : issue === 'reglee_faible' ? .38 : .6
  const c = { famille: m.famille, k: s.k, q, tension: s.tension, subst: subst(s) }, avant = lire(e, 'op.pop')
  if (issue === 'reglee' || issue === 'reglee_faible') { appliquer(e, m.regle, c); appliquer(e, ['ex.capital +1.4*k*q', 'op.colere -.6*k*q', 'pm.reputation:competence +.9*q'], c) }
  else if (issue === 'degenere') { appliquer(e, m.pourrit, c); appliquer(e, ['ex.capital -1.5*k', 'pm.reputation:competence -.8*k', 'op.colere +.6*k'], c) }
  else if (issue === 'enlisee') appliquer(e, m.pourrit, { ...c, k: s.k * .45 })
  else appliquer(e, m.eteint ?? [], c)
  const prevues = e.prevues.length
  for (const x of m.suites ?? []) {
    const ok = !x.quand || (x.quand === 'pourrit' ? issue === 'degenere' || issue === 'enlisee' : issue === 'reglee')
    if (ok && chance(e, x.p * (issue === 'enlisee' ? .5 : 1))) e.prevues.push({ id: x.id, semaine: e.semaine + entier(e, x.dans[0], x.dans[1]), k: Math.min(3, s.k + (chance(e, .3) ? 1 : 0)), lieu: m.site ? s.lieu : undefined, pays: s.pays })
  }
  const g = [...s.gestes].reverse().find(x => x.classe === 'percee' || x.classe === 'avance') ?? s.gestes.at(-1)
  const mots = motsSituation(e, s)
  noter(e, { type: 'issue', titre: s.titre, texte: dire(e, C.retours.issues[issue]!, mots), poids: (issue === 'degenere' ? 3 : issue === 'reglee' ? 2 : 1) * s.k, famille: m.famille, modele: s.id, lieu: s.lieu, geste: g ? participe(g.verbe) : undefined, issue: MOTS_ISSUE[issue] })
  const l = e.faits.at(-1)!
  e.resume?.lignes.push({ titre: s.titre, texte: l.texte, ton: issue.startsWith('reglee') ? 'bon' : issue === 'degenere' ? 'mauvais' : 'neutre' })
  const presse = issue.startsWith('reglee') ? m.presse.fin : issue === 'degenere' ? m.presse.pire : null
  if (presse) titreDePresse(e, dire(e, presse, mots), chapoDe(e, s, issue), m.scene, 4 + s.k * 2 + (issue === 'degenere' ? 3 : 0), s.lieu, s.no)
  // Le bilan : ce qui était demandé, ce qui a été obtenu, ce que cela a coûté.
  const promis = e.promesses.filter(p => p.etat === 'ouverte' && p.situation === s.id && p.semaine >= s.debut)
  e.clos = [...e.clos, {
    no: s.no, id: s.id, titre: s.titre, issue, texte: l.texte, k: s.k, crise: s.jours !== undefined || e.crise?.no === s.no, debut: s.debut, fin: e.semaine, jours: e.crise?.no === s.no ? e.crise.jour : s.jours,
    gestes: s.gestes.length, temps: s.temps, argent: s.argent, objectifs: objectifs(e, s).map(o => ({ nom: o.nom, part: Math.round(o.part * 100) / 100 })), cumul: s.cumul, lu: false,
    suites: [...promis.map(p => typo(`Vous avez donné votre parole ${a(p.a)}. À tenir avant le ${dateFr(p.echeance)}.`)), ...(e.prevues.length > prevues ? [typo("Votre cabinet s'attend à des suites dans les prochaines semaines.")] : [])],
  }].slice(-40)
  e.situations = e.situations.filter(x => x !== s)
  e.repos[s.id] = e.semaine
  if (e.crise?.no === s.no) e.crise.max = e.crise.jour
  if (lire(e, 'op.pop') - avant < -1.2) e.rancunes.push({ ref: 'theme:' + m.theme, texte: s.titre, poids: 1, semaine: e.semaine })
}
const chapoDe = (e: Etat, s: Situation, issue: Issue) => { const t = s.note.slice(0, 1).concat(s.suivi.slice(-1).map(x => x.texte)); return issue === 'degenere' ? t.at(-1)! : e.faits.at(-1)!.texte }
const PARTICIPES: Record<string, string> = {
  recevoir: 'reçu les intéressés', appeler: 'appelé', emissaire: 'envoyé un émissaire', reunir: 'réuni tout le monde', consulter: 'consulté les alliés', debloquer: 'débloqué des crédits', renforts: 'envoyé des renforts', ceder: 'cédé', requisitionner: 'réquisitionné', forces: "envoyé les forces de l'ordre", demeure: 'mis en demeure', sanctionner: 'écarté un responsable', rappeler: "rappelé l'ambassadeur", deplacer: 'fait le déplacement', allocution: 'parlé au pays', communique: 'publié un communiqué', reconnaitre: "reconnu une faute de l'État", attendre: 'attendu', fuiter: 'laissé fuiter un document', diviser: 'négocié à part', dementir: 'démenti', deleguer: 'laissé faire votre ministre', decret: 'pris un décret', mission: 'lancé une mission', cellule: 'réuni une cellule de crise', juge: 'saisi la justice', loi: 'annoncé une loi',
}
export const participe = (v: string) => PARTICIPES[v] ?? 'agi'

// Candidats à la une de la semaine : le plus lourd l'emporte.
export function titreDePresse(e: Etat, titre: string, chapo: string, scene: string, poids: number, lieu?: string, no?: number): void {
  // Un seul titre par dossier et par semaine : le plus récent.
  if (no !== undefined) e.titres = e.titres.filter(t => t.no !== no)
  e.titres.push({ titre, chapo, scene, poids: poids + entre(e, 0, 1.5), lieu, no })
}
export const prendreTitres = (e: Etat): TitreCandidat[] => { const l = e.titres; e.titres = []; return l.sort((x, y) => y.poids - x.poids) }

// Le hasard maîtrisé : combien de dossiers nouveaux, et lesquels.
export function naissances(e: Etat): Situation[] {
  const nees: Situation[] = [], actives = e.situations.length, R = reglage(e)
  for (const p of e.prevues.filter(p => p.semaine <= e.semaine)) {
    if (e.situations.some(s => s.id === p.id)) continue
    if (e.situations.length <= R.dossiers) nees.push(creer(e, p.id, { k: p.k, lieu: p.lieu && LIEUX.get(p.lieu)!.t.includes(SITUATIONS.get(p.id)!.ou ?? '') ? p.lieu : undefined, pays: p.pays && SITUATIONS.get(p.id)!.pays ? p.pays : undefined, poste: p.poste, rappel: 'promesse' }))
  }
  e.prevues = e.prevues.filter(p => p.semaine > e.semaine)
  const pression = R.pression * (1.35 + (lire(e, 'op.colere') - 48) / 70 + (e.semaine < 3 ? .5 : 0) + e.semaine / 520) - Math.max(0, actives - 4) * .45
  let n = Math.floor(pression) + (chance(e, pression - Math.floor(pression)) ? 1 : 0)
  n = Math.min(n, R.dossiers - e.situations.length)
  const pris = new Set<string>(e.situations.slice(-3).map(s => modele(s).theme))
  while (n-- > 0) {
    const m = tirer(e, x => (pris.has(x.theme) ? .35 : 1) * (x.crise && e.semaine - e.derniereCrise < 6 ? .15 : 1))
    if (!m) break
    pris.add(m.theme)
    // Un dossier sur cinq n'attend pas le lundi : il surgit pendant la semaine.
    if (e.semaine > 1 && chance(e, (m.crise ? .55 : .2) * R.surprises)) e.surprises.push({ seuil: entier(e, 2, 7), id: m.id, k: pondere(e, [1, 2, 3], k => [0, 3, 3, 1.5][k]!)! })
    else nees.push(creer(e, m.id))
  }
  return nees
}
export function tirer(e: Etat, f: (m: Modele) => number): Modele | undefined {
  const deja = new Set(e.surprises.map(s => s.id))
  return pondere(e, C.situations, m => (deja.has(m.id) ? 0 : poidsDe(e, m) * f(m)))
}
export const melanger = melange
export { a, de, maj, JOURS, dateDe }
