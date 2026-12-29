import { useMemo, useState } from 'preact/hooks'
import { aDecider, avisHautConseil, C, candidats, compter, dateFr, demandesOuvertes, estimer, evaluer, GESTES_CAMPAGNE, GROUPES, INITIATIVES, LIEUX, maj, MINISTRABLES, modele, moyens, nombre, PERSONNES, seuilCensure, sieges, temps, typo } from '../../moteur/index.ts'
import type { Curseur, Etat, Texte } from '../../moteur/index.ts'
import { Bloc, blocDe, Feuille, Fil, Hemi, Lien, Portrait, Puces, Rang, suiteSieges } from '../composants.tsx'
import { campagne, dire, faire } from '../magasin.ts'
import { conseil, duree, euros, loyaute, relation, signe } from '../mots.ts'
import { metier } from './debut.tsx'

// ——— Parlement ———
const ETAPES: Record<Texte['etape'], (t: Texte) => string> = {
  arbitrage: t => `En préparation. Dépôt la semaine du ${dateFr(t.echeance, 0, false, false)}.`, an: t => `À l’Assemblée. Vote la semaine du ${dateFr(t.echeance, 0, false, false)}.`, senat: () => 'Au Sénat.', cmp: () => 'En commission mixte : sept députés, sept sénateurs, une porte fermée.',
  final: t => `Dernière lecture. Vote la semaine du ${dateFr(t.echeance, 0, false, false)}.`, fait: () => 'Adopté.', rejete: () => 'Rejeté.',
}
const SENS = { pour: 'plutôt pour', contre: 'plutôt contre', partage: 'partagé' }
export function Parlement({ e, arg }: { e: Etat; arg: string }) {
  const socle = GROUPES.filter(g => blocDe(g) === 'socle').reduce((s, g) => s + sieges(e, g), 0), actifs = e.textes.filter(t => t.etape !== 'rejete' && t.etape !== 'fait'), finis = e.textes.filter(t => t.etape === 'rejete' || t.etape === 'fait'), ordre = [...actifs].sort((a, b) => +(b.id === arg) - +(a.id === arg) || a.echeance - b.echeance)
  return <Feuille large><h1 class="tit">Votre socle compte {socle} sièges sur 577</h1>
    <div class="deux"><div><Hemi classes={suiteSieges(e, (g, n) => Array(n).fill(blocDe(g)))} libelle={`Hémicycle : votre socle, ${socle} sièges`} /><p class="legende"><span><i class="bloc gauche" />Gauche</span><span><i class="bloc pivot" />Sans camp</span><span><i class="bloc socle" />Votre socle</span><span><i class="bloc patriote" />Droite nationale</span></p><p class="note9">Une motion de censure doit réunir {seuilCensure(e)} voix. Seules les voix pour comptent.</p></div>
      <div class="def"><table><thead><tr><th>Groupe</th><th class="n">Sièges</th><th>Relation</th><th>Appeler</th></tr></thead><tbody>{GROUPES.map(g => { const G = C.groupes[g]!; return <tr key={g}><td><Bloc g={g} />{G.nom}</td><td class="n">{sieges(e, g)}</td><td>{relation(e.v['pa.gr.relation:' + g]!)}</td><td>{G.chef ? <Lien vers="appel" arg={'chef:' + g}>{PERSONNES.get(G.chef)!.nom}</Lien> : 'Personne'}</td></tr> })}</tbody></table></div></div>
    <h2>Textes en cours</h2>{ordre.length ? ordre.map(t => <FicheTexte key={t.id} e={e} t={t} />) : <p>Aucun texte. Le silence du Parlement est une forme de paix.</p>}
    {finis.length > 0 && <ul class="lignes">{finis.map(t => <li key={t.id}><b>{typo(t.nom)}</b> {ETAPES[t.etape](t)}</li>)}</ul>}
    <Lancer e={e} /></Feuille>
}
function FicheTexte({ e, t }: { e: Etat; t: Texte }) {
  const cle = 'texte:' + t.id, vote = aDecider(e).includes(t), enVote = t.etape === 'an' || t.etape === 'final', d = demandesOuvertes(e, t), [quoi, choisir] = useState<string | undefined>(undefined), choisie = d.find(x => x.id === quoi)
  const x = useMemo(() => (enVote ? estimer(e, t) : null), [t.id, t.etape, t.demandes.length, e.semaine, e.pactes.length])
  return <section class="texte"><h3>{typo(t.nom)}</h3><p>{ETAPES[t.etape](t)}{t.etape === 'arbitrage' && <> <Lien vers="budget">Préparer le budget</Lien></>}</p>
    {x && <><p>Odile Fabrègues, votre conseillère parlementaire, compte entre {x.pour[0]} et {x.pour[1]} voix pour, entre {x.contre[0]} et {x.contre[1]} contre. Avec un 49.3, la censure réunirait entre {x.motion[0]} et {x.motion[1]} voix. Il en faudrait {x.seuil}.</p>
      <details><summary>Position des groupes</summary><ul class="colonnes">{GROUPES.map(g => <li key={g}><Bloc g={g} />{C.groupes[g]!.court} : {SENS[x.groupes[g]!]}</li>)}</ul></details></>}
    {t.demandes.length > 0 && <p>Vous avez retenu : {t.demandes.map(i => typo(C.demandes.find(d => d.id === i)!.nom)).join(' ; ')}.</p>}
    {d.length > 0 && t.type !== 'loi' && <details open={vote}><summary>Ce que les groupes demandent</summary><Puces nom="Demandes" valeur={quoi} choix={d.map(x => ({ id: x.id, nom: typo(x.nom) }))} change={choisir} />
      {choisie && <div class="retour"><p>{typo(`Demandé par ${choisie.de.map(g => C.groupes[g]!.court).join(', ')}. ${choisie.cout > 0 ? `Coût : ${nombre(choisie.cout, 1)} milliards d'euros par an.` : `Rendement : ${nombre(-choisie.cout, 1)} milliards d'euros par an.`}`)}</p><div class="actes"><button class="act" disabled={temps(e) < .5} onClick={() => { const r = faire({ type: 'demande', texte: t.id, id: choisie.id }); choisir(undefined); dire(cle, r.refus ? { c: 'n', t: r.refus } : { c: '', t: r.retour!.paras.join(' ') }) }}>Retenir cette demande</button></div></div>}</details>}
    <Fil cle={cle} />
    {vote && <div class="moyens">{moyens(e, t).map(m => <button key={m.id} class="choix" onClick={() => { const r = faire({ type: 'texte', texte: t.id, moyen: m.id }); dire(cle, r.refus ? { c: 'n', t: r.refus } : { c: '', t: r.decision!.retour }, ...(r.decision?.scrutin ? [{ c: 'c' as const, t: `${r.decision.scrutin.pour} voix pour, ${r.decision.scrutin.contre} contre, ${r.decision.scrutin.abstention} abstentions.` }] : [])) }}><h3>{typo(m.nom)}</h3><p>{typo(m.note)}</p></button>)}</div>}</section>
}
export function Lancer({ e }: { e: Etat }) {
  const R = C.reformes, [x, setX] = useState({ id: R.reformes[0]!.id, orientation: R.reformes[0]!.orientations[0]!.id, portee: 'nette', voie: 'loi' }), r = R.reformes.find(y => y.id === x.id)!, o = r.orientations.find(y => y.id === x.orientation) ?? r.orientations[0]!, v = R.voies.find(y => y.id === x.voie)!, p = R.portees.find(y => y.id === x.portee)!
  const trop = v.max && p.force > R.portees.find(y => y.id === v.max)!.force, cout = o.cout * p.force * v.effet, demande = { ...x, orientation: o.id }
  return <><h2>Lancer une réforme</h2><p>Un sujet, une direction, une portée, une voie. Les groupes jugent les quatre.</p><Fil cle="reforme" />
    <div class="comp"><Rang nom="Sujet"><Puces nom="Sujet" valeur={x.id} choix={R.reformes} change={id => setX({ ...x, id, orientation: R.reformes.find(y => y.id === id)!.orientations[0]!.id })} /></Rang>
      <Rang nom="Direction"><Puces nom="Direction" valeur={o.id} choix={r.orientations.map(y => ({ id: y.id, nom: typo(y.nom) }))} change={orientation => setX({ ...x, orientation })} /></Rang>
      <Rang nom="Portée"><Puces nom="Portée" valeur={x.portee} choix={R.portees} change={portee => setX({ ...x, portee })} /></Rang>
      <Rang nom="Voie"><Puces nom="Voie" valeur={x.voie} choix={R.voies} change={voie => setX({ ...x, voie })} /></Rang>
      <p class="phrase">{typo(`Vous lancez une réforme ${p.nom} : ${r.nom.toLowerCase()}, ${o.nom}, ${v.phrase}.`)}</p>
      <p class="note9">{trop ? 'Un décret ne peut pas aller si loin. Il faut une loi.' : `Cela prend ${duree(v.cout)}, puis environ ${v.semaines} semaines. ${Math.abs(cout) < .15 ? 'Presque neutre pour les comptes.' : cout > 0 ? `Coût annuel : ${euros(cout)}.` : `Gain annuel attendu : ${euros(-cout)}.`}`}</p>
      <div class="actes"><button class="act" disabled={!!trop || temps(e) < v.cout} onClick={() => { const s = faire({ type: 'reforme', reforme: demande }); dire('reforme', { c: s.refus ? 'n' : '', t: s.refus ?? s.retour!.paras.join(' ') }) }}>{temps(e) < v.cout ? 'Pas assez de temps' : 'Lancer la réforme'}</button></div></div></>
}

// ——— Budget ———
const REMARQUE = (d: number, sans: number) => (d < sans - 1.1 ? '« C’est beaucoup. On vous croira à Bruxelles, on vous attendra à la gare. »' : d < sans - .6 ? '« C’est tenable. Personne n’aimera, chacun comprendra. »' : d < sans - .2 ? '« C’est un effort modeste. Les prêteurs savent lire. »' : d <= sans + .05 ? '« Vous ne changez rien. Le déficit, lui, continue. »' : '« Le déficit augmente. Je note la date, on me la demandera. »')
export function Budget({ e }: { e: Etat }) {
  const plf = e.textes.find(t => t.type === 'plf' && t.etape === 'arbitrage'), plfss = e.textes.find(t => t.type === 'plfss' && t.etape === 'arbitrage'), b = e.budget, c = compter(e, b, e.textes), h = e.histoire
  if (!plf && !plfss) return <Feuille><h1 class="tit">{e.textes.some(t => t.type !== 'loi' && t.etape !== 'fait' && t.etape !== 'rejete') ? 'Les budgets sont au Parlement' : 'Pas de budget en préparation'}</h1>
    <p class="intro">{e.textes.some(t => t.type !== 'loi' && t.etape !== 'fait' && t.etape !== 'rejete') ? <>Vos arbitrages sont déposés. La suite se joue <Lien vers="parlement">au Parlement</Lien>.</> : 'La préparation commence en septembre. D’ici là, chaque enveloppe promise s’ajoute au déficit.'}</p>
    <div class="def"><table><tbody><tr><td>Déficit public, en % de la richesse nationale</td><td class="n">{nombre(h['bu.deficit']?.at(-1) ?? e.v['bu.deficit']!, 1)}</td></tr><tr><td>Dette publique, en %</td><td class="n">{nombre(h['bu.dette']?.at(-1) ?? e.v['bu.dette']!, 1)}</td></tr><tr><td>Taux de l’emprunt à dix ans, en %</td><td class="n">{nombre(e.v['ec.taux']!, 2)}</td></tr><tr><td>Crédits gelés, en milliards d’euros</td><td class="n">{nombre(e.v['bu.gels']!, 1)}</td></tr></tbody></table></div>
    <p>{maj(conseil('budget').nom)}, votre conseiller budget : {e.v['bu.regime']! > 0 ? '« Nous vivons sous loi spéciale. L’État paie ce qui est dû, et rien de neuf. »' : '« Un crédit gelé est une dépense qui boude. »'}</p><div class="actes"><Lien class="act" vers="agir">Geler ou dégeler des crédits</Lien></div></Feuille>
  const choix = (r: Curseur) => r.crans.map((n, i) => ({ id: n, nom: typo(r.libelles[i]!) })), pose = (volet: 'recettes' | 'secu' | 'missions', id: string, valeur: number) => { faire({ type: 'budget', volet, id, valeur }) }
  const faches = Object.entries(c.cats).filter(([, x]) => x < -1.1).sort((a, z) => a[1] - z[1]).slice(0, 2).map(([k]) => 'les ' + C.categories[k]!.court), pas = (m: number) => (m > 45 ? .5 : m > 15 ? .3 : m > 8 ? .2 : .1)
  return <Feuille large><h1 class="tit">Préparer les budgets de {(plf ?? plfss)!.annee}</h1><p class="intro">{plf ? `Le budget de l’État part la semaine du ${dateFr(plf.echeance, 0, false, false)}. ` : 'Le budget de l’État est déposé. '}{plfss ? `Celui de la Sécurité sociale, la semaine du ${dateFr(plfss.echeance, 0, false, false)}. ` : 'Celui de la Sécurité sociale est déposé. '}Vos choix restent ouverts jusque-là. Ils ne prennent pas de temps, seulement des nuits.</p>
    <div class="budget"><div><h2>Recettes de l’État</h2>{C.recettes.map(r => <div class="ligne-budget" key={r.id}><span>{r.nom}</span>{plf ? <Puces nom={r.nom} valeur={b.recettes[r.id]} choix={choix(r)} change={v => pose('recettes', r.id, v)} /> : <em>{r.libelles[r.crans.indexOf(b.recettes[r.id]!)]}</em>}</div>)}
      <h2>Sécurité sociale</h2>{C.secu.map(r => <div class="ligne-budget" key={r.id}><span>{r.nom}</span>{plfss ? <Puces nom={r.nom} valeur={b.secu[r.id]} choix={choix(r)} change={v => pose('secu', r.id, v)} /> : <em>{r.libelles[r.crans.indexOf(b.secu[r.id]!)]}</em>}</div>)}
      <h2>Dépenses de l’État</h2><div class="def"><table class="missions"><thead><tr><th>Mission</th><th class="n">Crédits, en milliards</th><th class="n">Variation</th><th /></tr></thead><tbody>{Object.entries(C.missions).map(([k, m]) => { const x = b.missions[k]!, base = e.v['bu.missions:' + k] ?? m.montant, p = pas(m.montant), max = m.montant * .12; return <tr key={k}><td>{m.nom}</td><td class="n">{nombre(base + x, 1)}</td><td class="n">{x ? signe(x, 1) : '0'}</td><td class="pm"><button disabled={!plf || x - p < -max} aria-label={`Réduire : ${m.nom}`} onClick={() => pose('missions', k, Math.round((x - p) * 10) / 10)}>−</button><button disabled={!plf || x + p > max} aria-label={`Augmenter : ${m.nom}`} onClick={() => pose('missions', k, Math.round((x + p) * 10) / 10)}>+</button></td></tr> })}</tbody></table></div></div>
      <aside class="compte"><h2>Ce que cela donne</h2><p class="gros">{nombre(c.deficit, 1)} %</p><p>de déficit prévu l’an prochain. Sans rien changer, il serait de {nombre(c.deficitSansRien, 1)} %.</p>
        <table><tbody><tr><td>Recettes nouvelles</td><td class="n">{nombre(c.nouvelles, 1)} Md€</td></tr><tr><td>Économies</td><td class="n">{nombre(c.economies, 1)} Md€</td></tr><tr><td>Effort total</td><td class="n">{nombre(c.effortMd, 1)} Md€</td></tr></tbody></table>
        <p>Le Haut Conseil des finances publiques dirait : « {avisHautConseil(e, c)} ».</p><p class="marge">Lucien Astruc : {REMARQUE(c.deficit, c.deficitSansRien)}{faches.length > 0 && ` Il s’attend à entendre ${faches.join(' et ')}.`}</p><p class="note9">Chaque groupe jugera aussi l’esprit du texte. Leurs demandes sont <Lien vers="parlement">au Parlement</Lien>.</p></aside></div></Feuille>
}

// ——— Initiatives ———
export function Agir({ e }: { e: Etat }) {
  const F = C.leviers.familles, dispo = C.initiatives.initiatives.filter(i => !i.si || evaluer(e, i.si, { famille: 'politique' })), fams = F.filter(f => dispo.some(i => i.famille === f)), [voulue, setFam] = useState(fams[0]!), fam = fams.includes(voulue) ? voulue : fams[0]!, [id, setId] = useState(dispo.find(i => i.famille === fams[0])!.id), [cibles, setC] = useState<Record<string, string>>({})
  const i = dispo.find(x => x.id === id && x.famille === fam) ?? dispo.find(x => x.famille === fam)!, lieux = [...new Set([...e.situations.map(s => s.lieu).filter(Boolean) as string[], ...[...LIEUX.keys()]])]
  const choix = i.cible === 'theme' ? Object.entries(C.themes).map(([id, t]) => ({ id, nom: t.nom })) : i.cible === 'groupe' ? GROUPES.map(id => ({ id, nom: C.groupes[id]!.court })) : i.cible === 'pays' ? C.pays.map(p => ({ id: p.id, nom: p.nom })) : i.cible === 'territoire' ? lieux.map(id => ({ id, nom: LIEUX.get(id)!.nom })) : []
  const cible = cibles[i.cible] ?? choix[0]?.id, agir = () => { const r = faire({ type: 'initiative', id: i.id, ...(cible ? { cible } : {}) }); dire('agir', { c: 'v', t: `${typo(i.nom)}${cible ? ` : ${choix.find(c => c.id === cible)!.nom}` : ''}.` }, ...(r.refus ? [{ c: 'n' as const, t: r.refus }] : r.retour!.paras.map((t, k) => ({ c: (k ? 'c' : '') as 'c' | '', t })))) }
  const recents = (e.usages['ini:' + i.id] ?? []).filter(w => w > e.semaine - 8).length, trop = temps(e) < i.cout
  return <Feuille>{e.campagne && <><h1 class="tit">Campagne : vote dans {e.campagne.semaines} {e.campagne.semaines > 1 ? 'semaines' : 'semaine'}</h1><p class="intro">Le président a dissous l’Assemblée. Vous restez au travail, et en campagne.</p><div class="moyens">{GESTES_CAMPAGNE.map(g => <button key={g.id} class="choix" disabled={temps(e) < g.cout} onClick={() => { const r = campagne(g.id); dire('campagne', { c: r.refus ? 'n' : '', t: r.refus ?? `${r.retour!.titre}. ${r.retour!.paras[0]}` }) }}><h3>{typo(g.nom)}</h3><p>{typo(g.note)}</p><p class="note9">{maj(duree(g.cout))}</p></button>)}</div><Fil cle="campagne" /></>}
    <h1 class="tit">Que faites-vous, sans qu’on vous l’ait demandé ?</h1><p class="intro">Une initiative ne répond à aucun dossier. Elle change le climat, un peu, ou pas.</p><Fil cle="agir" />
    <div class="comp"><Rang nom="Vous voulez"><div><div class="familles" role="group" aria-label="Façons d’agir">{fams.map(f => <button key={f} aria-pressed={f === fam} onClick={() => { setFam(f); setId(dispo.find(x => x.famille === f)!.id) }}>{f}</button>)}</div><Puces nom="Initiative" valeur={i.id} choix={dispo.filter(x => x.famille === fam).map(x => ({ id: x.id, nom: typo(x.nom) }))} change={setId} /></div></Rang>
      {choix.length > 0 && <Rang nom={{ theme: 'Sujet', groupe: 'Avec', pays: 'Avec', territoire: 'Où' }[i.cible]!}>{choix.length > 14 ? <select value={cible} onChange={x => setC({ ...cibles, [i.cible]: x.currentTarget.value })} aria-label="Lieu">{choix.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}</select> : <Puces nom="Cible" valeur={cible} choix={choix} change={x => setC({ ...cibles, [i.cible]: x })} />}</Rang>}
      <p class="phrase">{typo(i.note)}</p><p class="note9">Cela prend {duree(i.cout)}.{i.argent && i.argent > .01 ? ` Il faudra trouver ${euros(i.argent)}.` : ''}{recents ? ` Vous l’avez déjà fait ${recents > 1 ? `${recents} fois` : 'une fois'} ces deux derniers mois. Cela s’use.` : ''}</p>
      <div class="actes"><button class="act" disabled={trop} onClick={agir}>{trop ? 'Pas assez de temps' : 'Le faire'}</button><Lien class="act sec" vers="parlement">Lancer une réforme</Lien></div></div></Feuille>
}

// ——— Équipe ———
export function Equipe({ e, arg }: { e: Etat; arg: string }) {
  const [rempl, ouvrir] = useState(false), poste = C.postes.find(p => p.id === arg)
  if (poste) {
    const m = MINISTRABLES.get(e.ministres[poste.id]!)!, affaire = e.situations.find(s => s.poste === poste.id && modele(s).cible_ministre), l = candidats(e, poste.id).slice(0, 4), libre = e.mode === 'semaine' && temps(e) >= 1
    return <div class="appel"><div class="port"><Portrait qui={m} pas={5.2} /></div><div class="conv"><h1>{m.nom}</h1><p>{poste.nom}. {maj(metier(m))}.</p><p>{m.bio}</p><p>{m.note}</p>
      <p class="marge">Hortense Vial : « {maj(loyaute(e.v['ex.min.loyaute:' + poste.id]!))}, pour ce que j’en vois. {e.v['ex.min.ambition:' + poste.id]! > 65 ? 'Pense à la suite, plus souvent qu’au ministère.' : 'Travaille, et le dit peu.'}{affaire ? ' L’affaire en cours lui colle à la peau.' : e.enquetes.some(x => x.cible === poste.id) ? ' Un journaliste pose des questions sur son passé.' : ''} »</p><Fil cle={'min:' + poste.id} />
      <div class="actes"><Lien class="act" vers="appel" arg={'min:' + poste.id}>Lui parler</Lien><button class="act sec" disabled={!libre} onClick={() => ouvrir(!rempl)}>{libre ? 'Changer de ministre' : 'Pas le temps de remanier'}</button><Lien class="act sec" vers="equipe">Toute l’équipe</Lien></div>
      {rempl && <><h2>Qui à la place ?</h2><p>Remanier prend une demi-journée, et du crédit auprès de vos alliés.</p><div class="trois serre">{l.map(c => <button key={c.id} class="choix" onClick={() => { const r = faire({ type: 'remanier', poste: poste.id, ministre: c.id }); ouvrir(false); dire('min:' + poste.id, { c: r.refus ? 'n' : '', t: r.refus ?? r.retour!.paras.join(' ') }) }}><Portrait qui={c} haut={170} /><h3>{c.nom}</h3><p>{metier(c)}</p><p>{c.bio}</p><p>{c.note}</p></button>)}</div></>}</div></div>
  }
  return <Feuille large><h1 class="tit">Votre équipe</h1><h2>Le gouvernement</h2><ul class="annuaire">{C.postes.map(p => { const m = MINISTRABLES.get(e.ministres[p.id]!)!; return <li key={p.id}><Lien vers="equipe" arg={p.id}><Portrait qui={m} haut={132} zoom={1.3} pas={3.4} /><span><b>{m.nom}</b><span>{p.nom}</span><i>{maj(loyaute(e.v['ex.min.loyaute:' + p.id]!))}</i></span></Lien></li> })}</ul>
    <h2>Votre cabinet</h2><ul class="annuaire fixe">{C.conseillers.map(c => { const p = C.personnes.find(x => x.id === c.id)!; return <li key={c.id}><div><Portrait qui={p} haut={132} zoom={1.3} pas={3.4} /><span><b>{p.nom}</b><span>{p.role}</span><i>{typo(p.bio)}</i></span></div></li> })}</ul></Feuille>
}
export { INITIATIVES }
