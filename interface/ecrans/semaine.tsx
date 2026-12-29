import { useEffect, useRef, useState } from 'preact/hooks'
import { aDecider, argentGeste, C, ciblesPour, coutGeste, dateFr, de, maj, modele, moisFr, nomCible, nombre, OFFRES, offresPour, phraseGeste, temps, typo, VERBES, verbesPour } from '../../moteur/index.ts'
import type { Etat, GesteDemande, Scrutin, Situation, Une as TUne } from '../../moteur/index.ts'
import { Demis, Feuille, Fil, Lien, Photo, Puces, Rang } from '../composants.tsx'
import { aller, dire, faire, M, passer } from '../magasin.ts'
import { avancee, conseil, duree, euros, fermete, forme, media } from '../mots.ts'

// ——— Ce qui vous attend ———
export interface Tache { titre: string; sous: string; vers: string; arg?: string | number; urgent?: boolean }
const urgence = (s: Situation) => s.tension + s.k * 14 + (s.lu ? 0 : 30) - s.avance * .4
export const parUrgence = (e: Etat) => [...e.situations].sort((a, b) => urgence(b) - urgence(a))
export function taches(e: Etat): Tache[] {
  const l: Tache[] = [], prets = aDecider(e)
  for (const t of prets) l.push({ titre: t.nom, sous: 'Le vote est cette semaine. Décidez.', vers: 'parlement', arg: t.id, urgent: true })
  if (e.campagne) l.push({ titre: 'Campagne législative', sous: `Vote dans ${e.campagne.semaines} ${e.campagne.semaines > 1 ? 'semaines' : 'semaine'}`, vers: 'agir', urgent: true })
  for (const t of e.textes) if (t.etape === 'arbitrage') l.push({ titre: t.nom, sous: `Dépôt la semaine du ${dateFr(t.echeance, 0, false, false)}`, vers: 'budget', urgent: t.echeance - e.semaine <= 1 })
  for (const s of parUrgence(e)) l.push({ titre: s.titre, sous: s.lu ? `${maj(avancee(s.avance))}, ${fermete(s.tension)}` : 'Nouvelle note', vers: 'dossier', arg: s.no, urgent: !s.lu && s.k > 1 || s.tension > 70 })
  for (const p of e.promesses) if (p.etat === 'ouverte' && p.echeance <= e.semaine + 2) l.push({ titre: 'Une promesse arrive à terme', sous: maj(p.texte), vers: 'carnet', urgent: p.echeance <= e.semaine })
  if (e.courrier) l.push({ titre: 'Courrier du jour', sous: e.courrier.de, vers: 'courrier' })
  return l
}

export function Bureau({ e, projeter }: { e: Etat; projeter: (f: ((p: (n: string) => [number, number] | null) => void) | null) => void }) {
  const r = useRef<HTMLDivElement>(null), l = taches(e), s = parUrgence(e)[0], prets = aDecider(e).length, libre = temps(e)
  useEffect(() => { projeter(p => { for (const b of r.current?.querySelectorAll<HTMLElement>('.eti') ?? []) { const q = p(b.dataset.a!); if (!q) continue; const w = b.offsetWidth / 2 + 10, g = innerWidth > 900 ? 372 : 0; b.style.left = Math.max(w + g, Math.min(innerWidth - w, q[0])) + 'px'; b.style.top = Math.max(140, q[1] - 18) + 'px' } }); return () => projeter(null) }, [])
  const objets: [string, string, string, string, string | number, boolean][] = [
    ['parapheurs', 'Dossiers', e.situations.length > 1 ? `${e.situations.length} ouverts` : e.situations.length ? 'Un seul ouvert' : 'Aucun, pour une fois', 'dossiers', '', false],
    ...(s ? [['note', s.lu ? 'Sur le dessus' : 'Nouvelle note', s.titre, 'dossier', s.no, !s.lu] as [string, string, string, string, number, boolean]] : []),
    ['telephone', 'Téléphone', 'Appeler quelqu’un', 'telephone', '', false], ['presse', 'La presse du matin', e.une.titre, 'presse', '', false],
  ]
  return <div ref={r} class="bureau">
    <aside class="pile"><p class="jour">{maj(dateFr(e.semaine, 0, true))}</p><p class="note9">Semaine {e.semaine + 1}. {forme(e.v['pm.fatigue']!, e.v['pm.sante']!)}</p>
      <h2>Sur votre bureau</h2>{l.length ? <ul>{l.map((t, i) => <li key={i}><Lien vers={t.vers} arg={t.arg} class={t.urgent ? 'urgent' : ''}><b>{t.titre}</b><span>{t.sous}</span></Lien></li>)}</ul> : <p>Rien d’urgent. C’est rare, et court.</p>}</aside>
    {objets.map(([a, t, x, v, arg, u]) => <button key={a} class={'eti' + (u ? ' urgent' : '')} data-a={a} onClick={() => aller(v, arg)}><b>{t}</b><span>{x}</span></button>)}
    <div class="bas"><Demis e={e} /><span>{libre <= 0 ? 'Votre semaine est pleine.' : libre >= 10 ? 'Dix demi-journées devant vous.' : `Il vous reste ${duree(libre)}.`}</span>{prets > 0 && <span class="alerte">{prets > 1 ? 'Des textes partiront' : 'Un texte partira'} au vote sans vous.</span>}<Lien class="act sec" vers="agir">Prendre une initiative</Lien><button class="act" onClick={passer}>Finir la semaine</button></div>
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
    <h2>Ce qui est arrivé ce matin</h2><ul class="lignes">{e.situations.map(s => <li key={s.no}><Lien vers="dossier" arg={s.no}>{s.titre}</Lien></li>)}</ul>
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
  const l = parUrgence(e)
  return <Feuille><h1 class="tit">{l.length > 1 ? `${l.length} dossiers ouverts` : l.length ? 'Un dossier ouvert' : 'Aucun dossier ouvert'}</h1>
    <ul class="pile-dossiers">{l.map(s => { const m = modele(s), d = e.semaine - s.debut; return <li key={s.no}><Lien vers="dossier" arg={s.no}><b>{s.titre}</b><span>{maj(C.themes[m.theme]!.nom)}. {d ? `Ouvert depuis ${d} ${d > 1 ? 'semaines' : 'semaine'}` : 'Arrivé cette semaine'}. {maj(avancee(s.avance))}, {fermete(s.tension)}.</span></Lien></li> })}</ul>
    <h2>Dossiers récemment refermés</h2><ul class="lignes">{[...e.faits].reverse().filter(f => f.issue && f.modele).slice(0, 8).map((f, i) => <li key={i}><b>{f.titre}</b> {f.texte}</li>)}</ul>{!e.faits.some(f => f.issue && f.modele) && <p>Aucun encore.</p>}</Feuille>
}

// ——— Le geste, assemblé ———
export function Composeur({ e, s, cle, bouton = 'Donner l’ordre' }: { e: Etat; s: Situation; cle: string; bouton?: string }) {
  const verbes = verbesPour(e, s), familles = C.leviers.familles.filter(f => verbes.some(v => v.famille === f))
  const [voulue, setFam] = useState(familles[0]!), fam = familles.includes(voulue) ? voulue : familles[0]!, [g, setG] = useState<GesteDemande>({ verbe: verbes[0]!.id, ton: 'cordial' })
  const v = verbes.find(x => x.id === g.verbe) ?? verbes.find(x => x.famille === fam) ?? verbes[0]!, cibles = ciblesPour(s, v), cible = cibles.includes(g.cible!) ? g.cible : cibles[0], offres = offresPour(e, s, v, cible), offre = v.offre ? (offres.some(o => o.id === g.offre) ? g.offre : 'rien') : undefined
  const demande: GesteDemande = { verbe: v.id, ton: g.ton, ...(cible ? { cible } : {}), ...(offre ? { offre } : {}) }
  const cout = coutGeste(e, s, demande), argent = euros(argentGeste(s, demande)), o = offre ? OFFRES.get(offre) : undefined, trop = cout > temps(e) + 1e-9
  const ordre = () => { const p = phraseGeste(e, s, demande).replace(/\.$/, `, d’un ton ${C.leviers.tons.find(t => t.id === g.ton)!.nom}.`), r = faire({ type: 'geste', no: s.no, geste: demande }); if (r.refus) { dire(cle, { c: 'n', t: r.refus }); return } const x = r.retour!; dire(cle, { c: 'v', t: v.id === 'attendre' || v.delegue ? phraseGeste(e, s, demande) : p }, ...x.paras.slice(1).map((t, i) => ({ c: (i ? 'c' : '') as '' | 'c', t }))) }
  return <div class="comp"><Rang nom="Vous"><div><div class="familles" role="group" aria-label="Façons d’agir">{familles.map(f => <button key={f} type="button" aria-pressed={fam === f} onClick={() => { setFam(f); setG({ ...g, verbe: verbes.find(x => x.famille === f)!.id }) }}>{f}</button>)}</div>
      <Puces nom="Geste" valeur={v.id} choix={verbes.filter(x => x.famille === fam).map(x => ({ id: x.id, nom: x.verbe }))} change={verbe => setG({ ...g, verbe })} /></div></Rang>
    {cibles.length > 0 && <Rang nom="Qui"><Puces nom="Qui" valeur={cible} choix={cibles.map(c => ({ id: c, nom: nomCible(e, s, c) }))} change={c => setG({ ...g, verbe: v.id, cible: c })} /></Rang>}
    {offres.length > 0 && <Rang nom="Sur la table"><Puces nom="Ce que vous proposez" valeur={offre} choix={offres.map(x => ({ id: x.id, nom: x.nom }))} change={x => setG({ ...g, verbe: v.id, offre: x })} /></Rang>}
    {!v.delegue && <Rang nom="Ton"><Puces nom="Ton" valeur={g.ton} choix={C.leviers.tons} change={ton => setG({ ...g, ton })} /></Rang>}
    <p class="phrase">{phraseGeste(e, s, demande)}</p><p class="note9">{e.mode === 'crise' ? (cout ? `Cela prend ${cout > 1 ? 'deux tiers de' : 'un tiers de'} la journée.` : 'Cela ne vous prend aucun temps.') : `Cela prend ${duree(cout)}.`}{argent && ` Il faudra trouver ${argent}.`}{o?.promesse ? ' Cela vous engage.' : ''}</p>
    <div class="actes"><button class="act" disabled={trop} onClick={ordre}>{trop ? 'Pas assez de temps' : bouton}</button></div></div>
}
const memoireDossiers = new Map<number, Situation>()
export function Dossier({ e, arg }: { e: Etat; arg: string }) {
  const no = +arg, vif = e.situations.find(s => s.no === no), s = vif ?? memoireDossiers.get(no), cle = 'dos:' + no
  useEffect(() => { if (vif && !vif.lu) faire({ type: 'lu', no }) }, [no])
  if (vif) memoireDossiers.set(no, vif)
  if (!s) return <Feuille><h1 class="tit">Dossier refermé</h1><p class="intro">Il a quitté votre bureau.</p><div class="actes"><Lien class="act" vers="dossiers">Voir les autres</Lien></div></Feuille>
  const m = modele(s), a = s.avis, dits = M.fils.get(cle)?.length ?? 0, passe = s.suivi.slice(0, dits ? s.suivi.length - Math.min(s.suivi.length, dits) : undefined)
  return <Feuille key={no}><h1 class="tit">{s.titre}</h1>
    <dl class="ent"><dt>De</dt><dd>{s.source}</dd><dt>Reçu</dt><dd>{maj(dateFr(s.debut, 0, true))}</dd><dt>Sujet</dt><dd>{maj(C.themes[m.theme]!.nom)}</dd></dl>
    {s.note.map((t, i) => <p key={i}>{t}</p>)}
    {a.texte && <p class="marge">En marge, de la main {de(conseil(a.conseiller).nom)} : {a.texte}</p>}
    {passe.length > 0 && <><h2>Depuis</h2><ul class="lignes">{passe.slice(-7).map((x, i) => <li key={i}><i>{dateFr(x.semaine, 0, false, false)}.</i> {x.texte}</li>)}</ul></>}
    {vif && !dits && passe.length > 0 && <p class="etat">Votre cabinet juge le dossier ainsi : {avancee(s.avance)}, {fermete(s.tension)}.</p>}
    <Fil cle={cle} />
    {vif ? <Composeur e={e} s={vif} cle={cle} /> : <div class="comp"><p class="phrase">{[...e.faits].reverse().find(f => f.modele === s.id)?.texte ?? 'Le dossier est refermé.'}</p><div class="actes"><Lien class="act" vers="bureau">Revenir au bureau</Lien></div></div>}</Feuille>
}

export function Une({ e }: { e: Etat }) {
  const u: TUne = e.une
  return <article class="une"><p class="nomj">{media(u.media)}</p><div class="dat"><span>{maj(dateFr(e.semaine, 1, true))}</span><span>Édition nationale</span></div><h1>{u.titre}</h1><p class="ch">{u.chapo}</p><Photo scene={u.scene} graine={e.graine % 1000 + e.semaine} />
    <div class="corps">{u.autres.length > 0 && <><h2>Dans les autres journaux</h2><ul class="lignes">{u.autres.map((x, i) => <li key={i}><i>{media(x.media)}.</i> {x.titre}</li>)}</ul></>}
      <h2>En bref</h2>{u.breves.map((x, i) => <p key={i}>{x}</p>)}<h2>Sur les réseaux</h2>{u.reseau.map((x, i) => <p key={i}>{x}</p>)}
      <div class="actes"><Lien class="act" vers={e.mode === 'crise' ? 'crise' : e.mode === 'fin' ? 'fin' : 'bureau'}>Replier le journal</Lien></div></div></article>
}

const GESTES_LETTRE: Record<string, string> = { ranger: 'Ranger la lettre', repondre: 'Répondre', proteger: 'Protéger' }
export function Courrier({ e }: { e: Etat }) {
  const [rep, poser] = useState<{ titre: string; t: string } | null>(null), c = e.courrier, x = c && C.courriers.find(k => k.id === c.id)
  if (rep || !c || !x) return <Feuille etroite><h1 class="tit">{rep?.titre ?? 'Courrier'}</h1><p class="intro">{rep?.t ?? 'Rien d’autre aujourd’hui.'}</p><div class="actes"><Lien class="act" vers="bureau">Revenir au bureau</Lien></div></Feuille>
  return <Feuille etroite><h1 class="tit">{c.de}</h1><p class="lettre">{c.texte}</p><div class="actes">{Object.keys(x.gestes).map(g => <button key={g} class={'act' + (g === 'ranger' ? ' sec' : '')} onClick={() => { const r = faire({ type: 'courrier', geste: g }); if (r.retour) poser({ titre: r.retour.titre, t: r.retour.paras.join(' ') }); else aller('bureau') }}>{GESTES_LETTRE[g] ?? maj(g)}</button>)}</div></Feuille>
}
export { nombre, VERBES }
