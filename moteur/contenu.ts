// Le contenu compilé, typé et indexé. Rien ici n'est propre à un événement.
import brut from './genere/contenu.json'

export type Axe = 'dialogue' | 'argent' | 'autorite' | 'verite' | 'presence' | 'expertise' | 'diplomatie' | 'regle' | 'temps'
export const AXES: Axe[] = ['dialogue', 'argent', 'autorite', 'verite', 'presence', 'expertise', 'diplomatie', 'regle', 'temps']
export type Vecteur = Partial<Record<Axe, number>>
export type AxesPolitiques = Partial<Record<'eco' | 'ordre' | 'europe' | 'ecologie' | 'territoires', number>>
export type Textes = string[]
export interface VariableDef { id: string; nom: string; forme: string; min: number; max: number; valeur: number }
export interface Cause { id: string; texte: string; besoins?: Vecteur; si?: string }
export interface Complication { texte: string; besoins?: Vecteur; effets?: string[] }
export interface Suite { id: string; p: number; dans: [number, number]; quand?: 'regle' | 'pourrit' }
export interface Modele {
  id: string; nom: string; theme: string; famille: string; scene: string; de: string[]; ou?: string; pays?: string
  poids: string; repos: number; prix: number; duree: [number, number]; mesure?: boolean; majeure?: boolean; crise?: boolean; drame?: boolean; k_min?: number
  site?: boolean; cible_ministre?: boolean; gaffe?: boolean
  acteurs: Record<string, number>; besoins: Vecteur; nombres?: Record<string, string | number>; objets?: string[]
  causes: Cause[]; complications?: Complication[]; titre: string; titres?: string[]; note: Textes[]; effets?: string[]
  semaine: string[]; regle: string[]; pourrit: string[]; eteint?: string[]
  presse: { debut: Textes; pire: Textes; fin: Textes }; suites?: Suite[]
}
export interface Verbe { id: string; famille: string; verbe: string; phrase: string; cout: number; cibles?: string[]; sans?: boolean; offre?: boolean; exige?: number; domaines?: string[]; pays?: boolean; argent?: number; apport: Vecteur; effets?: string[]; secret?: boolean; risque?: string; parole?: boolean; precedent?: boolean; delegue?: boolean; annonce?: boolean }
export interface Offre { id: string; nom: string; phrase: string; apport: Vecteur; argent?: number; promesse?: number; probite?: boolean; si_mesure?: boolean; pas?: string[]; seulement?: string[]; secret?: boolean }
export interface Ton { id: string; nom: string; apport: Vecteur; effets?: string[] }
export interface Theme { nom: string; le: string; poste: string; conseiller: string; sensibles: Record<string, number>; poids: number }
export interface Groupe { nom: string; le: string; court: string; sieges: number; cohesion: number; relation: number; principe: number; elections: number; bloc: string; statut: string; pivot?: boolean; axes: AxesPolitiques; chef: string | null }
export interface Mission { nom: string; montant: number; poste: string; service: string | null; theme: string; axes: AxesPolitiques }
export interface Curseur { id: string; nom: string; crans: number[]; libelles: string[]; gain: number; menages: number; axes: AxesPolitiques; cat: Record<string, number>; patronat?: number; croissance?: number; inflation?: number; carburant?: number; colere?: number; sante?: number; chomage?: number }
export interface Demande { id: string; texte: 'plf' | 'plfss'; de: string[]; nom: string; cout: number; valeur: Record<string, number>; cat: Record<string, number>; patronat?: number; plus?: string[] }
export interface Lieu { id: string; nom: string; a: string; de: string; dep: string; t: string[]; terr: string }
export interface Pays { id: string; nom: string; a: string; de: string; chef: string; titre: string; ue: boolean; relation: number; dependance: number; t: string[] }
export type Caractere = 'sec' | 'ironique' | 'chaleureux' | 'prudent' | 'direct'
export interface Depute { id: string; nom: string; genre: 'm' | 'f'; age: number; groupe: string; dep: string; caractere: Caractere; enjeux: string[]; bio: string }
export interface Personne { id: string; nom: string; genre: 'm' | 'f'; age: number; role: string; caractere: Caractere; bio: string }
export interface Ministrable { id: string; nom: string; genre: 'm' | 'f'; age: number; parti: string; postes: string[]; competence: number; loyaute: number; ambition: number; dossier: number; bio: string; note: string }
export interface Orientation { id: string; nom: string; axes: AxesPolitiques; cout: number; colere: number; cat: Record<string, number>; patronat?: number; durable: string[]; groupes?: Record<string, number> }
export interface Reforme { id: string; nom: string; theme: string; orientations: Orientation[] }
export interface Portee { id: string; nom: string; force: number; axes: number; attention: number }
export interface Voie { id: string; nom: string; cout: number; semaines: number; vote: boolean; bonus?: number; effet: number; colere: number; max?: string; phrase: string }
export interface Initiative { id: string; famille: string; nom: string; note: string; cout: number; cible: string; effets: string[]; si?: string; argent?: number; parole?: boolean; etude?: boolean; risque?: string }
export interface VerbeAppel { id: string; nom: string; phrase: string; force: number; promesse?: number; argent?: number; bonus?: Record<string, number>; dette?: boolean; pression?: number }
export interface DemandeAppel { id: string; nom: string; phrase: string; prix: number }
export interface TonAppel { id: string; nom: string; gout: Record<string, number> }
export interface Courrier { id: string; de: string; texte: string; gestes: Record<string, string | null>; effets: Record<string, string[]>; secret?: Record<string, string>; une_fois?: boolean }
export interface UneModele { si?: string; titres: string[]; chapo: string; scene: string; poids?: number }
export interface Poste { id: string; nom: string; ministre: string; demande: string[] }

// Un niveau de difficulté : des réglages, rien d'autre. Voir contenu/niveaux.yaml.
export type NiveauId = 'doux' | 'moyen' | 'complet'
export interface Niveau {
  id: NiveauId; nom: string; ligne: string; dossiers: number; pression: number; tension: number; choc: number; usure: number; clemence: number; exigence: number; surprises: number; complications: number
  verbes?: string[]; offres?: string[]; tons: boolean; besoins: 'clairs' | 'caches'; prevision: boolean; facons: boolean; budget: 'essentiel' | 'tout'
}
export interface Objectifs { axes: Record<Axe, { nom: string; contre: string }>; familles: Record<string, string>; dossiers: Record<string, Partial<Record<Axe | 'but', string>>> }
export type EtatService = 'bas' | 'moyen' | 'haut'
export interface Dotation { essentiel?: boolean; appetit: number; sert: string; manque: Record<EtatService, string>; plus: string; moins: string; demande: string; argument: string; economie: string }
export interface NoteCurseur { essentiel?: boolean; sert: string; plus: string; moins: string }
export interface Entretiens { moments: Record<string, Record<Caractere, Textes>>; economie: Record<'demande' | 'argument' | 'moins' | 'economie', string>; libre: ({ mots: string[] } & Record<Caractere, Textes>)[] }

export interface Contenu {
  niveaux: Niveau[]; objectifs: Objectifs; dotations: { missions: Record<string, Dotation>; recettes: Record<string, NoteCurseur>; secu: Record<string, NoteCurseur> }; entretiens: Entretiens
  registre: VariableDef[]; situations: Modele[]; themes: Record<string, Theme>
  categories: Record<string, { nom: string; court: string; poids: number; eco: number; services: number }>
  groupes: Record<string, Groupe>; missions: Record<string, Mission>; recettes: Curseur[]; secu: Curseur[]; demandes: Demande[]
  syndicats: { id: string; nom: string; un: string; orientation: string; relation: number; poids: number; chef: string }[]
  traits: Record<string, string>; milieux: Record<string, string>; postes: Poste[]
  conseillers: { id: string; nom: string; role: string; penchant: Axe; ton: string }[]
  axes_action: Record<Axe, { avis: string[]; nom: string }>
  medias: { id: string; nom: string; pente: number }[]; instituts: string[]
  lieux: Lieu[]; pays: Pays[]
  leviers: { familles: string[]; verbes: Verbe[]; offres: Offre[]; tons: Ton[]; acteurs: Record<string, { le: string; voix: string }> }
  retours: { resultats: Record<string, Record<string, Textes>>; verbes: Record<string, Record<'bon' | 'neutre' | 'mauvais', Textes>>; manques: Record<string, Textes>; exces: Record<string, Textes>; issues: Record<string, Textes>; memoire: Record<string, Textes> }
  conversation: { verbes: VerbeAppel[]; demandes: DemandeAppel[]; tons: TonAppel[]; decroche: Record<string, Textes>; tard: Textes; issues: Record<string, Record<string, Textes>>; apres: Record<string, Textes>; sujets: Record<string, string[]>; liens: Record<string, (string | null)[]> }
  reformes: { portees: Portee[]; voies: Voie[]; reformes: Reforme[] }
  initiatives: { initiatives: Initiative[]; resultats: Record<'fort' | 'moyen' | 'faible', Textes>; chahut: Textes }
  crise: { depeches: { h: string; texte: string; besoin: Axe | null; effets: string[] }[]; ouvertures: Textes; clotures: { bonne: Textes; mauvaise: Textes } }
  presse: { secret: { titres: Textes; chapo: string }; unes: UneModele[]; breves: Textes; reseau: Record<'negatif' | 'positif' | 'neutre', Textes>; vote: Record<string, { titres: Textes; chapo: Textes }>; sondage: Record<string, Textes>; budget: Record<string, { titres: Textes; chapo: string }>; reforme: Record<string, { titres: Textes; chapo: string }> }
  courriers: Courrier[]
  creation: Record<'parcours' | 'partis' | 'forces' | 'faiblesses', { id: string; nom: string; texte?: string; effets: string[] }[]>
  recit: { bilan: Record<string, Record<string, Textes>>; fin: Record<string, { titre: string; ouverture: Textes }>; duree: Record<string, Textes>; causes: Record<string, string> }
  deputes: Depute[]; personnes: Personne[]; ministrables: Ministrable[]
}
export const C = brut as unknown as Contenu

const index = <T extends { id: string }>(l: T[]) => new Map(l.map(x => [x.id, x]))
export const SITUATIONS = index(C.situations), LIEUX = index(C.lieux), PAYS = index(C.pays), DEPUTES = index(C.deputes)
export const PERSONNES = index(C.personnes), MINISTRABLES = index(C.ministrables), POSTES = index(C.postes)
export const VERBES = index(C.leviers.verbes), OFFRES = index(C.leviers.offres), TONS = index(C.leviers.tons)
export const REFORMES = index(C.reformes.reformes), INITIATIVES = index(C.initiatives.initiatives), DEMANDES = index(C.demandes)
export const GROUPES = Object.keys(C.groupes), CATEGORIES = Object.keys(C.categories), THEMES = Object.keys(C.themes)
export const VARS = index(C.registre), NIVEAUX = index(C.niveaux)
