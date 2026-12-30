// Mondo: Trani sulla pianta reale di OpenStreetMap (data.js). Unità = metri. x = est, z = sud (il mare è a nord, z negativo).
const W = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const X0 = -620, X1 = 700, Z0 = -620, Z1 = 600; // zona giocabile
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i]/10, f[i+1]/10]); return o; };

  // --- dati geografici ---
  const RAW = pts(OSM.coast);
  // bordo tra strada alta e banchina bassa (Lega Navale): dal porto sale fino al Fortino
  const RIM = [[167.6,154.7],[220.5,107.7],[223.3,75],[224.8,64],[225.8,55],[226.9,47],[227.8,39],[233.8,-5],[234.8,-20],[236.8,-36],[238.9,-45],[243.1,-56],[247.8,-68],[247.8,-74],[247,-77.5],[245.6,-79.6],[241.4,-81.6],[201.4,-98],[197.6,-101.5],[193.9,-104.2],[189.6,-107.2],[159.7,-107.3]], GAP = 19;
  const cut = (a, b) => { for (let i = 1; i < RAW.length; i++) { const p = RAW[i-1], q = RAW[i], d1 = [b[0]-a[0], b[1]-a[1]], d2 = [q[0]-p[0], q[1]-p[1]], D = d1[0]*d2[1]-d1[1]*d2[0]; if (!D) continue; const t = ((p[0]-a[0])*d2[1]-(p[1]-a[1])*d2[0])/D, u = ((p[0]-a[0])*d1[1]-(p[1]-a[1])*d1[0])/D; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [i, [a[0]+d1[0]*t, a[1]+d1[1]*t]]; } throw Error('costa'); };
  const [i1, P1] = cut([167.6,154.7], [161.6,148]), [i2, P2] = cut([175,-107.3], [150,-107.3]); RIM[RIM.length-1] = P2; RIM.unshift(P1);
  const COAST = [...RAW.slice(0, i1), P1, ...RAW.slice(i1, i2), P2, ...RAW.slice(i2)], LO = i1, HI = i2+1; // indici di P1 e P2
  const CE = COAST[COAST.length-1], LAND = [...COAST, [COAST[0][0], CE[1]]];
  const WIDTH = { m: 9, t: 8, r: 6.4, s: 4, p: 4.5, f: 2.4 };
  const ROADS = OSM.r.map(([k, o, st, n, f]) => ({ k, o, st, n, w: WIDTH[k], p: pts(f) }));
  const SQUARES = OSM.sq.map(([n, f]) => ({ n, p: pts(f) })), PARKS = OSM.pk.map(([n, f]) => ({ n, p: pts(f) })), PIERS = OSM.pier.map(pts), BEACH = OSM.beach.map(pts);
  const PLACES = [
    { id: 'cattedrale', n: 'Cattedrale', x: -135, z: -280, r: 42 }, { id: 'castello', n: 'Castello Svevo', x: -345, z: -245, r: 48 },
    { id: 'slucia', n: 'Molo Santa Lucia', x: 48, z: -172, r: 30 }, { id: 'ognissanti', n: 'Chiesa di Ognissanti', x: -95, z: 2, r: 20 },
    { id: 'porto', n: 'Porto', x: 130, z: 200, r: 45 }, { id: 'fortino', n: 'Fortino', x: 190, z: -118, r: 30 },
    { id: 'lega', n: 'Lega Navale', x: 200, z: -72, r: 26 },
    { id: 'villa', n: 'Villa Comunale', x: 370, z: 30, r: 85 }, { id: 'repubblica', n: 'Piazza della Repubblica', x: 60, z: 470, r: 60 },
    { id: 'scolanova', n: 'Sinagoga Scolanova', x: -190, z: -18, r: 18 }, { id: 'orologio', n: "Torre dell'orologio", x: -252, z: 38, r: 20 }
  ];
  const PICK = { x: -40, z: 88, n: 'la banchina del porto' };
  const DROPS = [{ x: -188, z: -262, n: 'piazza Duomo' }, { x: -345, z: -205, n: 'piazza Castello' }, { x: 55, z: -172, n: 'il Molo Santa Lucia' }, { x: 190, z: -95, n: 'il Fortino' },
    { x: 245, z: 20, n: 'la Villa Comunale' }, { x: 40, z: 425, n: 'piazza della Repubblica' }, { x: -375, z: 340, n: 'piazza Garibaldi' }, { x: -540, z: 40, n: 'piazza Gradenigo' },
    { x: 500, z: 390, n: 'il lungomare Colombo' }, { x: -250, z: 257, n: 'via Bovio' }, { x: -300, z: 25, n: 'piazza Mazzini' }];

  // --- geometria 2D ---
  const inPoly = (x, z, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) r = !r; } return r; };
  const segD = (x, z, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], t = Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))); return Math.hypot(x-a[0]-t*dx, z-a[1]-t*dz); };
  const lineD = (x, z, p) => { let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, segD(x, z, p[i-1], p[i])); return m; };
  // --- quote del terreno: la strada sale dal porto al Fortino, la banchina resta al livello del mare ---
  const TOP = 7.5, LOWP = [...RIM, [140,P2[1]], [140,P1[1]]], RAMP = [[191.8,-105.7],[180,-90],[177,-86],[166,-76]], RW = 2.1, FI = 10, FORT = pts(OSM.b[FI][2]);
  const sst = (a, b, v) => { v = Math.max(0, Math.min(1, (v-a)/(b-a))); return v*v*(3-2*v); };
  const hUp = (x, z) => x < 140 || z > 162 || z < -235 ? 0 : TOP*(1-(1-Math.min(1, (162-z)/248))**1.7)*(z < -138 ? sst(-228, -138, z) : 1);
  const RL = RAMP.slice(1).reduce((L, p, i) => L+Math.hypot(p[0]-RAMP[i][0], p[1]-RAMP[i][1]), 0);
  const onRamp = (x, z) => { let L = 0, m = 1e9, at = 0; for (let i = 1; i < RAMP.length; i++) { const a = RAMP[i-1], b = RAMP[i], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/l/l)), d = Math.hypot(x-a[0]-t*dx, z-a[1]-t*dz); if (d < m) { m = d; at = L+t*l; } L += l; } return m < RW+.25 ? TOP*(1-at/RL) : 0; };
  const fortTop = (x, z) => hUp(x, z)+.05+7*sst(253, 210, x); // il bastione parte dalla Villa e sale
  const inFort = (x, z) => x > 166 && x < 258 && z > -141 && z < -88 && inPoly(x, z, FORT);
  function groundAt(x, z, y) { if (x < 140 || z > 164 || z < -235) return 0; if (inPoly(x, z, LOWP)) { const h = onRamp(x, z); return y === undefined || y > h-1.3 ? h : 0; } if (y !== undefined && inFort(x, z)) { const t = fortTop(x, z); if (y > t-1.3) return t; } return hUp(x, z); }
  const H = (x, z) => groundAt(x, z);
  const inLand = (x, z) => inPoly(x, z, LAND) || PIERS.some(p => lineD(x, z, p) < 1.5);
  // ritaglio e griglia delle strade, per trovare in fretta la via più vicina
  const RG = new Map(), RC = 30;
  ROADS.forEach(r => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i-1], b = r.p[i], s = { a, b, r }; for (let u = Math.floor((Math.min(a[0],b[0])-8)/RC); u <= Math.floor((Math.max(a[0],b[0])+8)/RC); u++) for (let v = Math.floor((Math.min(a[1],b[1])-8)/RC); v <= Math.floor((Math.max(a[1],b[1])+8)/RC); v++) { const k = u+','+v; RG.has(k) ? RG.get(k).push(s) : RG.set(k, [s]); } } });
  const roadNear = (x, z, ok) => { let m = 1e9, best = null; for (const s of RG.get(Math.floor(x/RC)+','+Math.floor(z/RC)) || []) { if (ok && !ok(s.r)) continue; const d = segD(x, z, s.a, s.b)-s.r.w/2; if (d < m) { m = d; best = s; } } return [m, best]; };
  const street = (x, z) => { const [d, s] = roadNear(x, z, r => r.n); if (d < 4) return s.r.n; const q = SQUARES.find(q => q.n && inPoly(x, z, q.p)); return q ? q.n : ''; };
  const DRIVE = r => 'mtr'.includes(r.k);
  // punto su strada più vicino: posizione e direzione
  function snap(x, z) { let m = 1e9, o = null; for (const r of ROADS) if (DRIVE(r)) for (let i = 1; i < r.p.length; i++) { const a = r.p[i-1], b = r.p[i], dx = b[0]-a[0], dz = b[1]-a[1], l2 = dx*dx+dz*dz; if (!l2) continue; const t = Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/l2)), px = a[0]+dx*t, pz = a[1]+dz*t, d = Math.hypot(x-px, z-pz); if (d < m) { m = d; o = { x: px, z: pz, h: Math.atan2(dx, dz) }; } } return o; }

  // --- collisioni ---
  const hash = new Map(), CS = 16; let XF = null; // XF: spostamento e rotazione per i monumenti modellati a parte
  const xf = v => { const x = v[0]-XF[3], z = v[2]-XF[4]; return [XF[0]+x*XF[5]+z*XF[6], v[1], XF[1]-x*XF[6]+z*XF[5]]; };
  const within = (px, pz, rot, ox, oz, fn) => { XF = [px, pz, rot, ox, oz, Math.cos(rot), Math.sin(rot)]; fn(); XF = null; };
  const put = (c, x0, z0, x1, z1) => { for (let i = Math.floor(x0/CS); i <= Math.floor(x1/CS); i++) for (let j = Math.floor(z0/CS); j <= Math.floor(z1/CS); j++) { const k = i+','+j; hash.has(k) ? hash.get(k).push(c) : hash.set(k, [c]); } return c; };
  const near = (x, z) => hash.get(Math.floor(x/CS)+','+Math.floor(z/CS)) || [];
  const polyCol = (P, h) => { const M = 1.6, xs = P.map(p => p[0]), zs = P.map(p => p[1]); put({ P, h }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); P.forEach((a, i) => { const b = P[(i+1)%P.length]; put({ a, b, h }, Math.min(a[0],b[0])-M, Math.min(a[1],b[1])-M, Math.max(a[0],b[0])+M, Math.max(a[1],b[1])+M); }); };
  const boxCol = (x, z, w, d, rot, h) => polyCol([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a, b]) => { a *= w/2; b *= d/2; const c = Math.cos(rot), s = Math.sin(rot), v = [x+a*c+b*s, 0, z-a*s+b*c], q = XF ? xf(v) : v; return [q[0], q[2]]; }), h);
  const wall = (a, b, h) => put({ a, b, h }, Math.min(a[0],b[0])-1.6, Math.min(a[1],b[1])-1.6, Math.max(a[0],b[0])+1.6, Math.max(a[1],b[1])+1.6);
  const circ = (x, z, r, h = 3) => { if (XF) [x, , z] = xf([x, 0, z]); return put({ x, z, r, h }, x-r-1.6, z-r-1.6, x+r+1.6, z+r+1.6); };
  // sottopassi: dove una via attraversa davvero un edificio (archi, gallerie) si passa
  const TUN = new Map(), tunnel = (x, z) => { const l = TUN.get(Math.floor(x/CS)+','+Math.floor(z/CS)); return !!l && l.some(t => segD(x, z, t[0], t[1]) < t[2]); };
  // spinge un cerchio fuori dagli ostacoli; restituisce la normale dell'urto
  function resolve(o, r, y) {
    let hit = null; const L = near(o.x, o.z); if (!L.length) return hit; const up = y !== undefined && inFort(o.x, o.z) && y > fortTop(o.x, o.z)-1.3, free = !up && tunnel(o.x, o.z);
    if (!free) for (const c of L) if (c.P && !(c.F && up) && inPoly(o.x, o.z, c.P)) { let m = 1e9, bx = 0, bz = 0; c.P.forEach((a, i) => { const b = c.P[(i+1)%c.P.length], dx = b[0]-a[0], dz = b[1]-a[1], t = Math.max(0, Math.min(1, ((o.x-a[0])*dx+(o.z-a[1])*dz)/(dx*dx+dz*dz||1))), x = a[0]+dx*t, z = a[1]+dz*t, d = Math.hypot(o.x-x, o.z-z); if (d < m) { m = d; bx = x; bz = z; } }); const nx = (bx-o.x)/(m||1), nz = (bz-o.z)/(m||1); o.x = bx+nx*r; o.z = bz+nz*r; hit = [nx, nz]; }
    for (const c of L) {
      if (c.P) continue; let x, z, m = r;
      if (c.r) { x = c.x; z = c.z; m += c.r; } else { if (free) continue; const { a, b } = c, dx = b[0]-a[0], dz = b[1]-a[1], t = Math.max(0, Math.min(1, ((o.x-a[0])*dx+(o.z-a[1])*dz)/(dx*dx+dz*dz||1))); x = a[0]+dx*t; z = a[1]+dz*t; }
      const dx = o.x-x, dz = o.z-z, d = Math.hypot(dx, dz) || .01; if (d < m) { o.x += dx/d*(m-d); o.z += dz/d*(m-d); hit = [dx/d, dz/d]; }
    }
    return hit;
  }
  const inBuilding = (x, z) => near(x, z).some(c => c.P && inPoly(x, z, c.P));
  const solidAt = (x, y, z) => x > 140 && z < 164 && z > -235 && y < H(x, z)-.25 && inLand(x, z) || near(x, z).some(c => c.P && y < (c.F ? fortTop(x, z) : c.h) && inPoly(x, z, c.P)) && !(y < H(x, z)+3.4 && tunnel(x, z));
  const free = (x, z, r) => inLand(x, z) && !near(x, z).some(c => c.P ? inPoly(x, z, c.P) : c.r ? Math.hypot(x-c.x, z-c.z) < c.r+r : segD(x, z, c.a, c.b) < r);

  // --- accumulo di triangoli con colore per vertice ---
  const cache = {}, C = h => h.isColor ? h : cache[h] || (cache[h] = new THREE.Color(h));
  // tipo di superficie: lo shader disegna conci di pietra, intonaco, persiane, ringhiere, vernice, foglie
  const M = { plain: 255, stone: 225, plaster: 195, roof: 165, leaf: 135, paint: 105, shut: 75, rail: 45, glass: 15 };
  class Batch {
    constructor() { this.p = []; this.c = []; this.a = []; this.m = M.plain; this.sph = []; this.L = 0; }
    tri(a, b, c, k, k2, k3) { if (XF) { a = xf(a); b = xf(b); c = xf(c); } const L = this.L; this.p.push(a[0], a[1]+L, a[2], b[0], b[1]+L, b[2], c[0], c[1]+L, c[2]); for (const q of [k, k2 || k, k3 || k]) this.c.push(q.r, q.g, q.b); this.a.push(this.m); }
    as(m, fn) { const o = this.m; this.m = m; fn(this); this.m = o; return this; }
    quad(a, b, c, d, lo, hi) { lo = C(lo); hi = hi ? C(hi) : lo; this.tri(a, b, c, lo, lo, hi); this.tri(a, c, d, lo, hi, hi); }
    box(x, y, z, w, h, d, rot, col, top) { // y = base
      const c = Math.cos(rot), s = Math.sin(rot), P = [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a, b]) => [x+a*c+b*s, z-a*s+b*c]);
      const k = C(col), lo = h > 3 ? k.clone().multiplyScalar(.8) : k, v = (i, t) => [P[i%4][0], y+(t?h:0), P[i%4][1]];
      for (let i = 0; i < 4; i++) this.quad(v(i+1,0), v(i,0), v(i,1), v(i+1,1), lo, k);
      this.quad(v(3,1), v(2,1), v(1,1), v(0,1), top || col);
    }
    gable(x, y, z, w, h, d, rot, col, end) { // colmo lungo d
      const c = Math.cos(rot), s = Math.sin(rot), v = (a, e, b) => [x+a*c+b*s, y+e, z-a*s+b*c], q = w/2, r = d/2;
      this.quad(v(q,0,r), v(q,0,-r), v(0,h,-r), v(0,h,r), col); this.quad(v(-q,0,-r), v(-q,0,r), v(0,h,r), v(0,h,-r), col);
      const e = C(end || col); this.tri(v(-q,0,r), v(q,0,r), v(0,h,r), e); this.tri(v(q,0,-r), v(-q,0,-r), v(0,h,-r), e);
    }
    cyl(x, y, z, r0, r1, h, n, col, top) {
      const p = (i, r, e) => { const a = i/n*Math.PI*2; return [x+Math.sin(a)*r, y+e, z+Math.cos(a)*r]; };
      for (let i = 0; i < n; i++) { this.quad(p(i,r0,0), p(i+1,r0,0), p(i+1,r1,h), p(i,r1,h), col); if (r1 > .01) this.tri(p(i,r1,h), p(i+1,r1,h), [x,y+h,z], C(top||col)); }
    }
    // pannello (finestra, porta, arco) sulla parete con normale n
    panel(x, y, z, nx, nz, w, h, col, arch) {
      const t = [nz, -nx], v = (u, e) => [x+t[0]*u, y+e, z+t[1]*u], q = w/2;
      this.quad(v(-q,0), v(q,0), v(q,h), v(-q,h), col);
      if (arch) for (let i = 0; i < 6; i++) { const a = i/6*Math.PI, b = (i+1)/6*Math.PI; this.tri(v(0,h), v(Math.cos(a)*q,h+Math.sin(a)*q), v(Math.cos(b)*q,h+Math.sin(b)*q), C(col)); }
    }
    disc(x, y, z, nx, nz, r, col) { const t = [nz,-nx], v = a => [x+t[0]*Math.cos(a)*r, y+Math.sin(a)*r, z+t[1]*Math.cos(a)*r]; for (let i = 0; i < 16; i++) this.tri([x,y,z], v(i/8*Math.PI), v((i+1)/8*Math.PI), C(col)); }
    leafy(x, y, z, r, sy, col) { const i0 = this.p.length/3, o = this.m, c = XF ? xf([x, y, z]) : [x, y, z]; this.m = M.leaf; this.blob(x, y, z, r, sy, col); this.m = o; this.sph.push([i0, this.p.length/3, c[0], c[1]-r*.25+this.L, c[2]]); }
    blob(x, y, z, r, sy, col) { const g = Batch.ico || (Batch.ico = new THREE.IcosahedronGeometry(1, 1).attributes.position.array); const k = C(col);
      for (let i = 0; i < g.length; i += 9) { const f = [0,3,6].map(j => [x+g[i+j]*r, y+g[i+j+1]*r*sy, z+g[i+j+2]*r]); const s = k.clone().multiplyScalar(.82+.22*(g[i+1]+1)/2+(i%4)*.02); this.tri(...f, s); } }
    geo(smooth) { // colori e normali a 8 bit: la città intera pesa un terzo
      const g = new THREE.BufferGeometry(), n = this.p.length/3, col = new Uint8Array(n*4), nor = new Int8Array(n*4), P = new Float32Array(this.p);
      col.fill(255); for (let i = 0; i < n; i++) col[i*4+3] = this.a[(i/3)|0]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) col[i*4+j] = Math.round(Math.min(1, Math.max(0, this.c[i*3+j]))*255);
      for (let i = 0; i < n; i += 3) { const q = i*3, ax = P[q+3]-P[q], ay = P[q+4]-P[q+1], az = P[q+5]-P[q+2], bx = P[q+6]-P[q], by = P[q+7]-P[q+1], bz = P[q+8]-P[q+2]; let x = ay*bz-az*by, y = az*bx-ax*bz, z = ax*by-ay*bx; const l = Math.hypot(x, y, z) || 1; for (let j = 0; j < 3; j++) { nor[(i+j)*4] = x/l*127; nor[(i+j)*4+1] = y/l*127; nor[(i+j)*4+2] = z/l*127; } }
      for (const [i0, i1, cx, cy, cz] of this.sph) for (let i = i0; i < i1; i++) { const x = P[i*3]-cx, y = P[i*3+1]-cy, z = P[i*3+2]-cz, l = Math.hypot(x, y, z)/127 || 1; nor[i*4] = x/l; nor[i*4+1] = y/l; nor[i*4+2] = z/l; }
      if (smooth) { const H = new Map(), key = i => Math.round(P[i*3]*200)+','+Math.round(P[i*3+1]*200)+','+Math.round(P[i*3+2]*200); for (let i = 0; i < n; i++) { const k = key(i); H.has(k) ? H.get(k).push(i) : H.set(k, [i]); } const N = nor.slice(); for (const L of H.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) { const a = N[j*4], b = N[j*4+1], c = N[j*4+2]; if (a*N[i*4]+b*N[i*4+1]+c*N[i*4+2] > 127*127*smooth) { x += a; y += b; z += c; } } const l = Math.hypot(x, y, z)/127 || 1; nor[i*4] = x/l; nor[i*4+1] = y/l; nor[i*4+2] = z/l; } }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); this.p = this.c = this.a = null; return g; }
  }
  const tiles = {}, tile = (kind, x, z) => { const S = 'dgp'.includes(kind) ? 110 : 170, k = kind+'|'+Math.floor(x/S)+'|'+Math.floor(z/S), b = tiles[k] || (tiles[k] = Object.assign(new Batch(), { cx: (Math.floor(x/S)+.5)*S, cz: (Math.floor(z/S)+.5)*S })); b.L = H(x, z); return b; };

  // --- edifici: piante vere, altezze e colori verosimili ---
  const WALL = ['#f3e4cf','#ecd8bd','#f6ead9','#e9c7a2','#eabfa4','#e6bd7c','#f1dba6','#dfcdb8','#f0d3c0'], STONE = ['#f1e1ca','#ead8bd','#f5e9d6','#e4d0b3','#efdcc6','#ecd2b0'], SHUT = ['#3f6b58','#6d4932','#3f667c','#7d8a80','#8c3f34'], AWN = ['#c9442f','#f7f1e6','#1f7a8c','#2f6b4a','#e0a93b'];
  const LIT = ['#ffd98a','#ffc766','#fff0c4'], ST = '#f4e2cc', SD = '#d9c1a2', DK = '#40352f';
  const old = (x, z) => x < -20 && z < 110 && z > -330 && x > -400 || x < 60 && x > -230 && z >= 110 && z < 260;
  const areaOf = P => { let a = 0; P.forEach((p, i) => { const q = P[(i+1)%P.length]; a += p[0]*q[1]-q[0]*p[1]; }); return Math.abs(a/2); };
  const mid = P => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x/P.length, z/P.length]; };
  const play = (x, z, m = 0) => x > X0-m && x < X1+m && z > Z0-m && z < Z1+m;
  const PAL = 667, CRM = 164; // palazzo bianco e chiesa del Carmine, rifatti dalle foto
  const HS = OSM.b.map(([t, n, ...R], id) => { if (id === FI) { t = 'F'; n = 'Fortino'; } if (id === 552) t = 'x'; // al suo posto passa la rampa
    const P = pts(R[0]), c = mid(P), A = areaOf(P), o = old(...c), far = !play(...c, 40);
    let fl = o ? pick([2,3,3,3,4]) : c[0] > 90 && c[1] > 260 || c[1] > 470 ? pick([3,4,4,5,6]) : pick([2,2,3,3,3,4]); if (A < 45) fl = Math.min(fl, 2); if (A < 18) fl = 1; const low = c[0] > 150 && inPoly(...c, LOWP); if (low) fl = 1; if (id === PAL) fl = 3;
    const h = id === PAL ? 15.6 : { r: 3.3, h: 3, i: 7, c: A < 130 ? 8.5 : 12.5, S: 13, b: 7, K: 22, T: 30 }[t] || fl*3.6+.8; return { id, y: H(...c), t, n, st: rnd() < (o ? .75 : .3), P, H: R.slice(1).map(pts), c, A, h, fl, o, far, k: id === PAL ? '#f3f0e8' : id === CRM ? '#e8cfa6' : t === 'c' || t === 'S' ? '#ecdabd' : low ? '#f1eee6' : null }; });
  const roof = (b, h, y, k) => { const v = p => new THREE.Vector2(p[0], p[1]), all = [h.P, ...h.H].flat(); for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(h.P.map(v), h.H.map(r => r.map(v)))) b.tri([all[i][0],y,all[i][1]], [all[l][0],y,all[l][1]], [all[j][0],y,all[j][1]], C(k)); };
  function facade(h, a, b, court) {
    const dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz); if (l < .05) return; const tx = dx/l, tz = dz/l, nx = tz, nz = -tx; if (h.id === PAL && !court) return palazzo(h, a, b, l, tx, tz, nx, nz); const  n = Math.max(1, Math.round(l/rr(9, 13)));
    const plain = 'hiSc'.includes(h.t), mat = h.t === 'S' || h.t === 'c' || h.o && h.st ? M.stone : h.st ? M.stone : M.plaster;
    for (let q = 0; q < n; q++) {
      const w = l/n, s0 = q*w, mx = a[0]+tx*(s0+w/2), mz = a[1]+tz*(s0+w/2), A = [a[0]+tx*s0, a[1]+tz*s0], B = [a[0]+tx*(s0+w), a[1]+tz*(s0+w)], bt = tile(h.far ? 'b' : 's', mx, mz);
      const col = h.k || (h.t === 'i' || h.t === 'h' ? '#d8d2c6' : pick(h.o ? STONE : WALL)), k = C(col), lo = k.clone().multiplyScalar(.8), par = plain ? .5 : rr(.5, 1.1); const dL = H(mx, mz)-h.y; let top = h.h-dL;
      if (!plain && !court && !h.far && l > 6 && rnd() < .3) { const ip = [A, B].map(p => [p[0]-nx*6.5+tx*.01, p[1]-nz*6.5]); if (ip.every(p => inPoly(p[0], p[1], h.P) && !h.H.some(r => inPoly(p[0], p[1], r)))) { top += 3.6; const y = top-3.6, v = (p, t) => [p[0], t ? top : y, p[1]]; bt.quad(v(B,0), v(ip[1],0), v(ip[1],1), v(B,1), lo, k); bt.quad(v(ip[1],0), v(ip[0],0), v(ip[0],1), v(ip[1],1), lo, k); bt.quad(v(ip[0],0), v(A,0), v(A,1), v(ip[0],1), lo, k); bt.quad(v(A,1), v(B,1), v(ip[1],1), v(ip[0],1), '#d2bfa5'); } }
      const v = (p, y, o = 0) => [p[0]+nx*o, y, p[1]+nz*o]; bt.m = mat;
      { const yb = h.y || dL ? -1.6 : 0; bt.quad(v(B,yb), v(A,yb), v(A,top+par), v(B,top+par), lo, k); } bt.m = M.plain; if (h.far) continue;
      const blind = inBuilding(mx+nx*1.3, mz+nz*1.3) && !tunnel(mx+nx*1.3, mz+nz*1.3);
      if (!blind && !court) { bt.quad(v(B,top-.5), v(A,top-.5), v(A,top-.1,.32), v(B,top-.1,.32), '#e6d3b9', '#fbf1e2'); bt.quad(v(B,top-.1,.32), v(A,top-.1,.32), v(A,top), v(B,top), '#fbf1e2'); if (!plain && w > 4) { const d = tile('d', mx, mz); d.quad(v(B,3.42,.02), v(A,3.42,.02), v(A,3.5,.13), v(B,3.5,.13), '#cbb798'); d.quad(v(B,3.5,.13), v(A,3.5,.13), v(A,3.72,.1), v(B,3.72,.1), '#efe0c8'); } }
      if (blind || w < 2.2 || h.t === 'h') continue;
      if (h.t === 'S') { if (w > 5) { const d = tile('d', mx, mz); for (const y of [3.5, 8.5]) d.panel(mx+nx*.05, y, mz+nz*.05, nx, nz, .9, 1.7, DK, 1); } continue; }
      if (h.t === 'c') { if (w > 4) { const d = tile('d', mx, mz); d.panel(mx+nx*.05, h.h*.55, mz+nz*.05, nx, nz, 1.1, 2.2, DK, 1); } continue; }
      const d = tile('d', mx, mz), g = tile('g', mx, mz), sh = pick(SHUT), m = Math.max(1, Math.floor(w/3)), fl = Math.floor((top-.4)/3.6), rot = Math.atan2(nx, nz), shop = !court && rnd() < .3, aw = shop && rnd() < .5 && pick(AWN), arch = h.o;
      const FR = h.st ? '#f4e7d2' : '#eadcc6', q4 = (u0, u1, y0, y1, e0, e1) => [[mx+tx*u1+nx*e1, y0, mz+tz*u1+nz*e1], [mx+tx*u0+nx*e0, y0, mz+tz*u0+nz*e0], [mx+tx*u0+nx*e0, y1, mz+tz*u0+nz*e0], [mx+tx*u1+nx*e1, y1, mz+tz*u1+nz*e1]];
      const flat = (T, u0, u1, y0, y1, e, k) => T.quad(...q4(u0, u1, y0, y1, e, e), k), open = rnd() < .5, balc = court ? 0 : rnd();
      for (let f = court ? 1 : 0; f < fl; f++) for (let i = 0; i < m; i++) {
        const u = -(i+.5-m/2)*w/m, y = f*3.6, X = mx+nx*.05+tx*u, Z = mz+nz*.05+tz*u, glass = () => rnd() < .4 ? pick(LIT) : '#0b0e14';
        if (f === 0) {
          if (shop) { flat(d, u-1.2, u+1.2, 0, 2.85, .05, FR); flat(g, u-1, u+1, .35, 2.6, .09, glass()); flat(d, u-.04, u+.04, .35, 2.6, .12, sh); if (i === 0) flat(d, -w*.3, w*.3, 2.88, 3.3, .1, sh);
            if (aw) { const p = (s, e, y) => [mx+tx*(u+s)+nx*e, y, mz+tz*(u+s)+nz*e]; d.quad(p(1.3,1.25,2.4), p(-1.3,1.25,2.4), p(-1.3,0,3), p(1.3,0,3), aw); d.quad(p(1.3,1.25,2.18), p(-1.3,1.25,2.18), p(-1.3,1.25,2.4), p(1.3,1.25,2.4), aw); } }
          else if (i === 0 || rnd() < .45) { d.panel(X, 0, Z, nx, nz, 1.9, 2.3, FR, arch); d.as(M.shut, () => d.panel(X+nx*.05, 0, Z+nz*.05, nx, nz, 1.45, 2.25, sh, arch)); }
          else if (rnd() < .5) { flat(d, u-.55, u+.55, 1.3, 2.4, .05, FR); flat(g, u-.4, u+.4, 1.45, 2.25, .08, glass()); d.as(M.rail, () => flat(d, u-.4, u+.4, 1.45, 2.25, .13, '#23282a')); }
          continue; }
        const bal = balc < .25 ? i === (m >> 1) : balc < .4 ? true : rnd() < .1, y0 = bal ? .15 : .95, y1 = 2.75, e = .08;
        flat(d, u-.68, u+.68, y+y0-.12, y+y1+.18, .04, FR); d.quad(...q4(u-.85, u+.85, y+y1+.18, y+y1+.32, .05, .05).map((p, n) => n > 1 ? [p[0]+nx*.16, p[1], p[2]+nz*.16] : p), '#f7ecd9');
        if (!bal) d.quad(...q4(u-.8, u+.8, y+y0-.2, y+y0-.08, .04, .04).map((p, n) => n > 1 ? [p[0]+nx*.18, p[1], p[2]+nz*.18] : p), '#e3d3ba');
        const closed = rnd() < .28;
        if (closed) d.as(M.shut, () => { flat(d, u-.52, u-.01, y+y0, y+y1, e, sh); flat(d, u+.01, u+.52, y+y0, y+y1, e, sh); });
        else { flat(g, u-.52, u+.52, y+y0, y+y1, e, glass()); flat(d, u-.035, u+.035, y+y0, y+y1, e+.03, '#efe9dc'); flat(d, u-.52, u+.52, y+y1-.62, y+y1-.56, e+.03, '#efe9dc'); const t = open ? .1 : .3; d.as(M.shut, () => { d.quad(...q4(u-1.04, u-.53, y+y0, y+y1, t, .08), sh); d.quad(...q4(u+.53, u+1.04, y+y0, y+y1, .08, t), sh); }); }
        if (bal && !court) { const P = (s, e, y) => [mx+tx*(u+s)+nx*e, y, mz+tz*(u+s)+nz*e], b = 1.25, o = .95, yb = y+.02; d.quad(P(b,o,yb+.14), P(-b,o,yb+.14), P(-b,.02,yb+.14), P(b,.02,yb+.14), '#e6d8c0'); d.quad(P(b,o,yb-.06), P(-b,o,yb-.06), P(-b,.02,yb-.2), P(b,.02,yb-.2), '#b8a78c'); d.quad(P(b,o,yb-.06), P(-b,o,yb-.06), P(-b,o,yb+.14), P(b,o,yb+.14), '#f1e5cf');
          d.as(M.rail, () => { d.quad(P(b,o-.05,yb+.14), P(-b,o-.05,yb+.14), P(-b,o-.05,yb+1.1), P(b,o-.05,yb+1.1), '#23282a'); for (const s of [b, -b]) d.quad(P(s,.03,yb+.14), P(s,o-.05,yb+.14), P(s,o-.05,yb+1.1), P(s,.03,yb+1.1), '#23282a'); }); d.quad(P(b,o,yb+1.1), P(-b,o,yb+1.1), P(-b,o-.08,yb+1.13), P(b,o-.08,yb+1.13), '#23282a'); if (rnd() < .4) { d.box(...P(b-.4,o-.3,yb+.14), .5, .28, .28, rot, '#a4573a'); d.leafy(...P(b-.4,o-.3,yb+.62), .3, .8, pick(['#b23a5e','#55803a','#c2543a'])); } }
        else if (!court && rnd() < .05) { const c = [mx+tx*(u+1.4)+nx*.2, mz+tz*(u+1.4)+nz*.2]; if (Math.abs(u+1.4) < w/2-.5) d.box(c[0], y+.3, c[1], .8, .58, .32, rot, '#e9e9e4'); }
      }
    }
  }
  // tre ordini: basamento in pietra, finestre alte con timpano, finestre piccole sotto il cornicione
  function palazzo(h, a, b, l, tx, tz, nx, nz) {
    const s = tile('s', (a[0]+b[0])/2, (a[1]+b[1])/2), at = (u, y, o) => [a[0]+tx*u+nx*o, y, a[1]+tz*u+nz*o], q = (T, u0, u1, y0, y1, o, k, o2 = o) => T.quad(at(u1,y0,o), at(u0,y0,o), at(u0,y1,o2), at(u1,y1,o2), k);
    const gy = H((a[0]+b[0])/2, (a[1]+b[1])/2)-h.y; s.L = h.y; s.as(M.stone, () => q(s, 0, l, -2.4, 5, 0, '#e9dcc4')); s.as(M.plaster, () => q(s, 0, l, 5, h.h+.5, 0, h.k));
    if (inBuilding(...[0,2].map(i => at(l/2,0,1.3)[i]))) return;
    for (const [y, t, o] of [[4.85,.35,.16],[10.5,.3,.14],[h.h-.5,.7,.5]]) { q(s, -.05, l+.05, y, y+t*.6, .02, '#d8cdb8', o); q(s, -.05, l+.05, y+t*.6, y+t, o, '#fbf8f0'); s.quad(at(l,y+t,o), at(0,y+t,o), at(0,y+t,0), at(l,y+t,0), '#fbf8f0'); }
    const m = Math.floor(l/3.7), w = l/Math.max(1, m), d = tile('d', a[0], a[1]), g = tile('g', a[0], a[1]); d.L = g.L = h.y; if (l < 3) return;
    for (let i = 0; i < m; i++) { const u = (i+.5)*w, win = (y0, y1, hw) => { q(d, u-hw-.2, u+hw+.2, y0-.15, y1+.2, .04, '#fffdf6'); if (rnd() < .75) d.as(M.shut, () => { q(d, u-hw, u-.01, y0, y1, .09, '#4a3a30'); q(d, u+.01, u+hw, y0, y1, .09, '#4a3a30'); }); else { q(g, u-hw, u+hw, y0, y1, .08, rnd() < .4 ? pick(LIT) : '#0b0e14'); q(d, u-.04, u+.04, y0, y1, .11, '#efe9dc'); } };
      if (i === m >> 1 && l > 20) { q(d, u-1.5, u+1.5, gy, 4.2, .06, '#f7eedb'); d.as(M.shut, () => q(d, u-1.05, u+1.05, gy, 3.7, .11, '#5b4030')); } else win(1.7, 3.4, .5);
      win(6.2, 8.9, .62); q(d, u-1, u+1, 9.25, 9.42, .05, '#fffdf6', .25); d.tri(at(u+1,9.42,.12), at(u-1,9.42,.12), at(u,9.95,.12), C('#fffdf6')); win(11.8, 13.7, .58); }
  }
  function carmine(h) { // facciata sulla piazza con timpano e croce, campanile a cupola
    const b = tile('s', 268, 66), K = '#ecd3aa', T = '#f8e6c6', X = 267.85; b.L = h.y; const f = (z0, z1, y0, y1, o, k) => b.quad([X-o,y0,z1], [X-o,y0,z0], [X-o,y1,z0], [X-o,y1,z1], k);
    b.gable(282, h.h, 65, 13.5, 3, 26, Math.PI/2, '#c9a184', K);
    b.as(M.stone, () => { b.box(268.2, 0, 66, .9, 13.4, 15, 0, K); b.gable(268.2, 13.4, 66, 15, 3, .9, Math.PI/2, K, K); });
    b.gable(268.1, 13.4, 66, 16, 3.35, .6, Math.PI/2, T, T); for (const y of [6.8, 13]) b.box(267.95, y, 66, .8, .4, 15.6, 0, T); for (const z of [59, 63, 69, 73]) b.box(267.75, 0, z, .3, 13, .8, 0, T);
    b.box(268.2, 16.7, 66, .14, 1.7, .14, 0, '#4b4b48'); b.box(268.2, 17.6, 66, .14, .14, .9, 0, '#4b4b48');
    b.panel(X-.45, 0, 66, -1, 0, 3, 3.8, T, 1); b.panel(X-.5, 0, 66, -1, 0, 2.1, 3.5, '#6b4a35', 1); b.panel(X-.45, 8.2, 66, -1, 0, 1.7, 2.6, DK, 1);
    const x = 271.2, z = 75.8, y = h.h; b.as(M.stone, () => { b.box(x, 0, z, 5.6, y+4.6, 5.6, 0, K); b.cyl(x, y+4.6, z, 2.45, 2.3, 4.6, 8, K); }); b.box(x, y+4.4, z, 6.2, .4, 6.2, 0, T); b.cyl(x, y+9.2, z, 2.75, 2.75, .35, 8, T);
    for (const [e, i] of [[0,1],[1,0],[0,-1],[-1,0]]) { b.panel(x+e*2.85, y+.9, z+i*2.85, e, i, 1.4, 2.1, DK, 1); b.panel(x+e*2.4, y+5.4, z+i*2.4, e, i, 1, 2.1, DK, 1); }
    for (let i = 0; i < 5; i++) { const r = a => 2.35*Math.cos(a*Math.PI/10), e = a => 2.7*Math.sin(a*Math.PI/10); b.cyl(x, y+9.55+e(i), z, r(i), Math.max(.02, r(i+1)), e(i+1)-e(i), 14, '#dcc19a'); } b.cyl(x, y+12.2, z, .3, .02, 1.5, 6, T);
  }
  function banchina() { // camminamento basso sul porto: paletti bianchi con la cima, come nella foto
    for (let i = LO+1; i <= HI; i++) for (const [p, q] of steps(COAST[i-1], COAST[i], 4.5)) { if (p[1] < -46 || q[1] < -46) continue; const l = Math.hypot(q[0]-p[0], q[1]-p[1]); let nx = (q[1]-p[1])/l*.4, nz = -(q[0]-p[0])/l*.4; const mx = (p[0]+q[0])/2, mz = (p[1]+q[1])/2; if (!inPoly(mx+nx, mz+nz, LAND)) { nx = -nx; nz = -nz; }
      if (PIERS.some(P => lineD(mx, mz, P) < 4.2)) continue; const b = tile('d', mx, mz); b.L = 0; for (const e of [p, q]) b.cyl(e[0]+nx, 0, e[1]+nz, .055, .055, 1, 6, '#f1f1ec'); b.box(mx+nx, .78, mz+nz, .045, .045, l, Math.atan2(q[0]-p[0], q[1]-p[1]), '#5a5348'); }
  }
  function building(h) {
    if ('KTFx'.includes(h.t)) return;
    const b = tile(h.far ? 'b' : 's', ...h.c);
    if (h.t === 'r') { if (h.far) return; roof(b, h, 3.2, '#efe6d6'); roof(b, h, 3.05, '#cfc4b0'); const n = Math.min(4, h.P.length); for (let i = 0; i < n; i++) { const p = h.P[Math.floor(i*h.P.length/n)], x = p[0]+(h.c[0]-p[0])*.06, z = p[1]+(h.c[1]-p[1])*.06; b.box(x, 0, z, .14, 3.1, .14, 0, '#8d8678'); } return; }
    if (h.t === 'b') { const l = h.P.length; roof(b, h, 7, '#d8c4a8'); roof(b, h, 3.6, '#a8957b'); for (let i = 0; i < l; i++) { const p = h.P[i], q = h.P[(i+1)%l]; b.quad([q[0],3.6,q[1]], [p[0],3.6,p[1]], [p[0],7.5,p[1]], [q[0],7.5,q[1]], '#dcc8ab', '#efdcc3'); } return; }
    for (const [i, R] of [h.P, ...h.H].entries()) R.forEach((p, j) => facade(h, p, R[(j+1)%R.length], i > 0));
    b.L = h.y; b.m = M.roof; roof(b, h, h.h, h.t === 'c' || h.t === 'S' ? '#cdb28d' : pick(['#cdb99f','#d6c6b0','#c4b29a','#d9d0c2'])); b.m = M.plain;
    if (h.far || 'hiSc'.includes(h.t)) return;
    const xs = h.P.map(p => p[0]), zs = h.P.map(p => p[1]); // terrazze: vani scala e serbatoi
    for (let i = 0; i < Math.min(9, h.A/170); i++) { const x = rr(Math.min(...xs), Math.max(...xs)), z = rr(Math.min(...zs), Math.max(...zs)); if ([[0,0],[3,3],[-3,3],[3,-3],[-3,-3]].some(([a, q]) => !inPoly(x+a, z+q, h.P) || h.H.some(r => inPoly(x+a, z+q, r)))) continue; rnd() < .6 ? b.box(x, h.h, z, rr(2.4,3.6), 2.4, rr(2.4,3.6), rr(0, 1.5), pick(WALL), '#b9a58c') : b.cyl(x, h.h, z, .8, .8, 1.5, 8, pick(['#e9e9e6','#5f86a8','#b9b4aa'])); }
  }
  // rettangolo orientato che contiene la pianta
  function obb(P) { let best = null; P.forEach((a, i) => { const b = P[(i+1)%P.length], r = Math.atan2(-(b[1]-a[1]), b[0]-a[0]), c = Math.cos(r), s = Math.sin(r), u = P.map(p => p[0]*c-p[1]*s), v = P.map(p => p[0]*s+p[1]*c), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), A = (u1-u0)*(v1-v0); if (!best || A < best.A) { const m = (u0+u1)/2, n = (v0+v1)/2; best = { A, x: m*c+n*s, z: -m*s+n*c, w: u1-u0, d: v1-v0, rot: r }; } }); if (best.w > best.d) { best.rot += Math.PI/2; [best.w, best.d] = [best.d, best.w]; } return best; }
  function church(h) { // tetto a due falde, portale e rosone sul lato della via, campanile a vela
    const o = obb(h.P), b = tile('s', ...h.c), full = h.A/o.A > .72, s = Math.sin(o.rot), c = Math.cos(o.rot);
    if (full) b.gable(o.x, h.h, o.z, o.w*.94, Math.min(4, o.w*.22), o.d*.94, o.rot, '#c9a184', ST);
    let f = 1, m = 1e9; for (const q of [1, -1]) { const x = o.x+s*(o.d/2+4)*q, z = o.z+c*(o.d/2+4)*q, d = roadNear(x, z)[0]+(inBuilding(x, z) ? 50 : 0); if (d < m) { m = d; f = q; } }
    const nx = s*f, nz = c*f; let e = o.d/2; while (e > 1 && !inPoly(o.x+nx*(e-.3), o.z+nz*(e-.3), h.P)) e -= .25; const X = o.x+nx*(e+.12), Z = o.z+nz*(e+.12);
    b.panel(X, 0, Z, nx, nz, 3.2, 3.4, SD, 1); b.panel(X+nx*.05, 0, Z+nz*.05, nx, nz, 2.1, 3.2, '#6b4a35', 1); if (h.h > 10) { b.disc(X, 9, Z, nx, nz, 1.4, SD); b.disc(X+nx*.05, 9, Z+nz*.05, nx, nz, 1, DK); }
    const u = o.w/2-1.8, x = o.x+nx*(e-2)+c*u, z = o.z+nz*(e-2)-s*u; if (inPoly(x, z, h.P)) { const w = h.A < 130 ? 2 : 3; b.as(M.stone, () => b.box(x, h.h, z, w, 7, w, o.rot, ST)); b.box(x, h.h+7, z, w+.6, .4, w+.6, o.rot, '#fdf2e2'); b.cyl(x, h.h+7.4, z, w*.6, .01, 2.6, 8, '#c9a184'); for (const [px, pz] of [[s,c],[-s,-c],[c,-s],[-c,s]]) b.panel(x+px*(w/2+.05), h.h+3, z+pz*(w/2+.05), px, pz, w*.4, 2, DK, 1); }
  }

  // --- monumenti ---
  function cathedral() {
    const X = 0, Z = -38, b = tile('s', -127, -303);
    b.box(-9, 0, Z, 46, 14, 23, 0, ST, '#d8bfa0');            // navate laterali
    b.box(-9, 14, Z, 46, 8, 11, 0, ST); b.gable(-9, 22, Z, 11, 3.2, 46, Math.PI/2, '#c9a184', ST);
    b.box(20.5, 0, Z, 13, 29, 26, 0, ST); b.gable(20.5, 29, Z, 13.6, 4, 26.6, 0, '#c9a184', ST);
    b.box(20.5, 28.4, Z, 13.8, .7, 26.8, 0, '#fdf2e2');
    for (const [dz, r, h] of [[-8,3,22],[0,4.6,24],[8,3,22]]) { b.cyl(27, 0, Z+dz, r, r, h, 18, ST); b.cyl(27, h, Z+dz, r+.35, r+.35, .6, 18, '#fdf2e2'); b.cyl(27, h+.6, Z+dz, r+.2, .01, 2.6, 18, '#c9a184'); circ(27, Z+dz, r, h); b.panel(27+r+.05, 9, Z+dz, 1, 0, 1.3, 5, DK, 1); }
    for (const s of [1, -1]) {
      for (let i = 0; i < 9; i++) { const x = -29+i*4.7, z = Z+s*11.55; b.panel(x, 0, z, 0, s, 3.6, 8.5, SD, 1); b.panel(x, 3.4, z+s*.05, 0, s, .8, 3.2, DK, 1); b.panel(x, 17, Z+s*5.56, 0, s, 1, 2.2, DK, 1); }
      for (const x of [17, 24]) { b.panel(x, 6, Z+s*13.05, 0, s, 1.6, 7, SD, 1); b.panel(x, 16, Z+s*13.05, 0, s, 1.4, 4.5, DK, 1); }
      b.disc(20.5, 25, Z+s*13.06, 0, s, 1.6, DK);
    }
    // facciata ovest: portale rialzato, doppia scalinata, rosone
    const f = -32.06;
    b.box(-35.5, 0, Z, 7, 5, 11, 0, ST, '#e6d2b8');
    for (let i = 0; i < 10; i++) for (const s of [1,-1]) b.box(-35.5, 0, Z+s*(6+i*.85), 5.5, 5-i*.5, .9, 0, '#ecd9bf');
    b.panel(-39.06, 0, Z, -1, 0, 3, 2.4, '#7a6654', 1);
    b.panel(f, 5, Z, -1, 0, 4.6, 5, SD, 1); b.panel(f-.05, 5, Z, -1, 0, 3, 4.6, '#6b4a35', 1);
    for (const s of [1,-1]) for (const o of [4.4, 7.6]) b.panel(f, 5.2, Z+s*o, -1, 0, 2.2, 4.4, SD, 1);
    b.disc(f, 18.6, Z, -1, 0, 1.9, SD); b.disc(f-.05, 18.6, Z, -1, 0, 1.45, DK); for (const s of [1,-1]) b.panel(f, 11, Z+s*7, -1, 0, 1, 1.8, DK, 1);
    b.panel(f, 13.2, Z, -1, 0, 1.3, 2, DK, 1);
    // campanile, con il passaggio ad arco alla base
    const tx = -27, tz = Z+16.6; let y = 9;
    for (const s of [1,-1]) { b.box(tx, 0, tz+s*3.4, 8.6, 9, 2, 0, ST); boxCol(tx, tz+s*3.4, 8.6, 2, 0, 52); }
    b.box(tx, 7, tz, 8.6, 2, 4.9, 0, ST);
    [[9,1],[8,2],[8,3],[7.5,3],[6.5,3]].forEach(([h, n], l) => {
      const w = 8.4-l*.22; b.box(tx, y, tz, w, h, w, 0, ST); b.box(tx, y+h-.35, tz, w+.7, .5, w+.7, 0, '#fdf2e2');
      for (const [nx, nz] of [[1,0],[-1,0],[0,1],[0,-1]]) for (let i = 0; i < n; i++) { const u = (i-(n-1)/2)*w/(n+.35), px = tx+nx*(w/2+.05)+nz*u, pz = tz+nz*(w/2+.05)-nx*u; b.panel(px, y+1.6, pz, nx, nz, w/(n+.35)*.72, h-4.6, DK, 1); }
      y += h;
    });
    b.cyl(tx, y, tz, 3.9, 3.7, 3, 8, ST); b.cyl(tx, y+3, tz, 4.1, .01, 8, 8, '#e8cfb4'); b.box(tx, y+10.6, tz, .15, 2.4, .15, 0, '#3a3a3a'); b.box(tx, y+12, tz, 1.1, .15, .15, 0, '#3a3a3a');
    boxCol(-9, Z, 46, 23, 0, 22); boxCol(20.5, Z, 13, 26, 0, 30); boxCol(-35.5, Z, 7, 28, 0, 4);
  }
  function monuments() {
    const cb = tile('s', -127, -303); cb.m = M.stone; within(-127, -303, .2, -1, -38, cathedral); cb.m = M.plain;
    // Castello: pianta vera (vedi HS) più le torri d'angolo e il portale su piazza Castello
    const r = -.36, S = '#ead4b3', b = tile('s', -400, -280); b.m = M.stone;
    for (const [x, z, w, h] of [[-416,-311,13,18.5],[-354,-287,13,17],[-385,-239,12,17],[-436,-269,12,18.5]]) { b.box(x, 0, z, w, h, w, r, S, '#cdb28d'); b.box(x, h, z, w+.8, .7, w+.8, r, '#f5e6cd'); boxCol(x, z, w, w, r, h); for (const a of [0, 1, 2, 3]) { const q = r+a*Math.PI/2, nx = Math.sin(q), nz = Math.cos(q); for (const y of [5, 11]) b.panel(x+nx*(w/2+.06), y, z+nz*(w/2+.06), nx, nz, .8, 1.8, DK, 1); } }
    b.m = M.plain;
    // Torre dell'orologio e Fortino
    const t = tile('s', -254, 28); 
    { const h = HS.find(h => h.t === 'y' && /orologio/.test(h.n)), c = h ? h.c : [-254, 27], q = h ? obb(h.P) : { rot: 0, w: 5 }, w = Math.min(6, q.w); t.m = M.stone; t.box(c[0], 0, c[1], w, 19, w, q.rot, ST); t.box(c[0], 19, c[1], w+.7, .5, w+.7, q.rot, '#fdf2e2'); t.box(c[0], 19.5, c[1], w*.55, 3.4, w*.55, q.rot, ST); t.m = M.plain; t.cyl(c[0], 22.9, c[1], w*.45, .01, 2.4, 8, '#c9a184'); for (let a = 0; a < 4; a++) { const k = q.rot+a*Math.PI/2, nx = Math.sin(k), nz = Math.cos(k); t.disc(c[0]+nx*(w/2+.08), 16, c[1]+nz*(w/2+.08), nx, nz, 1.5, '#fffaf0'); t.disc(c[0]+nx*(w/2+.12), 16, c[1]+nz*(w/2+.12), nx, nz, .25, '#222'); t.box(c[0]+nx*(w/2+.14), 16, c[1]+nz*(w/2+.14), .16, 1.2, .06, k, '#222'); } }
fortino(); fence(); lega();
    // fanali verdi e rossi in testa ai moli
    for (const [x, z, k] of [[338,-566,'#2fae5a'],[226,-374,'#e03131'],[86,-172,'#2fae5a']]) { const t = tile('s', x, z); t.cyl(x, 0, z, 1.3, .9, 6, 10, k); t.cyl(x, 6, z, 1.2, 1.2, .3, 10, '#fff'); tile('l', x, z).cyl(x, 6.3, z, .6, .6, 1, 8, k === '#e03131' ? '#ff6b5e' : '#6dffa0'); circ(x, z, 1.4, 7); }
    // cassa armonica in piazza della Repubblica e statua
    const p = tile('s', 71, 482); p.box(71, 0, 482, 3, 1.4, 3, .6, ST); p.box(71, 1.4, 482, 1.6, 1.8, 1.6, .6, '#fdf2e2'); p.cyl(71, 3.2, 482, .5, .35, 2.2, 8, '#4c5a55'); p.blob(71, 5.7, 482, .32, 1.1, '#4c5a55'); circ(71, 482, 2, 3);
  }

  // divide i triangoli finché i lati nella zona in pendenza sono corti: la superficie segue la quota
  function refine(T, len, zone) { const out = [], Q = T.slice(); while (Q.length) { const t = Q.pop(); let b = -1, m = len; for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i+1)%3], l = Math.hypot(p[0]-q[0], p[1]-q[1]); if (l > m && zone(p, q)) { m = l; b = i; } } if (b < 0) { out.push(t); continue; } const p = t[b], q = t[(b+1)%3], c = t[(b+2)%3], h = [(p[0]+q[0])/2, (p[1]+q[1])/2]; Q.push([p, h, c], [h, q, c]); } return out; }
  const triang = P => THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []).map(t => t.map(i => P[i]));
  const steps = (a, b, d) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/d)), o = []; for (let i = 0; i < n; i++) o.push([[a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n], [a[0]+(b[0]-a[0])*(i+1)/n, a[1]+(b[1]-a[1])*(i+1)/n]]); return o; };
  // muro con parapetto: piede y0, piano y1 (funzioni del punto), sporgenza del parapetto verso l'interno
  function rampart(b, p, q, y0, y1, par, side, k = '#e6d3b4') { const l = Math.hypot(q[0]-p[0], q[1]-p[1]) || 1, nx = (q[1]-p[1])/l*side*.4, nz = -(q[0]-p[0])/l*side*.4, v = (a, y, o = 0) => [a[0]+nx*o, y, a[1]+nz*o], T = a => y1(a)+par; b.m = M.stone; b.quad(v(q,y0(q)), v(p,y0(p)), v(p,T(p)), v(q,T(q)), k); if (par) { b.quad(v(p,y1(p)-.3,1), v(q,y1(q)-.3,1), v(q,T(q),1), v(p,T(p),1), k); b.m = M.plain; b.quad(v(p,T(p)+.02), v(q,T(q)+.02), v(q,T(q)+.02,1), v(p,T(p)+.02,1), '#f6ead6'); } b.m = M.plain; }
  function levels() { // collisioni di muro di sostegno, rampa e bastione
    for (let i = 1; i < RIM.length; i++) if (i !== GAP+2) for (const [p, q] of steps(RIM[i-1], RIM[i], 6)) if (hUp(...p) > .7 || hUp(...q) > .7) wall(p, q, 3);
    for (const s of [1, -1]) { const E = rampEdge(s); for (let i = 1; i < E.length; i++) if (E[i][2] > .5) wall(E[i-1], E[i], 3); }
    const xs = FORT.map(p => p[0]), zs = FORT.map(p => p[1]); put({ P: FORT, F: 1, h: TOP+8 }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); FORT.forEach((a, i) => { const b = FORT[(i+1)%FORT.length]; if (!(a[0] > 252 && b[0] > 252)) wall(a, b, TOP+8); });
  }
  const rampEdge = s => { const o = []; for (let i = 0; i < RAMP.length; i++) { const a = RAMP[Math.max(0, i-1)], b = RAMP[Math.min(RAMP.length-1, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]), p = RAMP[i]; o.push([p[0]-(b[1]-a[1])/l*RW*s, p[1]+(b[0]-a[0])/l*RW*s]); } const r = []; let L = 0; for (let i = 0; i < o.length; i++) { if (i) { const n = 5, l = Math.hypot(RAMP[i][0]-RAMP[i-1][0], RAMP[i][1]-RAMP[i-1][1]); for (let q = 1; q <= n; q++) r.push([o[i-1][0]+(o[i][0]-o[i-1][0])*q/n, o[i-1][1]+(o[i][1]-o[i-1][1])*q/n, TOP*(1-(L+l*q/n)/RL)]); L += l; } else r.push([...o[0], TOP]); } return r; };
  function fortino() {
    const b = tile('s', 225, -105); b.L = 0; const S = '#e3cba6';
    FORT.forEach((a, i) => { const c = FORT[(i+1)%FORT.length], open = a[0] > 252 && c[0] > 252; for (const [p, q] of steps(a, c, 4)) rampart(b, p, q, v => hUp(...v)-1.2, v => fortTop(...v), open ? 0 : 1, -1, S);
      if (open) return; const l = Math.hypot(c[0]-a[0], c[1]-a[1]), nx = (c[1]-a[1])/l, nz = -(c[0]-a[0])/l; for (let s = 4; s < l-2; s += 7) { const x = a[0]+(c[0]-a[0])*s/l, z = a[1]+(c[1]-a[1])*s/l, h = fortTop(x, z)-hUp(x, z); if (h > 4.5 && !tunnel(x+nx, z+nz)) b.panel(x+nx*.05, hUp(x, z)+h*.55, z+nz*.05, nx, nz, .5, 1.3, DK, 1); } }); // feritoie
    b.m = M.roof; for (const t of refine(triang(FORT), 4, () => true)) b.tri(...t.map(p => [p[0], fortTop(...p), p[1]]), C('#d9c4a0')); b.m = M.plain;
    // chiesetta e torretta sul bastione
    const y = fortTop(181, -125); b.as(M.stone, () => b.box(181, y, -125, 5, 4.2, 8, 1.25, ST)); b.gable(181, y+4.2, -125, 5.5, 1.6, 8.5, 1.25, '#c9a184', ST); b.panel(181+Math.sin(1.25)*4.06, y, -125+Math.cos(1.25)*4.06, Math.sin(1.25), Math.cos(1.25), 1.3, 2.1, '#6b4a35', 1); boxCol(181, -125, 5, 8, 1.25, y+4.2);
    b.cyl(191.5, y, -135.8, 1.5, 1.5, 2.6, 12, S); b.cyl(191.5, y+2.6, -135.8, 1.9, .01, 1.3, 12, '#c9a184'); circ(191.5, -135.8, 1.5);
  }
  function fence() { // recinzione della Villa: zoccolo in pietra, ringhiera, pilastri e cancelli dove entrano i viali
    const N = VILLA.length, gates = []; VILLA.forEach((a, i) => { const b = VILLA[(i+1)%N], ex = b[0]-a[0], ez = b[1]-a[1]; for (const r of ROADS) { for (let k = 1; k < r.p.length; k++) { const p = r.p[k-1], q = r.p[k], fx = q[0]-p[0], fz = q[1]-p[1], D = ex*fz-ez*fx; if (Math.abs(D) < 1e-6) continue; const t = ((p[0]-a[0])*fz-(p[1]-a[1])*fx)/D, u = ((p[0]-a[0])*ez-(p[1]-a[1])*ex)/D; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) gates.push([a[0]+ex*t, a[1]+ez*t]); } if (r.k === 'f') for (const e of [r.p[0], r.p[r.p.length-1]]) if (segD(e[0], e[1], a, b) < 3) gates.push(e); } });
    const G = []; for (const g of gates) if (G.every(o => Math.hypot(o[0]-g[0], o[1]-g[1]) > 9)) G.push(g); const gate = p => G.some(g => Math.hypot(g[0]-p[0], g[1]-p[1]) < 3.1); fence.gates = G;
    const post = (p, h) => { const b = tile('s', ...p); b.box(p[0], -.4, p[1], .5, h+.4, .5, 0, '#e8d6ba'); b.box(p[0], h, p[1], .68, .14, .68, 0, '#f6ead6'); if (h > 2.2) b.blob(p[0], h+.36, p[1], .26, 1, '#f1e2ca'); };
    VILLA.forEach((a, i) => { for (const [p, q] of steps(a, VILLA[(i+1)%N], 3)) { const m = [(p[0]+q[0])/2, (p[1]+q[1])/2]; if (inBuilding(...m) && !inFort(...m) || !inLand(...m)) continue; const g0 = gate(p), g1 = gate(q); if (gate(m) || g0 && g1) continue;
      const l = Math.hypot(q[0]-p[0], q[1]-p[1]), rot = Math.atan2(q[0]-p[0], q[1]-p[1]), nx = Math.cos(rot), nz = -Math.sin(rot); post(p, g0 ? 2.7 : 2); if (g1) post(q, 2.7);
      tile('s', ...m).as(M.stone, b => b.box(m[0], -.5, m[1], .34, 1.15, l, rot, '#e6d3b4')); const d = tile('d', ...m); d.as(M.rail, () => d.panel(m[0], .65, m[1], nx, nz, l-.4, 1.2, '#1f2a28')); for (const y of [.72, 1.78]) d.box(m[0], y, m[1], .05, .05, l-.3, rot, '#1f2a28'); wall(p, q, 2); } });
  }
  function lega() { // Lega Navale: asta con bandiera e cancelletto sulla banchina
    const b = tile('s', 196, -58); b.cyl(196, 0, -58, .1, .05, 11, 8, '#f4f4f0'); b.box(196, 7.6, -58, 3.4, .08, .08, 0, '#f4f4f0'); [['#2c8a4b',0],['#f4f4f0',.55],['#c23a32',1.1]].forEach(([k, o]) => b.quad([196.1+o,9.6,-58], [196.65+o,9.6,-58], [196.65+o,10.7,-58], [196.1+o,10.7,-58], k)); circ(196, -58, .25);
  }
  // piazze segnate: alberi in giro, panchine rivolte al centro
  const PZ = ['Piazza Quercia', 'Piazza Pietro Tiepolo'];
  function piazza(s) { const E = [...s.p, s.p[0]], ok = (x, z, d) => inPoly(x, z, s.p) && free(x, z, d) && lineD(x, z, E) > 2.4 && roadNear(x, z, r => r.k !== 'f')[0] > 1.6 && [PICK, ...DROPS].every(p => Math.hypot(x-p.x, z-p.z) > 6); const m = mid(s.p);
    s.p.forEach((a, i) => { const b = s.p[(i+1)%s.p.length], l = Math.hypot(b[0]-a[0], b[1]-a[1]), tx = (b[0]-a[0])/l, tz = (b[1]-a[1])/l; for (let q = 5; q < l-3; q += 8.5) for (const d of [4.5, 6.5]) { let nx = tz, nz = -tx; const px = a[0]+tx*q, pz = a[1]+tz*q; if (!inPoly(px+nx*2, pz+nz*2, s.p)) { nx = -nx; nz = -nz; } const x = px+nx*d, z = pz+nz*d; if (!ok(x, z, 1.4)) continue; const g = tile('s', x, z); g.box(x, 0, z, 1.7, .22, 1.7, Math.atan2(nx, nz), '#efe3cf', '#6b5a40'); oak(x, z);
      const bx = x+tx*4.2, bz = z+tz*4.2; if (ok(bx, bz, 1)) { const rot = Math.atan2(nx, nz), w = tile('s', bx, bz); w.box(bx, .4, bz, 1.9, .09, .5, rot, '#8a5f3c'); w.box(bx-nx*.24, .55, bz-nz*.24, 1.9, .42, .07, rot, '#8a5f3c'); for (const o of [-.75, .75]) w.box(bx+tx*o, 0, bz+tz*o, .1, .42, .46, rot, '#2b3234'); circ(bx, bz, .7, 1); } break; } });
    for (const [x, z] of [[m[0]-9,m[1]], [m[0]+9,m[1]]]) if (ok(x, z, 1)) lamp(x, z); }

  // --- verde, lampioni, auto in sosta ---
  let LOW = false; const lamps = [], VILLA = PARKS.find(p => p.n === 'Villa Comunale').p, FOOT = ROADS.filter(r => r.k === 'f');
  function palm(x, z) { const b = tile('s', x, z), h = rr(6, 9); b.cyl(x, 0, z, .34, .22, h, 8, '#8d7456'); b.cyl(x, h-.7, z, .24, .42, .8, 8, '#a08358'); b.as(M.leaf+1, () => { for (let i = 0; i < 17; i++) { const a = i*2.4+x, L = rr(2.6, 3.6), up = i < 6 ? 1.5 : i < 12 ? .75 : .1, d = [Math.sin(a), Math.cos(a)], n = [d[1], -d[0]], k = C(['#4f7f3c','#3d6b33','#648c45'][i%3]); let p = null; for (let q = 0; q <= 4; q++) { const t = q/4, y = h+up*Math.sin(t*2.4)-t*t*(2.3-up*.7), w = .52*Math.sin(Math.min(1, t*1.15+.12)*3.0)+.03, o = [x+d[0]*L*t, y, z+d[1]*L*t], c = [o, [o[0]+n[0]*w, y-w*.55, o[2]+n[1]*w], [o[0]-n[0]*w, y-w*.55, o[2]-n[1]*w]]; if (p) { b.quad(p[0], c[0], c[1], p[1], k); b.quad(p[2], c[2], c[0], p[0], k); } p = c; } } }); circ(x, z, .45, 6); }
  function oak(x, z) { const b = tile('s', x, z), h = rr(2.7, 3.7), k = pick(['#44702f','#55803a','#3b6630','#64883f']); b.cyl(x, 0, z, .24, .15, h+1, 7, '#6b5644'); for (let i = 0; i < 3; i++) { const a = i*2.1+x, q = [x+Math.sin(a)*1.1, h+1.1, z+Math.cos(a)*1.1]; b.quad([x-.08,h-.4,z], [x+.08,h-.4,z], [q[0]+.05,q[1],q[2]], [q[0]-.05,q[1],q[2]], '#6b5644'); } b.leafy(x, h+1.9, z, 1.75, .9, k); for (let i = 0; i < 5; i++) { const a = i*1.257+z, d = rr(1, 1.5); b.leafy(x+Math.sin(a)*d, h+rr(.8,1.7), z+Math.cos(a)*d, rr(.95,1.35), .85, k); } circ(x, z, .4, 2); }
  function lamp(x, z) { if (!free(x, z, .6) || roadNear(x, z, r => r.k !== 'f')[0] < .4 || [PICK, ...DROPS].some(p => Math.hypot(x-p.x, z-p.z) < 5)) return; const b = tile('s', x, z); b.cyl(x, 0, z, .16, .08, 4.6, 6, '#20363a'); b.box(x, 4.55, z, .8, .1, .8, 0, '#20363a'); b.box(x, 5.2, z, .7, .15, .7, 0, '#20363a'); tile('l', x, z).box(x, 4.65, z, .5, .55, .5, 0, '#fff0c8'); circ(x, z, .2, 4); lamps.push([x, z]); }
  const along = (P, step, off, fn) => { let L = 0, s = step/2; for (let i = 1; i < P.length; i++) { const dx = P[i][0]-P[i-1][0], dz = P[i][1]-P[i-1][1], l = Math.hypot(dx, dz); while (s < L+l) { const t = (s-L)/l; fn(P[i-1][0]+dx*t-dz/l*off, P[i-1][1]+dz*t+dx/l*off, Math.atan2(dx, dz)); s += step; } L += l; } };
  // carrozzeria a sezioni: [z, fondo, cofano, tetto, mezza larghezza, mezza larghezza tetto]
  const CAR = { hatch: [[-1.92,.42,.7,.7,.72,.6],[-1.86,.28,.9,.98,.8,.62],[-1.55,.24,.95,1.32,.84,.6],[-.95,.22,.94,1.46,.86,.61],[-.1,.22,.92,1.47,.87,.61],[.42,.22,.9,1.36,.87,.6],[1.02,.22,.89,.92,.86,.68],[1.5,.24,.82,.82,.83,.6],[1.86,.28,.68,.68,.76,.5],[1.98,.4,.55,.55,.66,.45]],
    sedan: [[-2.16,.42,.72,.72,.72,.6],[-2.08,.28,.92,.92,.8,.6],[-1.55,.24,.95,.97,.85,.66],[-1.05,.22,.94,1.36,.87,.58],[-.4,.22,.92,1.43,.88,.6],[.2,.22,.91,1.4,.88,.6],[.98,.22,.9,.93,.87,.68],[1.6,.24,.82,.82,.84,.6],[2.02,.28,.67,.67,.76,.5],[2.12,.4,.55,.55,.66,.45]] };
  function carBody(b, x, y, z, h, col, kind = 'hatch', wheels) { const s = Math.sin(h), c = Math.cos(h), S = CAR[kind], at = (u, v, w) => [x+u*c+w*s, y+v, z-u*s+w*c], GL = '#11181d', L = S[0][0], F = S[S.length-1][0];
    b.as(M.paint, () => { const ring = q => { const [w, lo, be, to, hw, tw] = q; return [[hw*.86,lo,w],[hw,(lo+be)/2-.04,w],[hw*.97,be,w],[tw,Math.max(be, to-.05),w],[tw*.72,Math.max(be, to),w],[0,Math.max(be, to)+.015,w]]; };
      for (let i = 1; i < S.length; i++) { const A = ring(S[i-1]), B = ring(S[i]), cab = S[i-1][3]-S[i-1][2] > .2 || S[i][3]-S[i][2] > .2, slope = Math.abs(S[i][3]-S[i-1][3]) > .22 && cab;
        for (let k = 0; k < 5; k++) for (const m of [1, -1]) { const p = q => at(q[0]*m, q[1], q[2]), gl = cab && k === 2 || slope && k > 2; b.m = gl ? M.glass : M.paint; const Q = [p(A[k]), p(B[k]), p(B[k+1]), p(A[k+1])]; if (m < 0) Q.reverse(); b.quad(...Q, gl ? GL : k === 0 ? '#22262a' : col); } }
      b.m = M.paint; for (const [q, e] of [[S[0], -1], [S[S.length-1], 1]]) { const R = ring(q); for (let k = 0; k < 5; k++) b.quad(at(R[k][0],R[k][1],R[k][2]), at(-R[k][0],R[k][1],R[k][2]), at(-R[k+1][0],R[k+1][1],R[k+1][2]), at(R[k+1][0],R[k+1][1],R[k+1][2]), k ? col : '#22262a'); } });
    const bx = (u, v, w, a, e, d, k) => { const p = at(u, v, w); b.box(p[0], p[1], p[2], a, e, d, h, k); };
    for (const m of [1, -1]) { bx(m*.55, .56, F-.14, .3, .13, .12, '#fff9e2'); bx(m*.62, .66, L+.05, .22, .15, .1, '#c01818'); b.as(M.paint, () => bx(m*.95, .88, .62, .16, .12, .1, col)); bx(m*.875, .75, -.25, .02, .03, .16, '#30343a'); }
    bx(0, .33, F-.03, .95, .14, .06, '#15181a'); bx(0, .52, L-.02, .44, .11, .04, '#f2f2ee'); bx(0, .4, F+.02, .4, .1, .03, '#f2f2ee');
    if (wheels) for (const m of [1, -1]) for (const w of [F*.64, L*.66]) { const n = 10, R = .31, P = (a, r, u) => at(m*u, .31+Math.cos(a)*r, w+Math.sin(a)*r); for (let i = 0; i < n; i++) { const a = i/n*6.2832, e = (i+1)/n*6.2832; b.quad(P(a,R,.68), P(e,R,.68), P(e,R,.875), P(a,R,.875), '#161718'); b.quad(P(a,R,.875), P(e,R,.875), P(e,.19,.875), P(a,.19,.875), '#1b1c1e'); b.tri(P(a,.19,.86), P(e,.19,.86), P(0,0,.88), C(i%2 ? '#a9afb4' : '#7e858b')); } } }
  function parked(x, z, h) { const s = Math.sin(h), c = Math.cos(h); carBody(tile('p', x, z), x, 0, z, h+(rnd() < .5 ? Math.PI : 0), pick(['#e9e9e6','#e9e9e6','#8b979c','#27445c','#8f2f28','#1f2429','#b9bfc4','#5d6468']), rnd() < .7 ? 'hatch' : 'sedan', true); for (const v of [-1, 0, 1]) circ(x+v*1.15*s, z+v*1.15*c, .85, 1.4); }
  function greenery() {
    for (const s of SQUARES) if (PZ.includes(s.n)) piazza(s);
    for (const k of PARKS) { if (!play(...mid(k.p))) continue; const A = areaOf(k.p), V = k.p === VILLA, xs = k.p.map(p => p[0]), zs = k.p.map(p => p[1]), N = Math.min(V ? 260 : 70, A/75), E = [...k.p, k.p[0]]; let n = 0;
      for (let t = 0; t < N*8 && n < N; t++) { const x = rr(Math.min(...xs), Math.max(...xs)), z = rr(Math.min(...zs), Math.max(...zs)); if (!inPoly(x, z, k.p) || lineD(x, z, E) < 2.5 || roadNear(x, z)[0] < 1.6 || !free(x, z, 2.6) || [PICK, ...DROPS].some(p => Math.hypot(x-p.x, z-p.z) < 7)) continue; rnd() < .3 ? palm(x, z) : oak(x, z); n++; } }
    for (const r of ROADS) { const m = mid(r.p); if (!play(...m, 60)) continue;
      if (r.k === 'f') { if (inPoly(...m, VILLA)) along(r.p, 24, 2, lamp); continue; }
      along(r.p, 32, r.w/2+.7, lamp);
      if (/Vittorio Emanuele|Cavour|Colombo/.test(r.n)) for (const s of [1, -1]) along(r.p, 14, s*(r.w/2+1.6), (x, z) => play(x, z, 30) && roadNear(x, z)[0] > .8 && free(x, z, 1) && (/Colombo/.test(r.n) ? palm : oak)(x, z));
      if (!old(...m) && 'mtr'.includes(r.k)) for (const s of [1, -1]) along(r.p, 5.2, s*(r.w/2+.75), (x, z, h) => { if (rnd() < (LOW ? .24 : .4) && play(x, z, 20) && roadNear(x, z, q => q !== r)[0] > 3.5 && free(x, z, 1) && lineD(x, z, COAST) > 4 && !SQUARES.some(s => inPoly(x, z, s.p) || lineD(x, z, [...s.p, s.p[0]]) < 2.2) && !(x > 150 && inPoly(x, z, LOWP)) && !inFort(x, z) && [PICK, ...DROPS].every(p => Math.hypot(x-p.x, z-p.z) > 11)) parked(x, z, h); });
    }
    along(COAST.filter(p => play(p[0], p[1], 30)), 28, 3.5, lamp);
    // tavolini lungo il porto e nelle piazze
    const tab = (x, z) => { if (!free(x, z, 1.1) || roadNear(x, z, r => r.k !== 'f')[0] < 1 || [PICK, ...DROPS].some(p => Math.hypot(x-p.x, z-p.z) < 9)) return; const b = tile('s', x, z), k = pick(['#f7f1e6','#e4572e','#1f7a8c','#f2b544']); b.cyl(x, 0, z, .05, .05, 2.6, 5, '#5b4636'); b.cyl(x, 2.3, z, 1.7, .05, .8, 8, k); b.cyl(x, .7, z, .55, .55, .06, 8, '#fff'); for (const a of [0, 2.1, 4.2]) b.box(x+Math.sin(a)*.95, 0, z+Math.cos(a)*.95, .42, .5, .42, a, '#7d5a3c'); circ(x, z, .8, 1); };
    for (const s of SQUARES) { const xs = s.p.map(p => p[0]), zs = s.p.map(p => p[1]), n = Math.min(9, areaOf(s.p)/110), E = [...s.p, s.p[0]]; for (let i = 0, t = 0; i < n && t < 60; t++) { const x = rr(Math.min(...xs), Math.max(...xs)), z = rr(Math.min(...zs), Math.max(...zs)); if (play(x, z) && inPoly(x, z, s.p) && lineD(x, z, E) < 5 && lineD(x, z, E) > 1.6) { tab(x, z); i++; } } }
    const m = tile('s', PICK.x, PICK.z); for (let i = 0; i < 12; i++) m.box(PICK.fx+rr(-1,1), Math.floor(i/6)*.45, PICK.fz+rr(-1.4,1.4), .9, .42, .6, rr(0,3), pick(['#2d7dd2','#f7f7f2','#e4572e']));
  }

  // --- texture del suolo (una sola, usata anche per la minimappa) ---
  function ground(max) {
    const c = document.createElement('canvas'), S = max/(X1-X0); c.width = max; c.height = Math.round((Z1-Z0)*S); const g = c.getContext('2d');
    g.scale(S, S); g.translate(-X0, -Z0); g.lineJoin = g.lineCap = 'round';
    const line = (P, w, k, d) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.lineWidth = w; g.strokeStyle = k; g.setLineDash(d || []); g.stroke(); g.setLineDash([]); };
    const poly = (P, k) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = k; g.fill(); };
    g.fillStyle = '#d6c5ac'; g.fillRect(X0, Z0, X1-X0, Z1-Z0);
    for (let i = 0; i < 30000; i++) { g.fillStyle = pick(['rgba(255,244,224,.28)','rgba(140,112,82,.13)','rgba(190,160,130,.2)']); g.fillRect(rr(X0,X1), rr(Z0,Z1), 1.6, 1.1); }
    for (const b of BEACH) poly(b, '#ecd9ae');
    for (const s of SQUARES) { poly(s.p, '#ead9bf'); line([...s.p, s.p[0]], .5, '#d2bd9d'); if (PZ.includes(s.n)) { // disegno del lastricato
      g.save(); poly(s.p, '#efe4d1'); g.clip(); const m = mid(s.p), a = Math.atan2(s.p[1][1]-s.p[0][1], s.p[1][0]-s.p[0][0]); g.translate(...m); g.rotate(a); for (let u = -72; u < 72; u += 6) for (let v = -72; v < 72; v += 6) if ((u+v)/6 & 1) { g.fillStyle = '#ddcdb2'; g.fillRect(u, v, 6, 6); } g.fillStyle = '#9c8f7d'; for (let u = -72; u <= 72; u += 12) { g.fillRect(u-.25, -72, .5, 144); g.fillRect(-72, u-.25, 144, .5); } g.restore(); line([...s.p, s.p[0]], 1.8, '#9c8f7d'); line([...s.p, s.p[0]], .9, '#f4ead9'); } }
    for (const p of PARKS) { poly(p.p, '#7fa552'); g.save(); g.clip(); const xs = p.p.map(q => q[0]), zs = p.p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), e = Math.min(...zs), f = Math.max(...zs); for (let i = 0; i < (b-a)*(f-e)/14; i++) { g.fillStyle = pick(['#8fb55d','#709748','#86ab55']); g.beginPath(); g.arc(rr(a,b), rr(e,f), rr(.5,2.2), 0, 7); g.fill(); } g.restore(); line([...p.p, p.p[0]], 1.6, '#efe0c7'); }
    line(COAST, 5, '#e9dabf');
    const D = ROADS.filter(r => r.k !== 'f'), stone = r => r.st === 1 || r.st === 2 && (r.k === 'p' || old(...mid(r.p))), col = r => stone(r) ? '#b9ad9c' : '#5c5b5c';
    for (const [w, a] of [[5,.05],[3.4,.06],[2.2,.08],[1.1,.1]]) for (const h of HS) if (!'rbx'.includes(h.t)) line([...h.P, h.P[0]], w, `rgba(60,42,26,${a})`);
    for (const r of FOOT) line(r.p, r.w, '#e2d3ba');
    for (const r of D) line(r.p, r.w+3.2, 'rgba(226,214,194,.75)'); for (const r of D) line(r.p, r.w+.62, '#8f8679'); for (const r of D) line(r.p, r.w+.42, '#f3ecdf');
    for (const w of 'psrtm') for (const r of D) if (r.k === w) line(r.p, r.w, col(r));
    for (const r of D) if ('mt'.includes(r.k) && !r.o && !stone(r)) line(r.p, .2, '#f4efe4', [3, 4]);
    // strisce pedonali agli incroci
    const deg = new Map(); for (const r of D) r.p.forEach((p, i) => { const k = p.join(), e = deg.get(k) || { p, n: 0, l: [] }; for (const j of [i-1, i+1]) if (r.p[j]) { e.n++; e.l.push([r.p[j], r]); } deg.set(k, e); });
    for (const e of deg.values()) if (e.n > 2) for (const [q, r] of e.l) { if (stone(r) || !'mtr'.includes(r.k)) continue; const dx = q[0]-e.p[0], dz = q[1]-e.p[1], l = Math.hypot(dx, dz); if (l < 14 || rnd() < .35) continue; g.save(); g.translate(e.p[0]+dx/l*7, e.p[1]+dz/l*7); g.rotate(Math.atan2(dz, dx)); g.fillStyle = '#f7f2e8'; for (let i = -r.w/2+.4; i < r.w/2-.3; i += 1.1) g.fillRect(-1.3, i, 2.6, .55); g.restore(); }
    return c;
  }
  function minimap(src) {
    const c = document.createElement('canvas'); c.width = X1-X0; c.height = Z1-Z0; const g = c.getContext('2d'), path = P => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
    g.fillStyle = '#2b8c9e'; g.fillRect(0, 0, c.width, c.height); g.translate(-X0, -Z0); path(LAND); g.save(); g.clip(); g.drawImage(src, X0, Z0, X1-X0, Z1-Z0); g.restore();
    for (const h of HS) { if ('rbx'.includes(h.t)) continue; path(h.P); const m = 'KScF'.includes(h.t); g.fillStyle = m ? '#fff6e8' : '#b39474'; g.fill(); if (m) { g.strokeStyle = '#8a4b2f'; g.lineWidth = 1.2; g.stroke(); } }
    g.strokeStyle = '#efe0c7'; g.lineWidth = 2; for (const p of PIERS) { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }
    return c;
  }
  const shapeMesh = (P, mat, y) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI/2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i)-X0)/(X1-X0), 1-(p.getZ(i)-Z0)/(Z1-Z0)); const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; return m; };

  // --- percorsi del traffico: giri chiusi sulle vie vere, rispettando i sensi unici ---
  function loops(count) {
    const G = new Map(), node = p => { const k = p.join(); return G.get(k) || (G.set(k, { p, out: [] }), G.get(k)); };
    for (const r of ROADS) { if (!DRIVE(r)) continue; let run = []; const flush = () => { for (let i = 1; i < run.length; i++) { const a = node(run[i-1]), b = node(run[i]); if (r.o >= 0) a.out.push({ b, r }); if (r.o <= 0) b.out.push({ b: a, r }); } run = []; };
      for (const p of r.p) { if (play(p[0], p[1], 60) && !tunnel(p[0], p[1])) run.push(p); else flush(); } flush(); }
    const all = [...G.values()], res = [];
    for (let t = 0; t < 900 && res.length < count; t++) {
      const s = pick(all); let c = s, prev = null, L = 0; const path = []; 
      while (L < 900 && c.out.length) { const o = c.out.filter(e => e.b !== prev), e = pick(o.length ? o : c.out); if (!o.length) break; path.push([c, e]); L += Math.hypot(e.b.p[0]-c.p[0], e.b.p[1]-c.p[1]); prev = c; c = e.b; }
      if (L < 900) continue; const from = new Map([[c, null]]), Q = [c]; let ok = false; for (let i = 0; i < Q.length && !ok; i++) for (const e of Q[i].out) if (!from.has(e.b) && !(Q[i] === c && e.b === prev)) { from.set(e.b, [Q[i], e]); Q.push(e.b); if (e.b === s) { ok = true; break; } }
      if (!ok) continue; const back = []; for (let n = s; from.get(n); n = from.get(n)[0]) back.unshift(from.get(n)); const o = [];
      for (const [a, e] of [...path, ...back]) { const dx = e.b.p[0]-a.p[0], dz = e.b.p[1]-a.p[1], l = Math.hypot(dx, dz), off = e.r.o ? 0 : e.r.w*.22; for (let q = 0; q < l; q++) o.push([a.p[0]+dx*q/l-dz/l*off, a.p[1]+dz*q/l+dx/l*off]); }
      const P = o.map((_, i) => { let x = 0, z = 0; for (let j = -4; j <= 4; j++) { const q = o[(i+j+o.length)%o.length]; x += q[0]/9; z += q[1]/9; } return [x, z]; });
      if (P.filter(p => near(p[0], p[1]).some(c => c.P ? inPoly(p[0], p[1], c.P) : c.a && segD(p[0], p[1], c.a, c.b) < .95)).length > 2) continue; res.push(P);
    }
    return res;
  }

  // cielo riflesso e ora del giorno, condivisi da tutti i materiali
  const ENV = { eTop: { value: new THREE.Color() }, eHor: { value: new THREE.Color() }, eNight: { value: 0 }, eSun: { value: new THREE.Vector3(0, 1, 0) }, eSc: { value: new THREE.Color() } };
  const NOISE = `varying vec3 gW;varying vec3 gN;uniform vec3 eTop,eHor,eSun,eSc;uniform float eNight;
    float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*57.31);}
    float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
    vec3 gSky(vec3 d){vec3 c=mix(eHor,eTop,pow(clamp(d.y*1.4,0.,1.),.6));c=mix(eHor*vec3(.42,.38,.34),c,smoothstep(-.12,.06,d.y));return c+eSc*pow(max(dot(d,eSun),0.),180.)*2.;}`;
  const VS = v => v.replace('#include <common>', '#include <common>\nvarying vec3 gW;varying vec3 gN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngW=(modelMatrix*vec4(position,1.)).xyz;gN=mat3(modelMatrix)*normal;');
  function surface(mat) { mat.onBeforeCompile = s => { Object.assign(s.uniforms, ENV); s.vertexShader = VS(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n'+NOISE).replace('#include <color_fragment>', `
      vec3 kc=vColor.rgb;float kid=floor(vColor.a*255./30.);vec3 kn=normalize(gN);vec3 kv=normalize(cameraPosition-gW);if(dot(kn,kv)<0.)kn=-kn;
      float kd=length(cameraPosition-gW),kf=1.-smoothstep(25.,110.,kd),ks=0.;float ku=dot(gW.xz,normalize(vec2(kn.z,-kn.x)+1e-5));
      if(kid==7.||kid==6.){ // conci di pietra o intonaco
        if(abs(kn.y)<.6){float st=1.-smoothstep(.2,1.6,gW.y),big=gn(vec2(ku*.35,gW.y*.22)),str=gn(vec2(ku*2.3,gW.y*.12));
          if(kid==7.){float row=floor(gW.y/.42);float bu=ku/.92+gh(vec2(row,3.))*7.;vec2 bf=abs(vec2(fract(bu),fract(gW.y/.42))-.5);
            float jt=max(smoothstep(.478,.496,bf.x),smoothstep(.455,.49,bf.y));kc*=1.+kf*((gh(vec2(floor(bu),row))-.5)*.2-jt*.3+(gn(vec2(ku,gW.y)*8.)-.5)*.16);}
          else kc*=1.+kf*((gn(vec2(ku,gW.y)*5.)-.5)*.09+(gh(floor(vec2(ku,gW.y)*36.))-.5)*.05);
          kc*=.84+.2*big+.12*str;kc=mix(kc,kc*vec3(.74,.7,.66),st*(.45+.5*gn(vec2(ku*1.4,gW.y*2.))));}
        else kc*=.9+.2*gn(gW.xz*.8);}
      else if(kid==5.){kc*=.78+.3*gn(gW.xz*.5)+.12*gn(gW.xz*4.);}
      else if(kid==4.){float lf=gn(gW.xy*7.+gW.z*5.)*.55+gn(gW.zy*13.+gW.x*9.)*.45;
        if(vColor.a<.531&&kd<90.&&lf<.62*pow(1.-max(dot(kn,kv),0.),1.6))discard;kc*=.5+1.05*lf;kc*=.8+.3*clamp(kn.y+.4,0.,1.);}
      else if(kid==3.||kid==0.){float fr=pow(1.-max(dot(kn,kv),0.),4.);ks=kid==0.?.16+.7*fr:.045+.5*fr;}
      else if(kid==2.){float lv=fract(gW.y/.085);kc*=1.-kf*.42*smoothstep(.5,.95,lv);kc*=.88+.24*gn(vec2(ku*3.,gW.y*1.5));}
      else if(kid==1.){float br=abs(fract(ku/.13)-.5);if(br>.13&&kd<70.)discard;if(kd>=70.&&gh(floor(gl_FragCoord.xy))>.35)discard;}
      diffuseColor.rgb*=kc;`).replace('#include <opaque_fragment>', 'if(ks>0.){vec3 rc=gSky(reflect(-kv,kn));rc=mix(rc,vec3(dot(rc,vec3(.3,.5,.2))),.55);outgoingLight=mix(outgoingLight,rc,ks);}\n#include <opaque_fragment>'); }; return mat; }
  // vetri: di giorno riflettono il cielo, di notte alcune stanze sono accese
  function glazing(mat) { mat.onBeforeCompile = s => { Object.assign(s.uniforms, ENV); s.vertexShader = VS(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n'+NOISE).replace('#include <color_fragment>', `
      vec3 kn=normalize(gN),kv=normalize(cameraPosition-gW);if(dot(kn,kv)<0.)kn=-kn;float ku=dot(gW.xz,normalize(vec2(kn.z,-kn.x)+1e-5)),rm=gh(floor(vec2(ku*.8,gW.y/3.6))),lit=step(.3,vColor.r);
      vec3 wob=vec3(gn(vec2(ku*2.,gW.y*2.))-.5,gn(vec2(ku*2.+9.,gW.y*2.))-.5,0.)*.05;float fr=pow(1.-max(dot(kn,kv),0.),3.);
      vec3 inn=mix(vec3(.018,.022,.028),vec3(.34,.31,.27),step(.62,rm)*.55*(.75+.25*sin(ku*42.)))*(1.-eNight*.93);
      vec3 day=mix(inn,gSky(reflect(-kv,normalize(kn+wob))),.2+.65*fr);diffuseColor.rgb=mix(day,vColor.rgb*(.55+.45*rm),lit*eNight);`); }; return mat; }

  function build(scene, lowRes) { LOW = lowRes;
    // collisioni e sottopassi
    for (const h of HS) if (!'rbTFx'.includes(h.t) && play(...h.c, 60)) polyCol(h.P, h.y+h.h);
    levels();
    const arches = []; for (const r of ROADS) for (let i = 1; i < r.p.length; i++) { const a = r.p[i-1], b = r.p[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]); if (!play(...a, 40) || !l) continue; let s0 = -1; const n = Math.ceil(l), at = q => [a[0]+(b[0]-a[0])*q/n, a[1]+(b[1]-a[1])*q/n]; for (let q = 0; q <= n+1; q++) { const p = at(Math.min(q, n)), ins = q <= n && inBuilding(...p) && !(p[0] > 240 && inFort(...p)); if (ins && s0 < 0) { s0 = q; } if (!ins && s0 >= 0) { const w = Math.min(2.6, r.w/2+.4), e0 = at(s0-2.4), e1 = at(Math.min(q, n)+1.4), t = [e0, e1, w]; for (let x = Math.floor((Math.min(e0[0],e1[0])-w)/CS); x <= Math.floor((Math.max(e0[0],e1[0])+w)/CS); x++) for (let z = Math.floor((Math.min(e0[1],e1[1])-w)/CS); z <= Math.floor((Math.max(e0[1],e1[1])+w)/CS); z++) { const k = x+','+z; TUN.has(k) ? TUN.get(k).push(t) : TUN.set(k, [t]); } const dx = (b[0]-a[0])/l, dz = (b[1]-a[1])/l; if (s0 > 0) arches.push([at(s0-1), at(s0), -dx, -dz, w]); if (q <= n) arches.push([at(q), at(q-1), dx, dz, w]); s0 = -1; } } }
    for (const o of [PICK, ...DROPS]) { const s = snap(o.x, o.z); if (Math.hypot(s.x-o.x, s.z-o.z) < 60) { o.x = s.x; o.z = s.z; } o.h = s.h; }
    { const nx = Math.cos(PICK.h), nz = -Math.sin(PICK.h); PICK.fx = PICK.x+nx*5; PICK.fz = PICK.z+nz*5; if (!free(PICK.fx, PICK.fz, 1.2)) { PICK.fx = PICK.x-nx*5; PICK.fz = PICK.z-nz*5; } }
    monuments(); for (const h of HS) { building(h); if (h.id === CRM) carmine(h); else if (h.t === 'c' && !h.far) church(h); } banchina(); for (const x of [249, 262]) if (free(x, 59.4, .5)) palm(x, 59.4);
    for (const [o, i, nx, nz, w] of arches) { let p = o; for (let t = 0; t <= 10; t++) { const q = [o[0]+(i[0]-o[0])*t/10, o[1]+(i[1]-o[1])*t/10]; if (inBuilding(...q)) break; p = q; } tile('s', ...p).panel(p[0], 0, p[1], nx, nz, w*2, 2.5, '#5a4a3c', 1); }
    greenery();
    const src = ground(lowRes ? 3072 : 4096), tex = new THREE.CanvasTexture(src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const gm = new THREE.MeshLambertMaterial({ map: tex });
    gm.onBeforeCompile = s => { // lastre di pietra, grana dell'asfalto ed erba da vicino
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gW;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gW;float gh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}').replace('#include <map_fragment>', `#include <map_fragment>
        if(gW.x<${X0}.||gW.x>${X1}.||gW.z<${Z0}.||gW.z>${Z1}.)diffuseColor.rgb=vec3(.52,.44,.3);
        float gd=1.-smoothstep(12.,60.,length(gW-cameraPosition));if(gd>0.){vec3 q=diffuseColor.rgb;float stone=smoothstep(.2,.32,q.r)*step(q.g,q.r);
        vec2 u=gW.xz/vec2(1.3,.75);u.x+=.5*mod(floor(u.y),2.);vec2 f=abs(fract(u)-.5);float jt=max(smoothstep(.465,.49,f.x),smoothstep(.44,.48,f.y));
        float grass=step(q.r*1.08,q.g),asp=(1.-stone)*(1.-grass);vec2 id=floor(u);
        diffuseColor.rgb*=1.+gd*stone*((gh(id)-.5)*.2-jt*.34+(gn(gW.xz*9.)-.5)*.16);
        diffuseColor.rgb*=1.+gd*asp*((gh(floor(gW.xz*28.))-.5)*.3+(gn(gW.xz*3.)-.5)*.12);
        diffuseColor.rgb*=1.+gd*grass*((gn(gW.xz*14.)-.5)*.7+(gh(floor(gW.xz*30.))-.5)*.3);}
        diffuseColor.rgb*=.86+.28*gn(gW.xz*.35)*gn(gW.xz*.09+7.)+.1*gn(gW.xz*1.3);`); };
    const zone = (p, q) => Math.max(p[0], q[0]) > 140 && Math.min(p[1], q[1]) < 164 && Math.max(p[1], q[1]) > -236, relief = (P, h) => { const pos = [], uv = [], idx = [], K = new Map(); for (const t of refine(triang(P), 5, zone)) { const [a, b, c] = t, up = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) < 0; for (const p of up ? t : [a, c, b]) { const k = p[0].toFixed(3)+','+p[1].toFixed(3); if (!K.has(k)) { K.set(k, pos.length/3); pos.push(p[0], h(...p), p[1]); uv.push((p[0]-X0)/(X1-X0), 1-(p[1]-Z0)/(Z1-Z0)); } idx.push(K.get(k)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, gm); m.receiveShadow = true; scene.add(m); };
    relief([...COAST.slice(0, LO), ...RIM, ...COAST.slice(HI+1), [COAST[0][0], CE[1]]], hUp); relief([...COAST.slice(LO, HI+1), ...RIM.slice(1, -1).reverse()], () => 0);
    const fm = new THREE.MeshLambertMaterial({ color: '#a9a676' }), A = COAST[0];
    for (const P of [[[-2600,A[1]-700],A,[A[0],CE[1]],[-2600,CE[1]]], [[-2600,CE[1]],CE,[CE[0]+1100,CE[1]+900],[CE[0]+1100,2600],[-2600,2600]]]) scene.add(shapeMesh(P, fm, -.02));
    // muro della banchina, pontili, scogli
    const q = new Batch(); for (let i = 1; i < COAST.length; i++) for (const [a, b] of zone(COAST[i-1], COAST[i]) ? steps(COAST[i-1], COAST[i], 5) : [[COAST[i-1], COAST[i]]]) { const h = i > LO && i <= HI ? () => 0 : hUp, ha = h(...a), hb = h(...b); q.m = Math.max(ha, hb) > 2 ? M.stone : M.plain; q.quad([b[0],-4,b[1]], [a[0],-4,a[1]], [a[0],ha+.02,a[1]], [b[0],hb+.02,b[1]], '#8d7a62', '#e7d4b6'); } q.m = M.plain;
    for (let i = 1; i < RIM.length; i++) for (const [a, b] of steps(RIM[i-1], RIM[i], 4)) { rampart(q, a, b, () => -.1, v => hUp(...v), i === GAP+2 || hUp(...a) < .7 ? 0 : 1, 1, '#dbcaab');
      if (i !== GAP+2 && Math.min(hUp(...a), hUp(...b)) > 1) { const l = Math.hypot(b[0]-a[0], b[1]-a[1]), nx = -(b[1]-a[1])/l, nz = (b[0]-a[0])/l, w = (p, y, o) => [p[0]+nx*o, hUp(...p)+y, p[1]+nz*o]; q.quad(w(b,-.5,0), w(a,-.5,0), w(a,-.3,.2), w(b,-.3,.2), '#bba98a'); q.quad(w(b,-.3,.2), w(a,-.3,.2), w(a,-.1,.2), w(b,-.1,.2), '#efe2c8'); q.quad(w(b,-.1,.2), w(a,-.1,.2), w(a,-.05,0), w(b,-.05,0), '#efe2c8'); } }
    { const A = rampEdge(1), B = rampEdge(-1), v = p => [p[0], p[2]+.04, p[1]]; for (let i = 1; i < A.length; i++) { q.quad(v(A[i-1]), v(A[i]), v(B[i]), v(B[i-1]), '#77736f'); for (const [E, s] of [[A, -1], [B, 1]]) { const y = p => p[2] ?? 0; rampart(q, E[i-1], E[i], () => -.1, y, y(E[i]) > .5 ? .9 : .02, s); } } }
    for (const p of PIERS) for (let i = 1; i < p.length; i++) { const a = p[i-1], b = p[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]), r = Math.atan2(b[0]-a[0], b[1]-a[1]); q.box((a[0]+b[0])/2, -.22, (a[1]+b[1])/2, 2.8, .24, l+1.4, r, '#b98f62'); for (let s = 3; s < l; s += 9) q.cyl(a[0]+(b[0]-a[0])*s/l, -3, a[1]+(b[1]-a[1])*s/l, .22, .22, 2.8, 6, '#6d5a48'); }
    const harbor = (x, z) => x > -80 && x < 232 && z > -215 && z < 180;
    for (let i = 0; i < 420; i++) { const k = 1+Math.floor(rnd()*(COAST.length-2)), a = COAST[k], b = COAST[k+1]; if (!play(...a, 60) || harbor(...a)) continue; const t = rnd(), l = Math.hypot(b[0]-a[0], b[1]-a[1]), o = rr(.5, 6); q.blob(a[0]+(b[0]-a[0])*t+(b[1]-a[1])/l*o, -1.4, a[1]+(b[1]-a[1])*t-(b[0]-a[0])/l*o, rr(.8,2.6), .7, pick(['#cdb898','#b7a183','#dcc9aa'])); }
    const side = THREE.DoubleSide, mats = { s: surface(new THREE.MeshLambertMaterial({ vertexColors: true, side })), g: glazing(new THREE.MeshBasicMaterial({ vertexColors: true })), l: new THREE.MeshBasicMaterial({ vertexColors: true }) }; mats.b = mats.d = mats.p = mats.s;
    const det = [], add = (b, k) => { if (!b.p.length) return; const m = new THREE.Mesh(b.geo(), mats[k]); m.castShadow = k === 's' || k === 'p'; m.receiveShadow = k !== 'g' && k !== 'l'; m.matrixAutoUpdate = false; scene.add(m); if ('dgp'.includes(k)) det.push([m, b.cx, b.cz]); };
    add(q, 's'); for (const k in tiles) { add(tiles[k], k[0]); delete tiles[k]; }
    const R = lowRes ? 230 : 380; // finestre e balconi solo vicino a chi guarda
    return { mats, mini: minimap(src), detail: (x, z) => { for (const d of det) d[0].visible = Math.hypot(d[1]-x, d[2]-z) < R; } };
  }
  return { H, groundAt, LOWP, inFort, fortTop, fence, build, loops, ENV, surface, carBody, M, inBuilding, COAST, LAND, ROADS, PLACES, PICK, DROPS, PIERS, Batch, inLand, inPoly, resolve, solidAt, free, circ, lineD, snap, street, roadNear, play, rr, pick, rnd, lamps, houses: HS, X0, X1, Z0, Z1 };
})();
