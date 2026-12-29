// Les parties vivent dans le navigateur (IndexedDB). Si ce n'est pas permis, elles vivent en mémoire et l'on prévient.
import type { Etat } from '../moteur/index.ts'
export interface Fiche { id: string; nom: string; maj: number; semaine: number; fin: boolean; etat: Etat }
export interface Instantane { cle: string; partie: string; semaine: number; etat: Etat }
const memoire = { parties: new Map<string, Fiche>(), instantanes: new Map<string, Instantane>() }
export let durable = true
let base: Promise<IDBDatabase | null> | null = null
function ouvrir(): Promise<IDBDatabase | null> {
  return base ??= new Promise(ok => {
    const non = () => { durable = false; ok(null) }
    try {
      const r = indexedDB.open('matignon', 1)
      r.onupgradeneeded = () => { r.result.createObjectStore('parties', { keyPath: 'id' }); r.result.createObjectStore('instantanes', { keyPath: 'cle' }).createIndex('partie', 'partie') }
      r.onsuccess = () => ok(r.result); r.onerror = non; r.onblocked = non
      setTimeout(() => { if (r.readyState === 'pending') non() }, 2500)
    } catch { non() }
  })
}
async function faire<T>(magasin: 'parties' | 'instantanes', mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const b = await ouvrir(); if (!b) return undefined
  return new Promise((ok, non) => { const t = b.transaction(magasin, mode), r = f(t.objectStore(magasin)); t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => non(t.error) })
}
export async function sauver(id: string, e: Etat): Promise<void> {
  const f: Fiche = { id, nom: `${e.pm.prenom} ${e.pm.nom}`, maj: Date.now(), semaine: e.semaine, fin: e.mode === 'fin', etat: e }
  memoire.parties.set(id, f)
  try { await faire('parties', 'readwrite', s => s.put(f)) } catch { durable = false }
}
// Un instantané par lundi. On garde les douze derniers, puis un par mois.
export async function photographier(id: string, e: Etat): Promise<void> {
  const i: Instantane = { cle: `${id}:${String(e.semaine).padStart(3, '0')}`, partie: id, semaine: e.semaine, etat: e }
  memoire.instantanes.set(i.cle, i)
  try {
    await faire('instantanes', 'readwrite', s => s.put(i))
    const v = e.semaine - 12; if (v > 0 && v % 4) await oublier(`${id}:${String(v).padStart(3, '0')}`)
  } catch { durable = false }
}
async function oublier(cle: string): Promise<void> { memoire.instantanes.delete(cle); await faire('instantanes', 'readwrite', s => s.delete(cle)) }
export async function lister(): Promise<Fiche[]> {
  let l: Fiche[] | undefined
  try { l = await faire<Fiche[]>('parties', 'readonly', s => s.getAll()) } catch { durable = false }
  return (l ?? [...memoire.parties.values()]).sort((a, b) => b.maj - a.maj)
}
export async function instantanes(id: string): Promise<Instantane[]> {
  let l: Instantane[] | undefined
  try { l = await faire<Instantane[]>('instantanes', 'readonly', s => s.index('partie').getAll(id)) } catch { durable = false }
  return (l ?? [...memoire.instantanes.values()].filter(i => i.partie === id)).sort((a, b) => b.semaine - a.semaine)
}
export async function supprimer(id: string): Promise<void> {
  memoire.parties.delete(id)
  for (const i of await instantanes(id)) await oublier(i.cle).catch(() => {})
  try { await faire('parties', 'readwrite', s => s.delete(id)) } catch { durable = false }
}
// Revenir en arrière efface l'avenir.
export async function rembobiner(id: string, semaine: number): Promise<void> { for (const i of await instantanes(id)) if (i.semaine > semaine) await oublier(i.cle).catch(() => {}) }

const ENTETE = 'MATIGNON1:'
const enTexte = (o: Uint8Array) => { let t = ''; for (let i = 0; i < o.length; i += 8192) t += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(t) }
export async function exporter(e: Etat): Promise<string> {
  const j = new Blob([JSON.stringify(e)])
  return ENTETE + enTexte(new Uint8Array(await new Response(j.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))
}
export async function importer(t: string): Promise<Etat> {
  const x = t.replace(/\s+/g, '')
  if (!x.startsWith(ENTETE)) throw new Error('Ce texte n’est pas une partie de Matignon.')
  let e: Etat
  try { const b = atob(x.slice(ENTETE.length)), o = Uint8Array.from(b, c => c.charCodeAt(0)); e = JSON.parse(await new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream('gzip'))).text()) as Etat }
  catch { throw new Error('Le texte est incomplet. Il en manque sans doute la fin.') }
  if (e.format !== 1 || !e.pm || !e.v || !Array.isArray(e.situations)) throw new Error('Cette partie vient d’une version que le jeu ne sait plus lire.')
  return e
}
