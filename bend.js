// MW Studio – bending: die, inside radius, K factor, bend allowance and reliefs.
// Air bending: the inside radius is made by the V opening of the die, not by the punch – a share of V that depends on the metal
// (The Fabricator, S. Benson: stainless 20–22 %, mild steel about 16 %, 5052 aluminium 13–15 %).
// Neutral line: K 0.44 (aluminium 0.42) together with that radius. Checked against a published shop table of measured bend deductions
// (SendCutSend, 35 rows, V12–V40): steel and stainless within 0.4 mm of the real deduction, usually 0.2 mm; aluminium up to 1.3 mm in
// thick sheet. The DIN 6935 formula (k = 0.65 + 0.5·lg r/t) came out 0.4–0.7 mm too large on the same table, so it is not used.
// What the shop measured on its own test strip (back office → כיפוף) always comes before these numbers.
(function (root) {
  const V = [6, 8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200], PR = [.8, 1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40];
  // share of V · K · tensile strength (MPa) · smallest radius without cracks (× thickness)
  const M = { St37: [.16, .44, 420, .8], St52: [.18, .44, 540, 1.2], DC01: [.15, .44, 330, .5], DX51D: [.16, .44, 400, .8], 304: [.21, .44, 650, 1], '316L': [.21, .44, 620, 1], 430: [.17, .44, 500, 1],
    5754: [.14, .42, 220, 1], 5052: [.14, .42, 230, 1], 1050: [.12, .42, 115, .5], 5083: [.15, .42, 300, 1.5], 6061: [.16, .42, 310, 3], CuZn37: [.15, .44, 370, 1], 'Cu-ETP': [.13, .44, 250, .5] };
  const FAM = { steel: 'St37', galv: 'DX51D', ss: '304', ss316: '316L', ss430: '430', al: '5052', brass: 'CuZn37', copper: 'Cu-ETP' };
  const rad = a => a * Math.PI / 180, r2 = v => Math.round(v * 100) / 100;
  const ba = (I, t, ang) => rad(ang) * (I.r + I.K * t);
  // from the bend line to the outside corner, less what the bend uses up: what a side gains when it is measured outside, after bending
  const gain = (I, t, ang) => (I.r + t) * (ang > 90 ? 1 : Math.tan(rad(ang) / 2)) - ba(I, t, ang) / 2;
  const bd = (I, t, ang) => 2 * gain(I, t, ang);
  function shopRow(shop, mat, grade, t) { const l = ((shop && shop.list) || []).filter(q => q.m === mat && (!q.g || q.g === grade) && Math.abs(q.t - t) < .051); return l.find(q => q.g) || l[0] || null; }
  // fr = the inside radius the file was unfolded with: the die that makes a radius closest to it is taken, so the flat pattern comes out right.
  // the tools for one part. legs: outside lengths wanted on the die (mm), so a short side can move to a narrower die
  function tool(mat, grade, t, o = {}) {
    const m = M[grade] || M[FAM[mat]] || M.St37, own = o.shop && o.shop.dies && o.shop.dies.length ? o.shop.dies.slice().sort((a, b) => a - b) : V, maxA = o.ang || 90, S = shopRow(o.shop, mat, grade, t);
    const rmin = m[3] * t * (t > 6 ? 1.5 : 1), near = x => own.reduce((a, v) => Math.abs(v - x) < Math.abs(a - x) ? v : a, own[0]), low = own.find(v => v >= (grade === '6061' ? 8 : 5.9) * t) || own[own.length - 1];
    let v, r, K = m[1], src = 'calc', pr = 0, w = [];
    if (S) { v = S.V; r = S.r; K = S.k; src = 'shop'; }
    else { v = near(t > 12 ? 12 * t : t > 8 ? 10 * t : 8 * t); if (v < low) v = low; let i = own.indexOf(v); while (m[0] * own[i] < rmin && own[i + 1] && own[i + 1] <= 12.5 * t) i++;
      if (o.fr > 0) { const ok = own.map((q, j) => j).filter(j => own[j] >= low && own[j] <= 12.5 * t && m[0] * own[j] >= rmin * .98); if (ok.length) i = ok.reduce((a, j) => Math.abs(m[0] * own[j] - o.fr) < Math.abs(m[0] * own[a] - o.fr) - 1e-9 ? j : a, ok[0]); }
      v = own[i]; r = m[0] * v;
      if (r < rmin * .98) { pr = PR.find(q => q >= rmin) || PR[PR.length - 1]; r = pr; v = own.find(q => q >= 2 * pr + 2.5 * t) || own[own.length - 1]; w.push('radius'); }
      else if (o.legs) { const need = (maxA > 90 ? 1.2 : .75), s = Math.min(...o.legs); while (own[i] * need > s && own[i - 1] >= low && m[0] * own[i - 1] >= rmin) { i--; w = ['narrow']; } v = own[i]; r = m[0] * v; } }
    if (v < 4.9 * t) w.push('die');
    if (!pr) pr = PR.filter(q => q <= Math.max(.8, r)).pop(); const kn = 1.42 * m[2] * t * t / v, minLeg = v * (maxA > 90 ? 1.2 : .75);
    return { V: v, r: r2(r), K: Math.round(K * 1000) / 1000, src, pr, pa: maxA > 90 ? 30 : t > 6 ? 80 : 88, kn, minLeg, rmin, w, near: r2(2 * t + r) };   // near = the closest a hole may be to the bend line: twice the thickness + the inside radius
  }
  // the shop's own numbers from a test strip bent to 90°: flat length L, the two sides measured outside a, b, and the radius when it was measured
  function fromTest(mat, grade, t, v, L, a, b, r) { const m = M[grade] || M[FAM[mat]] || M.St37, R = r > 0 ? r : m[0] * v, D = a + b - L, K = ((2 * (R + t) - D) / (Math.PI / 2) - R) / t; return { V: v, r: r2(R), k: Math.round(K * 1000) / 1000, bd: r2(D), ok: K > .2 && K < .56 }; }

  /* ---------- the ends of a bend line ---------- */
  const rings = F => [F.pts, ...F.holes.map(h => h.pts)];
  // how far material goes from u0 on the line v = h (frame: o, d along the bend, n across it)
  function exit(R, o, d, n, u0, h) { let best = Infinity; for (const p of R) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], va = (a.x - o[0]) * n[0] + (a.y - o[1]) * n[1] - h, vb = (b.x - o[0]) * n[0] + (b.y - o[1]) * n[1] - h; if ((va > 0) === (vb > 0)) continue; const f = va / (va - vb), u = (a.x + (b.x - a.x) * f - o[0]) * d[0] + (a.y + (b.y - a.y) * f - o[1]) * d[1]; if (u > u0 && u < best) best = u; } return best; }
  // state: free = the bend runs to an open edge · need = material goes on beside its end, so it tears without a relief · short = the line stops inside the part
  function end(F, b, e, zone, t) {
    const s = b.s, L = Math.hypot(s[2] - s[0], s[3] - s[1]), o = e ? [s[0], s[1]] : [s[2], s[3]], q = e ? [s[2], s[3]] : [s[0], s[1]], d = [(q[0] - o[0]) / L, (q[1] - o[1]) / L], n = [-d[1], d[0]], R = rings(F), u0 = L - Math.min(L / 4, Math.max(2, zone * 2)), N = 40, dh = zone / N, J = Math.max(.35, 3 * dh);
    const prof = [1, -1].map(k => { const v = []; for (let i = 0; i <= N; i++) v.push(exit(R, o, d, n, u0, k * (i ? i * dh : .013))); return v; }), x = [prof[0][0], prof[1][0]], jump = prof.map(v => v.some((q, i) => i && Math.abs(q - v[i - 1]) > J && q > v[i - 1])), drop = prof.map(v => v.some((q, i) => i && q < v[i - 1] - J));
    // an inside corner at the end of the bend: on one side the edge turns outwards, so metal beside the bend is pulled with it
    const e0 = Math.min(x[0], x[1]), turn = (prof[0][N] - e0) + (prof[1][N] - e0) > Math.max(.5, .3 * zone);
    let E = Math.min(x[0], x[1]), step = turn || Math.abs(x[0] - x[1]) > J || jump[0] || jump[1] || drop[0] || drop[1]; if (step) { const m = Math.min(...prof[0], ...prof[1]); if (m < E - J) E = m; if (!isFinite(E)) E = L; }
    const over = Math.max(1, t), more = prof.map(v => v.some(q => q > E + .3)), state = step ? (E < L + Math.max(5, 4 * t) ? 'need' : 'short') : E - L > Math.max(5, 3 * t) ? 'short' : 'free';
    return { state, at: [o[0] + d[0] * E, o[1] + d[1] * E], d, n, side: step ? more : [true, true], gap: E - L, over };
  }
  // Metal beside the end of a bend is pulled with it when it starts closer to the bend line than the relief depth (thickness + radius + 0.5; the same
  // check as SendCutSend: distance from the extended bend line to the edge beside it). A bend that only crosses a slanted edge has nothing beside it.
  // Up to 20° the metal hardly moves, so only metal right at the line counts (shop judgement, not a published number).
  const MILD = 20;
  function beside(F, b, e, E, I, t) {
    const s = b.s, L = Math.hypot(s[2] - s[0], s[3] - s[1]), o = e ? [s[0], s[1]] : [s[2], s[3]], { d, n } = E, R = rings(F), z = ba(I, t, b.ang) / 2, D = b.ang <= MILD ? Math.max(z, .3 * t) : least(I, t).d, u0 = L - Math.min(L / 4, Math.max(2, D)), N = 60;
    const pr = [1, -1].map(k => { const v = []; for (let i = 0; i <= N; i++) v.push(exit(R, o, d, n, u0, k * (i ? D * i / N : .013))); return v; }), x0 = Math.min(pr[0][0], pr[1][0]), lim = b.ang <= MILD ? t : Math.max(.6, .25 * t); if (!isFinite(x0) || x0 - L > Math.max(5, 3 * t)) return null;
    const over = pr.map(v => Math.max(0, ...v.filter(isFinite).map(q => q - x0))), hop = pr.map(v => Math.max(0, ...v.map((q, i) => i && isFinite(q) && isFinite(v[i - 1]) ? q - v[i - 1] : 0))); let sum = 0; for (let i = 0; i <= N; i++) { const q = pr[0][i] + pr[1][i] - 2 * x0; if (isFinite(q)) sum = Math.max(sum, q); }
    if (sum <= lim && Math.max(...hop) <= lim) return { need: false, mild: b.ang <= MILD };
    const inz = Math.max(1, Math.floor(N * Math.min(1, z / D))), E0 = Math.min(...pr[0].slice(0, inz), ...pr[1].slice(0, inz), x0), side = over.map((q, k) => q > .3 && (hop[k] > lim || q > .3 * lim)), from = Math.min(...pr.map(v => { const i = v.findIndex(q => q > x0 + lim * .5); return i < 0 ? 1e9 : D * i / N; }));
    return { need: true, at: [o[0] + d[0] * E0, o[1] + d[1] * E0], side: side.some(Boolean) ? side : [true, true], gap: E0 - L, wide: Math.max(...over) + x0 - E0, from };
  }
  const up1 = v => Math.ceil(v * 10 - 1e-6) / 10;
  // smallest recommended relief: width = thickness (never under 1 mm, so the laser cuts it cleanly), depth from the bend line = thickness + inside radius + 0.5
  const least = (I, t) => ({ w: up1(Math.max(1, t)), d: up1(t + I.r + .5) });
  // all ends of the bends of a flat part, and corners where two bends meet
  function ends(P, F, I) { const t = P.t, out = []; (P.bends || []).forEach((b, i) => { const z = ba(I, t, b.ang) / 2; for (const e of [0, 1]) { const E = end(F, b, e, z + .05, t); if (E.state !== 'short') { const q = beside(F, b, e, E, I, t); if (q && q.need && E.state === 'free') Object.assign(E, { state: 'need', at: q.at, side: q.side, gap: q.gap, near: q.from }); else if (q && !q.need && q.mild) { E.state = 'free'; E.mild = true; } if (q && q.need) E.wide = q.wide; } out.push({ i, e, z, ang: b.ang, ...E, rel: (b.rel || [])[e] || null }); } });
    for (let a = 0; a < out.length; a++) for (let c = a + 1; c < out.length; c++) { const A = out[a], C = out[c]; if (A.i === C.i || A.mate || C.mate || A.state !== 'need' || C.state !== 'need') continue; const x = A.d[0] * C.d[1] - A.d[1] * C.d[0]; if (Math.abs(x) < .3 || Math.hypot(A.at[0] - C.at[0], A.at[1] - C.at[1]) > A.z + C.z + 2 * t) continue;
      const k = ((C.at[0] - A.at[0]) * C.d[1] - (C.at[1] - A.at[1]) * C.d[0]) / x; A.mate = C; C.mate = A; A.cross = C.cross = [A.at[0] + A.d[0] * k, A.at[1] + A.d[1] * k]; C.second = true; }
    return out; }
  // what is cut at one end: kind none | circle (round) | round (oblong) | rect (square) | vee, width and depth.
  // A V tapers to a point, so its mouth is twice as wide as the smallest slot; rect and vee have sharp corners where a crack can start
  function relOf(E, I, t) { const m = least(I, t), r = E.rel; if (E.mate) { const w = up1(2 * Math.SQRT2 * Math.max(E.z, E.mate.z)), k = r && r.k !== 'auto' ? r.k : 'circle'; return { k: k === 'round' || k === 'vee' ? 'circle' : k, w: r && r.w > 0 ? r.w : w, d: 0, auto: !r, min: { w, d: 0 }, corner: true }; }
    const k = r && r.k !== 'auto' ? r.k : E.state === 'need' ? 'rect' : 'none';
    // round: one number, its diameter. An order from before that kept a width and a depth cuts the same circle
    if (k === 'circle') { const edge = E.state === 'free', D = up1(edge ? 2 * (E.z + t / 2) : Math.max(m.w, 2 * m.d)), v = r ? Math.max(r.w > 0 ? r.w : 0, r.d > 0 ? 2 * r.d : 0) : 0, w = v || D; return { k, w, d: w / 2, auto: !r, min: { w: D, d: D / 2 }, edge }; }
    // an open edge needs nothing. A customer who still asks for one gets a notch in the edge itself, which also takes away the bulge at the end of the bend
    if (E.state === 'free') { const f = { w: up1(Math.max(1, k === 'vee' ? t : t / 2)), d: up1(E.z + t / 2) }; return { k, w: r && r.w > 0 ? r.w : f.w, d: r && r.d > 0 ? r.d : f.d, auto: !r, min: f, edge: true }; }
    // no thin strip is left standing beside the relief: when little is left it is taken too
    if (E.wide > m.w && E.wide - m.w < Math.max(t, 1.5)) m.w = up1(E.wide + .05);
    if (k === 'vee') m.w = Math.max(m.w, up1(2 * Math.max(1, t)));
    return { k, w: r && r.w > 0 ? r.w : m.w, d: r && r.d > 0 ? r.d : m.d, auto: !r, min: m }; }
  function shape(E, q) { const [dx, dy] = E.d, [nx, ny] = E.n, at = (o, u, v) => ({ x: o[0] + dx * u + nx * v, y: o[1] + dy * u + ny * v }), arc = (o, u, v, r, a0, a1, N) => { const p = []; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; p.push(at(o, u + r * Math.cos(a), v + r * Math.sin(a))); } return p; };
    if (q.corner) { const h = q.w / 2; return q.k === 'circle' ? arc(E.cross, 0, 0, h, 0, 2 * Math.PI * 71 / 72, 71) : [at(E.cross, -h, -h), at(E.cross, h, -h), at(E.cross, h, h), at(E.cross, -h, h)]; }
    if (q.k === 'circle') return arc(E.at, 0, 0, q.edge ? q.d : Math.max(q.w / 2, q.d), 0, 2 * Math.PI * 71 / 72, 71);
    if (q.edge) { const D = q.d, w = q.w, out = 1 + D, c = Math.min(w, D); if (q.k === 'vee') return [at(E.at, 0, -D), at(E.at, out, -D), at(E.at, out, D), at(E.at, 0, D), at(E.at, -w, 0)]; return q.k === 'round' ? [at(E.at, out, -D), ...arc(E.at, -w + c, -D + c, c, 1.5 * Math.PI, Math.PI, 16), ...arc(E.at, -w + c, D - c, c, Math.PI, .5 * Math.PI, 16), at(E.at, out, D)] : [at(E.at, -w, -D), at(E.at, out, -D), at(E.at, out, D), at(E.at, -w, D)]; }
    const w = q.w, A = E.side[0] ? q.d : .02, B = E.side[1] ? q.d : .02; if (q.k === 'vee') return [at(E.at, 0, -.02), ...(E.side[1] ? [at(E.at, w / 2, -B)] : []), at(E.at, w, -.02), at(E.at, w, .02), ...(E.side[0] ? [at(E.at, w / 2, A)] : []), at(E.at, 0, .02)]; if (q.k !== 'round') return [at(E.at, 0, -B), at(E.at, w, -B), at(E.at, w, A), at(E.at, 0, A)];
    const c = w / 2; return [...(E.side[1] && B > c ? arc(E.at, c, -B + c, c, Math.PI, 2 * Math.PI, 24) : [at(E.at, 0, -B), at(E.at, w, -B)]), ...(E.side[0] && A > c ? arc(E.at, c, A - c, c, 0, Math.PI, 24) : [at(E.at, w, A), at(E.at, 0, A)])]; }
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }, plen = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + Math.hypot(b.x - a.x, b.y - a.y); }, 0);
  // the flat part with the reliefs cut out of it. null when a relief would cut the part in two
  function cut(F, shapes) { if (!shapes.length) return F; const C = root.ClipperLib, K = 1e5, to = p => { const o = p.map(q => ({ X: Math.round(q.x * K), Y: Math.round(q.y * K) })); if (!C.Clipper.Orientation(o)) o.reverse(); return o; }, c = new C.Clipper(), tree = new C.PolyTree();
    c.AddPath(to(F.pts), C.PolyType.ptSubject, true); F.holes.forEach(h => c.AddPath(to(h.pts).reverse(), C.PolyType.ptSubject, true)); shapes.forEach(s => c.AddPath(to(s), C.PolyType.ptClip, true));
    if (!c.Execute(C.ClipType.ctDifference, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero)) return null; const all = Math.abs(area(F.pts)), out = tree.Childs().filter(n => Math.abs(C.Clipper.Area(n.Contour())) / K / K > Math.max(.5, all * 1e-6)); if (out.length !== 1) return null;
    const mm = q => { const o = []; for (const p of q) { const z = { x: p.X / K, y: p.Y / K }, l = o[o.length - 1]; if (!l || Math.hypot(l.x - z.x, l.y - z.y) > .004) o.push(z); } while (o.length > 3 && Math.hypot(o[0].x - o[o.length - 1].x, o[0].y - o[o.length - 1].y) <= .004) o.pop(); return o; };
    const near = (h, s) => { const b = z => [Math.min(...z.map(p => p.x)), Math.max(...z.map(p => p.x)), Math.min(...z.map(p => p.y)), Math.max(...z.map(p => p.y))], A = b(h), B = b(s); return A[0] <= B[1] && B[0] <= A[1] && A[2] <= B[3] && B[2] <= A[3]; }, keep = F.holes.filter(h => !shapes.some(s => near(h.pts, s)));
    const holes = [...keep]; for (const n of out[0].Childs()) { const p = mm(n.Contour()), a = area(p), x = p.reduce((s, q) => s + q.x, 0) / p.length, y = p.reduce((s, q) => s + q.y, 0) / p.length; if (Math.abs(a) < .01) continue; if (keep.some(h => { const z = h.pts; return Math.abs(Math.abs(area(z)) - Math.abs(a)) < Math.abs(a) * .01 + .01 && Math.hypot(z.reduce((s, q) => s + q.x, 0) / z.length - x, z.reduce((s, q) => s + q.y, 0) / z.length - y) < .5; })) continue; holes.push({ ...(F.holes[0] || {}), pts: p, a, abs: Math.abs(a), holes: undefined, parent: null, closed: true }); }
    const pts = mm(out[0].Contour()), a = area(pts); return { ...F, pts, a, abs: Math.abs(a), holes }; }
  // sides of the part between bends: flat length, and the outside length after bending. Two lines: b2 null = up to the edge
  function legs(P, F, I) { const bs = P.bends || [], t = P.t, out = []; bs.forEach((b, i) => { const s = b.s, L = Math.hypot(s[2] - s[0], s[3] - s[1]), d = [(s[2] - s[0]) / L, (s[3] - s[1]) / L], n = [-d[1], d[0]];
      for (const k of [1, -1]) { let nx = null, D = Infinity; bs.forEach((c, j) => { if (j === i) return; const w = c.s, l = Math.hypot(w[2] - w[0], w[3] - w[1]); if (Math.abs(((w[2] - w[0]) * d[1] - (w[3] - w[1]) * d[0]) / l) > .002) return; const v = ((w[0] - s[0]) * n[0] + (w[1] - s[1]) * n[1]) * k, u = [0, 2].map(z => (w[z] - s[0]) * d[0] + (w[z + 1] - s[1]) * d[1]).sort((x, y) => x - y); if (v > .1 && v < D && u[0] < L - .1 && u[1] > .1) { D = v; nx = j; } });
        let e = 0; for (const f of [.04, .2, .35, .5, .65, .8, .96]) { const o = [s[0] + d[0] * L * f, s[1] + d[1] * L * f], x = exit([F.pts], o, [n[0] * k, n[1] * k], d, .02, .0071); if (isFinite(x)) e = Math.max(e, x); }
        if (nx != null && D <= e + .1) { if (nx > i) out.push({ a: i, b: nx, flat: D, out: D + gain(I, t, b.ang) + gain(I, t, bs[nx].ang), same: b.dir === bs[nx].dir }); } else out.push({ a: i, b: null, flat: e, out: e + gain(I, t, b.ang) }); } }); return out; }
  // holes and openings so close to a bend that they are pulled out of shape in the die: [bend, distance]
  function close(P, F, I) { const o = []; (P.bends || []).forEach((b, i) => { const s = b.s, L = Math.hypot(s[2] - s[0], s[3] - s[1]), d = [(s[2] - s[0]) / L, (s[3] - s[1]) / L]; for (const h of F.holes) { let m = Infinity; for (const p of h.pts) { const u = (p.x - s[0]) * d[0] + (p.y - s[1]) * d[1], v = Math.abs(-(p.x - s[0]) * d[1] + (p.y - s[1]) * d[0]); if (u > -.5 && u < L + .5) m = Math.min(m, v); } if (m < I.near) o.push([i, m]); } }); return o; }
  // everything for one flat bent part; changes nothing
  function plan(P, mat, grade, shop) { const F = P.flat0 || P.flat, t = P.t, ang = Math.max(...P.bends.map(b => b.ang)); const fr = (P.bends.find(b => b.fr > 0) || {}).fr || 0; let I = tool(mat, grade, t, { shop, ang, fr }); const lg = legs(P, F, I).filter(l => l.b == null).map(l => l.out); if (lg.length && Math.min(...lg) < I.minLeg) I = tool(mat, grade, t, { shop, ang, fr, legs: lg }); if (fr) I.fr = fr;
    const E = ends(P, F, I), done = []; for (const e of E) { e.q = relOf(e, I, t); if (e.second || e.q.k === 'none') continue; done.push(shape(e, e.q)); } let G = done.length ? cut(F, done) : F; const split = !G; if (split) G = F; const sides = legs(P, F, I);
    return { I, ends: E, shapes: done, flat: G, split, sides, holes: close(P, F, I), short: sides.filter(l => l.b == null && l.out < I.minLeg), deep: sides.filter(l => l.b != null && l.same && Math.min(...sides.filter(z => z.b == null && (z.a === l.a || z.a === l.b)).map(z => z.out)) > l.out) }; }
  root.MW_BEND = { V, M, tool, ba, bd, gain, fromTest, ends, relOf, least, shape, cut, legs, plan, plen, FAM };
})(typeof self !== 'undefined' ? self : globalThis);
