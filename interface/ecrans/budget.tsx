// Le budget de l'État : une copie à remplir. Les ministères, les recettes, la Sécurité sociale, puis la validation.
import type { ComponentChildren } from 'preact'
import { useEffect } from 'preact/hooks'
import { avisHautConseil, C, compter, dateDe, dateFr, demandeDe, effortVoulu, entretienDe, etatService, jugerCopie, limiteMission, maj, memeBudget, MINISTRABLES, missionsVues, montantFr, nombre, pasMission, phaseBudget, reglage, statutBudget, temps, textesOuverts, typo } from '../../moteur/index.ts'
import type { Compte, Curseur, Etat, GesteEntretien, NoteCurseur, Reaction } from '../../moteur/index.ts'
import { Feuille, Fil, Lien, Portrait, Puces } from '../composants.tsx'
import { aller, dire, faire, M } from '../magasin.ts'
import { loyaute, signe } from '../mots.ts'
import { Parole } from './parole.tsx'
import { LigneStatut } from './reperes.tsx'

const md = (x: number) => `${signe(x, 1)} Md€`
const AVIS = { bien: ['Satisfait', 'bon'], moyen: ['Réservé', 'neutre'], mal: ['Mécontent', 'mauvais'] } as const
const ACCORDS: Record<string, string> = { accorde: 'Demande accordée', moitie: 'Moitié accordée', refuse: 'Demande refusée', effort: 'Accepte un effort', effort_non: 'Refuse un effort' }
const vues = (e: Etat, l: Curseur[], notes: Record<string, NoteCurseur>, volet: 'recettes' | 'secu') => l.filter(r => reglage(e).budget === 'tout' || notes[r.id]!.essentiel || !!e.brouillon[volet][r.id])
// Les pages de la copie, dans l'ordre où on les parcourt.
export const PAGES = [...C.postes.map(p => ({ id: p.id, nom: p.nom })), { id: 'recettes', nom: 'Recettes de l’État' }, { id: 'secu', nom: 'Sécurité sociale' }]
let reactions: { partie: string; no: number; l: Reaction[] } | null = null

export function Budget({ e, arg }: { e: Etat; arg: string }) {
  return <Feuille large><div class="budget"><div>{arg === 'recettes' || arg === 'secu' ? <Curseurs key={arg} e={e} volet={arg} /> : C.postes.some(p => p.id === arg) ? <Ministere key={arg} e={e} poste={arg} /> : <Ensemble e={e} />}</div><Copie e={e} arg={arg} /></div></Feuille>
}

// ——— La copie : ce que tout cela donne, et le bouton pour valider ———
const REMARQUE = (d: number, sans: number) => (d < sans - 1.1 ? '« C’est beaucoup. On vous croira à Bruxelles, on vous attendra à la gare. »' : d < sans - .6 ? '« C’est tenable. Personne n’aimera, chacun comprendra. »' : d < sans - .2 ? '« C’est un effort modeste. Les prêteurs savent lire. »' : d <= sans + .05 ? '« Vous ne changez rien. Le déficit, lui, continue. »' : '« Le déficit augmente. Je note la date, on me la demandera. »')
function changements(e: Etat): string[] {
  const l: string[] = [], a = e.budget, b = e.brouillon
  for (const [v, L] of [['recettes', C.recettes], ['secu', C.secu]] as const) for (const r of L) if (a[v][r.id] !== b[v][r.id]) l.push(`${r.nom} : ${r.libelles[r.crans.indexOf(b[v][r.id]!)]}`)
  for (const m in C.missions) if (Math.abs(a.missions[m]! - b.missions[m]!) > .01) l.push(`${C.missions[m]!.nom} : ${b.missions[m] ? md(b.missions[m]!) : 'inchangé'}`)
  return l
}
function Copie({ e, arg }: { e: Etat; arg: string }) {
  const c = compter(e, e.brouillon, textesOuverts(e)), h = compter(e, e.budget, textesOuverts(e)), l = changements(e), rien = memeBudget(e.budget, e.brouillon), neuve = !e.copie, debat = (['missions', 'secu'] as const).some(v => phaseBudget(e, v) === 'debat') && !rien, voulu = effortVoulu(e)
  const faches = Object.entries(c.cats).filter(([, x]) => x < -1.1).sort((a, z) => a[1] - z[1]).slice(0, 2).map(([k]) => 'les ' + C.categories[k]!.court), trop = debat && temps(e) < .5, inutile = rien && !neuve
  const valider = () => { const r = faire({ type: 'valider_budget' }); if (r.refus) { dire('copie', { c: 'n', t: r.refus }); return } reactions = { partie: M.id, no: M.e!.copie!.no, l: r.reactions ?? [] }; M.fils.delete('copie'); if (arg) aller('budget'); document.getElementById('ecran')!.scrollTop = 0 }
  return <aside class={arg ? 'compte serre' : 'compte'}><h2>Votre copie</h2><LigneStatut s={statutBudget(e)} />
    <p class="gros">{nombre(c.deficit, 1)} %</p><p>de déficit prévu. Sans rien changer : {nombre(c.deficitSansRien, 1)} %.{e.copie && !rien ? ` Dernière copie validée : ${nombre(h.deficit, 1)} %.` : ''}</p>
    <table><tbody><tr><td>Impôts et recettes en plus</td><td class="n">{nombre(c.nouvelles, 1)} Md€</td></tr><tr><td>Économies</td><td class="n">{nombre(c.economies, 1)} Md€</td></tr><tr><td>Effort total</td><td class="n">{nombre(c.effortMd, 1)} Md€</td></tr></tbody></table>
    <p class="marge">Lucien Astruc : {REMARQUE(c.deficit, c.deficitSansRien)} {c.effortMd < voulu * .95 ? `L’Économie demande un effort de ${voulu} milliards.` : 'L’Économie est rassurée.'}{faches.length > 0 && ` ${maj(faches.join(' et '))} vont protester.`}</p>
    {l.length > 0 && <><h3>{neuve ? 'Vos choix' : 'Changé depuis la dernière copie'}</h3><ul class="changes">{l.slice(0, 9).map(t => <li key={t}>{typo(t)}</li>)}{l.length > 9 && <li>Et {l.length - 9} autres lignes.</li>}</ul></>}
    <Fil cle="copie" /><div class="actes"><button class="act" disabled={inutile || trop} onClick={valider}>{inutile ? 'Copie enregistrée' : trop ? 'Pas assez de temps' : neuve ? 'Valider et enregistrer la copie' : 'Enregistrer la nouvelle copie'}</button>{!rien && <button class="act sec" onClick={() => faire({ type: 'reprendre_budget' })}>{neuve ? 'Tout effacer' : 'Revenir à la copie validée'}</button>}</div>
    <p class="note9">{debat ? 'Le texte est au Parlement : vos changements passent par des amendements. Cela prend deux heures.' : 'Vous pourrez la modifier les semaines suivantes. Seule la copie validée part au Parlement.'}</p></aside>
}

// ——— Vue d'ensemble ———
function phraseMinistere(e: Etat, poste: string): ComponentChildren {
  if (e.copie) { const [nom, ton] = AVIS[jugerCopie(e, poste, e.budget)]; return <i class={'avis ' + ton}>{nom} de la copie</i> }
  const x = entretienDe(e, poste).accord
  return <i>{x ? ACCORDS[x] : poste === 'economie' ? `Demande ${effortVoulu(e)} milliards d’effort` : `Demande ${montantFr(demandeDe(e, poste).total)}`}</i>
}
function Ensemble({ e }: { e: Etat }) {
  const c: Compte = compter(e, e.budget, textesOuverts(e)), plf = e.textes.find(t => t.type === 'plf' && t.etape === 'arbitrage'), plfss = e.textes.find(t => t.type === 'plfss' && t.etape === 'arbitrage'), phase = phaseBudget(e, 'missions'), r = reactions?.partie === M.id && reactions.no === e.copie?.no && memeBudget(e.budget, e.brouillon) ? reactions.l : null
  const annee = e.textes.find(t => t.type === 'plf' && t.etape !== 'fait' && t.etape !== 'rejete')?.annee ?? dateDe(e.semaine).getUTCFullYear() + 1, base = (k: string) => e.v['bu.missions:' + k] ?? C.missions[k]!.montant
  return <><h1 class="tit">Le budget de {annee}</h1>
    {r ? <section class="reactions"><h2>Copie n° {e.copie!.no} validée et enregistrée</h2><p>Vos ministres l’ont lue. {c.deficit < c.deficitSansRien - .05 ? `Le déficit prévu passe à ${nombre(c.deficit, 1)} %.` : 'Le déficit ne baisse pas.'} Le Haut Conseil des finances publiques la dirait « {avisHautConseil(e, c)} ».</p><ul>{r.map(x => <li key={x.poste} class={AVIS[x.avis][1]}><Lien vers="budget" arg={x.poste}><b>{x.nom}</b><i>{AVIS[x.avis][0]}</i></Lien><p>{x.texte}</p></li>)}</ul><p class="note9">Un ministre mécontent soutient moins le gouvernement. Il peut finir par partir. Ouvrez sa page pour lui répondre, puis enregistrez une nouvelle copie.</p></section>
      : <><p class="intro">{phase === 'preparation' ? `Le texte part la semaine du ${dateFr((plf ?? plfss)!.echeance, 0, false, false)}${plf && plfss && plfss.echeance !== plf.echeance ? `, celui de la Sécurité sociale la semaine du ${dateFr(plfss.echeance, 0, false, false)}` : ''}.` : phase === 'debat' ? 'Le texte est au Parlement. Vous pouvez encore le modifier par amendement.' : e.v['bu.regime']! > 0 ? 'Le pays vit sous loi spéciale : l’État paie ce qui est dû, et rien de neuf. Préparez la suite.' : 'Le budget est voté. Vous préparez déjà le suivant.'}</p>
        <ol class="etapes"><li>Ouvrez un ministère. Lisez ce qui manque, écoutez le ministre.</li><li>Donnez plus, ou moins. Le déficit prévu change aussitôt.</li><li>Trouvez l’argent dans les recettes ou la Sécurité sociale.</li><li>Validez la copie. Elle est enregistrée, et vous pourrez la reprendre.</li></ol></>}
    <h2>Les ministères</h2><ul class="ministeres">{C.postes.map(p => { const m = MINISTRABLES.get(e.ministres[p.id]!)!, L = Object.keys(C.missions).filter(k => C.missions[k]!.poste === p.id), t = L.reduce((s, k) => s + base(k), 0), d = L.reduce((s, k) => s + e.brouillon.missions[k]!, 0); return <li key={p.id}><Lien vers="budget" arg={p.id}><Portrait qui={m} haut={104} zoom={1.35} pas={3} /><span><b>{p.nom}</b><span>{L.length ? <>{nombre(t, 1)} Md€{Math.abs(d) > .01 && <em> {md(d)}</em>}</> : 'Tient les comptes'}</span><span>{m.nom}</span>{phraseMinistere(e, p.id)}</span></Lien></li> })}</ul>
    <h2>L’argent qui rentre, l’argent des soins et des retraites</h2><ul class="ministeres sobres">{(['recettes', 'secu'] as const).map(v => { const L = v === 'recettes' ? C.recettes : C.secu, n = L.filter(r => e.brouillon[v][r.id]), g = n.reduce((s, r) => s + r.gain * e.brouillon[v][r.id]!, 0); return <li key={v}><Lien vers="budget" arg={v}><span><b>{v === 'recettes' ? 'Recettes de l’État' : 'Sécurité sociale'}</b><span>{v === 'recettes' ? 'Les impôts, les taxes et les niches fiscales.' : 'Les retraites, l’hôpital, les cotisations.'}</span><i>{n.length ? `${n.length} ${n.length > 1 ? 'choix faits' : 'choix fait'}, ${md(g)}` : 'Rien de changé'}</i></span></Lien></li> })}</ul>
    <div class="def"><table><tbody><tr><td>Déficit public, en % de la richesse nationale</td><td class="n">{nombre(e.histoire['bu.deficit']?.at(-1) ?? e.v['bu.deficit']!, 1)}</td></tr><tr><td>Dette publique, en %</td><td class="n">{nombre(e.histoire['bu.dette']?.at(-1) ?? e.v['bu.dette']!, 1)}</td></tr><tr><td>Taux de l’emprunt à dix ans, en %</td><td class="n">{nombre(e.v['ec.taux']!, 2)}</td></tr><tr><td>Crédits gelés cette année, en milliards d’euros</td><td class="n">{nombre(e.v['bu.gels']!, 1)}</td></tr></tbody></table></div>
    <p class="note9">Geler ou dégeler des crédits en cours d’année se fait dans <Lien vers="agir">Agir</Lien>. Ce que les groupes demandent se négocie <Lien vers="parlement">au Parlement</Lien>.</p></>
}
function Pages({ ici }: { ici: string }) {
  const i = PAGES.findIndex(p => p.id === ici), a = PAGES[i - 1], b = PAGES[i + 1]
  return <div class="actes">{b ? <Lien class="act" vers="budget" arg={b.id}>Suite : {b.nom}</Lien> : <Lien class="act" vers="budget">Relire la copie</Lien>}{a && <Lien class="act sec" vers="budget" arg={a.id}>Avant : {a.nom}</Lien>}{b && <Lien class="act sec" vers="budget">Toute la copie</Lien>}</div>
}

// ——— Un ministère : son ministre, ses besoins, ses crédits ———
const FORCE = (part: number) => (part < .012 ? 'léger' : part < .04 ? 'net' : 'fort')
const sensibles = (theme: string) => Object.entries(C.themes[theme]!.sensibles).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => 'les ' + C.categories[k]!.court).join(' et ')
function Mission({ e, id, demande }: { e: Etat; id: string; demande: number }) {
  const m = C.missions[id]!, D = C.dotations.missions[id]!, x = e.brouillon.missions[id]!, p = pasMission(id), n = Math.floor(limiteMission(id) / p + 1e-9), base = e.v['bu.missions:' + id] ?? m.montant, poser = (k: number) => faire({ type: 'budget', volet: 'missions', id, valeur: Math.round(Math.max(-n, Math.min(n, k)) * p * 10) / 10 }), k = Math.round(x / p), etat = etatService(e, id)
  return <section class="mission"><h3>{m.nom}</h3><p class="somme"><b>{nombre(base + x, 1)} milliards d’euros</b>{x ? <span>{x > 0 ? '+' : '−'} {montantFr(Math.abs(x))}</span> : <span>inchangé</span>}</p>
    <div class="reglette"><button aria-label={`Donner moins : ${m.nom}`} disabled={k <= -n} onClick={() => poser(k - 1)}>−</button><input type="range" min={-n} max={n} step={1} value={k} aria-label={`${m.nom}, variation`} aria-valuetext={x ? `${signe(x, 1)} milliards` : 'inchangé'} onInput={ev => poser(+ev.currentTarget.value)} /><button aria-label={`Donner plus : ${m.nom}`} disabled={k >= n} onClick={() => poser(k + 1)}>+</button></div>
    {demande > 0 && <p class="note9 demande">Le ministre demande {montantFr(demande)} de plus. {Math.abs(x - demande) > .01 ? <button class="lien" onClick={() => poser(Math.round(demande / p))}>Mettre cette somme</button> : 'C’est ce que vous donnez.'}</p>}
    <dl class="besoins"><dt>À quoi cela sert</dt><dd>{D.sert}</dd><dt>Ce qui manque</dt><dd class={etat}>{D.manque[etat]}</dd></dl>
    <div class="plusmoins"><div class={x > 0 ? 'actif' : ''}><h4>Si vous donnez plus</h4><p>{D.plus}</p></div><div class={x < 0 ? 'actif' : ''}><h4>Si vous donnez moins</h4><p>{D.moins}</p></div></div>
    {x !== 0 && <p class="note9">Avec votre choix, l’effet sera {FORCE(Math.abs(x) / m.montant)}. Ceux qui y regarderont de près : {sensibles(m.theme)}.</p>}</section>
}
const QUESTIONS: { id: GesteEntretien; nom: string; dit: string }[] = [{ id: 'ecouter', nom: 'Quelle est votre demande ?', dit: '« Quelle est votre demande ? »' }, { id: 'chiffre', nom: 'Combien ?', dit: '« Combien ? »' }, { id: 'moins', nom: 'Et si je donne moins ?', dit: '« Et si je vous donne moins ? »' }, { id: 'economie', nom: 'Où économiser ?', dit: '« Où peut-on économiser ? »' }]
function Ministere({ e, poste }: { e: Etat; poste: string }) {
  const P = C.postes.find(p => p.id === poste)!, m = MINISTRABLES.get(e.ministres[poste]!)!, eco = poste === 'economie', cle = 'bud:' + poste, x = entretienDe(e, poste).accord, d = demandeDe(e, poste), L = missionsVues(e, poste), autres = Object.keys(C.missions).filter(k => C.missions[k]!.poste === poste && !L.includes(k)), c = compter(e, e.brouillon, textesOuverts(e)), voulu = effortVoulu(e)
  const parler = (quoi: GesteEntretien, dit: string) => { const avant = M.e!.v['ex.min.loyaute:' + poste]!, r = faire({ type: 'entretien', poste, quoi }); if (r.refus) { dire(cle, { c: 'n', t: r.refus }); return } const apres = M.e!.v['ex.min.loyaute:' + poste]!, s = apres > avant + .1 ? 'Le ministre repart un peu plus loyal.' : apres < avant - .1 ? 'Le ministre repart un peu moins loyal.' : ''; dire(cle, { c: 'v', t: dit }, { c: '', t: r.retour!.paras[0]! }, { c: 'c', t: [s, ['accorder', 'moitie', 'refuser', 'effort'].includes(quoi) && !eco && !['effort_non'].includes(M.e!.entretiens[poste]?.accord ?? '') && 'C’est inscrit dans la copie, à valider.'].filter(Boolean).join(' ') }) }
  useEffect(() => { if (!M.fils.get(cle)?.length) { const r = faire({ type: 'entretien', poste, quoi: 'ecouter' }); if (r.retour) dire(cle, { c: '', t: r.retour.paras[0]! }) } }, [])
  return <><p class="note9"><Lien vers="budget">Le budget</Lien>, ministère {C.postes.indexOf(P) + 1} sur {C.postes.length}</p><h1 class="tit">{P.nom}</h1>
    <section class="entretien"><div><Portrait qui={m} haut={250} pas={4} /><p><b>{m.nom}</b><br />{maj(loyaute(e.v['ex.min.loyaute:' + poste]!))}. {x && ACCORDS[x] + '.'}</p></div>
      <div><Fil cle={cle} /><h4>Demander</h4><div class="puces">{QUESTIONS.map(q => <button key={q.id} onClick={() => parler(q.id, q.dit)}>{q.nom}</button>)}</div>
        <h4>Répondre</h4><div class="puces fort">{eco ? <><button aria-pressed={x === 'accorde'} onClick={() => parler('accorder', '« Vous aurez cet effort. »')}>Promettre cet effort</button><button aria-pressed={x === 'refuse'} onClick={() => parler('refuser', '« Non. Pas cette année. »')}>Refuser</button></> : <><button aria-pressed={x === 'accorde'} onClick={() => parler('accorder', `« C’est d’accord : ${montantFr(d.total)}. »`)}>Accorder {montantFr(d.total)}</button><button aria-pressed={x === 'moitie'} onClick={() => parler('moitie', '« Vous aurez la moitié. »')}>Accorder la moitié</button><button aria-pressed={x === 'refuse'} onClick={() => parler('refuser', '« Non. Vos crédits ne bougent pas. »')}>Refuser</button><button aria-pressed={x === 'effort'} onClick={() => parler('effort', '« J’ai besoin que vous rendiez de l’argent. »')}>Demander un effort</button></>}</div></div></section>
    <Parole e={e} poste={poste} nom={m.nom} cle={cle} />
    {eco ? <section class="mission"><h3>L’effort demandé</h3><p>Ce ministre n’a pas de crédits à défendre. Il défend l’équilibre des comptes. Il demande {voulu} milliards d’euros d’effort. Votre copie en compte {nombre(c.effortMd, 1)}.</p><dl class="besoins"><dt>À quoi cela sert</dt><dd>À réduire le déficit, et à garder la confiance de ceux qui prêtent à l’État.</dd><dt>Si vous faites moins</dt><dd>{C.entretiens.economie.moins}</dd></dl><div class="actes"><Lien class="act sec" vers="budget" arg="recettes">Chercher dans les recettes</Lien><Lien class="act sec" vers="budget" arg="secu">Chercher dans la Sécurité sociale</Lien></div></section>
      : <><h2>{L.length > 1 ? 'Ses crédits' : 'Son crédit'}</h2>{L.map(k => <Mission key={k} e={e} id={k} demande={d.missions.find(y => y.id === k)?.montant ?? 0} />)}</>}
    {autres.length > 0 && <p class="note9">Le reste suit les prix : {autres.map(k => C.missions[k]!.nom.toLowerCase()).join(', ')}. Votre conseiller budget s’en charge.</p>}
    <Pages ici={poste} /></>
}

// ——— Recettes et Sécurité sociale ———
function Curseurs({ e, volet }: { e: Etat; volet: 'recettes' | 'secu' }) {
  const tout = volet === 'recettes' ? C.recettes : C.secu, notes = C.dotations[volet], l = vues(e, tout, notes, volet)
  return <><p class="note9"><Lien vers="budget">Le budget</Lien></p><h1 class="tit">{volet === 'recettes' ? 'Recettes de l’État' : 'Sécurité sociale'}</h1><p class="intro">{volet === 'recettes' ? 'Chaque impôt en plus réduit le déficit, et déplaît à quelqu’un.' : 'Les retraites, les soins, les cotisations. Presque tout le monde est concerné.'}</p>
    {l.map(r => { const x = e.brouillon[volet][r.id]!, N = notes[r.id]!, perd = Object.entries(r.cat).filter(([, v]) => v * x < -.35).sort((a, b) => a[1] * x - b[1] * x).slice(0, 3).map(([k]) => 'les ' + C.categories[k]!.court), gagne = Object.entries(r.cat).filter(([, v]) => v * x > .35).sort((a, b) => b[1] * x - a[1] * x).slice(0, 3).map(([k]) => 'les ' + C.categories[k]!.court), haut = r.crans.some(n => n > 0), bas = true
      return <section class="mission" key={r.id}><h3>{r.nom}</h3><p>{N.sert}</p><Puces nom={r.nom} valeur={x} choix={r.crans.map((n, i) => ({ id: n, nom: typo(maj(r.libelles[i]!)) + (n ? `, ${md(r.gain * n)}` : '') }))} change={v => faire({ type: 'budget', volet, id: r.id, valeur: v })} />
        <div class="plusmoins">{haut && <div class={x > 0 ? 'actif' : ''}><h4>{r.id === 'hopital' ? 'Si vous donnez plus' : 'Si vous allez plus loin'}</h4><p>{N.plus}</p></div>}{bas && <div class={x < 0 || (!x && r.crans[0] === 0) ? 'actif' : ''}><h4>{r.id === 'hopital' ? 'Si vous donnez moins' : r.crans[0]! < 0 ? 'Si vous allez dans l’autre sens' : 'Si vous n’y touchez pas'}</h4><p>{N.moins}</p></div>}</div>
        {x !== 0 && (perd.length > 0 || gagne.length > 0 || !!r.patronat) && <p class="note9">{perd.length > 0 && `Y perdent surtout : ${perd.join(', ')}. `}{gagne.length > 0 && `Y gagnent surtout : ${gagne.join(', ')}. `}{(r.patronat ?? 0) * x < -4 && 'Le patronat protestera.'}</p>}</section> })}
    {l.length < tout.length && <p class="note9">Le reste ne change pas : {tout.filter(r => !l.includes(r)).map(r => r.nom.toLowerCase()).join(', ')}.</p>}
    <Pages ici={volet} /></>
}
