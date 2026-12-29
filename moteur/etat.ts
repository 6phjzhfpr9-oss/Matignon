// L'état d'une partie : un simple objet sérialisable. Toutes les valeurs numériques du registre sont dans « v ».
import { C, CATEGORIES, GROUPES, NIVEAUX, THEMES, VARS } from './contenu.ts'
import type { Axe, Niveau, NiveauId, Vecteur } from './contenu.ts'
import type { Source } from './alea.ts'

export type Genre = 'm' | 'f'
export interface PM { prenom: string; nom: string; genre: Genre; parcours: string; parti: string; forces: string[]; faiblesse: string }
export interface Geste { verbe: string; cible?: string; offre?: string; ton: string; semaine: number; classe: Classe }
export type Classe = 'percee' | 'avance' | 'statu' | 'recul' | 'rupture'
export interface Situation {
  no: number; id: string; k: number; cause: string; compl: number; complVue: boolean
  lieu?: string; pays?: string; objet?: string; poste?: string; depute?: string
  n: Record<string, number>; titre: string; note: string[]; source: string; avis: { conseiller: string; texte: string; juste: boolean; vrai?: Axe | null }
  debut: number; fin: number; avance: number; tension: number
  besoins: Vecteur; faits: Vecteur; gestes: Geste[]; lu: boolean; suivi: { semaine: number; texte: string }[]
  crise: boolean; surprise: boolean; indice?: string; popDebut: number
  // Ce que vos gestes ont changé et coûté, pour le bilan. range : semaine où vous avez mis le dossier de côté.
  cumul: Record<string, number>; temps: number; argent: number; range?: number; jours?: number
}
export type IssueId = 'reglee' | 'reglee_faible' | 'eteinte' | 'enlisee' | 'degenere'
export interface Clos {
  no: number; id: string; titre: string; issue: IssueId; texte: string; k: number; crise: boolean; debut: number; fin: number; jours?: number
  gestes: number; temps: number; argent: number; objectifs: { nom: string; part: number }[]; cumul: Record<string, number>; suites: string[]; lu: boolean
}
// L'accord trouvé avec un ministre sur son budget. effet : ce que cet accord et la copie ont déjà changé à sa loyauté.
export interface Entretien { semaine: number; accord: '' | 'accorde' | 'moitie' | 'refuse' | 'effort' | 'effort_non'; effet: number; copie: number }
export interface Promesse { id: number; texte: string; a: string; echeance: number; semaine: number; cout: number; etat: 'ouverte' | 'tenue' | 'trahie'; situation?: string; lieu?: string; demande?: string; ref?: string }
export interface Rancune { ref: string; texte: string; poids: number; semaine: number }
export interface Secret { id: number; texte: string; presse?: string; semaine: number; gravite: number; etat: 'cache' | 'sorti' }
export interface Fait { semaine: number; type: string; titre: string; texte: string; poids: number; famille: string; modele?: string; lieu?: string; geste?: string; issue?: string }
export interface Texte {
  id: string; type: 'plf' | 'plfss' | 'loi'; nom: string; etape: 'arbitrage' | 'an' | 'senat' | 'cmp' | 'final' | 'fait' | 'rejete'
  echeance: number; depot: number; demandes: string[]; bonus: number; annee: number; cmp?: boolean; relance?: boolean
  reforme?: { id: string; orientation: string; portee: string; voie: string }
  revu?: number // la semaine où le joueur a négocié ce texte, ou choisi de le laisser
}
export interface ArbitrageBudget { recettes: Record<string, number>; secu: Record<string, number>; missions: Record<string, number> }
export interface Differe { semaine: number; effet: string; famille: string; k: number; q: number; r: number }
export interface Motion { camp: 'gauche' | 'patriote'; auteur: string; motif: string; texte?: string; appels: number; discours: string; pointage: Pointage; resultat?: ResultatMotion; joues: string[] }
export interface Pointage { total: number; marge: number; groupes: Record<string, number>; hesitants: string[]; deputes: Record<string, 'pour' | 'contre' | 'hesite'> }
export interface ResultatMotion { voix: number; seuil: number; groupes: Record<string, number>; deputes: Record<string, boolean>; tombe: boolean }
export interface Scrutin { pour: number; contre: number; abstention: number; groupes: Record<string, [number, number, number]>; adopte: boolean }
export interface Crise { no: number; jour: number; max: number; temps: number; fil: { jour: number; h: string; texte: string }[]; vus: number[]; semaineTemps: number; enveloppe: { total: number; reste: number } }
export interface Barometre { semaine: number; pop: number; president: number; cats: Record<string, number>; marge: number; interet: string }
export interface Une { titre: string; chapo: string; scene: string; media: string; autres: { titre: string; media: string }[]; breves: string[]; reseau: string[]; lieu?: string }
export interface TitreCandidat { titre: string; chapo: string; scene: string; poids: number; lieu?: string; no?: number }
export interface Ligne { titre: string; texte: string; ton: 'bon' | 'neutre' | 'mauvais' }
export interface Resume { semaine: number; lignes: Ligne[]; barometre?: Barometre; bilan?: string[]; scrutins: { nom: string; scrutin: Scrutin }[] }
export interface Enquete { cible: string; semaine: number }
export interface Pacte { ref: string; jusqua: number; objet: 'vote' | 'abstention'; force: number }
export interface Campagne { semaines: number; elan: number; gestes: string[] }
export interface Fin { type: string; titre: string; semaine: number; recit: string[]; voix?: number; seuil?: number }

export interface Etat extends Source {
  format: 1; graine: number; depart: 'relative'; niveau: NiveauId; semaine: number; mode: 'semaine' | 'crise' | 'veille' | 'vote' | 'campagne' | 'fin'
  pm: PM; v: Record<string, number>; ancres: Record<string, number>; depute: Record<string, { prix: number }>
  ministres: Record<string, string>; anciens: string[]
  situations: Situation[]; compteur: number; repos: Record<string, number>; prevues: { id: string; semaine: number; k: number; lieu?: string; pays?: string; poste?: string }[]
  surprises: { seuil: number; id: string; k: number }[]; alerte: number | null
  textes: Texte[]; budget: ArbitrageBudget; brouillon: ArbitrageBudget; copie: { no: number; semaine: number; annee: number } | null; entretiens: Record<string, Entretien>; motion: Motion | null; motionsCamp: Record<string, number>; pactes: Pacte[]; crise: Crise | null; campagne: Campagne | null
  promesses: Promesse[]; rancunes: Rancune[]; secrets: Secret[]; faits: Fait[]; enquetes: Enquete[]; differes: Differe[]; recus: Record<string, { semaine: number; n: number; lieu?: string }>
  usages: Record<string, number[]>; vus: Record<string, number>; causes: Record<string, number>
  barometres: Barometre[]; histoire: Record<string, number[]>; titres: TitreCandidat[]; une: Une; resume: Resume | null; clos: Clos[]; courrier: { id: string; texte: string; de: string; lieu: string } | null
  eco: { bund: number; apparent: number; pib: number; tendance: number }; popPrec: number; servicesPrec: number; derniereCrise: number; fin: Fin | null
}

export const reglage = (e: Pick<Etat, 'niveau'>): Niveau => NIVEAUX.get(e.niveau) ?? NIVEAUX.get('complet')!

// Lundi 4 septembre 2028.
const ORIGINE = Date.UTC(2028, 8, 4), JOUR = 864e5
export const dateDe = (semaine: number, jour = 0) => new Date(ORIGINE + (semaine * 7 + jour) * JOUR)
export const semaineDe = (a: number, m: number, j: number) => Math.floor((Date.UTC(a, m - 1, j) - ORIGINE) / JOUR / 7)
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
export function dateFr(semaine: number, jour = 0, avecJour = false, avecAnnee = true): string {
  const d = dateDe(semaine, jour), j = d.getUTCDate()
  return `${avecJour ? JOURS[d.getUTCDay()] + ' ' : ''}${j === 1 ? '1er' : j} ${MOIS[d.getUTCMonth()]}${avecAnnee ? ' ' + d.getUTCFullYear() : ''}`
}
export const moisFr = (semaine: number) => { const d = dateDe(semaine); return `${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}` }
export const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))

export function entites(forme: string): string[] {
  switch (forme.split(':')[1]) {
    case 'theme': return THEMES
    case 'groupe': return GROUPES
    case 'depute': return C.deputes.map(d => d.id)
    case 'poste': return C.postes.map(p => p.id)
    case 'mission': return Object.keys(C.missions)
    case 'syndicat': return C.syndicats.map(s => s.id)
    case 'pays': return C.pays.map(p => p.id)
    case 'trait': return Object.keys(C.traits)
    case 'milieu': return Object.keys(C.milieux)
    case 'conseiller': return C.conseillers.map(c => c.id)
    default: throw new Error('Forme inconnue : ' + forme)
  }
}

// Lecture et écriture : une variable « par entité » se lit en moyenne et s'écrit sur toutes si l'entité manque.
export const suivi: { lues: Set<string> | null; ecrites: Set<string> | null } = { lues: null, ecrites: null }
const poidsCat = (() => { const t = CATEGORIES.reduce((s, c) => s + C.categories[c]!.poids, 0); return Object.fromEntries(CATEGORIES.map(c => [c, C.categories[c]!.poids / t])) })()
export { poidsCat }
export function lire(e: Etat, nom: string): number {
  const x = e.v[nom]
  if (suivi.lues) suivi.lues.add(nom.split(':')[0]!)
  if (x !== undefined) return x
  const d = VARS.get(nom)
  if (d?.forme.startsWith('par:')) { const l = entites(d.forme); return l.reduce((s, k) => s + e.v[nom + ':' + k]!, 0) / l.length }
  if (nom === 'semaine') return e.semaine
  throw new Error('Variable inconnue : ' + nom)
}
export function ecrire(e: Etat, nom: string, x: number): void {
  const [base, ent] = nom.split(':') as [string, string?], d = VARS.get(base)
  if (!d || d.forme === 'liste') throw new Error('Variable inconnue ou non numérique : ' + nom)
  if (suivi.ecrites) suivi.ecrites.add(base)
  if (!Number.isFinite(x)) throw new Error(`Valeur impossible pour ${nom}`)
  if (d.forme.startsWith('par:') && !ent) { for (const k of entites(d.forme)) ecrire(e, nom + ':' + k, e.v[nom + ':' + k]! + x - lire(e, nom)); return }
  if (!(nom in e.v)) throw new Error('Entité inconnue : ' + nom)
  e.v[nom] = borne(x, d.min, d.max)
}
export const bouger = (e: Etat, nom: string, dx: number) => {
  const [base, ent] = nom.split(':') as [string, string?], d = VARS.get(base)
  if (d?.forme.startsWith('par:') && !ent) { for (const k of entites(d.forme)) ecrire(e, base + ':' + k, e.v[base + ':' + k]! + dx) } else ecrire(e, nom, lire(e, nom) + dx)
}
export const sommeAxes = (v: Vecteur) => Object.values(v).reduce((s: number, x) => s + Math.max(0, x ?? 0), 0)
export const ajouter = (a: Vecteur, b: Vecteur | undefined, f = 1) => { if (b) for (const k in b) a[k as Axe] = (a[k as Axe] ?? 0) + b[k as Axe]! * f; return a }
