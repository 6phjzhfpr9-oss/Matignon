// Parler librement à un ministre. Avec l'IA si le joueur l'accepte, sinon avec des réponses écrites d'avance.
import { useRef, useState } from 'preact/hooks'
import { caractereDe } from '../../moteur/index.ts'
import type { Etat } from '../../moteur/index.ts'
import { accord, choisirAccord, parler, possible } from '../ia.ts'
import type { Tour } from '../ia.ts'
import { dire, M } from '../magasin.ts'

export const TEXTE_ACCORD = 'Vos messages partent vers Mistral, une entreprise d’intelligence artificielle, par un relais hébergé chez Cloudflare. Mistral peut les utiliser pour entraîner ses modèles. N’écrivez rien de personnel.'
export function Parole({ e, poste, nom, cle }: { e: Etat; poste: string; nom: string; cle: string }) {
  const [t, ecrire] = useState(''), [attend, attendre] = useState(false), [, revoir] = useState(0), champ = useRef<HTMLInputElement>(null), peut = possible(), choix = accord(), ia = peut && choix === 'oui'
  const poser = (x: 'oui' | 'non' | null) => { choisirAccord(x); revoir(n => n + 1) }
  if (peut && choix === null) return <section class="parole accord"><h3>Avant de lui parler avec vos mots</h3><p>{TEXTE_ACCORD}</p><p>L’IA fait parler le ministre. Elle ne décide de rien. Si vous refusez, il répond avec des phrases écrites d’avance, et rien ne quitte votre navigateur.</p>
    <div class="actes"><button class="act" onClick={() => poser('oui')}>Accepter et jouer avec l’IA</button><button class="act sec" onClick={() => poser('non')}>Refuser et jouer sans IA</button></div></section>
  const envoyer = async () => {
    const m = t.trim(); if (!m || attend) return
    const fil: Tour[] = (M.fils.get(cle) ?? []).filter(x => x.c === 'v' || x.c === '').slice(-6).map(x => ({ qui: x.c === 'v' ? 'pm' as const : 'ministre' as const, texte: x.t.replace(/^Vous\s*:\s*/, '').replace(/^«\s*|\s*»$/g, '') }))
    ecrire(''); attendre(true); dire(cle, { c: 'v', t: `Vous : « ${m} »` })
    const r = await parler(M.e ?? e, poste, m, fil, caractereDe(M.e ?? e, poste))
    dire(cle, { c: '', t: r.texte }, { c: 'n', t: r.avis ?? '' }); attendre(false); champ.current?.focus({ preventScroll: true })
    requestAnimationFrame(() => [...document.querySelectorAll('.fil .v')].at(-1)?.scrollIntoView({ block: 'start' })) // la question et sa réponse restent sous les yeux
  }
  return <form class="parole" onSubmit={x => { x.preventDefault(); void envoyer() }}><label><span>Lui parler avec vos mots</span><input ref={champ} type="text" value={t} maxLength={300} autocomplete="off" placeholder={`Écrire à ${nom}`} onInput={x => ecrire(x.currentTarget.value)} /></label><button class="act" disabled={attend || !t.trim()}>{attend ? 'Un instant' : 'Lui dire'}</button>
    <p class="note9">Cet échange ne change rien à la partie. Pour décider, utilisez les boutons. {ia ? 'Les réponses viennent d’une IA de Mistral. ' : 'Les réponses sont écrites d’avance. '}{peut && <button type="button" class="lien" onClick={() => poser(null)}>{ia ? 'Jouer sans IA' : 'Revoir ce choix'}</button>}</p></form>
}
