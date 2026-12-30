// Personaggi: corpo articolato (anche, busto, testa, gomiti, ginocchia, piedi) e passo calcolato sulla distanza percorsa
window.People = function (scene, N, touch) {
  'use strict';
  const { PI, sin, cos, abs, min, max, sqrt, acos, atan2, sign } = Math, lerp = (a, b, t) => a+(b-a)*t, clamp = (v, a, b) => max(a, min(b, v)), ease = t => t*t*(3-2*t);
  const NS = touch ? 10 : 16;
  // solido a sezioni: [y, raggio x, raggio z, spostamento z], dal basso in alto; q < 1 rende la sezione più squadrata
  function solid(parts) {
    const p = [], c = [], col = new THREE.Color();
    for (const { R, k = '#ffffff', x = 0, q = 1, n = NS } of parts) {
      const S = R.slice().sort((a, b) => a[0]-b[0]), P = (r, i) => { const a = i/n*2*PI, s = sin(a), o = cos(a); return [x+sign(s)*abs(s)**q*r[1], r[0], (r[3] || 0)+sign(o)*abs(o)**q*r[2]]; };
      col.set(k); const T = (...v) => { for (const w of v) { p.push(...w); c.push(col.r, col.g, col.b); } };
      for (let j = 1; j < S.length; j++) for (let i = 0; i < n; i++) { const a = P(S[j-1], i), b = P(S[j-1], (i+1)%n), d = P(S[j], (i+1)%n), e = P(S[j], i); T(a, b, d); T(a, d, e); }
      const lo = S[0], hi = S[S.length-1]; for (let i = 0; i < n; i++) { T([x, lo[0], lo[3] || 0], P(lo, (i+1)%n), P(lo, i)); T([x, hi[0], hi[3] || 0], P(hi, i), P(hi, (i+1)%n)); }
    }
    const g = new THREE.BufferGeometry(), m = p.length/3, nr = new Float32Array(m*3), M = new Map(), fn = [];
    for (let i = 0; i < m; i += 3) { const o = i*3, u = [0,1,2].map(j => p[o+3+j]-p[o+j]), v = [0,1,2].map(j => p[o+6+j]-p[o+j]); fn.push([u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]); }
    const key = i => [0,1,2].map(j => Math.round(p[i*3+j]*4000)).join(); for (let i = 0; i < m; i++) { const k = key(i), f = fn[i/3|0], a = M.get(k) || [0,0,0]; a[0] += f[0]; a[1] += f[1]; a[2] += f[2]; M.set(k, a); }
    for (let i = 0; i < m; i++) { const a = M.get(key(i)), l = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) nr[i*3+j] = a[j]/l; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g;
  }
  const G = {
    hips: solid([{ q: .9, R: [[-.12,.085,.075],[-.07,.15,.112,-.006],[0,.168,.124,-.012],[.05,.153,.108,-.006],[.13,.13,.09]] }]),
    torsoM: solid([{ q: .86, R: [[-.095,.176,.133,-.008],[-.085,.18,.137,-.008],[-.03,.17,.126,-.004],[.05,.158,.114],[.14,.166,.12,.004],[.23,.18,.13,.008],[.3,.186,.124,.003],[.35,.178,.108,-.004],[.39,.152,.092,-.01],[.42,.11,.077,-.013],[.442,.074,.066,-.012],[.45,.06,.06,-.011]] }, { k: '#d8d8d8', R: [[.432,.074,.07,-.011],[.452,.064,.066,-.008],[.458,.057,.06,-.008]] }]),
    torsoF: solid([{ q: .9, R: [[-.105,.178,.136,-.01],[-.095,.18,.138,-.01],[-.03,.155,.118,-.004],[.05,.13,.1],[.13,.14,.108,.006],[.2,.156,.132,.022],[.25,.162,.136,.024],[.31,.16,.112,.008],[.35,.151,.096,-.003],[.39,.126,.083,-.01],[.42,.092,.07,-.012],[.442,.062,.058,-.011]] }]),
    neck: solid([{ R: [[-.05,.06,.062,-.012],[.03,.05,.054,-.006],[.1,.052,.06,-.004]] }]),
    head: solid([{ q: .95, n: NS+6, R: [[.038,.02,.02,.06],[.046,.036,.036,.05],[.066,.052,.06,.034],[.092,.061,.08,.018],[.12,.069,.09,.008],[.148,.073,.096,.003],[.176,.076,.1,0],[.205,.076,.102,-.004],[.235,.068,.093,-.008],[.258,.05,.07,-.01],[.27,.024,.034,-.01],[.273,.004,.006,-.01]] },
      { n: 8, R: [[.112,.006,.004,.098],[.118,.0145,.013,.1],[.126,.0165,.018,.102],[.137,.011,.015,.101],[.155,.0075,.01,.099],[.176,.006,.005,.097]] }, ...[1,-1].map(s => ({ n: 8, x: s*.076, k: '#f3dcd2', R: [[.108,.004,.008,-.004],[.122,.008,.013,-.006],[.146,.011,.019,-.009],[.166,.009,.017,-.011],[.174,.003,.007,-.011]] }))]),
    hairS: solid([{ R: [[.075,.05,.03,-.062],[.105,.066,.05,-.05],[.14,.0785,.068,-.036],[.178,.082,.083,-.024],[.212,.082,.1,-.009],[.243,.075,.103,-.003],[.268,.056,.08,-.006],[.284,.026,.04,-.008],[.287,.004,.006,-.008]] }]),
    hairL: solid([{ R: [[-.1,.05,.02,-.075],[-.05,.082,.036,-.07],[.03,.09,.046,-.062],[.09,.09,.06,-.05],[.14,.088,.074,-.036],[.18,.087,.088,-.024],[.215,.086,.104,-.009],[.246,.078,.106,-.004],[.273,.058,.084,-.006],[.291,.027,.042,-.008],[.294,.004,.006,-.008]] }]),
    cap: solid([{ R: [[.198,.083,.106,-.004],[.216,.096,.122,.004],[.24,.1,.128,.006],[.262,.086,.108,-.002],[.276,.04,.05,-.006],[.279,.006,.008,-.006]] }, { k: '#c8c8c8', R: [[.2,.058,.046,.1],[.207,.06,.05,.1],[.216,.056,.04,.094]] }]),
    thigh: solid([{ R: [[-.47,.046,.05,.004],[-.43,.055,.061,.002],[-.36,.058,.064],[-.24,.069,.077],[-.11,.081,.092],[0,.083,.1,-.004],[.05,.07,.086,-.006],[.085,.03,.04,-.006]] }]),
    shin: solid([{ R: [[-.4,.049,.056,-.002],[-.36,.047,.053,-.004],[-.26,.05,.056,-.01],[-.13,.056,.064,-.013],[-.04,.054,.06,-.004],[.02,.05,.056,.003],[.05,.03,.034,.002]] }]),
    foot: solid([{ q: .8, k: '#e9e4da', R: [[-.085,.043,.128,.045],[-.064,.045,.131,.045]] }, { q: .85, R: [[-.066,.043,.127,.044],[-.045,.043,.12,.04],[-.022,.041,.092,.022],[.004,.039,.062,.002],[.035,.04,.05,-.004]] }]),
    uarm: solid([{ R: [[-.31,.032,.034],[-.28,.041,.044],[-.2,.044,.049],[-.1,.051,.057],[-.03,.056,.064],[.01,.054,.062],[.036,.042,.05],[.052,.024,.03],[.057,.004,.006]] }]),
    farm: solid([{ R: [[-.26,.024,.03],[-.2,.029,.034],[-.1,.038,.043],[-.02,.041,.044],[.03,.028,.032]] }]),
    hand: solid([{ q: .85, n: 10, R: [[-.185,.006,.01,.022],[-.165,.0115,.021,.022],[-.13,.014,.032,.012],[-.09,.0165,.04,.004],[-.045,.0175,.036],[0,.02,.026]] }, { n: 8, x: 0, R: [[-.115,.004,.006,.058],[-.1,.009,.01,.056],[-.065,.011,.013,.046],[-.03,.008,.012,.03]] }]),
  };
  { // il volto è disegnato e proiettato davanti alla testa
    const P = G.head.attributes.position, uv = new Float32Array(P.count*2); for (let i = 0; i < P.count; i += 3) { const z = (P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3, ear = abs(P.getX(i)) > .064 && abs(P.getX(i+1)) > .064 && abs(P.getX(i+2)) > .064; for (let j = i; j < i+3; j++) { uv[j*2] = z < .012 || ear ? .01 : P.getX(j)/.17+.5; uv[j*2+1] = z < .012 || ear ? .99 : (P.getY(j)-.03)/.25; } } G.head.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const face = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), X = x => (x/.17+.5)*512, Y = y => 512-(y-.03)/.25*512, U = 512/.17, blob = (x, y, r, sy, k) => { g.save(); g.translate(X(x), Y(y)); g.scale(1, sy); const q = g.createRadialGradient(0,0,0,0,0,r*U); q.addColorStop(0, k); q.addColorStop(1, k.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r*U, -r*U, 2*r*U, 2*r*U); g.restore(); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    for (const s of [1, -1]) { blob(s*.031, .164, .024, .75, 'rgba(120,62,44,.42)'); blob(s*.04, .118, .026, .9, 'rgba(226,96,80,.2)'); blob(s*.011, .117, .009, .6, 'rgba(90,36,26,.5)');
      const x = X(s*.031), y = Y(.162), w = .0135*U, h = .0062*U; g.save(); g.beginPath(); g.moveTo(x-w, y+1); g.quadraticCurveTo(x, y-h*2, x+w, y); g.quadraticCurveTo(x, y+h*1.7, x-w, y+1); g.closePath(); g.fillStyle = '#fbf7f2'; g.fill(); g.clip(); g.fillStyle = '#4b2f1c'; g.beginPath(); g.arc(x, y-1, h*1.12, 0, 7); g.fill(); g.fillStyle = '#0d0907'; g.beginPath(); g.arc(x, y-1, h*.52, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x+3, y-5, 2.4, 0, 7); g.fill(); g.fillStyle = 'rgba(40,18,12,.35)'; g.fillRect(x-w, y-h*2, w*2, h*.95); g.restore();
      g.strokeStyle = '#2a1712'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x-w, y+1); g.quadraticCurveTo(x, y-h*2, x+w, y); g.stroke();
      g.strokeStyle = 'rgba(48,30,22,.85)'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(s*.016), Y(.1775)); g.quadraticCurveTo(X(s*.033), Y(.186), X(s*.049), Y(.177)); g.stroke(); }
    blob(0, .101, .016, .45, 'rgba(110,50,36,.35)'); blob(0, .074, .018, .4, 'rgba(120,60,44,.4)');
    g.fillStyle = 'rgba(176,74,64,.8)'; g.beginPath(); g.moveTo(X(-.021), Y(.0885)); g.quadraticCurveTo(X(-.008), Y(.0965), X(0), Y(.0935)); g.quadraticCurveTo(X(.008), Y(.0965), X(.021), Y(.0885)); g.quadraticCurveTo(X(0), Y(.0765), X(-.021), Y(.0885)); g.fill(); g.strokeStyle = 'rgba(80,28,24,.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X(-.021), Y(.0885)); g.quadraticCurveTo(X(0), Y(.086), X(.021), Y(.0885)); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  // stoffa: pieghe leggere ricavate dalla posizione sul corpo
  const mat = (cloth, map) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: map || null }); if (!cloth || touch) return m; m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;\nfloat fold(vec3 p){float a=atan(p.x,p.z);return sin(p.y*52.+sin(a*2.+p.y*9.)*2.2)*.5+sin(p.y*97.-a*3.+sin(a*5.)*1.3)*.28;}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float h=fold(vO)*.0021;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X);float d=dot(X,r1);float fd=smoothstep(26.,9.,length(vViewPosition));vec3 gr=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*fd;normal=normalize(abs(d)*normal-gr);}'); }; return m; };
  const cloth = mat(true), skin = mat(false), fm = mat(false, face);
  const PARTS = [['hips',cloth],['torsoM',cloth],['torsoF',cloth],['neck',skin],['head',fm],['hairS',skin],['hairL',skin],['cap',skin],['thigh',cloth],['thigh',cloth],['shin',cloth],['shin',cloth],['foot',skin],['foot',skin],['uarm',cloth],['uarm',cloth],['farm',skin],['farm',skin],['hand',skin],['hand',skin]];
  const I = PARTS.map(([k, m]) => { const o = new THREE.InstancedMesh(G[k], m, N); o.castShadow = true; o.receiveShadow = !touch; o.frustumCulled = false; scene.add(o); return o; });
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), looks = [], tint = new THREE.Color();
  const put = (j, i, m) => m.toArray(I[j].instanceMatrix.array, i*16);
  function dress(i, o) { // o: f donna, shirt, pants, skin, hair, style s|l|c|n, long maniche lunghe, short pantaloncini, shoe
    looks[i] = o; const set = (j, k) => I[j].setColorAt(i, tint.set(k)); set(0, o.pants); set(1, o.shirt); set(2, o.shirt); for (const j of [3,4,18,19]) set(j, o.skin); set(5, o.hair); set(6, o.hair); set(7, o.cap || '#5a5248');
    for (const j of [8,9]) set(j, o.pants); for (const j of [10,11]) set(j, o.short ? o.skin : o.pants); for (const j of [12,13]) set(j, o.shoe); for (const j of [14,15]) set(j, o.shirt); for (const j of [16,17]) set(j, o.long ? o.shirt : o.skin); for (const j of I) j.instanceColor.needsUpdate = true;
  }
  const L1 = .43, L2 = .42, ANK = .085, E = new THREE.Euler(0, 0, 0, 'ZYX'), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), l_ = new THREE.Matrix4(), tor = new THREE.Matrix4(), a_ = new THREE.Matrix4(), b_ = new THREE.Matrix4(), c_ = new THREE.Matrix4(), h_ = new THREE.Matrix4();
  const at = (out, par, x, y, z, rx = 0, ry = 0, rz = 0) => { l_.compose(P3.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); return out.multiplyMatrices(par, l_); };
  const runK = v => clamp((v-1.9)/2.3, 0, 1), rate = v => v < .05 ? 0 : lerp(.6+.33*v, 1.35+.06*v, runK(v)); // passi completi al secondo
  const fo = { z: 0, y: 0, a: 0 };
  function foot(p, v, k) { // traiettoria del piede: fermo a terra durante l'appoggio, sollevato nel passo
    p -= Math.floor(p); const d = lerp(.62, .28, k), S = v*d/max(.01, rate(v)), s = min(1, v/.9), up = lerp(.75, .95, k)*s, tip = -.32*s*(1-k), c0 = -.05*k;
    if (p < d) { const u = p/d, z = S/2-S*u+c0; if (u > .55) { const a = up*ease((u-.55)/.45); fo.a = a; fo.y = ANK*cos(a)+.12*sin(a); fo.z = z+.12+ANK*sin(a)-.12*cos(a); } else { fo.a = tip*max(0, 1-u/.16); fo.y = ANK; fo.z = z; } }
    else { const w = (p-d)/(1-d), e = ease(w), y0 = ANK*cos(up)+.12*sin(up), z0 = -S/2+c0+.12+ANK*sin(up)-.12*cos(up); fo.z = lerp(z0, S/2+c0, e); fo.y = lerp(y0, ANK, e)+sin(PI*w**.8)*(.05+.27*k)*s; fo.a = lerp(up, tip, ease(min(1, w*1.25)))+sin(PI*w)*.5*k; }
    return fo;
  }
  const F = [{ z: 0, y: 0, a: 0 }, { z: 0, y: 0, a: 0 }];
  // s: v velocità, ph fase, t tempo, air 0..1, crouch, lean avanti, bank lato, look sguardo, sit, talk, down 0..1
  function pose(i, R, s) {
    const o = looks[i], v = s.v || 0, k = runK(v), mv = min(1, v/.9), t = s.t+i*1.7, air = s.air || 0, sit = s.sit || 0, dn = s.down || 0, sw = cos(2*PI*s.ph), br = sin(t*1.5)*.012*(1-mv);
    let hy = .925-(s.crouch || 0)-k*.035;
    for (let j = 0; j < 2; j++) { const f = foot(s.ph+j*.5, v, k); F[j].z = f.z; F[j].y = f.y; F[j].a = f.a; if (air) { F[j].z = lerp(f.z, j ? -.24 : .16, air); F[j].y = lerp(f.y, j ? .34 : .24, air); F[j].a = lerp(f.a, .5, air); } if (dn) { F[j].z = lerp(F[j].z, j ? -.12 : .22, dn); F[j].y = lerp(F[j].y, j ? .1 : .26, dn); } }
    if (!sit && !air) for (const f of F) { const r = .8464*.8464*.995-f.z*f.z; hy = min(hy, f.y+sqrt(max(.3, r))); } hy = max(.62, hy)+k*mv*.045*abs(sin(2*PI*s.ph+.9))*(1-air);
    const shift = (1-mv)*sin(t*.35)*.022, tw = sw*lerp(.09, .2, k)*mv, lean = (s.lean || 0)+k*.13+mv*.03, roll = -sw*.025*mv;
    if (sit) hy = .82; at(h_, R, shift, hy, 0, lean*.35+sit*.12, -tw*.6, roll+shift*1.2); put(0, i, h_);
    for (let j = 0; j < 2; j++) { const sd = j ? -1 : 1, x = sd*.088; let th, sh, fa;
      if (sit) { th = -1.22; sh = .3; fa = .05; } else { const dy = F[j].y-hy, dz = F[j].z, D = clamp(Math.hypot(dy, dz), .3, L1+L2-.004), q = atan2(-dz, -dy); th = q-acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D), -1, 1)); sh = q+acos(clamp((L2*L2+D*D-L1*L1)/(2*L2*D), -1, 1)); fa = F[j].a; }
      const ky = hy-L1*cos(th), kz = -L1*sin(th), out = sit ? .16 : .02; at(a_, R, x+shift*.6, hy, 0, th, 0, sd*out); put(8+j, i, a_); const kx = x+shift*.3+sd*out*L1; at(b_, R, kx, ky, kz, sh, 0, sit ? 0 : -sd*.01); put(10+j, i, b_); at(c_, R, kx, ky-L2*cos(sh), kz-L2*sin(sh), fa, sd*.12, 0); put(12+j, i, c_); }
    at(tor, R, shift*.7, hy+.1, 0, lean+sit*.28+br, tw, -(s.bank || 0)-shift*.8); put(o.f ? 2 : 1, i, tor); put(o.f ? 1 : 2, i, ZERO);
    const look = clamp(s.look || 0, -.9, .9)+(1-mv)*sin(t*.42)*.28*(1-dn); at(a_, tor, 0, .435, -.008, -lean*.4, look*.4-tw*.5, 0); put(3, i, a_); at(h_, tor, 0, .438, -.002, -lean*.75-sit*.2+sin(t*.9)*.02, look-tw*.8, (1-mv)*sin(t*.3)*.03); put(4, i, h_);
    put(5, i, o.style === 'n' ? ZERO : o.style === 'l' ? ZERO : h_); put(6, i, o.style === 'l' ? h_ : ZERO); put(7, i, o.cap ? h_ : ZERO);
    for (let j = 0; j < 2; j++) { const sd = j ? -1 : 1, w = o.f ? .147 : .174, c = sw*sd; let u = c*lerp(.38, .8, k)*mv+lerp(.02, .12, k), e = lerp(.18, 1.45, k)*mv+(1-mv)*.16+max(0, -c)*.3*mv, ab = sd*lerp(.13, .17, k), in_ = 0;
      if (s.talk && !mv) { const g = s.talk; if (j === 0 || i%3 === 0) { u = lerp(u, -.35+sin(t*2.6+j)*.16, g); e = lerp(e, 1.25+sin(t*5.3+j*2)*.38, g); in_ = -sd*.25*g; } } else if (!mv && i%4 === 1 && j) { u = -.45; e = 1.75; in_ = .3; }
      if (air) { u = lerp(u, -.5, air); e = lerp(e, .7, air); ab = lerp(ab, sd*.85, air); } if (sit) { u = -.92; e = .5; ab = sd*.2; in_ = 0; } if (dn) { u = lerp(u, j ? -1.9 : -.5, dn); e = lerp(e, .5, dn); ab = lerp(ab, sd*.9, dn); }
      at(a_, tor, sd*w, .345, -.006, u, 0, ab); put(14+j, i, a_); at(b_, a_, 0, -.275, 0, -e, 0, in_); put(16+j, i, b_); at(c_, b_, 0, -.245, 0, -.12, sd*.25, 0); put(18+j, i, c_); }
  }
  const hide = i => { for (let j = 0; j < I.length; j++) put(j, i, ZERO); };
  return { pose, dress, hide, rate, meshes: I, flush: () => { for (const m of I) m.instanceMatrix.needsUpdate = true; } };
};
