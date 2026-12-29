// Les décors, construits en volumes simples et rendus par la trame.
import * as T from 'three'
import { matiere, reglage, brut, ENCRE, BLEU, VIN, NUIT } from './trame.js'

const P = Math.PI
export function outils(scene, teinte) {
  const M = (ton, o = {}) => matiere(ton, { ...teinte, ...o })
  const pose = (g, m, x = 0, y = 0, z = 0, r) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); if (r) k.rotation.set(...r); k.castShadow = k.receiveShadow = true; scene.add(k); return k }
  const boite = (w, h, d, m, x, y, z, r) => pose(new T.BoxGeometry(w, h, d), m, x, y, z, r)
  const cyl = (a, b, h, m, x, y, z, r, n = 32) => pose(new T.CylinderGeometry(a, b, h, n), m, x, y, z, r)
  const tour = (pts, m, x, y, z, n = 48) => pose(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), m, x, y, z)
  return { M, pose, boite, cyl, tour }
}
export function soleil(scene, x, y, z, force, etendue = 12, res = 2048) {
  const l = new T.DirectionalLight(0xffffff, force); l.position.set(x, y, z); l.castShadow = true
  Object.assign(l.shadow.camera, { left: -etendue, right: etendue, top: etendue, bottom: -etendue, near: .5, far: 90 }); l.shadow.camera.updateProjectionMatrix()
  l.shadow.mapSize.set(res, res); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3; scene.add(l, l.target); return l
}

// L'hôtel, cour d'honneur. Volume inspiré de l'hôtel de Matignon, sans relevé exact.
export function facade() {
  const s = new T.Scene(); s.background = brut('#FFFFFF'); const c = new T.PerspectiveCamera(30, 1, .1, 200)
  const { M, pose, boite, cyl } = outils(s, {}); const mur = M(.80), pierre = M(.88), noir = M(.05), bois = M(.55), toit = M(.22), sol = M(.80, { ecran: 1 }), feuil = M(.20)
  const fenetre = (f, x, y, w, h) => { const q = new T.Path(); q.moveTo(x - w / 2, y); q.lineTo(x + w / 2, y); q.lineTo(x + w / 2, y + h); q.quadraticCurveTo(x, y + h + .28, x - w / 2, y + h); q.lineTo(x - w / 2, y); f.holes.push(q) }
  const corps = (L, H, x0, z, baies, pas) => {
    const f = new T.Shape(); f.moveTo(-L / 2, 0); f.lineTo(L / 2, 0); f.lineTo(L / 2, H); f.lineTo(-L / 2, H); f.lineTo(-L / 2, 0)
    for (const b of baies) { fenetre(f, b, .55, 1.15, 2.75); fenetre(f, b, 4.75, 1.1, 2.2) }
    pose(new T.ExtrudeGeometry(f, { depth: .55, bevelEnabled: false }), mur, x0, 0, z - .55)
    boite(L, H, .2, noir, x0, H / 2, z - .75); boite(L + .02, H, 5, mur, x0, H / 2, z - 3.4)
    for (const b of baies) for (const [y, h, w] of [[.55, 2.75, 1.15], [4.75, 2.2, 1.1]]) {
      boite(.06, h, .06, bois, x0 + b, y + h / 2, z - .42); for (let i = 1; i < 4; i++) boite(w, .045, .05, bois, x0 + b, y + h * i / 4, z - .42)
      boite(.05, h, .05, bois, x0 + b - w / 2 + .03, y + h / 2, z - .42); boite(.05, h, .05, bois, x0 + b + w / 2 - .03, y + h / 2, z - .42)
      boite(w + .34, .10, .16, pierre, x0 + b, y - .08, z + .05)
      const cl = boite(.24, .42, .16, pierre, x0 + b, y + h + .22, z + .05)
    }
    boite(L + .1, .20, .22, pierre, x0, 4.02, z + .04); boite(L + .16, .45, .16, pierre, x0, .2, z + .02)
    boite(L + .35, .16, .52, pierre, x0, H + .02, z + .1); boite(L + .2, .22, .34, pierre, x0, H - .18, z + .06)
    boite(L + .1, .14, .3, pierre, x0, H + .92, z - .1); boite(L + .1, .10, .3, pierre, x0, H + .2, z - .1)
    const n = Math.round(L / .27), bal = new T.InstancedMesh(new T.CylinderGeometry(.055, .085, .62, 8), pierre, n), k = new T.Matrix4()
    for (let i = 0; i < n; i++) { k.setPosition(x0 - L / 2 + .14 + i * L / n, H + .55, z - .1); bal.setMatrixAt(i, k) } bal.castShadow = bal.receiveShadow = true; s.add(bal)
    for (let x = -L / 2 + .15; x <= L / 2; x += L / Math.max(2, baies.length)) boite(.34, .86, .38, pierre, x0 + x, H + .55, z - .1)
  }
  const G = [-7.6, -5.55, -3.5, -1.45, .6, 2.65].map(x => x + 2.45)
  corps(13.4, 7.7, -10.9, 0, G, 2.05); corps(13.4, 7.7, 10.9, 0, G.map(x => -x), 2.05); corps(8.8, 8.3, 0, 1.5, [-2.7, 0, 2.7], 2.7)
  for (const x of [-4.2, -1.35, 1.35, 4.2]) for (let y = .7; y < 8; y += .58) boite(.52, .50, .12, pierre, x, y, 1.55)
  boite(36, 1.6, 3.5, toit, 0, 8.6, -3.2); for (const x of [-13, -6.5, 6.5, 13]) boite(1.5, 2.0, .8, mur, x, 9.8, -3.2)
  boite(8.2, .20, 1.5, pierre, 0, 4.3, 2.35); for (let x = -4; x <= 4.01; x += .16) cyl(.018, .018, .85, noir, x, 4.85, 3.02, null, 6); boite(8.1, .05, .06, noir, 0, 5.28, 3.02)
  for (const x of [-3.7, -1.35, 1.35, 3.7]) { boite(.34, .7, 1.1, pierre, x, 3.85, 2.2) }
  for (let i = 0; i < 5; i++) boite(9.6 - i * .5, .13, 3.4 - i * .5, pierre, 0, .06 + i * .13, 2.5)
  // drapeau
  cyl(.045, .06, 4.6, noir, 0, 11.2, .6, null, 8)
  ;[BLEU, null, VIN].forEach((e, i) => { const g = new T.BoxGeometry(.92, 1.75, .03, 14, 1, 1), a = g.attributes.position; for (let j = 0; j < a.count; j++) { const X = a.getX(j) + i * .92; a.setZ(j, a.getZ(j) + Math.sin(X * 2.4) * .16); a.setY(j, a.getY(j) - .05 * X * X * .35) } g.computeVertexNormals(); const m = pose(g, M(e ? .16 : 1, { encre: e ?? ENCRE, deux: 1 }), .5 + i * .92, 12.5, .6); m.receiveShadow = false })
  const t = pose(new T.PlaneGeometry(160, 120), sol, 0, 0, 20, [-P / 2, 0, 0]); t.castShadow = false
  for (const [x, z] of [[-7, 5], [7, 5], [-11.5, 5], [11.5, 5], [-16, 5], [16, 5]]) { boite(1.05, .95, 1.05, pierre, x, .48, z); pose(new T.SphereGeometry(.98, 28, 20), feuil, x, 1.95, z) }
  for (const x of [-9.2, 9.2]) { cyl(.05, .09, 3.6, noir, x, 1.8, 10, null, 10); boite(.42, .6, .42, bois, x, 3.9, 10); pose(new T.CylinderGeometry(.02, .36, .26, 4), noir, x, 4.33, 10, [0, P / 4, 0]) }
  // voiture noire qui attend
  const v = new T.Group(); s.add(v); const prof = new T.Shape(); prof.moveTo(-2.35, .35); prof.lineTo(-2.3, .82); prof.quadraticCurveTo(-1.8, .98, -1.45, 1); prof.quadraticCurveTo(-.85, 1.48, -.35, 1.5); prof.lineTo(.75, 1.48); prof.quadraticCurveTo(1.3, 1.4, 1.75, 1.02); prof.lineTo(2.3, .95); prof.lineTo(2.38, .4); prof.lineTo(-2.35, .35)
  const ca = new T.Mesh(new T.ExtrudeGeometry(prof, { depth: 1.7, bevelEnabled: true, bevelSize: .07, bevelThickness: .08, bevelSegments: 3 }), M(.10)); ca.castShadow = ca.receiveShadow = true; ca.position.z = -.85; v.add(ca)
  for (const x of [-1.45, 1.45]) for (const z of [-.86, .92]) { const r = new T.Mesh(new T.CylinderGeometry(.36, .36, .2, 24), M(.03)); r.rotation.x = P / 2; r.position.set(x, .36, z); r.castShadow = true; v.add(r); const j = new T.Mesh(new T.CylinderGeometry(.2, .2, .22, 20), M(.7)); j.rotation.x = P / 2; j.position.set(x, .36, z); v.add(j) }
  v.position.set(4.6, 0, 6.6); v.rotation.y = -.10
  s.add(new T.HemisphereLight(0xffffff, 0x888888, 1.05)); soleil(s, -16, 17, 21, 2.7, 22, 2048)
  return { s, c, vise: [-.5, 5.6, 0], oeil: [-6.5, 2.5, 34], fov: 30, bal: 1.4, monte: .15 }
}

// Le jardin vu de l'étage : terrasse, parterres, bassin, allées, tilleuls taillés, arbres variés, pavillon au fond.
// Tout est posé dans l'axe du regard, de plus en plus clair avec la distance. Un jardin de ministère, sans relevé exact.
function jardin(s, M0, nuit, axe) {
  const M = (t, o) => M0(t, { fin: .68, ...o }), g = new T.Group(); g.position.set(.2, 0, 9); g.rotation.y = axe; s.add(g)
  let h = 11; const al = (a = 0, b = 1) => { h = (h * 16807) % 2147483647; return a + (h / 2147483647) * (b - a) }
  const mats = new Map()
  // Une matière par ton et par lointain : l'air éclaircit ce qui s'éloigne.
  const mat = (t, d, o = {}) => { const k = [Math.round(t * 40), Math.round(d / 30), o.encre ?? ''].join(); if (!mats.has(k)) mats.set(k, M(nuit ? t * .7 : t, { lueur: nuit ? .012 : Math.max(0, d - 70) * .0019, ...o })); return mats.get(k) }
  const S = -7.6, mis = (geo, m, x, y, d, r) => { const k = new T.Mesh(geo, m); k.position.set(x, S + y, -d); if (r) k.rotation.set(...r); g.add(k); return k }
  const semis = (geo, m, l) => { const im = new T.InstancedMesh(geo, m, l.length), q = new T.Matrix4(), v = new T.Vector3(), e = new T.Vector3(), z = new T.Quaternion(); l.forEach(([x, y, d, a, b, c], i) => { im.setMatrixAt(i, q.compose(v.set(x, S + y, -d), z, e.set(a, b ?? a, c ?? a))) }); im.frustumCulled = false; g.add(im) }
  const bloc = (w, y1, l, m, x, d, y0 = 0) => mis(new T.BoxGeometry(w, y1 - y0, l), m, x, (y0 + y1) / 2, d), plat = (w, l, m, x, d, y) => mis(new T.PlaneGeometry(w, l), m, x, y, d, [-P / 2, 0, 0])
  const sphere = new T.SphereGeometry(1, 14, 10), cone = new T.ConeGeometry(1, 1, 12), tronc = new T.CylinderGeometry(.7, 1, 1, 8)
  // Ciel, nuages, gravier, pelouses et leurs bandes de tonte
  mis(new T.PlaneGeometry(900, 260), M(0, { lueur: nuit ? .05 : .9 }), 0, 60, 420); if (!nuit) for (const [x, y, w] of [[-52, 32, 26], [-30, 36, 18], [8, 31, 24], [34, 35, 20]]) for (const [dx, k] of [[0, 1], [.7, .7], [-.6, .6]]) mis(sphere, M(0, { lueur: 1 }), x + dx * w, y + k, 410).scale.set(w * k, 3 * k, 1)
  plat(460, 360, mat(.42, 60), 0, 220, 0)
  const gazon = [mat(.1, 60), mat(.15, 61)]
  for (const c of [-1, 1]) { plat(9.4, 27, gazon[1], c * 8.4, 62, .05); for (let i = 0; i < 13; i++) plat(13, 7, gazon[i % 2], c * 11.2, 107 + i * 7, .05); plat(60, 150, gazon[1], c * 58, 125, .03) }
  // Parterres à la française : bordures de buis, massifs de fleurs, ifs taillés
  const pierre = mat(nuit ? .8 : .6, 60), buis = mat(.09, 60), if_ = mat(.13, 60), vin = nuit ? mat(.5, 60) : M(.2, { encre: VIN }), clair = mat(.8, 60), bleu = nuit ? mat(.4, 60) : M(.2, { encre: BLEU })
  for (const c of [-1, 1]) { const x0 = c * 8.4
    for (const x of [-4.3, 4.3]) bloc(.7, 1, 27, buis, x0 + x, 62); for (const d of [48.8, 57.5, 66.5, 75.2]) bloc(9, 1, .7, buis, x0, d)
    for (const d of [53, 62, 71]) { mis(new T.TorusGeometry(1.5, .3, 6, 24), buis, x0, .3, d, [P / 2, 0, 0]); mis(cone, if_, x0, 2.3, d).scale.set(1.15, 4.6, 1.15); const l = [[], [], []]; for (let i = 0; i < 78; i++) { const a = al(0, 2 * P), r = al(2, 3.5); l[i % 5 < 3 ? 0 : i % 5 - 2].push([x0 + Math.cos(a) * r, .4, d + Math.sin(a) * r, al(.24, .4)]) } semis(sphere, vin, l[0]); semis(sphere, clair, l[1]); semis(sphere, bleu, l[2]) }
    for (const d of [48.8, 75.2]) for (const x of [-4.3, 4.3]) mis(sphere, if_, x0 + x, 1.6, d).scale.setScalar(1.15) }
  // Bassin rond et jet d'eau
  mis(new T.CylinderGeometry(7.4, 7.6, 1, 48), pierre, 0, .5, 90); mis(new T.CylinderGeometry(6.7, 6.7, .1, 48), mat(.12, 90), 0, 1, 90); for (const r of [2.2, 3.8, 5.4]) mis(new T.TorusGeometry(r, .1, 4, 40), mat(.9, 90), 0, 1.06, 90, [P / 2, 0, 0])
  const eau = M(1, { lueur: nuit ? .3 : .7 }), gouttes = []; for (let k = 0; k < 11; k++) { const a = k / 11 * 2 * P; for (let i = 0; i < 12; i++) { const u = i / 11; gouttes.push([Math.cos(a) * u * 3.4, 1 + 7.4 * (1 - u * u) * (.35 + .65 * Math.min(1, 1 - u * .4)), 90 + Math.sin(a) * u * 3.4, .26]) } } semis(sphere, eau, gouttes); mis(new T.CylinderGeometry(.12, .3, 8, 8), eau, 0, 4.9, 90)
  // Bancs, statues et vases autour du bassin
  const urne = new T.LatheGeometry([[0, 0], [.5, 0], [.36, .4], [.9, 1.2], [1.1, 1.5], [0, 1.5]].map(p => new T.Vector2(...p)), 14)
  for (const c of [-1, 1]) { for (const d of [84, 96]) { bloc(1.1, 1.2, 4, pierre, c * 11.4, d, .8); for (const k of [-1.4, 1.4]) bloc(.7, .8, .5, pierre, c * 11.4, d + k) } bloc(1.8, 2.6, 1.8, pierre, c * 16.4, 90); mis(new T.CapsuleGeometry(.6, 2, 5, 12), mat(.9, 90), c * 16.4, 4.3, 90); mis(sphere, mat(.9, 90), c * 16.4, 6.3, 90).scale.setScalar(.5); mis(new T.CapsuleGeometry(.16, 1.3, 4, 8), mat(.9, 90), c * 15.9, 5.3, 90, [0, 0, -c * .7])
    for (const d of [79.5, 102]) { bloc(1.5, 1.6, 1.5, pierre, c * 3.6, d); mis(urne, pierre, c * 3.6, 1.6, d); mis(sphere, if_, c * 3.6, 3.7, d).scale.setScalar(1) } }
  // Allées de tilleuls taillés en rideau, de part et d'autre
  const troncs = [], cimes = []; for (const c of [-1, 1]) for (let i = 0; i < 9; i++) { const d = 106 + i * 9.6, x = c * 21.5; troncs.push([x, 2, d, .34, 4, .34]); bloc(5, 9.4 + al(-.25, .25), 7.6, mat(.12 + (i % 2) * .035, d), x, d, 3.8); for (let k = 0; k < 3; k++) cimes.push([x + al(-1.4, 1.4), 9.2, d + al(-3, 3), al(1, 1.7), .8, al(1.2, 2)]) } semis(tronc, mat(.07, 90), troncs); semis(sphere, mat(.14, 130), cimes)
  // Arbres isolés et bois du fond : chaque essence a sa forme
  const touffu = (x, d, H, r, t) => { mis(tronc, mat(.06, d), x, H * .2, d).scale.set(.5, H * .4, .5); const l = []; for (let i = 0; i < 17; i++) { const a = al(0, 2 * P), k = Math.sqrt(al()) * r * .85, y = H * al(.4, .9); l.push([x + Math.cos(a) * k, y, d + Math.sin(a) * k, r * al(.28, .5) * (1.25 - y / H * .5)]) } l.push([x, H * .64, d, r * .7]); semis(sphere, mat(t, d), l) }
  const sapin = (x, d, H, t) => { for (let i = 0; i < 5; i++) mis(cone, mat(t, d), x, H * (.22 + i * .17), d).scale.set(H * (.25 - i * .043), H * .3, H * (.25 - i * .043)) }
  const peuplier = (x, d, H, t) => { mis(sphere, mat(t, d), x, H * .55, d).scale.set(H * .1, H * .48, H * .1); mis(tronc, mat(.07, d), x, H * .06, d).scale.set(.4, H * .14, .4) }
  const saule = (x, d, H, t) => { mis(tronc, mat(.08, d), x, H * .3, d).scale.set(.6, H * .6, .6); mis(sphere, mat(t, d), x, H * .72, d).scale.set(H * .42, H * .24, H * .42); const l = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 2 * P; l.push([x + Math.cos(a) * H * .4, H * al(.38, .48), d + Math.sin(a) * H * .4, .3, H * .28, .3]) } semis(sphere, mat(t + .05, d), l) }
  saule(-22, 74, 9, .2); touffu(21, 73, 11, 4.6, .15); sapin(-31, 94, 13, .08); sapin(28, 88, 14, .1); touffu(-34, 122, 17, 7, .12); touffu(36, 128, 18, 7, .14)
  for (const [x, H] of [[-15.5, 19], [-12, 22], [12.4, 21], [15.8, 18]]) peuplier(x, 206, H, .12)
  touffu(-27, 204, 20, 8, .13); touffu(27, 202, 19, 8, .1); touffu(-46, 190, 22, 10, .1); touffu(48, 196, 22, 10, .13); sapin(-38, 210, 23, .07); sapin(38, 214, 24, .08); sapin(-20.5, 214, 21, .08); touffu(-62, 200, 23, 10, .14); touffu(64, 204, 22, 10, .1)
  semis(sphere, mat(.16, 250), Array.from({ length: 60 }, (_, i) => [-132 + i * 4.5 + al(-1, 1), al(4, 8), al(250, 280), al(6, 9), al(7, 13), 6]))
  semis(sphere, mat(.1, 190), Array.from({ length: 34 }, () => [(al() < .5 ? -1 : 1) * al(9, 40), .8, al(193, 199), al(1, 2)]))
  // Le pavillon, au bout de l'axe
  const blanc = mat(.75, 186); bloc(14, 1, 8, blanc, 0, 190); bloc(12, 8, 5, mat(.3, 190), 0, 191.6, 1); for (const x of [-5.6, -2.9, 2.9, 5.6]) mis(new T.CylinderGeometry(.5, .58, 7, 12), blanc, x, 4.5, 186.8); bloc(13.6, 9.4, 8, blanc, 0, 190, 7.8); { const f = new T.Shape(); f.moveTo(-7, 0); f.lineTo(7, 0); f.lineTo(0, 3.2); mis(new T.ExtrudeGeometry(f, { depth: 7, bevelEnabled: false }), blanc, 0, 9.4, 194) } bloc(2.8, 6.2, .3, mat(.02, 100), 0, 188.9, 1)
  // Quelques passants, pour l'échelle ; la nuit, des lanternes
  if (!nuit) { const p = (x, d, m) => { mis(new T.CapsuleGeometry(.46, 1.5, 4, 10), m, x, 1.4, d); mis(sphere, mat(.6, d), x, 3, d).scale.setScalar(.36) }; p(-1.3, 110, mat(.02, 60)); p(.1, 110.6, bleu); p(2, 80, mat(.03, 60)); p(-14.6, 70, vin) }
  const lampe = M(1, { lueur: nuit ? 1 : .1 }); for (const c of [-1, 1]) for (const d of [79, 101, 124, 150]) { mis(tronc, mat(.03, 50), c * 5.6, 2.2, d).scale.set(.14, 4.4, .14); mis(sphere, lampe, c * 5.6, 4.7, d).scale.setScalar(nuit ? .55 : .4); if (nuit) mis(new T.CircleGeometry(3.4, 24), M(.9, { lueur: .2 }), c * 5.6, .12, d, [-P / 2, 0, 0]) }
  return g
}

// Le bureau : même pièce le jour et la nuit.
export function bureau(nuit) {
  const teinte = nuit ? { encre: NUIT, papier: '#DCE5EF' } : {}
  const s = new T.Scene(); s.background = brut(nuit ? NUIT : '#FFFFFF'); const c = new T.PerspectiveCamera(34, 1, .3, 480)
  const { M, pose, boite, cyl, tour } = outils(s, teinte)
  const mur = M(nuit ? .6 : .86, { lueur: nuit ? 0 : .20 }), panneau = M(nuit ? .72 : .97, { lueur: nuit ? 0 : .24 }), bois = M(nuit ? .34 : .50), cuir = M(nuit ? .20 : .27), or = M(.80), papier = M(1), noir = M(.05), gris = M(.45)
  const rouge = nuit ? M(.55, { encre: '#2A0F18', papier: '#D9A9B1' }) : M(.20, { encre: VIN }), bleu = nuit ? M(.18) : M(.13, { encre: BLEU })
  // pièce : une porte-fenêtre large, des boiseries, un parquet
  const mz = -6.4, F0 = -4.4, F1 = 1.4, FC = (F0 + F1) / 2, FL = F1 - F0, FB = .72, FH = 8.4
  boite(30, 14, .3, mur, F0 - 15, 4, mz); boite(30, 14, .3, mur, F1 + 15, 4, mz); boite(FL, 4.1, .3, mur, FC, FB - 2.05, mz); boite(FL, 4, .3, mur, FC, FH + 2, mz)
  for (const [x, l] of [[4.55, 4.3], [9.6, 4.6], [-7.7, 3.9], [-12.4, 4.4]]) { boite(l, 5, .10, panneau, x, 5.4, mz + .17); boite(l - .34, 4.66, .10, mur, x, 5.4, mz + .20); boite(l, 1.7, .10, panneau, x, 1.3, mz + .17); boite(l - .3, 1.4, .10, mur, x, 1.3, mz + .2) }
  for (const [x, l] of [[F0 - 10, 20], [F1 + 10, 20]]) { boite(l, .16, .26, panneau, x, 2.5, mz + .2); boite(l, .5, .3, panneau, x, -3.1, mz + .2) }
  // fenêtre à deux battants, petits bois, poignée, appui
  for (const x of [F0, F1]) boite(.22, FH - FB, .46, panneau, x, (FB + FH) / 2, mz); boite(FL + .5, .2, .7, panneau, FC, FB - .06, mz + .16); boite(FL, .2, .46, panneau, FC, FH, mz)
  boite(.15, FH - FB, .2, papier, FC, (FB + FH) / 2, mz + .02); for (const y of [2.15, 3.6, 5.05, 6.5]) boite(FL, .055, .1, papier, FC, y, mz); for (const x of [F0 + FL * .25, F1 - FL * .25]) boite(.055, FH - FB, .1, papier, x, (FB + FH) / 2, mz); cyl(.05, .05, .62, or, FC + .02, 2.75, mz + .2, null, 10)
  // rideaux retenus par une embrasse
  for (const c of [-1, 1]) { const g = new T.PlaneGeometry(1.7, 9, 60, 30), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = 1 - .5 * Math.exp(-(((y + 2.3) / 1.5) ** 2)); a.setX(i, a.getX(i) * k + c * .85 * (1 - k)); a.setZ(i, .16 * Math.sin(a.getX(i) * 15) * k) } g.computeVertexNormals(); pose(g, M(nuit ? .30 : .52, { deux: 1 }), c < 0 ? F0 - .62 : F1 + .62, 4.4, mz + .55); pose(new T.TorusGeometry(.46, .06, 8, 24), or, c < 0 ? F0 - .98 : F1 + .98, 2.1, mz + .62, [P / 2, 0, 0]).scale.set(1, .7, 1) }
  jardin(s, M, nuit, Math.atan2(.2 - FC + FL * .125, 9 - mz))
  // parquet et tapis
  for (let i = 0; i < 26; i++) boite(1.16, .1, 16, M(.36 + (i * 7 % 5) * .035), -15 + i * 1.2, -3.45, 0); boite(17, .06, 8.6, rouge, 0, -3.36, -1.6); boite(16, .07, 7.6, M(.7), 0, -3.355, -1.6); boite(15.4, .08, 7, rouge, 0, -3.35, -1.6)
  // deux fauteuils pour les visiteurs
  const fauteuil = (x, z, r) => { const q = new T.Group(); q.position.set(x, -3.3, z); q.rotation.y = r; s.add(q); const add = (geo, m, X, Y, Z, R) => { const k = new T.Mesh(geo, m); k.position.set(X, Y, Z); if (R) k.rotation.set(...R); k.castShadow = k.receiveShadow = true; q.add(k) }
    const do_ = new T.Shape(); do_.moveTo(-1.05, 0); do_.lineTo(1.05, 0); do_.lineTo(1.1, 1.9); do_.quadraticCurveTo(.9, 2.5, 0, 2.62); do_.quadraticCurveTo(-.9, 2.5, -1.1, 1.9); do_.lineTo(-1.05, 0)
    add(new T.ExtrudeGeometry(do_, { depth: .2, bevelEnabled: true, bevelSize: .09, bevelThickness: .07, bevelSegments: 2 }), or, 0, 1.75, -.95, [-.12, 0, 0]); add(new T.ExtrudeGeometry(do_, { depth: .16, bevelEnabled: true, bevelSize: -.12, bevelThickness: .16, bevelSegments: 3 }), bleu, 0, 1.82, -.86, [-.12, 0, 0]); add(new T.BoxGeometry(2.2, .5, 2.1), bleu, 0, 1.55, .15)
    for (const c of [-1, 1]) { add(new T.BoxGeometry(.18, .16, 1.7), or, c * 1.12, 2.55, .05); add(new T.CylinderGeometry(.07, .09, 1, 8), or, c * 1.12, 2.05, .85); for (const d of [-.8, 1.05]) add(new T.CylinderGeometry(.1, .06, 1.4, 8), or, c * .98, .65, d) } }
  fauteuil(4.6, -4.35, -.42); fauteuil(-5.4, -4.5, .5)
  // drapeaux : le français et l'européen
  const drapeau = (x, bandes, r) => { cyl(.05, .06, 9.4, or, x, 1.2, mz + 1, [0, 0, r], 10); pose(new T.ConeGeometry(.13, .42, 8), or, x - Math.sin(r) * 4.9, 6.05, mz + 1); bandes.forEach((m, i) => { const g = new T.PlaneGeometry(.78, 4.8, 18, 22), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const y = (a.getY(k) + 2.4) / 4.8; a.setZ(k, .17 * Math.sin((a.getX(k) + i * .5) * 10 + y)); a.setX(k, a.getX(k) * (.34 + .62 * Math.max(0, 1 - y) ** .8) + i * .2 * (1 - y)); a.setY(k, a.getY(k) + a.getX(k) * .22 * (1 - y)) } g.computeVertexNormals(); pose(g, m, x + .16 + i * .2, 3.1 - i * .1, mz + 1.05 + i * .05, [0, 0, r - .015 * i]) }); cyl(.4, .5, .2, or, x, -3.2, mz + 1, null, 20) }
  const etoffe = (e, t = .3) => M(nuit ? .3 : t, { deux: 1, ...(nuit ? {} : { encre: e }) })
  drapeau(2.72, [etoffe(BLEU, .16), M(1, { deux: 1 }), nuit ? M(.55, { encre: '#2A0F18', papier: '#D9A9B1', deux: 1 }) : etoffe(VIN, .24)], -.03); drapeau(-6.2, [etoffe(BLEU, .2), etoffe(BLEU, .2), etoffe(BLEU, .2)], .03); for (let i = 0; i < 7; i++) pose(new T.SphereGeometry(.07, 8, 6), or, -5.95 + (i % 3) * .3, 3.4 - i * .3, mz + 1.35)
  // bibliothèque, à droite : des livres reliés, aucun à la même hauteur
  let gr = 5; const al = (a, b) => { gr = (gr * 16807) % 2147483647; return a + gr / 2147483647 * (b - a) }
  const bx = 9.4, bl = 5.6; boite(bl + .3, 12, 1, bois, bx, 2.6, mz + .55); boite(bl, 11.4, .6, noir, bx, 2.6, mz + .82); const tons = [rouge, bleu, M(.62), M(.42), M(.82), M(.3)]
  for (let k = 0; k < 6; k++) { const y = -1.9 + k * 1.75; boite(bl, .12, 1, bois, bx, y, mz + .78); for (let x = bx - bl / 2 + .12; x < bx + bl / 2 - .3;) { const w = al(.13, .3), H = al(1, 1.45), m = tons[Math.floor(al(0, 5.99))]; if (al(0, 1) > .06) { boite(w * .94, H, .6, m, x + w / 2, y + .06 + H / 2, mz + .98, [0, 0, al(0, 1) > .93 ? .12 : 0]); if (w > .2) boite(w * .95, .05, .61, or, x + w / 2, y + H * .8, mz + .985) } x += w } }
  // console, pendule, buste, vase, et le tableau au-dessus
  boite(3.9, .2, 1.1, M(.9), 4.7, .86, mz + .8); boite(3.6, .34, .9, or, 4.7, .6, mz + .78); for (const x of [3.1, 6.3]) cyl(.12, .07, 3.9, or, x, -1.4, mz + 1, null, 10)
  boite(.92, .24, .5, or, 4.7, 1.08, mz + .8); pose(new T.CylinderGeometry(.46, .46, .36, 28), or, 4.7, 1.66, mz + .8, [P / 2, 0, 0]); pose(new T.CylinderGeometry(.36, .36, .38, 28), papier, 4.7, 1.66, mz + .82, [P / 2, 0, 0]); boite(.03, .28, .02, noir, 4.7, 1.77, mz + 1.03); boite(.2, .03, .02, noir, 4.78, 1.66, mz + 1.03); pose(new T.SphereGeometry(.12, 12, 8), or, 4.7, 2.2, mz + .8)
  boite(.4, .3, .4, M(.4), 3.5, 1.1, mz + .8); pose(new T.CapsuleGeometry(.17, .22, 5, 12), papier, 3.5, 1.42, mz + .8); pose(new T.SphereGeometry(.21, 16, 12), papier, 3.5, 1.86, mz + .84); tour([[0, 0], [.18, 0], [.34, .3], [.3, .6], [.14, .8], [.2, .95], [0, .95]], bleu, 6, .96, mz + .8); for (let i = 0; i < 11; i++) pose(new T.SphereGeometry(al(.12, .2), 10, 8), i % 3 ? papier : rouge, 6 + al(-.42, .42), 2.05 + al(0, .55), mz + .8 + al(-.2, .25))
  boite(3.1, 2.5, .16, or, 4.6, 4.55, mz + .32); boite(2.72, 2.12, .18, M(.62), 4.6, 4.55, mz + .33); boite(2.72, .8, .19, M(.3), 4.6, 3.9, mz + .335); for (const [x, y, r] of [[3.8, 4.35, .42], [4.3, 4.3, .3], [5.5, 4.4, .5]]) pose(new T.SphereGeometry(r, 14, 10), M(.2), x, y, mz + .42).scale.z = .2; pose(new T.SphereGeometry(.2, 14, 10), M(1), 5, 5.15, mz + .42).scale.z = .2
  // globe sur pied, près de la fenêtre
  { const gx = -6.9, gz = -3.4; cyl(.07, .1, 1.7, bois, gx, -2.4, gz, null, 10); cyl(.62, .7, .16, bois, gx, -3.25, gz, null, 20); pose(new T.SphereGeometry(1, 28, 20), M(.72), gx, -.5, gz); pose(new T.TorusGeometry(1.12, .05, 8, 40), or, gx, -.5, gz, [0, .3, .4]); for (let i = 0; i < 6; i++) pose(new T.TorusGeometry(1.005, .012, 4, 40), noir, gx, -.5, gz, [0, i * P / 6, .4]); for (const [a, b, r] of [[.5, .42, .3], [.72, .22, .26], [.35, .1, .2], [.6, -.12, .24], [.66, -.4, .17], [-.35, .5, .28], [-.6, .34, .24], [-.15, .36, .2], [-.8, .1, .22], [-.5, -.28, .16], [0, -.62, .14]]) { const k = Math.sqrt(1 - b * b) * .96; pose(new T.SphereGeometry(r, 9, 7), M(.3), gx + Math.sin(a) * k, -.5 + b * .96, gz + Math.cos(a) * k).scale.set(1, .8, .25) } }
  // bureau
  const Y = 0; boite(11.5, .30, 6.0, bois, 0, Y - .15, 0); boite(8.0, .03, 4.3, cuir, 0, Y + .012, .55); for (const z of [-1.62, 2.72]) boite(8.1, .034, .05, or, 0, Y + .014, z); for (const x of [-4.02, 4.02]) boite(.05, .034, 4.35, or, x, Y + .014, .55)
  boite(11.6, .10, .10, or, 0, Y - .06, 3.0)
  boite(11, 3, 5.4, bois, 0, -1.8, 0)
  // parapheurs
  const paraph = (m, x, y, z, r, e = .2) => { const g = new T.Group(); s.add(g); g.position.set(x, y, z); g.rotation.y = r
    const add = (w, h, d, mm, X, YY, Z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), mm); k.position.set(X, YY, Z); k.castShadow = k.receiveShadow = true; g.add(k); return k }
    add(2.05, .035, 2.7, m, 0, .018, 0); add(1.94, e, 2.56, papier, .02, .035 + e / 2, 0); add(2.05, .04, 2.7, m, 0, .055 + e, 0); add(.05, e + .09, 2.7, m, -1.03, (e + .09) / 2, 0); add(1.05, .012, .5, papier, .1, .082 + e, -.62)
    for (let i = 0; i < 4; i++) add(.10, .012, .16, papier, 1.05, .06 + i * .04, -.9 + i * .55); return g }
  paraph(rouge, -2.75, 0, .62, .10); paraph(bleu, -2.68, .30, .58, -.06); paraph(rouge, -2.78, .60, .66, .17, .16)
  // note ouverte
  const f = (x, z, r, y) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r; s.add(g); const k = new T.Mesh(new T.BoxGeometry(1.75, .012, 2.45), papier); k.castShadow = k.receiveShadow = true; g.add(k); return g }
  f(.14, 1.12, -.10, .035); f(.06, 1.08, .05, .05); const g = f(.10, 1.05, -.02, .066)
  ;[[.5, .9, -.95], [.28, .6, -.72], ...Array.from({ length: 11 }, (_, i) => [i % 4 == 3 ? .92 : 1.36, 0, -.46 + i * .135])].forEach(([l, , z], i) => { const k = new T.Mesh(new T.BoxGeometry(l, .004, i ? .035 : .07), i == 0 ? rouge : gris); k.position.set(-.68 + l / 2, .01, z); g.add(k) })
  // stylo
  const st = cyl(.035, .035, 1.15, noir, 1.32, .06, 1.35, [P / 2, 0, .5], 14); cyl(.036, .008, .16, or, 1.02, .06, 1.9, [P / 2, 0, .5], 14)
  // téléphone
  const tel = new T.Group(); tel.position.set(3.05, 0, .55); tel.rotation.y = -.30; s.add(tel)
  const tadd = (geo, m, x, y, z, r) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); if (r) k.rotation.set(...r); k.castShadow = k.receiveShadow = true; tel.add(k); return k }
  const pr = new T.Shape(); pr.moveTo(-.85, 0); pr.lineTo(.85, 0); pr.lineTo(.85, .16); pr.lineTo(-.85, .62); pr.lineTo(-.85, 0)
  const corpsT = M(nuit ? .16 : .13, nuit ? {} : { encre: ENCRE }); tadd(new T.ExtrudeGeometry(pr, { depth: 1.7, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }), corpsT, .85, 0, 0, [0, -P / 2, 0])
  const inc = Math.atan2(.46, 1.7)
  for (let i = 0; i < 12; i++) tadd(new T.BoxGeometry(.17, .07, .13), papier, .22 + (i % 3) * .25, .44 - Math.floor(i / 3) * .058, .10 + Math.floor(i / 3) * .215, [inc, 0, 0])
  tadd(new T.BoxGeometry(.78, .04, .26), or, .46, .60, -.30, [inc, 0, 0])
  const comb = nuit ? rouge : M(.22, { encre: VIN }); tadd(new T.CapsuleGeometry(.12, 1.05, 8, 20), comb, -.46, .70, 0, [P / 2 + inc, 0, 0]); for (const [z, y] of [[-.62, .80], [.62, .46]]) tadd(new T.CylinderGeometry(.22, .25, .2, 28), comb, -.46, y - .08, z, [inc, 0, 0])
  const pts = []; for (let i = 0; i <= 420; i++) { const k = i / 420, a = k * P * 2 * 26; pts.push(new T.Vector3(-.50 - .85 * Math.sin(k * P) + .05 * Math.cos(a), .03 + .05 * (1 + Math.sin(a)) + .30 * Math.max(0, 1 - k * 7), .80 - 1.75 * k + .05 * Math.sin(a))) } tadd(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 1200, .016, 5), comb, 0, 0, 0)
  // presse
  const jr = (x, z, r, y, t) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r; s.add(g); const add = (w, h, d, m, X, YY, Z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(X, YY, Z); k.castShadow = k.receiveShadow = true; g.add(k) }
    add(2.0, .07, 1.45, papier, 0, .035, 0); add(1.7, .005, .16, t, 0, .073, -.54); add(1.8, .005, .012, noir, 0, .073, -.40); add(.95, .005, .62, gris, -.40, .073, -.02); for (let i = 0; i < 6; i++) add(.72, .005, .03, gris, .50, .073, -.28 + i * .11); for (let i = 0; i < 3; i++) add(1.7, .005, .03, gris, 0, .073, .40 + i * .09) }
  jr(-.45, -1.55, .22, .0, noir); jr(-.30, -1.62, .05, .075, noir); jr(-.42, -1.50, -.12, .15, bleu)
  // tasse
  tour([[0, 0], [.5, .02], [.56, .07], [.54, .08], [.3, .05], [0, .05]], papier, 1.95, 0, 2.15); const ta = tour([[0, .05], [.17, .06], [.26, .2], [.30, .42], [.275, .42], [.23, .2], [.12, .12], [0, .12]], M(1, { deux: 1 }), 1.95, 0, 2.15); pose(new T.CircleGeometry(.265, 28), noir, 1.95, .36, 2.15, [-P / 2, 0, 0]); pose(new T.TorusGeometry(.1, .025, 10, 20), papier, 2.30, .26, 2.15)
  // lampe
  tour([[0, 0], [.52, 0], [.54, .06], [.42, .12], [.12, .17], [.055, .3], [.05, 1.9], [0, 1.9]], or, 2.05, 0, -1.55); const abat = new T.CylinderGeometry(.42, .92, .86, 48, 1, true); const ab = pose(abat, M(nuit ? .9 : .92, { deux: 1, lueur: nuit ? .75 : 0 }), 2.05, 2.15, -1.55); ab.castShadow = !nuit
  // cadre et encrier, tampon buvard, coupe-papier, lunettes, carnet, plume et sonnette
  boite(.9, 1.15, .06, or, -4.55, .56, -1.35, [-.22, .45, 0]); boite(.72, .96, .07, papier, -4.545, .565, -1.335, [-.22, .45, 0]); boite(.5, .3, .5, noir, .95, .15, -1.55); boite(.62, .06, .62, or, .95, .03, -1.55); pose(new T.CylinderGeometry(.012, .05, 1.25, 8), papier, 1.12, .72, -1.62, [.2, 0, -.42])
  boite(1.15, .09, .8, bleu, 4.25, .045, 2.1, [0, .3, 0]); boite(1.08, .1, .74, papier, 4.26, .04, 2.1, [0, .3, 0]); boite(.05, .1, .82, rouge, 4.55, .05, 2.2, [0, .3, 0])
  for (const c of [-1, 1]) pose(new T.TorusGeometry(.17, .022, 8, 24), noir, -.98 + c * .2, .035, 2.2 + c * .05, [P / 2, 0, 0]); boite(.1, .02, .02, noir, -.98, .04, 2.2); for (const c of [-1, 1]) boite(.02, .02, .55, noir, -.98 + c * .36, .035, 1.95 + c * .05, [0, c * .12, 0])
  boite(1.1, .02, .09, or, -.15, .02, 2.55, [0, .2, 0]); boite(.34, .05, .12, noir, .5, .025, 2.42, [0, .2, 0])
  if (nuit) {
    s.add(new T.HemisphereLight(0xffffff, 0x222222, .16)); const l = new T.PointLight(0xffffff, 26, 14, 1.7); l.position.set(2.05, 1.95, -1.55); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.radius = 4; s.add(l); const lune = soleil(s, -9, 14, -17, .35, 12, 1024)
  } else { s.add(new T.HemisphereLight(0xffffff, 0x9a9a9a, 1.25)); soleil(s, -7.0, 12.5, -15.5, 4.6, 12); const r = new T.DirectionalLight(0xffffff, 1.15); r.position.set(-4, 6, 9); s.add(r) }
  const ancres = { parapheurs: [-2.75, .98, .66], note: [.1, .1, 1.05], telephone: [2.6, .9, .55], presse: [-.42, .25, -1.5], fenetre: [FC, 5.2, mz] }
  return { s, c, vise: [0, 1.85, -1.1], oeil: [.2, 4.7, 9.0], fov: 40, ancres, bal: .5, debout: .07 }
}

// L'hémicycle, vu de la tribune. Chaque siège est un député.
export function hemicycle(sieges, jour = false) {
  const t = jour ? {} : { encre: NUIT, papier: '#DCE5EF' }, s = new T.Scene(); s.background = brut(jour ? ENCRE : NUIT); const c = new T.PerspectiveCamera(38, 1, .1, 120); const { M, pose, boite } = outils(s, t)
  const R = 12, r0 = 5.2, dr = .92, places = []
  for (let i = 0; i < R; i++) { const r = r0 + i * dr, n = Math.round(577 * r / Array.from({ length: R }, (_, k) => r0 + k * dr).reduce((a, b) => a + b)); for (let j = 0; j < n; j++) { const a = P * (.035 + .93 * j / (n - 1)); places.push([a, r, i]) } }
  places.sort((a, b) => a[0] - b[0] || a[1] - b[1]); places.length = Math.min(577, places.length)
  for (let i = 0; i < R; i++) { const r = r0 + i * dr - .3; const f = new T.Shape(); f.absarc(0, 0, r + dr, 0, P, false); f.absarc(0, 0, r, P, 0, true); const m = pose(new T.ExtrudeGeometry(f, { depth: .36, bevelEnabled: false, curveSegments: 72 }), M(.15), 0, i * .36 - .34, 0, [-P / 2, 0, 0]); m.castShadow = false; if (i) { const e = pose(new T.ExtrudeGeometry(f, { depth: i * .36, bevelEnabled: false, curveSegments: 48 }), M(.10), 0, -.36, 0, [-P / 2, 0, 0]); e.castShadow = false } }
  const lots = { censure: M(1.0, { lueur: .34 }), hesite: M(1, { encre: '#3B101A', papier: '#E58A97', lueur: .55 }), socle: M(.36) }
  for (const [k, m] of Object.entries(lots)) { const l = places.filter((_, i) => (sieges[i] ?? 'socle') === k), im = new T.InstancedMesh(new T.SphereGeometry(.245, 18, 12), m, l.length), q = new T.Matrix4(); l.forEach(([a, r, i], j) => { q.setPosition(-Math.cos(a) * r, i * .36 + .32, -Math.sin(a) * r); im.setMatrixAt(j, q) }); im.castShadow = im.receiveShadow = true; s.add(im) }
  pose(new T.CircleGeometry(60, 64), M(.07, { ecran: 1 }), 0, -.36, 0, [-P / 2, 0, 0]); boite(3.2, 1.5, .9, M(.42), 0, .75, .9); boite(3.5, .12, 1.1, M(.75), 0, 1.55, .9)
  s.add(new T.HemisphereLight(0xffffff, 0x222222, .30)); const l = new T.SpotLight(0xffffff, 900, 60, .75, .8, 1.7); l.position.set(-6, 17, 7); l.target.position.set(0, 0, -7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0006; s.add(l, l.target)
  return { s, c, vise: [0, .6, -4.6], oeil: [0, 12.6, 12.6], fov: 47, bal: 1.2 }
}

// Photo de presse : piquet de grève devant une raffinerie.
export function raffinerie() {
  const s = new T.Scene(); s.background = brut('#FFFFFF'); const c = new T.PerspectiveCamera(32, 1, .1, 200), { M, pose, boite, cyl } = outils(s, {})
  const acier = M(.72), beton = M(.8), noir = M(.06), gris = M(.35)
  pose(new T.PlaneGeometry(200, 200), M(.66, { ecran: 1 }), 0, 0, 0, [-P / 2, 0, 0]); const ciel = pose(new T.PlaneGeometry(200, 90), M(0, { lueur: .84, ecran: 1 }), 0, 30, -60); ciel.castShadow = false
  for (const [x, z, r, h] of [[-13, -16, 4, 6], [-4, -20, 4.6, 6.6], [15, -17, 4.2, 5.4]]) { cyl(r, r, h, beton, x, h / 2, z, null, 56); cyl(r * .2, r * 1.01, .8, beton, x, h + .4, z, null, 56); for (let i = 1; i < 4; i++) pose(new T.TorusGeometry(r + .02, .05, 6, 64), gris, x, h * i / 4, z, [P / 2, 0, 0]) }
  for (const [x, z, r, h] of [[4, -18, .7, 16.5], [6.6, -20, .55, 14], [9.2, -18, .9, 10.5], [1.6, -22, .5, 13]]) { cyl(r * .8, r, h, acier, x, h / 2, z, null, 24); for (let y = 2; y < h; y += 2.4) cyl(r * 1.25, r * 1.25, .12, gris, x, y, z, null, 24) }
  for (let y = 2; y < 12; y += 2.2) { boite(9, .14, .14, noir, 6, y, -17); for (const x of [2, 5.4, 8, 10.4]) boite(.12, 2.2, .12, noir, x, y - 1.1, -17) } for (const y of [3, 3.6, 4.2]) cyl(.16, .16, 26, acier, 0, y, -14, [0, 0, P / 2], 12)
  ;[[4.5, 17.6, -18, 1.0], [5.6, 18.7, -18.5, 1.5], [7.6, 19.9, -19, 2.1], [10.4, 21, -20, 2.7]].forEach(([x, y, z, r]) => { const k = pose(new T.SphereGeometry(r, 24, 18), M(.62), x, y, z); k.castShadow = false })
  let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 74; i++) { const z = 1.5 - h() * 9, x = (h() - .5) * (15 + -z * 1.4), H = .93 + h() * .16, m = [noir, gris, M(.18), M(.55)][Math.floor(h() * 4)]; pose(new T.CapsuleGeometry(.23, .72 * H, 6, 14), m, x, 1.02 * H, z); pose(new T.SphereGeometry(.15, 16, 12), h() > .45 ? M(.85) : noir, x, 1.72 * H, z); for (const d of [-.1, .1]) cyl(.09, .08, .8, noir, x + d, .4, z, null, 10); if (h() > .72) { const b = cyl(.055, .06, .8, m, x + .24, 1.72, z, [0, 0, -.3], 8) } }
  for (const [x, z, l] of [[-2.7, 1.6, 4.6], [3.8, .6, 3.8]]) { boite(l, .95, .05, M(1), x, 2.55, z, [0, .06, 0]); for (const d of [-l / 2, l / 2]) cyl(.03, .03, 2.4, noir, x + d, 1.8, z, null, 8); boite(l * .74, .17, .03, M(.12, { encre: VIN }), x, 2.70, z + .05, [0, .06, 0]); boite(l * .5, .10, .03, M(.2), x - l * .12, 2.38, z + .055, [0, .06, 0]) }
  for (const x of [-6.6, 7.2]) { cyl(.42, .36, .9, noir, x, .45, 2.4, null, 18); for (const [d, k] of [[-.14, .5], [.12, .72], [0, .95]]) pose(new T.CylinderGeometry(0, .17, k, 9), M(.42, { encre: VIN }), x + d, .85 + k / 2, 2.4) }
  s.add(new T.HemisphereLight(0xffffff, 0x777777, .95)); soleil(s, -15, 15, 13, 2.7, 26)
  return { s, c, vise: [0, 4.3, -4], oeil: [-.8, 1.9, 16.5], fov: 38, bal: 0 }
}

// Rendu : une seule scène active, dessinée seulement quand quelque chose bouge.
export class Scene3D {
  constructor(canvas, o = {}) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!o.fixe }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap
    this.canvas = canvas; this.sx = this.sy = this.cx = this.cy = 0; this.decal = 0; this.apres = null
    if (!o.fixe) { addEventListener('resize', () => this.demande()); addEventListener('pointermove', e => { this.cx = e.clientX / innerWidth * 2 - 1; this.cy = e.clientY / innerHeight * 2 - 1; this.demande() }) }
  }
  montre(d, decal = 0) { this.d = d; this.decal = decal; this.r.shadowMap.needsUpdate = true; this.demande() }
  demande() { if (!this.att) { this.att = true; requestAnimationFrame(() => { this.att = false; this.dessine() }) } }
  dessine(l, h) {
    const d = this.d; if (!d) return; const W = l ?? this.canvas.clientWidth, H = h ?? this.canvas.clientHeight; if (!W || !H) return
    const dpr = Math.min(2, devicePixelRatio || 1); if (this.W !== W || this.H !== H) { this.W = W; this.H = H; this.r.setPixelRatio(dpr); this.r.setSize(W, H, false) }
    this.sx += (this.cx - this.sx) * .12; this.sy += (this.cy - this.sy) * .12
    reglage.pas.value = (d.pas ?? 5.2) * dpr
    const c = d.c, a = W / H; c.aspect = a; c.fov = a < 1.35 ? Math.min(62, d.fov * (1.35 / a) ** .85) : d.fov
    c.position.set(d.oeil[0] + this.sx * d.bal, d.oeil[1] - this.sy * d.bal * .5, d.oeil[2]); c.lookAt(...d.vise)
    const monte = (d.monte ?? 0) - (a < 1 ? d.debout ?? 0 : 0); if (this.decal || monte) c.setViewOffset(W, H, W * this.decal, -H * monte, W, H); else c.clearViewOffset(); c.updateProjectionMatrix()
    this.r.render(d.s, c); this.r.shadowMap.autoUpdate = false
    if (this.apres) this.apres(p => { const v = new T.Vector3(...p).project(c); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] })
    if (Math.abs(this.cx - this.sx) + Math.abs(this.cy - this.sy) > .004 && d.bal) this.demande()
  }
}
