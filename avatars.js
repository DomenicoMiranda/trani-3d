// Persone realistiche (modelli Microsoft Rocketbox, licenza MIT): scheletro, animazioni mescolate in base alla velocità, pose aggiunte
window.Avatars = function (scene, touch) {
  'use strict';
  const D = window.AVATAR_DATA; if (!D) return null;
  const { min, max, floor, acos, sin } = Math, lerp = (a, b, t) => a+(b-a)*t, clamp = (v, a, b) => max(a, min(b, v)), bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const N = D.names.length, J = {}; D.names.forEach((n, i) => J[n.replace('Bip01_', '')] = i);
  const tex = {}, load = k => { if (tex[k]) return tex[k]; const t = tex[k] = new THREE.Texture(), i = new Image(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = D.tex[k]; return t; };
  const C = {}; for (const k in D.clips) { const c = D.clips[k]; C[k] = { ...c, q: new Int16Array(bytes(c.q)) }; }
  // tinta diversa per le parti rosa o verdi dei vestiti; pelle, jeans e capelli restano come sono
  const HUE = (s, m) => { s.uniforms.uH = { value: m.userData.h }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uH;').replace('#include <map_fragment>', '#include <map_fragment>\nif(uH.x>=0.){vec3 c=diffuseColor.rgb;float M=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),d=M-m+1e-5,h=M==c.r?mod((c.g-c.b)/d,6.):M==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.;h/=6.;float k=smoothstep(.85,.9,h)*step(h,.999)+smoothstep(.2,.26,h)*smoothstep(.5,.44,h);k*=smoothstep(.12,.3,d/(M+1e-4));vec3 p=clamp(abs(fract(uH.x+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);diffuseColor.rgb=mix(c,mix(vec3(M),M*p,clamp(d/M*uH.y,0.,1.)),clamp(k,0.,1.));}'); };
  const models = {}; const model = id => { if (models[id]) return models[id]; const m = D.models[id], g = new THREE.BufferGeometry(), p = new Int16Array(bytes(m.p)), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i]/15000;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(m.n)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(m.u)), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bytes(m.i)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bytes(m.w)), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.x)), 1)); m.groups.forEach(([a, n], i) => g.addGroup(a, n, i)); g.computeBoundingSphere();
    const mat = k => { const o = new THREE.MeshLambertMaterial({ map: load(id+'_'+k) }); if (k === 'opacity') { o.alphaTest = .42; o.side = THREE.DoubleSide; } return o; }; return models[id] = { ...m, g, id, sex: id[0], mats: m.groups.map(x => mat(x[2])) }; };
  const HUES = [[-1,1],[.58,.9],[.08,.7],[.36,.55],[.5,.8],[0,1.1],[.13,.9],[.66,.4],[.55,.12]];
  function make(id, tint) {
    const m = model(id), root = new THREE.Group(), B = D.names.map((n, i) => { const b = new THREE.Bone(); b.position.fromArray(m.pos, i*3); b.quaternion.fromArray(m.rot, i*4); return b; }); m.parent.forEach((p, i) => (p < 0 ? root : B[p]).add(B[i])); root.updateMatrixWorld(true);
    const mats = m.mats.slice(); if (tint) { const b = mats[0].clone(); b.userData = { h: new THREE.Vector2(...HUES[tint%HUES.length]) }; b.onBeforeCompile = s => HUE(s, b); b.customProgramCacheKey = () => 'tinta'; mats[0] = b; }
    const mesh = new THREE.SkinnedMesh(m.g, mats); mesh.castShadow = true; mesh.receiveShadow = !touch; mesh.frustumCulled = false; mesh.bind(new THREE.Skeleton(B), new THREE.Matrix4()); root.add(mesh); root.matrixAutoUpdate = false; root.visible = false; scene.add(root); return { m, root, B, ph: Math.random(), t: null };
  }
  const qa = new Float32Array(N*4), W = new Float32Array(N*4), O = new Float32Array(N*3), used = new Uint8Array(N), bp = [0,0,0], q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qr = new THREE.Quaternion(), e = new THREE.Euler();
  // aggiunge il fotogramma u (0..1) della clip con peso w
  function mix(c, u, w, first) {
    u = (u-floor(u))*c.n; const a = floor(u)%c.n, b = (a+1)%c.n, f = u-floor(u), A = a*N*4, Z = b*N*4, q = c.q;
    for (let i = 0; i < N*4; i += 4) { let x = q[A+i], y = q[A+i+1], z = q[A+i+2], k = q[A+i+3], g = q[Z+i]*x+q[Z+i+1]*y+q[Z+i+2]*z+q[Z+i+3]*k < 0 ? -f : f, h = 1-f; x = (x*h+q[Z+i]*g)/32767; y = (y*h+q[Z+i+1]*g)/32767; z = (z*h+q[Z+i+2]*g)/32767; k = (k*h+q[Z+i+3]*g)/32767; if (first) { qa[i] = x; qa[i+1] = y; qa[i+2] = z; qa[i+3] = k; } else { const s = qa[i]*x+qa[i+1]*y+qa[i+2]*z+qa[i+3]*k < 0 ? -w : w, r = 1-w; qa[i] = qa[i]*r+x*s; qa[i+1] = qa[i+1]*r+y*s; qa[i+2] = qa[i+2]*r+z*s; qa[i+3] = qa[i+3]*r+k*s; } }
    for (let j = 0; j < 3; j++) { const v = lerp(c.b[a*3+j], c.b[b*3+j], f); bp[j] = first ? v : lerp(bp[j], v, w); }
  }
  const add = (n, x, y = 0, z = 0) => { const i = J[n]; O[i*3] += x; O[i*3+1] += y; O[i*3+2] += z; used[i] = 1; };
  const run = v => clamp((v-1.9)/1.6, 0, 1);
  function pose(a, R, s) {
    const S = a.m.sex, cw = C[S+'_walk'], cr = C[S+'_run'], ci = C[S+'_idle'], ct = C[S+'_talk'], v = s.v || 0, k = run(v), mv = min(1, v/.8), dt = a.t === null ? 0 : clamp(s.t-a.t, 0, .1); a.t = s.t;
    const sit = s.sit || 0, air = s.air || 0, dn = s.down || 0, still = max(sit, dn), str = lerp(cw.stride, cr.stride, k)*max(.4, mv)*(1+.4*clamp((v-3.4)/3, 0, 1)); a.ph = (a.ph+v/str*dt*(1-air*.75))%1;
    mix(ci, (s.t+a.root.id*.37)/ci.d, 1, true); if (s.talk > .01) mix(ct, (s.t+a.root.id*1.7)/ct.d, min(1, s.talk*1.6), false); const m2 = mv*(1-still); if (m2 > .002) { if (k < 1) mix(cw, a.ph+cw.off, m2, false); if (k > 0) mix(cr, a.ph+cr.off, k < 1 ? m2*k : m2, false); }
    O.fill(0); used.fill(0);
    if (sit) { for (const [z, d] of [['L',1],['R',-1]]) { add(z+'_Thigh', -1.2*sit, 0, d*.17*sit); add(z+'_Calf', 1.42*sit); add(z+'_Foot', -.15*sit); add(z+'_UpperArm', -.82*sit, 0, d*.06*sit); add(z+'_Forearm', -.35*sit); } add('Spine', .22*sit); add('Neck', -.16*sit); }
    if (air > .01) { add('L_Thigh', -.8*air); add('L_Calf', 1.05*air); add('R_Thigh', -.15*air); add('R_Calf', .85*air); for (const [z, d] of [['L',1],['R',-1]]) { add(z+'_UpperArm', -.3*air, 0, d*.6*air); add(z+'_Forearm', -.45*air); add(z+'_Foot', .35*air); } }
    if (dn > .01) { add('L_Thigh', -.5*dn); add('L_Calf', .75*dn); add('R_Thigh', -.12*dn, 0, -.2*dn); add('R_Calf', .3*dn); add('L_UpperArm', -.3*dn, 0, .9*dn); add('R_UpperArm', -1.5*dn, 0, -.7*dn); add('R_Forearm', -.6*dn); }
    const cr_ = s.crouch || 0; if (cr_ > .004) { const h = acos(clamp(1-cr_/.85, .2, 1)); for (const z of ['L','R']) { add(z+'_Thigh', -h); add(z+'_Calf', 2*h); add(z+'_Foot', -h); } add('Spine', h*.6); }
    if (s.lean || s.bank) add('Spine', (s.lean || 0)*(1-still), 0, -(s.bank || 0)); if (s.look) { add('Neck', 0, s.look*.4); add('Head', 0, s.look*.5); }
    const sc = a.m.pos[1]/ci.b[1]; a.B[0].position.set(bp[0]*sc, bp[1]*sc-cr_-sit*.1, bp[2]*sc);
    for (let i = 0; i < N; i++) { const p = a.m.parent[i]; q1.fromArray(qa, i*4).normalize(); if (p >= 0) { q2.fromArray(W, p*4); q1.premultiply(q2); } if (used[i]) q1.premultiply(qr.setFromEuler(e.set(O[i*3], O[i*3+1], O[i*3+2]))); q1.toArray(W, i*4); if (p >= 0) q1.premultiply(q2.invert()); a.B[i].quaternion.copy(q1); }
    a.root.matrix.copy(R); a.root.matrixWorldNeedsUpdate = true; a.root.visible = true;
  }
  const off = a => { if (a && a.root.visible) { a.root.visible = false; a.t = null; } };
  return { make, pose, off, max: touch ? 7 : 14, range: touch ? 26 : 48 };
};
