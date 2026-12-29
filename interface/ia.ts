// Le dialogue libre avec un ministre. L'IA est facultative : elle parle, elle ne décide de rien et ne modifie rien.
// Le navigateur ne connaît que l'adresse du relais. La clé reste un secret du relais (voir worker/LISEZMOI.md).
import { C, entretienDe, MINISTRABLES, missionsDe, motsEntretien, repondreSansIA, typo } from '../moteur/index.ts'
import type { Etat } from '../moteur/index.ts'
import { loyaute } from './mots.ts'
import relais from './relais.json'

const CLE = 'matignon-ia'
export type Accord = 'oui' | 'non' | null
let memoire: Accord = null
export function accord(): Accord { try { const x = localStorage.getItem(CLE); return x === 'oui' || x === 'non' ? x : memoire } catch { return memoire } }
export function choisirAccord(x: Accord): void { memoire = x; try { if (x) localStorage.setItem(CLE, x); else localStorage.removeItem(CLE) } catch { /* le choix vaut alors pour cette visite */ } }
// Un identifiant au hasard, sans rapport avec la personne : il sert à limiter le nombre de messages par joueur.
function joueur(): string { const neuf = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36); try { let x = localStorage.getItem(CLE + '-joueur'); if (!x) localStorage.setItem(CLE + '-joueur', x = neuf()); return x } catch { return jetable ??= neuf() } }
let jetable: string | null = null

export const adresse = (): string => (globalThis as { RELAIS_IA?: string }).RELAIS_IA ?? relais.adresse
export const possible = (): boolean => /^https?:\/\//.test(adresse())
let pause = 0
export const enPause = (): boolean => Date.now() <= pause
export const active = (): boolean => possible() && accord() === 'oui' && !enPause()

export interface Tour { qui: 'pm' | 'ministre'; texte: string }
export interface Reponse { texte: string; ia: boolean; avis?: string }
const MAX = 400, MESSAGE = 300, fr = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',')
// Ce que l'IA sait : le caractère, le parti, le budget et les demandes du ministre. Rien sur le joueur, pas même le nom qu'il s'est choisi.
export function contexte(e: Etat, poste: string): Record<string, string> {
  const m = MINISTRABLES.get(e.ministres[poste]!)!, p = C.postes.find(p => p.id === poste)!, x = motsEntretien(e, poste), a = entretienDe(e, poste).accord
  const credits = missionsDe(poste).map(k => { const d = e.brouillon.missions[k]!; return `${C.missions[k]!.nom} : ${fr(C.missions[k]!.montant)} milliards${d ? `, ${d > 0 ? '+' : '−'}${fr(Math.abs(d))} dans le brouillon` : ''}` }).join(' ; ')
  return {
    nom: m.nom, genre: m.genre, poste: p.nom, parti: m.parti === 'sans' ? 'sans parti' : C.groupes[m.parti]!.nom, bio: m.bio,
    loyaute: loyaute(e.v['ex.min.loyaute:' + poste]!), ambition: e.v['ex.min.ambition:' + poste]! > 65 ? 'forte' : 'ordinaire', credits: credits || "Aucun crédit propre : il défend l'équilibre des comptes.",
    demande: x.demande!, montant: x.montant!, argument: x.argument!, risque: x.moins!, economie: x.economie!,
    decision: { '': 'Rien de décidé encore.', accorde: 'La demande a été accordée.', moitie: 'La moitié de la demande a été accordée.', refuse: 'La demande a été refusée.', effort: "Le ministre a accepté un effort sur ses crédits.", effort_non: "Le ministre a refusé de faire un effort." }[a],
    dossiers: e.situations.slice(0, 4).map(s => s.titre).join(' ; ') || 'Aucun dossier urgent.', titre: e.pm.genre === 'f' ? 'Madame la Première ministre' : 'Monsieur le Premier ministre',
  }
}
const AVIS: Record<number, string> = { 429: 'Vous avez beaucoup parlé.', 503: 'Le quota gratuit est épuisé.' }
export async function parler(e: Etat, poste: string, message: string, fil: Tour[], caractere: string): Promise<Reponse> {
  const secours = (avis?: string): Reponse => ({ texte: repondreSansIA(e, poste, message), ia: false, avis: avis && avis + ' Cette réponse est écrite d’avance. La partie continue.' })
  if (!active()) return secours(possible() && accord() === 'oui' ? 'L’IA se repose encore un moment.' : undefined)
  const coupe = new AbortController(), minuterie = setTimeout(() => coupe.abort(), 12_000)
  try {
    const r = await fetch(adresse().replace(/\/+$/, '') + '/parler', { method: 'POST', signal: coupe.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ joueur: joueur(), caractere, contexte: contexte(e, poste), fil: fil.slice(-6).map(t => ({ qui: t.qui, texte: t.texte.slice(0, MAX) })), message: message.slice(0, MESSAGE) }) })
    if (!r.ok) { const x = await r.json().catch(() => ({})) as { attendre?: unknown }; if (r.status === 429 || r.status === 503) pause = Date.now() + Math.min(86_400, Math.max(20, Number(x.attendre) || 300)) * 1000; return secours(AVIS[r.status] ?? 'L’IA ne répond pas.') }
    const d = await r.json() as { texte?: unknown }, t = typeof d.texte === 'string' ? d.texte.trim() : ''
    return t ? { texte: typo(/^[«"]/.test(t) ? t.replace(/^"|"$/g, '') : `« ${t} »`), ia: true } : secours('L’IA n’a rien répondu.')
  } catch { return secours('L’IA ne répond pas.') } finally { clearTimeout(minuterie) }
}
