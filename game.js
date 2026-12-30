// Gioco: guida, camminata, traffico, pedoni, consegne, luce.
{
const $ = id => document.getElementById(id), { sin, cos, abs, min, max, hypot, PI, floor, atan2, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a+(b-a)*t, wrap = a => atan2(sin(a), cos(a));
const touch = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touch);
const boot = saved => {
  if (saved.v !== 2) saved = {}; // le posizioni della vecchia mappa non valgono più
  if (!window.THREE) { $('go').textContent = 'Libreria 3D non caricata: ricarica la pagina'; return; }
  let R; try { R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('go').textContent = 'Questo browser non supporta il 3D'; return; }
  let ratio = min(devicePixelRatio, touch ? 1.5 : 2); R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .4, 1700); S.fog = new THREE.Fog('#fff', 260, 1150);
  const size = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth/innerHeight; cam.fov = innerWidth < innerHeight ? 74 : 60; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  const world = W.build(S, touch), Batch = W.Batch;
  const vcol = W.surface(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const mesh = (b, sh = true, smooth = 0) => { const m = new THREE.Mesh(b.geo(smooth), vcol); m.castShadow = sh; m.receiveShadow = true; return m; };

  // --- luce, cielo, mare ---
  const sun = new THREE.DirectionalLight('#fff', 2.5), hemi = new THREE.HemisphereLight('#fff', '#d9bfa0', 1.4); S.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 4096); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 420 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .25;
  const U = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3(0,1,0) }, sc: { value: new THREE.Color() }, t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, night: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float night,t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 n=normalize(d);vec3 c=mix(hor,top,pow(clamp(n.y*1.5,0.,1.),.6));float s=max(dot(n,sd),0.);
    if(n.y>.015){vec2 q=n.xz/(n.y+.16)*1.25+t*.006;float cl=0.,am=.5;for(int i=0;i<5;i++){cl+=am*cn(q);q=q*2.03+3.7;am*=.5;}float m=smoothstep(.5,.78,cl)*smoothstep(.015,.2,n.y);vec3 lt=mix(hor,vec3(1.),.62)*(1.-night*.85)+sc*pow(s,4.)*.25;c=mix(c,mix(lt*.78,lt,smoothstep(.82,.55,cl)),m*.85);}c+=sc*(pow(s,9.)*.28+smoothstep(.9988,.9993,s)*1.4);
    vec2 g=floor(vec2(atan(n.x,n.z)*110.,n.y*150.));c+=step(.9965,h(g))*night*smoothstep(.05,.3,n.y);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  sky.renderOrder = -1; sky.frustumCulled = false; S.add(sky);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4600, 3600).rotateX(-PI/2), new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform vec3 deep,shal,hor,top,sd,sc;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y)*2.-1.;}
    void main(){vec3 v=normalize(cameraPosition-w);float D=length(cameraPosition-w),k=1./(1.+D*.012);vec2 p=w.xz;
    float a=N(p*.09+t*.12)+N(p*.17-t*.16),b=N(vec2(p.x*.55+t*.5,p.y*.9))+N(vec2(p.x*.8-p.y*.5,p.y*.8+p.x*.4)-t*.45);
    float e1=N(p*2.3+t*.9),e2=N(p*2.7-t*.8);vec3 n=normalize(vec3((a*.05+b*.06+e1*.06)*k,1.,(a*.04-b*.06+e2*.06)*k));float f=pow(1.-max(dot(n,v),0.),3.);
    vec3 c=mix(deep,shal,clamp(.45+a*.12+smoothstep(-620.,-150.,w.z)*.5,0.,1.));c=mix(c,mix(hor,top,.35),f*.75);
    c+=sc*pow(max(dot(reflect(-v,n),sd),0.),90.)*.9;c+=smoothstep(1.2,1.5,b)*.05*k;c=mix(c,hor,smoothstep(300.,1300.,D));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  sea.position.set(200, -1.5, -300); S.add(sea);
  // schiuma e fondale chiaro lungo la costa
  { const p = [], c = [], P = W.COAST; const band = (o0, o1, k, a0, a1) => { for (let i = 1; i < P.length; i++) { const N = j => { const a = P[max(0, j-1)], b = P[min(P.length-1, j+1)], l = hypot(b[0]-a[0], b[1]-a[1]); return [(b[1]-a[1])/l, -(b[0]-a[0])/l]; }, n = N(i-1), m = N(i), A = P[i-1], B = P[i]; const q = (X, nn, o) => [X[0]+nn[0]*o, -1.42, X[1]+nn[1]*o]; const v = [q(A,n,o0), q(B,m,o0), q(B,m,o1), q(A,n,o1)]; for (const [j, a] of [[0,a0],[1,a0],[2,a1],[0,a0],[2,a1],[3,a1]]) { p.push(...v[j]); c.push(...k, a); } } };
    band(-1, 13, [.32,.8,.78], .6, 0); band(-1, 1.6, [1,1,1], .75, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; S.add(m); world.foam = m; }
  // aloni dei lampioni
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const g = gc.getContext('2d'), r = g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0, 'rgba(255,205,130,.75)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0,0,64,64); }
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17).rotateX(-PI/2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), W.lamps.length); { const m = new THREE.Matrix4(); W.lamps.forEach((l, i) => glow.setMatrixAt(i, m.makeTranslation(l[0], W.H(l[0], l[1])+.08, l[1]))); } glow.frustumCulled = false; S.add(glow);
  const K = { // cielo alto, orizzonte, sole, luce ambiente, mare fondo, mare chiaro, intensità sole, ambiente
    day: ['#2a6fbd','#bfdcec','#fff1da','#cfe2f7','#0b6a94','#25b0b8',3.5,1.75], gold: ['#3f78b4','#f3d3b0','#ffc98c','#dcd6da','#125f80','#3aa3a4',3.9,1.6],
    dusk: ['#3b3f7d','#ff8f6b','#ff7a4d','#b9a0c8','#1c3f66','#7a6f8e',1.7,1.5], night: ['#070d26','#1d2d55','#8fa8e8','#5b72b0','#06182e','#0f3350',.7,1.25] };
  for (const k in K) K[k] = K[k].map(v => typeof v === 'string' ? new THREE.Color(v) : v);
  let tod = saved.tod ?? 15.6, night = 0;
  const mixK = (a, b, t) => a.map((v, i) => v.isColor ? v.clone().lerp(b[i], t) : lerp(v, b[i], t)), sdir = new THREE.Vector3();
  function light(fx, fz) {
    const a = (tod-6)/12*PI, e = sin(a); let k;
    if (e > .5) k = K.day; else if (e > .22) k = mixK(K.gold, K.day, (e-.22)/.28); else if (e > .02) k = mixK(K.dusk, K.gold, (e-.02)/.2); else if (e > -.2) k = mixK(K.night, K.dusk, (e+.2)/.22); else k = K.night;
    night = clamp((.16-e)/.2, 0, 1); const real = e > -.04; sdir.set(cos(a)*.9, max(e, .1), .5).normalize(); if (!real) sdir.set(-.4, .8, -.3).normalize();
    U.sd.value.copy(sdir); U.top.value.copy(k[0]); U.hor.value.copy(k[1]); U.sc.value.copy(k[2]).multiplyScalar(real ? 1 : .35); U.deep.value.copy(k[4]); U.shal.value.copy(k[5]); U.night.value = clamp(-e*5, 0, 1); W.ENV.eTop.value.copy(k[0]); W.ENV.eHor.value.copy(k[1]); W.ENV.eSun.value.copy(sdir); W.ENV.eSc.value.copy(U.sc.value); W.ENV.eNight.value = night;
    sun.color.copy(k[2]); sun.intensity = k[6]*(real ? clamp((e+.04)*9, .15, 1) : clamp((-e-.04)*8, .1, 1)); hemi.color.copy(k[3]); hemi.intensity = k[7]; S.fog.color.copy(k[1]);
    const q = 150/sun.shadow.mapSize.x*4; fx = Math.round(fx/q)*q; fz = Math.round(fz/q)*q; sun.target.position.set(fx, 0, fz); sun.position.set(fx+sdir.x*190, sdir.y*190, fz+sdir.z*190);
    world.mats.l.color.setScalar(lerp(.75, 1, night)); glow.material.opacity = night; glow.visible = night > .02; world.foam.material.color.setScalar(lerp(1, .3, night));
  }

  // --- veicoli ---
  const TYPES = {
    auto: { n: 'auto', max: 27, acc: 9, grip: 7, turn: 2.1, r: .95, ax: 1.1, seat: 0, cam: 8 }, moto: { n: 'moto', max: 34, acc: 14, grip: 9, turn: 2.6, r: .5, ax: .55, seat: .55, cam: 6 }, ape: { n: 'Ape', max: 15, acc: 5.5, grip: 8, turn: 2.6, r: .7, ax: .8, seat: 0, cam: 7 } };
  const GL = '#1c2b33', TY = '#1b1b1d';
  const wheel = (r, w) => { const b = new Batch(), g = new THREE.CylinderGeometry(r, r, w, 20).rotateZ(PI/2).toNonIndexed(), h = new THREE.CylinderGeometry(r*.62, r*.62, w+.02, 10).rotateZ(PI/2).toNonIndexed(), c = new THREE.Color(TY), d = new THREE.Color('#b9bec2'); for (const [q, k] of [[g,c],[h,d]]) { b.p.push(...q.attributes.position.array); for (let i = 0; i < q.attributes.position.count; i++) { b.c.push(k.r, k.g, k.b); if (i%3 === 0) b.a.push(255); } } return b; };
  function wedge(b, y0, y1, w0, w1, z0, z1, t0, t1, col, glass) { // abitacolo rastremato
    b.m = glass === GL ? W.M.glass : W.M.paint;
    const B = [[-w0,z0],[w0,z0],[w0,z1],[-w0,z1]], T = [[-w1,t0],[w1,t0],[w1,t1],[-w1,t1]];
    for (let i = 0; i < 4; i++) { const j = (i+1)%4; b.quad([B[j][0],y0,B[j][1]], [B[i][0],y0,B[i][1]], [T[i][0],y1,T[i][1]], [T[j][0],y1,T[j][1]], glass); } b.quad([T[3][0],y1,T[3][1]], [T[2][0],y1,T[2][1]], [T[1][0],y1,T[1][1]], [T[0][0],y1,T[0][1]], col); b.m = W.M.plain; }
  function model(type, col, still, kind = 'hatch') {
    const g = new THREE.Group(), b = new Batch(), wh = []; let W4; g.rotation.order = 'YXZ';
    if (type === 'auto') {
      W.carBody(b, 0, 0, 0, 0, col, kind); const f = kind === 'hatch' ? 1.27 : 1.36, r = kind === 'hatch' ? -1.27 : -1.43;
      W4 = [[.79,f],[-.79,f],[.79,r],[-.79,r]].map(p => [...p, .31, .2]);
    } else if (type === 'ape') {
      wedge(b, .35, 1.0, .6, .62, .25, 1.35, .25, 1.2, col, col); wedge(b, 1.0, 1.6, .62, .55, .25, 1.2, .28, .95, col, GL); b.box(0, .5, -.6, 1.35, .1, 1.7, 0, '#8d6a48'); for (const s of [1,-1]) b.box(s*.66, .6, -.6, .05, .35, 1.7, 0, col); b.box(0, .6, -1.44, 1.35, .35, .05, 0, col); b.box(0, .6, .2, 1.35, .35, .05, 0, col);
      for (let i = 0; i < 4; i++) b.box(i%2 ? .3 : -.3, .6, -.2-floor(i/2)*.75, .52, .3, .6, 0, i%3 ? '#2d7dd2' : '#f7f7f2'); b.box(0, .75, 1.36, .24, .2, .06, 0, '#fff7d6'); W4 = [[0,1.05],[.62,-.75],[-.62,-.75]].map(p => [...p, .26, .14]);
    } else {
      wedge(b, .78, 1.05, .16, .12, -.05, .55, .02, .48, col, col); wedge(b, .74, .86, .15, .13, -.85, -.02, -.95, 0, '#222', '#222'); b.box(0, .38, .1, .3, .38, .5, 0, '#55595d'); b.box(0, 1.02, .55, .7, .05, .05, 0, '#222'); b.box(0, .84, .68, .2, .2, .1, 0, '#fff7d6'); for (const s of [1,-1]) b.box(s*.1, .3, .72, .05, .72, .06, 0, '#c59a3a'); b.box(.2, .3, -.5, .1, .12, .8, 0, '#999'); b.box(0, .8, -.96, .14, .08, .05, 0, '#d92020');
      W4 = [[0,.75],[0,-.7]].map(p => [...p, .32, .15]);
    }
    if (still) for (const w of W4) { const q = wheel(w[2], w[3]); for (let i = 0; i < q.p.length; i += 3) b.p.push(q.p[i]+w[0], q.p[i+1]+w[2], q.p[i+2]+w[1]); b.c.push(...q.c); b.a.push(...q.a); }
    else for (const w of W4) { const p = new THREE.Group(), m = mesh(wheel(w[2], w[3])); p.position.set(w[0], w[2], w[1]); p.add(m); g.add(p); wh.push({ p, m, r: w[2], front: w[1] > 0 }); }
    const body = mesh(b, true, .8); g.add(body); S.add(g); return { g, body, wh };
  }
  const ST0 = W.snap(-52, 60); if (sin(ST0.h)*(W.PICK.x-ST0.x)+cos(ST0.h)*(W.PICK.z-ST0.z) < 0) ST0.h += PI; const start0 = () => { const o = { x: ST0.x-cos(ST0.h)*.4+sin(ST0.h)*1.2, z: ST0.z+sin(ST0.h)*.4+cos(ST0.h)*1.2, h: ST0.h }; W.resolve(o, .5); return o; };
  const cars = []; const addCar = (type, col, x, z, h) => { const c = { type, T: TYPES[type], ...model(type, col), x, z, h, y: W.H(x, z), vx: 0, vz: 0, vy: 0, st: 0, w: 0, roll: 0 }; cars.push(c); return c; };
  const PC = saved.cars || [['auto','#d8352a',ST0.x+sin(ST0.h)*4,ST0.z+cos(ST0.h)*4,0],['moto','#f2f2ee',ST0.x-sin(ST0.h)*6,ST0.z-cos(ST0.h)*6,0],['ape','#5aa9a0',ST0.x-sin(ST0.h)*12,ST0.z-cos(ST0.h)*12,0],['auto','#2f5fa8',-205,-258,0],['moto','#e8590c',-330,-205,0],['auto','#f1c21b',215,-88,0],['ape','#e9e4d4',300,190,0],['auto','#e8e6e1',60,440,0],['moto','#20639b',236,60,0],['auto','#6a4c93',-360,330,0],['moto','#2a9d5c',-520,40,0],['auto','#9fc3cf',480,360,0],['auto','#f7f7f2',40,-175,0]];
  if (!saved.cars) PC.forEach((c, i) => { const s = W.snap(c[2], c[3]), w = 1.9; if (i < 3) s.h = ST0.h; Object.assign(c, { 2: s.x-Math.cos(s.h)*w, 3: s.z+Math.sin(s.h)*w, 4: s.h }); });
  PC.forEach(c => { const o = { x: c[2], z: c[3] }; W.resolve(o, 1.2); addCar(c[0], c[1], o.x, o.z, c[4]); });
  const HOME0 = [cars[0].x, cars[0].z, cars[0].h];
  const headL = new THREE.SpotLight('#ffe9bd', 0, 60, .55, .6, 1.2); S.add(headL, headL.target);

  // --- traffico ---
  const loops = W.loops(touch ? 12 : 20);
  const traffic = []; for (let i = 0; i < (loops.length ? touch ? 22 : 38 : 0); i++) { const P = loops[i%loops.length], t = i%5 === 3 ? 'ape' : 'auto'; traffic.push({ ...model(t, ['#e9e6df','#7c8c93','#31596f','#b5342b','#d9b44a','#40474c','#9fc3cf'][i%7], true, i%3 === 1 ? 'sedan' : 'hatch'), P, s: (i*.37%1)*P.length, v: 0, vm: t === 'ape' ? 6.5 : 8+i%3, x: 0, z: 0, h: 0, r: 1 }); }
  const at = (P, s) => { s = (s%P.length+P.length)%P.length; const i = floor(s), a = P[i], b = P[(i+1)%P.length], f = s-i; return [lerp(a[0],b[0],f), lerp(a[1],b[1],f)]; };

  // --- persone ---
  const NP = touch ? 36 : 54, peds = [], ME = NP, folk = People(S, NP+1, touch), AV = window.Avatars ? Avatars(S, touch) : null, hero = AV && AV.make('m112', 0), me = { m: new THREE.Matrix4(), on: true };
  const SHIRT = ['#a8483a','#e9e6de','#35616e','#c49a4e','#4d4560','#5d7a63','#d9cfc0','#33475c','#1f2a38','#b9c7d1','#7d2f3a'], PANT = ['#2f3e4e','#6b5b4b','#20303a','#a8987c','#3c4a5e','#26262a'], SKIN = ['#e0ab88','#d49c78','#c88b66','#e6b797','#a56c4a','#dba581'], HAIR = ['#1d1512','#33241b','#4a3222','#6b4a2c','#8f8a84','#241a16'], SHOE = ['#2b2623','#e4e0d8','#5a3b28','#39424c'];
  folk.dress(ME, { shirt: '#b23a2c', pants: '#2c3d54', skin: '#d8a27d', hair: '#241812', style: 's', shoe: '#ece8e0' });
  const HOME = [[-185,-250,18],[-150,-275,14],[-60,60,16],[-45,90,14],[130,205,22],[180,190,20],[232,60,14],[330,20,26],[400,60,26],[60,460,30],[-110,170,16],[-345,-210,18],[40,-172,9],[-90,-20,14],[-190,-15,10],[70,230,16],[260,95,14],[-20,130,14]];
  for (let i = 0; i < NP; i++) { const H = HOME[i%HOME.length], p = { H, x: 0, z: 0, t: null, h: random()*6, ph: random(), wait: random()*4, v: 1+random()*.55, dodge: 0, vx: 0, vz: 0, down: 0, fall: 0, y: 0, vy: 0, talk: 0, react: .1+random()*.35 }; for (let k = 0; k < 40; k++) { p.x = H[0]+(random()-.5)*2*H[2]; p.z = H[1]+(random()-.5)*2*H[2]; if (W.free(p.x, p.z, .8) && W.lineD(p.x, p.z, W.COAST) > 2) break; } peds.push(p); const R_ = a => a[floor(random()*a.length)], f = random() < .48; folk.dress(i, { f, shirt: R_(SHIRT), pants: R_(PANT), skin: R_(SKIN), hair: R_(HAIR), style: f ? random() < .75 ? 'l' : 's' : random() < .12 ? 'n' : 's', cap: !f && random() < .22 ? R_(['#5a5248','#2d3640','#7b6a52']) : null, long: random() < .5, short: random() < .16, shoe: R_(SHOE) }); p.f = f; p.sc = f ? .9+random()*.07 : .96+random()*.1; }

  // --- barche e gabbiani ---
  const boats = []; { const hull = (L, w, k, k2, kind) => { const b = new Batch(), T = [[-w*.7,-L/2],[-w,-L*.1],[-w*.75,L*.28],[0,L/2],[w*.75,L*.28],[w,-L*.1],[w*.7,-L/2]], n = T.length, B = T.map(p => [p[0]*.55, p[1]*.86]); for (let i = 0; i < n; i++) { const j = (i+1)%n, y = q => .75+(q === 3 ? .35 : 0), m = q => [lerp(B[q][0],T[q][0],.7), .45, lerp(B[q][1],T[q][1],.7)]; b.quad([B[i][0],-.4,B[i][1]], [B[j][0],-.4,B[j][1]], m(j), m(i), k); b.quad(m(i), m(j), [T[j][0],y(j),T[j][1]], [T[i][0],y(i),T[i][1]], k2); } for (let i = 1; i < n-1; i++) b.tri([T[0][0],.55,T[0][1]], [T[i][0]*.96,.55,T[i][1]*.96], [T[i+1][0]*.96,.55,T[i+1][1]*.96], new THREE.Color('#c79a63'));
      if (kind === 2) { b.cyl(0, .5, L*.05, .09, .05, L*1.25, 6, '#f4f4f0'); b.box(0, 1.7, -L*.18, .12, .22, L*.45, 0, '#1f4e79'); b.box(0, .55, -L*.02, w*.9, .55, L*.3, 0, '#fff'); } else if (kind === 1) { b.box(0, .55, -L*.18, w*1.1, 1.9, L*.24, 0, '#fff'); b.box(0, 1.7, -L*.18, w*1.13, .45, L*.245, 0, GL); b.box(0, 2.4, -L*.18, w*1.3, .12, L*.3, 0, k); b.cyl(0, .5, L*.12, .08, .06, 4.5, 5, '#c79a63'); } else for (const z of [-.25, .1]) b.box(0, .55, L*z, w*1.5, .1, .35, 0, '#f0dfc6'); return b; };
    const C = W.COAST, inP = p => p[0] > -85 && p[0] < 235 && p[1] > -150 && p[1] < 180, L_ = []; for (let i = 1; i < C.length; i++) if (inP(C[i-1]) && inP(C[i])) L_.push([C[i-1], C[i], 0]); for (const p of W.PIERS) for (let i = 1; i < p.length; i++) if (inP(p[i-1]) && inP(p[i])) L_.push([p[i-1], p[i], 1], [p[i], p[i-1], 1]);
    let q = 0; for (const [a, b, pier] of L_) { const l = hypot(b[0]-a[0], b[1]-a[1]), dx = (b[0]-a[0])/l, dz = (b[1]-a[1])/l; for (let s = 4; s < l-3; s += 5.4) { if ((q++*7)%10 > 7) continue; const kind = pier ? (q%4 ? 2 : 1) : (q%3 ? 0 : 1), L = kind ? 9 : 5.5, o = L/2+(pier ? 2.2 : 1), bx = a[0]+dx*s+dz*o, bz = a[1]+dz*s-dx*o; if ([-1, 0, 1].some(t => W.inLand(bx+dz*t*L*.5, bz-dx*t*L*.5)) || boats.some(e => hypot(e.m.position.x-bx, e.m.position.z-bz) < 4.2)) continue; const m = mesh(hull(L, kind ? 1.5 : 1.05, ['#1f5fa8','#c8372d','#f5f3ec','#2f8f6b','#f0b429'][q%5], ['#fff','#fff','#1f5fa8','#fff','#23404d'][q%5], kind)); m.position.set(a[0]+dx*s+dz*o, -1.3, a[1]+dz*s-dx*o); m.rotation.y = atan2(dz, -dx); S.add(m); boats.push({ m, ph: q }); } }
    let n = 0; for (let z = -84; z < -58; z += 6.5) for (let x = 172; x < 216; x += 9) { const L = n%3 ? 5.5 : 7.5, w = L > 6 ? 1.35 : 1.05; if (n > 13 || !W.inPoly(x, z, W.LOWP) || W.H(x, z) > 0 || !W.free(x, z, 3.4) || W.lineD(x, z, W.COAST) < 5 || W.lineD(x, z, [[186,-98],[180,-90],[177,-86],[166,-76],[166,-66]]) < 5.5 || hypot(x-196, z+58) < 4) continue; const m = mesh(hull(L, w, ['#1f5fa8','#f5f3ec','#c8372d','#f5f3ec'][n%4], ['#fff','#1f5fa8','#fff','#2f8f6b'][n%4], n%3 ? 0 : 2)); m.position.set(x, .78, z); m.rotation.y = .5+n%2*.12; S.add(m); const b = new Batch(); for (const o of [-L*.25, L*.2]) for (const e of [-.55, .55]) b.box(e, -.78, o, .1, .8, .1, 0, '#7a5a3c'); for (const o of [-L*.25, L*.2]) b.box(0, -.45, o, 1.6, .1, .14, 0, '#7a5a3c'); m.add(mesh(b)); W.circ(x, z, 1.5); W.circ(x+sin(.5)*L*.3, z+cos(.5)*L*.3, 1.1); W.circ(x-sin(.5)*L*.3, z-cos(.5)*L*.3, 1.1); n++; }
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#153a63'; g.fillRect(0, 0, 1024, 160); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 140); g.fillStyle = '#fff'; g.font = '700 92px Figtree,Arial,sans-serif'; g.textAlign = 'center'; g.fillText('LEGA NAVALE', 512, 112); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const h = W.houses[342], m = new THREE.Mesh(new THREE.BoxGeometry(8, 1.25, .15), new THREE.MeshLambertMaterial({ map: t })); m.position.set(217.6, h.h+1.3, -77.2); m.rotation.y = atan2(-.57, .82); S.add(m); }
    for (let i = 0; i < 5; i++) { const b = hull(11, 1.8, '#fff', '#1f4e79', 2), k = new THREE.Color(['#fff','#ffe3c2','#fff','#ff7a59','#fff'][i]); b.tri([0,2,.4],[0,14,.5],[0,2.1,-5], k); b.tri([0,1.4,5.2],[0,12,.6],[.6,1.8,.8], k); const m = mesh(b, false); S.add(m); boats.push({ m, ph: i, sail: [120+i*110-220, -680-i*60, 1.4+i*.3] }); } }
  const gulls = []; for (let i = 0; i < 12; i++) { const g = new THREE.Group(), k = new THREE.Color('#fafafa'); const w = [1,-1].map(s => { const b = new Batch(); b.tri([0,0,.3],[0,0,-.3],[s*1.1,.05,-.15], k); const m = mesh(b, false); g.add(m); return m; }); const b = new Batch(); b.box(0, -.08, 0, .16, .16, .8, 0, '#eee'); g.add(mesh(b, false)); S.add(g); gulls.push({ g, w, a: i*1.7, r: 18+i*5, cx: [80,-120,190][i%3], cz: [50,-310,-140][i%3], y: 16+i*2.2 }); }

  // --- stato, comandi ---
  const st = { eur: 0, n: 0, seen: [], ...(saved.st || {}) }; let pos = saved.me || start0(), on = null, y = W.H(pos.x, pos.z), vy = 0, walk = 0, playing = false, paused = false, sinking = 0, safe = start0();
  let yaw = pos.h, pitch = .24, look = 0, shake = 0, job = null, zone = null;
  const keys = {}, joy = { x: 0, y: 0 }; let brakeB = false;
  const best = (() => { try { return JSON.parse(localStorage.trani3d || '{}'); } catch (e) { return {}; } })();
  if (!saved.st && best.seen) { st.eur = +best.eur || 0; st.n = +best.n || 0; st.seen = best.seen.filter(i => W.PLACES.some(p => p.id === i)); }
  const save = () => { try { localStorage.trani3d = JSON.stringify(st); } catch (e) {} };
  let msgT = 0, zoneT = 0; const msg = (t, s = 2.4) => { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = s; };
  const me2 = () => on || pos;
  // audio
  let AC, eng, engG, master, muted = false;
  const audio = () => { if (AC) return; try { AC = new (window.AudioContext || webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); eng = AC.createOscillator(); eng.type = 'sawtooth'; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; engG = AC.createGain(); engG.gain.value = 0; eng.connect(f).connect(engG).connect(master); eng.start();
    const n = AC.createBuffer(1, AC.sampleRate*4, AC.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l*.98+(random()*2-1)*.02; d[i] = l*5; } const s = AC.createBufferSource(); s.buffer = n; s.loop = true; const g = AC.createGain(); g.gain.value = .12; const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = .12; og.gain.value = .07; o.connect(og).connect(g.gain); o.start(); s.connect(g).connect(master); s.start(); } catch (e) { AC = null; } };
  const beep = (f, d, ty = 'square', v = .12, w = 0) => { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime+w; o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t+d); o.connect(g).connect(master); o.start(t); o.stop(t+d); };
  const horn = () => { const b = on ? on.type === 'auto' ? 1 : 1.5 : 0; if (b) { beep(370*b, .4); beep(466*b, .4); for (const p of peds) if (hypot(p.x-on.x, p.z-on.z) < 13) scare(p, on); } else beep(900, .25, 'sine', .2); };
  const nearCar = () => { let b = null, d = 3.6; for (const c of cars) { const q = hypot(c.x-pos.x, c.z-pos.z); if (q < d) { d = q; b = c; } } return b; };
  function use() {
    if (!playing || paused || sinking) return;
    if (on) { if (hypot(on.vx, on.vz) > 6) return msg('Rallenta per scendere', 1.2); const c = on; for (const s of [1, -1]) { const o = { x: c.x+cos(c.h)*1.7*s, z: c.z-sin(c.h)*1.7*s }; if (W.free(o.x, o.z, .35) || s < 0) { W.resolve(o, .35); if (!W.inLand(o.x, o.z)) { o.x = c.x-sin(c.h)*3; o.z = c.z-cos(c.h)*3; } pos = { x: o.x, z: o.z, h: c.h }; break; } } c.vx = c.vz = 0; on = null; B.vx = B.vz = B.v = 0; B.held = true; }
    else { const c = nearCar(); if (c) { on = c; yaw = c.h; look = 0; beep(120, .15, 'triangle', .3); } }
  }
  const KM = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'b', ShiftLeft: 's', ShiftRight: 's' };
  addEventListener('keydown', e => { if (!playing) return; if (!$('mark').hidden) { if (e.code === 'Escape') markOpen(false); return; } if (e.code === 'KeyM' && !paused) { e.preventDefault(); return markOpen(true); } const k = KM[e.code]; if (k) { keys[k] = 1; if (!paused) e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyE' || e.code === 'KeyF') use(); if (e.code === 'KeyH' && !paused) horn(); if (e.code === 'KeyN') tod = (tod+3)%24; if (e.code === 'Escape' || e.code === 'KeyP') pause(!paused); });
  addEventListener('keyup', e => { const k = KM[e.code]; if (k) keys[k] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  let drag = null, dragT = 9; $('c').addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { $('c').setPointerCapture(e.pointerId); } catch (_) {} });
  $('c').addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX-drag.x, dy = e.clientY-drag.y; drag.x = e.clientX; drag.y = e.clientY; if (on) look = clamp(look-dx*.006, -PI, PI); else yaw -= dx*.006; pitch = clamp(pitch+dy*.004, -.12, 1.1); dragT = 0; });
  for (const t of ['pointerup','pointercancel']) $('c').addEventListener(t, e => { if (drag && drag.id === e.pointerId) drag = null; });
  { const P = $('pad'); let id = null; const mv = e => { if (e.pointerId !== id) return; const r = P.getBoundingClientRect(); let x = (e.clientX-r.left-r.width/2)/50, z = (e.clientY-r.top-r.height/2)/50; const l = max(1, hypot(x, z)); x /= l; z /= l; joy.x = x; joy.y = -z; $('nub').style.transform = `translate(${x*42}px,${z*42}px)`; }, up = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; $('nub').style.transform = ''; };
    P.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { P.setPointerCapture(id); } catch (_) {} mv(e); }); P.addEventListener('pointermove', mv); P.addEventListener('pointerup', up); P.addEventListener('pointercancel', up);
    $('bUse').addEventListener('pointerdown', use); $('bHorn').addEventListener('pointerdown', () => !paused && horn()); const B = $('bBrake'); B.addEventListener('pointerdown', () => brakeB = true); for (const t of ['pointerup','pointercancel','pointerleave']) B.addEventListener(t, () => brakeB = false); addEventListener('contextmenu', e => e.preventDefault()); }
  function pause(p) { if (!playing || !$('mark').hidden) return; paused = p; $('menu').hidden = !p; if (AC) p || muted ? AC.suspend() : AC.resume(); $('mSeen').textContent = 'Da scoprire: '+(W.PLACES.filter(q => !st.seen.includes(q.id)).map(q => q.n).join(', ') || 'niente, li hai visti tutti'); if (p) $('mGo').focus(); }
  $('mKeys').textContent = touch ? 'Trascina sullo schermo per girare la visuale.' : 'WASD o frecce per muoverti, Maiusc per correre, Spazio per saltare (alla guida è il freno a mano), E per salire e scendere, H per il clacson, M per segnare una modifica, N per cambiare ora. Trascina col mouse per girare la visuale.';
  $('menuB').onclick = () => pause(true); $('mGo').onclick = () => pause(false); $('mSnd').onclick = () => { muted = !muted; $('mSnd').textContent = 'Audio: '+(muted ? 'spento' : 'acceso'); }; $('mTime').onclick = () => { tod = (tod+3)%24; light(me2().x, me2().z); R.render(S, cam); }; 
  $('mHome').onclick = () => { if (on) { on.vx = on.vz = 0; on = null; } pos = start0(); yaw = pos.h; y = vy = 0; const c = cars[0]; Object.assign(c, { x: HOME0[0], z: HOME0[1], h: HOME0[2], y: 0, vx: 0, vz: 0, vy: 0 }); pause(false); };
  document.addEventListener('visibilitychange', () => document.hidden && !paused && pause(true));

  // --- Segna: punti da modificare, con nota, da copiare e incollare a Claude ---
  let pins = [], mk = { x: 0, z: 0, s: 3, b: -1 }; try { const p = JSON.parse(localStorage.trani3dNote || '[]'); if (Array.isArray(p)) pins = p.filter(q => q && isFinite(q.x) && isFinite(q.z) && typeof q.t === 'string'); } catch (e) {}
  const keep = () => { try { localStorage.trani3dNote = JSON.stringify(pins); } catch (e) {} };
  const bAt = (x, z) => W.houses.findIndex(h => !'rb'.includes(h.t) && W.inPoly(x, z, h.P)), where = p => { const h = W.houses[p.b], v = W.street(p.x, p.z) || (() => { let n = '', m = 45; for (const r of W.ROADS) if (r.n) { const d = W.lineD(p.x, p.z, r.p); if (d < m) { m = d; n = r.n; } } return n; })(); return [h && h.n, v && (h ? 'presso ' : '')+v].filter(Boolean).join(', ') || 'punto sulla mappa'; };
  const mc = $('mkMap'), mx = mc.getContext('2d');
  function mkDraw() { const w = mc.width = mc.clientWidth*2, h = mc.height = mc.clientHeight*2, s = mk.s*2; mx.fillStyle = '#2b8c9e'; mx.fillRect(0, 0, w, h); mx.translate(w/2, h/2); mx.scale(s, s); mx.translate(-mk.cx, -mk.cz); mx.drawImage(world.mini, W.X0, W.Z0);
    const poly = P => { mx.beginPath(); P.forEach((p, i) => i ? mx.lineTo(...p) : mx.moveTo(...p)); mx.closePath(); }; if (mk.s > 1.6) { mx.lineWidth = .5; mx.strokeStyle = '#7d6146'; for (const h of W.houses) if (abs(h.c[0]-mk.cx) < 180 && abs(h.c[1]-mk.cz) < 180 && !'rb'.includes(h.t)) { poly(h.P); mx.stroke(); } }
    if (mk.b >= 0) { poly(W.houses[mk.b].P); mx.fillStyle = '#ff553399'; mx.fill(); mx.strokeStyle = '#ff5533'; mx.lineWidth = 2.5/mk.s; mx.stroke(); }
    if (mk.s > 1.6) { const seen = new Set(); mx.font = `700 ${11/mk.s}px Figtree,system-ui,sans-serif`; mx.textAlign = 'center'; mx.lineWidth = 3/mk.s; mx.strokeStyle = '#fbeeda'; mx.fillStyle = '#17333b'; for (const r of W.ROADS) { if (!r.n || seen.has(r.n)) continue; const p = r.p[r.p.length >> 1]; if (abs(p[0]-mk.cx)*mk.s > mc.clientWidth/2 || abs(p[1]-mk.cz)*mk.s > mc.clientHeight/2) continue; seen.add(r.n); mx.strokeText(r.n, p[0], p[1]); mx.fillText(r.n, p[0], p[1]); } }
    const dot = (x, z, k, t) => { mx.beginPath(); mx.arc(x, z, 9/mk.s, 0, 7); mx.fillStyle = k; mx.fill(); mx.lineWidth = 2/mk.s; mx.strokeStyle = '#fff'; mx.stroke(); if (t) { mx.fillStyle = '#fff'; mx.font = `700 ${11/mk.s}px system-ui`; mx.textAlign = 'center'; mx.fillText(t, x, z+4/mk.s); } };
    pins.forEach((p, i) => dot(p.x, p.z, '#17333b', i+1)); const m = me2(); mx.save(); mx.translate(m.x, m.z); mx.rotate(PI-m.h); mx.scale(1/mk.s, 1/mk.s); mx.fillStyle = '#1f7ae0'; mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(0, -11); mx.lineTo(8, 8); mx.lineTo(0, 4); mx.lineTo(-8, 8); mx.closePath(); mx.fill(); mx.stroke(); mx.restore(); dot(mk.x, mk.z, '#ff5533'); $('mkWhere').textContent = where(mk); }
  const mkSet = (x, z) => { mk.x = clamp(x, W.X0, W.X1); mk.z = clamp(z, W.Z0, W.Z1); mk.b = bAt(mk.x, mk.z); };
  const listText = () => 'Modifiche da fare a Trani 3D:\n'+pins.map((p, i) => `${i+1}. ${where(p)} [x ${Math.round(p.x)}, z ${Math.round(p.z)}${p.b >= 0 ? ', edificio '+p.b : ''}]: ${p.t}`).join('\n');
  function mkList() { const L = $('mkList'); L.textContent = ''; pins.forEach((p, i) => { const li = document.createElement('li'), t = document.createElement('span'), b = document.createElement('button'); t.textContent = `${where(p)}: ${p.t}`; b.textContent = 'Elimina'; b.setAttribute('aria-label', 'Elimina nota '+(i+1)); b.onclick = () => { pins.splice(i, 1); keep(); mkList(); mkDraw(); }; li.append(t, b); L.append(li); }); $('mkCopy').hidden = !pins.length; $('mkCopy').textContent = `Copia ${pins.length === 1 ? 'la nota' : 'le '+pins.length+' note'}`; $('mkOut').hidden = true; }
  function markOpen(v) { if (!playing || sinking > 0) return; if (v) { for (const k in keys) keys[k] = 0; const m = me2(), a = yaw; let d = 6; for (let q = 2; q < 60; q += .5) if (W.inBuilding(m.x+sin(a)*q, m.z+cos(a)*q)) { d = q+1; break; } mkSet(m.x+sin(a)*d, m.z+cos(a)*d); mk.cx = mk.x; mk.cz = mk.z; $('menu').hidden = true; }
    paused = v; $('mark').hidden = !v; if (AC) v || muted ? AC.suspend() : AC.resume(); if (v) { mkList(); mkDraw(); } }
  { let d = null; mc.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, cx: mk.cx, cz: mk.cz, mv: 0 }; try { mc.setPointerCapture(e.pointerId); } catch (_) {} }); mc.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX-d.x, dy = e.clientY-d.y; if (hypot(dx, dy) > 6) d.mv = 1; if (d.mv) { mk.cx = clamp(d.cx-dx/mk.s, W.X0, W.X1); mk.cz = clamp(d.cz-dy/mk.s, W.Z0, W.Z1); mkDraw(); } });
    mc.addEventListener('pointerup', e => { if (d && !d.mv) { const r = mc.getBoundingClientRect(); mkSet(mk.cx+(e.clientX-r.left-r.width/2)/mk.s, mk.cz+(e.clientY-r.top-r.height/2)/mk.s); mkDraw(); } d = null; }); mc.addEventListener('pointercancel', () => d = null);
    const zoom = f => { mk.s = clamp(mk.s*f, .5, 9); mkDraw(); }; $('mkIn').onclick = () => zoom(1.5); $('mkOutZ').onclick = () => zoom(1/1.5); mc.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1/1.2); }, { passive: false }); addEventListener('resize', () => $('mark').hidden || mkDraw());
    $('mkForm').addEventListener('submit', e => { e.preventDefault(); const t = $('mkText').value.trim(); if (!t) return $('mkText').focus(); pins.push({ x: Math.round(mk.x*10)/10, z: Math.round(mk.z*10)/10, b: mk.b, t }); $('mkText').value = ''; keep(); mkList(); mkDraw(); });
    $('mkCopy').onclick = async () => { const t = listText(); try { await navigator.clipboard.writeText(t); $('mkCopy').textContent = 'Copiato, incollalo a Claude'; } catch (e) { const o = $('mkOut'); o.hidden = false; o.value = t; o.focus(); o.select(); } }; $('mkX').onclick = () => markOpen(false); $('markB').onclick = () => markOpen(true); }

  // --- consegne ---
  const beam = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#ff5533', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false, fog: false }); const a = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 26, 24, 1, true), m); a.position.y = 13; const r = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.6, 32).rotateX(-PI/2), new THREE.MeshBasicMaterial({ color: '#ff5533' })); r.position.y = .1; const c = new THREE.Mesh(new THREE.ConeGeometry(1, 2, 4).rotateX(PI), new THREE.MeshBasicMaterial({ color: '#ff5533' })); c.position.y = 5; beam.add(a, r, c); beam.c = c; S.add(beam); }
  const setJob = (drop) => { if (!drop) job = { k: 'pick', p: W.PICK }; else { let p; const m = me2(); do p = W.DROPS[floor(random()*W.DROPS.length)]; while (hypot(p.x-m.x, p.z-m.z) < 60); const d = hypot(p.x-m.x, p.z-m.z), T = Math.round(26+d*.2); job = { k: 'drop', p, t: T, T, pay: Math.round((8+d/14)/1)*1 }; } beam.position.set(job.p.x, W.H(job.p.x, job.p.z), job.p.z); };
  setJob(false);
  const hud = () => { $('eur').textContent = '€ '+st.eur; $('seen').textContent = `Luoghi ${st.seen.length}/${W.PLACES.length}`; };
  let sayP = null, sayT = 0; const LINES = ['Ehi!','Piano!','Guarda avanti!','Ma sei matto?','Oh, oh, oh!','Attento!'];
  const say = p => { if (sayT <= 0) { sayP = p; sayT = 1.5; $('say').textContent = W.pick(LINES); } };
  const scare = (p, c) => { if (p.dodge > 0 || p.down > 0) return; const dx = p.x-c.x, dz = p.z-c.z, s = (dx*cos(c.h)-dz*sin(c.h)) > 0 ? 1 : -1; p.dx = cos(c.h)*s; p.dz = -sin(c.h)*s; p.dodge = 1; p.wait = 0; say(p); };
  const knock = (p, c, v) => { const dx = p.x-c.x, dz = p.z-c.z, d = hypot(dx, dz) || 1, k = min(9, v*.62); p.vx = c.vx/v*k*.8+dx/d*k*.45; p.vz = c.vz/v*k*.8+dz/d*k*.45; p.vy = min(3.6, .8+v*.17); p.y = .01; p.down = 2.6+random(); p.dodge = 0; p.t = null; const a = atan2(p.vx, p.vz); p.dir = cos(a-p.h) > 0 ? 1 : -1; p.h = p.dir > 0 ? a : a+PI; c.vx *= .82; c.vz *= .82; shake = min(.35, v*.025); beep(75, .16, 'triangle', .35); say(p); };

  // --- simulazione ---
  const V = new THREE.Vector3();
  function drive(c, dt, gas, steer, hand) {
    const T = c.T, fx = sin(c.h), fz = cos(c.h); let vf = c.vx*fx+c.vz*fz, vs = c.vx*fz-c.vz*fx;
    if (gas > 0) vf += (vf < 0 ? 22 : T.acc*(1-max(0, vf)/T.max))*gas*dt; else if (gas < 0) vf += (vf > .5 ? 20 : vf > -7 ? 6 : 0)*gas*dt; else vf -= clamp(vf, -1, 1)*min(abs(vf)/dt, 2.2)*dt;
    vf *= 1-.06*dt; if (hand) vf -= Math.sign(vf)*min(abs(vf), 9*dt);
    c.st = lerp(c.st, steer, 1-Math.exp(-9*dt)); c.h += c.st*T.turn*clamp(vf/8, -1, 1)*(1-.45*clamp(abs(vf)/T.max, 0, 1))*(hand ? 1.35 : 1)*dt;
    vs *= Math.exp(-(hand ? 1.6 : T.grip)*dt); const gx = sin(c.h), gz = cos(c.h); vf = clamp(vf, -8, T.max); c.vx = gx*vf+gz*vs; c.vz = gz*vf-gx*vs;
    c.w += vf*dt; c.roll = lerp(c.roll, c.st*clamp(vf/14, -1, 1), 1-Math.exp(-7*dt));
    const sub = max(1, Math.ceil(hypot(c.vx, c.vz)*dt/.5));
    for (let i = 0; i < sub; i++) { c.x += c.vx*dt/sub; c.z += c.vz*dt/sub; if (c.y > -.3) for (const o of [1,-1]) { const p = { x: c.x+sin(c.h)*T.ax*o, z: c.z+cos(c.h)*T.ax*o }, a = p.x, b = p.z, n = W.resolve(p, T.r, c.y); if (n) { c.x += p.x-a; c.z += p.z-b; const d = c.vx*n[0]+c.vz*n[1]; if (d < 0) { c.vx -= n[0]*d*1.25; c.vz -= n[1]*d*1.25; if (d < -5) { shake = min(.5, -d*.03); beep(70, .18, 'sawtooth', .3); } } c.h += (o*(n[0]*cos(c.h)-n[1]*sin(c.h)))*min(.04, abs(d)*.006); } } }
    for (const o of [...traffic, ...cars]) if (o !== c) { const dx = c.x-o.x, dz = c.z-o.z, d = hypot(dx, dz), m = T.r+1.25; if (d < m && d > .01) { const nx = dx/d, nz = dz/d, q = c.vx*nx+c.vz*nz; { const e = min(m-d, .2); c.x += nx*e; c.z += nz*e; } if (q < 0) { c.vx -= nx*q*1.3; c.vz -= nz*q*1.3; if (q < -4) { shake = .25; beep(90, .15, 'sawtooth', .25); } } if (o.v) o.v *= .3; } }
  }
  const bound = o => { const x = clamp(o.x, W.X0+7, W.X1-7), z = clamp(o.z, W.Z0+7, W.Z1-7); if (x !== o.x || z !== o.z) { o.x = x; o.z = z; if (msgT <= 0) msg('Il prototipo finisce qui', 1.5); if (o.vx) { o.vx *= .8; o.vz *= .8; } } };
  // segue il terreno; oltre un gradino di 60 cm, o fuori dalla terraferma, cade
  let grounded = true; const B = { vx: 0, vz: 0, v: 0, ph: 0, lean: 0, bank: 0, look: 0, crouch: 0, dip: 0, air: 0, held: false };
  function fall(o, p, dt) { const land = W.inLand(p.x, p.z), g = W.groundAt(p.x, p.z, o.y); if (land && o.vy <= 0 && o.y <= g+(grounded || on ? .6 : .03) && o.y > g-2.2) { if (o.vy < -7) { shake = .4; beep(70, .2, 'sawtooth', .3); } o.y = g; o.vy = 0; grounded = true; } else { o.vy -= 16*dt; o.y += o.vy*dt; grounded = false; if (land && o.y < g && o.y > g-2.2) { o.y = g; o.vy = 0; } } }
  function step(dt) {
    const ix = clamp((keys.r||0)-(keys.l||0)+joy.x, -1, 1), iy = clamp((keys.u||0)-(keys.d||0)+joy.y, -1, 1), hand = keys.b || brakeB;
    dragT += dt; let spd = 0;
    if (sinking > 0) { sinking -= dt; if (sinking <= 0) { $('wet').style.opacity = 0; y = vy = 0; const o = me2(); Object.assign(o, { x: safe.x, z: safe.z, h: safe.h, y: 0, vx: 0, vz: 0, vy: 0 }); y = o.y = W.H(o.x, o.z); B.vx = B.vz = B.air = 0; grounded = true; yaw = safe.h; msg('Ripescato!'); } return 0; }
    if (on) {
      const c = on, up = !W.inLand(c.x, c.z) || c.y > W.groundAt(c.x, c.z, c.y)+.6; if (!up) drive(c, dt, abs(iy) > .12 ? iy : 0, -ix*(touch ? .9 : 1), hand); else { c.x += c.vx*dt; c.z += c.vz*dt; if (c.y > -.3) W.resolve(c, c.T.r, c.y); }
      fall(c, c, dt); y = c.y; bound(c); spd = hypot(c.vx, c.vz); pos.x = c.x; pos.z = c.z; pos.h = c.h;
      if (dragT > 1.2 && spd > 3) look *= Math.exp(-2.5*dt); yaw += wrap(c.h+look-yaw)*(1-Math.exp(-5*dt));
    } else {
      const l = min(1, hypot(ix, iy)), a = yaw+atan2(-ix, iy), tv = l > .12 ? (keys.s || (touch && l > .92) ? 6.2 : 2.9)*l : 0, ac = (grounded ? tv ? 13 : 17 : 3)*dt, ex = sin(a)*tv-B.vx, ez = cos(a)*tv-B.vz, q = hypot(ex, ez), px = pos.x, pz = pos.z, v0 = hypot(B.vx, B.vz);
      if (q > .001) { const k = min(1, ac/q); B.vx += ex*k; B.vz += ez*k; } const v = hypot(B.vx, B.vz); let tr = 0;
      if (tv) { tr = wrap(a-pos.h); pos.h += clamp(tr*(1-Math.exp(-10*dt)), -9*dt, 9*dt); if (dragT > .8 && iy > -.3) yaw += wrap(a-yaw)*min(1, .9*dt); }
      B.lean = lerp(B.lean, clamp((v-v0)/max(dt, .001)*.018, -.16, .2), 1-Math.exp(-7*dt)); B.bank = lerp(B.bank, clamp(tr, -1, 1)*v*.035, 1-Math.exp(-7*dt)); B.look = lerp(B.look, tv ? clamp(tr*.8, -.8, .8) : clamp(wrap(yaw-pos.h), -1.9, 1.9)*.4, 1-Math.exp(-5*dt));
      if (hand && !B.held && grounded) { vy = 4.7; grounded = false; B.crouch = .02; } B.held = hand; pos.x += B.vx*dt; pos.z += B.vz*dt;
      if (y > -.3) { W.resolve(pos, .35, y); for (const c of [...cars, ...traffic]) { const dx = pos.x-c.x, dz = pos.z-c.z, lz = clamp(dx*sin(c.h)+dz*cos(c.h), -1.4, 1.4), ex = dx-sin(c.h)*lz, ez = dz-cos(c.h)*lz, d = hypot(ex, ez); if (d < 1.15 && d > .01) { const e = min(1.15-d, .2); pos.x += ex/d*e; pos.z += ez/d*e; } } } bound(pos);
      { const rx = (pos.x-px)/dt, rz = (pos.z-pz)/dt, rv = hypot(rx, rz); if (rv < hypot(B.vx, B.vz)*.92) { B.vx = rx; B.vz = rz; } spd = hypot(B.vx, B.vz); }
      { const o = { y, vy }, g0 = grounded, v1 = vy; fall(o, pos, dt); y = o.y; vy = o.vy; if (grounded && !g0) B.dip = min(.24, -v1*.035); } B.dip *= Math.exp(-7*dt); B.crouch = lerp(B.crouch, B.dip, 1-Math.exp(-22*dt)); B.air = lerp(B.air, grounded ? 0 : 1, 1-Math.exp(-(grounded ? 16 : 9)*dt));
      B.v = lerp(B.v, spd, 1-Math.exp(-14*dt)); B.ph += folk.rate(B.v)*dt*(1-B.air*.8);
    }
    const m = me2(); if (y < -2.4) { sinking = 1.3; $('wet').style.opacity = 1; msg('Splash!'); beep(180, .6, 'triangle', .4); } else if (grounded && W.lineD(m.x, m.z, W.COAST) > 5 && W.free(m.x, m.z, 1.3)) safe = { x: m.x, z: m.z, h: m.h };
    // consegne e luoghi
    if (job.t !== undefined) { const a = Math.ceil(job.t); job.t -= dt; if (job.t < 6 && Math.ceil(job.t) !== a) beep(700, .08, 'square', .06); if (job.t <= 0) { msg('Troppo tardi: pesce andato a male'); setJob(false); } }
    if (hypot(m.x-job.p.x, m.z-job.p.z) < 4.6 && spd < 9) { if (job.k === 'pick') { setJob(true); msg('Cassette caricate'); beep(520, .12); beep(780, .18, 'square', .12, .12); } else { const tip = Math.round(job.pay*.5*job.t/job.T); st.eur += job.pay+tip; st.n++; msg(`Consegnato! +${job.pay+tip} €`); [523,659,784].forEach((f, i) => beep(f, .16, 'square', .1, i*.1)); save(); hud(); setJob(false); } }
    let z = null; for (const p of W.PLACES) if (hypot(m.x-p.x, m.z-p.z) < p.r) { z = p; break; }
    if (z !== zone) { zone = z; if (z) { $('zone').textContent = z.n; $('zone').style.opacity = 1; zoneT = 3; if (!st.seen.includes(z.id)) { st.seen.push(z.id); st.eur += 10; save(); hud(); msg(st.seen.length === W.PLACES.length ? 'Hai visto tutta Trani!' : 'Luogo scoperto, +10 €'); beep(660, .15, 'sine', .2); beep(990, .3, 'sine', .2, .14); } } }
    return spd;
  }
  const base = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), v3 = new THREE.Vector3(), ps = {};
  const tilt = (c, y) => c.x < 138 || c.z > 166 || c.z < -240 ? 0 : -atan2(W.groundAt(c.x+sin(c.h)*1.3, c.z+cos(c.h)*1.3, y+.3)-W.groundAt(c.x-sin(c.h)*1.3, c.z-cos(c.h)*1.3, y+.3), 2.6)*(W.inLand(c.x, c.z) ? 1 : 0);
  // i passanti più vicini usano i modelli realistici, quelli lontani la versione leggera
  let nearT = 0; function pickNear(m, dt) { if (!AV || (nearT -= dt) > 0) return; nearT = .25; const L = []; for (const p of peds) { const d = hypot(p.x-m.x, p.z-m.z)-(p.av && p.hi ? 5 : 0); p.hi = false; if (d < AV.range) L.push([d, p]); } L.sort((a, b) => a[0]-b[0]); const n = {}; let k = 0; for (const [, p] of L) { if (k >= AV.max) break; const i = peds.indexOf(p); p.id = p.id || (p.f ? i%2 ? 'f001' : 'f005' : 'm009'); if ((n[p.id] = (n[p.id]||0)+1) > 6) continue; if (!p.av) p.av = AV.make(p.id, 1+i%8); p.hi = true; k++; } }
  const body = (i, R, s, p) => { if (p.hi) { folk.hide(i); AV.pose(p.av, R, s); } else { if (p.av) AV.off(p.av); folk.pose(i, R, s); } };
  // spinge una persona fuori dalla sagoma del mezzo; restituisce true se c'è contatto
  const bump = (p, c, r) => { const dx = p.x-c.x, dz = p.z-c.z, s = sin(c.h), k = cos(c.h), a = dx*s+dz*k, b = dx*k-dz*s, L = (c.T ? c.T.ax : 1.2)+.75, w = c.type === 'moto' ? .45 : .82, ca = clamp(a, -L, L), cb = clamp(b, -w, w), ea = a-ca, eb = b-cb, d = hypot(ea, eb); if (d >= r) return false; let na, nb, m; if (d > .001) { na = ea/d; nb = eb/d; m = r-d; } else { na = 0; nb = b < 0 ? -1 : 1; m = w-abs(b)+r; } m = min(m, .25); p.x += (na*s+nb*k)*m; p.z += (na*k-nb*s)*m; return true; };
  function life(dt, t) {
    const m = me2(), hot = playing ? m : { x: 1e5, z: 1e5 };
    for (const c of traffic) {
      // le auto lontane ricompaiono in una via vicina, fuori dalla vista immediata
      if (playing && hypot(c.x-m.x, c.z-m.z) > 330) for (let k = 0; k < 4; k++) { const P = loops[floor(random()*loops.length)], s = floor(random()*P.length), d = hypot(P[s][0]-m.x, P[s][1]-m.z); if (d > 150 && d < 290 && traffic.every(o => o === c || hypot(o.x-P[s][0], o.z-P[s][1]) > 14)) { c.P = P; c.s = s; c.x = P[s][0]; c.z = P[s][1]; break; } }
      const f = [sin(c.h), cos(c.h)]; let go = c.vm; for (const o of [hot, ...traffic, ...cars]) { if (o === c || !o) continue; const dx = o.x-c.x, dz = o.z-c.z, a = dx*f[0]+dz*f[1], s = abs(dx*f[1]-dz*f[0]); if (a > 0 && a < 9 && s < 1.7) { if (o.P && a < 9 && wrap(o.h-c.h) > 2.4) continue; go = min(go, max(0, (a-4.6)*1.5)); } } for (const p of peds) { const dx = p.x-c.x, dz = p.z-c.z, a = dx*f[0]+dz*f[1]; if (a > 0 && a < 7 && abs(dx*f[1]-dz*f[0]) < 1.4) go = min(go, max(0, (a-3.6)*1.5)); }
      c.stuck = go < .3 ? (c.stuck||0)+dt : 0; if (c.stuck > 7 && hypot(c.x-hot.x, c.z-hot.z) > 45) { c.s += 14; c.stuck = 0; } c.v += clamp(go-c.v, -16*dt, 4*dt); c.s += c.v*dt; const a = at(c.P, c.s), b = at(c.P, c.s+2.4); c.x = a[0]; c.z = a[1]; c.h = atan2(b[0]-a[0], b[1]-a[1]); { const g = W.H(c.x, c.z); c.g.position.set(c.x, g, c.z); c.g.rotation.set(tilt(c, g), c.h, 0); } }
    pickNear(playing ? m : cam.position, dt); const fast = on && hypot(on.vx, on.vz) > 3.5;
    peds.forEach((p, i) => {
      if (playing && hypot(p.x-m.x, p.z-m.z) > 130) for (let k = 0; k < 3; k++) { const a = random()*2*PI, d = 45+random()*70, x = m.x+cos(a)*d, z = m.z+sin(a)*d; if (W.free(x, z, 1) && W.roadNear(x, z)[0] < 5 && W.lineD(x, z, W.COAST) > 2) { p.x = x; p.z = z; p.H = [x, z, 14]; p.t = null; break; } }
      const cv = on ? hypot(on.vx, on.vz) : 0;
      if (fast && !p.down) { const dx = p.x-on.x, dz = p.z-on.z, a = (dx*on.vx+dz*on.vz)/cv; if (a > -1 && a < 3+cv*.6 && abs(dx*on.vz-dz*on.vx)/cv < 1.7) { p.seen = (p.seen||0)+dt; if (p.seen > p.react) scare(p, on); } else p.seen = 0; }
      const px = p.x, pz = p.z, gy = W.H(p.x, p.z); let tx = 0, tz = 0, acc = 7;
      if (p.down > 0) { p.down -= dt; if (p.y > 0 || p.vy > 0) { p.vy -= 13*dt; p.y = max(0, p.y+p.vy*dt); if (p.y === 0) { p.vy = p.vy < -2 ? -p.vy*.22 : 0; p.vx *= .7; p.vz *= .7; } acc = 0; } else acc = 5; p.fall = lerp(p.fall, p.down > .9 ? 1 : 0, 1-Math.exp(-(p.down > .9 ? 9 : 3.6)*dt)); if (p.down <= 0) { p.down = 0; p.wait = 1.2; } }
      else { p.fall *= Math.exp(-6*dt); p.y = 0;
        if (p.dodge > 0) { p.dodge -= dt; tx = p.dx*4.9; tz = p.dz*4.9; acc = 16; p.t = null; }
        else if (p.wait > 0) p.wait -= dt; else { if (!p.t) { const x = p.H[0]+(random()-.5)*2*p.H[2], z = p.H[1]+(random()-.5)*2*p.H[2]; if (W.free(x, z, .7) && W.lineD(x, z, W.COAST) > 2) { p.t = [x, z]; p.tt = 16; } } if (p.t) { const dx = p.t[0]-p.x, dz = p.t[1]-p.z, d = hypot(dx, dz) || 1; tx = dx/d*p.v; tz = dz/d*p.v; p.tt -= dt; if (d < .6 || p.tt < 0) { p.t = null; p.wait = 1+random()*6; } } }
        // si lasciano spazio tra loro e con te; chi si ferma vicino a un altro si gira e chiacchiera
        let mate = null; for (const o of peds) if (o !== p && abs(o.x-p.x) < 1.6 && abs(o.z-p.z) < 1.6) { const dx = p.x-o.x, dz = p.z-o.z, d = hypot(dx, dz) || .01; if (d < .95) { tx += dx/d*(.95-d)*2.2; tz += dz/d*(.95-d)*2.2; } if (tx*-dx+tz*-dz > 0 && d < 1.5) { tx += tz*.45; tz -= tx*.45; } if (!p.t && !o.t && !o.down && d < 1.6) mate = o; }
        if (playing && !on) { const dx = p.x-pos.x, dz = p.z-pos.z, d = hypot(dx, dz) || .01; if (d < 1.1 && abs(y-gy) < 1.5) { const f = (1.1-d)*3+hypot(B.vx, B.vz)*.35; tx += dx/d*f; tz += dz/d*f; acc = 11; } }
        const near = mate && hypot(p.vx, p.vz) < .3; p.talk = lerp(p.talk, near ? .5+.5*Math.sign(sin(t*.7+i*2)) : 0, 1-Math.exp(-3*dt)); if (near) p.h += wrap(atan2(mate.x-p.x, mate.z-p.z)-p.h)*min(1, 4*dt); }
      { const ex = tx-p.vx, ez = tz-p.vz, q = hypot(ex, ez); if (q > .001 && acc) { const k = min(1, acc*dt/q); p.vx += ex*k; p.vz += ez*k; } } p.x += p.vx*dt; p.z += p.vz*dt; let v = hypot(p.vx, p.vz);
      if (!p.down && v > .25) p.h += clamp(wrap(atan2(p.vx, p.vz)-p.h)*(1-Math.exp(-9*dt)), -8*dt, 8*dt);
      if (on && abs(on.y-gy) < 1.5) { const f = bump(p, on, .3); if (f && cv > 3.2 && !p.down) knock(p, on, cv); } if (abs(p.x-m.x) < 90 && abs(p.z-m.z) < 90) for (const c of cars) if (c !== on && abs(c.x-p.x) < 4 && abs(c.z-p.z) < 4) bump(p, c, .3);
      W.resolve(p, .35); if (!W.inLand(p.x, p.z)) { p.x = px; p.z = pz; p.t = null; p.vx *= -.3; p.vz *= -.3; if (!W.inLand(p.x, p.z)) { p.x = lerp(p.x, p.H[0], .05); p.z = lerp(p.z, p.H[1], .05); } }
      if (dt > 0 && !p.down) { const rv = hypot(p.x-px, p.z-pz)/dt; if (rv < v*.5) { p.vx *= .8; p.vz *= .8; if (p.t && !p.dodge) p.tt -= dt*4; } v = min(v, rv+.15); } p.gv = lerp(p.gv||0, p.down ? 0 : v, 1-Math.exp(-12*dt)); if (p.gv < .06) p.gv = 0; p.ph += folk.rate(p.gv)*dt;
      if (abs(p.x-m.x) > 260 || abs(p.z-m.z) > 260) { if (p.av) AV.off(p.av); return; } const fa = p.fall*PI/2*(p.dir||1);
      base.compose(V.set(p.x, W.H(p.x, p.z)+p.y+p.fall*.13, p.z), qt.setFromEuler(eu.set(fa, p.h, 0)), v3.setScalar(p.sc)); ps.v = p.gv; ps.ph = p.ph; ps.t = t; ps.air = 0; ps.sit = 0; ps.down = p.fall; ps.crouch = p.down && p.fall < .85 ? p.fall*.35 : 0; ps.lean = p.dodge > 0 ? .12 : 0; ps.bank = 0; ps.look = 0; ps.talk = p.talk; body(i, base, ps, p);
    });
    for (const b of boats) { b.m.position.y = -1.35+sin(t*1.1+b.ph)*.09; b.m.rotation.z = sin(t*.9+b.ph*2)*.04; if (b.sail) { b.m.position.x = (b.sail[0]+t*b.sail[2]+800)%1600-800; b.m.position.z = b.sail[1]; b.m.rotation.y = PI/2; } }
    for (const g of gulls) { const a = g.a+t*.32; g.g.position.set(g.cx+cos(a)*g.r, g.y+sin(t*.7+g.a)*2, g.cz+sin(a)*g.r); g.g.rotation.y = -a; const f = sin(t*7+g.a)*.45*(sin(t*.5+g.a) > -.2 ? 1 : .1); g.w[0].rotation.z = f; g.w[1].rotation.z = -f; }
  }
  function place(spd) {
    for (const c of cars) { c.g.position.set(c.x, c.y, c.z); const tl = clamp(tilt(c, c.y), -.45, .45); c.g.rotation.set(tl, c.h, 0); const moto = c.type === 'moto'; c.body.rotation.z = moto ? 0 : c.roll*.06; if (moto) c.g.rotation.set(tl, c.h, on === c ? -c.roll*.5 : .16, 'YXZ'); if (c.y < 0) c.g.rotation.x = -c.y*.3; for (const w of c.wh) { w.m.rotation.x = c.w/w.r; w.p.rotation.y = w.front ? c.st*.5 : 0; } }
    const moto = on && on.type === 'moto';
    if (on && !moto) { folk.hide(ME); AV && AV.off(hero); } else { Object.assign(ps, { v: B.v < .06 || on ? 0 : B.v, ph: B.ph, t: T, air: on ? 0 : B.air, sit: moto ? 1 : 0, down: 0, crouch: B.crouch, lean: moto ? 0 : B.lean, bank: moto ? 0 : B.bank, look: moto ? -on.st*.4 : B.look, talk: 0 });
      if (moto) { base.makeTranslation(0, .02, -.35); me.m.compose(V.set(on.x, on.y, on.z), qt.copy(on.g.quaternion), v3.setScalar(1)).multiply(base); } else me.m.compose(V.set(pos.x, y, pos.z), qt.setFromEuler(eu.set(0, pos.h, 0)), v3.setScalar(1.02)); if (hero) { folk.hide(ME); AV.pose(hero, me.m, ps); } else folk.pose(ME, me.m, ps); }
    folk.flush();
  }
  const look3 = new THREE.Vector3();
  function camera(dt, spd, snap) {
    const m = me2(), D = on ? on.T.cam+spd*.07 : 4.7+spd*.12, hy = (on ? 1.3 : 1.55)+max(y, -1), fx = sin(yaw), fz = cos(yaw), cp = cos(pitch), k = snap ? 1 : 1-Math.exp(-14*dt);
    look3.x = m.x; look3.z = m.z; look3.y = hy; let d = .6; for (; d < D; d += .35) { if (W.solidAt(m.x-fx*cp*(d+.35), hy+sin(pitch)*(d+.35)+.3, m.z-fz*cp*(d+.35))) break; } camera.d = snap ? d : d < camera.d ? lerp(camera.d, d, 1-Math.exp(-20*dt)) : lerp(camera.d, d, 1-Math.exp(-3*dt)); d = camera.d;
    V.set(m.x-fx*cp*d, max(.5, hy+sin(pitch)*d+.35), m.z-fz*cp*d); if (W.inLand(V.x, V.z)) V.y = max(V.y, W.groundAt(V.x, V.z, hy)+.5); shake *= Math.exp(-6*dt); if (shake > .01) { V.x += (random()-.5)*shake; V.y += (random()-.5)*shake; }
    cam.position.copy(V); cam.lookAt(look3.x+fx*2, look3.y+.25, look3.z+fz*2);
  } camera.d = 6;
  const mg = $('map').getContext('2d');
  function mini() {
    const m = me2(), s = on ? 1.15 : 1.7, a = yaw; mg.save(); mg.setTransform(1,0,0,1,0,0); mg.fillStyle = '#2b8c9e'; mg.fillRect(0,0,264,264); mg.translate(132, 150); mg.rotate(a+PI); mg.scale(s, s); mg.translate(-m.x, -m.z); mg.drawImage(world.mini, W.X0, W.Z0);
    for (const p of W.PLACES) { mg.fillStyle = st.seen.includes(p.id) ? '#fbeeda' : '#ffd23f'; mg.strokeStyle = '#17333b'; mg.lineWidth = 2/s; mg.beginPath(); mg.arc(p.x, p.z, 7/s, 0, 7); mg.fill(); mg.stroke(); }
    mg.fillStyle = '#d6127e'; for (const p of pins) { mg.beginPath(); mg.arc(p.x, p.z, 5/s, 0, 7); mg.fill(); }
    mg.fillStyle = '#17333b'; for (const c of cars) if (c !== on) { mg.beginPath(); mg.arc(c.x, c.z, 5/s, 0, 7); mg.fill(); }
    let dx = job.p.x-m.x, dz = job.p.z-m.z, d = hypot(dx, dz), L = 104/s; if (d > L) { dx *= L/d; dz *= L/d; } mg.fillStyle = '#ff5533'; mg.strokeStyle = '#fff'; mg.lineWidth = 3/s; mg.beginPath(); mg.arc(m.x+dx, m.z+dz, 11/s, 0, 7); mg.fill(); mg.stroke(); mg.restore();
    mg.save(); mg.translate(132, 150); mg.rotate(yaw-m.h); mg.fillStyle = '#fff'; mg.strokeStyle = '#17333b'; mg.lineWidth = 4; mg.beginPath(); mg.moveTo(0,-16); mg.lineTo(11,12); mg.lineTo(0,6); mg.lineTo(-11,12); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
  }
  let frozen = false, last = 0, T = 0, acc = 0, hudT = 0, slow = 0, fr = 0, frT = 0, hintT = 0, viaT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = min(.25, (now-last)/1000 || .016); last = now; if (paused || frozen) return; tick(min(raw, .05));
    // se il dispositivo fatica, cala la risoluzione e poi le ombre
    fr++; frT += raw; if (frT > 2.5) { const f = fr/frT; fr = frT = 0; if (f < 27 && !document.hidden) { if (ratio > .9) { ratio = max(.85, ratio*.75); R.setPixelRatio(ratio); size(); } else if (sun.castShadow && ++slow > 1) sun.castShadow = false; } }
  }
  function tick(dt) {
    T += dt; U.t.value = T; let spd = 0; if (playing) { tod = (tod+dt/40)%24; spd = step(dt); for (const c of cars) if (c !== on) { c.vx = c.vz = 0; c.st = 0; } }
    life(dt, T); place(spd); const m = me2();
    if (playing) camera(dt, spd); else { const a = T*.05-.5; cam.position.set(30+sin(a)*45, 30, -395+cos(a)*30); cam.lookAt(-125, 16, -290); }
    light(playing ? m.x : -100, playing ? m.z : -290); world.detail(cam.position.x, cam.position.z); sky.position.copy(cam.position);
    headL.intensity = on && night > .1 ? 260*night : 0; if (on) { const f = [sin(on.h), cos(on.h)]; headL.position.set(on.x+f[0]*1.9, .9+on.y, on.z+f[1]*1.9); headL.target.position.set(on.x+f[0]*16, on.y, on.z+f[1]*16); }
    beam.visible = playing; beam.c.position.y = 5+sin(T*3)*.5; beam.c.rotation.y = T*2; world.foam.material.opacity = .85+sin(T*1.3)*.15;
    if (AC && !muted) { const v = on ? 1 : 0; eng.frequency.setTargetAtTime(on ? (on.type === 'auto' ? 48 : 70)+((spd*7)%70)+spd*3 : 40, AC.currentTime, .06); engG.gain.setTargetAtTime(v*(.07+min(.08, spd*.004)), AC.currentTime, .1); }
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0; if (zoneT > 0 && (zoneT -= dt) <= 0) $('zone').style.opacity = 0;
    if (sayT > 0) { sayT -= dt; V.set(sayP.x, 2.5+W.H(sayP.x, sayP.z), sayP.z).project(cam); const ok = V.z < 1 && sayT > 0; $('say').hidden = !ok; if (ok) $('say').style.transform = `translate(${(V.x+1)/2*innerWidth}px,${(1-V.y)/2*innerHeight}px) translate(-50%,-100%)`; }
    if (playing && (hudT += dt) > .1) { hudT = 0; hintT += .1; mini(); if (hudT === 0 && (viaT = (viaT+1)%4) === 0) $('via').textContent = W.street(m.x, m.z); const d = Math.round(hypot(m.x-job.p.x, m.z-job.p.z)); $('spd').innerHTML = on ? `${Math.round(spd*3.6)} <small>km/h</small>` : '';
      const o = $('obj'), tx = job.k === 'pick' ? `Ritira le cassette: ${job.p.n}, ${d} m` : `Porta il pesce: ${job.p.n}, ${d} m`; o.innerHTML = job.t !== undefined ? `<b class="${job.t < 10 ? 'low' : ''}">${floor(max(0,job.t)/60)}:${String(floor(max(0,job.t)%60)).padStart(2,'0')}</b><span></span>` : '<span></span>'; o.lastChild.textContent = tx;
      const c = !on && nearCar(), h = c ? touch ? '' : `E per salire: ${c.T.n}` : hintT < 9 ? touch ? 'Muoviti con la leva, trascina per guardarti intorno' : 'WASD per muoverti, trascina il mouse per guardarti intorno' : ''; $('hint').textContent = h; $('hint').hidden = !h; $('bUse').textContent = on ? 'Scendi' : 'Sali'; $('bUse').style.opacity = on || c ? 1 : .45; $('bHorn').style.visibility = on ? '' : 'hidden'; $('bBrake').textContent = on ? 'Freno' : 'Salta'; }
    R.render(S, cam);
  }
  const go = () => { playing = true; $('start').hidden = true; $('hud').hidden = false; hud(); camera(0, 0, true); };
  $('go').disabled = false; $('go').textContent = 'Inizia a giocare'; $('go').onclick = () => { audio(); go(); $('go').blur(); };
  if (saved.draft) $('mkText').value = saved.draft;
  if (saved.playing) { if (saved.on >= 0) on = cars[saved.on]; if (saved.yaw !== undefined) yaw = saved.yaw; go(); addEventListener('pointerdown', audio, { once: true }); }
  window.claude?.hot?.snapshot?.(() => ({ v: 2, playing, draft: $('mkText').value, tod, yaw, st, me: { x: safe.x, z: safe.z, h: safe.h }, on: on ? cars.indexOf(on) : -1, cars: cars.map((c, i) => [PC[i][0], PC[i][1], c.x, c.z, c.h]) }));
  window.trani = { B, folk, AV, hero, knock, get y() { return y; }, set y(v) { y = v; if (on) on.y = v; }, set yaw(v) { yaw = v; }, tick, cars, traffic, peds, keys, info: () => R.info.render, st, get job() { return job; }, get on() { return on; }, use, set tod(v) { tod = v; }, tp: (x, z, h) => { const o = me2(); o.x = x; o.z = z; o.h = h; y = o.y = W.H(x, z); vy = o.vy = 0; yaw = h; camera(0, 0, true); }, set pitch(v) { pitch = v; }, get pos() { return me2(); }, view: (a, b) => { life(0, T); place(0); cam.position.set(...a); cam.lookAt(...b); light(b[0], b[2]); world.detail(b[0], b[2]); sky.position.copy(cam.position); R.render(S, cam); }, stop: () => { frozen = true; } };
  requestAnimationFrame(frame);
};
const start = d => setTimeout(() => boot(d || {}), 30);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
