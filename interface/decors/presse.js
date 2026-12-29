// Les photos de presse : dix décors construits en volumes simples. Une graine change la foule et le cadrage.
import * as T from 'three'
import { matiere, brut, ENCRE, BLEU, VIN } from './trame.js'
import { facade, hemicycle, raffinerie, outils, soleil, Scene3D } from './scenes.js'
const P = Math.PI
function plateau(fov = 36) { const s = new T.Scene(); s.background = brut('#FFFFFF'); return { s, c: new T.PerspectiveCamera(fov, 1, .1, 200), ...outils(s, {}) } }
const tirage = g => { let x = (g % 2147483646) + 1; return () => (x = (x * 16807) % 2147483647) / 2147483647 }
function sol(o, ton = .72) { const m = o.pose(new T.PlaneGeometry(200, 200), o.M(ton, { ecran: 1 }), 0, 0, 0, [-P / 2, 0, 0]); m.castShadow = false }
function ciel(o, lum = .86, z = -60) { const m = o.pose(new T.PlaneGeometry(260, 110), o.M(0, { lueur: lum, ecran: 1 }), 0, 30, z); m.castShadow = false }
function lumiere(o, x = -14, y = 15, z = 13, f = 2.7, e = 24, amb = .95) { o.s.add(new T.HemisphereLight(0xffffff, 0x777777, amb)); soleil(o.s, x, y, z, f, e) }
function foule(o, h, n, x0, x1, z0, z1, k = {}) {
  const tons = [o.M(.06), o.M(.2), o.M(.36), o.M(.58), o.M(.85)], peau = o.M(.86), cheveu = o.M(.08)
  for (let i = 0; i < n; i++) {
    const x = x0 + h() * (x1 - x0), z = z0 + h() * (z1 - z0), H = .92 + h() * .17, m = tons[Math.floor(h() * (k.sombre ? 2 : 5))]
    o.pose(new T.CapsuleGeometry(.23, .72 * H, 6, 14), m, x, 1.02 * H, z)
    o.pose(new T.SphereGeometry(.145, 16, 12), peau, x, 1.72 * H, z); o.pose(new T.SphereGeometry(.152, 16, 12), h() > .3 ? cheveu : tons[2], x, 1.755 * H, z - .035)
    for (const d of [-.1, .1]) o.cyl(.09, .08, .8, tons[0], x + d, .4, z, null, 10)
    if (h() < (k.bras ?? .15)) o.cyl(.05, .055, .75, m, x + .25, 1.75, z, [0, 0, -.3], 8)
  }
}
function banderole(o, x, z, l, y = 2.6, e = VIN) { o.boite(l, .95, .05, o.M(1), x, y, z, [0, .05, 0]); for (const d of [-l / 2, l / 2]) o.cyl(.03, .03, 2.4, o.M(.06), x + d, y - .75, z, null, 8); o.boite(l * .74, .17, .03, o.M(.12, { encre: e }), x, y + .15, z + .05, [0, .05, 0]); o.boite(l * .5, .10, .03, o.M(.2), x - l * .1, y - .17, z + .055, [0, .05, 0]) }
function immeuble(o, x, z, L, H, prof = 6, pas = 1.7) {
  const mur = o.M(.82), noir = o.M(.08), cadre = o.M(.95); o.boite(L, H, prof, mur, x, H / 2, z)
  const n = Math.max(1, Math.floor(L / pas)), e = Math.floor((H - 3.4) / 2.5), g = new T.InstancedMesh(new T.BoxGeometry(.78, 1.5, .1), noir, n * e), k = new T.Matrix4(); let j = 0
  for (let a = 0; a < n; a++) for (let b = 0; b < e; b++) { k.setPosition(x - L / 2 + (a + .5) * L / n, 4.6 + b * 2.5, z + prof / 2 + .02); g.setMatrixAt(j++, k) } o.s.add(g)
  for (let b = 0; b <= e; b++) o.boite(L + .1, .12, .3, cadre, x, 3.4 + b * 2.5, z + prof / 2 + .05)
  for (let a = 0; a < n; a++) o.boite(1.1, 2.4, .1, noir, x - L / 2 + (a + .5) * L / n, 1.5, z + prof / 2 + .02); o.boite(L, 1.4, prof * .7, o.M(.3), x, H + .6, z)
}
const D = {
  raffinerie, palais: () => { const d = facade(); return { ...d, oeil: [-4, 2.2, 27], vise: [0, 5, 0], fov: 32, monte: 0 } },
  cortege(g) { const o = plateau(), h = tirage(g); sol(o, .62); ciel(o); for (const [x, z, L, H] of [[-13, -6, 9, 15], [-13.5, -17, 10, 17], [13, -8, 9, 14], [13.5, -19, 10, 18], [0, -44, 40, 13]]) immeuble(o, x, z, L, H, 9)
    foule(o, h, 120, -6.2, 6.2, -24, 3, { bras: .22 }); banderole(o, -.4, 3.4, 7.2, 1.7); banderole(o, 2.6, -3, 3.8, 3.1, BLEU); banderole(o, -3.2, -7, 3.4, 3.2)
    for (let i = 0; i < 7; i++) { const x = -5 + h() * 10, z = -14 + h() * 12, y = 3.4 + h(); o.cyl(.025, .025, 2.6, o.M(.06), x, y - .9, z, null, 8); o.boite(1.1, .7, .03, o.M(.18, { encre: h() > .5 ? VIN : BLEU, deux: 1 }), x + .55, y, z, [0, .2, 0]) }
    lumiere(o, -9, 18, 14); return { s: o.s, c: o.c, vise: [0, 3.2, -8], oeil: [1.2, 2.5, 12.5], fov: 42, bal: 0 } },
  hopital(g) { const o = plateau(), h = tirage(g), mur = o.M(.9, { lueur: .16 }), clair = o.M(1, { lueur: .1 }), noir = o.M(.08), gris = o.M(.45); sol(o, .8)
    o.boite(.2, 4, 40, mur, -3.2, 2, -10); o.boite(.2, 4, 40, mur, 3.2, 2, -10); o.boite(7, .2, 40, clair, 0, 4, -10); for (let i = 0; i < 6; i++) o.boite(1.6, .05, .5, o.M(1, { lueur: .9 }), 0, 3.86, 3 - i * 4.5)
    for (let i = 0; i < 5; i++) for (const x of [-3.05, 3.05]) { o.boite(.12, 2.5, 1.5, gris, x, 1.25, 1 - i * 4.6); o.boite(.13, .5, .3, noir, x, 1.8, .7 - i * 4.6) } o.boite(6.2, .12, .1, gris, 0, 1.05, -28)
    for (let i = 0; i < 5; i++) { const x = i % 2 ? 1.95 : -1.95, z = 3.2 - i * 2.7; o.boite(.95, .12, 2.1, clair, x, .82, z); o.boite(.9, .22, .5, clair, x, .98, z - .78, [.2, 0, 0]); o.pose(new T.CapsuleGeometry(.25, 1.1, 6, 14), o.M(.7), x, 1.0, z + .15, [P / 2, 0, 0]); o.pose(new T.SphereGeometry(.15, 16, 12), o.M(.62), x, 1.13, z - .75); for (const d of [-.4, .4]) for (const w of [-.9, .9]) o.cyl(.03, .03, .8, noir, x + d, .4, z + w, null, 8); o.cyl(.02, .02, 2, noir, x + .55, 1.0, z - .9, null, 8); o.boite(.2, .32, .06, clair, x + .55, 1.95, z - .9) }
    foule(o, h, 5, -.8, .8, -9, -1); o.s.add(new T.HemisphereLight(0xffffff, 0x999999, 1.1)); const l = new T.PointLight(0xffffff, 40, 24, 1.6); l.position.set(0, 3.5, 2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); o.s.add(l); return { s: o.s, c: o.c, vise: [0, 1.45, -6], oeil: [.5, 1.7, 8.6], fov: 44, bal: 0 } },
  hemicycle() { const l = Array.from({ length: 577 }, () => 'socle'), d = hemicycle(l, true); return { ...d, oeil: [-5, 8.5, 12], vise: [0, .6, -4.8], fov: 46 } },
  sommet(g) { const o = plateau(), h = tirage(g); sol(o, .5); const mur = o.M(.86, { lueur: .1 }); o.boite(30, 9, .3, mur, 0, 4.5, -5)
    for (let i = 0; i < 9; i++) { const x = -6.4 + i * 1.6, e = [BLEU, null, VIN, ENCRE][Math.floor(h() * 4)], e2 = [VIN, null, BLEU][Math.floor(h() * 3)]; o.cyl(.04, .05, 4.6, o.M(.7), x, 2.3, -3.6, null, 10); for (const [d, q] of [[0, e], [.34, e2]]) { const t = new T.PlaneGeometry(.36, 2.6, 6, 1), a = t.attributes.position; for (let j = 0; j < a.count; j++) a.setZ(j, .09 * Math.sin(a.getX(j) * 16 + i)); t.computeVertexNormals(); o.pose(t, o.M(q ? .16 : 1, { encre: q ?? ENCRE, deux: 1 }), x + .22 + d, 3.1, -3.5, [0, 0, -.05]) } }
    for (const [x, m] of [[-2.1, .5], [2.1, .5]]) { o.boite(1.15, 1.25, .6, o.M(m), x, .62, .6); o.boite(1.3, .07, .75, o.M(.9), x, 1.28, .6, [.15, 0, 0]); for (const d of [-.2, .2]) o.cyl(.012, .012, .45, o.M(.06), x + d, 1.5, .5, [-.3, 0, 0], 8); o.boite(.6, .4, .04, o.M(.9), x, .8, .92) }
    foule(o, h, 1, -2.1, -2.1, -.1, -.1, { sombre: 1, bras: 0 }); foule(o, h, 1, 2.1, 2.1, -.1, -.1, { sombre: 1, bras: 0 }); foule(o, h, 3, -5.6, -3.4, 3.4, 5, { sombre: 1, bras: .5 }); foule(o, h, 3, -.7, .7, 3.6, 4.6, { sombre: 1, bras: .3 }); foule(o, h, 4, 3.4, 5.6, 3.2, 5, { sombre: 1, bras: .5 })
    lumiere(o, -8, 11, 9, 2.6, 12); return { s: o.s, c: o.c, vise: [0, 2.0, -1], oeil: [-1.6, 2.1, 9.5], fov: 40, bal: 0 } },
  inondation(g) { const o = plateau(), h = tirage(g); ciel(o, .62, -50); const e = new T.PlaneGeometry(120, 90, 160, 120), a = e.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .13 * Math.sin(a.getX(i) * 1.3 + a.getY(i) * .9) + .10 * Math.sin(a.getY(i) * 2.3 - a.getX(i) * .4)); e.computeVertexNormals(); const m = o.pose(e, o.M(.30, { ecran: 1 }), 0, 0, -20, [-P / 2, 0, 0]); m.castShadow = false
    for (let i = 0; i < 9; i++) { const x = -15 + i * 3.9 + h() * 1.2, z = -10 - h() * 12, L = 3 + h() * 1.4, H = 1.5 + h() * 1.6; o.boite(L, H, 3.4, o.M(.84), x, H / 2, z); const t = new T.Shape(); t.moveTo(-L / 2 - .2, 0); t.lineTo(L / 2 + .2, 0); t.lineTo(0, 1.5); t.lineTo(-L / 2 - .2, 0); o.pose(new T.ExtrudeGeometry(t, { depth: 3.8, bevelEnabled: false }), o.M(.28), x, H, z - 1.9); for (const d of [-.8, .8]) o.boite(.7, .8, .06, o.M(.07), x + d, H - .6, z + 1.72) }
    for (let i = 0; i < 6; i++) { const x = -12 + h() * 24, z = -4 - h() * 7; o.cyl(.1, .14, 2.6, o.M(.1), x, 1.3, z, [0, 0, (h() - .5) * .2], 8); o.pose(new T.SphereGeometry(.9 + h() * .5, 18, 12), o.M(.24), x, 3, z) } for (const [x, z] of [[-3.5, -2.2], [5.4, -4]]) { o.boite(2, .5, 1.1, o.M(.2), x, .22, z, [0, h(), .06]); o.boite(1.2, .4, 1, o.M(.1), x, .6, z, [0, h(), .06]) }
    const b = o.M(.75); o.boite(3, .34, 1.1, b, 1.4, .2, .8, [0, -.35, 0]); for (const d of [-.7, .1, .8]) { o.pose(new T.CapsuleGeometry(.22, .5, 6, 12), o.M(.14, { encre: VIN }), 1.4 + d, .75, .8 + d * .3); o.pose(new T.SphereGeometry(.16, 14, 10), o.M(.9), 1.4 + d, 1.25, .8 + d * .3) } o.cyl(.02, .02, 1.7, o.M(.06), 2.8, .7, 1.4, [.5, 0, -.5], 8)
    lumiere(o, -12, 12, 6, 1.9, 24, 1.0); return { s: o.s, c: o.c, vise: [0, 1.5, -8], oeil: [-.6, 2.6, 9], fov: 40, bal: 0 } },
  crise(g) { const o = plateau(), h = tirage(g), nuit = o.M(.12); sol(o, .3); o.boite(60, 14, .3, o.M(.34), 0, 3, -5); for (const [x, l] of [[-3.6, 3.2], [0, 3.2], [3.6, 3.2]]) { o.boite(l, 2, .12, nuit, x, 3.4, -4.7); o.boite(l - .2, 1.8, .05, o.M(.4, { lueur: .55 }), x, 3.4, -4.62); for (let i = 0; i < 5; i++) o.boite((.3 + h() * .6) * (l - .8), .06, .03, nuit, x - .3 + h() * .3, 2.85 + i * .26, -4.57); if (x === 0) o.pose(new T.TorusGeometry(.5, .05, 8, 40), o.M(.2, { encre: VIN }), .3, 3.4, -4.55) }
    o.boite(9, .16, 2.6, o.M(.62), 0, .95, 0); for (const x of [-3.8, 3.8]) o.boite(.3, .95, 2, o.M(.2), x, .45, 0); for (let i = 0; i < 8; i++) { const x = -3.7 + i * 1.05; o.boite(.6, .02, .42, o.M(1), x, 1.05, .5 + h() * .3, [0, h() - .5, 0]); if (i % 2) { o.boite(.7, .5, .04, nuit, x, 1.32, -.3); o.boite(.62, .42, .03, o.M(.5, { lueur: .6 }), x, 1.32, -.27) } else o.cyl(.05, .04, .16, o.M(.9), x, 1.1, .1, null, 12) }
    foule(o, h, 9, -4.4, 4.4, -2.4, -1.5, { sombre: 1, bras: 0 }); foule(o, h, 3, -3.6, 3.6, 1.9, 2.3, { sombre: 1, bras: 0 }); o.s.add(new T.HemisphereLight(0xffffff, 0x333333, .5)); const l = new T.SpotLight(0xffffff, 260, 30, .9, .7, 1.6); l.position.set(-1, 7.5, 3); l.target.position.set(0, .8, -.6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); o.s.add(l, l.target); return { s: o.s, c: o.c, vise: [0, 1.9, -1.5], oeil: [1.7, 2.7, 7.6], fov: 44, bal: 0 } },
  marche(g) { const o = plateau(), h = tirage(g); sol(o, .7); ciel(o); immeuble(o, -9, -16, 16, 11); immeuble(o, 9, -17, 17, 13); for (let i = 0; i < 6; i++) { const x = i % 2 ? 3.6 : -3.6, z = 2.2 - Math.floor(i / 2) * 4.2, e = [VIN, BLEU, ENCRE][i % 3]; for (let j = 0; j < 8; j++) o.boite(.45, .05, 2.4, o.M(j % 2 ? .16 : 1, { encre: e }), x - 1.6 + j * .45, 2.75, z, [.16, 0, 0]); for (const d of [-1.7, 1.7]) for (const w of [-1, 1]) o.cyl(.03, .03, 2.7, o.M(.1), x + d, 1.35, z + w, null, 8); o.boite(3.5, .8, 1.2, o.M(.55), x, .4, z); for (let j = 0; j < 26; j++) o.pose(new T.SphereGeometry(.12, 12, 8), o.M(h() > .5 ? .72 : .26), x - 1.6 + h() * 3.2, .9 + h() * .1, z - .5 + h()) }
    foule(o, h, 34, -1.8, 1.8, -10, 2.6, { bras: .03 }); lumiere(o, -10, 16, 12); return { s: o.s, c: o.c, vise: [0, 1.9, -4], oeil: [.4, 2.1, 9], fov: 42, bal: 0 } },
  usine(g) { const o = plateau(), h = tirage(g), acier = o.M(.7), noir = o.M(.08), gris = o.M(.38); sol(o, .6); for (let i = 0; i < 7; i++) { for (const x of [-7.5, 7.5]) o.boite(.35, 7, .35, gris, x, 3.5, 3 - i * 5); o.boite(15.4, .3, .3, gris, 0, 7, 3 - i * 5); for (let j = 0; j < 6; j++) o.boite(.1, 2.7, .1, gris, -6.2 + j * 2.5, 7.9, 3 - i * 5, [0, 0, j % 2 ? .75 : -.75]) } o.boite(.2, 8, 40, o.M(.85), -8, 4, -12); o.boite(.2, 8, 40, o.M(.85), 8, 4, -12); const v = o.pose(new T.PlaneGeometry(17, 10), o.M(0, { lueur: .85, ecran: 1 }), 0, 5, -30); v.castShadow = false
    o.boite(1.5, .16, 34, noir, 0, .95, -10); for (let i = 0; i < 16; i++) { o.cyl(.09, .09, 1.7, acier, 0, .9, 5 - i * 2, [0, 0, P / 2], 12); if (i % 2) { o.boite(1, .7, 1.1, acier, 0, 1.4, 4.6 - i * 2); o.boite(.6, .3, .7, noir, 0, 1.9, 4.6 - i * 2) } }
    for (let i = 0; i < 5; i++) { const x = i % 2 ? 2.8 : -2.8, z = 1 - i * 4; o.cyl(.55, .7, .7, noir, x, .35, z); o.boite(.4, 2, .4, acier, x, 1.6, z, [0, 0, x > 0 ? .3 : -.3]); o.boite(1.8, .3, .3, acier, x + (x > 0 ? -1 : 1), 2.7, z, [0, 0, x > 0 ? .35 : -.35]); o.cyl(.08, .16, .7, noir, x + (x > 0 ? -1.8 : 1.8), 2.05, z, null, 12) }
    foule(o, h, 8, -5.5, -3.8, -14, 2, { bras: 0 }); foule(o, h, 6, 3.8, 5.5, -14, 2, { bras: 0 }); lumiere(o, -7, 13, 9, 2.4, 22, .8); return { s: o.s, c: o.c, vise: [0, 2.6, -8], oeil: [-2.4, 2.6, 9], fov: 42, bal: 0 } },
}
const cache = new Map()
// Une photo est rendue une fois, puis gardée. Un seul moteur sert à toutes.
let atelier
export function photo(canvas, scene, graine = 1, largeur) {
  const W = largeur ?? canvas.clientWidth, H = Math.round(W * 9 / 16); if (!W) return
  const cle = `${scene}:${graine}:${W}`; let im = cache.get(cle)
  if (!im) {
    atelier ??= new Scene3D(document.createElement('canvas'), { fixe: true })
    const d = (D[scene] ?? D.palais)(graine), k = ((graine * 7) % 11) / 11 - .5
    d.oeil = [d.oeil[0] + k * 1.6, d.oeil[1] + Math.abs(k) * .5, d.oeil[2] - k * .8]
    atelier.r.shadowMap.needsUpdate = true; atelier.r.shadowMap.autoUpdate = true; atelier.d = { ...d, pas: 4.6 }; atelier.sx = atelier.sy = 0; atelier.W = 0; atelier.dessine(W, H)
    im = document.createElement('canvas'); im.width = atelier.canvas.width; im.height = atelier.canvas.height; im.getContext('2d').drawImage(atelier.canvas, 0, 0)
    d.s.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }); atelier.r.renderLists?.dispose(); atelier.d = null
    cache.set(cle, im); if (cache.size > 24) cache.delete(cache.keys().next().value)
  }
  canvas.style.height = H + 'px'; canvas.width = im.width; canvas.height = im.height; canvas.getContext('2d').drawImage(im, 0, 0)
}
export const SCENES = Object.keys(D)
