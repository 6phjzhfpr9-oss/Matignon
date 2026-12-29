import { useEffect, useRef, useState } from 'preact/hooks'
import { argentGeste, butDe, C, ciblesPour, closDe, coutGeste, dateFr, de, facons, financable, GESTES_MAX, maj, modele, moisFr, nomCible, objectifs, OFFRES, offresPour, parUrgence, phraseGeste, pieges, prevoir, refusGeste, reglage, statutDossier, taches, temps, typo, verbesPour } from '../../moteur/index.ts'
import type { Classe, Etat, GesteDemande, Scrutin, Situation, Une as TUne, Verbe } from '../../moteur/index.ts'
import { Feuille, Fil, Lien, Photo, Puces, Rang } from '../composants.tsx'
import { aller, dire, faire } from '../magasin.ts'
import { conseil, duree, euros, forme, media } from '../mots.ts'
import { Bilan, Continuer, LigneStatut, Marges, Objectifs, Statut, verdictDe } from './reperes.tsx'

export function Bureau({ e, projeter }: { e: Etat; projeter: (f: ((p: (n: string) => [number, number] | null) => void) | null) => void }) {
  const r = useRef<HTMLDivElement>(null), l = taches(e), s = parUrgence(e).find(x => statutDossier(e, x).id === 'a_traiter') ?? parUrgence(e)[0]
  useEffect(() => { projeter(p => { const z = r.current; if (!z) return; const pile = z.querySelector<HTMLElement>('.pile'), g = innerWidth > 900 && pile ? pile.offsetLeft + pile.offsetWidth + 12 : 0, m = z.querySelector<HTMLElement>('.marges'); for (const b of z.querySelectorAll<HTMLElement>('.eti')) { const q = p(b.dataset.a!); if (!q) continue; const w = b.offsetWidth / 2 + 10, x = Math.max(w + g, Math.min(innerWidth - w, q[0])), haut = m && innerWidth > 900 && x + w > m.offsetLeft ? m.offsetTop + m.offsetHeight + b.offsetHeight + 12 : 140; b.style.left = x + 'px'; b.style.top = Math.max(haut, q[1] - 18) + 'px' } }); return () => projeter(null) }, [])
  const objets: [string, string, string, string, string | number, boolean][] = [
    ['parapheurs', 'Dossiers', e.situations.length > 1 ? `${e.situations.length} ouverts` : e.situations.length ? 'Un seul ouvert' : 'Aucun, pour une fois', 'dossiers', '', false],
    ...(s ? [['note', s.lu ? 'Sur le dessus' : 'Nouvelle note', s.titre, 'dossier', s.no, !s.lu] as [string, string, string, string, number, boolean]] : []),
    ['telephone', 'Téléphone', 'Appeler quelqu’un', 'telephone', '', false], ['presse', 'La presse du matin', e.une.titre, 'presse', '', false],
  ]
  return <div ref={r} class="bureau">
    <aside class="pile"><p class="jour">{maj(dateFr(e.semaine, 0, true))}</p><p class="note9">Semaine {e.semaine + 1}. {forme(e.v['pm.fatigue']!, e.v['pm.sante']!)}</p>
      <h2>Cette semaine</h2>{l.length ? <ul>{l.map((t, i) => <li key={i} class={t.statut}><Lien vers={t.vers} arg={t.arg} class={t.urgent && t.statut === 'a_traiter' ? 'urgent' : ''}><Statut id={t.statut} /><b>{t.titre}</b><span>{t.sous}</span></Lien></li>)}</ul> : <p>Rien d’urgent. C’est rare, et court.</p>}</aside>
    <Marges e={e} />
    {objets.map(([a, t, x, v, arg, u]) => <button key={a} class={'eti' + (u ? ' urgent' : '')} data-a={a} onClick={() => aller(v, arg)}><b>{t}</b><span>{x}</span></button>)}
  </div>
}

export const resultat = (s: Scrutin) => `${s.adopte ? 'Adopté' : 'Rejeté'} : ${s.pour} voix pour, ${s.contre} contre, ${s.abstention} ${s.abstention > 1 ? 'abstentions' : 'abstention'}.`
export function Lundi({ e }: { e: Etat }) {
  const r = e.resume, b = r?.barometre, avant = b ? e.barometres.at(-2) : undefined, neufs = e.situations.filter(s => s.debut === e.semaine), anciens = e.situations.filter(s => s.debut < e.semaine && s.suivi.some(x => x.semaine === e.semaine))
  if (!r || !e.semaine) return <Feuille><h1 class="tit">{maj(dateFr(e.semaine, 0, true))}</h1>
    <p class="intro">Votre prédécesseur a laissé un parapheur, une plante et un déficit. La plante va bien.</p>
    <h2>Note d’Hortense Vial, directrice de votre cabinet</h2>
    <p>Vous n’avez pas de majorité. Votre socle compte 209 sièges. Il en faut 288 pour vous renverser, et ils existent, mais ils ne s’aiment pas. C’est notre chance.</p>
    <p>Trois choses comptent. Le budget part le 3 octobre : chaque groupe demandera quelque chose, et vous ne pourrez pas tout donner. Les dossiers du jour : un problème oublié grossit. Votre popularité : sous 10 % au baromètre mensuel, le président vous demandera de partir.</p>
    <p>Vous avez dix demi-journées par semaine. Vous en voudrez quinze.</p>
    <h2>Par où commencer</h2><ul class="lignes">{taches(e).slice(0, 4).map((t, i) => <li key={i}><Lien vers={t.vers} arg={t.arg}>{t.titre}</Lien> {t.sous}</li>)}</ul>
    <p>En bas de l’écran, une ligne vous dit toujours quoi faire ensuite. Le bureau montre votre marge de manœuvre.</p>
    <div class="actes"><Lien class="act" vers="bureau">S’asseoir au bureau</Lien><Lien class="act sec" vers="regles">Comment jouer</Lien></div></Feuille>
  return <Feuille><h1 class="tit">{maj(dateFr(e.semaine, 0, true))}</h1>
    {b && <p class="intro">Baromètre {de(moisFr(b.semaine - 1))} : {b.pop} % des Français vous approuvent{avant ? avant.pop === b.pop ? ', comme le mois dernier' : `, contre ${avant.pop} % le mois dernier` : ''}. <Lien vers="opinion">Lire le sondage</Lien></p>}
    {r.bilan && <><h2>Bilan du mois</h2>{r.bilan.map((t, i) => <p key={i}>{t}</p>)}</>}
    {r.scrutins.map((s, i) => <div key={i}><h2>{typo(s.nom)}</h2><p>{resultat(s.scrutin)}</p></div>)}
    {r.lignes.length > 0 && <><h2>La semaine passée</h2><ul class="lignes">{r.lignes.map((x, i) => <li key={i} class={x.ton}><b>{x.titre}</b> {x.texte}</li>)}</ul></>}
    {anciens.length > 0 && <><h2>Ce qui a bougé</h2><ul class="lignes">{anciens.map(s => <li key={s.no}><Lien vers="dossier" arg={s.no}>{s.titre}</Lien> {s.suivi.filter(x => x.semaine === e.semaine).at(-1)!.texte}</li>)}</ul></>}
    {neufs.length > 0 && <><h2>Ce qui arrive</h2><ul class="lignes">{neufs.map(s => <li key={s.no}><Lien vers="dossier" arg={s.no}>{s.titre}</Lien> {s.note[0]}</li>)}</ul></>}
    <div class="actes"><Lien class="act" vers="bureau">S’asseoir au bureau</Lien></div>
    <Lien class="petite-une" vers="presse"><Photo scene={e.une.scene} graine={e.graine % 1000 + e.semaine} /><span><i>{media(e.une.media)}</i><b>{e.une.titre}</b></span></Lien></Feuille>
}

export function Dossiers({ e }: { e: Etat }) {
  const l = parUrgence(e).map(s => ({ s, st: statutDossier(e, s) })), G = [['a_traiter', 'À traiter'], ['en_cours', 'En cours'], ['en_attente', 'En attente']] as const, clos = [...e.clos].reverse().slice(0, 8)
  return <Feuille><h1 class="tit">{l.length > 1 ? `${l.length} dossiers ouverts` : l.length ? 'Un dossier ouvert' : 'Aucun dossier ouvert'}</h1>
    {G.map(([id, nom]) => { const x = l.filter(y => y.st.id === id); return x.length > 0 && <section key={id}><h2>{nom}</h2><ul class="pile-dossiers">{x.map(({ s, st }) => { const o = objectifs(e, s), d = e.semaine - s.debut; return <li key={s.no}><Lien vers="dossier" arg={s.no}><Statut id={st.id} /><b>{s.titre}</b><span>{maj(C.themes[modele(s).theme]!.nom)}. {d ? `Ouvert depuis ${d} ${d > 1 ? 'semaines' : 'semaine'}` : 'Arrivé cette semaine'}. {st.phrase}{o.length > 0 && ` ${maj(compteObjectifs(o.filter(y => y.fait).length, o.length))}.`}</span></Lien></li> })}</ul></section> })}
    <h2>Terminé</h2>{clos.length ? <ul class="pile-dossiers finis">{clos.map(c => <li key={c.no}><Lien vers="bilan" arg={c.no}><Statut id="termine" nom={verdictDe(c)} /><b>{c.titre}</b><span>{c.texte}</span></Lien></li>)}</ul> : <p>Aucun encore.</p>}</Feuille>
}
const compteObjectifs = (n: number, t: number) => (n === 0 ? 'aucun objectif atteint' : n === t ? 'tous les objectifs atteints' : `${n} ${n > 1 ? 'objectifs atteints' : 'objectif atteint'} sur ${t}`)

// ——— Le but, l'avancement, ce qu'il faut éviter ———
export function But({ e, s }: { e: Etat; s: Situation }) {
  const o = objectifs(e, s), p = pieges(s)
  return <section class="but"><h2>Votre objectif</h2><p>{butDe(s)}</p><Objectifs l={o} />{p.length > 0 && <p class="note9">À éviter ici : {p.join(', ')}.</p>}</section>
}
const TON: Record<Classe, string> = { percee: 'bon', avance: 'bon', statu: 'neutre', recul: 'mauvais', rupture: 'mauvais' }, EU: Record<Classe, string> = { percee: 'Grande avancée.', avance: 'Avancée.', statu: 'Sans effet net.', recul: 'Recul.', rupture: 'Rupture.' }
export const Ordres = ({ e, s }: { e: Etat; s: Situation }) => (s.gestes.length ? <details class="ordres"><summary>Ce que vous avez déjà fait ({s.gestes.length})</summary><ul class="lignes">{s.gestes.map((g, i) => <li key={i} class={TON[g.classe]}>{phraseGeste(e, s, g)} <i>{EU[g.classe]}</i></li>)}</ul></details> : null)

// ——— Le geste, assemblé ———
const PREVU: Record<Classe, string> = { percee: 'Votre cabinet attend une nette avancée.', avance: 'Votre cabinet attend une avancée.', statu: 'Votre cabinet n’en attend pas grand-chose.', recul: 'Votre cabinet craint un recul.', rupture: 'Votre cabinet craint une rupture.' }
const PAYER = { oui: 'L’État peut le payer.', juste: 'Cela prend une bonne part de ce qui reste.', non: 'Vous n’avez pas cet argent : il s’ajoutera au déficit.' }
export function Composeur({ e, s, cle, bouton = 'Donner l’ordre' }: { e: Etat; s: Situation; cle: string; bouton?: string }) {
  const R = reglage(e), crise = !!e.crise && s.crise, verbes = verbesPour(e, s), familles = C.leviers.familles.filter(f => verbes.some(v => v.famille === f))
  const refus = (v: Verbe): string | null => { const c = ciblesPour(s, v), l = (c.length ? c : [undefined]).map(cible => refusGeste(e, s, { verbe: v.id, cible, offre: v.offre ? 'rien' : undefined })); return l.every(Boolean) ? l[0]! : null }
  const libres = verbes.filter(v => !refus(v)), [voulue, setFam] = useState(''), [g, setG] = useState<GesteDemande>({ verbe: '', ton: 'cordial' })
  if (!libres.length) return <div class="comp"><p class="phrase">Vous avez fait tout ce qui était possible ici.</p></div>
  const v = libres.find(x => x.id === g.verbe) ?? libres.find(x => x.famille === voulue) ?? libres[0]!, fam = familles.includes(voulue) ? voulue : v.famille, cibles = ciblesPour(s, v), libre = (c?: string) => !refusGeste(e, s, { verbe: v.id, cible: c, offre: v.offre ? 'rien' : undefined })
  const cible = cibles.includes(g.cible!) && libre(g.cible) ? g.cible : cibles.find(libre), offres = offresPour(e, s, v, cible), offre = v.offre ? (offres.some(o => o.id === g.offre) ? g.offre : 'rien') : undefined, ton = R.tons ? g.ton : 'cordial'
  const demande: GesteDemande = { verbe: v.id, ton, ...(cible ? { cible } : {}), ...(offre ? { offre } : {}) }, non = refusGeste(e, s, demande)
  const cout = coutGeste(e, s, demande), md = argentGeste(s, demande), argent = euros(md), o = offre ? OFFRES.get(offre) : undefined, trop = cout > temps(e) + 1e-9
  const donner = (d: GesteDemande) => { const w = verbes.find(x => x.id === d.verbe)!, p = phraseGeste(e, s, d), r = faire({ type: 'geste', no: s.no, geste: d }); if (r.refus) { dire(cle, { c: 'n', t: r.refus }); return } dire(cle, { c: 'v', t: w.id === 'attendre' || w.delegue || !R.tons ? p : p.replace(/\.$/, `, d’un ton ${C.leviers.tons.find(t => t.id === d.ton)!.nom}.`) }, ...r.retour!.paras.slice(1).map((t, i) => ({ c: (i ? 'c' : '') as '' | 'c', t })), { c: 'r', t: '', r, crise }) }
  const prix = (d: GesteDemande): string => { const n = coutGeste(e, s, d), a = euros(argentGeste(s, d)); return (crise ? (n ? `${n >= 3 ? 'toute' : n > 1 ? 'deux tiers de' : 'un tiers de'} la journée` : 'aucun temps') : duree(n)) + (a ? `, ${a}` : '') }
  const conseils = R.facons ? objectifs(e, s).filter(x => !x.fait).slice(0, 3).map(x => ({ x, l: facons(e, s, x.axe).slice(0, 2) })).filter(x => x.l.length) : []
  return <div class="comp">{conseils.length > 0 && <div class="conseils"><h3>Votre cabinet propose</h3><p class="note9">Un clic donne l’ordre.</p>{conseils.map(({ x, l }) => <div key={x.axe}><span>{x.nom}</span><div class="puces">{l.map(y => <button key={y.verbe} type="button" class="conseil" onClick={() => donner(y)}>{phraseGeste(e, s, y).replace(/\.$/, '')}<i>{prix(y)}</i></button>)}</div></div>)}</div>}
    <h3>{conseils.length ? 'Ou choisissez vous-même' : crise ? 'Vos ordres' : 'Que faites-vous ?'}</h3>
    <Rang nom="Vous"><div><div class="familles" role="group" aria-label="Façons d’agir">{familles.map(f => <button key={f} type="button" aria-pressed={fam === f} onClick={() => { setFam(f); setG({ ...g, verbe: libres.find(x => x.famille === f)?.id ?? g.verbe }) }}>{f}</button>)}</div>
      <Puces nom="Geste" valeur={v.id} choix={verbes.filter(x => x.famille === fam).map(x => { const y = refus(x); return { id: x.id, nom: y && /^Déjà/.test(y) ? x.verbe + ', fait' : x.verbe, off: !!y, titre: y ?? undefined } })} change={verbe => setG({ ...g, verbe })} /></div></Rang>
    {cibles.length > 0 && <Rang nom="Qui"><Puces nom="Qui" valeur={cible} choix={cibles.map(c => ({ id: c, nom: nomCible(e, s, c), off: !libre(c) }))} change={c => setG({ ...g, verbe: v.id, cible: c })} /></Rang>}
    {offres.length > 0 && <Rang nom="Sur la table"><Puces nom="Ce que vous proposez" valeur={offre} choix={offres.map(x => ({ id: x.id, nom: x.nom }))} change={x => setG({ ...g, verbe: v.id, offre: x })} /></Rang>}
    {!v.delegue && R.tons && <Rang nom="Ton"><Puces nom="Ton" valeur={g.ton} choix={C.leviers.tons} change={ton => setG({ ...g, verbe: v.id, ton })} /></Rang>}
    <p class="phrase">{phraseGeste(e, s, demande)}</p>{R.prevision && !non && <p class={'prevu ' + TON[prevoir(e, s, demande)]}>{PREVU[prevoir(e, s, demande)]}</p>}
    <p class="note9">{crise ? (cout ? `Cela prend ${cout >= 3 ? 'toute' : cout > 1 ? 'deux tiers de' : 'un tiers de'} la journée.` : 'Cela ne vous prend aucun temps.') : `Cela prend ${duree(cout)}.`}{argent && (crise ? ` Coût : ${argent}, pris sur l’enveloppe d’urgence.` : ` Coût : ${argent}. ${PAYER[financable(e, md)]}`)}{o?.promesse ? ' Cela vous engage.' : ''}</p>
    <div class="actes"><button class="act" disabled={trop || !!non} onClick={() => donner(demande)}>{non ?? (trop ? 'Pas assez de temps' : bouton)}</button></div></div>
}
export function Dossier({ e, arg }: { e: Etat; arg: string }) {
  const no = +arg, s = e.situations.find(x => x.no === no), c = closDe(e, no), cle = 'dos:' + no
  useEffect(() => { if (s && !s.lu) faire({ type: 'lu', no }) }, [no])
  const fini = !s && !!c, vu = useRef(fini); useEffect(() => { if (fini && !vu.current) document.getElementById('bilan')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [fini])
  if (!s) return <Feuille><h1 class="tit">{c?.titre ?? 'Dossier refermé'}</h1><Fil cle={cle} /><div id="bilan">{c ? <Bilan e={e} c={c} /> : <><p class="intro">Il a quitté votre bureau.</p><div class="actes"><Continuer e={e} /></div></>}</div></Feuille>
  if (e.crise?.no === no) return <Feuille><h1 class="tit">{s.titre}</h1><p class="intro">C’est devenu une crise. Cela se traite en cellule.</p><div class="actes"><Continuer e={e} /></div></Feuille>
  const m = modele(s), a = s.avis, st = statutDossier(e, s), attend = st.id === 'en_attente', range = s.range === e.semaine, vieux = s.suivi.filter(x => x.semaine < e.semaine || !s.gestes.length)
  return <Feuille key={no}><h1 class="tit">{s.titre}</h1><LigneStatut s={st} />
    <But e={e} s={s} />
    <h2>La note</h2><p class="note9">{s.source}. {maj(dateFr(s.debut, 0, true))}. {maj(C.themes[m.theme]!.nom)}.</p>{s.note.map((t, i) => <p key={i}>{t}</p>)}
    {a.texte && <p class="marge">En marge, de la main {de(conseil(a.conseiller).nom)} : {a.texte}</p>}
    {vieux.length > 0 && <><h2>Depuis</h2><ul class="lignes">{vieux.slice(-5).map((x, i) => <li key={i}><i>{dateFr(x.semaine, 0, false, false)}.</i> {x.texte}</li>)}</ul></>}
    <Ordres e={e} s={s} /><Fil cle={cle} />
    {attend ? <div class="comp"><p class="phrase">{st.phrase}</p><div class="actes"><Continuer e={e} />{range && <button class="act sec" onClick={() => faire({ type: 'ranger', no })}>Reprendre ce dossier</button>}</div></div>
      : <><Composeur e={e} s={s} cle={cle} /><div class="actes seconds"><button class="act sec" onClick={() => faire({ type: 'ranger', no })}>{s.gestes.some(g => g.semaine === e.semaine) ? 'C’est assez pour cette semaine' : 'Laisser ce dossier jusqu’à lundi'}</button><span class="note9">{GESTES_MAX - s.gestes.filter(g => g.semaine === e.semaine).length > 1 ? `Encore ${['', 'un', 'deux', 'trois'][GESTES_MAX - s.gestes.filter(g => g.semaine === e.semaine).length]} gestes possibles cette semaine.` : 'Encore un geste possible cette semaine.'}</span></div></>}</Feuille>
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
