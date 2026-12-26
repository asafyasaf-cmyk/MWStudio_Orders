// MW Studio – dimensions on the drawing of a sheet part: every side, hole and opening, so the customer can check exactly what was ordered.
// Sides are dimensioned beside the line. What is too small to write beside gets a number, and its size is in the table.
// partDims(sheet, map, P, scale, table) – map: [x,y] of the part (centred) -> paper mm; table: {x0,x1,y0,y1} on the paper.
(function (root) {
  const f1 = v => { const r = Math.round(v * 10) / 10; return Math.abs(r - Math.round(r)) < .05 ? String(Math.round(r)) : r.toFixed(1); };
  // the outline as real sides and arcs: pieces of one straight line, or of one arc, are joined
  function sides(pts) {
    const a = root.MW_CUT.arcs(pts); if (a.circle) return { circle: a.circle };
    let S = a.v.map((p, i) => { const q = a.v[(i + 1) % a.v.length], c = Math.hypot(q.x - p.x, q.y - p.y); if (!p.b) return { a: [p.x, p.y], b: [q.x, q.y], L: c };
      const w = 4 * Math.atan(p.b), r = c / (2 * Math.sin(Math.abs(w) / 2)), h = r * Math.cos(w / 2) * Math.sign(p.b), m = [(p.x + q.x) / 2, (p.y + q.y) / 2], n = [-(q.y - p.y) / c, (q.x - p.x) / c], o = [m[0] + n[0] * h, m[1] + n[1] * h], k = Math.atan2(p.y - o[1], p.x - o[0]) + w / 2;
      return { a: [p.x, p.y], b: [q.x, q.y], r, w, o, mid: [o[0] + r * Math.cos(k), o[1] + r * Math.sin(k)], L: Math.abs(w) * r }; }).filter(s => s.L > .02);
    const dir = s => Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]), joins = (s, t) => s.r && t.r ? Math.abs(s.r - t.r) < Math.max(.02, s.r * .002) && Math.hypot(s.o[0] - t.o[0], s.o[1] - t.o[1]) < Math.max(.05, s.r * .004) && s.w * t.w > 0 : !s.r && !t.r && Math.abs(Math.sin(dir(s) - dir(t))) < .0015 && Math.cos(dir(s) - dir(t)) > 0;
    for (let i = 0; S.length > 2 && i < S.length;) { const j = (i + 1) % S.length, s = S[i], t = S[j]; if (!joins(s, t)) { i++; continue; }
      let u; if (s.r) { const w = s.w + t.w, k = Math.atan2(s.a[1] - s.o[1], s.a[0] - s.o[0]) + w / 2; u = { ...s, b: t.b, w, L: s.L + t.L, mid: [s.o[0] + s.r * Math.cos(k), s.o[1] + s.r * Math.sin(k)] }; } else u = { a: s.a, b: t.b, L: Math.hypot(t.b[0] - s.a[0], t.b[1] - s.a[1]) };
      S[i] = u; S.splice(j, 1); if (j < i) i--; if (i < 0) i = 0; }
    return { S };
  }
  const box = R => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of R) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
  const inRing = (x, y, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i].y > y) !== (R[j].y > y) && x < (R[j].x - R[i].x) * (y - R[i].y) / (R[j].y - R[i].y) + R[i].x) c = !c; return c; };
  // text boxes: centre, half sizes, turn
  const local = (B, x, y) => { const c = Math.cos(B.a), s = Math.sin(B.a), dx = x - B.x, dy = y - B.y; return [dx * c + dy * s, -dx * s + dy * c]; };
  function cuts(B, s) { const p = local(B, s[0], s[1]), q = local(B, s[2], s[3]); let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [d, e] of [[-dx, p[0] + B.w], [dx, B.w - p[0]], [-dy, p[1] + B.h], [dy, B.h - p[1]]]) { if (Math.abs(d) < 1e-12) { if (e < 0) return false; } else { const r = e / d; if (d < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } } } return true; }
  const corners = B => { const c = Math.cos(B.a), s = Math.sin(B.a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [B.x + i * B.w * c - j * B.h * s, B.y + i * B.w * s + j * B.h * c]); };
  function meet(A, B) { if (Math.hypot(A.x - B.x, A.y - B.y) > Math.hypot(A.w, A.h) + Math.hypot(B.w, B.h)) return false; for (const [P, Q] of [[A, B], [B, A]]) { const L = corners(Q).map(p => local(P, p[0], p[1])); for (const [k, m] of [[0, P.w], [1, P.h]]) if (Math.min(...L.map(p => p[k])) > m || Math.max(...L.map(p => p[k])) < -m) return false; } return true; }
  const segHit = (a, b) => { const o = (x1, y1, x2, y2, x, y) => (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1); return o(a[0], a[1], a[2], a[3], b[0], b[1]) * o(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && o(b[0], b[1], b[2], b[3], a[0], a[1]) * o(b[0], b[1], b[2], b[3], a[2], a[3]) < 0; };

  const radii = S => { const m = new Map(); for (const s of S) if (s.r) { const k = f1(s.r); m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([k, c]) => c > 1 ? `R${k} ×${c}` : `R${k}`); };
  // an opening in words: slot, rectangle or the length of every side
  function opening(S, b, he, big) { const li = S.filter(s => !s.r), ar = S.filter(s => s.r); let what;
      const slot = li.length === 2 && ar.length === 2 && Math.abs(li[0].L - li[1].L) < .05 && Math.abs(ar[0].r - ar[1].r) < .05 && Math.abs(Math.abs(ar[0].w) - Math.PI) < .03, rect = li.length === 4 && ar.length % 4 === 0 && li.every((s, k) => Math.abs(Math.cos(Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) - Math.atan2(li[(k + 1) % 4].b[1] - li[(k + 1) % 4].a[1], li[(k + 1) % 4].b[0] - li[(k + 1) % 4].a[0]))) < .002);
      if (slot) what = `${he ? 'חריץ' : 'Slot'} \u2066${f1(li[0].L + 2 * ar[0].r)}×${f1(2 * ar[0].r)}\u2069`;
      else if (rect) { const r = ar.length ? ar[0].r : 0; what = `${he ? 'פתח' : 'Opening'} \u2066${f1(li[0].L + 2 * r)}×${f1(li[1].L + 2 * r)}\u2069${ar.length ? ` · ${radii(S)[0]}` : ''}`; }
      else if (S.length > 40) what = `${he ? 'צורה' : 'Shape'} \u2066${f1(b.w)}×${f1(b.h)}\u2069`;
      else what = `${he ? 'פתח' : 'Opening'}${big ? '' : ' \u2066' + li.map(s => f1(s.L)).join(' / ') + '\u2069'}${ar.length ? ' · ' + radii(S).join(', ') : ''}`;
      return { what, slot, rect }; }
  function partDims(sh, map, P, n, T, bends) {
    const he = sh.lang === 'he', G = P.flat, b0 = P.b, cx = b0.x0 + b0.w / 2, cy = b0.y0 + b0.h / 2, M = p => map([p[0] - cx, p[1] - cy]), X = v => v - b0.x0, Y = v => v - b0.y0;
    const FG = '#EAF1FF', ACC = '#8FC1FF', DIM = '#FFD48A', FS = 7.5, H = FS * .3528 * .5 + .25, tw = (s, fs) => { sh.g.font = sh.font(fs || FS, true); return sh.g.measureText(s).width / 8; };
    const solid = (x, y) => inRing(x, y, G.pts) && !G.holes.some(h => inRing(x, y, h.pts));
    const geo = [], lines = [], texts = []; for (const R of [G.pts, ...G.holes.map(h => h.pts)]) for (let i = 0; i < R.length; i++) { const p = M([R[i].x, R[i].y]), q = M([R[(i + 1) % R.length].x, R[(i + 1) % R.length].y]); geo.push([...p, ...q]); }
    for (const z of bends || []) { const p = M(z.s.slice(0, 2)), q = M(z.s.slice(2)); geo.push([...p, ...q]); }
    const lim = { x0: 13, x1: 279, y0: T.vy0, y1: 262 }, out = B => corners(B).some(([x, y]) => x < lim.x0 || x > lim.x1 || y < lim.y0 || y > lim.y1);
    const cost = (B, ls) => { let c = 0; if (out(B)) c += 500; for (const t of texts) if (meet(B, t)) c += 200; for (const s of geo) if (cuts(B, s)) c += 26; for (const s of lines) if (cuts(B, s)) c += 30; for (const l of ls || []) { for (const t of texts) if (cuts(t, l)) c += 60; for (const s of geo) if (segHit(l, s)) c += 7; for (const s of lines) if (segHit(l, s)) c += 3; } return c; };
    const word = (B, s, col, fs) => { texts.push(B); let r = B.a * 180 / Math.PI; sh.text(B.x, B.y, s, { fs: fs || FS, bold: true, ha: 'center', va: 'center', rot: r, c: col }); };
    (bends || []).forEach((z, i) => { const p = M(z.s.slice(0, 2)), q = M(z.s.slice(2)); let a = Math.atan2(q[1] - p[1], q[0] - p[0]); if (a > Math.PI / 2 + .001) a -= Math.PI; if (a <= -Math.PI / 2 + .001) a += Math.PI; texts.push({ x: (p[0] + q[0]) / 2 - Math.sin(a) * 2.3, y: (p[1] + q[1]) / 2 + Math.cos(a) * 2.3, a, w: tw(`K${i + 1} · DOWN ${f1(z.ang)}°`, 6.5) / 2, h: 1.6 }); });
    const small = [], missed = [], rows = [], real = typeof root.boxReal === 'function' ? root.boxReal(P) : true, OL = sides(G.pts).S || [];
    // distance from a point to the nearest side, and to the nearest one in another direction, square to each
    const near2 = c => { const l = OL.filter(s => !s.r).map(s => { const dx = (s.b[0] - s.a[0]) / s.L, dy = (s.b[1] - s.a[1]) / s.L, t = (c[0] - s.a[0]) * dx + (c[1] - s.a[1]) * dy, f = [s.a[0] + dx * t, s.a[1] + dy * t]; return { ok: t > -.01 && t < s.L + .01, dx, dy, f, d: Math.hypot(c[0] - f[0], c[1] - f[1]) }; }).filter(z => z.ok).sort((p, q) => p.d - q.d); if (!l.length) return []; const q = l.find(z => Math.abs(z.dx * l[0].dy - z.dy * l[0].dx) > .3); return q ? [l[0], q] : [l[0]]; };
    const pos = c => { if (real) return [f1(X(c[0])), f1(Y(c[1]))]; const n = near2(c); return [n[0] ? f1(n[0].d) : '', n[1] ? f1(n[1].d) : '']; };
    // a number (or a short word) near a spot, joined to it by a thin line
    function tag(x, y, s, o = {}) { const w = tw(s, o.fs) / 2 + .7, h = H + .15; let best = null; if (o.inside) { const B = { x, y, a: 0, w, h }; if (cost(B) < 20) best = { B, c: 0 }; }
      if (!best) for (const d of [3.4, 5.5, 8, 11, 15, 20]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + .2, B = { x: x + Math.cos(a) * (d + w * Math.abs(Math.cos(a))), y: y + Math.sin(a) * d, a: 0, w, h }, l = [x, y, B.x - Math.cos(a) * w * .9, B.y - Math.sin(a) * h], c = cost(B, [l]) + d * .8; if (!best || c < best.c) best = { B, c, l }; }
      if (best.l) { lines.push(best.l); sh.line(...best.l, o.c || ACC, .3); } if (o.ring !== false) sh.rect(best.B.x - w, best.B.y - h, 2 * w, 2 * h, { fc: '#0A2C52', ec: o.c || ACC, lw: .35 }); word(best.B, s, o.c || ACC, o.fs); return best.c; }
    // one straight side: a dimension line beside it, on the side without metal when there is room
    function side(s, force) {  const p = M(s.a), q = M(s.b), L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], e = Math.min(.5, s.L * .1), mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, txt = f1(s.L), w = tw(txt) / 2 + .4; let nn = [-t[1], t[0]]; if (solid(mx + nn[0] * e, my + nn[1] * e)) nn = [-nn[0], -nn[1]];
      let a = Math.atan2(t[1], t[0]); if (a > Math.PI / 2 + .001) a -= Math.PI; if (a <= -Math.PI / 2 + .001) a += Math.PI; let best = null; const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (L >= 2 * w + 4.6) for (const [k, off] of [[1, 5], [1, 9], [1, 13], [1, 17], [-1, 4.5], [-1, 8.5]]) for (const sh1 of [0, -.22, .22]) { const N = [nn[0] * k, nn[1] * k], P1 = [p[0] + N[0] * off, p[1] + N[1] * off], Q1 = [q[0] + N[0] * off, q[1] + N[1] * off], ls = [[...P1, ...Q1], [p[0] + N[0] * .8, p[1] + N[1] * .8, P1[0] + N[0], P1[1] + N[1]], [q[0] + N[0] * .8, q[1] + N[1] * .8, Q1[0] + N[0], Q1[1] + N[1]]];
        if (sh1 && L * .28 < w) continue; const B = { x: mid[0] + N[0] * (off + H + .35) + t[0] * L * sh1, y: mid[1] + N[1] * (off + H + .35) + t[1] * L * sh1, a, w, h: H }, c = cost(B, ls) + off * .5 + (k < 0 ? 12 : 0) + (sh1 ? 2 : 0) + (ls[0][0] < 12 || ls[0][2] < 12 || Math.max(ls[0][0], ls[0][2]) > 279 ? 200 : 0); if (!best || c < best.c) best = { c, B, ls }; }
      if (!s.cc && L >= 1.5 * w && (!best || best.c > 45)) for (const k of [1, -1]) for (const off of [1.1 + H, 2.6 + H]) { const B = { x: mid[0] + nn[0] * k * off, y: mid[1] + nn[1] * k * off, a, w, h: H }, c = cost(B) + off + (k < 0 ? 12 : 0) + 6; if (!best || c < best.c) best = { c, B }; }
      if (best && best.c < (force ? 190 : 70)) { if (best.ls) { const [d, e1, e2] = best.ls; for (const l of [e1, e2]) sh.line(...l, DIM, .25); lines.push(d, e1, e2); arrows(d); } word(best.B, txt, DIM); return; }
      if (s.cc) { missed.push(`${s.id}: ${txt}`); return; } small.push({ s, m: mid, txt }); }
    function arrows(d) { sh.line(...d, DIM, .35); const g = sh.g, dx = d[2] - d[0], dy = d[3] - d[1], n1 = Math.hypot(dx, dy) || 1, ux = dx / n1, uy = dy / n1, head = (x, y, k) => { g.beginPath(); g.moveTo(sh.X(x), sh.Y(y)); g.lineTo(sh.X(x + k * ux * 1.5 - uy * .5), sh.Y(y + k * uy * 1.5 + ux * .5)); g.lineTo(sh.X(x + k * ux * 1.5 + uy * .5), sh.Y(y + k * uy * 1.5 - ux * .5)); g.closePath(); g.fillStyle = DIM; g.fill(); }; head(d[0], d[1], 1); head(d[2], d[3], -1); }
    const gapOf = z => { let m = Infinity; for (const p of z.h.pts) for (let i = 0; i < G.pts.length; i++) { const a = G.pts[i], b = G.pts[(i + 1) % G.pts.length], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)); } return m; };
    function strip(s, own) { const u = [(s.b[0] - s.a[0]) / s.L, (s.b[1] - s.a[1]) / s.L], m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; let v = [-u[1], u[0]]; if (inRing(m[0] + v[0] * .1, m[1] + v[1] * .1, own)) v = [-v[0], -v[1]]; let best = null;
      for (const f of [.5, .3, .7, .15, .85]) { const c = [s.a[0] + u[0] * s.L * f, s.a[1] + u[1] * s.L * f]; for (const o of OL) { if (o.r) continue; const w = [(o.b[0] - o.a[0]) / o.L, (o.b[1] - o.a[1]) / o.L]; if (Math.abs(w[0] * u[1] - w[1] * u[0]) > .004) continue; const d = (o.a[0] - c[0]) * v[0] + (o.a[1] - c[1]) * v[1], q = [c[0] + v[0] * d, c[1] + v[1] * d], t = (q[0] - o.a[0]) * w[0] + (q[1] - o.a[1]) * w[1]; if (d > .1 && t > 0 && t < o.L && (!best || d < best.L)) best = { a: c, b: q, L: d, cc: true, gap: true }; } if (best) return best; } return null; }
    // openings first get their mark, so that sizes keep away from it
    const O = sides(G.pts), H1 = G.holes.map(h => ({ h, f: sides(h.pts), b: box(h.pts) })), jobs = [], rad = [];
    const circ = H1.filter(z => z.f.circle).sort((a, b) => b.f.circle[1] - a.f.circle[1] || a.f.circle[0] - b.f.circle[0]), open = H1.filter(z => !z.f.circle).sort((a, b) => b.b.w * b.b.h - a.b.w * a.b.h), rowsC = [], CC = [];
    // distances between centres of equal holes, each to its nearest one
    function chain(p) { const inn = [p[0]], out = p.slice(1); while (out.length) { let b = null; for (const u of inn) for (const v of out) { const d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (!b || d < b.d - 1e-6) b = { u, v, d }; } inn.push(b.v); out.splice(out.indexOf(b.v), 1); CC.push({ a: [b.u[0], b.u[1]], b: [b.v[0], b.v[1]], L: b.d, cc: true, id: `${b.u.id}–${b.v.id}` }); } }
    // equal holes in straight rows with even spacing are one line: how many, the spacing, and where the first one is
    const byD = new Map(); for (const z of circ) { const d = f1(2 * z.f.circle[2]); byD.set(d, [...(byD.get(d) || []), z]); }
    const uniq = v => v.sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > .05), even = v => v.length < 2 || v.every((x, i) => !i || Math.abs(x - v[i - 1] - (v[v.length - 1] - v[0]) / (v.length - 1)) < .06); let no = 0; const marks = [];
    for (const [d, L] of byD) { const xs = uniq(L.map(z => z.f.circle[0])), ys = uniq(L.map(z => z.f.circle[1])), grid = L.length >= 8 && xs.length * ys.length === L.length && even(xs) && even(ys);
      if (grid) { const px = xs.length > 1 ? f1(xs[1] - xs[0]) : '', py = ys.length > 1 ? f1(ys[1] - ys[0]) : '', first = L.find(z => Math.abs(z.f.circle[0] - xs[0]) < .06 && Math.abs(z.f.circle[1] - ys[0]) < .06); no++; marks.push([first, no]); rowsC.push([String(no), `\u2066${xs.length}×${ys.length} · Ø${d}\u2069 ${he ? 'כל' : 'every'} \u2066${px && py ? px + '×' + py : px || py}\u2069`, ...pos([xs[0], ys[0]])]); }
      else if (L.length > 60) rowsC.push(['', `${L.length} × Ø${d}`, '', '']);
      else for (const z of L) { no++; marks.push([z, no]); rowsC.push([String(no), 'Ø' + d, ...pos(z.f.circle)]); } if (!grid && L.length > 1 && L.length <= 8) chain(L.map(z => Object.assign([z.f.circle[0], z.f.circle[1]], { id: marks.find(m => m[0] === z)[1] }))); }
    open.forEach((z, i) => { const S = z.f.S, id = i < 26 ? String.fromCharCode(65 + i) : 'A' + (i - 25), li = S.filter(s => !s.r), ar = S.filter(s => s.r), big = Math.min(z.b.w, z.b.h) / n >= 13 && S.length <= 40; const {what, slot, rect} = opening(S, z.b, he, big); z.slot = slot;
      const c = G.holes.length ? M([(z.b.x0 + z.b.x1) / 2, (z.b.y0 + z.b.y1) / 2]) : null; let q = [0, 0], k = 0; for (const p of z.h.pts) { q[0] += p.x; q[1] += p.y; k++; } const g = M([q[0] / k, q[1] / k]); tag(...(big ? g : c), id, { inside: true });
      z.id = id; z.c = [(z.b.x0 + z.b.x1) / 2, (z.b.y0 + z.b.y1) / 2]; z.what = what; rows.push([id, what, ...(real ? [f1(X(z.b.x0)), f1(Y(z.b.y0))] : slot ? pos(z.c) : [f1(gapOf(z)), ''])]);
      // the width of metal left between a side of the opening and the edge it runs along
      if (!slot) for (const s of li.filter(s => s.L / n > 8)) { const g = strip(s, z.h.pts); if (g && CC.length < 24) CC.push(g); } if (big && rect) { const r = ar.length ? ar[0].r : 0; for (const s of [li[0], li[1]]) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), ux = (s.b[0] - s.a[0]) / l * r, uy = (s.b[1] - s.a[1]) / l * r; jobs.push({ a: [s.a[0] - ux, s.a[1] - uy], b: [s.b[0] + ux, s.b[1] + uy], L: l + 2 * r }); } if (ar.length) rad.push(ar[0]); }
      else if (big && !slot) { for (const s of li) jobs.push(s); rad.push(...ar); } });
    marks.forEach(([z, i]) => { const [x, y, r] = z.f.circle, c = M([x, y]); tag(c[0], c[1], marks.length <= 14 ? `${i} · Ø${f1(2 * r)}` : String(i), { inside: r * 2 / n > (marks.length <= 14 ? 14 : 7) }); });
    if (O.circle) { const c = M(O.circle); word({ x: c[0], y: c[1] + 4, a: 0, w: tw('Ø' + f1(2 * O.circle[2])) / 2, h: H }, 'Ø' + f1(2 * O.circle[2]), DIM, 9); }
    else { for (const s of O.S) if (!s.r) jobs.push(s); }
    if (O.S && O.S.length <= 160) jobs.sort((a, b) => a.L - b.L).forEach(s => side(s)); else if (O.S) jobs.filter(s => s.L / n > 9).sort((a, b) => a.L - b.L).forEach(s => side(s)); else jobs.forEach(s => side(s));
    const slots = new Map(); for (const z of open) if (z.slot) slots.set(z.what, [...(slots.get(z.what) || []), Object.assign(z.c, { id: z.id })]); for (const l of slots.values()) if (l.length > 1 && l.length <= 8) chain(l);
    // a short distance is drawn on the spot, with its number beside it
    const spot = (a, b, v) => { const p = M(a), q = M(b); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 4.5) arrows([...p, ...q]); else sh.line(...p, ...q, DIM, .35); lines.push([...p, ...q]); tag((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, f1(v), { ring: false, c: DIM, fs: 6.5 }); };
    for (const s of CC) if (s.gap) spot(s.a, s.b, s.L); else side(s);
    const pts = [...marks.map(([z]) => z.f.circle), ...open.filter(z => z.slot).map(z => z.c)]; if (pts.length <= 6) for (const c of pts) for (const e of near2(c)) spot(c, e.f, e.d);
    // radii written beside larger arcs; all of them are counted in the table
    if (O.S && O.S.length <= 60) rad.push(...O.S.filter(s => s.r)); for (const s of rad.slice(0, 40)) if (s.L / n > (rad.length > 12 ? 4.5 : 2)) { const m = M(s.mid); tag(m[0], m[1], 'R' + f1(s.r), { ring: false, c: ACC, fs: 6.5 }); }
    // sides that had no room: a number on the drawing, the size in the table; equal sides next to each other keep their own number
    small.sort((a, b) => b.m[1] - a.m[1] || a.m[0] - b.m[0]); const sm = small.slice(0, 60).map((z, i) => { const s = '•' + (i + 1); tag(z.m[0], z.m[1], s, { c: DIM, fs: 6 }); return [s, z.txt]; });
    // where positions are measured from
    if (real && (rows.length || circ.length)) { const p = M([b0.x0, b0.y0]); for (const l of [[p[0] - 3, p[1], p[0] + 9, p[1]], [p[0], p[1] - 3, p[0], p[1] + 9]]) sh.line(...l, ACC, .7); sh.text(p[0] - 1, p[1] - 1.2, '0,0', { fs: 6.5, bold: true, c: ACC, ha: 'right', va: 'top' }); }
    // ---- the table
    const oar = radii(O.S || []), sd = bends && P.bi ? P.bi.sides : [], bn = sd.map(l => { const q = bends[l.a]; return l.b == null ? [`K${l.a + 1}`, `${he ? 'דופן' : 'side'} · ${q.dir === 'up' ? 'UP' : 'DOWN'} ${f1(q.ang)}°`, f1(l.flat), f1(l.out)] : ['', he ? `בין K${l.a + 1} ל-K${l.b + 1}` : `K${l.a + 1} to K${l.b + 1}`, f1(l.flat), f1(l.out)]; });
    const A = [...rows, ...rowsC], blocks = []; if (A.length) blocks.push({ h: he ? ['', 'חור / פתח', ...(real ? ['משמאל', 'מלמטה'] : ['לשפה', 'לשפה 2'])] : ['', 'HOLE / OPENING', ...(real ? ['LEFT', 'BOTTOM'] : ['TO EDGE', 'EDGE 2'])], r: A });
    if (bn.length) blocks.push({ h: he ? ['', 'צלע בכיפוף', 'בפריסה', 'אחרי, חוץ'] : ['', 'BENT SIDE', 'FLAT', 'BENT, OUT'], r: bn });
    const extra = []; for (let i = 0; i < sm.length; i += 3) extra.push(sm.slice(i, i + 3)); const total = A.length + bn.length + extra.length * 1 + blocks.length * 1.2 + (extra.length ? 1.2 : 0) + (oar.length ? 1.3 : 0) + Math.ceil(missed.length / 4) + 1.2;
    const Ht = T.y1 - T.y0, two = total * 4.7 > Ht, rh = Math.min(5, Ht / (two ? total / 2 + 1.5 : total)), fs = Math.min(7.5, rh / .3528 * .56), cw = two ? (T.x1 - T.x0 - 4) / 2 : T.x1 - T.x0; let col = 0, y = T.y1;
    const x0 = () => T.x0 + (two ? (he ? 1 - col : col) * (cw + 4) : 0), next = k => { if (y - k * rh < T.y0 && !col && two) { col = 1; y = T.y1; } };
    const cell = (c, s, o = {}) => { const L = x0(), at = he ? [cw - 1.5, cw - 10, cw * .36, cw * .14] : [1.5, 10, cw * .72, cw * .94]; sh.text(L + at[c], y - rh / 2, s, { fs, va: 'center', ha: c < 2 ? (he ? 'right' : 'left') : (he ? 'center' : 'center'), ...o }); };
    const head = s => { sh.rect(x0(), y - rh, cw, rh, { fc: '#0A2C52' }); s.forEach((q, c) => q && cell(c, q, { c: ACC, bold: true, fs: fs * .88 })); y -= rh; };
    const rule = () => sh.line(x0(), y, x0() + cw, y, '#2A5C93', .3);
    sh.text(he ? T.x1 : T.x0, T.y1 + 3.2, he ? 'טבלת מידות (מ"מ)' : 'DIMENSIONS (mm)', { fs: 8, bold: true, ha: he ? 'right' : 'left', va: 'center' });
    for (const B of blocks) { next(2); head(B.h); for (const r of B.r) { if (y - rh < T.y0 && !col && two) { col = 1; y = T.y1; head(B.h); } r.forEach((q, c) => cell(c, q, c ? {} : { bold: true, c: ACC })); y -= rh; rule(); } y -= rh * .2; }
    if (extra.length) { next(2); head(he ? ['', 'צלעות קצרות', '', ''] : ['', 'SHORT SIDES', '', '']); for (const r of extra) { if (y - rh < T.y0 && !col && two) { col = 1; y = T.y1; } r.forEach(([a, v], i) => { const w = cw / 3, L = he ? x0() + cw - i * w - 2 : x0() + i * w + 2; sh.text(L, y - rh / 2, a, { fs, bold: true, c: DIM, va: 'center', ha: he ? 'right' : 'left' }); sh.text(he ? L - 9 : L + 9, y - rh / 2, v, { fs, va: 'center', ha: he ? 'right' : 'left' }); }); y -= rh; rule(); } y -= rh * .2; }
    if (oar.length) { next(1); sh.text(he ? x0() + cw - 1.5 : x0() + 1.5, y - rh / 2, `${he ? 'רדיוסים בהיקף' : 'Outline radii'}: \u2066${oar.join(' · ')}\u2069`, { fs, va: 'center', ha: he ? 'right' : 'left' }); y -= rh; }
    for (let i = 0; i < missed.length; i += 4) { next(1); sh.text(he ? x0() + cw - 1.5 : x0() + 1.5, y - rh / 2, `${i ? '' : he ? 'בין מרכזי חורים: ' : 'Between centres: '}\u2066${missed.slice(i, i + 4).join(' · ')}\u2069`, { fs, va: 'center', ha: he ? 'right' : 'left' }); y -= rh; }
    return { holes: circ.length, openings: open.length, sides: jobs.length, inTable: small.length };
  }
  root.MW_DIMS = { partDims, sides, opening, box };
})(typeof self !== 'undefined' ? self : globalThis);
