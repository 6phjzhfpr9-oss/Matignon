import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { C, candidats, dateFr, maj, MINISTRABLES, NIVEAUX } from '../../moteur/index.ts'
import type { Etat, Ministrable, NiveauId, PM } from '../../moteur/index.ts'
import { Feuille, Hemi, Lien, Portrait, Puces } from '../composants.tsx'
import { accord, choisirAccord, possible } from '../ia.ts'
import { TEXTE_ACCORD } from './parole.tsx'
import { aller, commencer, importerPartie, M, reprendre, revenir, useMagasin } from '../magasin.ts'
import * as S from '../sauvegarde.ts'

export function Titre() {
  const [derniere, poser] = useState<S.Fiche | null>(null)
  useEffect(() => { void S.lister().then(l => poser(l.find(f => !f.fin) ?? null)) }, [])
  return <div class="titre"><h1>Matignon</h1><p class="dir">Sous la direction de<span>Nathaël Garcia Cambour</span></p>
    <div class="actes"><Lien class="act" vers="depart">Nouvelle partie</Lien>
      <button class="act sec" disabled={!derniere} onClick={() => derniere && reprendre(derniere.id, derniere.etat)}>{derniere ? `Reprendre, ${derniere.nom}` : 'Reprendre'}</button>
      <Lien class="act sec" vers="parties">Vos parties</Lien><Lien class="act sec" vers="regles">Comment jouer</Lien></div></div>
}

export function Regles() {
  return <Feuille><h1 class="tit">Comment jouer</h1>
    <p class="intro">Vous dirigez le gouvernement. Vous n’avez pas de majorité. Il faut tenir.</p>
    <h2>Un mois</h2><p>Vous gouvernez mois par mois. Vingt demi-journées sont à vous. Chaque démarche en consomme. Une crise, un vote, une censure ou une campagne interrompent le mois.</p><p>En bas de l’écran, une ligne vous dit toujours quoi faire ensuite. Quand tout est traité, elle vous le dit aussi.</p>
    <h2>Un dossier</h2><p>Chaque dossier a sa propre histoire, ses interlocuteurs et ses issues. Il n’y a pas de recette : ce qui sauve un contrat enterre un conflit. Lisez la note du cabinet, cherchez ce que veulent les gens en face, puis choisissez un ordre et des renoncements.</p><p>Les réponses prennent des jours ou des semaines. Une chose obtenue ne s’obtient pas deux fois. Rappeler sans rien de neuf ne fait rien avancer et agace. Certains choix en ferment d’autres. Se retirer est parfois la bonne décision.</p><p>Un dossier laissé seul se règle sans vous, rarement à votre avantage. Quand il se referme, vous lisez un bilan et ce qui s’est passé dans la réalité.</p>
    <h2>Une crise</h2><p>Les premiers jours se jouent un par un, avec trois ordres par jour. Ensuite, la cellule est levée et le dossier continue mois par mois.</p>
    <h2>Vos conseillers</h2><p>Ils ne décident pas. Chacun a sa pente : l’argent, l’image, le dialogue, la diplomatie. Ils parlent en probabilités et se trompent.</p>
    <h2>Votre marge de manœuvre</h2><p>Au bureau, cinq lignes disent ce que vous pouvez vous permettre : face au gouvernement, au président, aux élus, au Parlement, et avec l’argent de l’État. C’est une idée, pas une mesure.</p>
    <h2>Le budget</h2><p>Ouvrez un ministère, écoutez le ministre, donnez plus ou moins, puis validez la copie. Elle est enregistrée. Vous pouvez la reprendre les mois suivants.</p>
    <h2>Ce que vous savez</h2><p>Le jeu n’affiche pas ses jauges. Vous lisez des notes, des sondages, la presse et l’avis de vos conseillers. Ils se trompent parfois, chacun à sa façon.</p>
    <h2>Comment cela finit</h2><p>Une motion de censure réunit la majorité des députés. Ou le baromètre mensuel vous donne moins de 10 % : le président demande alors votre démission. Ou vous perdez une élection. Ou vous partez.</p>
    <h2>Trois niveaux</h2><ul class="lignes">{C.niveaux.map(n => <li key={n.id}><b>{n.nom}.</b> {n.ligne}</li>)}</ul>
    <h2>Vos parties</h2><p>Le jeu enregistre tout, dans ce navigateur. Vous pouvez exporter une partie, la reprendre ailleurs, ou revenir quelques mois en arrière.</p>
    <p class="note9 bas-note">Les personnes, les entreprises et les médias sont inventés. Les partis ressemblent aux vrais, avec un nom légèrement changé, et leurs dirigeants sont fictifs. Les règles constitutionnelles et les ordres de grandeur viennent de sources publiques.</p>
    <div class="actes"><Lien class="act" vers={M.e ? 'bureau' : 'depart'}>{M.e ? 'Revenir au bureau' : 'Nouvelle partie'}</Lien><Lien class="act sec" vers="titre">Écran titre</Lien></div>
    <ChoixIA /></Feuille>
}

// Le choix de l'IA se change à tout moment. Sans relais configuré, il n'y a rien à choisir.
function ChoixIA() {
  const [, revoir] = useState(0), x = accord()
  if (!possible()) return <><h2>Les dialogues avec les ministres</h2><p>Vous pouvez leur écrire avec vos mots. Ils répondent avec des phrases écrites d’avance. Rien ne quitte votre navigateur.</p></>
  return <><h2>Les dialogues avec les ministres</h2><p>{TEXTE_ACCORD} L’IA ne décide de rien dans la partie.</p><Puces nom="Dialogues" valeur={x ?? undefined} choix={[{ id: 'oui' as const, nom: 'Avec l’IA' }, { id: 'non' as const, nom: 'Sans IA' }]} change={v => { choisirAccord(v); revoir(n => n + 1) }} /></>
}

const quand = (t: number) => new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t)
export function Parties() {
  const [l, poser] = useState<S.Fiche[] | null>(null), [ouverte, ouvrir] = useState<string | null>(null), [ins, setIns] = useState<S.Instantane[]>([]), [dit, dire] = useState(''), [aEffacer, efface] = useState<string | null>(null)
  const zone = useRef<HTMLTextAreaElement>(null), relire = () => void S.lister().then(poser)
  useEffect(relire, [])
  const importer = async (t: string) => { try { await importerPartie(t) } catch (x) { dire((x as Error).message) } }
  const copier = async (e: Etat) => { const t = await S.exporter(e); zone.current!.value = t; try { await navigator.clipboard.writeText(t); dire('Copié. Collez ce texte dans un fichier ou un message.') } catch { zone.current!.focus(); zone.current!.select(); dire('Le texte est sélectionné ci-dessous. Copiez-le.') } }
  const telecharger = async (f: S.Fiche) => { const t = await S.exporter(f.etat), u = URL.createObjectURL(new Blob([t], { type: 'text/plain' })), x = document.createElement('a'); x.href = u; x.download = `matignon-${f.nom.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-')}-semaine-${f.semaine + 1}.txt`; x.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); dire('Fichier préparé. Si rien ne se télécharge, utilisez « Copier ».') }
  return <Feuille><h1 class="tit">Vos parties</h1>{!S.durable && <p class="marge">Ce navigateur refuse l’enregistrement. Exportez votre partie avant de fermer la page.</p>}
    {l && !l.length && <p class="intro">Aucune partie pour l’instant.</p>}
    <ul class="parties">{l?.map(f => <li key={f.id}><div><b>{f.nom}</b><span>{f.fin ? 'Terminée' : 'En cours'}, {dateFr(f.semaine)}, mois {Math.round(f.semaine / 4.35) + 1}. Niveau {(NIVEAUX.get(f.etat.niveau ?? 'complet')!.nom).toLowerCase()}. Enregistrée le {quand(f.maj)}.</span></div>
      <div class="actes petits"><button class="act" onClick={() => reprendre(f.id, f.etat)}>{f.fin ? 'Relire' : 'Reprendre'}</button><button class="act sec" onClick={() => { if (ouverte === f.id) ouvrir(null); else void S.instantanes(f.id).then(x => { setIns(x); ouvrir(f.id) }) }}>Revenir en arrière</button><button class="act sec" onClick={() => void copier(f.etat)}>Copier</button><button class="act sec" onClick={() => void telecharger(f)}>Fichier</button>
        {aEffacer === f.id ? <><button class="act vin" onClick={() => void S.supprimer(f.id).then(() => { if (M.id === f.id) { M.e = null; M.id = '' } efface(null); relire() })}>Effacer pour de bon</button><button class="act sec" onClick={() => efface(null)}>Garder</button></> : <button class="act sec" onClick={() => efface(f.id)}>Effacer</button>}</div>
      {ouverte === f.id && <div class="retour"><p>Choisissez une date. Tout ce qui a suivi sera oublié.</p><div class="puces">{ins.map(i => <button key={i.cle} onClick={() => void revenir(f.id, i)}>{dateFr(i.semaine)}</button>)}</div></div>}</li>)}</ul>
    <h2>Importer une partie</h2><p>Collez le texte exporté, ou choisissez le fichier.</p><textarea ref={zone} rows={4} aria-label="Texte d’une partie exportée" spellcheck={false} />
    <div class="actes"><button class="act" onClick={() => void importer(zone.current!.value)}>Importer ce texte</button><label class="act sec fichier">Choisir un fichier<input type="file" accept=".txt,text/plain" onChange={ev => { const f = ev.currentTarget.files?.[0]; if (f) void f.text().then(importer) }} /></label><Lien class="act sec" vers={M.e ? 'bureau' : 'titre'}>Retour</Lien></div>
    <p class="marge" aria-live="polite" hidden={!dit}>{dit}</p></Feuille>
}

// ——— Création ———
interface Projet { niveau: NiveauId; pm: PM; ministres: Record<string, string>; graine: number; autres: number }
const neuf = (): Projet => ({ niveau: 'moyen', pm: { prenom: 'Camille', nom: 'Aubrey', genre: 'f', parcours: 'administration', parti: 'elan', forces: ['negociation', 'technique'], faiblesse: 'medias' }, ministres: {}, graine: Math.floor(Math.random() * 2 ** 31), autres: 0 })
let projet = neuf()
const DEPARTS = [
  { t: 'Majorité relative', d: 'Lundi 4 septembre 2028', p: 'Aucun camp ne peut gouverner seul. Le budget doit être déposé avant le 3 octobre. Votre prédécesseur a tenu sept mois.', s: 'Votre socle : 209 sièges. La censure en demande 288.', n: 209, deb: 217 },
  { t: 'Cohabitation', d: 'Lundi 9 juillet 2029', p: 'Le président a dissous et perdu. Il vous nomme parce qu’il n’a pas le choix.', s: 'Votre majorité : 301 sièges, contre l’Élysée.', n: 301, deb: 0 },
  { t: 'Majorité absolue', d: 'Lundi 28 juin 2027', p: 'Tout est possible, donc tout vous sera reproché. L’opposition est dans la rue.', s: 'Votre majorité : 334 sièges. Pour l’instant.', n: 334, deb: 120 },
]
export function Depart() {
  const [, maj_] = useState(0), p = projet.pm, change = (x: Partial<PM>) => { Object.assign(p, x); maj_(n => n + 1) }, K = C.creation, texte = (l: { id: string; texte?: string }[], id: string) => l.find(x => x.id === id)?.texte
  const pret = p.nom.trim() && p.prenom.trim() && p.forces.length === 2
  return <Feuille large><h1 class="tit">Le jour de votre nomination</h1>
    <h2>Quel niveau ?</h2><div class="trois niveaux">{C.niveaux.map(n => <button key={n.id} class="choix" aria-pressed={projet.niveau === n.id} onClick={() => { projet.niveau = n.id; maj_(k => k + 1) }}><h3>{n.nom}</h3><p>{n.ligne}</p></button>)}</div><p class="note9">Partout, une popularité sous 10 % au baromètre mensuel vous coûte votre poste.</p>
    <h2>Quelle situation ?</h2><div class="trois">{DEPARTS.map((d, i) => <button key={d.t} class="choix" aria-pressed={i === 0} disabled={i > 0}><Hemi libelle={d.s} classes={Array.from({ length: 577 }, (_, k) => (k >= d.deb && k < d.deb + d.n ? 'gauche' : 'vide'))} /><h3>{d.t}</h3><p>{d.d}</p><p>{d.p}</p><p>{d.s}</p>{i > 0 && <p><em>Pas encore jouable.</em></p>}</button>)}</div>
    <h2>Qui êtes-vous ?</h2><div class="form">
      <label><span>Prénom</span><input type="text" value={p.prenom} maxLength={24} autocomplete="off" onInput={x => change({ prenom: x.currentTarget.value })} /></label>
      <label><span>Nom</span><input type="text" value={p.nom} maxLength={30} autocomplete="off" onInput={x => change({ nom: x.currentTarget.value })} /></label>
      <fieldset><legend>On vous appellera</legend><Puces nom="Titre" valeur={p.genre} choix={[{ id: 'f' as const, nom: 'Première ministre' }, { id: 'm' as const, nom: 'Premier ministre' }]} change={genre => change({ genre })} /></fieldset>
      <fieldset><legend>Votre parti</legend><Puces nom="Parti" valeur={p.parti} choix={K.partis} change={parti => change({ parti })} /><p class="note9">{texte(K.partis, p.parti)}</p></fieldset>
      <fieldset><legend>Votre parcours</legend><Puces nom="Parcours" valeur={p.parcours} choix={K.parcours} change={parcours => change({ parcours })} /><p class="note9">{texte(K.parcours, p.parcours)}</p></fieldset>
      <fieldset><legend>Votre faiblesse</legend><Puces nom="Faiblesse" valeur={p.faiblesse} choix={K.faiblesses} change={faiblesse => change({ faiblesse })} /><p class="note9">{texte(K.faiblesses, p.faiblesse)}</p></fieldset>
      <fieldset><legend>Vos deux forces</legend><Puces nom="Forces" valeur={p.forces} choix={K.forces} change={f => change({ forces: p.forces.includes(f) ? p.forces.filter(x => x !== f) : [...p.forces.slice(-1), f] })} /></fieldset></div>
    <div class="actes"><button class="act" disabled={!pret} onClick={() => { p.nom = p.nom.trim(); p.prenom = p.prenom.trim(); aller('gouvernement', C.postes[0]!.id) }}>Former le gouvernement</button><Lien class="act sec" vers="titre">Retour</Lien></div></Feuille>
}
export const parti = (id: string) => (id === 'sans' ? 'sans parti' : C.groupes[id]?.nom ?? id)
export const metier = (m: Ministrable) => `${m.age} ans, ${parti(m.parti)}`
function remarque(m: Ministrable, demande: string[]): string {
  if (demande.includes(m.parti)) return '« Son parti réclamait ce poste. Il ne vous dira pas merci, il dira enfin. »'
  if (m.parti === 'sans') return '« Personne ne sera content, donc personne ne sera vexé. C’est une définition de l’équilibre. »'
  return m.ambition > 65 ? '« Il faudra aussi gérer son agenda. Il est plus chargé que le vôtre, et plus long. »' : `« ${C.groupes[demande[0]!]?.court ?? 'Un allié'} attendait ce poste. On vous le rappellera, sans doute un soir de vote. »`
}
export function Gouvernement({ arg }: { arg: string }) {
  const [, maj_] = useState(0), i = Math.max(0, C.postes.findIndex(p => p.id === arg)), poste = C.postes[i]!, pris = projet.ministres
  const libres = useMemo(() => candidats(null, poste.id).filter(m => !Object.entries(pris).some(([k, v]) => v === m.id && k !== poste.id)), [poste.id])
  const rang = [...libres].sort((a, b) => ((a.id.length * 7919 + projet.graine) % 97) - ((b.id.length * 7919 + projet.graine) % 97)), pages = Math.max(1, Math.ceil(rang.length / 3)), page = projet.autres % pages, trois = rang.slice(page * 3, page * 3 + 3).concat(rang).slice(0, 3)
  const choisi = pris[poste.id] ? MINISTRABLES.get(pris[poste.id]!)! : null, dernier = i === C.postes.length - 1
  const completer = () => { for (const p of C.postes) if (!pris[p.id]) { const l = candidats(null, p.id).filter(m => !Object.values(pris).includes(m.id)).sort((a, b) => b.competence + b.loyaute - a.competence - a.loyaute); pris[p.id] = l[Math.min(l.length - 1, 1)]!.id } }
  const finir = () => { completer(); const p = projet; projet = { ...neuf(), niveau: p.niveau, pm: { ...p.pm } }; commencer({ niveau: p.niveau, graine: p.graine, pm: { ...p.pm }, ministres: { ...p.ministres } }) }
  const d = poste.demande.map(x => maj(C.groupes[x]!.le))
  return <Feuille large><p class="note9">Poste {i + 1} sur {C.postes.length}</p><h1 class="tit">{poste.nom}</h1>
    <p class="intro">Le président nomme les ministres sur votre proposition. {d[0]} {/^Les /.test(d[0]!) ? 'réclament' : 'réclame'} ce poste.{d[1] ? ` ${d[1]} aussi.` : ''}</p>
    <div class="trois">{trois.map(m => <button key={m.id} class="choix" aria-pressed={choisi?.id === m.id} onClick={() => { pris[poste.id] = m.id; maj_(n => n + 1) }}><Portrait qui={m} haut={270} /><h3>{m.nom}</h3><p>{metier(m)}</p><p>{m.bio}</p><p>{m.note}</p></button>)}</div>
    <p class="marge" aria-live="polite">{choisi ? `Hortense Vial, directrice de votre cabinet : ${remarque(choisi, poste.demande)}` : 'Hortense Vial, directrice de votre cabinet : « Le nom compte moins que celui que vous allez décevoir. »'}</p>
    <div class="actes"><button class="act" disabled={!choisi} onClick={() => { projet.autres = 0; if (dernier) finir(); else aller('gouvernement', C.postes[i + 1]!.id) }}>{dernier ? 'Transmettre la liste à l’Élysée' : 'Poste suivant'}</button>
      {pages > 1 && <button class="act sec" onClick={() => { projet.autres++; maj_(n => n + 1) }}>D’autres noms</button>}
      {i > 0 ? <Lien class="act sec" vers="gouvernement" arg={C.postes[i - 1]!.id}>Poste précédent</Lien> : <Lien class="act sec" vers="depart">Retour</Lien>}
      {!dernier && <button class="act sec" onClick={finir}>Laisser le cabinet compléter</button>}</div></Feuille>
}
export { useMagasin }
