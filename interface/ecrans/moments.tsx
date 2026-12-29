import { useEffect, useRef, useState } from 'preact/hooks'
import { C, dateDe, dateFr, DEMANDES, demandesOuvertes, GROUPES, interlocuteur, maj, nombre, PERSONNES, seuilCensure, sieges, typo, verdict } from '../../moteur/index.ts'
import type { Etat } from '../../moteur/index.ts'
import { Courbe, Demis, Feuille, Fil, Hemi, Lien, Photo, Portrait, Puces, suiteSieges } from '../composants.tsx'
import { aller, dire, faire, M, passer, revenir } from '../magasin.ts'
import { But, Composeur, Ordres } from './semaine.tsx'
import { Bilan, Cases, Continuer } from './reperes.tsx'
import * as S from '../sauvegarde.ts'
import { euros, fermete, MOIS_COURTS } from '../mots.ts'

// ——— Crise : un jour après l'autre ———
const DISPO = ['Votre journée est finie.', 'Un tiers de la journée.', 'Deux tiers de la journée.', 'Toute la journée.']
const LEVER = { reglee: 'Votre cabinet juge que l’essentiel est fait.', reglee_faible: 'Votre cabinet juge que cela suffit, de justesse.', enlisee: 'Rien ne serait réglé : l’affaire traînerait.', degenere: 'Tout est encore tendu : cela finirait mal.', eteinte: '' }
export function Crise({ e }: { e: Etat }) {
  const c = e.crise, s = c && e.situations.find(x => x.no === c.no)
  useEffect(() => { M.irruption = false; if (s && !s.lu) faire({ type: 'lu', no: s.no }) }, [])
  useEffect(() => { document.getElementById('ecran')!.scrollTop = 0 }, [c?.jour ?? 0])
  if (!c || !s) { const b = [...e.clos].reverse().find(x => x.crise), cle = 'dos:' + b?.no, dits = M.fils.get(cle)?.length; return <Feuille><p class="note9">La cellule est levée</p><h1 class="tit">{b?.titre ?? 'Fin de la cellule de crise'}</h1>{b ? <Bilan e={e} c={b} /> : <div class="actes"><Continuer e={e} /></div>}{!!dits && <details class="ordres"><summary>Relire les dernières heures</summary><Fil cle={cle} /></details>}</Feuille> }
  const cle = 'dos:' + s.no, jours = [...new Set(c.fil.map(f => f.jour))].reverse(), part = c.enveloppe.reste / Math.max(1e-6, c.enveloppe.total), v = verdict(s), pret = v === 'reglee' || v === 'reglee_faible'
  const depeches = (j: number) => c.fil.filter(f => f.jour === j).map((f, i) => <p key={i}><b>{f.h}</b><span>{f.texte}</span></p>)
  return <Feuille><p class="note9">Cellule de crise, jour {c.jour} sur {c.max}</p><h1 class="tit">{s.titre}</h1>
    <div class="cadre-crise"><But e={e} s={s} /><section class="moyens-crise"><h2>Vos moyens</h2><dl><dt>Aujourd’hui</dt><dd><Demis e={e} /> {DISPO[Math.max(0, Math.min(3, Math.floor(c.temps)))]}</dd><dt>Jours</dt><dd><Cases n={c.max - c.jour + 1} max={c.max} libelle={`${c.max - c.jour + 1} jours restants`} /> {c.max === c.jour ? 'C’est le dernier.' : c.max - c.jour === 1 ? 'Encore un après celui-ci.' : `Encore ${c.max - c.jour} après celui-ci.`}</dd><dt>Enveloppe d’urgence</dt><dd><Cases n={Math.ceil(part * 4 - .01)} libelle="Part restante de l’enveloppe" /> {c.enveloppe.reste > .0004 ? `Il reste ${euros(c.enveloppe.reste)}.` : 'Elle est vide.'}</dd><dt>Tension</dt><dd>{maj(fermete(s.tension))}.</dd></dl></section></div>
    <h2>Ce que l’on sait</h2>{s.note.map((t, i) => <p key={i}>{t}</p>)}{s.avis.texte && <p class="marge">{C.conseillers.find(x => x.id === s.avis.conseiller)!.nom} : {s.avis.texte}</p>}
    <div class="depeches"><section><h2>Aujourd’hui</h2>{jours.includes(c.jour) ? depeches(c.jour) : <p><b>8 h</b><span>Rien de neuf dans les dépêches.</span></p>}</section>{jours.some(j => j < c.jour) && <details><summary>Les jours d’avant</summary>{jours.filter(j => j < c.jour).map(j => <section key={j}><h2>Jour {j}</h2>{depeches(j)}</section>)}</details>}</div>
    <Ordres e={e} s={s} /><Fil cle={cle} />
    {c.temps >= 1 ? <Composeur e={e} s={s} cle={cle} /> : <div class="comp"><p class="phrase">Votre journée est finie.</p><p class="note9">{c.jour >= c.max ? 'C’était le dernier jour. La cellule se lèvera ce soir, et vous lirez le bilan.' : 'Le reste se joue demain.'}</p><div class="actes"><button class="act" onClick={passer}>{c.jour >= c.max ? 'Clore la crise et lire le bilan' : 'Passer au lendemain'}</button></div></div>}
    <div class="actes seconds"><button class={'act' + (pret ? '' : ' sec')} onClick={() => faire({ type: 'lever' })}>Lever la cellule et lire le bilan</button><span class="note9">{LEVER[v]}</span></div></Feuille>
}
export function Irruption({ e }: { e: Etat }) {
  const s = M.irruption && e.crise ? e.situations.find(x => x.no === e.crise!.no) : e.alerte !== null && e.alerte !== M.tue ? e.situations.find(x => x.no === e.alerte) : undefined
  if (!s || M.route.nom === 'crise' || (M.route.nom === 'dossier' && M.route.arg === String(s.no))) return null
  const crise = !!e.crise
  return <div class={'irruption' + (crise ? ' crise' : '')} role="alertdialog" aria-label="Dépêche"><div><p class="note9">{crise ? 'Un huissier entre sans frapper.' : 'Dépêche. On glisse une feuille sur votre bureau.'}</p><h2>{s.titre}</h2><p>{s.note[0]}</p></div><div class="actes"><button class="act vin" onClick={() => { if (crise) aller('crise'); else aller('dossier', s.no) }}>{crise ? 'Réunir la cellule de crise' : 'Lire la note'}</button>{!crise && <button class="act sec" onClick={() => { M.tue = s.no; faire({ type: 'lu', no: -1 }) }}>Plus tard</button>}</div></div>
}

// ——— La veille d'une censure, 23 heures ———
const HEURES = ['1 h 30', '0 h 50', '0 h 15', '23 h 40', '23 h 10']
const DISCOURS = [{ id: 'responsabilite', nom: 'Responsabilité', t: 'Demain, dites-vous, il faudra bien que quelqu’un gouverne.' }, { id: 'offensif', nom: 'Offensive', t: 'Vous nommez les contradictions de ceux qui voteront ensemble.' }, { id: 'humble', nom: 'Humilité', t: 'Vous reconnaissez vos erreurs, dans l’ordre.' }]
export function classesVeille(e: Etat): string[] {
  const p = e.motion!.pointage
  return suiteSieges(e, (g, n) => { const h = p.hesitants.filter(d => C.deputes.find(x => x.id === d)!.groupe === g).length, c = Math.max(0, Math.min(n - h, (p.groupes[g] ?? 0))); return Array.from({ length: n }, (_, i) => (i < c ? 'censure' : i < c + h ? 'hesite' : 'socle')) })
}
export function Veille({ e }: { e: Etat }) {
  const m = e.motion!, p = m.pointage, seuil = seuilCensure(e), t = m.texte ? e.textes.find(x => x.id === m.texte) : undefined, bas = p.total - p.marge, haut = p.total + p.marge, [quoi, choisir] = useState<string | undefined>(undefined), d = t ? demandesOuvertes(e, t) : [], x = quoi ? DEMANDES.get(quoi) : undefined
  return <div class="nuit sombre"><div class="horloge"><b>{HEURES[Math.min(4, m.appels)]}</b>{maj(dateFr(e.semaine, 0, true))}<br />Vote demain, 16 heures</div>
    <div class="pan"><h1>Il en faut {seuil}. Ils sont entre {bas} et {haut}.</h1><p>Le compte est d’Odile Fabrègues. {haut < seuil ? 'Elle a rangé son crayon. Elle s’est déjà trompée.' : bas >= seuil ? 'Elle a compté trois fois. Elle préférerait avoir tort.' : 'Elle ne sait pas, et elle déteste cela.'}</p>
      <p class="note9">Motif : {typo(m.motif)}. Motion déposée par {C.groupes[m.auteur]?.le ?? 'l’opposition'}.</p>
      <h2>Ceux qui n’ont pas choisi</h2><ul class="hes">{p.hesitants.map(id => { const i = interlocuteur(e, 'dep:' + id), r = e.rancunes.filter(r => r.ref === 'dep:' + id).at(-1); return <li key={id}><Portrait qui={i} haut={74} nuit pas={2.7} zoom={1.45} /><div><b>{i.nom}</b><small>{C.groupes[i.groupe!]!.court}. {r ? `${maj(r.texte)}.` : i.bio}</small></div><button disabled={m.appels <= 0} onClick={() => aller('appel', 'dep:' + id)}>{M.fils.has('app:dep:' + id) ? 'Rappeler' : 'Appeler'}</button></li> })}</ul>
      <h2>Ceux qui décident pour d’autres</h2><div class="puces">{['ptp', 'tl', 'conservateurs', 'cap'].filter(g => C.groupes[g]?.chef).map(g => <button key={g} disabled={m.appels <= 0} onClick={() => aller('appel', 'chef:' + g)}>{PERSONNES.get(C.groupes[g]!.chef!)!.nom}, {C.groupes[g]!.court}</button>)}</div>
      {d.length > 0 && <><h2>Céder quelque chose dans le texte</h2><Puces nom="Demandes" valeur={quoi} choix={d.map(x => ({ id: x.id, nom: typo(x.nom) }))} change={choisir} />{x && <div class="retour"><p>{typo(`Demandé par ${x.de.map(g => C.groupes[g]!.court).join(', ')}. ${x.cout > 0 ? `Coût : ${nombre(x.cout, 1)} milliards d'euros par an.` : `Rendement : ${nombre(-x.cout, 1)} milliards d'euros par an.`}`)}</p><button class="act" onClick={() => { const r = faire({ type: 'demande', texte: t!.id, id: x.id }); choisir(undefined); dire('veille', { c: r.refus ? 'n' : '', t: r.refus ?? r.retour!.paras.join(' ') }) }}>Céder, par écrit, cette nuit</button></div>}<Fil cle="veille" /></>}
      <h2>Votre discours de demain</h2>{m.discours ? <p>{DISCOURS.find(x => x.id === m.discours)?.t} Le texte est à la frappe.</p> : <div class="puces">{DISCOURS.map(x => <button key={x.id} title={x.t} onClick={() => faire({ type: 'discours', id: x.id })}>{x.nom}</button>)}</div>}
      <div class="pied"><p class="note9">{m.appels > 0 ? `Il reste le temps ${m.appels > 1 ? `de ${['', '', 'deux', 'trois', 'quatre'][m.appels]} appels` : 'd’un appel'}. Après minuit, chaque appel dira surtout que vous avez peur.` : 'Plus personne ne décrochera. Quelqu’un devrait vous le dire.'}</p>
      <button class="act" onClick={passer}>Éteindre la lampe, attendre le vote</button></div></div>
    <div class="leg"><span><i style="background:#DCE5EF" />Censure probable</span><span><i style="background:#E58A97" />Hésitants</span><span><i style="border:1px solid #8ea0bd" />Les autres</span></div></div>
}

// ——— Le vote : les voix tombent une à une ———
export function Vote({ e }: { e: Etat }) {
  const r = e.motion!.resultat!, p = e.motion!.pointage, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, [n, poser] = useState(calme ? r.voix : 0), fini = n >= r.voix, im = useRef(0)
  useEffect(() => { if (calme) return; const t0 = performance.now(), D = 5200, pas = (t: number) => { const k = Math.min(1, (t - t0) / D), x = k < .7 ? k / .7 * .9 : .9 + .1 * (1 - (1 - (k - .7) / .3) ** 2); poser(k >= 1 ? r.voix : Math.floor(r.voix * x)); if (k < 1) im.current = requestAnimationFrame(pas) }; im.current = requestAnimationFrame(pas); return () => cancelAnimationFrame(im.current) }, [])
  let reste = n; const classes = suiteSieges(e, (g, t) => { const v = Math.min(r.groupes[g] ?? 0, Math.max(0, reste)); reste -= r.groupes[g] ?? 0; return Array.from({ length: t }, (_, i) => (i < v ? 'censure' : 'vide')) })
  const attendus = Object.entries(r.deputes).filter(([id, v]) => p.deputes[id] !== (v ? 'pour' : 'contre')).map(([id, v]) => ({ i: interlocuteur(e, 'dep:' + id), v, id, appel: M.fils.has('app:dep:' + id), rang: (M.fils.has('app:dep:' + id) ? 4 : 0) + (p.deputes[id] !== 'hesite' ? 2 : 0) + (v ? 1 : 0) })).sort((a, b) => b.rang - a.rang).slice(0, 7)
  return <div class="vote sombre"><div class="scrutin"><p>{maj(dateFr(e.semaine, 1, true))}, 16 heures</p><p class="compteur" aria-live="off">{n}</p><p aria-live="polite">{fini ? r.tombe ? `voix pour la censure. Il en fallait ${r.seuil}. Le gouvernement est renversé.` : `voix pour la censure. Il en fallait ${r.seuil}. Vous restez.` : `voix. Il en faut ${r.seuil}.`}</p>
      <Hemi sombre classes={classes} libelle={`${n} voix pour la censure`} />{!fini && <button class="act sec" onClick={() => { cancelAnimationFrame(im.current); poser(r.voix) }}>Lire le résultat</button>}</div>
    {fini && <div class="detail"><h2>Par groupe</h2><table><thead><tr><th>Groupe</th><th class="n">Pour la censure</th><th class="n">Sièges</th></tr></thead><tbody>{GROUPES.map(g => <tr key={g}><td>{C.groupes[g]!.nom}</td><td class="n">{r.groupes[g] ?? 0}</td><td class="n">{sieges(e, g)}</td></tr>)}</tbody></table>
      {attendus.length > 0 && <><h2>Ceux que l’on attendait</h2><ul class="lignes">{attendus.map(({ i, v, id, appel }) => <li key={id} class={v ? 'mauvais' : 'bon'}><b>{i.nom}</b>, {C.groupes[i.groupe!]!.court}, {v ? 'a voté la censure' : 'n’a pas voté la censure'}{appel ? v ? ', malgré votre appel' : ', après votre appel' : ''}.</li>)}</ul></>}
      <div class="actes"><button class="act" onClick={passer}>{r.tombe ? 'Rédiger votre lettre de démission' : 'Quitter l’hémicycle'}</button></div></div>}</div>
}

// ——— La fin ———
export function Fin({ e }: { e: Etat }) {
  const f = e.fin!, B = e.barometres, [ins, setIns] = useState<S.Instantane[]>([])
  useEffect(() => { void S.instantanes(M.id).then(l => setIns(l.filter(i => i.semaine < e.semaine).slice(0, 8))) }, [])
  const texte = [`Matignon. ${e.pm.prenom} ${e.pm.nom}, ${f.titre}`, ...f.recit].join('\n\n')
  return <Feuille><p class="note9">{e.pm.prenom} {e.pm.nom}, {e.pm.genre === 'f' ? 'Première ministre' : 'Premier ministre'} du 4 septembre 2028 au {dateFr(f.semaine, f.type === 'censure' ? 1 : 0)}</p><h1 class="tit">{f.titre}</h1>
    {f.recit.map((t, i) => <p key={i} class={i ? '' : 'intro'}>{t}</p>)}
    <Photo scene={f.type === 'censure' ? 'hemicycle' : 'palais'} graine={e.graine % 1000} />
    {B.length > 1 && <Courbe titre="Part des Français qui vous approuvaient, en %" series={[{ nom: 'Vous', valeurs: B.map(b => b.pop), genre: 0 }, { nom: 'Président', valeurs: B.map(b => b.president), genre: 1 }]} etiquettes={B.map(b => MOIS_COURTS[dateDe(b.semaine - 1).getUTCMonth()]!)} longues={B.map(b => maj(dateFr(b.semaine)))} seuil={{ y: 10, nom: 'Seuil, 10' }} source={`Source : baromètre mensuel, ${B.length} vagues.`} />}
    <div class="def"><table><tbody><tr><td>Durée</td><td class="n">{e.semaine} semaines</td></tr><tr><td>Dossiers traités</td><td class="n">{e.faits.filter(x => x.issue && x.modele).length}</td></tr><tr><td>Déficit public</td><td class="n">{nombre(e.v['bu.deficit']!, 1)} %</td></tr><tr><td>Chômage</td><td class="n">{nombre(e.v['ec.chomage']!, 1)} %</td></tr></tbody></table></div>
    <div class="actes"><Lien class="act" vers="depart">Nouvelle partie</Lien><Lien class="act sec" vers="presse">Lire la dernière une</Lien><Lien class="act sec" vers="carnet">Relire votre carnet</Lien><button class="act sec" onClick={ev => { const b = ev.currentTarget; navigator.clipboard?.writeText(texte).then(() => { b.textContent = 'Récit copié' }, () => { b.textContent = 'Copie refusée par le navigateur' }) }}>Copier le récit</button></div>
    {ins.length > 0 && <><h2>Et si…</h2><p>Reprendre plus tôt efface ce qui a suivi.</p><div class="puces">{ins.map(i => <button key={i.cle} onClick={() => void revenir(M.id, i)}>{dateFr(i.semaine)}</button>)}</div></>}</Feuille>
}

