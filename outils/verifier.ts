// Contrôle du contenu : chaque effet, expression, renvoi et mot de gabarit doit être valide. Une faute arrête la construction.
import { C, CATEGORIES, GROUPES, LIEUX, SITUATIONS, THEMES, VARS } from '../moteur/contenu.ts'
import type { NiveauId, Reaction } from '../moteur/contenu.ts'
import { lireEffet, evaluer } from '../moteur/effets.ts'
import { noms, compiler } from '../moteur/expr.ts'
import { ecrire, entites, lire } from '../moteur/etat.ts'
import type { Etat } from '../moteur/etat.ts'
import { nouvellePartie } from '../moteur/partie.ts'
import { creer, faitsPossibles, lireDelai, lireFaits, motsSituation, noteCabinet, pointDe, probabilite, valeur } from '../moteur/dossiers.ts'
import { rediger } from '../moteur/texte.ts'

export function etatNeuf(graine = 5, niveau: NiveauId = 'complet'): Etat {
  const pris = new Set<string>(), ministres: Record<string, string> = {}
  for (const p of [...C.postes].sort((a, b) => C.ministrables.filter(m => m.postes.includes(a.id)).length - C.ministrables.filter(m => m.postes.includes(b.id)).length)) { const m = C.ministrables.find(m => m.postes.includes(p.id) && !pris.has(m.id)); if (!m) throw new Error('Aucun candidat libre pour ' + p.id); ministres[p.id] = m.id; pris.add(m.id) }
  return nouvellePartie({ graine, niveau, ministres, pm: { prenom: 'Camille', nom: 'Aubrey', genre: graine % 2 ? 'f' : 'm', parcours: 'mairie', parti: 'humanistes', forces: ['negociation', 'terrain'], faiblesse: 'orgueil' } })
}
export function verifier(): string[] {
  const F: string[] = [], base = etatNeuf(), essai = (ou: string, f: () => void) => { try { f() } catch (x) { F.push(`${ou} : ${(x as Error).message}`) } }
  const locaux: Record<string, number> = { 'ministre.risque': 1, 'ministre.competence_min': 50, 'pm.risque': 1 }
  const expr = (ou: string, t: string) => essai(ou, () => { const x = evaluer(base, t, { famille: 'x', locaux }); if (!Number.isFinite(x)) throw new Error('valeur non finie dans ' + t) })
  const effets = (ou: string, l: readonly string[] | undefined) => { for (const t of l ?? []) essai(ou, () => {
    const u = t.replace(/\{theme\}/g, THEMES[0]!).replace(/\{pays\}/g, C.pays[0]!.id).replace(/\{groupe\}/g, GROUPES[0]!).replace(/\{poste\}/g, 'economie')
    if (u.includes('{')) throw new Error('cible inconnue dans ' + t)
    const f = lireEffet(u), [v, ent] = f.variable.split(':') as [string, string?]
    if (!f.variable.startsWith('op.cat.')) { const d = VARS.get(v); if (!d || d.forme === 'liste') throw new Error('variable inconnue ' + f.variable); if (ent && !entites(d.forme).includes(ent)) throw new Error('entité inconnue ' + f.variable) }
    else if (!CATEGORIES.includes(f.variable.slice(7))) throw new Error('catégorie inconnue ' + f.variable)
    evaluer(base, f.expr, { famille: 'x', locaux }); if (f.si) evaluer(base, f.si, { famille: 'x', locaux })
  }) }
  const existe = (ou: string, ok: unknown, quoi: string) => { if (!ok) F.push(`${ou} : ${quoi}`) }
  const scenes = new Set(['raffinerie', 'cortege', 'hopital', 'palais', 'hemicycle', 'sommet', 'inondation', 'crise', 'marche', 'usine'])
  const R = (x?: Reaction | Reaction[]) => (x ? (Array.isArray(x) ? x : [x]) : []), ids = new Set(C.conseillers.map(c => c.id))
  for (const m of C.situations) {
    for (const n in m.etat) locaux[n] = 50
    const ou = 'dossier ' + m.id, faits = faitsPossibles(m), actes = new Set(m.actions.map(a => a.id)), q = Object.keys(m.acteurs), D = new Set(m.deroules.map(d => d.id))
    existe(ou, actes.size === m.actions.length, 'deux actions portent le même nom'); existe(ou, m.deroules.length >= 2, 'un seul déroulé')
    // Un nom employé dans une condition doit être un fait établi quelque part, une grandeur, une action ou une variable du registre.
    const lisible = (t?: string | number) => { if (typeof t !== 'string') return; essai(ou, () => compiler(t.replace(/\{\w+\}/g, 'x'))); for (const n of noms.get(t.replace(/\{\w+\}/g, 'x')) ?? []) {
      if (n.startsWith('h.')) existe(ou, q.includes(n.slice(2)), 'interlocuteur inconnu ' + n)
      else if (n.includes('.')) { const v = n.split(':')[0]!; existe(ou, VARS.has(v) || ['ministre.risque', 'ministre.competence_min', 'pm.risque'].includes(n), 'variable inconnue ' + n) }
      else existe(ou, faits.has(n) || actes.has(n) || D.has(n) || n in (m.etat ?? {}) || ['mois', 'jours', 'k', 'tension', 'crise', 'semaine'].includes(n), `nom jamais établi « ${n} » dans « ${t} »`)
    } }
    const change = (t?: string) => essai(ou, () => { for (const f of lireFaits(t ?? '')) if (f.humeur) existe(ou, q.includes(f.nom), 'humeur de personne : ' + f.nom); else if ('+-='.includes(f.op)) existe(ou, f.nom === 'tension' || f.nom in (m.etat ?? {}), 'grandeur inconnue ' + f.nom) })
    const reaction = (r: Reaction) => { lisible(r.si); change(r.e); effets(ou, r.g) }
    if (typeof m.poids === 'string') expr(ou, m.poids)
    for (const n in m.nombres) lisible(m.nombres[n]); for (const d of m.deroules) { lisible(d.si); change(d.e) }
    for (const x of q) { const A = m.acteurs[x]!; lisible(A.h); for (const f of A.touche ?? []) existe(ou, faits.has(f) || actes.has(f), `${x} : fait jamais établi « ${f} »`) }
    for (const a of m.actions) {
      const la = `${ou}, ${a.id}`; lisible(a.si); lisible(a.p); change(a.de); essai(la, () => { lireDelai(a.d ?? '0') }); for (const r of [...R(a.oui), ...R(a.non)]) reaction(r)
      if (a.qui) existe(la, q.includes(a.qui), 'interlocuteur inconnu ' + a.qui); for (const f of a.ferme ?? []) existe(la, actes.has(f), 'ferme une action inconnue ' + f); for (const f of a.encore ?? []) existe(la, faits.has(f), 'fait jamais établi ' + f)
      if (a.p !== undefined) existe(la, a.non, 'peut échouer sans texte d’échec')
    }
    for (const x of m.alertes) { lisible(x.si); if (x.j) essai(ou, () => { lireDelai(x.j!) }); reaction(x) }
    for (const p of m.point) lisible(p.si)
    for (const n of m.notes) { lisible(n.si); existe(ou, ids.has(n.de), 'conseiller inconnu ' + n.de); if (n.v) existe(ou, actes.has(n.v), 'note vers une action inconnue ' + n.v) }
    for (const i of m.issues) { lisible(i.si); effets(ou, i.g); for (const s of i.suites ?? []) existe(ou, SITUATIONS.has(s.id), 'suite inconnue ' + s.id) }
    existe(ou, m.issues.some(i => i.type === 'reussite') && m.issues.some(i => i.type === 'echec') && m.issues.length >= 4, 'il faut quatre fins au moins, dont une réussite et un échec')
    existe(ou, /^terme$/.test(m.issues.at(-1)!.si ?? 'terme'), 'la dernière fin doit être « terme » seule'); existe(ou, m.notes.length >= 4 && new Set(m.notes.map(n => n.de)).size >= 2, 'notes du cabinet insuffisantes')
    existe(ou, m.reel?.length && m.sources.length, 'aucune source'); existe(ou, THEMES.includes(m.theme), 'thème inconnu ' + m.theme); existe(ou, scenes.has(m.scene), 'scène inconnue ' + m.scene)
    for (const l of [m.effets, m.semaine]) effets(ou, l)
    if (m.ou) existe(ou, C.lieux.some(l => l.t.includes(m.ou!)), 'aucun lieu pour ' + m.ou)
    if (m.pays) existe(ou, C.pays.some(p => m.pays!.split('|').some(t => p.t.includes(t) || p.id === t)), 'aucun pays pour ' + m.pays)
    if (F.length > 80) break
    // Tous les textes et toutes les formules, dans plusieurs états, pour les deux genres.
    for (const g of [5, 6]) for (const d of m.deroules) essai(ou, () => {
      const e = etatNeuf(g); e.situations = []
      const s = creer(e, m.id, { k: 1 + (g % 2) * 2, deroule: d.id }), x = motsSituation(e, s)
      const tous = [m.titre, m.enjeu, ...m.une, ...m.contexte, ...m.reel, ...m.deroules.map(y => y.t), ...Object.values(m.acteurs).flatMap(A => [A.nom, A.veut, A.refuse]), ...m.actions.flatMap(a => [a.nom, a.sinon, a.risque, ...[...R(a.oui), ...R(a.non)].flatMap(r => [r.t, r.une, r.secret, r.promet?.t, r.promet?.a])]), ...m.alertes.flatMap(r => [r.t, r.une]), ...m.point.map(p => p.t), ...m.notes.map(n => n.t), ...m.issues.flatMap(i => [i.nom, i.t, i.lecon, i.une])]
      for (const t of tous) if (t) { const r = rediger(e, t, x); if (/[{}|<>[\]]|undefined|NaN/.test(r)) throw new Error('gabarit mal rendu : ' + r) }
      for (const a of m.actions) if (!Number.isFinite(probabilite(e, s, a))) throw new Error('chance impossible : ' + a.id)
      for (const i of m.issues) valeur(e, s, i.si ?? 'terme'); noteCabinet(e, s); pointDe(e, s)
    })
  }
  for (const i of C.initiatives.initiatives) { effets('initiative ' + i.id, i.effets); if (i.si) expr('initiative ' + i.id, i.si) }
  for (const r of C.reformes.reformes) for (const o of r.orientations) { effets(`réforme ${r.id}/${o.id}`, o.durable); for (const c in o.cat) existe(r.id, CATEGORIES.includes(c), 'catégorie ' + c); for (const g in o.groupes) existe(r.id, GROUPES.includes(g), 'groupe ' + g) }
  for (const d of C.demandes) { existe('demande ' + d.id, d.de.every(g => GROUPES.includes(g)), 'groupe'); for (const g in d.valeur) existe('demande ' + d.id, GROUPES.includes(g), 'groupe ' + g); for (const c in d.cat) existe('demande ' + d.id, CATEGORIES.includes(c), 'catégorie ' + c); effets('demande ' + d.id, d.plus) }
  const e = etatNeuf(7), l = [...LIEUX.values()][3]!, ml = { mots: { lieu: l.nom, 'lieu.nom': l.nom, 'lieu.a': l.a, 'lieu.de': l.de, pop: 31, ecart: 3, taux: '4,1', inflation: '2,1', chomage: '8,2', croissance: '0,4', deficit: '5,4', date: 'x', semaines: 12, voix: 290, sieges: 200, pire: 'cadres', meilleure: 'retraités' } }
  for (const c of C.courriers) { for (const g in c.effets) effets('courrier ' + c.id, c.effets[g]); for (const t of [c.de, c.texte, ...Object.values(c.gestes)]) if (t) essai('courrier ' + c.id, () => { rediger(e, t, ml) }); for (const g in c.gestes) existe('courrier ' + c.id, g === 'ranger' || c.effets[g], 'geste sans effet ' + g) }
  for (const u of C.presse.unes) { if (u.si) expr('une', u.si); existe('une', scenes.has(u.scene), 'scène inconnue ' + u.scene); for (const t of [...u.titres, u.chapo]) essai('une ' + t.slice(0, 30), () => { rediger(e, t, ml) }) }
  for (const t of [...C.presse.breves, ...Object.values(C.presse.reseau).flat(), ...Object.values(C.presse.sondage).flat(), ...Object.values(C.recit.fin).flatMap(f => [f.titre, ...f.ouverture]), ...Object.values(C.recit.duree).flat(), ...Object.values(C.recit.causes), ...Object.values(C.recit.bilan).flatMap(x => Object.values(x)).flat(), ...C.crise.ouvertures, ...C.crise.clotures.bonne, ...C.crise.clotures.mauvaise]) essai('texte « ' + t.slice(0, 40) + ' »', () => { const r = rediger(e, t, ml); if (/[{}|]|undefined/.test(r)) throw new Error('mal rendu : ' + r) })
  for (const k of ['parcours', 'partis', 'forces', 'faiblesses'] as const) for (const x of C.creation[k]) effets('création ' + x.id, x.effets)
  for (const v of VARS.values()) if (v.forme === 'nombre') essai('registre ' + v.id, () => { ecrire(base, v.id, lire(base, v.id)); if (v.valeur < v.min || v.valeur > v.max) throw new Error('valeur de départ hors bornes') })
  return F
}
if (process.argv[1]?.endsWith('verifier.ts')) { const F = verifier(); if (F.length) { console.error(F.slice(0, 60).join('\n') + `\n${F.length} fautes.`); process.exit(1) } console.log(`Contenu vérifié : ${C.situations.length} dossiers, ${C.situations.reduce((s, m) => s + m.actions.length, 0)} actions propres, ${C.courriers.length} courriers, aucune faute.`) }
