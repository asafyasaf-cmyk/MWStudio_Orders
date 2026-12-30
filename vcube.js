/* MW Studio – the view cube, one for the order site and the assembly window: glass with drawing lines and chamfered edges, without text; arrows for the directions of the part.
   MWCube() → { sc, cam, zones, draw(renderer, quaternion, hot, x, y, w, W, H) }; zones = 26 invisible boxes for tapping, userData.d = the direction to look from. */
window.MWCube = () => {
  const ST = { lo: 0x2A66A8, hi: 0x9CCBF2, line: 0xF2F9FF, lo2: .95, op: .55, cut: .085, hot: 0xFFB648, back: .28 };
  const T = THREE, sc = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .1, 30), zones = [], IN = .3, V = (x, y, z) => new T.Vector3(x, y, z), a = V(), b = V(), LT = V(-.35, .8, .5).normalize(), col = h => new T.Color(h).convertSRGBToLinear(), LO = col(ST.lo), HI = col(ST.hi), HOT = col(ST.hot), iq = new T.Quaternion();
  const mb = (c, o, x) => new T.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: o, ...x }), ln = (pts, c, o) => { const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col(c), toneMapped: false, transparent: true, opacity: o })); sc.add(l); return l; };
  const c = ST.cut, H = .5, F = [], out = [];
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const d = [i, j, k], n = d.filter(Boolean).length; if (!n) continue;
    // tapping: a side, an edge or a corner, larger than what is drawn
    const z = v => v ? H - IN : 2 * IN, p = v => v * (H + IN) / 2, m = new T.Mesh(new T.BoxGeometry(z(i), z(j), z(k))); m.position.set(p(i), p(j), p(k)); m.visible = false; m.userData.d = V(i, j, k); sc.add(m); zones.push(m);
    // the facet itself
    let q; if (n === 1) { const u = d.findIndex(Boolean), s = (x, y) => { const r = [0, 0, 0]; r[u] = d[u] * H; r[(u + 1) % 3] = x * (H - c); r[(u + 2) % 3] = y * (H - c); return V(...r); }; q = [s(-1, -1), s(1, -1), s(1, 1), s(-1, 1)]; }
    else if (n === 2) { const u = d.indexOf(0), v = (u + 1) % 3, w = (u + 2) % 3, s = (x, e) => { const r = [0, 0, 0]; r[u] = x * (H - c); r[v] = d[v] * (e ? H : H - c); r[w] = d[w] * (e ? H - c : H); return V(...r); }; q = [s(-1, 1), s(1, 1), s(1, 0), s(-1, 0)]; }
    else { const s = e => V(...d.map((v, x) => v * (x === e ? H : H - c))); q = [s(0), s(1), s(2)]; }
    const N = V(i, j, k).normalize(); if (a.subVectors(q[1], q[0]).cross(b.subVectors(q[2], q[0])).dot(N) < 0) q.reverse();
    const f = new T.Mesh(new T.BufferGeometry().setFromPoints(q.length === 3 ? q : [q[0], q[1], q[2], q[0], q[2], q[3]]), mb(0xffffff, ST.op)); f.userData = { n: N, m, k: n }; f.renderOrder = 1; sc.add(f); F.push(f);
    if (n === 1) q.forEach((x, y) => out.push(x, q[(y + 1) % 4])); if (n === 3) q.forEach((x, y) => out.push(x, q[(y + 1) % 3])); }
  const L = out.map(p => p.clone().multiplyScalar(1.004)); ln(L, ST.line, ST.lo2).renderOrder = 2; ln(L, ST.line, ST.back).renderOrder = 0;
  // the directions of the part: X red, Y green, Z blue, from the front left lower corner
  const O = V(-.55, -.55, .55), rod = (d, h) => { const g = new T.Group(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d), m = mb(col(h), 1), r = new T.Mesh(new T.CylinderGeometry(.018, .018, 1.2, 10), m), t = new T.Mesh(new T.ConeGeometry(.05, .16, 16), m); r.position.y = .6; t.position.y = 1.26; g.add(r, t); g.quaternion.copy(q); g.position.copy(O); sc.add(g); };
  rod(V(1, 0, 0), 0xFF5B50); rod(V(0, 0, -1), 0x4CCB7B); rod(V(0, 1, 0), 0x4FA8FF); { const o = new T.Mesh(new T.SphereGeometry(.036, 14, 10), mb(col(0xEAF4FF), 1)); o.position.copy(O); sc.add(o); }
  return { sc, cam, zones, draw(ren, q, hot, x, y, w, W, Hh) {
    cam.quaternion.copy(q); a.set(0, 0, 1).applyQuaternion(q); cam.position.copy(a).multiplyScalar(6.35); cam.updateMatrixWorld();
    for (const f of F) { const l = Math.max(0, b.copy(f.userData.n).applyQuaternion(iq.copy(q).invert()).dot(LT)); f.material.color.copy(LO).lerp(HI, Math.min(1, .12 + l * 1.02 + (f.userData.k > 1 ? .1 : 0))); if (f.userData.m === hot) f.material.color.lerp(HOT, .9); f.material.opacity = f.userData.m === hot ? .9 : ST.op; }
    ren.autoClear = false; ren.setScissorTest(true); ren.setScissor(x, y, w, w); ren.setViewport(x, y, w, w); ren.clearDepth(); ren.render(sc, cam); ren.setScissorTest(false); ren.setViewport(0, 0, W, Hh); ren.autoClear = true; } };
};
/* the same cube over the sample of steps 2 and 3, which has its own 3D program (sample.js): it turns box > div, and we draw the cube at that angle in a small picture of our own */
window.MWCubeOn = (box, view) => {
  const d = box.firstElementChild, cv = document.createElement('canvas'); let R, C, hot = null, raf = 0, sz = 0; d.hidden = true; box.append(cv);
  try { R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch (e) { box.hidden = true; return; } R.setClearColor(0x000000, 0); R.outputEncoding = THREE.sRGBEncoding; C = MWCube();
  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), ray = new THREE.Raycaster(), draw = () => { raf = 0; const w = box.offsetWidth, m = /matrix3d\((.*)\)/.exec(d.style.transform); if (!w || !m) return; if (w !== sz) { sz = w; R.setPixelRatio(Math.min(3, devicePixelRatio || 1)); R.setSize(w, w); }
    const t = m[1].split(',').map(Number); M.set(t[0], -t[4], t[8], 0, -t[1], t[5], -t[9], 0, t[2], -t[6], t[10], 0, 0, 0, 0, 1); q.setFromRotationMatrix(M).invert(); R.clear(); C.draw(R, q, hot, 0, 0, w, w, w); }, soon = () => { raf = raf || requestAnimationFrame(draw); };
  new MutationObserver(soon).observe(d, { attributes: true, attributeFilter: ['style'] }); new ResizeObserver(soon).observe(box);
  const at = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), C.cam); const h = ray.intersectObjects(C.zones, false)[0]; return h ? h.object : null; };
  cv.addEventListener('pointermove', e => { const h = e.pointerType === 'mouse' ? at(e) : null; if (h !== hot) { hot = h; soon(); } }); cv.addEventListener('pointerleave', () => { hot = null; soon(); });
  cv.addEventListener('click', e => { const h = at(e); if (!h) return; const v = h.userData.d; view(Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) > 1 ? 'iso' : v.z > 0 ? 'front' : v.z ? 'back' : v.x > 0 ? 'right' : v.x ? 'left' : v.y > 0 ? 'top' : 'iso'); }); soon(); };
