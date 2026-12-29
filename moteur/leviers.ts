// Un geste sur un dossier : verbe + cible + offre + ton. On compare ce qu'il apporte à ce qu'il fallait.
import { chance, gauss } from './alea.ts'
import { AXES, C, OFFRES, TONS, VERBES } from './contenu.ts'
import type { Axe, Offre, Vecteur, Verbe } from './contenu.ts'
import { ajouter, borne, bouger, lire, reglage, sommeAxes } from './etat.ts'
import { sertObjectif, tousFaits } from './objectifs.ts'
import type { Classe, Etat, Geste, Situation } from './etat.ts'
import { appliquer } from './effets.ts'
import { ampleur, causeDe, conseiller, finir, modele, motsSituation, noter, participe, REGLE, plusFort, reste, reveler, subst, titreDePresse } from './situations.ts'
import { a, de, dire, maj, rediger, typo } from './texte.ts'

export interface GesteDemande { verbe: string; cible?: string; offre?: string; ton: string }
export interface Retour { titre: string; paras: string[]; classe?: Classe; alerte?: boolean }

const vecteurCible = (e: Etat, s: Situation, type: string): string => rediger(e, C.leviers.acteurs[type]!.le, motsSituation(e, s))
export const nomCible = vecteurCible

export function verbesPour(e: Etat, s: Situation): Verbe[] {
  const m = modele(s), acteurs = Object.keys(m.acteurs), ouverts = reglage(e).verbes
  return C.leviers.verbes.filter(v => {
    if (ouverts && !ouverts.includes(v.id)) return false
    if (v.pays && !s.pays) return false
    if (v.exige && acteurs.length < v.exige) return false
    if (v.domaines && !v.domaines.includes(m.famille) && !v.domaines.includes(m.theme)) return false
    if (v.cibles && !v.cibles.some(c => acteurs.includes(c))) return false
    if ((v.id === 'loi' || v.id === 'cellule') && s.crise) return false
    return true
  })
}
export const ciblesPour = (s: Situation, v: Verbe): string[] => (v.cibles ? Object.keys(modele(s).acteurs).filter(c => v.cibles!.includes(c)) : [])
export const offresPour = (e: Etat, s: Situation, v: Verbe, cible?: string): Offre[] => (v.offre ? C.leviers.offres.filter(o => (reglage(e).offres?.includes(o.id) ?? true) && (!o.si_mesure || modele(s).mesure) && !(cible && o.pas?.includes(cible)) && (!o.seulement || (!!cible && o.seulement.includes(cible)))) : [])
export const coutGeste = (e: Etat, s: Situation, g: GesteDemande): number => (s.crise && e.crise ? (g.verbe === 'deleguer' ? 0 : Math.max(1, Math.round(VERBES.get(g.verbe)!.cout))) : VERBES.get(g.verbe)!.cout)
export function argentGeste(s: Situation, g: GesteDemande): number {
  const u = (VERBES.get(g.verbe)!.argent ?? 0) + (g.offre ? OFFRES.get(g.offre)!.argent ?? 0 : 0)
  return u * modele(s).prix * s.k
}
// Pourquoi un geste n'est plus possible. Dans une crise, un ordre donné ne se redonne pas ; dans un dossier, trois gestes par semaine suffisent.
export const GESTES_MAX = 3
export const gestesFaits = (e: Etat, s: Situation): Geste[] => (s.crise && e.crise ? s.gestes : s.gestes.filter(g => g.semaine === e.semaine))
export function refusGeste(e: Etat, s: Situation, g: Pick<GesteDemande, 'verbe' | 'cible' | 'offre'>): string | null {
  const crise = s.crise && !!e.crise, faits = gestesFaits(e, s)
  if (faits.some(x => x.verbe === g.verbe && x.cible === g.cible)) return crise ? 'Déjà fait pendant cette crise.' : 'Déjà fait cette semaine. Attendez la réponse.'
  if (!crise && faits.length >= GESTES_MAX) return 'Vous avez fait trois gestes sur ce dossier. Il faut maintenant attendre les réponses.'
  if (crise && argentGeste(s, g as GesteDemande) > e.crise!.enveloppe.reste + 1e-9) return "L'enveloppe d'urgence ne suffit plus."
  return null
}
// Ce que le cabinet attend d'un geste, sans le hasard. Montré aux niveaux doux et moyen.
export function prevoir(e: Etat, s: Situation, g: GesteDemande): Classe {
  const n = s.gestes.filter(x => x.verbe === g.verbe).length, net = portee(s, apportGeste(e, s, g)).net
  return classer(net > 0 ? net * [1, .72, .45, .3][Math.min(3, n)]! : net)
}
// Les gestes conseillés pour un objectif : utiles, possibles, et qui n'aggravent rien. Montrés au niveau doux.
export function facons(e: Etat, s: Situation, axe: Axe): GesteDemande[] {
  const l: { g: GesteDemande; x: number }[] = []
  for (const v of verbesPour(e, s)) {
    if (sertObjectif(v.id, axe) < .3 || v.risque || v.id === 'ceder') continue
    const cible = ciblesPour(s, v).find(c => !refusGeste(e, s, { verbe: v.id, cible: c }))
    if (v.cibles && !cible) continue
    const g: GesteDemande = { verbe: v.id, ton: 'cordial', ...(cible ? { cible } : {}), ...(v.offre ? { offre: 'rien' } : {}) }
    if (refusGeste(e, s, g) || coutGeste(e, s, g) > (e.crise ? e.crise.temps : lire(e, 'pm.temps')) + 1e-9) continue
    const p = portee(s, apportGeste(e, s, g)); if (p.net > .03) l.push({ g, x: (p.utile[axe] ?? 0) + p.net })
  }
  return l.sort((a, b) => b.x - a.x).slice(0, 3).map(x => x.g)
}
export function phraseGeste(e: Etat, s: Situation, g: GesteDemande): string {
  const v = VERBES.get(g.verbe)!, ctx = motsSituation(e, s), c = g.cible ? vecteurCible(e, s, g.cible) : ''
  const p = rediger(e, v.phrase, { ...ctx, mots: { ...ctx.mots, cible: c, 'cible.a': a(c), 'cible.de': de(c) } })
  return p + (g.offre && v.offre ? typo(OFFRES.get(g.offre)!.phrase) : '') + '.'
}

// Ce que vaut chaque axe entre vos mains, selon votre réputation, votre fatigue, l'état de l'administration.
export function talent(e: Etat, axe: Axe, s?: Situation): number {
  const r = (t: string) => e.v['pm.reputation:' + t]!, f = (x: string) => e.pm.forces.includes(x)
  switch (axe) {
    case 'dialogue': return .68 + r('ecoute') / 190 + (f('negociation') ? .16 : 0) + lire(e, 'so.syndicats.controle') / 900
    case 'autorite': return .68 + r('fermete') / 190 + (f('autorite') ? .16 : 0) + (lire(e, 'so.ordre') - 55) / 350
    case 'verite': return .62 + r('probite') / 280 + lire(e, 'me.credibilite') / 240 + (f('franchise') ? .15 : 0)
    case 'presence': return 1.12 + r('ecoute') / 500 + (f('terrain') ? .18 : 0) - lire(e, 'me.exposition') / 170
    case 'expertise': return .66 + r('competence') / 280 + lire(e, 'ex.administration') / 260 + (f('technique') ? .16 : 0)
    case 'regle': return .72 + lire(e, 'ex.administration') / 200 + (f('technique') ? .1 : 0)
    case 'diplomatie': return .74 + e.v['pm.reseau:europe']! / 260 + (s?.pays ? e.v['in.pays.relation:' + s.pays]! / 400 : lire(e, 'in.ue.credit') / 400) + (f('diplomatie') ? .2 : 0) + r('audace') / 900
    case 'argent': return 1.05 - Math.min(.3, lire(e, 'bu.promesses') / 60) - Math.max(0, lire(e, 'bu.gels') - 6) * .02
    case 'temps': return .9
  }
}

export function apportGeste(e: Etat, s: Situation, g: GesteDemande): Vecteur {
  const v = VERBES.get(g.verbe)!, t: Vecteur = ajouter({}, v.apport)
  if (g.cible) { const w = .45 + .55 * (modele(s).acteurs[g.cible] ?? .3); for (const x of ['dialogue', 'argent', 'diplomatie'] as Axe[]) if (t[x]! > 0) t[x]! *= w }
  if (g.offre && v.offre) { const o = OFFRES.get(g.offre)!; ajouter(t, o.apport, o.probite ? .5 + e.v['pm.reputation:probite']! / 100 : 1) }
  if (!v.delegue) ajouter(t, TONS.get(g.ton)!.apport)
  let f = 1
  if (v.delegue) {
    const poste = s.poste && !modele(s).cible_ministre ? s.poste : C.themes[modele(s).theme]!.poste
    const charge = e.situations.filter(x => x !== s && x.gestes.some(y => y.verbe === 'deleguer' && y.semaine === e.semaine) && C.themes[modele(x).theme]!.poste === poste).length
    f = (e.v['ex.min.competence:' + poste]! / 62) * (.62 + e.v['ex.min.loyaute:' + poste]! / 160) * (charge ? .5 : 1)
    if (modele(s).cible_ministre || modele(s).gaffe) f *= .2
  } else f = 1 - Math.max(0, lire(e, 'pm.fatigue') - 45) / 130
  for (const x in t) t[x as Axe]! *= t[x as Axe]! > 0 ? f * (v.delegue ? 1 : talent(e, x as Axe, s)) : 1
  return t
}
// Part du problème réglée par ce geste, de −1 à +1.
export function portee(s: Situation, ap: Vecteur): { net: number; utile: Vecteur } {
  const r = reste(s), total = Math.max(.8, sommeAxes(s.besoins) * ampleur(s.k)), utile: Vecteur = {}
  let gain = 0, tort = 0
  for (const x of AXES) {
    const A = ap[x] ?? 0, b = s.besoins[x] ?? 0
    if (A > 0 && b > 0) { utile[x] = Math.min(A, r[x]!); gain += utile[x]! }
    else if (A > 0 && b < 0) tort += A * -b
    else if (A < 0 && b > 0) tort += -A * b * .8
  }
  return { net: (gain - tort * .85) / total, utile }
}
export const classer = (net: number): Classe => (net >= .38 ? 'percee' : net >= .16 ? 'avance' : net >= .035 ? 'statu' : net >= -.14 ? 'recul' : 'rupture')

export function agirSituation(e: Etat, s: Situation, g: GesteDemande): Retour {
  const v = VERBES.get(g.verbe)!, m = modele(s), o = g.offre ? OFFRES.get(g.offre) : undefined, t = TONS.get(g.ton)!
  const ctx = motsSituation(e, s), c = { famille: m.famille, k: s.k, tension: s.tension, subst: subst(s) }
  const ap = apportGeste(e, s, g), { net: brut, utile } = portee(s, ap)
  const dejaFait = s.gestes.filter(x => x.verbe === g.verbe).length
  const lasses = (e.usages[g.verbe] ?? []).filter(w => w > e.semaine - 5).length
  let net = brut * (brut > 0 ? [1, .72, .45, .3][Math.min(3, dejaFait)]! * (lasses > 4 && !v.delegue ? .82 : 1) : 1) + gauss(e) * .055
  if (s.no === e.crise?.no) net += .02
  const classe = classer(net)
  const avantTitre = s.titre, phrase = phraseGeste(e, s, g)
  // Ce qui est acquis reste acquis.
  if (net > 0) for (const x in utile) s.faits[x as Axe] = (s.faits[x as Axe] ?? 0) + utile[x as Axe]! * borne(net / Math.max(.02, brut), 0, 1.15)
  s.avance = borne(s.avance + net * 104, 0, 130)
  if (net > 0 && tousFaits(e, s)) s.avance = Math.max(s.avance, REGLE)
  s.tension = borne(s.tension - net * 52 + (classe === 'rupture' ? 9 : 0), 0, 110)
  s.temps += coutGeste(e, s, g)
  s.gestes.push({ verbe: g.verbe, cible: g.cible, offre: g.offre, ton: g.ton, semaine: e.semaine, classe })
  ;(e.usages[g.verbe] ??= []).push(e.semaine)

  // Conséquences propres aux leviers, quel que soit le dossier.
  appliquer(e, v.effets, c)
  if (!v.delegue) appliquer(e, t.effets, c)
  const r = { percee: 1, avance: .45, statu: 0, recul: -.5, rupture: -1 }[classe]
  appliquer(e, r >= 0 ? ['op.pop +.28*k*r', 'ex.capital +.7*r', 'pm.reputation:competence +.5*r'] : ['op.pop +.32*k*r', 'ex.capital +1.1*r', 'op.colere -.7*r'], { ...c, r })
  if (v.parole) { appliquer(e, ['me.credibilite +.6*r', 'op.pop +.35*r'], { ...c, r }); if (r > 0) appliquer(e, ['op.ralliement +.5*r'], { ...c, r: r * (s.crise ? 3 : 1) }) }
  const cout = argentGeste(s, g)
  if (cout > 0) { s.argent = Math.round((s.argent + cout) * 1000) / 1000; if (s.crise && e.crise) e.crise.enveloppe.reste = Math.max(0, e.crise.enveloppe.reste - cout); bouger(e, 'bu.ponctuel', cout); if (cout > 1) bouger(e, 'ec.confiance_marches', -cout * .5) }
  const poste = C.themes[m.theme]!.poste
  if (v.delegue) { bouger(e, 'ex.min.loyaute:' + poste, .8 + r); bouger(e, 'ex.min.ambition:' + poste, .3) }
  if (m.famille === 'social' || m.famille === 'territoires') {
    if (['recevoir', 'reunir'].includes(v.id) && (g.cible === 'syndicat' || !g.cible)) bouger(e, 'so.syndicats.relation', 1 + r * 1.5)
    if (g.cible === 'direction' || g.cible === 'patronat') bouger(e, 'so.patronat', v.famille === 'Contraindre' ? -3 : 1)
  }
  if (g.cible === 'chef_etranger' && s.pays) bouger(e, 'in.pays.relation:' + s.pays, r * 3)
  if (g.cible === 'president') bouger(e, 'ex.president', 1 + r * 2)
  if (g.cible === 'elus' || g.cible === 'prefet') bouger(e, 'pm.reseau:elus', .8 + r)
  if (v.precedent) { noter(e, { type: 'cession', titre: s.titre, texte: phrase, poids: 1, famille: m.famille, modele: s.id, lieu: s.lieu, geste: 'donné raison à la partie adverse', issue: 'une concession' }); if (o?.id !== 'rien') bouger(e, 'ex.administration', -.3) }
  if (o?.promesse) promettre(e, s, g, o.promesse)
  if (v.secret || o?.secret) e.secrets.push({ id: ++e.compteur, texte: typo(`${phrase} C'était en marge du dossier « ${s.titre} ».`), presse: typo(`Sur le dossier « ${s.titre} », Matignon a ${participe(v.id)}${g.offre === 'silence' ? ' et promis de se taire en échange' : g.offre === 'contrat' ? ', un contrat dans la balance' : ''}, sans le dire.`), semaine: e.semaine, gravite: v.risque === 'manoeuvre' ? 1.3 : .8, etat: 'cache' })

  const paras = [phrase]
  const ton3 = r > 0 ? 'bon' : r === 0 ? 'neutre' : 'mauvais'
  const tv = C.retours.verbes[v.id], voix = g.cible ? C.leviers.acteurs[g.cible]!.voix : 'administration'
  const mots = { ...ctx, mots: { ...ctx.mots, audience: Math.round(6 + lire(e, 'me.agenda:' + m.theme) / 8 + (s.crise ? 6 : 0) + 3 * (1 - lire(e, 'me.exposition') / 100)) } }
  if (tv) paras.push(dire(e, tv[ton3], mots))
  if (!tv || (g.cible && !v.delegue)) paras.push(dire(e, C.retours.resultats[classe]![voix] ?? C.retours.resultats[classe]!.administration!, mots))
  // Risques
  if (v.risque === 'bavure' && chance(e, (r < 0 ? .5 : .12) * (1.5 - lire(e, 'so.ordre') / 100))) {
    appliquer(e, ['op.colere +4', 'op.pop -1.2', 'so.ordre -4', 'op.injustice +2'], c)
    noter(e, { type: 'bavure', titre: 'Un blessé grave lors de l’évacuation', texte: s.titre, poids: 5, famille: 'securite', lieu: s.lieu })
    paras.push(typo("Un homme de vingt-six ans est entre la vie et la mort. Son prénom circule déjà."))
    if (chance(e, .4)) e.prevues.push({ id: chance(e, .5) ? 'emeutes' : 'jeunesse', semaine: e.semaine + 1, k: 2 })
  }
  if (v.risque === 'mensonge' && (s.besoins.verite ?? 0) > .45) {
    e.secrets.push({ id: ++e.compteur, texte: typo(`Le démenti de Matignon sur « ${s.titre} » était faux.`), semaine: e.semaine, gravite: 2.4, etat: 'cache' })
    noter(e, { type: 'mensonge', titre: s.titre, texte: phrase, poids: 1, famille: m.famille, modele: s.id, geste: 'démenti' })
  }
  if (!s.complVue && s.compl >= 0 && (v.id === 'mission' || v.id === 'deplacer' || (v.famille === 'Parler' && chance(e, .4)))) { reveler(e, s); paras.push(s.suivi.at(-1)!.texte) }
  // Excès
  const E = C.retours.exces
  if (dejaFait >= 1 && !v.delegue) paras.push(rediger(e, E.repetition![dejaFait === 1 ? 1 : 0]!, { mots: { n: dejaFait + 1 } }))
  else if (lire(e, 'me.exposition') > 60 && v.famille === 'Montrer') paras.push(dire(e, E.exposition!, ctx))
  else if (lire(e, 'pm.fatigue') > 68 && !v.delegue && chance(e, .5)) paras.push(dire(e, E.fatigue!, ctx))
  else if (v.precedent) paras.push(dire(e, E.precedent!, ctx))
  // Indice : ce qui manque encore
  const manque = plusFort(reste(s))
  const cle = manque && s.avance < 72 ? manque : 'complet'
  if (s.avance < REGLE && (s.indice !== cle || (cle !== 'complet' && chance(e, .3)))) paras.push(dire(e, C.retours.manques[cle]!, ctx))
  s.indice = cle
  s.suivi.push({ semaine: e.semaine, texte: paras.slice(0, 2).join(' ') })
  if (classe === 'percee' || classe === 'rupture') titreDePresse(e, dire(e, classe === 'percee' ? m.presse.fin : m.presse.pire, ctx), paras[1]!, m.scene, 2 + s.k * 1.5, s.lieu, s.no)
  if (v.annonce) e.differes.push({ semaine: e.semaine + 14, effet: 'me.credibilite - 1.5', famille: 'parole', k: 1, q: 1, r: 1 })
  conseiller(e, s)
  if (s.avance >= REGLE) { finir(e, s, 'reglee'); paras.push(e.faits.at(-1)!.texte) }
  else if (s.tension >= 100) { finir(e, s, 'degenere'); paras.push(e.faits.at(-1)!.texte) }
  return { titre: avantTitre, paras, classe }
}

function promettre(e: Etat, s: Situation, g: GesteDemande, force: number): void {
  const qui = g.cible ? vecteurCible(e, s, g.cible) : 'toutes les parties', cause = causeDe(s).texte
  const cout = Math.round(modele(s).prix * s.k * 1.3 * force * 100) / 100
  e.promesses.push({ id: ++e.compteur, texte: rediger(e, `${maj(g.offre === 'ecrit' ? 'engagement écrit' : 'parole donnée')} sur ${cause}`, motsSituation(e, s)), a: qui, semaine: e.semaine, echeance: e.semaine + (g.offre === 'ecrit' ? 9 : 13), cout, etat: 'ouverte', situation: s.id, lieu: s.lieu })
  bouger(e, 'bu.promesses', cout)
}
