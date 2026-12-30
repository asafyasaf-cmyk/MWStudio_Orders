// MW Studio – sheet nesting. Runs in a Web Worker (new Worker('nest.js')) and, for the first quick answer, on the page itself.
// q = {W,H,margin,gap,types:[{w,h,pts:[[x,y]…],holes:[[[x,y]…]…],qty,ang?}]} in mm; every part starts at its own 0,0.
// ang = the only turns allowed for the part ([0,180] or [90,270]), when all parts must follow the grain of the sheet.
// Answer: {sheets:[[ [type, x, y, angle], … ], …], score}. x,y = lower-left corner of the turned part on the sheet; angle in degrees: quarter turns,
// and turns that lay a slanted side of the part along the sheet.
// q.sizes = [[W,H]…]: the sheets that can be used. Then the sizes are chosen here, and one order may use several: the arrangement that takes the least
// sheet metal wins, then the one with fewer sheets, then the one with the largest whole leftover. Every sheet of the answer carries its size: sheet.z = [W,H].
// Two methods, the better result wins: rectangles (exact spacing) and true shape (parts go into each other's hollows and openings).
(function (root) {
  const now = () => (root.performance || Date).now();
  // ---------- rectangles: MaxRects with several placing rules ----------
  function mrInsert(bin, w, h, rule, ang) {
    let best = null;
    for (const r of bin.free) for (const [ww, hh, rot] of [[w, h, 0], [h, w, 1]]) { if (ang && (ang[0] ? 1 : 0) !== rot) continue;
      if (ww > r.w + 1e-6 || hh > r.h + 1e-6) continue;
      const a = r.w - ww, b = r.h - hh;
      const [s1, s2] = rule === 1 ? [Math.max(a, b), Math.min(a, b)] : rule === 2 ? [r.w * r.h - ww * hh, Math.min(a, b)] : rule === 3 ? [r.x + ww, r.y] : rule === 4 ? [r.y + hh, r.x] : [Math.min(a, b), Math.max(a, b)];
      if (!best || s1 < best.s1 - 1e-9 || (Math.abs(s1 - best.s1) < 1e-9 && s2 < best.s2)) best = { x: r.x, y: r.y, w: ww, h: hh, rot, s1, s2 };
    }
    if (!best) return null;
    const nf = [];
    for (const r of bin.free) {
      if (best.x >= r.x + r.w || best.x + best.w <= r.x || best.y >= r.y + r.h || best.y + best.h <= r.y) { nf.push(r); continue; }
      if (best.x > r.x) nf.push({ x: r.x, y: r.y, w: best.x - r.x, h: r.h });
      if (best.x + best.w < r.x + r.w) nf.push({ x: best.x + best.w, y: r.y, w: r.x + r.w - best.x - best.w, h: r.h });
      if (best.y > r.y) nf.push({ x: r.x, y: r.y, w: r.w, h: best.y - r.y });
      if (best.y + best.h < r.y + r.h) nf.push({ x: r.x, y: best.y + best.h, w: r.w, h: r.y + r.h - best.y - best.h });
    }
    const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    bin.free = nf.filter((a, i) => !nf.some((b, j) => j !== i && inside(a, b) && (j < i || !inside(b, a))));
    return best;
  }
  function rects(q, order, rule) {
    const g = q.gap, m = q.margin, UW = q.W - 2 * m + g, UH = q.H - 2 * m + g, bins = [];
    for (const t of order) {
      const T = q.types[t], w = T.w + g, h = T.h + g; let from = 0; // a type that did not fit a sheet will not fit it later either
      for (let i = 0; i < T.qty; i++) {
        let pl = null, k = from;
        for (; k < bins.length; k++) { pl = mrInsert(bins[k], w, h, rule, T.ang); if (pl) break; }
        if (!pl) { bins.push({ free: [{ x: 0, y: 0, w: UW, h: UH }], used: [] }); k = bins.length - 1; pl = mrInsert(bins[k], w, h, rule, T.ang); if (!pl) return null; }
        from = k; bins[k].used.push([t, m + pl.x, m + pl.y, pl.rot ? 90 : 0]);
      }
    }
    return bins.map(b => b.used);
  }
  // ---------- true shape ----------
  const turn = (p, a, w, h) => a === 90 ? [h - p[1], p[0]] : a === 180 ? [w - p[0], h - p[1]] : a === 270 ? [p[1], w - p[0]] : p;
  function segDist2(px, py, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let u = l ? ((px - a[0]) * dx + (py - a[1]) * dy) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const x = a[0] + u * dx - px, y = a[1] + u * dy - py; return x * x + y * y; }
  function hits(a, b, x0, y0, x1, y1) { // segment against a square
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
      if (Math.abs(p) < 1e-12) { if (q < 0) return false; } else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    }
    return true;
  }
  // grid cells (size r) closer than `grow` to the shape, as runs along y for every column x. Any cell that is only partly covered counts.
  function mask(rings, w, h, r, grow) {
    const pad = grow ? Math.ceil(grow / r) + 1 : 0, nx = Math.ceil(w / r - 1e-6) + 2 * pad, ny = Math.ceil(h / r - 1e-6) + 2 * pad, M = new Uint8Array(nx * ny), e = .01, lim = Math.max(0, grow - e), lim2 = lim * lim;
    for (const R of rings) for (let i = 0; i < R.length; i++) {
      const A = R[i], B = R[(i + 1) % R.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.ceil(L / (12 * r)));
      for (let k = 0; k < n; k++) {
        const a = [A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n], b = [A[0] + (B[0] - A[0]) * (k + 1) / n, A[1] + (B[1] - A[1]) * (k + 1) / n];
        const cx0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - grow) / r) + pad), cx1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0]) + grow) / r) + pad), cy0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - grow) / r) + pad), cy1 = Math.min(ny - 1, Math.floor((Math.max(a[1], b[1]) + grow) / r) + pad);
        for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
          const o = cx * ny + cy; if (M[o]) continue;
          const x0 = (cx - pad) * r + e, y0 = (cy - pad) * r + e, x1 = x0 + r - 2 * e, y1 = y0 + r - 2 * e;
          if (hits(a, b, x0, y0, x1, y1)) { M[o] = 1; continue; }
          if (!lim) continue;
          const sq = (p) => { const dx = Math.max(x0 - p[0], 0, p[0] - x1), dy = Math.max(y0 - p[1], 0, p[1] - y1); return dx * dx + dy * dy; };
          if (Math.min(sq(a), sq(b), segDist2(x0, y0, a, b), segDist2(x1, y0, a, b), segDist2(x0, y1, a, b), segDist2(x1, y1, a, b)) < lim2) M[o] = 1;
        }
      }
    }
    for (let cx = 0; cx < nx; cx++) { // inside, by crossings along the column centre
      const x = (cx - pad + .5) * r + 1e-7, c = [];
      for (const R of rings) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if ((a[0] > x) !== (b[0] > x)) c.push(a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1])); }
      c.sort((a, b) => a - b);
      for (let i = 0; i + 1 < c.length; i += 2) { const s = Math.max(0, Math.ceil(c[i] / r - .5) + pad), f = Math.min(ny - 1, Math.floor(c[i + 1] / r - .5) + pad); if (f >= s) M.fill(1, cx * ny + s, cx * ny + f + 1); }
    }
    const cols = [];
    for (let cx = 0; cx < nx; cx++) { const s = []; let y = 0; const o = cx * ny; while (y < ny) { while (y < ny && !M[o + y]) y++; if (y >= ny) break; const a = y; while (y < ny && M[o + y]) y++; s.push(a - pad, y - 1 - pad); } cols.push(s); }
    return { pad, cols, nx, ny };
  }
  // positions of A (corner cell) that would come too close to Q, relative to Q's corner cell: runs along y per column
  function noFit(Q, A) {
    const X0 = -Q.pad - (A.nx - 1), nX = Q.nx + A.nx - 1, lo = -Q.pad - (A.ny - 1), nY = Q.ny + A.ny, D = new Int32Array(nX * (nY + 1)), out = [];
    for (let i = 0; i < Q.nx; i++) { const qs = Q.cols[i]; if (!qs.length) continue;
      for (let j = 0; j < A.nx; j++) { const as = A.cols[j], o = (i - Q.pad - j - X0) * (nY + 1);
        for (let a = 0; a < qs.length; a += 2) for (let b = 0; b < as.length; b += 2) { D[o + qs[a] - as[b + 1] - lo]++; D[o + qs[a + 1] - as[b] - lo + 1]--; } } }
    for (let x = 0; x < nX; x++) { const s = [], o = x * (nY + 1); let c = 0, st = -1; for (let y = 0; y <= nY; y++) { c += D[o + y]; if (c > 0 && st < 0) st = y; else if (c <= 0 && st >= 0) { s.push(st + lo, y - 1 + lo); st = -1; } } out.push(s); }
    return { X0, cols: out };
  }
  // a part turned by any angle, its corner back at 0,0 (the same rule as MW_CUT.pose)
  const spins = new WeakMap();
  function spin(T, a) { let m = spins.get(T); if (!m) spins.set(T, m = new Map()); if (m.has(a)) return m.get(a); let o;
    if (a % 90 === 0) { const f = R => R.map(p => turn(p, a, T.w, T.h)); o = { rings: [f(T.pts), ...T.holes.map(f)], w: a % 180 ? T.h : T.w, h: a % 180 ? T.w : T.h }; }
    else { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180), f = p => [p[0] * c - p[1] * n, p[0] * n + p[1] * c], P = T.pts.map(f); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const g = p => [p[0] - x0, p[1] - y0]; o = { rings: [P.map(g), ...T.holes.map(H => H.map(p => g(f(p))))], w: x1 - x0, h: y1 - y0 }; }
    m.set(a, o); return o; }
  // turns worth trying: quarter turns, and those that lay the longest slanted sides of the outline along the sheet (up to three directions)
  function angles(T, free) { if (T.ang) return T.ang; const A = [0, 90, 180, 270]; if (!free) return A; const M = Math.max(T.w, T.h), H = hull(T.pts), sum = [];
    const add = (R, k) => { for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < M * .12) continue; let d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; d = ((d % 90) + 90) % 90; if (d < .15 || d > 89.85) continue; const z = sum.find(z => Math.abs(z.d - d) < .3); if (z) z.L += L * k; else sum.push({ d, L: L * k }); } };
    add(H, 1.5); add(T.pts, 1); sum.sort((a, b) => b.L - a.L); for (const z of sum.slice(0, 3)) for (const q of [0, 90, 180, 270]) A.push(+(((q - z.d) % 360 + 360) % 360).toFixed(4)); return A; }
  function hull(P) { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = R => { const o = []; for (const q of R) { while (o.length > 1 && x(o[o.length - 2], o[o.length - 1], q) <= 1e-9) o.pop(); o.push(q); } o.pop(); return o; }; return [...h(p), ...h(p.reverse())]; }
  function shapes(q, r, free) { // distinct turns of every type
    return q.types.map(T => { const seen = new Set(), res = [];
      for (const a of angles(T, free)) { const { rings, w, h } = spin(T, a), raw = mask(rings, w, h, r, 0), key = raw.nx + '|' + raw.cols.map(c => c.join()).join(';'); if (seen.has(key)) continue; seen.add(key); res.push({ a, w, h, raw, big: mask(rings, w, h, r, q.gap) }); }
      return res; });
  }
  function trueShape(q, C, order, rule, stop) {
    const { r, sh, nfp } = C, UX = q.W - 2 * q.margin, UY = q.H - 2 * q.margin, left = q.types.map(t => t.qty), out = [];
    let total = left.reduce((a, b) => a + b, 0);
    while (total > 0) {
      const used = [], placed = [];
      for (const t of order) {
        if (!left[t]) continue;
        const F = [];
        for (const s of sh[t]) { if (rule.turn != null && sh[t].some(z => z.a % 180 === rule.turn) && s.a % 180 !== rule.turn) continue; if (rule.sub && rule.sub[t] && !rule.sub[t].has(s.a)) continue;
          const nx = Math.floor((UX - s.w) / r + 1e-6) + 1, ny = Math.floor((UY - s.h) / r + 1e-6) + 1; if (nx < 1 || ny < 1) continue; F.push({ s, nx, ny, M: new Uint8Array(nx * ny), p: 0 }); }
        if (!F.length) for (const s of sh[t]) { const nx = Math.floor((UX - s.w) / r + 1e-6) + 1, ny = Math.floor((UY - s.h) / r + 1e-6) + 1; if (nx >= 1 && ny >= 1) F.push({ s, nx, ny, M: new Uint8Array(nx * ny), p: 0 }); }
        const forbid = (f, z) => { const k = z.id + '>' + t + '_' + f.s.a; let N = nfp.get(k); if (!N) { N = noFit(z.s.big, f.s.raw); nfp.set(k, N); }
          for (let i = 0; i < N.cols.length; i++) { const x = z.x + N.X0 + i; if (x < 0 || x >= f.nx) continue; const c = N.cols[i], o = x * f.ny; for (let j = 0; j < c.length; j += 2) { const a = Math.max(0, z.y + c[j]), b = Math.min(f.ny - 1, z.y + c[j + 1]); if (b >= a) f.M.fill(1, o + a, o + b + 1); } } };
        for (const f of F) for (const z of placed) forbid(f, z);
        while (left[t] > 0) {
          if (now() > stop) return null;
          let best = null;
          for (const f of F) { if (f.p < 0) continue; f.p = f.M.indexOf(0, f.p); if (f.p < 0) continue; const x = Math.floor(f.p / f.ny), y = f.p % f.ny, v = rule.edge ? x + f.s.w / r : x; if (!best || v < best.v - 1e-6 || (Math.abs(v - best.v) < 1e-6 && y < best.y)) best = { f, x, y, v }; }
          if (!best) break;
          const z = { id: t + '_' + best.f.s.a, s: best.f.s, x: best.x, y: best.y }; placed.push(z); used.push([t, q.margin + z.x * r, q.margin + z.y * r, best.f.s.a]); left[t]--; total--;
          for (const f of F) if (f.p >= 0) forbid(f, z);
        }
      }
      if (!used.length) return null;
      out.push(used); // the same sheet again as long as there are enough parts for it
      const n = q.types.map(() => 0); for (const u of used) n[u[0]]++;
      const k = Math.min(...n.map((c, t) => c ? Math.floor(left[t] / c) : Infinity));
      for (let i = 0; i < k; i++) { out.push(used.map(u => u.slice())); n.forEach((c, t) => { left[t] -= c; total -= c; }); }
    }
    return out;
  }
  // the least sheet metal first, then fewer sheets, then the longest whole leftover on one of them
  const m2 = z => z[0] * z[1] / 1e6;
  function score(q, S) { let best = Infinity, A = 0;
    for (const s of S) { const z = s.z || [q.W, q.H]; A += m2(z); let x = 0, y = 0; for (const [t, px, py, a] of s) { const o = spin(q.types[t], a); x = Math.max(x, px + o.w); y = Math.max(y, py + o.h); } best = Math.min(best, Math.min(x / z[0], y / z[1])); }
    return A * 20 + S.length + best * .999; }
  function orders(q) { const id = q.types.map((_, i) => i), by = f => [...id].sort((a, b) => f(q.types[b]) - f(q.types[a])); return [by(t => Math.max(t.w, t.h) * 1e5 + t.w * t.h), by(t => t.w * t.h), by(t => Math.min(t.w, t.h) * 1e5 + t.w * t.h), by(t => t.w + t.h)]; }
  const flip = q => ({ ...q, W: q.H, H: q.W, types: q.types.map(T => ({ ...T, w: T.h, h: T.w, pts: T.pts.map(p => [p[1], p[0]]), holes: T.holes.map(R => R.map(p => [p[1], p[0]])) })) }); // mirrored about the diagonal
  const unflip = S => S.map(s => s.map(([t, x, y, a]) => [t, y, x, (360 - a) % 360]));
  function solve1(q, opt) {
    const t0 = now(), end = t0 + (opt.ms || 0); let best = null, runs = 0;
    let told = 0; const take = (S, how) => { if (!S) return; runs++; const v = score(q, S), up = !best || v < best.score - 1e-9; if (up) best = { sheets: S, score: v, how };
      // the page shows the search while it runs: now and then the layout just tried, and every new best one
      if (opt.tell && (up || now() - told > 380)) { told = now(); opt.tell({ sheets: S, score: v, up, runs }); } };
    const O = orders(q); take(rects(q, O[0], 0), 'rect');
    if (opt.quick || !best) return best;
    for (const rule of [0, 3, 4, 1, 2]) for (const o of O) { if (now() > t0 + opt.ms * .3) break; take(rects(q, o, rule), 'rect' + rule); }
    const qs = [q, flip(q)], rules = [{ edge: 1 }, { edge: 0 }, { turn: 0 }, { turn: 90 }]; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const nT = q.types.length, per = q.types.reduce((a, t) => a + t.w + t.h, 0);
    const small = nT <= 30 && per < 9000, sets = new Map(), set = (k, r, free) => { const n = k + '|' + r + '|' + free; if (!sets.has(n)) sets.set(n, { r, sh: shapes(qs[k], r, free), nfp: new Map() }); return sets.get(n); };
    const run = (k, r, o, rule, free) => { if (now() > end) return null; const S = trueShape(qs[k], set(k, r, free), o, rule, end); if (!S) return null; const U = k ? unflip(S) : S; take(U, (free ? 'free' : 'shape') + r); return score(q, U); };
    if (!opt.seed) for (const r of small ? [2, 1] : [3]) for (const o of nT > 1 ? O : [O[0]]) for (const rule of rules) for (const k of [0, 1]) run(k, r, o, rule, false);
    // a search: orders of the parts and the turns allowed for each part are changed at random around the best found so far.
    // It runs on a coarse grid; what comes close to the best is laid out again on the fine one
    seed = 7 + (opt.seed || 0) * 7919; let cur = null; const rough = small ? 2 : 3, pickSub = (T, Q) => { const A = angles(Q, true), z = rnd(); if (z < .25) return null; if (z < .45) return new Set(A.slice(0, 4)); const b = Math.floor(rnd() * A.length / 4) * 4; if (z < .75) { const a = A[b + Math.floor(rnd() * 2)]; return new Set([a, A[b + (A.indexOf(a) - b + 2) % 4]]); } return new Set(A.slice(b, b + 4)); };
    const fresh = () => { const k = rnd() < .5 ? 0 : 1; return { k, o: [...O[Math.floor(rnd() * O.length)]], rule: { edge: rnd() < .7 ? 1 : 0, sub: q.types.map((T, t) => pickSub(T, qs[k].types[t])) } }; };
    for (let n = 0; now() < end && n < (opt.deep ? 1e6 : 4000); n++) {
      let c = fresh(); if (cur && rnd() < .7) { c = { k: cur.k, o: [...cur.o], rule: { edge: cur.rule.edge, sub: [...cur.rule.sub] } }; for (let i = 0; i < 1 + rnd() * 2; i++) { const a = Math.floor(rnd() * nT), b = Math.floor(rnd() * nT); if (nT > 1 && rnd() < .55) [c.o[a], c.o[b]] = [c.o[b], c.o[a]]; else c.rule.sub[a] = pickSub(q.types[a], qs[c.k].types[a]); } if (rnd() < .1) c.rule.edge = 1 - c.rule.edge; }
      const v = run(c.k, rough, c.o, c.rule, true); if (v == null) continue; if (!cur || v <= cur.v) cur = { ...c, v };
      if (small && v < best.score + .035) run(c.k, 1, c.o, c.rule, true);
    }
    best.runs = runs; best.took = now() - t0; return best;
  }
  /* ---------- which sheets ---------- */
  const fits = (T, z, m) => { const W = z[0] - 2 * m + 1e-6, H = z[1] - 2 * m + 1e-6, a = T.w <= W && T.h <= H, b = T.h <= W && T.w <= H; return T.ang ? (T.ang[0] ? b : a) : a || b; };
  const tag = (S, z) => { for (const s of S) s.z = z; return S; }, on = (q, z) => ({ ...q, W: z[0], H: z[1], sizes: null });
  // the parts of some sheets as a job of their own, laid on one sheet size; the types keep their numbers of the whole job in the answer
  function part(q, n, z, ms, seed) { const ix = q.types.map((_, t) => t).filter(t => n[t] > 0); if (!ix.length || !ix.every(t => fits(q.types[t], z, q.margin))) return null; const p = { ...on(q, z), types: ix.map(t => ({ ...q.types[t], qty: n[t] })) }; let S = null;
    if (ms) { const r = solve1(p, { ms, seed }); S = r && r.sheets; } else { let v = Infinity; const O = orders(p); for (const rule of [0, 3, 4, 2]) for (const o of O.slice(0, 3)) { const x = rects(p, o, rule), k = x && score(p, x); if (x && k < v) { v = k; S = x; } } }
    return S && tag(S.map(s => s.map(([t, x, y, a]) => [ix[t], x, y, a])), z); }
  const count = (q, L) => { const n = q.types.map(() => 0); for (const s of L) for (const u of s) n[u[0]]++; return n; }, area = L => L.reduce((a, s) => a + m2(s.z), 0);
  // every sheet moves to a smaller size when its parts fit there; then the emptiest sheets are laid out again together, on any size
  function trim(q, S, ms) { const end = now() + (ms || 0), Z = [...q.sizes].sort((a, b) => m2(a) - m2(b)), seen = new Map(), less = (a, b) => area(a) + a.length * .05 < area(b) + b.length * .05 - 1e-9;
    const again = (L, t) => { let best = null; for (const z of Z) { if (!t && L.length === 1 && m2(z) >= m2(L[0].z) - 1e-9) break; for (const ms1 of t ? [0, t] : [0]) { const r = part(q, count(q, L), z, ms1); if (r && less(r, best || L)) best = r; } } return best; };
    let out = S.flatMap(s => { const k = s.z + '|' + JSON.stringify(s); if (!seen.has(k)) seen.set(k, again([s], 0)); const r = seen.get(k); return r ? r.map(x => tag([x.map(u => u.slice())], x.z)[0]) : [s]; });
    const fill1 = s => s.reduce((a, u) => a + q.types[u[0]].w * q.types[u[0]].h, 0) / m2(s.z);
    for (let k = 1; k <= Math.min(3, out.length); k++) { const L = [...out].sort((a, b) => fill1(a) - fill1(b)).slice(0, k), r = again(L, ms ? Math.max(60, (end - now()) / ((4 - k) * Z.length)) : 0); if (r) { out = [...out.filter(s => !L.includes(s)), ...r]; k = 0; if (ms && now() > end) break; } }
    return out; }
  // the parts that need a big sheet go on one, small ones fill what is left of it, and only the rest takes smaller sheets
  function split(q, z, big, ms) { const need = q.types.map(T => fits(T, z, q.margin) ? 0 : T.qty); if (!need.some(Boolean) || need.every((n, t) => n === q.types[t].qty)) return null; const A = part(q, need, big, 0); if (!A) return null; const left = q.types.map((T, t) => T.qty - need[t]);
    for (const s of A) { if (!left.some(Boolean)) break; const fixed = s.flatMap(([t, x, y, a]) => spin(q.types[t], a).rings.map(R => R.map(p => [p[0] + x, p[1] + y]))); for (const u of fill(on(q, big), fixed, left, ms / A.length)) { s.push(u); left[u[0]]--; } }
    if (!left.some(Boolean)) return A; const B = part(q, left, z, 0); return B ? [...A, ...B] : null; }
  function solve(q, opt) {
    if (!q.sizes) { const r = solve1(q, opt); if (r) tag(r.sheets, [q.W, q.H]); return r; }
    const Z = [...q.sizes].sort((a, b) => m2(a) - m2(b)), cand = Z.filter(z => q.types.every(T => fits(T, z, q.margin))); if (!cand.length) return null; let best = null, runs = 0; const t0 = now();
    const take = (S, how) => { if (!S) return; const v = score(q, S); if (!best || v < best.score - 1e-9) best = { sheets: S, score: v, how }; };
    const first = cand.map(z => { const r = solve1(on(q, z), { quick: true }); if (!r) return null; const S = trim(q, tag(r.sheets, z), 0); take(S, 'rect'); return { z, v: score(q, S) }; }).filter(Boolean); if (!first.length) return null; if (opt.quick) return best;
    first.sort((a, b) => a.v - b.v); let L = first.filter((f, i) => i < 3 && f.v < first[0].v * 1.4); if (opt.deep && L.length > 1) L = [L[(opt.seed || 0) % L.length]];
    const each = opt.ms * .72 / L.length;
    for (const { z } of L) { const r = solve1(on(q, z), { ...opt, ms: each, tell: opt.tell ? l => { const S = tag(l.sheets, z); opt.tell({ ...l, sheets: S, score: score(q, S) }); } : null }); if (!r) continue; runs += r.runs || 0; const S = tag(r.sheets, z); take(S, r.how); take(trim(q, S.map(s => tag([s.map(u => u.slice())], z)[0]), opt.ms * .12 / L.length), r.how + '+'); }
    for (const z of Z) for (const b of cand) { if (m2(b) <= m2(z) || now() > t0 + opt.ms) continue; const S = split(q, z, b, Math.min(500, opt.ms * .06)); if (S) take(trim(q, S, 0), 'split'); }
    if (opt.tell) opt.tell({ sheets: best.sheets, score: best.score, up: true, runs }); best.runs = runs; best.took = now() - t0; return best; }
  // put more parts into what is left free on one sheet. fixed = rings of the parts already there, in sheet millimetres (outline and
  // openings together); avail[t] = how many of type t may still go in. Answer: [[type,x,y,angle]…]
  function fill(q, fixed, avail, ms) {
    const end = now() + (ms || 2000), m = q.margin, UX = q.W - 2 * m, UY = q.H - 2 * m, left = [...avail], out = [], order = orders(q)[1].filter(t => left[t] > 0), r = order.length <= 6 && UX * UY < 5e6 ? 1 : 2, placed = [], nf = new Map();
    const all = fixed.length ? mask(fixed.map(R => R.map(p => [p[0] - m, p[1] - m])), UX, UY, r, q.gap) : null, sh = shapes({ ...q, types: q.types.map((T, t) => left[t] > 0 ? T : { w: 1, h: 1, pts: [[0, 0], [1, 0], [1, 1], [0, 1]], holes: [] }) }, r);
    const forbid = (f, N, zx, zy) => { for (let i = 0; i < N.cols.length; i++) { const x = zx + N.X0 + i; if (x < 0 || x >= f.nx) continue; const c = N.cols[i], o = x * f.ny; for (let j = 0; j < c.length; j += 2) { const a = Math.max(0, zy + c[j]), b = Math.min(f.ny - 1, zy + c[j + 1]); if (b >= a) f.M.fill(1, o + a, o + b + 1); } } };
    const pair = (z, t, s) => { const k = z.k + '>' + t + '_' + s.a; if (!nf.has(k)) nf.set(k, noFit(z.s.big, s.raw)); return nf.get(k); };
    for (const t of order) { const F = [];
      for (const s of sh[t]) { if (now() > end) return out; const nx = Math.floor((UX - s.w) / r + 1e-6) + 1, ny = Math.floor((UY - s.h) / r + 1e-6) + 1; if (nx < 1 || ny < 1) continue; const f = { s, nx, ny, M: new Uint8Array(nx * ny), p: 0 }; if (all) forbid(f, noFit(all, s.raw), 0, 0); for (const z of placed) forbid(f, pair(z, t, s), z.x, z.y); F.push(f); }
      while (left[t] > 0 && now() < end) { let best = null; for (const f of F) { if (f.p < 0) continue; f.p = f.M.indexOf(0, f.p); if (f.p < 0) continue; const x = Math.floor(f.p / f.ny), y = f.p % f.ny, v = x + f.s.w / r; if (!best || v < best.v - 1e-6 || (Math.abs(v - best.v) < 1e-6 && y < best.y)) best = { f, x, y, v }; }
        if (!best) break; const z = { k: t + '_' + best.f.s.a, s: best.f.s, x: best.x, y: best.y }; placed.push(z); out.push([t, m + z.x * r, m + z.y * r, best.f.s.a]); left[t]--; for (const f of F) if (f.p >= 0) forbid(f, pair(z, t, f.s), z.x, z.y); } }
    return out; }
  root.MW_NEST = { solve, fill, score };
  if (typeof document === 'undefined' && typeof importScripts === 'function') root.onmessage = e => { let r = null; try { r = e.data.fill ? fill(e.data.q, e.data.fill, e.data.avail, e.data.ms) : solve(e.data.q, { ms: e.data.ms, seed: e.data.seed, deep: e.data.deep, tell: e.data.live ? live => root.postMessage({ id: e.data.id, live }) : null }); } catch (err) { r = { error: String(err) }; } root.postMessage({ id: e.data.id, r }); };
})(typeof self !== 'undefined' ? self : globalThis);
