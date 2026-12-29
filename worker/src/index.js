// Le relais entre le site du jeu et l'API de Mistral. Il garde la clé, écrit la consigne et protège le quota.
// Il ne reçoit que des mots, ne renvoie que des mots, et n'enregistre aucun message.
import { DurableObject } from 'cloudflare:workers'
import { CORPS_MAX, finir, lire, messages, nombre } from './regles.js'

// Le compteur : une seule instance, des nombres, rien d'autre. Il s'efface chaque jour.
export class Compteur extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS compte (cle TEXT PRIMARY KEY, n INTEGER NOT NULL, fin INTEGER NOT NULL)'); this.menage = 0 }
  // limites : [[clé, maximum, durée en secondes], …]. On compte seulement si toutes laissent passer.
  prendre(limites, maintenant = Date.now()) {
    const s = this.ctx.storage.sql
    if (maintenant - this.menage > 3_600_000) { s.exec('DELETE FROM compte WHERE fin <= ?', maintenant); this.menage = maintenant }
    const etats = limites.map(([cle, max, duree]) => { const l = [...s.exec('SELECT n, fin FROM compte WHERE cle = ? AND fin > ?', cle, maintenant)][0]; return { cle, max, n: l?.n ?? 0, fin: l?.fin ?? maintenant + duree * 1000 } })
    const plein = etats.filter(x => x.n >= x.max).sort((a, b) => b.fin - a.fin)[0]
    if (plein) return { ok: false, attendre: Math.ceil((plein.fin - maintenant) / 1000) }
    for (const x of etats) s.exec('INSERT OR REPLACE INTO compte (cle, n, fin) VALUES (?, ?, ?)', x.cle, x.n + 1, x.fin)
    return { ok: true, attendre: 0 }
  }
}
// L'adresse du joueur sert seulement à compter : on en garde une empreinte du jour, jamais l'adresse.
async function empreinte(ip) { const o = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new Date().toISOString().slice(0, 10) + ip)); return [...new Uint8Array(o).slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('') }

export default {
  async fetch(q, env) {
    const permis = String(env.ORIGINES ?? '').split(',').map(x => x.trim().replace(/\/+$/, '')).filter(Boolean), origine = q.headers.get('Origin') ?? '', ok = permis.includes(origine)
    const tete = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', ...(ok ? { 'access-control-allow-origin': origine } : {}) }
    const dire = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: tete }), url = new URL(q.url)
    if (q.method === 'GET' && url.pathname === '/') return dire(200, { relais: 'Matignon', pret: !!env.CLE_MISTRAL }) // pour vérifier l'installation
    if (!ok) return dire(403, { erreur: 'origine' })
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...tete, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } })
    if (q.method !== 'POST' || url.pathname !== '/parler') return dire(404, { erreur: 'chemin' })
    if (!env.CLE_MISTRAL) return dire(503, { erreur: 'cle', attendre: 900 })
    let d = null
    try { const t = await q.text(); if (t.length <= CORPS_MAX) d = lire(JSON.parse(t)) } catch { /* corps illisible */ }
    if (!d) return dire(400, { erreur: 'demande' })
    const ip = await empreinte(q.headers.get('CF-Connecting-IP') ?? 'inconnue'), jour = 86_400
    try {
      const c = env.COMPTEUR.get(env.COMPTEUR.idFromName('tout')), p = await c.prendre([['m:' + d.joueur, nombre(env.PAR_MINUTE, 6), 60], ['j:' + d.joueur, nombre(env.PAR_JOUR, 60), jour], ['a:' + ip, nombre(env.PAR_ADRESSE, 150), jour], ['tm', nombre(env.TOTAL_MINUTE, 30), 60], ['tj', nombre(env.TOTAL_JOUR, 800), jour]])
      if (!p.ok) return dire(429, { erreur: 'limite', attendre: p.attendre })
    } catch { return dire(503, { erreur: 'compteur', attendre: 300 }) } // sans compteur, on n'appelle pas Mistral : le quota d'abord
    try {
      const r = await fetch(env.ADRESSE_MISTRAL || 'https://api.mistral.ai/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(10_000), headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.CLE_MISTRAL }, body: JSON.stringify({ model: env.MODELE || 'mistral-small-latest', temperature: .7, max_tokens: nombre(env.JETONS, 160), messages: messages(d) }) })
      if (r.status === 429 || r.status === 402) return dire(503, { erreur: 'quota', attendre: Math.min(3600, Math.max(30, nombre(r.headers.get('retry-after') ?? NaN, 300))) })
      if (!r.ok) return dire(502, { erreur: 'mistral', code: r.status })
      const x = (await r.json())?.choices?.[0], brut = x?.message?.content, t = finir(Array.isArray(brut) ? brut.map(b => b?.text ?? '').join('') : brut ?? '', x?.finish_reason === 'length')
      return t ? dire(200, { texte: t }) : dire(502, { erreur: 'vide' })
    } catch { return dire(504, { erreur: 'delai' }) }
  },
}
