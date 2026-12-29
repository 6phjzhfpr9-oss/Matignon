// La trame : des points posés sur les volumes, dont la taille à l'écran reste constante.
// Le motif est un quinconce, 0.25*(cos u + cos w) + 0.5. Chaque niveau plus fin contient le précédent,
// donc les points ne « nagent » pas quand la caméra bouge.
import * as T from 'three'

export const ENCRE = '#14243A', BLEU = '#011F5B', VIN = '#762C39', NUIT = '#0A1A31', CLAIR = '#E9EEF4'
const v3 = h => { const n = parseInt(h.slice(1), 16); return new T.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255) }

export const brut = h => { const v = v3(h), c = new T.Color(); c.r = v.x; c.g = v.y; c.b = v.z; return c }
export const reglage = { pas: { value: 6.2 }, gain: { value: 1 }, ombre: { value: 0 } }

export const GLSL_TRAME = `
float quinconce(vec2 q, float n, float p0){
  float s = p0 * exp2(n * .5), a = n * .78539816; float c = cos(a), d = sin(a);
  vec2 r = mat2(c, -d, d, c) * q * 6.2831853 / s;
  return .25 * (cos(r.x) + cos(r.y)) + .5;
}
float trameSurface(vec2 q, vec2 dx, vec2 dy, float pas, float lum){
  float l = max(dot(dx,dx), dot(dy,dy)); float d = abs(dx.x*dy.y - dx.y*dy.x);
  float g = max(sqrt(d), sqrt(l) * .55);
  float n = 2. * log2(max(pas * g, 1e-6) / .1), n0 = floor(n), f = n - n0;
  float v = mix(quinconce(q, n0, .1), quinconce(q, n0 + 1., .1), smoothstep(0., 1., f));
  float w = clamp(3.1 / pas, .12, .6) * .5;
  return smoothstep(-w, w, lum - (1. - v));
}`

// Matière tramée : la lumière de three.js (ombres comprises) devient une taille de point.
export function matiere(ton = .7, o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: o.rugueux ?? .95, metalness: 0, side: o.deux ? T.DoubleSide : T.FrontSide })
  m.color.setScalar(ton)
  if (o.lueur) { m.emissive.setScalar(1); m.emissiveIntensity = o.lueur }
  const u = { uEncre: { value: v3(o.encre ?? ENCRE) }, uPapier: { value: v3(o.papier ?? '#FFFFFF') }, uPas: o.fin ? { get value() { return reglage.pas.value * o.fin }, set value(_) {} } : reglage.pas, uGain: reglage.gain, uMonde: { value: o.objet ? 0 : 1 }, uEcran: { value: o.ecran ? 1 : 0 } }
  m.userData.u = u
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform float uMonde;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix * instanceMatrix;
        #endif
        vec3 ech = vec3(length(mm[0].xyz), length(mm[1].xyz), length(mm[2].xyz));
        vOP = uMonde > .5 ? (mm * vec4(position, 1.)).xyz : position * ech;
        vON = uMonde > .5 ? normalize(mat3(mm) * (normal / ech / ech)) : normal;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vOP; varying vec3 vON; uniform vec3 uEncre, uPapier; uniform float uPas, uGain, uEcran;${GLSL_TRAME}`)
      .replace('#include <opaque_fragment>', `
        float lum = dot(outgoingLight, vec3(.2126, .7152, .0722)) * uGain;
        lum = pow(clamp(lum, 0., 1.2), .72);
        vec3 a = abs(vON); vec3 px = dFdx(vOP), py = dFdy(vOP); vec2 q, dx, dy;
        if (a.y >= a.x && a.y >= a.z) { q = vOP.xz; dx = px.xz; dy = py.xz; }
        else if (a.x >= a.z) { q = vOP.zy; dx = px.zy; dy = py.zy; }
        else { q = vOP.xy; dx = px.xy; dy = py.xy; }
        if (uEcran > .5) { q = gl_FragCoord.xy * mat2(.7071, -.7071, .7071, .7071); dx = vec2(1., 0.); dy = vec2(0., 1.); }
        gl_FragColor = vec4(mix(uEncre, uPapier, trameSurface(q, dx, dy, uPas, lum)), 1.);`)
      .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', '')
  }
  return m
}

// Portraits : un buste sculpté par fonctions de distance, éclairé, puis tramé. Tout vient de quelques paramètres.
const FRAG_PORTRAIT = `
precision highp float;
uniform vec2 uR; uniform float uPas; uniform vec3 uEncre, uPapier, uTissu;
uniform vec4 uTete, uTraits, uPoil, uHabit; uniform vec3 uPose; uniform float uNuit, uZoom, uPeau;
float mi(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float ma(float a,float b,float k){return -mi(-a,-b,k);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float bte(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// uTete : largeur, mâchoire, longueur, pommettes · uTraits : nez long, nez large, sourcils, bouche
// uPoil : coiffure 0 court 1 chauve 2 carré 3 chignon 4 long, volume, barbe, ton · uHabit : 0 costume 1 tailleur 2 col roulé, lunettes, âge, épaules
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 carte(vec3 p){
  vec3 q=p; q.xz=rot(uPose.x)*q.xz; q.yz=rot(uPose.y)*q.yz; vec3 s=vec3(abs(q.x),q.yz);
  float W=uTete.x,J=uTete.y,H=uTete.z;
  float t=ell(q-vec3(0.,.16,-.05),vec3(.60*W,.68*H,.70));
  t=mi(t,ell(q-vec3(0.,-.24,.10),vec3(.43*J,.46*H,.50)),.22);
  t=mi(t,ell(q-vec3(0.,-.60*H,.36),vec3(.17*J,.12,.15)),.17);
  t=mi(t,ell(s-vec3(.31*W,-.11,.36),vec3(.15,.12,.15)*uTete.w),.14);
  t=mi(t,ell(s-vec3(.20,.20,.545),vec3(.20,.055*uTraits.z,.10)),.09);
  t=ma(t,-ell(s-vec3(.215*W,.065,.70),vec3(.125,.078,.145)),.09);
  t=mi(t,ell(s-vec3(.215*W,.055,.485),vec3(.092,.066,.09)),.018);
  float n=cap(q,vec3(0.,.13,.60),vec3(0.,-.17,.70+.09*uTraits.x),.042);
  n=mi(n,ell(q-vec3(0.,-.185,.71+.08*uTraits.x),vec3(.066*uTraits.y,.058,.072)),.05);
  n=mi(n,ell(s-vec3(.066*uTraits.y,-.20,.635),vec3(.045,.042,.062)),.035);
  t=mi(t,n,.055);
  t=ma(t,-ell(s-vec3(.035,-.245,.70),vec3(.018,.012,.03)),.02);
  t=mi(t,ell(q-vec3(0.,-.375,.575),vec3(.135*uTraits.w,.030,.062)),.030);
  t=mi(t,ell(q-vec3(0.,-.435,.565),vec3(.115*uTraits.w,.034,.062)),.030);
  t=ma(t,-ell(q-vec3(0.,-.405,.65),vec3(.165*uTraits.w,.0105,.075)),.012);
  t=ma(t,-cap(s,vec3(.125,-.24,.675),vec3(.19,-.38,.60),.007*uHabit.z),.045);
  t+=uHabit.z*.004*sin(q.y*46.)*smoothstep(.26,.36,q.y)*smoothstep(.40,.55,q.z)*smoothstep(.62,.45,q.y);
  float o=ell(s-vec3(.585*W,-.01,-.06),vec3(.055,.15,.10)); o=ma(o,-ell(s-vec3(.625*W,-.01,-.02),vec3(.03,.09,.05)),.03);
  t=mi(t,o,.04);
  float cou=cap(p,vec3(0.,-.50,-.06),vec3(0.,-1.08,-.13),.255*mix(1.,J,.6)); t=mi(t,cou,.10);
  vec2 r=vec2(t,1.);
  float k=uPoil.x,V=uPoil.y,c=9.;
  if(k<.5){ c=ell(q-vec3(.02,.27,-.10),vec3(.64*W,.66*H,.72)*V); c=max(c,-(q.y-.40+.36*smoothstep(.45,-.15,q.z)+.05*sin(q.x*3.+1.))); c=max(c,-ell(q-vec3(0.,.02,.60),vec3(.50*W,.50,.46))); }
  else if(k<1.5){ c=ell(q-vec3(0.,.10,-.14),vec3(.625*W,.58,.70)*V); c=max(c,q.y-.24+.35*q.z); c=max(c,q.z-.20-.25*q.y); c=max(c,-(q.y+.26)); }
  else if(k<2.5){ c=ell(q-vec3(0.,.16,-.12),vec3(.72*W,.74*H,.76)*V); c=mi(c,bte(q-vec3(0.,-.18,-.14),vec3(.50*W,.30,.38),.17),.14); c=max(c,-(q.y+.62)); c=ma(c,-ell(q-vec3(.07,-.10,.62),vec3(.47*W,.62,.52)),.05); }
  else if(k<3.5){ c=ell(q-vec3(0.,.25,-.12),vec3(.635*W,.64*H,.73)*V); c=max(c,-ell(q-vec3(0.,-.03,.60),vec3(.52*W,.55,.46))); c=max(c,-(q.y+.10-.5*q.z*0.)); c=mi(c,length(q-vec3(0.,.62*H,-.52))-.25,.07); }
  else { c=ell(q-vec3(0.,.17,-.12),vec3(.71*W,.75*H,.76)*V); c=mi(c,cap(s,vec3(.52*W,-.15,-.12),vec3(.50,-1.02,.06),.20),.20); c=ma(c,-ell(q-vec3(-.08,-.10,.64),vec3(.46*W,.63,.52)),.05); }
  c+=.010*sin(q.x*34.+q.y*9.)*step(.5,V);
  r=un(r,vec2(c,2.));
  if(uPoil.z>.01){ float b=ell(q-vec3(0.,-.42,.20),vec3(.47*J,.36,.47)); b=max(b,q.y+.16+.25*smoothstep(.30,.62,q.z)*smoothstep(.34,.10,s.x)); b=max(b,-ell(q-vec3(0.,-.405,.68),vec3(.15,.045,.2))); b=mi(b,max(ell(q-vec3(0.,-.315,.60),vec3(.17,.035,.075)),-1.),.03); r=un(r,vec2(b-.012*uPoil.z,2.)); }
  r=un(r,vec2(ell(s-vec3(.215*W,.225*1.,.612),vec3(.125,.020*uTraits.z,.040)),2.));
  if(uHabit.y>.5){ vec3 g=s-vec3(.225*W,.055,.735); float a=abs(uHabit.y>1.5?length(g.xy)-.145:bte(vec3(g.xy,0.),vec3(.105,.062,0.),.045))-.012; float d=max(a,abs(g.z)-.014); d=min(d,cap(s,vec3(0.,.085,.745),vec3(.08,.085,.735),.012)); d=min(d,cap(s,vec3(.37*W,.075,.72),vec3(.60*W,.05,.0),.013)); r=un(r,vec2(d,5.)); }
  p.y-=.12; float E=uHabit.w; vec3 pp=vec3(abs(p.x),p.yz);
  float ep=mi(cap(pp,vec3(.12,-1.22,-.12),vec3(.98*E,-1.46,-.16),.27),ell(p-vec3(0.,-1.95,-.05),vec3(1.12*E,.92,.50)),.20);
  float ouv=pp.x-(.045+(p.y+1.86)*(.36));
  if(uHabit.x<.5){ float ch=max(ep+.035,ouv-.10); float v=max(ep,-max(ouv,-(p.z-.05)));
    r=un(r,vec2(v,3.)); r=un(r,vec2(ch,4.));
    float col=max(abs(cou-.034)-.017,abs(p.y+.985+.20*p.z)-.085); col=max(col,-max(pp.x-.02-(p.y+1.10)*.30,-(p.z-.02))); r=un(r,vec2(col,4.));
    float cr=min(bte(p-vec3(0.,-1.085,.30),vec3(.045,.045,.025),.02),bte(p-vec3(0.,-1.50,.375+(-1.50-p.y)*-.10),vec3(.050+(-1.1-p.y)*.055,.40,.012),.012)); r=un(r,vec2(cr,6.));
    float rv=max(abs(ep)-.03,abs(ouv-.085+.0)-.095); rv=max(rv,-(p.z-.02)); r=un(r,vec2(rv-.012,3.5)); }
  else if(uHabit.x<1.5){ float v=max(ep,-max(ouv-.03,-(p.z-.05))); r=un(r,vec2(v,3.)); float rv=max(abs(ep)-.026,abs(ouv-.09)-.080); rv=max(rv,-(p.z-.02)); r=un(r,vec2(rv-.012,3.5)); r=un(r,vec2(max(ep+.05,p.y+1.24+.25*p.z),4.));
    float cl=abs(length(vec2(p.x,(p.z+.09)))-.335-(.0-1.02-p.y)*.55)-.016; cl=max(length(vec2(cl,p.y+1.02+.24*(p.z)))-.022,-9.); r=un(r,vec2(cl,4.)); }
  else { r=un(r,vec2(ep,3.)); r=un(r,vec2(max(abs(length(vec2(p.x,(p.z+.09)))-.315)-.035,abs(p.y+.90+.08*p.z)-.16)-.02,3.)); }
  return r;
}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0.);return normalize(vec3(carte(p+e.xyy).x-carte(p-e.xyy).x,carte(p+e.yxy).x-carte(p-e.yxy).x,carte(p+e.yyx).x-carte(p-e.yyx).x));}
float omb(vec3 o,vec3 d){float r=1.,t=.03;for(int i=0;i<34;i++){float h=carte(o+d*t).x;r=min(r,9.*h/t);t+=clamp(h,.02,.12);if(r<.01||t>3.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<6;i++){float h=.045*float(i);o+=(h-carte(p+n*h).x)*s;s*=.72;}return clamp(1.-2.1*o,0.,1.);}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uR)/min(uR.y,uR.x*1.2); vec3 ro=vec3(0.,mix(-.36,-.08,step(1.2,uZoom)),6.4), rd=normalize(vec3(uv*.435/uZoom,-1.));
  float t=4.6,m=0.;bool ok=false; for(int i=0;i<130;i++){vec2 h=carte(ro+rd*t);if(h.x<.0009){m=h.y;ok=true;break;}t+=h.x*.72;if(t>9.)break;}
  float lum=uNuit>.5?.03+.05*smoothstep(.75,-.2,length(uv-vec2(-.35,.25))):.985-.13*smoothstep(.1,1.1,length(uv-vec2(-.35,.35)));
  vec3 enc=uEncre;
  if(ok){ vec3 p=ro+rd*t,n=nor(p); vec3 L=normalize(vec3(-.72,.62,.66)); float s=omb(p+n*.004,L), a=ao(p,n);
    float dif=max(dot(n,L),0.)*s, amb=.5+.5*n.y, ctr=pow(max(dot(n,normalize(vec3(.9,.15,-.35))),0.),1.5);
    float alb=m<1.5?uPeau:m<2.5?uPoil.w:m<3.2?.17:m<3.8?.25:m<4.5?1.02:m<5.5?.05:.32;
    if(m>5.5)enc=uTissu;
    lum=alb*(1.10*dif+(.18+.16*amb)*a+.30*ctr*a)+(m>1.5&&m<2.5?.22*pow(max(dot(reflect(-L,n),-rd),0.),14.)*s:0.);
    vec3 q=p; q.xz=rot(uPose.x)*q.xz; q.yz=rot(uPose.y)*q.yz; if(m<1.5){ vec2 y=vec2(abs(q.x)-.215*uTete.x,q.y-.055); float e=length(y*vec2(1.,1.12));
      if(q.z>.40&&abs(y.y+.0)<.045&&abs(y.x)<.082){ lum*=1.05; vec2 z=y+vec2(sign(q.x)*uPose.x*.05,.0); if(length(z)<.036)lum=.06; if(y.y>.026)lum*=.35; } }
    if(m<1.5&&q.z>.4) lum*=1.-.30*smoothstep(.03,.0,abs(q.y+.405)-.030)*smoothstep(.16*uTraits.w,.10*uTraits.w,abs(q.x));
    if(uNuit>.5)lum=lum*1.05+.03; }
  lum=pow(clamp(lum,0.,1.2),.80);
  vec2 g=gl_FragCoord.xy; float a=.7853982; g=mat2(cos(a),-sin(a),sin(a),cos(a))*g*6.2831853/uPas;
  float v=.25*(cos(g.x)+cos(g.y))+.5, w=clamp(3.1/uPas,.12,.6)*.5;
  gl_FragColor=vec4(mix(enc,uPapier,smoothstep(-w,w,lum-(1.-v))),1.);
}`

let atelier
export function portrait(canvas, p, o = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), l = Math.round((o.l ?? canvas.clientWidth) * dpr), h = Math.round((o.h ?? canvas.clientHeight) * dpr)
  if (!l || !h) return
  if (!atelier) {
    const r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.outputColorSpace = T.LinearSRGBColorSpace
    const z = n => ({ value: n })
    const m = new T.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAG_PORTRAIT, uniforms: { uR: z(new T.Vector2()), uPas: z(8), uEncre: z(v3(ENCRE)), uPapier: z(v3('#FFFFFF')), uTissu: z(v3(VIN)), uTete: z([1, 1, 1, 1]), uTraits: z([.5, 1, 1, 1]), uPoil: z([0, 1, 0, .3]), uHabit: z([0, 0, 0, 1]), uPose: z(new T.Vector3()), uNuit: z(0), uZoom: z(1), uPeau: z(.8) } })
    const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); atelier = { r, m, s, c: new T.PerspectiveCamera() }
  }
  const { r, m, s, c } = atelier, u = m.uniforms
  r.setPixelRatio(1); r.setSize(l, h, false)
  u.uR.value.set(l, h); u.uPas.value = (o.pas ?? 4.6) * dpr
  u.uTete.value = p.tete; u.uTraits.value = p.traits; u.uPoil.value = p.poil; u.uHabit.value = p.habit; u.uPose.value.set(...(p.pose ?? [-.32, 0, 0]))
  u.uNuit.value = o.nuit ? 1 : 0; u.uPeau.value = p.peau ?? .8; u.uZoom.value = o.zoom ?? 1; u.uEncre.value = v3(o.nuit ? NUIT : ENCRE); u.uPapier.value = v3(o.nuit ? '#DDE6F0' : '#FFFFFF'); u.uTissu.value = v3(p.cravate ?? VIN)
  r.render(s, c); canvas.width = l; canvas.height = h; canvas.getContext('2d').drawImage(r.domElement, 0, 0)
}

// Transition : les points grossissent jusqu'à couvrir l'écran, puis se retirent.
export function transition(canvas, couleur, milieu) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { milieu(); return }
  const d = Math.min(1.5, devicePixelRatio || 1), W = canvas.width = innerWidth * d, H = canvas.height = innerHeight * d, x = canvas.getContext('2d'), g = 17 * d
  canvas.style.display = 'block'; let fait = false; const t0 = performance.now(), D = 620
  const pas = t => {
    const k = Math.min(1, (t - t0) / D), a = k < .5 ? k * 2 : 2 - k * 2
    if (k >= .5 && !fait) { fait = true; milieu() }
    x.clearRect(0, 0, W, H); x.fillStyle = couleur; x.beginPath()
    for (let j = 0, y = 0; y < H + g; j++, y = j * g * .5) for (let i = 0, X = (j & 1) * g * .5; X < W + g; i++, X += g) {
      const r = g * .72 * Math.max(0, Math.min(1, a * 1.9 - .9 * (k < .5 ? X / W : 1 - X / W))); if (r > .4) { x.moveTo(X + r, y); x.arc(X, y, r, 0, 6.3) }
    }
    x.fill(); if (k < 1) requestAnimationFrame(pas); else { canvas.style.display = 'none' }
  }
  requestAnimationFrame(pas)
}
