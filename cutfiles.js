// MW Studio – production files, shared by the order site (index.html) and the back office (admin.html).
// DXF in the R12 format, millimetres, true arcs and circles. Layers: CUT = cutting · BEND_UP / BEND_DOWN = bend lines ·
// ENGRAVE = marks on the face, not cut · SHEET = outline of the raw sheet and INFO = part numbers, both for orientation only, not for cutting.
(function (root) {
  const f = n => String(+(+n).toFixed(4));
  // Files are read as short straight steps of 5° at most. Here every run of steps on one circle becomes an arc again.
  // Answer: {circle:[x,y,r]} or {v:[[x,y,bulge]…]}
  function arcs(pts) {
    const n = pts.length, V = pts.map(p => ({ x: p.x, y: p.y, b: 0 }));
    if (n < 4) return { v: V };
    const cen = (a, b, c) => { const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-9) return null; const A = a.x * a.x + a.y * a.y, B = b.x * b.x + b.y * b.y, C = c.x * c.x + c.y * c.y, x = (A * (b.y - c.y) + B * (c.y - a.y) + C * (a.y - b.y)) / d, y = (A * (c.x - b.x) + B * (a.x - c.x) + C * (b.x - a.x)) / d; return { x, y, r: Math.hypot(a.x - x, a.y - y) }; };
    const ang = (c, a, b) => Math.atan2((a.x - c.x) * (b.y - c.y) - (a.y - c.y) * (b.x - c.x), (a.x - c.x) * (b.x - c.x) + (a.y - c.y) * (b.y - c.y));
    const at = i => pts[((i % n) + n) % n], LIM = 7.6 * Math.PI / 180, tol = r => Math.min(.02, Math.max(.004, r * 2e-5));
    // points on one straight line are not an arc: the "circle" through them is endless and would swallow the corners that follow
    const step = i => { const c = cen(at(i), at(i + 1), at(i + 2)); if (!c) return null; const s = ang(c, at(i), at(i + 1)), t = ang(c, at(i + 1), at(i + 2)); return c.r < 1e5 && Math.abs(s) > 2e-4 && Math.abs(s) < LIM && Math.abs(t) < LIM && Math.abs(s - t) < Math.max(2e-3, Math.abs(s) * .06) ? { c, s } : null; };
    const same = (k, i) => { const p = at(i + 1), s = ang(k.c, at(i), p); return Math.abs(Math.hypot(p.x - k.c.x, p.y - k.c.y) - k.c.r) < tol(k.c.r) && Math.abs(s - k.s) < Math.max(2e-3, Math.abs(k.s) * .06); };
    { const k = step(0); if (k && n >= 24) { let all = true; for (let i = 0; i < n && all; i++) all = same(k, i); if (all) return { circle: [k.c.x, k.c.y, k.c.r] }; } }
    let s0 = 0; for (let i = 0; i < n; i++) { const k = step(i - 1); if (!k || !same(k, i - 2)) { s0 = i; break; } } // start at a corner, not inside an arc
    const out = []; let i = s0; const end = s0 + n;
    while (i < end) {
      const k = i + 3 <= end ? step(i) : null; let j = i + 2;
      if (k) { while (j < end && same(k, j)) j++; }
      if (k && j - i >= 3) { let a = i; // half a turn at most in one bulge
        while (a < j) { const m = Math.min(j, a + Math.max(1, Math.floor(Math.PI * .95 / Math.abs(k.s)))); let sw = 0; for (let q = a; q < m; q++) sw += ang(k.c, at(q), at(q + 1)); out.push({ x: at(a).x, y: at(a).y, b: Math.tan(sw / 4) }); a = m; }
        i = j; } else { out.push({ x: at(i).x, y: at(i).y, b: 0 }); i++; }
    }
    return { v: out };
  }
  function doc(layers) {
    const e = [], lay = { CUT: 7, BEND_UP: 3, BEND_DOWN: 30, ENGRAVE: 6, SHEET: 8, INFO: 8 };
    return {
      ring(pts, L, pose) { const g = arcs(pts), p = pose || (q => q); if (g.circle) { const c = p({ x: g.circle[0], y: g.circle[1] }); e.push('0', 'CIRCLE', '8', L, '10', f(c.x), '20', f(c.y), '30', '0', '40', f(g.circle[2])); return; }
        e.push('0', 'POLYLINE', '8', L, '66', '1', '10', '0', '20', '0', '30', '0', '70', '1'); for (const q of g.v) { const c = p(q); e.push('0', 'VERTEX', '8', L, '10', f(c.x), '20', f(c.y), '30', '0'); if (q.b) e.push('42', String(+q.b.toFixed(9))); } e.push('0', 'SEQEND', '8', L); },
      path(pts, L, p) { e.push('0', 'POLYLINE', '8', L, '66', '1', '10', '0', '20', '0', '30', '0', '70', '0'); for (const q of pts) { const c = p(q); e.push('0', 'VERTEX', '8', L, '10', f(c.x), '20', f(c.y), '30', '0'); } e.push('0', 'SEQEND', '8', L); },
      line(a, b, L) { e.push('0', 'LINE', '8', L, '10', f(a.x), '20', f(a.y), '30', '0', '11', f(b.x), '21', f(b.y), '31', '0'); },
      text(x, y, h, t, L, rot) { e.push('0', 'TEXT', '8', L, '10', f(x), '20', f(y), '30', '0', '40', f(h), '1', t, '50', f(rot || 0)); },
      done() { const o = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '9', '$MEASUREMENT', '70', '1', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0', '0', 'ENDTAB', '0', 'TABLE', '2', 'LAYER', '70', String(layers.length)];
        for (const l of layers) o.push('0', 'LAYER', '2', l, '70', '0', '62', String(lay[l]), '6', 'CONTINUOUS'); o.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'); return o.concat(e, ['0', 'ENDSEC', '0', 'EOF']).join('\n') + '\n'; }
    };
  }
  function drawPart(D, P, pose) {
    D.ring(P.flat.pts, 'CUT', pose); P.flat.holes.forEach(h => D.ring(h.pts, 'CUT', pose));
    for (const q of P.eng || []) if (q.closed && q.pts.length > 2) D.ring(q.pts, 'ENGRAVE', pose); else if (q.pts.length === 2) D.line(pose(q.pts[0]), pose(q.pts[1]), 'ENGRAVE'); else D.path(q.pts, 'ENGRAVE', pose);
    for (const b of P.bends || []) { const L = b.dir === 'up' ? 'BEND_UP' : 'BEND_DOWN', a = pose({ x: b.s[0], y: b.s[1] }), c = pose({ x: b.s[2], y: b.s[3] }); D.line(a, c, L); D.text((a.x + c.x) / 2, (a.y + c.y) / 2, Math.max(2, Math.min(P.b.w, P.b.h) / 30), `${b.dir === 'up' ? 'UP' : 'DOWN'} ${b.ang}`, L); }
  }
  // one part, lower-left corner at 0,0
  function partDXF(P) { const D = doc(['CUT', 'BEND_UP', 'BEND_DOWN', ...((P.eng || []).length ? ['ENGRAVE'] : [])]); drawPart(D, P, q => ({ x: q.x - P.b.x0, y: q.y - P.b.y0 })); return D.done(); }
  // turned by a degrees: size of the box around the part and the shift that brings its corner to 0,0
  function pose(P, a) { const r = a * Math.PI / 180, c = Math.round(Math.cos(r) * 1e12) / 1e12, s = Math.round(Math.sin(r) * 1e12) / 1e12; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of P.flat.pts) { const x = p.x - P.b.x0, y = p.y - P.b.y0, u = x * c - y * s, v = x * s + y * c; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    return { c, s, ox: -x0, oy: -y0, w: x1 - x0, h: y1 - y0 }; }
  const move = (P, x, y, a) => { const o = pose(P, a); return p => { const u = p.x - P.b.x0, v = p.y - P.b.y0; return { x: x + o.ox + u * o.c - v * o.s, y: y + o.oy + u * o.s + v * o.c }; }; };
  // nest = the saved arrangement {W,H,z:[[W,H] of every sheet],s:[[share,[part,x,y,angle]…]…]}
  function nestDXF(nest, i, parts) { const D = doc(['CUT', 'BEND_UP', 'BEND_DOWN', ...(parts.some(P => (P.eng || []).length) ? ['ENGRAVE'] : []), 'SHEET', 'INFO']), [W, H] = nest.z ? nest.z[i] : [nest.W, nest.H]; D.ring([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }], 'SHEET');
    for (const [k, x, y, a] of nest.s[i].slice(1)) { const P = parts[k], m = move(P, x, y, a), o = pose(P, a); drawPart(D, P, m); const h = Math.max(4, Math.min(30, Math.min(o.w, o.h) / 6)); D.text(x + o.w / 2 - h, y + o.h / 2 - h / 2, h, P.id, 'INFO'); }
    return D.done(); }
  // identical sheets are one file, cut several times: [{i, list:[sheet numbers]}]
  function groups(nest) { const m = new Map(); nest.s.forEach((b, i) => { const k = JSON.stringify([nest.z && nest.z[i], ...b.slice(1)]); if (m.has(k)) m.get(k).list.push(i + 1); else m.set(k, { i, list: [i + 1] }); }); return [...m.values()]; }
  // bars: every cut in order, for a spreadsheet
  function barsCSV(nest, parts, label) { const q = v => `"${String(v).replace(/[⁦⁩‏]/g, '').replace(/"/g, '""')}"`, o = [['מוט', 'חיתוך', 'חלק', 'שם', 'אורך (מ"מ)', 'תחילת החלק במוט (מ"מ)', 'שארית המוט (מ"מ)'].map(q).join(',')];
    nest.s.forEach((b, i) => b.slice(1).forEach(([k, x, L], j) => o.push([i + 1, j + 1, parts[k].id, parts[k].name, f(L), f(x), j ? '' : Math.round(b[0])].map(q).join(',')))); return '\ufeff' + (label ? q(label) + '\n' : '') + o.join('\n'); }
  // ---------- checks for moving parts by hand ----------
  // S = placed shape {R:[[x,y]…] rings (outline first), x0,y0,x1,y1}
  function placed(P, x, y, a) { const m = move(P, x, y, a), o = pose(P, a); return { R: [P.flat.pts, ...P.flat.holes.map(h => h.pts)].map(r => r.map(p => { const q = m(p); return [q.x, q.y]; })), x0: x, y0: y, x1: x + o.w, y1: y + o.h }; }
  const shift = (S, dx, dy) => ({ R: S.R.map(r => r.map(p => [p[0] + dx, p[1] + dy])), x0: S.x0 + dx, y0: S.y0 + dy, x1: S.x1 + dx, y1: S.y1 + dy });
  function inMetal(p, R) { let c = false; for (const r of R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  const pd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let u = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const x = a[0] + u * dx - p[0], y = a[1] + u * dy - p[1]; return x * x + y * y; };
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function segs(S, B, g) { const o = []; for (const r of S.R) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (Math.max(a[0], b[0]) < B.x0 - g || Math.min(a[0], b[0]) > B.x1 + g || Math.max(a[1], b[1]) < B.y0 - g || Math.min(a[1], b[1]) > B.y1 + g) continue; o.push([a, b]); } return o; }
  function apart(A, B, gap) { const g = gap - .02; if (A.x0 >= B.x1 + g || B.x0 >= A.x1 + g || A.y0 >= B.y1 + g || B.y0 >= A.y1 + g) return true;
    const sa = segs(A, B, g), sb = segs(B, A, g), g2 = g * g;
    for (const [a, b] of sa) for (const [c, d] of sb) { if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) - g || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) - g || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) - g || Math.max(c[1], d[1]) < Math.min(a[1], b[1]) - g) continue;
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return false; if (pd(a, c, d) < g2 || pd(b, c, d) < g2 || pd(c, a, b) < g2 || pd(d, a, b) < g2) return false; }
    return !inMetal(A.R[0][0], B.R) && !inMetal(B.R[0][0], A.R); }
  const free = (S, others, q) => S.x0 >= q.margin - .02 && S.y0 >= q.margin - .02 && S.x1 <= q.W - q.margin + .02 && S.y1 <= q.H - q.margin + .02 && others.every(o => apart(S, o, q.gap));
  // the nearest allowed place to the wanted one, no farther than reach; null when there is none
  function nearest(P, x, y, a, others, q, reach) {
    const o = pose(P, a), mx = q.W - q.margin - o.w, my = q.H - q.margin - o.h; if (mx < q.margin - .02 || my < q.margin - .02) return null;
    const cx = v => Math.max(q.margin, Math.min(mx, v)), cy = v => Math.max(q.margin, Math.min(my, v)); x = cx(x); y = cy(y);
    const S0 = placed(P, 0, 0, a), near = others.filter(t => t.x1 > x - reach - q.gap && t.x0 < x + o.w + reach + q.gap && t.y1 > y - reach - q.gap && t.y0 < y + o.h + reach + q.gap), ok = (u, v) => free(shift(S0, u, v), near, q);
    if (ok(x, y)) return { x, y };
    for (let r = 3; r <= reach; r += r < 60 ? 3 : 6) { const n = Math.min(48, 16 + Math.floor(r / 4)); let hit = null;
      for (let k = 0; k < n && !hit; k++) { const t = 2 * Math.PI * k / n, u = cx(x + r * Math.cos(t)), v = cy(y + r * Math.sin(t)); if (ok(u, v)) hit = { x: u, y: v }; }
      if (!hit) continue;
      const pull = (tx, ty) => { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ok(hit.x + (tx - hit.x) * m, hit.y + (ty - hit.y) * m)) lo = m; else hi = m; } hit = { x: hit.x + (tx - hit.x) * lo, y: hit.y + (ty - hit.y) * lo }; };
      pull(x, y); pull(x, hit.y); pull(hit.x, y); return hit; }
    return null; }
  // ---------- zip (stored) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  function zip(files) { const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const [name, text] of files) { const data = typeof text === 'string' ? enc.encode(text) : text, nb = enc.encode(name); let c = 0xFFFFFFFF; for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ (c >>> 8); const crc = (c ^ 0xFFFFFFFF) >>> 0;
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true); parts.push(new Uint8Array(h.buffer), nb, data);
      const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nb.length, true); d.setUint32(42, off, true); cen.push(new Uint8Array(d.buffer), nb); off += 30 + nb.length + data.length; }
    const size = cen.reduce((s, a) => s + a.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/zip' }); }
  root.MW_CUT = { arcs, partDXF, nestDXF, groups, barsCSV, pose, placed, free, apart, nearest, zip };
})(typeof self !== 'undefined' ? self : globalThis);
