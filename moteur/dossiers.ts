// Les dossiers. Chacun a son déroulé, ses interlocuteurs, ses actions et ses fins : tout est dans contenu/dossiers/.
// Le moteur ne connaît qu'une grammaire commune : des faits, des humeurs, des réponses qui prennent du temps.
// Aucune jauge à remplir. Répéter une démarche n'apporte rien tant qu'il n'y a pas de nouveau pour celui qui l'entend.
import { chance, choix, empreinte, entier, entre, pondere, hasard } from './alea.ts'
import { C, LIEUX, MINISTRABLES, PAYS, POSTES, SITUATIONS } from './contenu.ts'
import type { ActionDossier, Art, Issue, Modele, Reaction } from './contenu.ts'
import { borne, bouger, dateDe, dateFr, lire, moisFr, reglage } from './etat.ts'
import type { Etat, IssueId, Situation, TitreCandidat } from './etat.ts'
import { appliquer } from './effets.ts'
import { compiler } from './expr.ts'
import { a, de, dire, maj, nombre, rediger, typo } from './texte.ts'
import type { ContexteTexte, Mots } from './texte.ts'

export const modele = (s: Situation): Modele => SITUATIONS.get(s.id)!
export const derouleDe = (s: Situation) => modele(s).deroules.find(d => d.id === s.deroule)!
export const ministreDe = (e: Etat, poste: string) => MINISTRABLES.get(e.ministres[poste]!)!
export const GESTES_MAX = 3
// Le temps des dossiers se compte en jours depuis le début de la partie.
export const jourDe = (e: Etat) => e.semaine * 7 + (e.crise ? e.crise.jour - 1 : 0)
export const debutMois = (e: Etat): number => { let w = e.semaine; while (w > 0 && dateDe(w).getUTCDate() > 7) w--; return w * 7 }

// ——— Mots ———
function arrondir(e: Etat, x: number): number {
  const v = x > 100 ? x * entre(e, .86, 1.16) : x > 12 ? x + entier(e, -2, 2) : x
  const p = v >= 1e5 ? 1e4 : v >= 1e4 ? 1e3 : v >= 1e3 ? 100 : v >= 100 ? 10 : 1
  return Math.max(1, Math.round(v / p) * p)
}
export function motsSituation(e: Etat, s: Situation): ContexteTexte {
  const m = modele(s), l = s.lieu ? LIEUX.get(s.lieu) : undefined, p = s.pays ? PAYS.get(s.pays) : undefined
  const poste = s.poste ?? C.themes[m.theme]!.poste, min = ministreDe(e, poste)
  const mots: Mots = {
    objet: s.objet, titre: s.titre, 'ministre.nom': min.nom, 'ministre.poste': POSTES.get(poste)!.ministre, 'ministre.le': min.genre === 'f' ? 'la ministre' : 'le ministre', 'ministre.a': min.genre === 'f' ? 'à la ministre' : 'au ministre', 'ministre.de': min.genre === 'f' ? 'de la ministre' : 'du ministre',
  }
  if (l) Object.assign(mots, { lieu: l.nom, 'lieu.nom': l.nom, 'lieu.a': l.a, 'lieu.de': l.de, 'lieu.dep': l.dep })
  if (p) Object.assign(mots, { pays: p.nom, 'pays.a': p.a, 'pays.de': p.de, 'pays.titre': p.titre, 'pays.chef': p.chef })
  if (s.depute) mots.depute = C.deputes.find(d => d.id === s.depute)?.nom
  for (const k in s.n) mots[k] = nombre(s.n[k]!)
  return { mots, ministre: min.genre }
}
export const texteDe = (e: Etat, s: Situation, t: string): string => maj(rediger(e, t, motsSituation(e, s)))
export const nomActeur = (e: Etat, s: Situation, id: string): string => rediger(e, modele(s).acteurs[id]!.nom, motsSituation(e, s))

// ——— Le vocabulaire d'un dossier : tous les faits que ses textes peuvent établir ———
const reactions = (x?: Reaction | Reaction[]): Reaction[] => (x ? (Array.isArray(x) ? x : [x]) : [])
export const toutesReactions = (m: Modele): Reaction[] => [...m.actions.flatMap(a => [...reactions(a.oui), ...reactions(a.non)]), ...m.alertes]
const vocab = new WeakMap<Modele, Set<string>>()
export function faitsPossibles(m: Modele): Set<string> {
  let v = vocab.get(m)
  if (!v) { const T = [...m.deroules.map(d => d.e), ...m.actions.map(a => a.de), ...toutesReactions(m).map(r => r.e)]; vocab.set(m, v = new Set([...T.flatMap(t => lireFaits(t ?? '')).filter(f => f.op === 'oui').map(f => f.nom), ...C.situations.flatMap(x => x.issues.flatMap(i => i.suites ?? [])).filter(s => s.id === m.id).flatMap(s => s.faits ?? []), 'terme', 'explose', 'levee', 'remplace'])) }
  return v
}

// ——— Lire une condition ———
// Un nom d'action, quand aucun fait ne porte ce nom, est vrai dès qu'elle a été lancée.
// Un nom sans point est un fait ou une grandeur du dossier. « h.x » est l'humeur de x. Le reste vient du registre.
export function valeur(e: Etat, s: Situation, expr: string | number): number {
  if (typeof expr === 'number') return expr
  return compiler(subst(s, expr))(n => {
    if (n.startsWith('h.')) return s.humeurs[n.slice(2)] ?? 0
    if (n.includes('.')) return n === 'ministre.risque' || n === 'ministre.competence_min' || n === 'pm.risque' ? locaux(e)[n]! : lire(e, n)
    if (n === 'mois') return (jourDe(e) - s.debut * 7) / 30.4
    if (n === 'jours') return jourDe(e) - s.debut * 7
    if (n === 'k') return s.k
    if (n === 'tension') return s.tension
    if (n === 'crise') return s.crise ? 1 : 0
    if (n === s.deroule) return 1
    if (n in s.etat) return s.etat[n]!
    return n in s.faits || (s.faites[n] && !faitsPossibles(modele(s)).has(n)) ? 1 : 0
  })
}
const mots = (s: Situation): Record<string, string> => ({ theme: modele(s).theme, ...(s.pays ? { pays: s.pays } : {}), ...(s.poste ? { poste: s.poste } : {}) })
export const subst = (s: Situation, t: string): string => { const m = mots(s); return t.replace(/\{(theme|pays|poste)\}/g, (x, n) => m[n] ?? x) }
const vrai = (e: Etat, s: Situation, si?: string) => !si || !!valeur(e, s, si)

// Le risque caché des ministres et le vôtre sont exposés aux formules de poids.
export function locaux(e: Etat): Record<string, number> {
  const p = C.postes.map(p => p.id)
  return { 'ministre.risque': Math.max(...p.map(x => e.v['ex.min.dossier:' + x]!)), 'ministre.competence_min': Math.min(...p.map(x => e.v['ex.min.competence:' + x]!)), 'pm.risque': e.pm.faiblesse === 'passe' ? 2.2 : .35 }
}
export function poidsDe(e: Etat, m: Modele): number {
  if (e.situations.some(s => s.id === m.id)) return 0
  const vu = e.repos[m.id]
  if (vu !== undefined && vu + (m.repos ?? 104) > e.semaine) return 0
  if (m.suite || (m.majeure && e.situations.some(s => modele(s).majeure))) return 0
  const L = locaux(e), x = compiler(String(m.poids ?? 1))(n => L[n] ?? (n.includes('.') || n === 'semaine' ? lire(e, n) : 0))
  return Math.max(0, x) * (vu === undefined ? 1 : .15)
}

// ——— Naissance ———
export interface Options { k?: number; lieu?: string; pays?: string; poste?: string; surprise?: boolean; deroule?: string; faits?: string[] }
export function creer(e: Etat, id: string, o: Options = {}): Situation {
  const m = SITUATIONS.get(id)!, [k0, k1] = m.k ?? [1, 3]
  const k = borne(o.k ?? pondere(e, [1, 2, 3], x => [0, 3.6, 3.2, 1.2 + lire(e, 'op.colere') / 90][x]!)!, k0, k1)
  const pris = new Set(e.situations.map(s => s.lieu)), lieux = m.ou ? C.lieux.filter(l => l.t.includes(m.ou!)) : []
  const frais = lieux.filter(l => !pris.has(l.id) && (e.recus['lieu:' + l.id]?.semaine ?? -99) < e.semaine - 20)
  const lieu = o.lieu && lieux.some(l => l.id === o.lieu) ? o.lieu : lieux.length ? choix(e, frais.length ? frais : lieux).id : undefined
  const possibles = m.pays ? C.pays.filter(p => m.pays!.split('|').some(t => p.t.includes(t) || p.id === t)) : []
  const pays = o.pays && possibles.some(p => p.id === o.pays) ? o.pays : possibles.length ? pondere(e, possibles, p => (e.recus['pays:' + p.id]?.semaine ?? -99) > e.semaine - 26 ? .15 : 1)!.id : undefined
  const poste = o.poste ?? (m.poste === 'risque' ? pondere(e, C.postes, p => e.v['ex.min.dossier:' + p.id]! + .02)!.id : m.poste === 'faible' ? pondere(e, C.postes, p => 105 - e.v['ex.min.competence:' + p.id]!)!.id : m.poste)
  const s: Situation = {
    no: ++e.compteur, id, k, deroule: '', lieu, pays, poste, objet: m.objets ? choix(e, m.objets) : undefined, depute: m.depute ? choix(e, C.deputes.filter(d => C.groupes[d.groupe]!.bloc === 'socle')).id : undefined,
    n: {}, titre: '', note: [], source: m.de, debut: e.semaine, terme: e.semaine * 7 + Math.round((m.crise ?? 0) + (m.duree + (m.duree > 1 ? entre(e, -.5, .5) : 0)) * 30.4), tension: borne((m.tension ?? 30 + k * 8) + entre(e, -5, 5), 5, 85),
    etat: {}, faits: {}, humeurs: {}, connus: [], fil: [], faites: {}, attente: [], alertes: {}, mois: [], lu: false, crise: false, surprise: !!o.surprise, cumul: {}, temps: 0, argent: 0, actes: 0,
  }
  for (const n in m.nombres) s.n[n] = arrondir(e, valeur(e, s, m.nombres[n]!))
  for (const n in m.etat) { const v = m.etat[n]!; s.etat[n] = typeof v === 'string' && v.includes('~') ? borne(+v.split('~')[0]! + entre(e, -1, 1) * +v.split('~')[1]!, 0, 100) : valeur(e, s, v) }
  for (const q in m.acteurs) s.humeurs[q] = borne(valeur(e, s, m.acteurs[q]!.h ?? 0) + entre(e, -8, 8), -100, 100)
  const D = m.deroules.filter(d => vrai(e, s, d.si))
  const d = (o.deroule && m.deroules.find(x => x.id === o.deroule)) || pondere(e, D.length ? D : m.deroules, d => d.p ?? 1)!
  s.deroule = d.id; bougerFaits(e, s, d.e); for (const f of o.faits ?? []) s.faits[f] = jourDe(e)
  if (reglage(e).besoins === 'clairs') s.connus = Object.keys(m.acteurs)
  s.titre = texteDe(e, s, m.titre)
  s.note = [...m.contexte, ...(d.t ? [d.t] : [])].map(t => texteDe(e, s, t))
  const passe = [...e.faits].reverse().find(f => f.modele === id)
  if (passe) s.note.push(typo(`Le sujet était déjà sur votre bureau en ${moisFr(passe.semaine)}. Il en était resté là : ${passe.texte.charAt(0).toLowerCase() + passe.texte.slice(1)}`))
  if (lieu) e.recus['lieu:' + lieu] = { semaine: e.semaine, n: 1 }
  if (pays) e.recus['pays:' + pays] = { semaine: e.semaine, n: 1 }
  e.repos[id] = e.semaine; e.recus['modele:' + id] = { semaine: e.semaine, n: (e.recus['modele:' + id]?.n ?? 0) + 1 }
  const c = contexte(s); appliquer(e, m.effets, c); appliquer(e, [`op.priorite:${m.theme} +2.5*k`, `me.agenda:${m.theme} +5*k`], c)
  e.situations.push(s)
  return s
}
export const contexte = (s: Situation) => ({ famille: modele(s).famille, k: s.k, tension: s.tension, subst: mots(s), locaux: s.etat })
export function noter(e: Etat, f: Omit<Etat['faits'][number], 'semaine'>): void { e.faits.push({ semaine: e.semaine, ...f }) }

// ——— Faits et humeurs ———
// « confiance+12 h.client-5 visite !blocage » : on ajoute, on retire, on établit, on efface.
const PIECE = /^(!?)(h\.)?([a-zà-ÿ_][\wà-ÿ]*?)(?:([+\-=])(\d+(?:\.\d+)?))?$/i
export function lireFaits(t: string): { nom: string; op: '+' | '-' | '=' | 'oui' | 'non'; x: number; humeur: boolean }[] {
  return t.trim().split(/\s+/).filter(Boolean).map(p => { const m = PIECE.exec(p); if (!m || (m[1] && m[4])) throw new Error(`Changement illisible « ${p} »`); return { nom: m[3]!, humeur: !!m[2], x: +(m[5] ?? 0), op: (m[4] as '+') ?? (m[1] ? 'non' : 'oui') } })
}
function bougerFaits(e: Etat, s: Situation, t?: string): void {
  for (const f of lireFaits(t ?? '')) {
    if (f.op === 'oui') { if (!(f.nom in s.faits)) { s.faits[f.nom] = jourDe(e); s.neuf = (s.neuf ?? 0) + 1; s.rang ??= {}; s.rang[f.nom] = s.neuf } }
    else if (f.op === 'non') delete s.faits[f.nom]
    else {
      const ou = f.humeur ? s.humeurs : f.nom === 'tension' ? s : s.etat, x = (ou as Record<string, number>)[f.nom] ?? 0
      ;(ou as Record<string, number>)[f.nom] = borne(f.op === '=' ? f.x : x + (f.op === '+' ? f.x : -f.x), f.humeur ? -100 : 0, f.nom === 'tension' ? 110 : 100)
    }
  }
}
const ecrireFil = (e: Etat, s: Situation, t: string, ton: Situation['fil'][number]['ton'], act?: string, qui?: string) => { s.fil.push({ j: jourDe(e), t, ton, act, qui }) }

// ——— Les actions ———
// Une action ordinaire : prendre la température. Elle renseigne. Elle n'avance rien.
export const SONDER = 'sonder:'
export function actionDe(s: Situation, id: string): ActionDossier | undefined {
  if (!id.startsWith(SONDER)) return modele(s).actions.find(x => x.id === id)
  const q = id.slice(SONDER.length), A = modele(s).acteurs[q]
  return A && !A.muet ? { id, nom: 'Prendre la température', qui: q, temps: .5, d: '0', oui: { t: '' } } : undefined
}
export const actionsDe = (s: Situation): ActionDossier[] => [...modele(s).actions, ...Object.keys(modele(s).acteurs).map(q => actionDe(s, SONDER + q)!).filter(Boolean)]
export const visible = (e: Etat, s: Situation, x: ActionDossier): boolean => !!s.faites[x.id] || vrai(e, s, x.si) || !!x.sinon
export const ouverte = (e: Etat, s: Situation, x: ActionDossier): boolean => vrai(e, s, x.si) && !modele(s).actions.some(y => y.ferme?.includes(x.id) && s.faites[y.id])
// Y a-t-il du nouveau pour cette personne depuis la dernière fois ? Un fait qui la touche, et rien d'autre.
export function duNeuf(s: Situation, x: ActionDossier): boolean {
  const f = s.faites[x.id]; if (!f) return true
  const touche = x.encore ?? (x.qui ? modele(s).acteurs[x.qui]!.touche : undefined) ?? []
  return touche.some(n => n in s.faits && (s.rang?.[n] ?? 0) > f.rang)
}
export const enAttente = (s: Situation, x: ActionDossier): boolean => s.attente.some(y => y.act === x.id || (!!x.qui && actionDe(s, y.act)?.qui === x.qui))
export const coutAction = (s: Situation, x: ActionDossier): number => { const n = x.temps ?? 1; return s.crise ? Math.max(1, Math.round(n)) : n }
export const argentAction = (s: Situation, x: ActionDossier): number => (x.argent ? (typeof x.argent === 'number' ? x.argent * s.k : 0) : 0)
export const gestesDuMois = (e: Etat, s: Situation): number => { const d = debutMois(e); return s.mois.filter(j => j >= d).length }
export type Porte = 'libre' | 'faite' | 'insister' | 'attente' | 'fermee' | 'plein'
// L'état d'une action pour le joueur : libre, déjà faite, à répéter pour rien, en attente de réponse, impossible.
export function porte(e: Etat, s: Situation, x: ActionDossier): { id: Porte; pourquoi: string } {
  const qui = x.qui ? maj(nomActeur(e, s, x.qui)) : '', f = s.faites[x.id]
  if (x.qui && s.brouilles?.[x.qui] !== undefined && s.brouilles[x.qui]! > jourDe(e)) return { id: 'fermee', pourquoi: `${qui} : plus de réponse pour l'instant. Vous avez trop insisté.` }
  if (enAttente(s, x)) return { id: 'attente', pourquoi: s.attente.some(y => y.act === x.id) ? 'La réponse n’est pas encore arrivée.' : `${qui} : une réponse est déjà attendue.` }
  if (f && !duNeuf(s, x)) return x.qui ? { id: 'insister', pourquoi: `Déjà fait. ${qui} : rien de neuf à lui dire.` } : { id: 'faite', pourquoi: 'Déjà fait.' }
  if (f && !x.encore && !x.id.startsWith(SONDER) && !(f.ok === false)) return { id: 'faite', pourquoi: 'Déjà obtenu.' }
  if (!ouverte(e, s, x)) return { id: 'fermee', pourquoi: x.sinon && !vrai(e, s, x.si) ? texteDe(e, s, x.sinon) : 'Vos choix ont fermé cette voie.' }
  if (!s.crise && gestesDuMois(e, s) >= GESTES_MAX) return { id: 'plein', pourquoi: 'Trois démarches ce mois-ci sur ce dossier. Votre cabinet ne peut pas en mener plus.' }
  return { id: 'libre', pourquoi: '' }
}

// Ce que vaut chaque façon d'agir entre vos mains.
const ARTS: Record<Art, (e: Etat, s: Situation) => number> = {
  dialogue: e => (rep(e, 'ecoute') - 50) * .22 + force(e, 'negociation') * 6, autorite: e => (rep(e, 'fermete') - 50) * .22 + force(e, 'autorite') * 6 + (lire(e, 'so.ordre') - 60) * .1,
  verite: e => (rep(e, 'probite') - 50) * .16 + (lire(e, 'me.credibilite') - 50) * .2 + force(e, 'franchise') * 6, presence: e => force(e, 'terrain') * 6 - Math.max(0, lire(e, 'me.exposition') - 35) * .3,
  technique: e => (rep(e, 'competence') - 50) * .16 + (lire(e, 'ex.administration') - 58) * .25 + force(e, 'technique') * 6, diplomatie: (e, s) => (e.v['pm.reseau:europe']! - 20) * .15 + (s.pays ? e.v['in.pays.relation:' + s.pays]! * .06 : 0) + force(e, 'diplomatie') * 6,
  argent: e => -Math.max(0, lire(e, 'bu.promesses') - 2) * 1.2, politique: e => (lire(e, 'ex.capital') - 45) * .25 + (rep(e, 'audace') - 50) * .1,
}
const rep = (e: Etat, t: string) => e.v['pm.reputation:' + t]!, force = (e: Etat, f: string) => (e.pm.forces.includes(f) ? 1 : 0)
export function probabilite(e: Etat, s: Situation, x: ActionDossier): number {
  if (x.p === undefined) return 100
  const fatigue = Math.max(0, lire(e, 'pm.fatigue') - 55) * .25, humeur = x.qui ? s.humeurs[x.qui]! * .12 : 0
  return borne(valeur(e, s, x.p) + (x.art ? ARTS[x.art](e, s) : 0) + humeur + reglage(e).chance - fatigue, 3, 96)
}
// Ce qu'en disent vos conseillers. Ils se trompent, et chacun penche d'un côté.
const PENCHANTS: Record<string, Partial<Record<Art, number>>> = {
  politique: { politique: 10, autorite: 5, verite: -10 }, budget: { argent: -24, technique: 10, presence: -8 }, social: { dialogue: 12, argent: 10, autorite: -16 },
  diplomatie: { diplomatie: 14, autorite: -12, presence: -8 }, parlement: { dialogue: 8, politique: 8, technique: -6 }, presse: { presence: 16, verite: 6, technique: -12 },
}
export interface Pronostic { conseiller: string; niveau: 0 | 1 | 2 | 3 | 4 }
const palierP = (p: number): Pronostic['niveau'] => (p >= 74 ? 4 : p >= 56 ? 3 : p >= 40 ? 2 : p >= 22 ? 1 : 0)
export function pronostics(e: Etat, s: Situation, x: ActionDossier): Pronostic[] {
  if (x.p === undefined) return []
  const p = probabilite(e, s, x), un = C.themes[modele(s).theme]!.conseiller, art = x.art ?? 'dialogue'
  const bruit = (c: string) => ((empreinte(`${e.graine}.${s.no}.${x.id}.${c}`) % 201) / 100 - 1) * (100 - e.v['mm.conseillers:' + c]!) * .62
  const avis = reglage(e).avis
  if (avis === 'sur') return [{ conseiller: un, niveau: palierP(p) }]
  const lu = (c: string): Pronostic => ({ conseiller: c, niveau: palierP(p + bruit(c) * (avis === 'flou' ? .45 : 1) + (PENCHANTS[c]?.[art] ?? 0) * (avis === 'flou' ? .4 : 1)) })
  if (avis === 'flou') return [lu(un)]
  const autres = C.conseillers.map(c => c.id).filter(c => c !== un).sort((a, b) => Math.abs(PENCHANTS[b]?.[art] ?? 0) - Math.abs(PENCHANTS[a]?.[art] ?? 0))
  return [lu(un), lu(autres[0]!)]
}
// La note du cabinet : ce qui vaut aujourd'hui, le plus précis d'abord. Les fausses pistes n'existent pas au niveau Doux.
export interface Conseil { conseiller: string; texte: string; vers?: string }
export function noteCabinet(e: Etat, s: Situation): Conseil[] {
  const doux = reglage(e).avis === 'sur', l: Conseil[] = []
  for (const n of modele(s).notes) {
    if ((n.piege && doux) || !vrai(e, s, n.si) || l.length >= 3) continue
    const x = n.v ? actionDe(s, n.v) : undefined
    if (n.v && (!x || porte(e, s, x).id !== 'libre')) continue
    l.push({ conseiller: n.de, texte: rediger({ ...e }, n.t, motsSituation(e, s)), vers: n.v })
  }
  return l
}
// Où en est le dossier, en une à quatre phrases vraies aujourd'hui.
export const pointDe = (e: Etat, s: Situation): string[] => modele(s).point.filter(p => vrai(e, s, p.si)).slice(0, 4).map(p => maj(rediger({ ...e }, p.t, motsSituation(e, s))))
export const voix = (e: Etat, s: Situation, q: string) => { const A = modele(s).acteurs[q]!, r = (t: string) => rediger({ ...e }, t, motsSituation(e, s)); return { nom: maj(r(A.nom)), veut: r(A.veut), refuse: A.refuse ? r(A.refuse) : '' } }

// Un délai : « 0 » (tout de suite), « 2j », « 3s », « 1m », « 1s-3s ».
export function lireDelai(d: string | number): [number, number] {
  const t = String(d)
  const un = (x: string) => { const m = /^(\d+)([jsm]?)$/.exec(x.trim()); if (!m) throw new Error('Délai illisible « ' + t + ' »'); return +m[1]! * ({ j: 1, s: 7, m: 30, '': 1 }[m[2]!]!) }
  const [x, y] = t.split('-'); return [un(x!), un(y ?? x!)]
}
export interface Retour { titre: string; paras: string[]; alerte?: boolean; ton?: 'bon' | 'neutre' | 'mauvais'; attente?: string }
const LASSE = ["{q} vous écoute poliment. Vous aviez déjà dit la même chose.", "{q} fait répondre par un collaborateur. Le message tient en une ligne : « Nous avons bien reçu le premier. »", "{q} ne prend plus vos appels. Il faudra du nouveau, et du temps."]
export function insister(e: Etat, s: Situation, x: ActionDossier): Retour {
  const f = s.faites[x.id]!, q = x.qui!, n = Math.min(3, ++f.insiste)
  s.humeurs[q] = borne(s.humeurs[q]! - 7 * n, -100, 100); s.temps += .5; s.actes++; s.mois.push(jourDe(e))
  if (n >= 2) (s.brouilles ??= {})[q] = jourDe(e) + (s.crise ? 2 : 45)
  s.tension = borne(s.tension + 2, 0, 110)
  const t = typo(LASSE[n - 1]!.replace('{q}', maj(nomActeur(e, s, q)))); ecrireFil(e, s, t, 'non', x.id, q)
  if (modele(s).acteurs[q]!.ref === 'pers:president') bouger(e, 'ex.president', -1.5 * n)
  return { titre: s.titre, paras: [t, 'Rien n’a avancé. Vous n’aviez rien de neuf à proposer.'], ton: 'mauvais' }
}
export function lancer(e: Etat, s: Situation, id: string): Retour {
  const x = actionDe(s, id)!, q = x.qui, j = jourDe(e), avant = s.faites[id]
  s.temps += coutAction(s, x); s.actes++; s.mois.push(j)
  const cout = argentAction(s, x); if (cout) { s.argent = Math.round((s.argent + cout) * 1000) / 1000; bouger(e, 'bu.ponctuel', cout) }
  s.faites[id] = { j, rang: s.neuf ?? 0, n: (avant?.n ?? 0) + 1, insiste: 0 }
  if (id.startsWith(SONDER)) {
    if (!s.connus.includes(q!)) s.connus.push(q!)
    const v = voix(e, s, q!), h = s.humeurs[q!]!, t = typo(`${v.nom} ${h > 25 ? 'vous parle volontiers' : h > -15 ? 'reste sur ses gardes' : 'vous reçoit mal'}. Son but : ${v.veut}.${v.refuse ? ` Sa limite : ${v.refuse}.` : ''}`)
    s.faites[id]!.ok = true; ecrireFil(e, s, t, 'neutre', id, q); return { titre: s.titre, paras: [t], ton: 'neutre' }
  }
  bougerFaits(e, s, x.de)
  const [a0, b0] = lireDelai(x.d ?? '0'), duree = entier(e, a0, b0), geste = typo(maj(rediger(e, x.nom, motsSituation(e, s))))
  if (duree > 0) {
    s.attente.push({ act: id, j: j + duree, depuis: j }); ecrireFil(e, s, geste + '.', 'geste', id, q)
    const quand = quandFr(e, s, j + duree)
    return { titre: s.titre, paras: [geste + '.'], ton: 'neutre', attente: `Réponse attendue ${quand}.` }
  }
  const r = resoudre(e, s, id)
  return { titre: s.titre, paras: [geste + '.', ...r.paras], ton: r.ton }
}
export function quandFr(e: Etat, s: Situation, j: number): string {
  const d = j - jourDe(e)
  if (s.crise && d <= 1) return 'demain'
  if (s.crise || d < 7) return d <= 1 ? 'demain' : `dans ${d} jours`
  return `vers le ${dateFr(Math.floor(j / 7), j % 7, false, false)}`
}
// La réponse arrive.
function resoudre(e: Etat, s: Situation, id: string): { paras: string[]; ton: 'bon' | 'mauvais' | 'neutre' } {
  const x = actionDe(s, id)!, ok = x.p === undefined || hasard(e) * 100 < probabilite(e, s, x), l = ok ? x.oui : x.non ?? { t: 'Rien n’en sort.' }, r = Array.isArray(l) ? l.find(y => vrai(e, s, y.si)) ?? l.at(-1)! : l
  s.faites[id]!.ok = ok
  const t = reagir(e, s, r); ecrireFil(e, s, t, ok ? 'oui' : 'non', id, x.qui)
  return { paras: [t], ton: x.p === undefined ? 'neutre' : ok ? 'bon' : 'mauvais' }
}
function reagir(e: Etat, s: Situation, r: Reaction): string {
  const t = texteDe(e, s, r.t), c = contexte(s)
  bougerFaits(e, s, r.e); appliquer(e, r.g, c)
  if (r.promet) { const cout = r.promet.cout ?? 0; e.promesses.push({ id: ++e.compteur, texte: texteDe(e, s, r.promet.t), a: rediger(e, r.promet.a, motsSituation(e, s)), semaine: e.semaine, echeance: e.semaine + Math.round(r.promet.mois * 4.35), cout, etat: 'ouverte', situation: s.id, lieu: s.lieu }); bouger(e, 'bu.promesses', cout) }
  if (r.secret) e.secrets.push({ id: ++e.compteur, texte: texteDe(e, s, r.secret), semaine: e.semaine, gravite: 1.4, etat: 'cache' })
  if (r.une) titreDePresse(e, texteDe(e, s, r.une), t, modele(s).scene, 5 + s.k * 1.5, s.lieu, s.no)
  return t
}
// Un acteur du jeu a changé d'avis ailleurs : le dossier en prend acte. Sert au remaniement.
export const etablir = (e: Etat, s: Situation, t: string, faits: string) => { bougerFaits(e, s, faits); ecrireFil(e, s, typo(t), 'neutre') }

// ——— Le temps passe ———
export type Passage = { neuves: string[]; fini: boolean }
export function passer(e: Etat, s: Situation, jours: number): Passage {
  const m = modele(s), R = reglage(e), n0 = s.fil.length, j = jourDe(e)
  for (const w of s.attente.filter(w => w.j <= j).sort((a, b) => a.j - b.j)) { s.attente = s.attente.filter(y => y !== w); resoudre(e, s, w.act); if (juger(e, s)) return { neuves: s.fil.slice(n0).map(f => f.t), fini: true } }
  for (const [i, x] of m.alertes.entries()) {
    const id = x.id ?? 'a' + i
    if (id in s.alertes || (x.j && lireDelai(x.j)[0] > j - s.debut * 7) || !vrai(e, s, x.si) || (x.p !== undefined && !chance(e, x.p))) continue
    s.alertes[id] = j; const t = reagir(e, s, x); ecrireFil(e, s, t, 'alerte'); s.lu = false
    break
  }
  const pas = jours / 7, agi = s.mois.some(x => x > j - 30)
  s.tension = borne(s.tension + ((m.derive ?? 1.6) * R.tension * (agi ? .55 : 1.25) + entre(e, -1, 1)) * pas * (s.crise ? 5 : 1), 0, 110)
  const c = contexte(s); appliquer(e, m.semaine ?? [`op.pop -${(.05 * pas).toFixed(4)}*k*tension/50`], { ...c, k: s.k * (m.semaine ? pas : 1) })
  const fini = juger(e, s) || (j >= s.terme || s.tension >= 100 ? (s.faits.terme = j, s.tension >= 100 && (s.faits.explose = j), juger(e, s)) : false)
  return { neuves: s.fil.slice(n0).map(f => f.t), fini }
}
// Les fins sont lues dans l'ordre du fichier. Celles qui portent « terme » attendent que le délai soit passé.
export function juger(e: Etat, s: Situation): boolean {
  for (const i of modele(s).issues) if (vrai(e, s, i.si ?? 'terme') && (!/\bterme\b/.test(i.si ?? 'terme') || 'terme' in s.faits)) { finir(e, s, i); return true }
  return false
}
const EFFETS: Record<IssueId, string[]> = {
  reussite: ['ex.capital +2.6*k', 'pm.reputation:competence +1.8*k', 'op.colere -.8*k'], compromis: ['ex.capital +.8*k', 'pm.reputation:competence +.5*k'],
  echec: ['ex.capital -2.2*k', 'pm.reputation:competence -1.6*k', 'op.colere +.6*k'], pourrissement: ['ex.capital -1.4*k', 'pm.reputation:competence -1.2*k', 'op.colere +.8*k'],
}
export function finir(e: Etat, s: Situation, i: Issue): void {
  const m = modele(s), c = contexte(s), avant = lire(e, 'op.pop'), n = e.prevues.length
  appliquer(e, i.g, c); appliquer(e, EFFETS[i.type], c)
  const texte = texteDe(e, s, i.t), bon = i.type === 'reussite' || i.type === 'compromis'
  for (const x of i.suites ?? []) if (chance(e, x.p)) e.prevues.push({ id: x.id, semaine: e.semaine + entier(e, Math.round(x.mois[0] * 4.35), Math.round(x.mois[1] * 4.35)), k: borne(s.k + (chance(e, .3) ? 1 : 0), 1, 3), lieu: s.lieu, pays: s.pays, deroule: x.deroule, faits: x.faits })
  noter(e, { type: 'issue', titre: s.titre, texte, poids: ({ reussite: 2.2, compromis: 1.2, echec: 3, pourrissement: 2 })[i.type] * s.k, famille: m.famille, modele: s.id, lieu: s.lieu, issue: i.id })
  e.resume?.lignes.push({ titre: s.titre, texte, ton: i.type === 'compromis' ? 'neutre' : bon ? 'bon' : 'mauvais' })
  if (i.une) titreDePresse(e, texteDe(e, s, i.une), texte, m.scene, 5 + s.k * 2 + (bon ? 0 : 2), s.lieu, s.no)
  const promis = e.promesses.filter(p => p.etat === 'ouverte' && p.situation === s.id && p.semaine >= s.debut)
  e.clos = [...e.clos, {
    no: s.no, id: s.id, titre: s.titre, issue: i.type, nom: i.nom, texte, lecon: i.lecon ? texteDe(e, s, i.lecon) : '', k: s.k, crise: s.crise || s.jours !== undefined, debut: s.debut, fin: e.semaine, jours: e.crise?.no === s.no ? e.crise.jour : s.jours,
    gestes: s.actes, temps: s.temps, argent: s.argent, fil: s.fil.slice(-24), cumul: s.cumul, lu: false,
    suites: [...promis.map(p => typo(`Vous avez donné votre parole ${a(p.a)}. À tenir avant ${moisFr(p.echeance)}.`)), ...(e.prevues.length > n ? ["Votre cabinet s'attend à des suites dans les prochains mois."] : [])],
  }].slice(-40)
  e.situations = e.situations.filter(x => x !== s); e.repos[s.id] = e.semaine
  if (e.crise?.no === s.no) e.crise.max = e.crise.jour
  if (lire(e, 'op.pop') - avant < -1.2) e.rancunes.push({ ref: 'theme:' + m.theme, texte: s.titre, poids: 1, semaine: e.semaine })
}

// ——— La presse ———
export function titreDePresse(e: Etat, titre: string, chapo: string, scene: string, poids: number, lieu?: string, no?: number): void {
  if (no !== undefined) e.titres = e.titres.filter(t => t.no !== no)
  e.titres.push({ titre, chapo, scene, poids: poids + entre(e, 0, 1.5), lieu, no })
}
export const prendreTitres = (e: Etat): TitreCandidat[] => { const l = e.titres; e.titres = []; return l.sort((x, y) => y.poids - x.poids) }

// ——— Ce qui arrive, au début du mois ———
export function naissances(e: Etat): Situation[] {
  const nees: Situation[] = [], R = reglage(e)
  for (const p of e.prevues.filter(p => p.semaine <= e.semaine)) {
    if (e.situations.some(s => s.id === p.id) || !SITUATIONS.has(p.id)) continue
    if (SITUATIONS.has(p.id) && e.situations.length <= R.dossiers) nees.push(creer(e, p.id, p))
  }
  e.prevues = e.prevues.filter(p => p.semaine > e.semaine)
  const rythme = R.pression * (1 + (lire(e, 'op.colere') - 48) / 120) + (e.semaine < 3 ? .6 : 0)
  let n = Math.floor(rythme) + (chance(e, rythme - Math.floor(rythme)) ? 1 : 0); n = Math.min(n, R.dossiers - e.situations.length)
  const pris = new Set<string>(e.situations.slice(-3).map(s => modele(s).theme))
  while (n-- > 0) {
    const m = tirer(e, x => (pris.has(x.theme) ? .35 : 1) * (x.crise && e.semaine - e.derniereCrise < 10 ? 0 : 1)); if (!m) break
    pris.add(m.theme)
    // Une crise, et un dossier sur cinq, n'attendent pas le premier du mois.
    if (e.semaine > 1 && (m.crise || chance(e, .2 * R.surprises))) e.surprises.push({ semaine: e.semaine + entier(e, 0, 3), id: m.id })
    else nees.push(creer(e, m.id))
  }
  return nees
}
export function tirer(e: Etat, f: (m: Modele) => number): Modele | undefined {
  const deja = new Set([...e.surprises.map(s => s.id), ...e.prevues.map(p => p.id)])
  return pondere(e, C.situations, m => (deja.has(m.id) ? 0 : poidsDe(e, m) * f(m)))
}
export { dire, de, a }
