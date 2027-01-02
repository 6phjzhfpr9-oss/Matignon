// Un appel : on propose quelque chose, on demande quelque chose, sur un ton. En face, quelqu'un veut autre chose.
import { empreinte, gauss } from './alea.ts'
import { C, DEMANDES, DEPUTES, MINISTRABLES, PAYS, PERSONNES, POSTES, SITUATIONS } from './contenu.ts'
import type { Caractere } from './contenu.ts'
import { bouger, borne, lire } from './etat.ts'
import type { Etat } from './etat.ts'
import { appliquer } from './effets.ts'
import { a, de, dire, rediger, typo } from './texte.ts'
import { noter, titreDePresse } from './dossiers.ts'

export interface Interlocuteur { ref: string; nom: string; genre: 'm' | 'f'; age: number; role: string; caractere: Caractere; bio: string; sujets: string[]; relation: number; groupe?: string; ordre: number[] }
const CARACTERES: Caractere[] = ['sec', 'ironique', 'chaleureux', 'prudent', 'direct']
export function interlocuteur(e: Etat, ref: string): Interlocuteur {
  const [type, id] = ref.split(':') as [string, string], S = C.conversation.sujets
  const fait = (o: Omit<Interlocuteur, 'ref' | 'ordre'>): Interlocuteur => {
    const h = empreinte(ref + e.graine), ordre = [0, 1, 2].slice(0, o.sujets.length)
    for (let i = ordre.length - 1; i > 0; i--) { const j = (h >>> (i * 5)) % (i + 1); [ordre[i], ordre[j]] = [ordre[j]!, ordre[i]!] }
    return { ref, ordre, ...o }
  }
  if (type === 'dep') { const d = DEPUTES.get(id)!; return fait({ nom: d.nom, genre: d.genre, age: d.age, role: `${d.genre === 'f' ? 'Députée' : 'Député'}, ${C.groupes[d.groupe]!.nom}, ${d.dep}`, caractere: d.caractere, bio: d.bio, sujets: d.enjeux, relation: e.v['pa.dep.loyaute:' + id]! * 2 - 100, groupe: d.groupe }) }
  if (type === 'min') { const m = MINISTRABLES.get(e.ministres[id]!)!; return fait({ nom: m.nom, genre: m.genre, age: m.age, role: `${m.genre === 'f' ? 'La ministre' : 'Le ministre'} ${POSTES.get(id)!.ministre}`, caractere: CARACTERES[empreinte(m.nom) % 5]!, bio: m.bio, sujets: S.ministre!, relation: e.v['ex.min.loyaute:' + id]! * 2 - 100 }) }
  if (type === 'pays') { const p = PAYS.get(id)!; return fait({ nom: p.chef, genre: /^la /i.test(p.titre) ? 'f' : 'm', age: 48 + (empreinte(p.chef) % 20), role: p.titre.charAt(0).toUpperCase() + p.titre.slice(1), caractere: CARACTERES[empreinte(p.id) % 5]!, bio: '', sujets: p.t.includes('allie') ? S.pays_allie! : S.pays_autre!, relation: e.v['in.pays.relation:' + id]! }) }
  const p = PERSONNES.get(id)!
  const relation = type === 'chef' ? e.v['pa.gr.relation:' + id]! : type === 'syn' ? e.v['so.syndicats.relation:' + id]! : id === 'president' ? lire(e, 'ex.president') : id === 'patronat' ? lire(e, 'so.patronat') : id === 'maires' ? e.v['pm.reseau:elus']! * 1.6 - 50 : (lire(e, 'op.cat.agriculteurs') - 40) * 1.4
  return fait({ nom: p.nom, genre: p.genre, age: p.age, role: p.role, caractere: p.caractere, bio: p.bio, sujets: S[id]!, relation, groupe: type === 'chef' ? id : undefined })
}
export function demandesPour(ref: string): string[] {
  const t = ref.split(':')[0]
  if (t === 'dep') return ['vote', 'abstention', 'silence', 'relais', 'rien']
  if (t === 'chef') return ['abstention', 'vote', 'silence', 'rien']
  if (t === 'min') return ['silence', 'relais', 'rien']
  return ['silence', 'relais', 'rien']
}
// Autrui ne vote pas : pour un syndicat ou un pays, les mêmes demandes se lisent autrement.
export const nomDemande = (ref: string, id: string): { nom: string; phrase: string } => {
  const t = ref.split(':')[0]!
  if (t === 'chef' && id === 'vote') return { nom: 'le soutien de son groupe', phrase: 'et vous demandez le soutien de son groupe' }
  if (t === 'chef' && id === 'abstention') return { nom: 'la non-censure de son groupe', phrase: 'et vous demandez que son groupe ne vote pas la censure' }
  if (['syn', 'pays', 'pers'].includes(t) && id === 'relais') return { nom: 'un geste public', phrase: 'et vous demandez un geste public' }
  if (t === 'min' && id === 'relais') return { nom: 'de tenir la ligne', phrase: 'et vous demandez de tenir la ligne' }
  const d = C.conversation.demandes.find(x => x.id === id)!
  return { nom: d.nom, phrase: d.phrase }
}
export interface Appel { verbe: string; sujet: number; demande: string; ton: string }
export const phraseAppel = (e: Etat, ref: string, x: Appel): string => {
  const i = interlocuteur(e, ref), v = C.conversation.verbes.find(v => v.id === x.verbe)!
  return rediger(e, v.phrase, { mots: { sujet: i.sujets[x.sujet]! } }) + typo(', ' + nomDemande(ref, x.demande).phrase) + '.'
}
// Ce qu'un échange change à la relation.
function froisser(e: Etat, ref: string, n: number): void {
  const [type, id] = ref.split(':') as [string, string]
  if (type === 'dep') bouger(e, 'pa.dep.loyaute:' + id, n)
  else if (type === 'chef') bouger(e, 'pa.gr.relation:' + id, n * .7)
  else if (type === 'min') bouger(e, 'ex.min.loyaute:' + id, n * .8)
  else if (type === 'syn') { bouger(e, 'so.syndicats.relation:' + id, n * .8); if (n > 4) bouger(e, 'op.colere', -.5) }
  else if (type === 'pays') bouger(e, 'in.pays.relation:' + id, n * .8)
  else if (id === 'president') bouger(e, 'ex.president', n * .6)
  else if (id === 'patronat') bouger(e, 'so.patronat', n * .7)
  else if (id === 'maires') bouger(e, 'pm.reseau:elus', n * .5)
  else if (id === 'agriculteurs') bouger(e, 'op.cat.agriculteurs', n * .25)
}
export interface RetourAppel { decroche: string; replique: string; apres: string; issue: string }

// Rappeler ne sert que s'il y a du nouveau : un texte qui avance, une promesse tenue, un dossier clos, une visite, une motion, ou six mois.
export function signeContact(e: Etat, ref: string): string {
  const [type, id] = ref.split(':') as [string, string], l: (string | number)[] = []
  l.push(e.promesses.filter(p => p.ref === ref && p.etat !== 'ouverte').length, e.rancunes.filter(r => r.ref === ref && r.texte.startsWith('se souvient')).length)
  if (type === 'dep' || type === 'chef' || type === 'min' || id === 'president' || id === 'maires') l.push(e.motion ? 'm' + e.semaine : '', ...e.textes.filter(t => t.etape !== 'fait' && t.etape !== 'rejete').map(t => t.id + t.etape))
  if (type === 'syn' || id === 'patronat') l.push(...e.textes.filter(t => t.type === 'loi').map(t => t.id + t.etape), ...e.clos.filter(c => c.fin > e.semaine - 30 && SITUATIONS.get(c.id)?.famille === 'social').map(c => c.no))
  if (type === 'pays') l.push(...(e.usages['ini:sommet'] ?? []), ...e.faits.filter(f => f.modele && SITUATIONS.get(f.modele)?.famille === 'international').map(f => f.semaine))
  if (id === 'agriculteurs') l.push(...e.clos.filter(c => SITUATIONS.get(c.id)?.theme === 'agriculture').map(c => c.no))
  if (id === 'president') l.push(...(e.usages['ini:president'] ?? []), Object.values(e.ministres).join())
  if (type === 'min') l.push(e.entretiens[id]?.accord ?? '', e.copie?.no ?? 0)
  return l.join('|')
}
export interface Contact { neuf: boolean; dernier?: number; ferme: boolean }
export function contact(e: Etat, ref: string): Contact {
  const c = e.contacts[ref]; if (!c) return { neuf: true, ferme: false }
  const neuf = c.signe !== signeContact(e, ref) || e.semaine - c.semaine >= 26
  return { neuf, dernier: c.semaine, ferme: !neuf && c.lasse >= 2 && e.mode !== 'veille' }
}
const LASSE = ['On vous passe la communication. Rien n’a changé depuis votre dernier appel, et {il} vous le fait remarquer.', 'Vous reposez la même question. {Il} répond la même chose, plus vite.']
export function appeler(e: Etat, ref: string, x: Appel): RetourAppel {
  const i = interlocuteur(e, ref), K = C.conversation, v = K.verbes.find(y => y.id === x.verbe)!, d = K.demandes.find(y => y.id === x.demande)!, t = K.tons.find(y => y.id === x.ton)!
  const [type, id] = ref.split(':') as [string, string], cle = 'appel:' + ref
  const lien = contact(e, ref)
  if (!lien.neuf) {
    // Insister sans rien de neuf : aucun effet utile, et la relation se dégrade.
    const c = e.contacts[ref]!, n = Math.min(2, ++c.lasse), il = i.genre === 'f' ? 'elle' : 'il'
    froisser(e, ref, -4 - 4 * n); bouger(e, 'me.fuites', n)
    if (e.motion) { e.motion.joues.push(ref); e.motion.appels-- }
    return { decroche: '', replique: '', issue: 'lasse', apres: typo(LASSE[n - 1]!.replace('{il}', il).replace('{Il}', il.charAt(0).toUpperCase() + il.slice(1)) + ' La relation se dégrade.' + (n > 1 ? ' Inutile de rappeler sans rien de nouveau.' : '')) }
  }
  e.contacts[ref] = { semaine: e.semaine, signe: signeContact(e, ref), lasse: 0 }
  const interet = [2.2, 1.05, .35][x.sujet]!, r = (n: string) => e.v['pm.reputation:' + n]!
  const dette = e.rancunes.filter(y => y.ref === ref).reduce((s, y) => s + y.poids, 0)
  const trahi = e.promesses.filter(p => p.etat === 'trahie' && p.semaine > e.semaine - 40).length
  let s = v.force * interet + (v.bonus?.[i.caractere] ?? 0) + t.gout[i.caractere]! + i.relation / 85 - d.prix * (type === 'chef' ? 2.3 : 1.65) * (e.mode === 'veille' ? 1.12 : 1) + gauss(e) * .33
  if (v.dette) s += dette > 0 ? dette * 1.2 : -1.1
  else s += Math.min(.5, dette * .25)
  if (v.promesse) s += (r('probite') - 50) / 110 - trahi * .28
  if (v.pression) s += v.pression * (r('fermete') / 55) * (lire(e, 'ex.capital') / 50) * ({ prudent: 1.35, sec: .7, ironique: .8, chaleureux: .75, direct: .45 }[i.caractere])
  if (e.pm.forces.includes('negociation')) s += .22
  const besoin = d.id === 'rien' ? -.15 : .3
  const issue = v.dette && s >= besoin ? 'dette' : d.id === 'rien' && s >= besoin ? 'sans_demande' : s >= besoin ? 'accord' : s >= -.35 ? 'demi' : x.sujet > 0 && s >= -1.35 ? 'esquive' : (v.pression && s < -.7) || s < -2.6 ? 'rupture' : 'refus'
  ;(e.usages[cle] ??= []).push(e.semaine)
  const ok = issue === 'accord' || issue === 'dette', f = { famille: 'politique' }, aime = (n: number) => froisser(e, ref, n)
  aime({ accord: 7, dette: 2, sans_demande: 9, demi: 2, esquive: -1, refus: -3, rupture: -15 }[issue]!)
  if (issue === 'dette' || (issue === 'accord' && v.dette)) e.rancunes = e.rancunes.filter(y => !(y.ref === ref && y.poids > 0))
  if (issue === 'sans_demande' && v.id === 'agir') e.rancunes.push({ ref, texte: `se souvient de votre geste sur ${i.sujets[x.sujet]}`, poids: 1, semaine: e.semaine })
  if (v.argent && issue !== 'rupture' && issue !== 'refus') { const c = v.argent * (type === 'dep' ? 1 : 6); bouger(e, 'bu.ponctuel', c); if (type === 'dep') bouger(e, 'pa.gr.relation:' + i.groupe, .6); if (ok) e.rancunes.push({ ref, texte: `se souvient de votre geste sur ${i.sujets[x.sujet]}`, poids: .6, semaine: e.semaine }) }
  if (ok || issue === 'sans_demande') {
    if (v.promesse && x.sujet < 2) {
      const dem = type === 'chef' ? K.liens[id]?.[x.sujet] ?? undefined : undefined
      const chaud = dem && e.textes.some(t => t.type === DEMANDES.get(dem)!.texte && t.etape !== 'fait' && t.etape !== 'rejete')
      const cout = dem ? Math.max(0, DEMANDES.get(dem)!.cout) : type === 'dep' ? .05 : type === 'syn' ? .4 : type === 'pays' ? .1 : .25
      e.promesses.push({ id: ++e.compteur, texte: typo(`agir sur ${i.sujets[x.sujet]}`), a: i.nom, semaine: e.semaine, echeance: e.semaine + (chaud ? 11 : 10 + (empreinte(ref) % 6)), cout, etat: 'ouverte', demande: chaud ? dem : undefined, ref })
      bouger(e, 'bu.promesses', cout)
    }
    if (d.id === 'vote' || d.id === 'abstention') {
      const force = type === 'chef' ? (d.id === 'vote' ? 34 : 26) : d.id === 'vote' ? 60 : 48
      e.pactes.push({ ref, jusqua: e.semaine + (type === 'chef' ? 10 : 7), objet: d.id, force })
      if (type === 'chef') bouger(e, 'pa.gr.consigne:' + id, .5)
    }
    if (d.id === 'silence') appliquer(e, ['me.fuites -4', 'me.couverture +1'], f)
    if (d.id === 'relais') {
      if (type === 'dep') { bouger(e, 'pa.gr.relation:' + i.groupe, 3.5); for (const y of C.deputes) if (y.groupe === i.groupe && y.id !== id) bouger(e, 'pa.dep.loyaute:' + y.id, 3) }
      else if (type === 'min') appliquer(e, ['ex.solidarite +3', 'me.fuites -3'], f)
      else if (type === 'syn') appliquer(e, ['op.colere -2.2', 'so.syndicats.unite -3', 'op.pop +.4'], f)
      else if (type === 'pays') appliquer(e, ['op.pop +.3', 'in.ue.credit +2'], f)
      else if (id === 'president') appliquer(e, ['ex.solidarite +3', 'ex.capital +3', 'ex.pop_president -.3'], f)
      else if (id === 'patronat') appliquer(e, ['ec.confiance_marches +1.5', 'op.injustice +.6'], f)
      else appliquer(e, ['op.terr.periurbain +1', 'op.pop +.2'], f)
    }
  }
  if (v.pression) { appliquer(e, ['pm.reputation:fermete +1.5', 'pm.reputation:ecoute -1.5', 'pm.reputation:audace +.5'], f) } else if (v.id === 'conseil') bouger(e, 'pm.reputation:ecoute', .8)
  if (issue === 'rupture') {
    e.rancunes.push({ ref, texte: "n'a pas digéré votre appel", poids: -1.5, semaine: e.semaine })
    appliquer(e, ['me.fuites +5', 'ex.capital -1.5', 'op.pop -.2'], f)
    noter(e, { type: 'appel', titre: typo(`${i.nom} raconte votre appel`), texte: '', poids: 2, famille: 'politique' })
    titreDePresse(e, typo(`« Matignon m'a menacé${i.genre === 'f' ? 'e' : ''} »`), typo(`${i.nom} a raconté l'appel reçu de Matignon, mot pour mot. L'entourage ${de(e.pm.genre === 'f' ? 'la Première ministre' : 'le Premier ministre')} parle d'un malentendu.`), 'palais', 6)
  }
  if (e.motion) { e.motion.joues.push(ref); e.motion.appels-- }
  const ctx = { mots: { sujet: i.sujets[x.sujet]!, 'sujet.a': a(i.sujets[x.sujet]!) } }
  const dec = K.decroche[i.caractere]!
  return {
    decroche: (e.mode === 'veille' ? dire(e, K.tard, ctx) + ' ' : '') + dire(e, dec, { mots: { pm: '' } }), issue,
    replique: dire(e, K.issues[issue]![i.caractere]!, ctx),
    apres: dire(e, K.apres[ok || issue === 'sans_demande' ? 'accord' : issue]!, ctx),
  }
}
// Qui appeler : une liste courte et utile, jamais les cinq cent soixante-dix-sept.
export const annuaire = (e: Etat): { titre: string; refs: string[] }[] => {
  const recents = new Set(e.situations.map(s => s.depute).filter(Boolean) as string[])
  const doute = [...C.deputes].filter(d => ['ptp', 'tl', 'conservateurs', 'ni', 'cap', 'humanistes'].includes(d.groupe)).sort((x, y) => Math.abs(e.v['pa.dep.loyaute:' + x.id]! - 50) - Math.abs(e.v['pa.dep.loyaute:' + y.id]! - 50))
  const deps = [...recents, ...doute.map(d => d.id).filter(d => !recents.has(d))].slice(0, 8)
  return [
    { titre: 'Palais et partenaires', refs: ['pers:president', 'pers:patronat', 'pers:maires', 'pers:agriculteurs'] },
    { titre: 'Chefs de groupe', refs: Object.keys(C.groupes).filter(g => C.groupes[g]!.chef).map(g => 'chef:' + g) },
    { titre: 'Députés à suivre', refs: deps.map(d => 'dep:' + d) },
    { titre: 'Syndicats', refs: C.syndicats.map(s => 'syn:' + s.id) },
    { titre: 'Vos ministres', refs: C.postes.map(p => 'min:' + p.id) },
    { titre: 'Capitales', refs: [...C.pays].sort((x, y) => e.v['in.pays.dependance:' + y.id]! - e.v['in.pays.dependance:' + x.id]!).slice(0, 8).map(p => 'pays:' + p.id) },
  ]
}
export { borne }
