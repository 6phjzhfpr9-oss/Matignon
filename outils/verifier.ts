// Contrôle du contenu : chaque effet, expression, renvoi et mot de gabarit doit être valide. Une faute arrête la construction.
import { C, AXES, CATEGORIES, GROUPES, LIEUX, SITUATIONS, THEMES, VARS, VERBES, OFFRES } from '../moteur/contenu.ts'
import type { NiveauId } from '../moteur/contenu.ts'
import { lireEffet, evaluer } from '../moteur/effets.ts'
import { ecrire, entites, lire } from '../moteur/etat.ts'
import type { Etat } from '../moteur/etat.ts'
import { nouvellePartie } from '../moteur/partie.ts'
import { creer, modele, motsSituation, SOURCES_CONNUES } from '../moteur/situations.ts'
import { ciblesPour, offresPour, phraseGeste, verbesPour } from '../moteur/leviers.ts'
import { rediger } from '../moteur/texte.ts'

export function etatNeuf(graine = 5, niveau: NiveauId = 'complet'): Etat {
  const pris = new Set<string>(), ministres: Record<string, string> = {}
  for (const p of [...C.postes].sort((a, b) => C.ministrables.filter(m => m.postes.includes(a.id)).length - C.ministrables.filter(m => m.postes.includes(b.id)).length)) { const m = C.ministrables.find(m => m.postes.includes(p.id) && !pris.has(m.id)); if (!m) throw new Error('Aucun candidat libre pour ' + p.id); ministres[p.id] = m.id; pris.add(m.id) }
  return nouvellePartie({ graine, niveau, ministres, pm: { prenom: 'Camille', nom: 'Aubrey', genre: graine % 2 ? 'f' : 'm', parcours: 'mairie', parti: 'humanistes', forces: ['negociation', 'terrain'], faiblesse: 'orgueil' } })
}
export function verifier(): string[] {
  const F: string[] = [], base = etatNeuf(), essai = (ou: string, f: () => void) => { try { f() } catch (x) { F.push(`${ou} : ${(x as Error).message}`) } }
  const locaux = { 'ministre.risque': 1, 'ministre.competence_min': 50, 'pm.risque': 1 }
  const expr = (ou: string, t: string) => essai(ou, () => { const x = evaluer(base, t, { famille: 'x', locaux }); if (!Number.isFinite(x)) throw new Error('valeur non finie dans ' + t) })
  const effets = (ou: string, l: readonly string[] | undefined) => { for (const t of l ?? []) essai(ou, () => {
    const u = t.replace(/\{theme\}/g, THEMES[0]!).replace(/\{pays\}/g, C.pays[0]!.id).replace(/\{groupe\}/g, GROUPES[0]!)
    if (u.includes('{')) throw new Error('cible inconnue dans ' + t)
    const f = lireEffet(u), [v, ent] = f.variable.split(':') as [string, string?]
    if (!f.variable.startsWith('op.cat.')) { const d = VARS.get(v); if (!d || d.forme === 'liste') throw new Error('variable inconnue ' + f.variable); if (ent && !entites(d.forme).includes(ent)) throw new Error('entité inconnue ' + f.variable) }
    else if (!CATEGORIES.includes(f.variable.slice(7))) throw new Error('catégorie inconnue ' + f.variable)
    evaluer(base, f.expr, { famille: 'x', locaux }); if (f.si) evaluer(base, f.si, { famille: 'x', locaux })
  }) }
  const existe = (ou: string, ok: unknown, quoi: string) => { if (!ok) F.push(`${ou} : ${quoi}`) }
  const axes = (ou: string, v: object | undefined) => { for (const a in v) existe(ou, (AXES as string[]).includes(a), 'axe inconnu ' + a) }
  const scenes = new Set(['raffinerie', 'cortege', 'hopital', 'palais', 'hemicycle', 'sommet', 'inondation', 'crise', 'marche', 'usine'])
  for (const m of C.situations) {
    const ou = 'situation ' + m.id
    expr(ou, m.poids); for (const n in m.nombres) expr(ou, String(m.nombres[n]))
    existe(ou, THEMES.includes(m.theme), 'thème inconnu ' + m.theme); existe(ou, scenes.has(m.scene), 'scène inconnue ' + m.scene)
    for (const l of [m.effets, m.semaine, m.regle, m.pourrit, m.eteint, ...(m.complications ?? []).map(c => c.effets)]) effets(ou, l)
    axes(ou, m.besoins); for (const c of m.causes) { axes(ou, c.besoins); if (c.si) expr(ou, c.si) } for (const c of m.complications ?? []) axes(ou, c.besoins)
    for (const s of m.suites ?? []) existe(ou, SITUATIONS.has(s.id), 'suite inconnue ' + s.id)
    for (const a in m.acteurs) existe(ou, C.leviers.acteurs[a], 'acteur inconnu ' + a)
    for (const d of m.de) existe(ou, SOURCES_CONNUES.includes(d), 'source inconnue ' + d)
    if (m.ou) existe(ou, C.lieux.some(l => l.t.includes(m.ou!)), 'aucun lieu pour ' + m.ou)
    if (m.pays) existe(ou, C.pays.some(p => p.t.includes(m.pays!)), 'aucun pays pour ' + m.pays)
    existe(ou, C.retours.issues, 'issues')
    // Tous les textes, dans plusieurs états, pour les deux genres.
    for (const g of [5, 6]) essai(ou, () => {
      const e = etatNeuf(g); e.situations = []
      for (const c of m.causes) for (const k of [1, 3]) {
        const s = creer(e, m.id, { k, cause: c.id }), x = motsSituation(e, s)
        const tous = [m.titre, ...(m.titres ?? []), ...m.note.flat(), ...m.presse.debut, ...m.presse.pire, ...m.presse.fin, ...(m.complications ?? []).map(c => c.texte), ...Object.values(C.retours.issues).flat(), ...C.crise.depeches.map(d => d.texte)]
        for (const t of tous) if (t) { const r = rediger(e, t, x); if (/[{}|<>[\]]|undefined|NaN/.test(r)) throw new Error('gabarit mal rendu : ' + r) }
        const V = verbesPour(e, s); if (V.length < 9) throw new Error('trop peu de gestes possibles : ' + V.length)
        for (const v of V) for (const cible of v.cibles ? ciblesPour(s, v) : [undefined]) { const o = offresPour(e, s, v, cible); for (const offre of o.length ? o.map(o => o.id) : [undefined]) phraseGeste(e, s, { verbe: v.id, cible, offre, ton: 'franc' }) }
        e.situations = []
      }
    })
  }
  for (const v of C.leviers.verbes) { effets('levier ' + v.id, v.effets); axes('levier ' + v.id, v.apport); for (const c of v.cibles ?? []) existe('levier ' + v.id, C.leviers.acteurs[c], 'cible inconnue ' + c) }
  for (const o of C.leviers.offres) axes('offre ' + o.id, o.apport)
  for (const t of C.leviers.tons) { effets('ton ' + t.id, t.effets); axes('ton ' + t.id, t.apport) }
  for (const a of AXES) { existe('axe ' + a, C.retours.manques[a]?.length, 'aucun texte de manque'); existe('axe ' + a, C.axes_action[a]?.avis.length, 'aucun avis') }
  for (const i of C.initiatives.initiatives) { effets('initiative ' + i.id, i.effets); if (i.si) expr('initiative ' + i.id, i.si) }
  for (const r of C.reformes.reformes) for (const o of r.orientations) { effets(`réforme ${r.id}/${o.id}`, o.durable); for (const c in o.cat) existe(r.id, CATEGORIES.includes(c), 'catégorie ' + c); for (const g in o.groupes) existe(r.id, GROUPES.includes(g), 'groupe ' + g) }
  for (const d of C.demandes) { existe('demande ' + d.id, d.de.every(g => GROUPES.includes(g)), 'groupe'); for (const g in d.valeur) existe('demande ' + d.id, GROUPES.includes(g), 'groupe ' + g); for (const c in d.cat) existe('demande ' + d.id, CATEGORIES.includes(c), 'catégorie ' + c); effets('demande ' + d.id, d.plus) }
  for (const d of C.crise.depeches) effets('dépêche ' + d.h, d.effets)
  const e = etatNeuf(7), l = [...LIEUX.values()][3]!, ml = { mots: { lieu: l.nom, 'lieu.nom': l.nom, 'lieu.a': l.a, 'lieu.de': l.de, pop: 31, ecart: 3, taux: '4,1', inflation: '2,1', chomage: '8,2', croissance: '0,4', deficit: '5,4', date: 'x', semaines: 12, voix: 290, sieges: 200, pire: 'cadres', meilleure: 'retraités' } }
  for (const c of C.courriers) { for (const g in c.effets) effets('courrier ' + c.id, c.effets[g]); for (const t of [c.de, c.texte, ...Object.values(c.gestes)]) if (t) essai('courrier ' + c.id, () => { rediger(e, t, ml) }); for (const g in c.gestes) existe('courrier ' + c.id, g === 'ranger' || c.effets[g], 'geste sans effet ' + g) }
  for (const u of C.presse.unes) { if (u.si) expr('une', u.si); existe('une', scenes.has(u.scene), 'scène inconnue ' + u.scene); for (const t of [...u.titres, u.chapo]) essai('une ' + t.slice(0, 30), () => { rediger(e, t, ml) }) }
  for (const t of [...C.presse.breves, ...Object.values(C.presse.reseau).flat(), ...Object.values(C.presse.sondage).flat(), ...Object.values(C.recit.fin).flatMap(f => [f.titre, ...f.ouverture]), ...Object.values(C.recit.duree).flat(), ...Object.values(C.recit.causes), ...Object.values(C.recit.bilan).flatMap(x => Object.values(x)).flat(), ...C.crise.ouvertures, ...C.crise.clotures.bonne, ...C.crise.clotures.mauvaise]) essai('texte « ' + t.slice(0, 40) + ' »', () => { const r = rediger(e, t, ml); if (/[{}|]|undefined/.test(r)) throw new Error('mal rendu : ' + r) })
  for (const k of ['parcours', 'partis', 'forces', 'faiblesses'] as const) for (const x of C.creation[k]) effets('création ' + x.id, x.effets)
  for (const v of VARS.values()) if (v.forme === 'nombre') essai('registre ' + v.id, () => { ecrire(base, v.id, lire(base, v.id)); if (v.valeur < v.min || v.valeur > v.max) throw new Error('valeur de départ hors bornes') })
  void VERBES; void OFFRES; void modele
  return F
}
if (process.argv[1]?.endsWith('verifier.ts')) { const F = verifier(); if (F.length) { console.error(F.slice(0, 60).join('\n') + `\n${F.length} fautes.`); process.exit(1) } console.log(`Contenu vérifié : ${C.situations.length} situations, ${C.leviers.verbes.length} leviers, ${C.courriers.length} courriers, aucune faute.`) }
