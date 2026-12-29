import { useEffect, useRef, useState } from 'preact/hooks'
import { C, dateDe, dateFr, de, maj, modele, moisFr, parUrgence, statutDossier, taches, typo } from '../../moteur/index.ts'
import type { Etat, Scrutin, Une as TUne } from '../../moteur/index.ts'
import { Feuille, Lien, Photo } from '../composants.tsx'
import { aller, faire } from '../magasin.ts'
import { forme, media } from '../mots.ts'
import { Continuer, Marges, Statut, verdictDe } from './reperes.tsx'

// Le premier du mois, on dit le mois. En cours de mois, on dit le jour.
export const titreDate = (e: Etat) => (dateDe(e.semaine).getUTCDate() <= 7 ? maj(moisFr(e.semaine)) : maj(dateFr(e.semaine, 0, true)))
export function Bureau({ e, projeter }: { e: Etat; projeter: (f: ((p: (n: string) => [number, number] | null) => void) | null) => void }) {
  const r = useRef<HTMLDivElement>(null), l = taches(e), s = parUrgence(e).find(x => statutDossier(e, x).id === 'a_traiter') ?? parUrgence(e)[0]
  useEffect(() => { projeter(p => { const z = r.current; if (!z) return; const pile = z.querySelector<HTMLElement>('.pile'), g = innerWidth > 900 && pile ? pile.offsetLeft + pile.offsetWidth + 12 : 0, m = z.querySelector<HTMLElement>('.marges'); for (const b of z.querySelectorAll<HTMLElement>('.eti')) { const q = p(b.dataset.a!); if (!q) continue; const w = b.offsetWidth / 2 + 10, x = Math.max(w + g, Math.min(innerWidth - w, q[0])), haut = m && innerWidth > 900 && x + w > m.offsetLeft ? m.offsetTop + m.offsetHeight + b.offsetHeight + 12 : 140; b.style.left = x + 'px'; b.style.top = Math.max(haut, q[1] - 18) + 'px' } }); return () => projeter(null) }, [])
  const objets: [string, string, string, string, string | number, boolean][] = [
    ['parapheurs', 'Dossiers', e.situations.length > 1 ? `${e.situations.length} ouverts` : e.situations.length ? 'Un seul ouvert' : 'Aucun, pour une fois', 'dossiers', '', false],
    ...(s ? [['note', s.lu ? 'Sur le dessus' : 'Nouvelle note', s.titre, 'dossier', s.no, !s.lu] as [string, string, string, string, number, boolean]] : []),
    ['telephone', 'Téléphone', 'Appeler quelqu’un', 'telephone', '', false], ['presse', 'La presse du matin', e.une.titre, 'presse', '', false],
  ]
  return <div ref={r} class="bureau">
    <aside class="pile"><p class="jour">{titreDate(e)}</p><p class="note9">{maj(dureeMandat(e))}. {forme(e.v['pm.fatigue']!, e.v['pm.sante']!)}</p>
      <h2>Ce mois-ci</h2>{l.length ? <ul>{l.map((t, i) => <li key={i} class={t.statut}><Lien vers={t.vers} arg={t.arg} class={t.urgent && t.statut === 'a_traiter' ? 'urgent' : ''}><Statut id={t.statut} /><b>{t.titre}</b><span>{t.sous}</span></Lien></li>)}</ul> : <p>Rien d’urgent. C’est rare, et court.</p>}</aside>
    <Marges e={e} />
    {objets.map(([a, t, x, v, arg, u]) => <button key={a} class={'eti' + (u ? ' urgent' : '')} data-a={a} onClick={() => aller(v, arg)}><b>{t}</b><span>{x}</span></button>)}
  </div>
}

export const resultat = (s: Scrutin) => `${s.adopte ? 'Adopté' : 'Rejeté'} : ${s.pour} voix pour, ${s.contre} contre, ${s.abstention} ${s.abstention > 1 ? 'abstentions' : 'abstention'}.`
export function Lundi({ e }: { e: Etat }) {
  const r = e.resume, b = r?.barometre, avant = b ? e.barometres.at(-2) : undefined, depuis = r ? r.semaine : 0, neufs = e.situations.filter(s => s.debut > depuis || (s.debut === depuis && !s.lu)), anciens = e.situations.filter(s => s.debut <= depuis && s.fil.some(x => x.j > depuis * 7 && x.ton !== 'geste'))
  if (!r || !e.semaine) return <Feuille><h1 class="tit">{maj(dateFr(e.semaine, 0, true))}</h1>
    <p class="intro">Votre prédécesseur a laissé un parapheur, une plante et un déficit. La plante va bien.</p>
    <h2>Note d’Hortense Vial, directrice de votre cabinet</h2>
    <p>Vous n’avez pas de majorité. Votre socle compte 209 sièges. Il en faut 288 pour vous renverser, et ils existent, mais ils ne s’aiment pas. C’est notre chance.</p>
    <p>Trois choses comptent. Le budget part début octobre : chaque groupe demandera quelque chose, et vous ne pourrez pas tout donner. Les dossiers : aucun ne se règle au téléphone, et un problème oublié se décide sans vous. Votre popularité : sous 10 % au baromètre mensuel, le président vous demandera de partir.</p>
    <p>Vous gouvernez mois par mois. Vingt demi-journées sont à vous, le reste est déjà pris. Une crise, un vote ou une censure interrompent le mois.</p>
    <h2>Par où commencer</h2><ul class="lignes">{taches(e).slice(0, 4).map((t, i) => <li key={i}><Lien vers={t.vers} arg={t.arg}>{t.titre}</Lien> {t.sous}</li>)}</ul>
    <p>En bas de l’écran, une ligne vous dit toujours quoi faire ensuite. Le bureau montre votre marge de manœuvre.</p>
    <div class="actes"><Lien class="act" vers="bureau">S’asseoir au bureau</Lien><Lien class="act sec" vers="regles">Comment jouer</Lien></div></Feuille>
  return <Feuille><h1 class="tit">{titreDate(e)}</h1>
    {e.arret && ARRETS[e.arret] && <p class="intro">{ARRETS[e.arret]}</p>}
    {b && <p class="intro">Baromètre {de(moisFr(b.semaine - 1))} : {b.pop} % des Français vous approuvent{avant ? avant.pop === b.pop ? ', comme le mois dernier' : `, contre ${avant.pop} % le mois dernier` : ''}. <Lien vers="opinion">Lire le sondage</Lien></p>}
    {anciens.length > 0 && <><h2>Les réponses arrivées</h2><ul class="lignes">{anciens.map(s => { const l = s.fil.filter(x => x.j > depuis * 7 && x.ton !== 'geste').slice(-3); return <li key={s.no}><Lien vers="dossier" arg={s.no}>{s.titre}</Lien>{l.map((x, i) => <span key={i} class="rep">{x.t}</span>)}</li> })}</ul></>}
    {r.scrutins.map((s, i) => <div key={i}><h2>{typo(s.nom)}</h2><p>{resultat(s.scrutin)}</p></div>)}
    {r.lignes.length > 0 && <><h2>Ce mois-ci</h2><ul class="lignes">{r.lignes.map((x, i) => <li key={i} class={x.ton}><b>{x.titre}</b> {x.texte}</li>)}</ul></>}
    {neufs.length > 0 && <><h2>Ce qui arrive</h2><ul class="lignes">{neufs.map(s => <li key={s.no}><Lien vers="dossier" arg={s.no}>{s.titre}</Lien> {s.note[0]}</li>)}</ul></>}
    {r.bilan && <><h2>Le pays</h2>{r.bilan.map((t, i) => <p key={i}>{t}</p>)}</>}
    <div class="actes"><Continuer e={e} /><Lien class="act sec" vers="bureau">S’asseoir au bureau</Lien></div>
    <Lien class="petite-une" vers="presse"><Photo scene={e.une.scene} graine={e.graine % 1000 + e.semaine} /><span><i>{media(e.une.media)}</i><b>{e.une.titre}</b></span></Lien></Feuille>
}
const ARRETS: Record<string, string> = { texte: 'Un texte arrive au vote. Le mois s’arrête ici, le temps que vous décidiez.', campagne: 'La campagne avance semaine par semaine.', crise: 'Une crise a interrompu le mois.' }
export const dureeMandat = (e: Etat): string => { const n = Math.round(e.semaine / 4.35); return n < 1 ? 'premier mois' : `${n + 1}ᵉ mois` }

export function Dossiers({ e }: { e: Etat }) {
  const l = parUrgence(e).map(s => ({ s, st: statutDossier(e, s) })), G = [['a_traiter', 'À traiter'], ['en_cours', 'En cours'], ['en_attente', 'En attente']] as const, clos = [...e.clos].reverse().slice(0, 8)
  return <Feuille><h1 class="tit">{l.length > 1 ? `${l.length} dossiers ouverts` : l.length ? 'Un dossier ouvert' : 'Aucun dossier ouvert'}</h1>
    {G.map(([id, nom]) => { const x = l.filter(y => y.st.id === id); return x.length > 0 && <section key={id}><h2>{nom}</h2><ul class="pile-dossiers">{x.map(({ s, st }) => { const d = Math.round((e.semaine - s.debut) / 4.35); return <li key={s.no}><Lien vers="dossier" arg={s.no}><Statut id={st.id} /><b>{s.titre}</b><span>{maj(C.themes[modele(s).theme]!.nom)}. {d ? `Ouvert depuis ${d} mois` : 'Arrivé ce mois-ci'}. {st.phrase}</span></Lien></li> })}</ul></section> })}
    <h2>Terminé</h2>{clos.length ? <ul class="pile-dossiers finis">{clos.map(c => <li key={c.no}><Lien vers="bilan" arg={c.no}><Statut id="termine" nom={verdictDe(c)} /><b>{c.titre}</b><span>{c.texte}</span></Lien></li>)}</ul> : <p>Aucun encore.</p>}</Feuille>
}

export function Une({ e }: { e: Etat }) {
  const u: TUne = e.une
  return <article class="une"><p class="nomj">{media(u.media)}</p><div class="dat"><span>{maj(dateFr(e.semaine, 1, true))}</span><span>Édition nationale</span></div><h1>{u.titre}</h1><p class="ch">{u.chapo}</p><Photo scene={u.scene} graine={e.graine % 1000 + e.semaine} />
    <div class="corps">{u.autres.length > 0 && <><h2>Dans les autres journaux</h2><ul class="lignes">{u.autres.map((x, i) => <li key={i}><i>{media(x.media)}.</i> {x.titre}</li>)}</ul></>}
      <h2>En bref</h2>{u.breves.map((x, i) => <p key={i}>{x}</p>)}<h2>Sur les réseaux</h2>{u.reseau.map((x, i) => <p key={i}>{x}</p>)}
      <div class="actes"><Continuer e={e} /></div></div></article>
}

const GESTES_LETTRE: Record<string, string> = { ranger: 'Ranger la lettre', repondre: 'Répondre', proteger: 'Protéger' }
export function Courrier({ e }: { e: Etat }) {
  const [rep, poser] = useState<{ titre: string; t: string } | null>(null), c = e.courrier, x = c && C.courriers.find(k => k.id === c.id)
  if (rep || !c || !x) return <Feuille etroite><h1 class="tit">{rep?.titre ?? 'Courrier'}</h1><p class="intro">{rep?.t ?? 'Rien d’autre aujourd’hui.'}</p><div class="actes"><Continuer e={e} /></div></Feuille>
  return <Feuille etroite><h1 class="tit">{c.de}</h1><p class="lettre">{c.texte}</p><div class="actes">{Object.keys(x.gestes).map(g => <button key={g} class={'act' + (g === 'ranger' ? ' sec' : '')} onClick={() => { const r = faire({ type: 'courrier', geste: g }); if (r.retour) poser({ titre: r.retour.titre, t: r.retour.paras.join(' ') }); else aller('bureau') }}>{GESTES_LETTRE[g] ?? maj(g)}</button>)}</div></Feuille>
}
