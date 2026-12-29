// Hasard reproductible : la même graine et les mêmes gestes donnent la même partie.
export interface Source { alea: number }

export function hasard(s: Source): number {
  s.alea = (s.alea + 0x6d2b79f5) | 0
  let t = Math.imul(s.alea ^ (s.alea >>> 15), 1 | s.alea)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const chance = (s: Source, p: number) => hasard(s) < p
export const entre = (s: Source, a: number, b: number) => a + hasard(s) * (b - a)
export const entier = (s: Source, a: number, b: number) => Math.floor(entre(s, a, b + 1))
export const choix = <T>(s: Source, l: readonly T[]): T => l[Math.floor(hasard(s) * l.length)]!
export function gauss(s: Source): number {
  const u = Math.max(1e-9, hasard(s)), v = hasard(s)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}
export function pondere<T>(s: Source, l: readonly T[], poids: (x: T) => number): T | undefined {
  const p = l.map(x => Math.max(0, poids(x))), tot = p.reduce((a, b) => a + b, 0)
  if (tot <= 0) return undefined
  let r = hasard(s) * tot
  for (let i = 0; i < l.length; i++) { r -= p[i]!; if (r < 0) return l[i] }
  return l[l.length - 1]
}
export function melange<T>(s: Source, l: readonly T[]): T[] {
  const o = [...l]
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(hasard(s) * (i + 1)); [o[i], o[j]] = [o[j]!, o[i]!] }
  return o
}
// Empreinte stable d'un texte, pour les visages et les petits écarts fixes.
export function empreinte(t: string): number {
  let h = 2166136261
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
