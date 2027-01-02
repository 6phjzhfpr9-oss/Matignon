// Les repères affichés partout : statut, objectifs, ce qu'une action a changé, bilan, marges, et la suite proposée.
import { useEffect } from 'preact/hooks'
import { closDe, dateFr, enMots, marges, maj, SITUATIONS, suivante, taches, temps, typo } from '../../moteur/index.ts'
import type { Clos, Etat, Marge, Statut as TStatut, StatutId, Suite } from '../../moteur/index.ts'
import { Demis, Feuille, Lien } from '../composants.tsx'
import { aller, faire, M, passer } from '../magasin.ts'
import type { Route } from '../magasin.ts'
import { duree, euros } from '../mots.ts'

export const Statut = ({ id, nom }: { id: StatutId; nom?: string }) => <span class={'statut ' + id}><i aria-hidden="true" />{nom ?? { a_traiter: 'À traiter', en_cours: 'En cours', en_attente: 'En attente', termine: 'Terminé' }[id]}</span>
export const LigneStatut = ({ s }: { s: TStatut }) => <p class="ligne-statut"><Statut id={s.id} nom={s.nom} /><span>{s.phrase}</span></p>

// Quatre cases tramées : une idée de l'avancement, pas une mesure.
export const Cases = ({ n, max = 4, libelle, alerte }: { n: number; max?: number; libelle: string; alerte?: boolean }) => <span class={'cases' + (alerte ? ' alerte' : '')} role="img" aria-label={libelle}>{Array.from({ length: max }, (_, i) => <i key={i} class={i < n ? 'p' : ''} />)}</span>
// Ce que l'action a changé, pour qui, à quel coût.
export function Retombees({ r, crise }: { r: Suite; crise?: boolean }) {
  const c = r.cout, argent = c && c.argent > .0004 ? euros(c.argent) : '', tps = c && c.temps > 0 ? (crise ? (c.temps >= 3 ? 'toute la journée' : c.temps >= 2 ? 'deux tiers de la journée' : 'un tiers de la journée') : duree(c.temps)) : ''
  const cout = [tps, argent, c?.fatigue && 'de la fatigue'].filter(Boolean).join(', ')
  return <div class="retombees"><h3>Ce que cela a changé</h3>
    {!!r.effets?.length ? <ul>{r.effets.map(x => <li key={x.id} class={x.bon ? 'bon' : 'mauvais'}><b>{x.nom}</b><span>{maj(x.mot)}.</span></li>)}</ul> : <p>{r.retour?.attente ? 'Rien encore. La réponse viendra.' : 'Rien de visible dans le pays pour le moment.'}</p>}
    <p class="note9">{cout ? `Coût : ${cout}.` : 'Cela ne vous a rien coûté.'}</p></div>
}

const VERDICTS: Record<Clos['issue'], [string, string]> = { reussite: ['Réussite', 'bon'], compromis: ['Compromis', 'neutre'], echec: ['Échec', 'mauvais'], pourrissement: ['Laissé pourrir', 'mauvais'] }
export const verdictDe = (c: Clos) => VERDICTS[c.issue][0]
export function Bilan({ e, c }: { e: Etat; c: Clos }) {
  useEffect(() => { if (!c.lu) faire({ type: 'lu', no: c.no }) }, [c.no])
  const effets = enMots(c.cumul, 7), n = Math.round((c.fin - c.debut) / 4.35), argent = euros(c.argent), m = SITUATIONS.get(c.id)
  return <section class="bilan"><p class="note9">Bilan du dossier</p><h2 class={VERDICTS[c.issue][1]}>{VERDICTS[c.issue][0]}{c.nom && ` : ${c.nom.charAt(0).toLowerCase() + c.nom.slice(1)}`}</h2><p class="intro">{c.texte}</p>{c.lecon && <p>{c.lecon}</p>}
    {c.fil.length > 0 && <><h3>Le chemin suivi</h3><ul class="lignes chrono">{c.fil.map((f, i) => <li key={i} class={{ geste: 'neutre', oui: 'bon', non: 'mauvais', neutre: 'neutre', alerte: 'mauvais' }[f.ton]}><i>{dateFr(Math.floor(f.j / 7), f.j % 7, false, false)}.</i> {f.t}</li>)}</ul></>}
    <h3>Ce que cela vous a coûté</h3><p>{typo([n > 0 ? `${n} mois` : c.jours ? `${c.jours} ${c.jours > 1 ? 'jours' : 'jour'}` : 'moins d’un mois', c.gestes ? `${c.gestes} ${c.gestes > 1 ? 'démarches' : 'démarche'}` : 'aucune démarche', argent || 'pas d’argent'].join(', '))}.</p>
    {effets.length > 0 && <><h3>Ce qui a changé pendant ce temps</h3><ul class="lignes">{effets.map(x => <li key={x.id} class={x.bon ? 'bon' : 'mauvais'}><b>{x.nom}</b> {x.mot}.</li>)}</ul></>}
    {c.crise && m?.drame && <p class="note9">Les premiers jours, le pays fait bloc derrière son gouvernement. Cet élan ne compte pas ici : il retombe seul.</p>}
    {c.suites.length > 0 && <><h3>À surveiller</h3><ul class="lignes">{c.suites.map(t => <li key={t}>{t}</li>)}</ul></>}
    {m && <><h3>Dans la réalité</h3>{m.reel.map((t, i) => <p key={i}>{typo(t)}</p>)}<p class="note9">Sources : {m.sources.map((u, i) => <>{i > 0 && ', '}<a key={u} href={u} target="_blank" rel="noopener">{decodeURIComponent(u).replace(/^https:\/\/(www\.)?/, '').replace(/^fr\.wikipedia\.org\/wiki\//, 'Wikipédia, ').replace(/^en\.wikipedia\.org\/wiki\//, 'Wikipedia, ').replace(/_/g, ' ').slice(0, 70)}</a></>)}.</p></>}
    <div class="actes"><Continuer e={e} />{e.mode === 'mois' && <Lien class="act sec" vers="dossiers">Tous les dossiers</Lien>}</div></section>
}
export function EcranBilan({ e, arg }: { e: Etat; arg: string }) {
  const c = closDe(e, +arg)
  if (!c) return <Feuille><h1 class="tit">Dossier refermé</h1><p class="intro">Il a quitté vos archives.</p><div class="actes"><Continuer e={e} /></div></Feuille>
  return <Feuille><h1 class="tit">{c.titre}</h1><Bilan e={e} c={c} /></Feuille>
}
// Le bouton qui mène à la suite, sans revenir en arrière.
export function Continuer({ e, ici }: { e: Etat; ici?: { vers: string; arg?: string | number } }) {
  if (e.mode === 'crise') return <Lien class="act" vers="crise">Revenir à la cellule de crise</Lien>
  if (e.mode === 'fin') return <Lien class="act" vers="fin">Revenir au récit</Lien>
  const t = suivante(e, ici ?? { vers: M.route.nom, arg: M.route.arg })
  return t ? <button class="act" onClick={() => aller(t.vers, t.arg)}>Suite : {t.titre}</button> : <button class="act" onClick={passer}>Tout est traité : passer au mois suivant</button>
}

// Votre marge de manœuvre, en un coup d'œil.
export function Marges({ e }: { e: Etat }) {
  return <aside class="marges"><h2>Votre marge de manœuvre</h2><ul>{marges(e).map((m: Marge) => <li key={m.id} class={m.niveau === 0 ? 'nulle' : ''}><Lien vers={m.vers}><b>{m.nom}</b><Cases n={m.niveau} libelle={`Marge ${m.mot}`} /><span>{m.mot}</span><small>{m.phrase}</small></Lien></li>)}</ul></aside>
}

// Le bandeau du bas : où en est le mois, et quoi faire maintenant.
const SANS = new Set(['veille', 'vote', 'fin', 'titre'])
export const aBandeau = (e: Etat | null, r: Route) => !!e && (e.mode === 'mois' || e.mode === 'crise') && !SANS.has(r.nom)
export function Bandeau({ e, route }: { e: Etat; route: Route }) {
  const c = e.crise, libre = temps(e)
  if (e.mode === 'crise' && c) {
    const ici = route.nom === 'crise', fini = c.temps < 1, dernier = c.jour >= c.max
    return <div class="bandeau crise"><Demis e={e} /><p><b>Jour {c.jour} sur {c.max}.</b> <span>{fini ? 'Votre journée est finie.' : c.temps === 3 ? 'Vous pouvez donner trois ordres.' : `Il vous reste ${c.temps === 2 ? 'deux tiers' : 'un tiers'} de la journée.`}</span></p>
      <div class="boutons">{!ici && <Lien class={'act' + (fini ? ' sec' : '')} vers="crise">Revenir à la cellule</Lien>}{ici && <Lien class="act sec" vers="telephone">Téléphoner</Lien>}<button class={'act' + (fini ? '' : ' sec')} onClick={passer}>{dernier ? 'Clore la dernière journée' : 'Passer au lendemain'}</button></div></div>
  }
  const t = suivante(e, { vers: route.nom, arg: route.arg }), l = taches(e), reste = l.filter(x => x.statut === 'a_traiter').length, ici = l.find(x => x.vers === route.nom && String(x.arg ?? '') === route.arg && x.statut === 'a_traiter')
  const prets = l.some(x => x.vers === 'parlement' && x.statut === 'a_traiter')
  return <div class="bandeau"><Demis e={e} /><p>{t ? <><b>{ici ? 'Ensuite' : 'Et maintenant'}</b> <span>{t.titre}. <i>{t.sous}</i></span></> : <><b>{ici ? 'C’est le dernier point du mois.' : 'Tout est traité.'}</b> <span>{libre >= .5 ? `Il vous reste ${duree(libre)}. Vous pouvez prendre une initiative, ou passer au mois suivant.` : 'Votre mois est plein.'}</span></>}</p>
    <div class="boutons">{t ? <button class="act" onClick={() => aller(t.vers, t.arg)}>{t.bouton}</button> : !ici && libre >= .5 && route.nom !== 'agir' ? <Lien class="act sec" vers="agir">Prendre une initiative</Lien> : null}
      <button class={'act' + (t || ici ? ' sec' : '')} onClick={passer} title={prets ? 'Un texte partira au vote sans vous.' : reste ? `Encore à traiter : ${reste}` : undefined}>{e.arret && e.arret !== 'mois' ? 'Reprendre le cours du mois' : 'Passer au mois suivant'}</button></div></div>
}
