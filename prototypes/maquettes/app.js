import { portrait, transition, NUIT, ENCRE, VIN, BLEU } from './trame.js'
import * as S from './scenes.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const ecran = $('#ecran'), sc = new S.Scene3D($('#scene')), decors = {}
const decor = k => decors[k] ??= ({ facade: S.facade, jour: () => S.bureau(false), nuit: () => S.bureau(true), hemi: () => S.hemicycle(sieges()) })[k]()

// ————— Contenu de démonstration, entièrement inventé —————
const GROUPES = [['La Riposte populaire', 70], ['Front ouvrier et des Outre-mer', 17], ['Écologie et Solidarité', 39], ['Parti du travail et du progrès', 67], ['Territoires et Libertés', 24], ['Élan démocrate', 89], ['Convention humaniste', 37], ['Cap républicain', 35], ['Les Conservateurs', 48], ['Non-inscrits', 11], ['Droite des libertés', 17], ['Alliance patriote', 120]]
function sieges() { // censure acquise 279, hésitants 15 : 70+17+39+12 + 2 + 2 + 17+120 ; 6+5+3+1
  const v = { 0: [70, 0], 1: [17, 0], 2: [39, 0], 3: [12, 6], 4: [2, 5], 8: [0, 3], 9: [2, 1], 10: [17, 0], 11: [120, 0] }, o = []
  GROUPES.forEach(([, n], g) => { const [c = 0, h = 0] = v[g] ?? []; for (let i = 0; i < n; i++) o.push(i < c ? 'censure' : (i - c) % Math.max(1, Math.floor((n - c) / Math.max(h, 1))) === 2 && h ? 'hesite' : 'socle') })
  return o
}
const GENS = {
  kerbrat: { nom: 'Solène Kerhervé', f: { tete: [.95, .88, 1, 1.05], traits: [.35, .9, .8, 1], poil: [2, 1, 0, .16], habit: [1, 0, .15, .87], pose: [-.24, 0, 0] } },
  marsaud: { nom: 'Étienne Marsac', f: { tete: [1.05, 1.1, 1, 1.05], traits: [.8, 1.15, 1.2, 1], poil: [0, .99, 0, .5], habit: [0, 0, 1, 1.1], pose: [-.45, 0, 0] } },
  belhoste: { nom: 'Nadia Belhoste', f: { tete: [.93, .85, 1.02, 1.08], traits: [.4, .95, .8, 1.1], poil: [3, 1, 0, .07], habit: [1, 0, .1, .84], pose: [.34, 0, 0] } },
  roque: { nom: 'Bastien Roque', f: { tete: [1, .98, 1, 1], traits: [.6, 1, 1.1, 1], poil: [0, 1.02, 1, .09], habit: [0, 1, .4, 1.02], pose: [.3, 0, 0], cravate: BLEU } },
  aubertin: { nom: 'Mathilde Aubertin', f: { tete: [.92, .84, 1.02, 1.1], traits: [.45, .85, .7, .95], poil: [2, .98, 0, .42], habit: [1, 2, .6, .84], pose: [-.36, .02, 0] } },
  lestang: { nom: 'Gérard Lestang', f: { tete: [1.04, 1.12, .97, 1], traits: [.9, 1.2, 1.3, 1.05], poil: [1, 1.03, 0, .3], habit: [0, 0, .9, 1.1], pose: [.28, 0, 0], cravate: BLEU } },
}
const etat = { depart: 0, nom: 'Camille Aubrey', civ: 'Première ministre', parcours: 'Haute fonction publique', parti: 'Élan démocrate', forces: ['Négociation', 'Connaissance des dossiers'], faible: 'Médias', ministre: null, dits: [], appel: {} }
const h = (t, ...v) => t.reduce((a, x, i) => a + x + (v[i] ?? ''), '')
const sur = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const puces = (nom, l, sel, multi) => `<div class="puces" data-p="${nom}">${l.map(x => `<button type="button" aria-pressed="${multi ? sel.includes(x) : sel === x}" data-v="${sur(x)}">${x}</button>`).join('')}</div>`

const ECRANS = {
  titre: { nom: 'Titre', scene: 'facade', html: () => h`<div class="titre"><h1>Matignon</h1><p class="dir">Sous la direction de<span>Nathaël Garcia Cambour</span></p>
    <div class="actes"><a class="act" style="text-decoration:none" href="#depart">Nouvelle partie</a><button class="act sec" disabled>Reprendre</button><button class="act sec" disabled>Importer une partie</button></div></div>` },

  depart: { nom: 'Départ', html: () => h`<section class="feuille large"><h1 class="tit">Le jour de votre nomination</h1>
    <div class="trois">${[
      ['Majorité relative', 'Lundi 4 septembre 2028', 'Aucun camp ne peut gouverner seul. Le budget doit être déposé avant le 3 octobre. Votre prédécesseur a tenu sept mois.', 'Votre socle : 209 sièges. La censure en demande 288.', [[209, 1]], 0],
      ['Cohabitation', 'Lundi 9 juillet 2029', 'Le président a dissous et perdu. Il vous nomme parce qu’il n’a pas le choix. Il garde la diplomatie, les armées et la patience.', 'Votre majorité : 301 sièges, contre l’Élysée.', [[301, 1]], 1],
      ['Majorité absolue', 'Lundi 28 juin 2027', 'Tout est possible, donc tout vous sera reproché. L’opposition est dans la rue, les ambitieux sont dans votre camp.', 'Votre majorité : 334 sièges. Pour l’instant.', [[334, 1]], 1]
    ].map(([t, d, p, s, , v], i) => `<button class="choix" data-d="${i}" aria-pressed="${etat.depart === i}"><canvas data-h="${i}" height="150"></canvas><h3>${t}</h3><p>${d}</p><p>${p}</p><p>${s}</p>${v ? '<p><em>Prévu après la première version.</em></p>' : ''}</button>`).join('')}</div>
    <h2>Qui êtes-vous ?</h2><div class="form">
      <label><span>Nom</span><input type="text" id="nom" value="${sur(etat.nom)}" maxlength="40"></label>
      <label><span>Titre</span><select id="civ"><option>Première ministre</option><option ${etat.civ === 'Premier ministre' ? 'selected' : ''}>Premier ministre</option></select></label>
      <fieldset><legend>Parcours</legend>${puces('parcours', ['Haute fonction publique', 'Mairie', 'Entreprise', 'Syndicalisme', 'Médecine', 'Université'], etat.parcours)}</fieldset>
      <fieldset><legend>Parti, compatible avec ce départ</legend>${puces('parti', ['Élan démocrate', 'Convention humaniste', 'Cap républicain', 'Les Conservateurs'], etat.parti)}</fieldset>
      <fieldset><legend>Deux forces</legend>${puces('forces', ['Négociation', 'Connaissance des dossiers', 'Parole publique', 'Réseaux locaux', 'Sang-froid', 'Europe'], etat.forces, true)}</fieldset>
      <fieldset><legend>Une faiblesse</legend>${puces('faible', ['Médias', 'Orgueil', 'Santé fragile', 'Affaire ancienne', 'Peu d’alliés'], etat.faible)}</fieldset></div>
    <p id="portraitpm" style="margin-top:20px"></p><div class="actes"><a class="act" style="text-decoration:none" href="#equipe">Former le gouvernement</a></div></section>`,
    apres: () => {
      const dessine = () => $$('canvas[data-h]').forEach(c => hemi2d(c, [209, 301, 334][+c.dataset.h], +c.dataset.h)); dessine()
      const texte = () => { $('#portraitpm').textContent = `${etat.nom}, ${etat.civ.toLowerCase()}. ${{ 'Haute fonction publique': 'Les directeurs d’administration vous connaissent. Le pays, beaucoup moins.', Mairie: 'Les élus locaux vous parlent franchement. Les ministères vous testent.', Entreprise: 'Le patronat vous fait crédit. Les syndicats attendent votre premier faux pas.', Syndicalisme: 'Vous savez lire une salle. Une partie de votre camp ne vous le pardonne pas.', Médecine: 'On vous croit sur la santé. On vous attend sur tout le reste.', Université: 'Vous avez écrit sur le pouvoir. Vos phrases seront relues.' }[etat.parcours]}` }; texte()
      $$('.choix').forEach(b => b.onclick = () => { etat.depart = +b.dataset.d; $$('.choix').forEach(x => x.setAttribute('aria-pressed', x === b)) })
      $('#nom').oninput = e => { etat.nom = e.target.value || 'Camille Aubrey'; texte() }; $('#civ').onchange = e => { etat.civ = e.target.value; texte() }
      $$('[data-p]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = g.dataset.p, v = b.dataset.v; if (k === 'forces') { etat.forces = etat.forces.includes(v) ? etat.forces.filter(x => x !== v) : [...etat.forces.slice(-1), v] } else etat[k] = v; $$('button', g).forEach(x => x.setAttribute('aria-pressed', k === 'forces' ? etat.forces.includes(x.dataset.v) : etat[k] === x.dataset.v)); texte() })
    } },

  equipe: { nom: 'Gouvernement', html: () => h`<section class="feuille large"><h1 class="tit">Qui placer à l’Intérieur ?</h1><p style="max-width:66ch;margin-top:12px">Le président nomme les ministres sur votre proposition. Cap républicain réclame ce poste. Les Conservateurs aussi. Il vous reste deux jours.</p>
    <div class="trois">${[
      ['aubertin', 'Préfète, sans parti', 'Quatre préfectures, deux crises tenues. Personne ne lui doit rien, et elle ne doit rien à personne.', 'Le président la connaît mal.'],
      ['lestang', 'Sénateur, Les Conservateurs', 'Vingt-deux ans de Parlement. Il apporte des voix et une liste de demandes.', 'Un dossier de marchés publics de 2019 a été classé. Votre cabinet ne sait pas pourquoi.'],
      ['roque', 'Député, Cap républicain', 'Trente-huit ans, rapide, présent sur tous les plateaux. Il vise plus haut.', 'Le nommer apaise un allié. Il apprendra aussi tout de l’intérieur.']
    ].map(([k, r, p, q]) => `<button class="choix" data-m="${k}" aria-pressed="${etat.ministre === k}"><canvas data-g="${k}" style="height:300px"></canvas><h3>${GENS[k].nom}</h3><p>${r}</p><p>${p}</p><p>${q}</p></button>`).join('')}</div>
    <p class="marge" id="avis" aria-live="polite">Hortense Vial, directrice de votre cabinet : « Le nom compte moins que celui que vous allez décevoir. »</p>
    <div class="actes"><a class="act" style="text-decoration:none" href="#bureau">Transmettre à l’Élysée</a></div></section>`,
    apres: () => { $$('canvas[data-g]').forEach(c => portrait(c, GENS[c.dataset.g].f))
      const A = { aubertin: '« Les deux partis seront furieux ensemble. C’est presque un accord. »', lestang: '« Vous gagnez des voix au Sénat. Demandez-lui quand même ce qui s’est passé en 2019. »', roque: '« Il dira oui avant la fin de la phrase. C’est ce qui m’inquiète. »' }
      $$('[data-m]').forEach(b => b.onclick = () => { etat.ministre = b.dataset.m; $$('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#avis').textContent = 'Hortense Vial : ' + A[etat.ministre] }) } },

  bureau: { nom: 'Bureau', scene: 'jour', html: () => h`<div class="haut"><div><strong>Lundi 6 novembre 2028</strong><br>Dixième semaine</div><div>Budget : l’Assemblée a jusqu’à dimanche<br>Baromètre de novembre attendu vendredi</div></div>
    ${[['parapheurs', 'Trois parapheurs', 'Un décret attend votre signature', '#equipe', ''], ['note', 'Note du préfet', 'Fos-sur-Mer, raffinerie arrêtée', '#note', 'urgent'], ['telephone', 'Solène Kerhervé', 'Députée, en ligne', '#appel', 'urgent'], ['presse', 'La presse du matin', 'Vous n’êtes pas en une. Presque', '#presse', '']].map(([a, t, s, l, c]) => `<button class="eti ${c}" data-a="${a}" data-l="${l}"><b>${t}</b><span>${s}</span></button>`).join('')}
    <div class="bas"><span>Votre semaine</span><span class="dj" role="img" aria-label="Quatre demi-journées prises sur dix">${Array.from({ length: 10 }, (_, i) => `<i class="${i < 4 ? 'p' : ''}"></i>`).join('')}</span><span>Quatre demi-journées prises, six libres</span><a class="act" style="text-decoration:none" href="#nuit">Finir la semaine</a></div>`,
    apres: () => { $$('.eti').forEach(b => b.onclick = () => { location.hash = b.dataset.l })
      sc.apres = pr => $$('.eti').forEach(b => { const [x, y] = pr(sc.d.ancres[b.dataset.a]), w = b.offsetWidth / 2 + 10; b.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; b.style.top = Math.max(150, y - 18) + 'px' }) } },

  note: { nom: 'Note', scene: 'jour', decal: .30, html: () => h`<article class="feuille"><h1 class="tit">Raffinerie de Fos-sur-Mer : arrêt depuis dimanche soir</h1>
    <dl class="ent"><dt>De</dt><dd>Le préfet de région</dd><dt>À</dt><dd>${sur(etat.nom)}, ${etat.civ.toLowerCase()}</dd><dt>Date</dt><dd>Lundi 6 novembre 2028, 7 h 40</dd></dl>
    <p>Le site est arrêté depuis hier, 22 heures. Entre 300 et 500 personnes bloquent les deux accès. L’intersyndicale parle de 800. Aucun incident.</p>
    <p>Le motif affiché est l’accord salarial de mars, que la direction n’applique pas. Les délégués évoquent aussi le budget. Je ne sais pas encore lequel des deux motifs compte le plus.</p>
    <h2>Ce que nous savons des stocks</h2><p>Les dépôts du Sud-Est tiennent <strong style="font-weight:500">de six à neuf jours</strong>. L’exploitant dit douze. En mars, il disait dix et nous avons manqué au septième.</p>
    <h2>Ce qui peut arriver</h2><p>La réquisition est possible en droit. Elle rouvrirait un accès en deux jours. En 1963, elle avait durci la grève des mineurs. Les agents de Dunkerque votent mercredi.</p>
    <p class="marge">En marge, de la main d’Hortense Vial : « Le préfet est prudent, donc c’est pire. Et le délégué est le beau-frère d’un député qui hésite. »</p>
    <div class="comp" id="comp"></div><p id="effet" class="note9" aria-live="polite"></p></article>`,
    apres: () => composeur($('#comp'), {
      'Vous': ['recevez', 'appelez', 'réquisitionnez', 'envoyez un émissaire à', 'laissez attendre'], 'Qui': ['l’intersyndicale', 'la direction du groupe', 'les agents du site', 'le délégué, en secret'],
      'En échange de': ['rien', 'une prime', 'un médiateur', 'l’application de l’accord'], 'Ton': ['cordial', 'ferme', 'discret'] },
      c => c.Vous === 'réquisitionnez' ? `Vous réquisitionnez ${c.Qui === 'les agents du site' ? c.Qui : 'les agents du site'}, d’un ton ${c.Ton}.` : `Vous ${c.Vous} ${c.Qui}${c['En échange de'] === 'rien' ? ', sans rien proposer' : `, avec sur la table ${{ 'une prime': 'une prime', 'un médiateur': 'un médiateur', 'l’application de l’accord': 'l’application de l’accord' }[c['En échange de']]}`}, d’un ton ${c.Ton}.`,
      'Donner l’ordre', c => { $('#effet').textContent = { 'réquisitionnez': 'Ordre transmis à 9 h 12. Le ministre de l’Intérieur approuve. Le secrétaire général de la centrale ne décroche plus.', 'laissez attendre': 'Aucun ordre transmis. À 18 heures, le préfet rappelle : les accès sont toujours fermés, et un troisième site délibère.' }[c.Vous] ?? (c.Qui === 'la direction du groupe' ? 'Rendez-vous pris à 15 heures. La direction demande qui d’autre est au courant.' : c.Qui.includes('secret') ? 'Il viendra ce soir, par la rue de Babylone. Trois personnes le savent, donc six.' : 'Rendez-vous pris demain à 11 heures. Ils viendront à neuf, pas à trois.') }) },

  sondage: { nom: 'Sondage', scene: 'jour', decal: .30, html: () => h`<article class="feuille"><h1 class="tit">Baromètre de juin : quatorze Français sur cent vous approuvent</h1>
    <p style="margin-top:14px">Vous perdez deux points en un mois et douze depuis février. Le recul touche toutes les catégories. Il est le plus lourd chez les employés, où il avait commencé.</p>
    <div class="def"><table class="fiche"><tbody><tr><td><i>Institut</i>Mesure &amp; Opinion</td><td><i>Commanditaire</i>L’Heure publique</td><td><i>Publication</i>22 juin 2029</td></tr><tr><td><i>Terrain</i>19 et 20 juin 2029</td><td><i>Échantillon</i>1 000 adultes</td><td><i>Inscrits</i>941</td></tr><tr><td><i>Mode</i>Enquête en ligne</td><td><i>Périmètre</i>France, 18 ans et plus</td><td><i>Incertitude</i>Environ 2 points</td></tr></tbody></table></div>
    <figure><figcaption>Figure 1. Part des Français qui approuvent leur action, en %</figcaption><svg id="g" role="img" aria-label="Première ministre : de 33 % en septembre à 14 % en juin. Président : autour de 22 %."></svg><p class="note9" id="lu" aria-live="polite">Source : baromètre mensuel, dix vagues.</p></figure>
    <h2>Par catégorie</h2><div class="def"><table><thead><tr><th>Catégorie</th><th class="n">Mai</th><th class="n">Juin</th></tr></thead><tbody>${[['Cadres et professions intellectuelles', 24, 22], ['Artisans, commerçants, chefs d’entreprise', 17, 15], ['Retraités, étudiants, autres inactifs', 17, 15], ['Professions intermédiaires', 16, 14], ['Employés', 13, 9], ['Agriculteurs', 10, 8], ['Ouvriers', 8, 7]].map(r => `<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td></tr>`).join('')}</tbody></table></div>
    <p>Sous dix points, le président vous demandera votre démission. Quatre points vous en séparent. La marge d’erreur en couvre deux.</p></article>`, apres: () => { const o = new ResizeObserver(courbe); o.observe($('#g')) } },

  appel: { nom: 'Appel', html: () => { const a = etat.appel = { patience: 3, offre: 0 }; return h`<div class="appel"><div class="port"><canvas id="ph"></canvas></div><div class="conv"><h1>Solène Kerhervé</h1><p>Députée du Finistère, Territoires et Libertés. Élue avec 212 voix d’avance.</p>
    <div class="fil" id="fil" aria-live="polite"><p class="c">Hortense Vial, sur un papier : « Son hôpital ferme la nuit depuis août. Elle parlera de la pêche. Ne la croyez pas. »</p><p>« Je vous écoute, mais vite. Au Guilvinec, on me demande pourquoi je vous laisse en vie. »</p></div>
    <div class="comp" id="comp"></div></div></div>` },
    apres: () => { portrait($('#ph'), GENS.kerbrat.f, { pas: 5.4 }); composeur($('#comp'), {
      'Vous': ['promettez un amendement sur', 'cédez un budget pour', 'demandez conseil sur', 'menacez à propos de'], 'Sujet': ['la criée du Guilvinec', 'l’hôpital de Douarnenez', 'la ligne Brest–Quimper'],
      'Contre': ['son abstention', 'son silence', 'rien'], 'Ton': ['cordial', 'ferme', 'confidentiel'] },
      c => c.Vous.startsWith('menacez') ? `Vous la menacez à propos de ${c.Sujet}, ${c.Contre === 'rien' ? 'sans rien demander' : `pour obtenir ${c.Contre}`}, d’un ton ${c.Ton}.` : `Vous lui ${c.Vous.replace('de ', 'de ')} ${c.Sujet}${c.Contre === 'rien' ? ', sans rien demander' : `, contre ${c.Contre}`}, d’un ton ${c.Ton}.`, 'Le dire', repondre) } },

  nuit: { nom: '23 heures', scene: 'hemi', sombre: true, decal: .17, html: () => h`<div class="nuit sombre"><div class="horloge"><b>23 h 10</b>Dimanche 12 novembre 2028<br>Vote de la censure demain, 16 heures</div>
    <div class="pan"><h1>Il en faut 288. Ils sont entre 279 et 294.</h1><p style="margin-top:10px">Le compte est d’Hortense Vial, fait à 22 h 40. En octobre, elle s’était trompée de sept voix.</p><h2>Ceux qui n’ont pas choisi</h2>
    <ul class="hes">${[['kerbrat', 'Territoires et Libertés', 'A dit oui à votre cabinet, et non à la radio.'], ['belhoste', 'Parti du travail et du progrès', 'Son groupe s’abstient. Elle n’était pas à la réunion.'], ['marsaud', 'Les Conservateurs', 'Vous l’avez écarté de l’Intérieur en septembre.'], ['roque', 'Cap républicain', 'Répond à vos messages en un mot.']].map(([k, g, t]) => `<li><canvas data-n="${k}"></canvas><div><b>${GENS[k].nom}</b><small>${g}. ${t}</small></div><button data-c="${k}">Appeler</button></li>`).join('')}</ul>
    <p class="note9" style="margin-top:14px" id="suite" aria-live="polite">Il reste le temps de quatre appels. Après minuit, chaque appel dira surtout que vous avez peur.</p></div>
    <div class="leg"><span><i style="background:#DCE5EF"></i>Censure probable</span><span><i style="background:#E58A97"></i>Hésitants</span><span><i style="border:1px solid #8ea0bd"></i>Les autres</span></div></div>`,
    apres: () => { $$('canvas[data-n]').forEach(c => portrait(c, GENS[c.dataset.n].f, { nuit: true, pas: 2.7, zoom: 1.45 })); $$('[data-c]').forEach(b => b.onclick = () => { if (b.dataset.c === 'kerbrat') location.hash = '#appel'; else { b.disabled = true; b.textContent = 'Occupé'; $('#suite').textContent = { belhoste: 'La ligne de Nadia Belhoste est occupée. À cette heure, elle parle à quelqu’un.', marsaud: 'Étienne Marsac ne répond pas. Son assistant dit qu’il dort. Il vient de publier un message.', roque: 'Bastien Roque raccroche, puis écrit : « Demain. »' }[b.dataset.c] } }) } },

  presse: { nom: 'Presse', html: () => h`<article class="une"><p class="nomj">L’Heure publique</p><div class="dat"><span>Mardi 7 novembre 2028</span><span>Édition nationale</span></div>
    <h1>À Fos, la grève que Matignon n’a pas vue venir</h1><p class="ch">Le préfet avait alerté dès le 30 octobre. Le gouvernement assure avoir « suivi la situation ».</p><canvas id="photo"></canvas><p class="note9" style="margin:6px 0 20px">Devant la raffinerie, lundi matin.</p>
    <div class="corps"><p>Ils étaient quatre cents, lundi, devant les grilles. La direction refuse d’appliquer l’accord signé en mars. Les stocks du Sud-Est tiennent une semaine, selon une source préfectorale.</p><p>L’alerte figurait dans une note du 30 octobre, que nous avons consultée. Interrogé, le cabinet répond que cette note « n’avait pas de caractère d’urgence ».</p>
    <h2>Budget : le 49.3 est prêt</h2><p>Trois députés de la majorité disent l’avoir appris par nous. L’un d’eux ajoute qu’il s’en souviendra.</p><h2>Selon un proche du président</h2><p>« Il soutient sa cheffe du gouvernement. » La phrase a été relue deux fois avant de nous être envoyée.</p></div></article>`,
    apres: () => photo($('#photo'), S.raffinerie()) },
}

// ————— Composants —————
function composeur(z, L, phrase, bouton, dire) {
  const c = Object.fromEntries(Object.entries(L).map(([k, l]) => [k, l[0]]))
  z.innerHTML = Object.entries(L).map(([k, l]) => `<div class="l"><span>${k}</span>${puces(k, l, c[k])}</div>`).join('') + `<p class="phrase"></p><div class="actes" style="margin-top:12px"><button class="act">${bouton}</button></div>`
  const maj = () => $('.phrase', z).textContent = phrase(c); maj()
  $$('[data-p]', z).forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; c[g.dataset.p] = b.dataset.v; $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); maj() })
  $('.act', z).onclick = () => dire(c, phrase(c), $('.act', z))
}
// Réaction : intérêt réel, geste, ton, contrepartie, et mémoire de l'appel. Rien n'est affiché en chiffres.
function repondre(c, dit, bouton) {
  const a = etat.appel, fil = $('#fil'), sujet = c.Sujet, geste = c.Vous.split(' ')[0]
  const interet = { 'la criée du Guilvinec': 1, 'l’hôpital de Douarnenez': 3, 'la ligne Brest–Quimper': .5 }[sujet], poids = { promettez: 1, cédez: 1.9, demandez: .8, menacez: -2.4 }[geste], ton = { cordial: .2, ferme: geste === 'menacez' ? -1 : -.3, confidentiel: sujet.includes('hôpital') ? 1.1 : -.2 }[c.Ton], prix = { 'son abstention': 3.6, 'son silence': 2.2, rien: 0 }[c.Contre]
  const deja = a[sujet + geste] ?? 0; a[sujet + geste] = deja + 1
  const s = interet * Math.max(poids, 0) + (geste === 'menacez' ? -3 : 0) + ton + a.offre * .6 - prix - deja * 1.4; let r, note
  const lieu = { 'la criée du Guilvinec': 'La criée', 'l’hôpital de Douarnenez': 'L’hôpital', 'la ligne Brest–Quimper': 'La ligne' }[sujet]
  if (geste === 'menacez') { a.patience -= 2; r = a.patience > 0 ? '« Vous avez besoin de moi demain et vous me parlez comme ça ce soir. Je le note, avec l’heure. »' : '« Bonne nuit. » Elle a raccroché.'; note = 'Hortense Vial : « Elle appellera un journaliste avant minuit. Peut-être deux. »' }
  else if (deja) { a.patience--; r = `« ${lieu}, vous venez de le dire. Vous avez autre chose ? »`; note = 'Elle a compris que vous n’aviez rien d’autre en réserve.' }
  else if (c.Contre === 'rien') { a.offre += interet > 2 ? 2 : 1; r = geste === 'demandez' ? (interet > 2 ? '« On ne m’a jamais posé la question. » Un silence. « Il faut deux urgentistes, pas une visite. »' : `« ${lieu} ? Demandez aux gens, ils vous diront. Mais merci de demander. »`) : `« Vous donnez sans rien demander ? Alors vous avez vraiment peur. »`; note = geste === 'demandez' ? 'Elle est restée au téléphone plus longtemps que prévu.' : 'Le geste est noté. Le prix du suivant vient de monter.' }
  else if (s >= .3) { r = interet > 2 ? `« Si c’est écrit avant dix heures, je ne prendrai pas part au vote. Écrit, pas promis. »` : `« ${lieu}, c’est un début. Pour demain, je verrai avec mes collègues. »`; note = interet > 2 ? 'Une promesse entre dans votre mémoire. Échéance : demain, dix heures.' : 'Hortense Vial : « Ça veut dire non, avec le sourire. »' }
  else if (s > -1.8) { a.offre += .8; r = `« ${lieu}, d’accord. Mais ${c.Contre === 'son abstention' ? 'mon abstention' : 'mon silence'} vaut plus que ça, et vous le savez. »`; note = 'Elle n’a pas raccroché. Elle attend la suite.' }
  else { a.patience--; r = `« ${lieu} ? Vous avez lu une fiche. Celle d’à côté était la bonne. »`; note = 'Elle attendait un autre sujet.' }
  for (const [k, t] of [['v', dit], ['', r], ['c', note]]) { const p = document.createElement('p'); p.className = k; p.textContent = t; fil.append(p) }
  if (a.patience <= 0 || s >= .3 && interet > 2 && c.Contre !== 'rien') { bouton.disabled = true; bouton.textContent = a.patience <= 0 ? 'Ligne coupée' : 'Appel terminé' }
  fil.lastChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
function hemi2d(c, n, i) { // un siège, un point
  const W = c.clientWidth, H = W * .5, d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.height = H + 'px'; const x = c.getContext('2d'); x.scale(d, d); const R = 11, pl = [], som = Array.from({ length: R }, (_, k) => .42 + k * .055).reduce((a, b) => a + b)
  for (let k = 0; k < R; k++) { const r = .42 + k * .055, m = Math.round(577 * r / som); for (let j = 0; j < m; j++) pl.push([Math.PI * j / (m - 1), r]) } pl.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const deb = [193 + 24, 0, 120][i]; pl.forEach(([a, r], k) => { const moi = k >= deb && k < deb + n; x.beginPath(); x.arc(W / 2 - Math.cos(a) * r * W * .505, H - 4 - Math.sin(a) * r * W * .485, moi ? W * .0088 : W * .0062, 0, 7); x.fillStyle = moi ? VIN : ENCRE; x.globalAlpha = 1; if (moi) x.fill(); else { x.lineWidth = .9; x.strokeStyle = ENCRE; x.stroke() } })
}
function photo(c, d) { const k = document.createElement('canvas'), z = new S.Scene3D(k, { fixe: true }), W = c.clientWidth, H = Math.round(W * 9 / 16); c.style.aspectRatio = 'auto'; c.style.height = H + 'px'; z.d = { ...d, pas: 4.6 }; z.dessine(W, H); c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); z.r.dispose(); z.r.forceContextLoss() }
function courbe() {
  const g = $('#g'); if (!g) return; const W = g.clientWidth, H = 290, l = 34, r = 128, t = 12, b = 34, M = ['sept.', 'oct.', 'nov.', 'déc.', 'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin'], A = [33, 27, 24, 22, 25, 26, 21, 18, 16, 14], B = [24, 23, 21, 22, 24, 23, 22, 21, 22, 23]
  const X = i => l + (W - l - r) * i / 9, Y = v => t + (H - t - b) * (1 - v / 40), li = a => a.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(''); g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.style.height = H + 'px'
  g.innerHTML = [0, 10, 20, 30, 40].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 10 ? '#14243A' : '#B9C6D4'}" stroke-width="${v === 10 ? 1.2 : .7}"/><text x="${l - 8}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('') + M.map((m, i) => W > 560 || !(i % 3) ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${m}</text>` : '').join('')
    + `<path d="${li(B)}" fill="none" stroke="#4F6D8A" stroke-width="2" stroke-dasharray="7 5"/>${B.map((v, i) => `<rect x="${X(i) - 4}" y="${Y(v) - 4}" width="8" height="8" fill="#fff" stroke="#4F6D8A" stroke-width="2"/>`).join('')}<path d="${li(A)}" fill="none" stroke="#7A2E3A" stroke-width="2.4"/>${A.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4.6" fill="#7A2E3A" stroke="#fff" stroke-width="1.5"/>`).join('')}`
    + `<text x="${W - r + 14}" y="${Y(23) + 5}">Président, 23</text><text x="${W - r + 14}" y="${Y(14) + 5}">Vous, 14</text><text x="${W - r + 14}" y="${Y(10) + 5}">Seuil, 10</text><line id="cu" y1="${t}" y2="${H - b}" stroke="#14243A" stroke-width=".8" visibility="hidden"/>`
  g.onpointermove = e => { const i = Math.max(0, Math.min(9, Math.round((e.clientX - g.getBoundingClientRect().left - l) / (W - l - r) * 9))), q = $('#cu'); q.setAttribute('x1', X(i)); q.setAttribute('x2', X(i)); q.setAttribute('visibility', 'visible'); $('#lu').textContent = `${['Septembre', 'Octobre', 'Novembre', 'Décembre', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin'][i]} : vous ${A[i]} %, le président ${B[i]} %.` }
  g.onpointerleave = () => { $('#cu').setAttribute('visibility', 'hidden'); $('#lu').textContent = 'Source : baromètre mensuel, dix vagues.' }
}

// ————— Navigation —————
$('#nav').innerHTML = '<b>Maquettes</b>' + Object.entries(ECRANS).map(([k, e]) => `<a href="#${k}">${e.nom}</a>`).join('') + '<small>Textes, noms et chiffres inventés</small>'
let courant
function affiche(k) {
  const e = ECRANS[k]; courant = k; sc.apres = null; ecran.innerHTML = e.html(); ecran.scrollTop = 0; ecran.className = e.sombre ? 'sombre' : ''
  $('#scene').style.visibility = e.scene ? 'visible' : 'hidden'; $$('#nav a').forEach(a => a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))
  if (e.scene) { sc.r.shadowMap.autoUpdate = true; sc.montre(decor(e.scene), innerWidth > 1000 ? e.decal ?? 0 : 0) } else sc.d = null
  e.apres?.(); window.claude?.hot?.snapshot?.(() => ({ ...etat, appel: {} }))
}
const cle = () => ECRANS[location.hash.slice(1)] ? location.hash.slice(1) : 'titre'
addEventListener('hashchange', () => { const k = cle(); if (k !== courant) transition($('#voile'), ECRANS[k].sombre || ECRANS[courant]?.sombre ? NUIT : ENCRE, () => affiche(k)) })
const lance = d => { if (d?.nom) Object.assign(etat, d, { appel: {} }); document.fonts.ready.then(() => { affiche(cle()); window.pretes = true }) }
window.claude?.hot?.ready ? window.claude.hot.ready(lance) : lance(window.claude?.hot?.data)
window.pret = () => window.pretes
