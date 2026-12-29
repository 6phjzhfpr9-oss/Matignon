// Les repères affichés partout : statut, objectifs, ce qu'une action a changé, bilan, marges, et la suite proposée.
import { useEffect } from 'preact/hooks'
import { closDe, enMots, marges, maj, SITUATIONS, suivante, taches, temps, typo } from '../../moteur/index.ts'
import type { Clos, Etat, Marge, Objectif, Statut as TStatut, StatutId, Suite } from '../../moteur/index.ts'
import { Demis, Feuille, Lien } from '../composants.tsx'
import { aller, faire, M, passer } from '../magasin.ts'
import type { Route } from '../magasin.ts'
import { duree, euros } from '../mots.ts'

export const Statut = ({ id, nom }: { id: StatutId; nom?: string }) => <span class={'statut ' + id}><i aria-hidden="true" />{nom ?? { a_traiter: 'À traiter', en_cours: 'En cours', en_attente: 'En attente', termine: 'Terminé' }[id]}</span>
export const LigneStatut = ({ s }: { s: TStatut }) => <p class="ligne-statut"><Statut id={s.id} nom={s.nom} /><span>{s.phrase}</span></p>

// Quatre cases tramées : une idée de l'avancement, pas une mesure.
export const Cases = ({ n, max = 4, libelle, alerte }: { n: number; max?: number; libelle: string; alerte?: boolean }) => <span class={'cases' + (alerte ? ' alerte' : '')} role="img" aria-label={libelle}>{Array.from({ length: max }, (_, i) => <i key={i} class={i < n ? 'p' : ''} />)}</span>
const MOTS_PART = ['rien encore', 'commencé', 'à moitié', 'presque', 'obtenu']
export function Objectifs({ l }: { l: Objectif[] }) {
  const vus = l.filter(o => !o.cache), caches = l.length - vus.length
  return <><ul class="objectifs">{vus.map(o => <li key={o.axe} class={o.fait ? 'fait' : ''}><Cases n={o.blocs} libelle={MOTS_PART[o.blocs]!} /><span>{o.nom}</span><i>{MOTS_PART[o.blocs]}</i></li>)}</ul>
    {caches > 0 && <p class="note9">{caches > 1 ? 'D’autres points comptent.' : 'Un autre point compte.'} Votre cabinet ne le{caches > 1 ? 's' : ''} voit pas encore. Vos gestes {caches > 1 ? 'les' : 'le'} feront apparaître.</p>}</>
}

// Ce que l'action a changé, pour qui, à quel coût.
export function Retombees({ r, crise }: { r: Suite; crise?: boolean }) {
  const c = r.cout, argent = c && c.argent > .0004 ? euros(c.argent) : '', tps = c && c.temps > 0 ? (crise ? (c.temps >= 3 ? 'toute la journée' : c.temps >= 2 ? 'deux tiers de la journée' : 'un tiers de la journée') : duree(c.temps)) : ''
  const cout = [tps, argent, c?.fatigue && 'de la fatigue'].filter(Boolean).join(', '), rien = !r.progres?.length && !r.effets?.length && !r.tension
  return <div class="retombees"><h3>Ce que cela a changé</h3>
    {!!r.progres?.length && <ul>{r.progres.map(p => <li key={p.nom} class={p.apres >= p.avant ? 'bon' : 'mauvais'}><b>{p.nom}</b><Cases n={p.apres} libelle={MOTS_PART[p.apres]!} /><span>{p.neuf ? 'Nouvel objectif.' : p.fait ? 'Objectif atteint.' : p.apres > p.avant ? 'Cela avance.' : 'Cela recule.'}</span></li>)}</ul>}
    {(!!r.effets?.length || r.tension) && <ul>{r.tension && <li class={r.tension === 'baisse' ? 'bon' : 'mauvais'}><b>La tension sur place</b><span>{r.tension === 'baisse' ? 'Elle baisse.' : 'Elle monte.'}</span></li>}{r.effets?.map(x => <li key={x.id} class={x.bon ? 'bon' : 'mauvais'}><b>{x.nom}</b><span>{maj(x.mot)}.</span></li>)}</ul>}
    {rien && <p>Rien de visible pour le moment.</p>}
    <p class="note9">{cout ? `Coût : ${cout}.` : 'Cela ne vous a rien coûté.'}</p></div>
}

const VERDICTS: Record<Clos['issue'], [string, string]> = { reglee: ['Réglé', 'bon'], reglee_faible: ['Réglé, de justesse', 'bon'], eteinte: ['Éteint tout seul', 'neutre'], enlisee: ['Enlisé', 'mauvais'], degenere: ['Cela a mal fini', 'mauvais'] }
export const verdictDe = (c: Clos) => (c.issue === 'reglee' && c.crise ? 'Crise réglée' : c.issue === 'reglee_faible' && c.crise ? 'Crise réglée, de justesse' : c.issue === 'enlisee' && c.crise ? 'Crise enlisée' : VERDICTS[c.issue][0])
export function Bilan({ e, c }: { e: Etat; c: Clos }) {
  useEffect(() => { if (!c.lu) faire({ type: 'lu', no: c.no }) }, [c.no])
  const eus = c.objectifs.filter(o => o.part >= .8), rates = c.objectifs.filter(o => o.part < .8), effets = enMots(c.cumul, 7), n = c.fin - c.debut, argent = euros(c.argent)
  return <section class="bilan"><p class="note9">{c.crise ? 'Bilan de la crise' : 'Bilan du dossier'}</p><h2 class={VERDICTS[c.issue][1]}>{verdictDe(c)}</h2><p class="intro">{c.texte}</p>
    {c.objectifs.length > 0 && <div class="deux-col"><div><h3>Obtenu</h3>{eus.length ? <ul>{eus.map(o => <li key={o.nom}>{o.nom}</li>)}</ul> : <p>Rien de complet.</p>}</div><div><h3>Manqué</h3>{rates.length ? <ul>{rates.map(o => <li key={o.nom}>{o.nom}{o.part >= .3 ? ', en partie' : ''}</li>)}</ul> : <p>Rien.</p>}</div></div>}
    <h3>Ce que cela vous a coûté</h3><p>{typo([c.jours ? `${c.jours} ${c.jours > 1 ? 'jours' : 'jour'} de crise` : n > 0 ? `${n} ${n > 1 ? 'semaines' : 'semaine'}` : 'moins d’une semaine', c.gestes ? `${c.gestes} ${c.gestes > 1 ? 'gestes' : 'geste'}` : 'aucun geste', argent || 'pas d’argent'].join(', '))}.</p>
    {effets.length > 0 && <><h3>Ce qui a changé pendant ce temps</h3><ul class="lignes">{effets.map(x => <li key={x.id} class={x.bon ? 'bon' : 'mauvais'}><b>{x.nom}</b> {x.mot}.</li>)}</ul></>}
    {c.crise && SITUATIONS.get(c.id)?.drame && <p class="note9">Les premiers jours, le pays fait bloc derrière son gouvernement. Cet élan ne compte pas ici : il retombe seul.</p>}
    {c.suites.length > 0 && <><h3>À surveiller</h3><ul class="lignes">{c.suites.map(t => <li key={t}>{t}</li>)}</ul></>}
    <div class="actes"><Continuer e={e} />{e.mode === 'semaine' && <Lien class="act sec" vers="dossiers">Tous les dossiers</Lien>}</div></section>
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
  return t ? <button class="act" onClick={() => aller(t.vers, t.arg)}>Suite : {t.titre}</button> : <button class="act" onClick={passer}>Tout est traité : finir la semaine</button>
}

// Votre marge de manœuvre, en un coup d'œil.
export function Marges({ e }: { e: Etat }) {
  return <aside class="marges"><h2>Votre marge de manœuvre</h2><ul>{marges(e).map((m: Marge) => <li key={m.id} class={m.niveau === 0 ? 'nulle' : ''}><Lien vers={m.vers}><b>{m.nom}</b><Cases n={m.niveau} libelle={`Marge ${m.mot}`} /><span>{m.mot}</span><small>{m.phrase}</small></Lien></li>)}</ul></aside>
}

// Le bandeau du bas : où en est la semaine, et quoi faire maintenant.
const SANS = new Set(['veille', 'vote', 'fin', 'titre'])
export const aBandeau = (e: Etat | null, r: Route) => !!e && (e.mode === 'semaine' || e.mode === 'crise') && !SANS.has(r.nom)
export function Bandeau({ e, route }: { e: Etat; route: Route }) {
  const c = e.crise, libre = temps(e)
  if (e.mode === 'crise' && c) {
    const ici = route.nom === 'crise', fini = c.temps < 1, dernier = c.jour >= c.max
    return <div class="bandeau crise"><Demis e={e} /><p><b>Jour {c.jour} sur {c.max}.</b> <span>{fini ? 'Votre journée est finie.' : c.temps === 3 ? 'Vous pouvez donner trois ordres simples.' : `Il vous reste ${c.temps === 2 ? 'deux tiers' : 'un tiers'} de la journée.`}</span></p>
      <div class="boutons">{!ici && <Lien class={'act' + (fini ? ' sec' : '')} vers="crise">Revenir à la cellule</Lien>}{ici && <Lien class="act sec" vers="telephone">Téléphoner</Lien>}<button class={'act' + (fini ? '' : ' sec')} onClick={passer}>{dernier ? 'Clore la dernière journée' : 'Passer au lendemain'}</button></div></div>
  }
  const t = suivante(e, { vers: route.nom, arg: route.arg }), l = taches(e), reste = l.filter(x => x.statut === 'a_traiter').length, ici = l.find(x => x.vers === route.nom && String(x.arg ?? '') === route.arg && x.statut === 'a_traiter')
  const prets = l.some(x => x.vers === 'parlement' && x.statut === 'a_traiter')
  return <div class="bandeau"><Demis e={e} /><p>{t ? <><b>{ici ? 'Ensuite' : 'Et maintenant'}</b> <span>{t.titre}. <i>{t.sous}</i></span></> : <><b>{ici ? 'C’est le dernier point de la semaine.' : 'Tout est traité.'}</b> <span>{libre >= .5 ? `Il vous reste ${libre >= 10 ? 'dix demi-journées' : duree(libre)}. Vous pouvez prendre une initiative, ou finir la semaine.` : 'Votre semaine est pleine.'}</span></>}</p>
    <div class="boutons">{t ? <button class="act" onClick={() => aller(t.vers, t.arg)}>{t.bouton}</button> : !ici && libre >= .5 && route.nom !== 'agir' ? <Lien class="act sec" vers="agir">Prendre une initiative</Lien> : null}
      <button class={'act' + (t || ici ? ' sec' : '')} onClick={passer} title={prets ? 'Un texte partira au vote sans vous.' : reste ? `Encore à traiter : ${reste}` : undefined}>Finir la semaine</button></div></div>
}
