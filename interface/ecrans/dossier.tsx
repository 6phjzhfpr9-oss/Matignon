// Un dossier ouvert : où il en est, ce qu'en dit le cabinet, qui est en face, ce que vous pouvez tenter, et tout ce qui s'est passé.
import { useEffect, useRef, useState } from 'preact/hooks'
import { actionDe, argentAction, C, closDe, coutAction, dateFr, estRange, financable, gestesDuMois, GESTES_MAX, lireDelai, maj, modele, noteCabinet, pointDe, porte, pronostics, quandFr, reglage, SONDER, statutDossier, temps, texteDe, typo, visible, voix } from '../../moteur/index.ts'
import type { Etat, Porte, Pronostic, Situation } from '../../moteur/index.ts'
import { Feuille, Fil } from '../composants.tsx'
import { dire, faire } from '../magasin.ts'
import { conseil, duree, euros, fermete, humeur } from '../mots.ts'
import { Bilan, Continuer, LigneStatut } from './reperes.tsx'

const CHANCES = ['très peu probable', 'peu probable', 'une chance sur deux', 'plutôt probable', 'probable']
const PAYER = { oui: '', juste: ' Cela prend une bonne part de ce qui reste.', non: ' L’État n’a pas cet argent : il s’ajoutera au déficit.' }
const attente = (s: Situation, d: string | number | undefined): string => {
  const [a, b] = lireDelai(d ?? 0); if (!b) return 'effet immédiat'
  const u = b >= 60 ? 30 : b >= 14 ? 7 : 1, n = (x: number) => Math.max(1, Math.round(x / u)), mot = u === 30 ? 'mois' : u === 7 ? (n(b) > 1 ? 'semaines' : 'semaine') : n(b) > 1 ? 'jours' : 'jour'
  return 'réponse dans ' + (n(a) === n(b) ? n(a) : `${n(a)} à ${n(b)}`) + ' ' + mot
}
const jour = (j: number) => dateFr(Math.floor(j / 7), j % 7, false, false)

export function CorpsDossier({ e, s, cle }: { e: Etat; s: Situation; cle: string }) {
  const m = modele(s), [ouvert, ouvrir] = useState(''), point = pointDe(e, s), notes = noteCabinet(e, s), clairs = reglage(e).besoins === 'clairs'
  const choisir = (id: string) => { ouvrir(id); requestAnimationFrame(() => document.getElementById('act-' + id)?.scrollIntoView({ block: 'center', behavior: 'smooth' })) }
  const faireAct = (id: string) => {
    const r = faire({ type: 'dossier', no: s.no, act: id }); ouvrir('')
    if (r.refus) { dire(cle, { c: 'n', t: r.refus }); return }
    const [geste, ...suite] = r.retour!.paras
    dire(cle, ...(suite.length ? [{ c: 'v' as const, t: geste! }, ...suite.map(t => ({ c: '' as const, t }))] : [{ c: (r.retour!.attente ? 'v' : '') as '' | 'v', t: geste! }]), ...(r.retour!.attente ? [{ c: 'c' as const, t: r.retour!.attente }] : []), { c: 'r', t: '', r, crise: !!e.crise })
  }
  const actes = m.actions.filter(x => visible(e, s, x)).map(x => ({ x, p: porte(e, s, x) })), rang: Record<Porte, number> = { libre: 0, attente: 1, insister: 2, plein: 0, fermee: 3, faite: 4 }
  const vite = (d: string | number | undefined) => lireDelai(d ?? 0)[1] < 8, groupes: [string, typeof actes][] = s.crise ? [['Dans l’urgence', actes.filter(a => vite(a.x.d))], ['Pour les semaines qui suivent', actes.filter(a => !vite(a.x.d))]] : [['', actes]]
  const encore = GESTES_MAX - gestesDuMois(e, s)
  return <>
    <section class="but"><h2>Où en est-on</h2><p class="enjeu">{texteDe(e, s, m.enjeu)}</p>
      <ul class="etat">{point.map(t => <li key={t}>{t}</li>)}{s.attente.map(w => <li key={w.act} class="attend">{typo(`« ${texteDe(e, s, actionDe(s, w.act)!.nom)} » : réponse ${quandFr(e, s, w.j)}.`)}</li>)}</ul>
      <p class="note9">Climat : {fermete(s.tension)}.{s.crise ? '' : ` Sans décision, l’affaire se jouera sans vous vers ${jourLong(s.terme)}.`}</p></section>
    <details class="ordres" open={!s.actes}><summary>Le contexte</summary><p class="note9">{s.source}, {jour(s.debut * 7)}. {maj(C.themes[m.theme]!.nom)}.</p>{s.note.map((t, i) => <p key={i}>{t}</p>)}</details>
    {s.fil.length > 0 && <details class="ordres" open={s.fil.length < 7}><summary>Ce qui s’est passé ({s.fil.length})</summary><ul class="lignes chrono">{[...s.fil].reverse().map((f, i) => <li key={i} class={{ geste: 'neutre', oui: 'bon', non: 'mauvais', neutre: 'neutre', alerte: 'mauvais' }[f.ton]}><i>{jour(f.j)}.</i> {f.t}</li>)}</ul></details>}
    <Fil cle={cle} />
    {notes.length > 0 && <section class="cabinet"><h2>Note du cabinet</h2>{notes.map((n, i) => { const c = conseil(n.conseiller); return <div key={i}><p><b>{c.nom}</b>, {c.role}. {n.texte}</p>{n.vers && <button type="button" class="lien" onClick={() => choisir(n.vers!)}>Voir : {texteDe(e, s, actionDe(s, n.vers)!.nom)}</button>}</div> })}{reglage(e).avis !== 'sur' && <p class="note9">Vos conseillers se trompent parfois, et chacun a sa pente.</p>}</section>}
    <h2>{s.crise ? 'Vos décisions' : 'Ce que vous pouvez tenter'}</h2>
    <p class="note9">{s.crise ? 'Une démarche faite ne se répète pas. Rappeler sans rien de neuf agace.' : `${encore > 0 ? `Encore ${['', 'une démarche', 'deux démarches', 'trois démarches'][encore]} ce mois-ci sur ce dossier.` : 'Trois démarches ce mois-ci : votre cabinet ne peut pas en mener plus.'} Insister sans rien de neuf ne fait rien avancer.`}</p>
    {groupes.map(([titre, l]) => l.length > 0 && <div key={titre}>{titre && <h3>{titre}</h3>}<ul class="demarches">{l.sort((a, b) => rang[a.p.id] - rang[b.p.id]).map(({ x, p }) => <Demarche key={x.id} e={e} s={s} id={x.id} p={p} ouvert={ouvert === x.id} ouvrir={() => ouvrir(ouvert === x.id ? '' : x.id)} faire={() => faireAct(x.id)} />)}</ul></div>)}
    <h2>En face</h2>
    <ul class="face">{Object.keys(m.acteurs).map(q => { const A = m.acteurs[q]!, v = voix(e, s, q), su = clairs || s.connus.includes(q), x = actionDe(s, SONDER + q), p = x && porte(e, s, x)
      return <li key={q}><div><b>{v.nom}</b>{!A.muet && <span>{s.brouilles?.[q] ? 'Ne répond plus pour l’instant' : `Relation ${humeur(s.humeurs[q]!)}`}</span>}</div>
        {su ? <p>Veut {v.veut}.{v.refuse && <> Refuse {v.refuse}.</>}</p> : A.muet ? <p>Indépendant. On ne l’appelle pas.</p> : <p>Vous ne connaissez pas ses intentions. {p?.id === 'libre' && <button type="button" class="lien" disabled={temps(e) < coutAction(s, x!)} onClick={() => faireAct(x!.id)}>Prendre la température, {s.crise ? 'un tiers de la journée' : duree(coutAction(s, x!))}</button>}</p>}</li> })}</ul>
  </>
}
const jourLong = (j: number) => { const t = dateFr(Math.floor(j / 7)); return t.replace(/^\S+ /, '') }

function Demarche({ e, s, id, p, ouvert, ouvrir, faire }: { e: Etat; s: Situation; id: string; p: { id: Porte; pourquoi: string }; ouvert: boolean; ouvrir: () => void; faire: () => void }) {
  const x = actionDe(s, id)!, libre = p.id === 'libre', n = libre ? coutAction(s, x) : s.crise ? 1 : .5, trop = temps(e) + 1e-9 < n, md = argentAction(s, x), nom = texteDe(e, s, x.nom), q = x.qui && voix(e, s, x.qui).nom
  const cout = s.crise ? (n >= 3 ? 'toute la journée' : n > 1 ? 'deux tiers de la journée' : 'un tiers de la journée') : duree(n)
  const etat = { libre: `${maj(cout)}, ${attente(s, x.d)}${md ? `, ${euros(md)}` : ''}`, attente: s.attente.some(w => w.act === id) ? 'En attente de réponse' : 'Une autre réponse est attendue', insister: 'Déjà fait', faite: p.pourquoi.replace(/\.$/, ''), fermee: p.pourquoi.replace(/\.$/, ''), plein: `${maj(cout)}, ${attente(s, x.d)}` }[p.id]
  return <li id={'act-' + id} class={p.id + (ouvert ? ' ouvert' : '')}>
    <button type="button" aria-expanded={ouvert} onClick={ouvrir}><b>{nom}</b><span>{etat}</span></button>
    {ouvert && <div class="detail-act">
      {q && <p class="note9">En face : {q}.</p>}
      {libre || p.id === 'plein' ? <>{x.risque && <p>{texteDe(e, s, x.risque)}</p>}<Avis l={pronostics(e, s, x)} sur={x.p === undefined} />
        {md > 0 && <p class="note9">Coût : {euros(md)}.{PAYER[financable(e, md)]}</p>}
        {!!x.ferme?.length && <p class="note9">Ce choix en exclut un autre : {x.ferme.map(f => actionDe(s, f)).filter(Boolean).map(f => '« ' + texteDe(e, s, f!.nom).toLowerCase() + ' »').join(', ')}.</p>}</>
        : <p>{p.pourquoi}{p.id === 'insister' && ' Vous pouvez insister. Cela ne fera rien avancer et abîmera la relation.'}</p>}
      {libre && <div class="actes"><button class="act" disabled={trop} onClick={faire}>{trop ? 'Pas assez de temps' : s.crise ? 'Donner l’ordre' : 'Lancer cette démarche'}</button></div>}
      {p.id === 'insister' && <div class="actes"><button class="act sec" disabled={trop} onClick={faire}>Insister quand même</button></div>}
    </div>}</li>
}
function Avis({ l, sur }: { l: Pronostic[]; sur: boolean }) {
  if (sur) return <p class="note9">Cela dépend de vous. La suite, un peu moins.</p>
  return <p class="avis-act">{l.map((a, i) => <span key={i}>{conseil(a.conseiller).nom} : <b class={a.niveau > 2 ? 'bon' : a.niveau < 2 ? 'mauvais' : ''}>{CHANCES[a.niveau]}</b>. </span>)}</p>
}

export function Dossier({ e, arg }: { e: Etat; arg: string }) {
  const no = +arg, s = e.situations.find(x => x.no === no), c = closDe(e, no), cle = 'dos:' + no
  useEffect(() => { if (s && !s.lu) faire({ type: 'lu', no }) }, [no])
  const fini = !s && !!c, vu = useRef(fini); useEffect(() => { if (fini && !vu.current) document.getElementById('bilan')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [fini])
  if (!s) return <Feuille><h1 class="tit">{c?.titre ?? 'Dossier refermé'}</h1><Fil cle={cle} /><div id="bilan">{c ? <Bilan e={e} c={c} /> : <><p class="intro">Il a quitté votre bureau.</p><div class="actes"><Continuer e={e} /></div></>}</div></Feuille>
  if (e.crise?.no === no) return <Feuille><h1 class="tit">{s.titre}</h1><p class="intro">C’est une crise. Cela se traite en cellule.</p><div class="actes"><Continuer e={e} /></div></Feuille>
  const st = statutDossier(e, s), range = estRange(e, s)
  return <Feuille key={no}><h1 class="tit">{s.titre}</h1><LigneStatut s={st} /><CorpsDossier e={e} s={s} cle={cle} />
    <div class="actes seconds"><Continuer e={e} /><button class="act sec" onClick={() => faire({ type: 'ranger', no })}>{range ? 'Reprendre ce dossier' : 'Laisser ce dossier jusqu’au mois prochain'}</button></div>
    </Feuille>
}
