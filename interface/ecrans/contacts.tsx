import { useState } from 'preact/hooks'
import { annuaire, C, demandesPour, interlocuteur, maj, nomDemande, phraseAppel, temps, typo, contact, moisFr } from '../../moteur/index.ts'
import type { Appel as TAppel, Etat } from '../../moteur/index.ts'
import { Feuille, Fil, Lien, Portrait, Puces, Rang } from '../composants.tsx'
import { dire, faire } from '../magasin.ts'
import { conseil, relation } from '../mots.ts'

export function Telephone({ e }: { e: Etat }) {
  const l = annuaire(e), [k, setK] = useState(0)
  return <Feuille large><h1 class="tit">Qui appeler ?</h1><p class="intro">Un appel prend deux heures. Il sert à tenir une relation ou à chercher des voix. Il ne règle aucun dossier. Rappeler n’est utile que s’il y a du nouveau.</p>
    <div class="familles grandes" role="group" aria-label="Répertoire">{l.map((g, i) => <button key={g.titre} aria-pressed={i === k} onClick={() => setK(i)}>{g.titre}</button>)}</div>
    <ul class="annuaire">{l[k]!.refs.map(ref => { const i = interlocuteur(e, ref); return <li key={ref}><Lien vers="appel" arg={ref}><Portrait qui={i} haut={132} zoom={1.3} pas={3.4} atelier={ref.startsWith('syn:')} /><span><b>{i.nom}</b><span>{maj(i.role)}</span><i>Relation {relation(i.relation)}{contact(e, ref).neuf ? '' : '. Rien de neuf'}</i></span></Lien></li> })}</ul></Feuille>
}

const compte = (e: Etat, ref: string): string => {
  const d = e.rancunes.filter(r => r.ref === ref).at(-1), p = e.promesses.find(p => p.ref === ref && p.etat === 'ouverte'), pacte = e.pactes.find(x => x.ref === ref && x.jusqua >= e.semaine)
  return typo([d && `${maj(d.texte)}.`, p && 'Vous lui devez encore quelque chose.', pacte && 'Vous avez sa parole, pour l’instant.'].filter(Boolean).join(' '))
}
const NOTES: Record<string, string[]> = { hostile: ['« Il faudra apporter plus que des mots. »', '« Appelez, mais ne promettez rien que vous ne puissiez écrire. »'], mauvaise: ['« Commencez par ce qui l’intéresse, pas par ce qui vous arrange. »', '« La dernière fois, cela a duré quatre minutes. »'], froide: ['« Un sujet précis vaut mieux qu’un compliment. »', '« On vous écoutera. C’est déjà un début. »'], correcte: ['« Rien d’hostile. Rien d’acquis non plus. »', '« Demandez une chose à la fois. »'], bonne: ['« N’en abusez pas. »', '« Il y a de la confiance. Elle s’use comme le reste. »'], excellente: ['« Vous pouvez demander beaucoup, une fois. »', '« Prenez des nouvelles d’abord. »'] }
export function Appel({ e, arg }: { e: Etat; arg: string }) {
  let i; try { i = interlocuteur(e, arg) } catch { return <Feuille><h1 class="tit">Numéro inconnu</h1><div class="actes"><Lien class="act" vers="telephone">Répertoire</Lien></div></Feuille> }
  return <Conversation key={arg} e={e} ref_={arg} i={i} />
}
function Conversation({ e, ref_, i }: { e: Etat; ref_: string; i: ReturnType<typeof interlocuteur> }) {
  const K = C.conversation, veille = e.mode === 'veille', cle = 'app:' + ref_, demandes = demandesPour(ref_), [x, setX] = useState<TAppel>({ verbe: 'conseil', sujet: i.ordre[0]!, demande: 'rien', ton: 'cordial' })
  const reste = veille ? e.motion?.appels ?? 0 : temps(e), peut = veille ? reste > 0 : reste >= .5, r = relation(i.relation), notes = NOTES[r]!, su = compte(e, ref_), retour = veille ? 'veille' : e.mode === 'crise' ? 'crise' : 'telephone', lien = contact(e, ref_)
  const appeler = () => { const p = phraseAppel(e, ref_, x), s = faire({ type: 'appel', ref: ref_, appel: x }); if (!s.appel) dire(cle, { c: 'n', t: s.refus ?? '' }); else dire(cle, ...(s.appel.issue === 'lasse' ? [] : [{ c: '' as const, t: s.appel.decroche }, { c: 'v' as const, t: p }, { c: '' as const, t: s.appel.replique }]), { c: 'c', t: s.appel.apres }, ...(veille ? [] : [{ c: 'r' as const, t: '', r: s, crise: e.mode === 'crise' }])) }
  return <div class={'appel' + (veille ? ' sombre' : '')}><div class="port"><Portrait qui={i} nuit={veille} pas={5.2} atelier={ref_.startsWith('syn:')} /></div>
    <div class="conv"><h1>{i.nom}</h1><p>{maj(i.role)}. {i.bio}</p>
      <p class="marge">{conseil(i.groupe ? 'parlement' : ref_.startsWith('pays') ? 'diplomatie' : 'politique').nom}, sur un papier : relation {r}. {su} {notes[(ref_.length + e.semaine) % notes.length]}</p>
      <Fil cle={cle} />
      {!lien.neuf && <p class="alerte-appel">{lien.ferme ? 'On ne vous répond plus. Il faudra du nouveau : un texte qui avance, une promesse tenue, une rencontre.' : `Vous avez déjà appelé${lien.dernier === e.semaine ? ' ce mois-ci' : ` en ${moisFr(lien.dernier!)}`}. Rien n’a changé depuis. Rappeler n’apportera rien et agacera.`}</p>}
      <div class="comp"><Rang nom="Vous"><Puces nom="Ce que vous dites" valeur={x.verbe} choix={K.verbes.map(v => ({ id: v.id, nom: v.nom }))} change={verbe => setX({ ...x, verbe })} /></Rang>
        <Rang nom="Sujet"><Puces nom="Sujet" valeur={x.sujet} choix={i.ordre.map(k => ({ id: k, nom: typo(i.sujets[k]!) }))} change={sujet => setX({ ...x, sujet })} /></Rang>
        <Rang nom="En échange de"><Puces nom="Demande" valeur={x.demande} choix={demandes.map(d => ({ id: d, nom: typo(nomDemande(ref_, d).nom) }))} change={demande => setX({ ...x, demande })} /></Rang>
        <Rang nom="Ton"><Puces nom="Ton" valeur={x.ton} choix={K.tons} change={ton => setX({ ...x, ton })} /></Rang>
        <p class="phrase">{phraseAppel(e, ref_, x)}</p><p class="note9">{veille ? `Il reste le temps ${reste > 1 ? `de ${reste} appels` : reste ? 'd’un seul appel' : 'de dormir, ou de faire semblant'}.` : 'Cela prend deux heures.'}{x.verbe === 'promettre' ? ' Cela vous engage.' : x.verbe === 'agir' ? ' Il faudra trouver environ 60 millions d’euros.' : ''}</p>
        <div class="actes"><button class="act" disabled={!peut || lien.ferme} onClick={appeler}>{lien.ferme ? 'On ne répond plus' : peut ? lien.neuf ? 'Le dire' : 'Insister quand même' : veille ? 'Trop tard' : 'Pas assez de temps'}</button><Lien class="act sec" vers={retour}>{veille ? 'Revenir au décompte' : e.mode === 'crise' ? 'Revenir à la cellule' : 'Raccrocher'}</Lien></div></div></div></div>
}
