import { useMemo, useState } from 'preact/hooks'
import { aDecider, C, candidats, dateFr, demandesOuvertes, enNegociation, estimer, evaluer, financable, GESTES_CAMPAGNE, GROUPES, INITIATIVES, LIEUX, maj, MINISTRABLES, modele, moyens, negociation, nombre, PERSONNES, reglage, seuilCensure, sieges, statutTexte, temps, typo, voixCensure } from '../../moteur/index.ts'
import type { Etat, Texte, Vent } from '../../moteur/index.ts'
import { Bloc, blocDe, Feuille, Fil, Hemi, Lien, Portrait, Puces, Rang, suiteSieges } from '../composants.tsx'
import { campagne, dire, faire, M } from '../magasin.ts'
import { duree, euros, loyaute, relation } from '../mots.ts'
import { Parole } from './parole.tsx'
import { LigneStatut } from './reperes.tsx'
import { metier } from './debut.tsx'

// ——— Parlement ———
const ETAPES: Record<Texte['etape'], (t: Texte) => string> = {
  arbitrage: t => `En préparation. Dépôt vers le ${dateFr(t.echeance, 0, false, false)}.`, an: t => `À l’Assemblée. Vote vers le ${dateFr(t.echeance, 0, false, false)}.`, senat: () => 'Au Sénat.', cmp: () => 'En commission mixte : sept députés, sept sénateurs, une porte fermée.',
  final: t => `Dernière lecture. Vote vers le ${dateFr(t.echeance, 0, false, false)}.`, fait: () => 'Adopté.', rejete: () => 'Rejeté.',
}
// Ce que la conseillère parlementaire pense de chaque façon de passer le texte (Doux et Moyen).
const AVIS_VOTE: Record<Vent, string> = { passe: 'Le texte serait adopté.', juste: 'À quelques voix près.', tombe: 'Le texte serait rejeté.' }, AVIS_493: Record<Vent, string> = { passe: 'La censure échouerait.', juste: 'Vous jouez votre poste à quelques voix.', tombe: 'La censure passerait. Vous tomberiez.' }
const MANQUE: Record<Vent, string> = { passe: 'Le texte passerait. Vous pouvez encore vous donner de l’air.', juste: 'Le texte se joue à quelques voix. Vous pouvez en gagner.', tombe: 'Il manque des voix. Sans geste, un 49.3 vous ferait tomber et un vote serait perdu.' }
const SENS = { pour: 'plutôt pour', contre: 'plutôt contre', partage: 'partagé' }
export function Parlement({ e, arg }: { e: Etat; arg: string }) {
  const socle = GROUPES.filter(g => blocDe(g) === 'socle').reduce((s, g) => s + sieges(e, g), 0), actifs = e.textes.filter(t => t.etape !== 'rejete' && t.etape !== 'fait'), finis = e.textes.filter(t => t.etape === 'rejete' || t.etape === 'fait'), ordre = [...actifs].sort((a, b) => +(b.id === arg) - +(a.id === arg) || a.echeance - b.echeance)
  // On vient pour un texte précis, ou un vote attend : le texte d'abord, l'hémicycle ensuite.
  const presse = actifs.some(t => t.id === arg) || aDecider(e).length > 0
  const carte = <div class="deux"><div><Hemi classes={suiteSieges(e, (g, n) => Array(n).fill(blocDe(g)))} libelle={`Hémicycle : votre socle, ${socle} sièges`} /><p class="legende"><span><i class="bloc gauche" />Gauche</span><span><i class="bloc pivot" />Sans camp</span><span><i class="bloc socle" />Votre socle</span><span><i class="bloc patriote" />Droite nationale</span></p><p class="note9">Une motion de censure doit réunir {seuilCensure(e)} voix. Seules les voix pour comptent.</p></div>
      <div class="def"><table><thead><tr><th>Groupe</th><th class="n">Sièges</th><th>Relation</th><th>Appeler</th></tr></thead><tbody>{GROUPES.map(g => { const G = C.groupes[g]!; return <tr key={g}><td><Bloc g={g} />{G.nom}</td><td class="n">{sieges(e, g)}</td><td>{relation(e.v['pa.gr.relation:' + g]!)}</td><td>{G.chef ? <Lien vers="appel" arg={'chef:' + g}>{PERSONNES.get(G.chef)!.nom}</Lien> : 'Personne'}</td></tr> })}</tbody></table></div></div>
  const textes = <><h2>Textes en cours</h2>{ordre.length ? ordre.map(t => <FicheTexte key={t.id} e={e} t={t} />) : <p>Aucun texte. Le silence du Parlement est une forme de paix.</p>}
    {finis.length > 0 && <ul class="lignes">{finis.map(t => <li key={t.id}><b>{typo(t.nom)}</b> {ETAPES[t.etape](t)}</li>)}</ul>}</>
  return <Feuille large><h1 class="tit">{presse ? 'Le Parlement' : `Votre socle compte ${socle} sièges sur 577`}</h1>{presse ? <>{textes}<h2>Votre socle : {socle} sièges sur 577</h2>{carte}</> : <>{carte}{textes}</>}
    <Lancer e={e} /></Feuille>
}
function FicheTexte({ e, t }: { e: Etat; t: Texte }) {
  const cle = 'texte:' + t.id, vote = aDecider(e).includes(t), enVote = t.etape === 'an' || t.etape === 'final', d = demandesOuvertes(e, t), [quoi, choisir] = useState<string | undefined>(undefined), choisie = d.find(x => x.id === quoi)
  const x = useMemo(() => (enVote ? estimer(e, t) : null), [t.id, t.etape, t.demandes.length, e.semaine, e.pactes.length])
  const ouvert = enNegociation(e, t), aide = reglage(e).avis !== 'divers', N = useMemo(() => (ouvert ? negociation(e, t) : null), [ouvert, t.id, t.etape, t.demandes.length, e.semaine, e.pactes.length, e.usages.appels?.length])
  const retenir = (id: string) => { const avant = voixCensure(e, t), r = faire({ type: 'demande', texte: t.id, id }); choisir(undefined); if (r.refus) { dire(cle, { c: 'n', t: r.refus }); return } const u = M.e!.textes.find(x => x.id === t.id), apres = u && enVote ? voixCensure(M.e!, u) : avant; dire(cle, { c: '', t: r.retour!.paras.join(' ') }, ...(enVote ? [{ c: 'c' as const, t: apres < avant ? `Odile Fabrègues : « La censure perd environ ${avant - apres} voix. »` : 'Odile Fabrègues : « Cela ne change presque rien au compte. »' }] : [])) }
  return <section class="texte"><h3>{typo(t.nom)}</h3><LigneStatut s={statutTexte(e, t)} />{(t.etape === 'cmp' || t.etape === 'arbitrage') && <p>{ETAPES[t.etape](t)}</p>}{t.etape === 'arbitrage' && <div class="actes"><Lien class="act" vers="budget">{e.copie ? 'Revoir la copie' : 'Préparer la copie'}</Lien></div>}
    {x && <><p>Odile Fabrègues, votre conseillère parlementaire, compte entre {x.pour[0]} et {x.pour[1]} voix pour, entre {x.contre[0]} et {x.contre[1]} contre. Avec un 49.3, la censure réunirait entre {x.motion[0]} et {x.motion[1]} voix. Il en faudrait {x.seuil}.</p>
      <details><summary>Position des groupes</summary><ul class="colonnes">{GROUPES.map(g => <li key={g}><Bloc g={g} />{C.groupes[g]!.court} : {SENS[x.groupes[g]!]}</li>)}</ul></details></>}
    {N && (N.vent !== 'passe' || vote) && <div class="voix"><h4>Trouver des voix</h4><p>{MANQUE[N.vent]}</p>
      {aide && N.demandes.length > 0 && <><p class="note9">Ce qui en rapporte le plus, une demi-journée chacun :</p><div class="puces">{N.demandes.slice(0, 3).map(({ d }) => <button key={d.id} disabled={temps(e) < .5} onClick={() => retenir(d.id)}>{typo(maj(d.nom))}{d.cout > 0 ? `, ${nombre(d.cout, 1)} Md€` : ''}</button>)}</div></>}
      {N.chefs.length > 0 && <p class="appels">Ceux qui peuvent encore changer d’avis : {N.chefs.map((g, i) => <span key={g}>{i > 0 && ', '}<Lien vers="appel" arg={'chef:' + g}>{PERSONNES.get(C.groupes[g]!.chef!)!.nom}</Lien> ({C.groupes[g]!.court})</span>)}.</p>}
      {!vote && <div class="actes"><button class="act sec" onClick={() => faire({ type: 'laisser_texte', texte: t.id })}>{t.revu === e.semaine ? 'Reprendre la négociation' : 'Laisser ce texte pour l’instant'}</button></div>}</div>}
    {t.demandes.length > 0 && <p>Vous avez retenu : {t.demandes.map(i => typo(C.demandes.find(d => d.id === i)!.nom)).join(' ; ')}.</p>}
    {d.length > 0 && t.type !== 'loi' && <details open={vote}><summary>Ce que les groupes demandent</summary><Puces nom="Demandes" valeur={quoi} choix={d.map(x => ({ id: x.id, nom: typo(x.nom) }))} change={choisir} />
      {choisie && <div class="retour"><p>{typo(`Demandé par ${choisie.de.map(g => C.groupes[g]!.court).join(', ')}. ${choisie.cout > 0 ? `Coût : ${nombre(choisie.cout, 1)} milliards d'euros par an.` : `Rendement : ${nombre(-choisie.cout, 1)} milliards d'euros par an.`}`)}</p><div class="actes"><button class="act" disabled={temps(e) < .5} onClick={() => retenir(choisie.id)}>Retenir cette demande</button></div></div>}</details>}
    <Fil cle={cle} />
    {vote && <div class="moyens">{moyens(e, t).map(m => <button key={m.id} class="choix" onClick={() => { const r = faire({ type: 'texte', texte: t.id, moyen: m.id }); dire(cle, r.refus ? { c: 'n', t: r.refus } : { c: '', t: r.decision!.retour }, ...(r.decision?.scrutin ? [{ c: 'c' as const, t: `${r.decision.scrutin.pour} voix pour, ${r.decision.scrutin.contre} contre, ${r.decision.scrutin.abstention} abstentions.` }] : [])) }}><h3>{typo(m.nom)}</h3><p>{typo(m.note)}</p>{aide && N && (m.id === 'vote' || m.id === '493') && <p class={'avis-vote ' + (m.id === 'vote' ? N.vote : N.censure)}>{m.id === 'vote' ? AVIS_VOTE[N.vote] : AVIS_493[N.censure]}</p>}{aide && m.id === 'delai' && <p class="avis-vote passe">Ni vote ni censure cette semaine. Le texte reviendra.</p>}</button>)}</div>}</section>
}
export function Lancer({ e }: { e: Etat }) {
  const R = C.reformes, [x, setX] = useState({ id: R.reformes[0]!.id, orientation: R.reformes[0]!.orientations[0]!.id, portee: 'nette', voie: 'loi' }), r = R.reformes.find(y => y.id === x.id)!, o = r.orientations.find(y => y.id === x.orientation) ?? r.orientations[0]!, v = R.voies.find(y => y.id === x.voie)!, p = R.portees.find(y => y.id === x.portee)!
  const simple = reglage(e).budget === 'essentiel', trop = v.max && p.force > R.portees.find(y => y.id === v.max)!.force, cout = o.cout * p.force * v.effet, demande = { ...x, orientation: o.id }
  return <><h2>Lancer une réforme</h2><p>{simple ? 'Un sujet, une direction. Les groupes jugeront.' : 'Un sujet, une direction, une portée, une voie. Les groupes jugent les quatre.'}</p><Fil cle="reforme" />
    <div class="comp"><Rang nom="Sujet"><Puces nom="Sujet" valeur={x.id} choix={R.reformes} change={id => setX({ ...x, id, orientation: R.reformes.find(y => y.id === id)!.orientations[0]!.id })} /></Rang>
      <Rang nom="Direction"><Puces nom="Direction" valeur={o.id} choix={r.orientations.map(y => ({ id: y.id, nom: typo(y.nom) }))} change={orientation => setX({ ...x, orientation })} /></Rang>
      {!simple && <><Rang nom="Portée"><Puces nom="Portée" valeur={x.portee} choix={R.portees} change={portee => setX({ ...x, portee })} /></Rang>
      <Rang nom="Voie"><Puces nom="Voie" valeur={x.voie} choix={R.voies} change={voie => setX({ ...x, voie })} /></Rang></>}
      <p class="phrase">{typo(`Vous lancez une réforme ${p.nom} : ${r.nom.toLowerCase()}, ${o.nom}, ${v.phrase}.`)}</p>
      <p class="note9">{trop ? 'Un décret ne peut pas aller si loin. Il faut une loi.' : `Cela prend ${duree(v.cout)}, puis environ ${Math.max(1, Math.round(v.semaines / 4.35))} mois. ${Math.abs(cout) < .15 ? 'Presque neutre pour les comptes.' : cout > 0 ? `Coût annuel : ${euros(cout)}.` : `Gain annuel attendu : ${euros(-cout)}.`}`}</p>
      <div class="actes"><button class="act" disabled={!!trop || temps(e) < v.cout} onClick={() => { const s = faire({ type: 'reforme', reforme: demande }); dire('reforme', { c: s.refus ? 'n' : '', t: s.refus ?? s.retour!.paras.join(' ') }) }}>{temps(e) < v.cout ? 'Pas assez de temps' : 'Lancer la réforme'}</button></div></div></>
}

// ——— Initiatives ———
export function Agir({ e }: { e: Etat }) {
  const F = [...new Set(C.initiatives.initiatives.map(i => i.famille))], dispo = C.initiatives.initiatives.filter(i => !i.si || evaluer(e, i.si, { famille: 'politique' })), fams = F.filter(f => dispo.some(i => i.famille === f)), [voulue, setFam] = useState(fams[0]!), fam = fams.includes(voulue) ? voulue : fams[0]!, [id, setId] = useState(dispo.find(i => i.famille === fams[0])!.id), [cibles, setC] = useState<Record<string, string>>({})
  const i = dispo.find(x => x.id === id && x.famille === fam) ?? dispo.find(x => x.famille === fam)!, lieux = [...new Set([...e.situations.map(s => s.lieu).filter(Boolean) as string[], ...[...LIEUX.keys()]])]
  const choix = i.cible === 'theme' ? Object.entries(C.themes).map(([id, t]) => ({ id, nom: t.nom })) : i.cible === 'groupe' ? GROUPES.map(id => ({ id, nom: C.groupes[id]!.court })) : i.cible === 'pays' ? C.pays.map(p => ({ id: p.id, nom: p.nom })) : i.cible === 'territoire' ? lieux.map(id => ({ id, nom: LIEUX.get(id)!.nom })) : []
  const cible = cibles[i.cible] ?? choix[0]?.id, agir = () => { const r = faire({ type: 'initiative', id: i.id, ...(cible ? { cible } : {}) }); dire('agir', { c: 'v', t: `${typo(i.nom)}${cible ? ` : ${choix.find(c => c.id === cible)!.nom}` : ''}.` }, ...(r.refus ? [{ c: 'n' as const, t: r.refus }] : [...r.retour!.paras.map((t, k) => ({ c: (k ? 'c' : '') as 'c' | '', t })), { c: 'r' as const, t: '', r }])) }
  const recents = (e.usages['ini:' + i.id] ?? []).filter(w => w > e.semaine - 8).length, trop = temps(e) < i.cout
  return <Feuille>{e.campagne && <><h1 class="tit">Campagne : vote dans {e.campagne.semaines} {e.campagne.semaines > 1 ? 'semaines' : 'semaine'}</h1><p class="intro">Le président a dissous l’Assemblée. Vous restez au travail, et en campagne.</p><div class="moyens">{GESTES_CAMPAGNE.map(g => <button key={g.id} class="choix" disabled={temps(e) < g.cout} onClick={() => { const r = campagne(g.id); dire('campagne', { c: r.refus ? 'n' : '', t: r.refus ?? `${r.retour!.titre}. ${r.retour!.paras[0]}` }) }}><h3>{typo(g.nom)}</h3><p>{typo(g.note)}</p><p class="note9">{maj(duree(g.cout))}</p></button>)}</div><Fil cle="campagne" /></>}
    <h1 class="tit">Que faites-vous, sans qu’on vous l’ait demandé ?</h1><p class="intro">Une initiative ne répond à aucun dossier. Elle change le climat, un peu, ou pas.</p><Fil cle="agir" />
    <div class="comp"><Rang nom="Vous voulez"><div><div class="familles" role="group" aria-label="Façons d’agir">{fams.map(f => <button key={f} aria-pressed={f === fam} onClick={() => { setFam(f); setId(dispo.find(x => x.famille === f)!.id) }}>{f}</button>)}</div><Puces nom="Initiative" valeur={i.id} choix={dispo.filter(x => x.famille === fam).map(x => ({ id: x.id, nom: typo(x.nom) }))} change={setId} /></div></Rang>
      {choix.length > 0 && <Rang nom={{ theme: 'Sujet', groupe: 'Avec', pays: 'Avec', territoire: 'Où' }[i.cible]!}>{choix.length > 14 ? <select value={cible} onChange={x => setC({ ...cibles, [i.cible]: x.currentTarget.value })} aria-label="Lieu">{choix.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</select> : <Puces nom="Cible" valeur={cible} choix={choix} change={x => setC({ ...cibles, [i.cible]: x })} />}</Rang>}
      <p class="phrase">{typo(i.note)}</p><p class="note9">Cela prend {duree(i.cout)}.{i.argent && i.argent > .01 ? ` Coût : ${euros(i.argent)}. ${{ oui: 'L’État peut le payer.', juste: 'Cela prend une bonne part de ce qui reste.', non: 'Vous n’avez pas cet argent : il s’ajoutera au déficit.' }[financable(e, i.argent)]}` : ''}{recents ? ` Vous l’avez déjà fait ${recents > 1 ? `${recents} fois` : 'une fois'} ces deux derniers mois. Cela s’use.` : ''}</p>
      <div class="actes"><button class="act" disabled={trop} onClick={agir}>{trop ? 'Pas assez de temps' : 'Le faire'}</button><Lien class="act sec" vers="parlement">Lancer une réforme</Lien></div></div></Feuille>
}

// ——— Équipe ———
export function Equipe({ e, arg }: { e: Etat; arg: string }) {
  const [rempl, ouvrir] = useState(false), poste = C.postes.find(p => p.id === arg)
  if (poste) {
    const m = MINISTRABLES.get(e.ministres[poste.id]!)!, affaire = e.situations.find(s => s.poste === poste.id && ['risque', 'faible'].includes(modele(s).poste ?? '')), l = candidats(e, poste.id).slice(0, 4), libre = e.mode === 'mois' && temps(e) >= 1
    return <div class="appel"><div class="port"><Portrait qui={m} pas={5.2} /></div><div class="conv"><h1>{m.nom}</h1><p>{poste.nom}. {maj(metier(m))}.</p><p>{m.bio}</p><p>{m.note}</p>
      <p class="marge">Hortense Vial : « {maj(loyaute(e.v['ex.min.loyaute:' + poste.id]!))}, pour ce que j’en vois. {e.v['ex.min.ambition:' + poste.id]! > 65 ? 'Pense à la suite, plus souvent qu’au ministère.' : 'Travaille, et le dit peu.'}{affaire ? ' L’affaire en cours lui colle à la peau.' : e.enquetes.some(x => x.cible === poste.id) ? ' Un journaliste pose des questions sur son passé.' : ''} »</p><Fil cle={'min:' + poste.id} />
      <div class="actes"><Lien class="act" vers="appel" arg={'min:' + poste.id}>Lui parler</Lien><button class="act sec" disabled={!libre} onClick={() => ouvrir(!rempl)}>{libre ? 'Changer de ministre' : 'Pas le temps de remanier'}</button><Lien class="act sec" vers="equipe">Toute l’équipe</Lien></div>
      {e.mode === 'mois' && <><h2>Son budget</h2><p>Ses demandes et vos réponses sont dans <Lien vers="budget" arg={poste.id}>la copie du budget</Lien>.</p><Parole e={e} poste={poste.id} nom={m.nom} cle={'min:' + poste.id} /></>}
      {rempl && <><h2>Qui à la place ?</h2><p>Remanier prend une demi-journée, et du crédit auprès de vos alliés.</p><div class="trois serre">{l.map(c => <button key={c.id} class="choix" onClick={() => { const r = faire({ type: 'remanier', poste: poste.id, ministre: c.id }); ouvrir(false); dire('min:' + poste.id, { c: r.refus ? 'n' : '', t: r.refus ?? r.retour!.paras.join(' ') }) }}><Portrait qui={c} haut={170} /><h3>{c.nom}</h3><p>{metier(c)}</p><p>{c.bio}</p><p>{c.note}</p></button>)}</div></>}</div></div>
  }
  return <Feuille large><h1 class="tit">Votre équipe</h1><h2>Le gouvernement</h2><ul class="annuaire">{C.postes.map(p => { const m = MINISTRABLES.get(e.ministres[p.id]!)!; return <li key={p.id}><Lien vers="equipe" arg={p.id}><Portrait qui={m} haut={132} zoom={1.3} pas={3.4} /><span><b>{m.nom}</b><span>{p.nom}</span><i>{maj(loyaute(e.v['ex.min.loyaute:' + p.id]!))}</i></span></Lien></li> })}</ul>
    <h2>Votre cabinet</h2><ul class="annuaire fixe">{C.conseillers.map(c => { const p = C.personnes.find(x => x.id === c.id)!; return <li key={c.id}><div><Portrait qui={p} haut={132} zoom={1.3} pas={3.4} /><span><b>{p.nom}</b><span>{p.role}</span><i>{typo(p.bio)}</i></span></div></li> })}</ul></Feuille>
}
export { INITIATIVES }
