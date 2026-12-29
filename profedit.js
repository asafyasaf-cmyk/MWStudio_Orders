/* MW Studio – changing a profile that came as STEP: shortening an end, a mitre at an end, and round holes. The solid itself is cut (OpenCascade),
   written back as a STEP file and read again, so the price, the drawing, the bar, a saved project and the order all follow the new shape.
   Uses the globals of index.html (S, el, fmt, loadOCC, barFrame, barPartGeo, cutEdges, solidPartsFromSTEP, afterParts…). */
let PE = null;
const PE_F = { top: ['למעלה', 1], bottom: ['למטה', 1], left: ['שמאל', 0], right: ['ימין', 0] };   // side : [name, across the height]
function peDlg() {
  let d = $('peDlg'); if (d) return d; d = el('dialog'); d.id = 'peDlg'; d.setAttribute('aria-labelledby', 'peT');
  d.innerHTML = `<div class="behead"><h2 id="peT"></h2><button type="button" id="peX" aria-label="סגירה">✕</button></div><div id="peP" class="pills"></div><div id="peV"></div><p class="hint" id="peL"></p>
<div class="pe2"><fieldset><legend>קצה ההתחלה</legend><div class="pe3"><label>קיצור (מ״מ)<input id="peC0" type="number" min="0" step="any" inputmode="decimal" value="0"></label><label>זווית (°)<input id="peA0" type="number" min="-70" max="70" step="any" inputmode="decimal" value="0"></label><label>כיוון הזווית<select id="peD0"><option value="y">בגובה</option><option value="z">ברוחב</option></select></label></div></fieldset>
<fieldset><legend>קצה הסוף</legend><div class="pe3"><label>קיצור (מ״מ)<input id="peC1" type="number" min="0" step="any" inputmode="decimal" value="0"></label><label>זווית (°)<input id="peA1" type="number" min="-70" max="70" step="any" inputmode="decimal" value="0"></label><label>כיוון הזווית<select id="peD1"><option value="y">בגובה</option><option value="z">ברוחב</option></select></label></div></fieldset></div>
<div class="pehh"><b>חורים</b><button type="button" id="peH">+ הוספת חור</button></div><div id="peHs"></div><div class="msg err" id="peE" role="alert" hidden></div>
<div class="btns"><button type="button" class="pri grow" id="peOk">שמירת השינויים</button><button type="button" id="peO" hidden>חזרה לקובץ המקורי</button><button type="button" id="peN">ביטול</button></div>`;
  document.body.append(d); $('peX').onclick = $('peN').onclick = () => { if (!PE.busy) d.close(); }; d.addEventListener('cancel', e => { if (PE && PE.busy) e.preventDefault(); });
  for (const i of ['peC0', 'peA0', 'peD0', 'peC1', 'peA1', 'peD1']) $(i).addEventListener('input', peDraw);
  $('peH').onclick = () => { PE.h.push({ f: 'top', x: '', o: 0, d: '', thru: true }); peHoles(); peDraw(); const l = $('peHs').lastElementChild; if (l) l.querySelector('input').focus(); };
  $('peOk').onclick = peSave; $('peO').onclick = async () => { await peApply(PE.F.src, null); };
  return d; }
function editProf(F, P) {
  const ps = S.parts.filter(p => p.fid === F.fid && p.kind === 'solid'); P = P || ps[0]; if (!P) return; const d = peDlg(), sec = profNow().sec, g = barPartGeo(P); g.computeBoundingBox(); const b = g.boundingBox;
  PE = { F, P, ps, L: b.max.x - b.min.x, x0: b.min.x, H: sec.h, B: sec.w, h: [], busy: false, ed: null }; try { const e = cutEdges(g); PE.ed = [...e.attributes.position.array]; e.dispose(); } catch (e) { console.warn(e); }
  $('peT').textContent = `עריכת פרופיל · ${P.id}`; const w = $('peP'); w.innerHTML = ''; w.hidden = ps.length < 2; for (const p of ps) { const x = el('button', null, `${p.id} · L ${fmt(measure(p).len)}`); x.type = 'button'; x.setAttribute('aria-pressed', p === P); x.onclick = () => { if (!PE.busy) editProf(F, p); }; w.append(x); }
  for (const i of ['peC0', 'peA0', 'peC1', 'peA1']) $(i).value = 0; $('peD0').value = $('peD1').value = 'y'; $('peE').hidden = true; $('peO').hidden = !F.src; $('peOk').textContent = 'שמירת השינויים'; peHoles(); if (!d.open) d.showModal(); peDraw(); d.scrollTop = 0; }
function peHoles() {
  const w = $('peHs'); w.innerHTML = ''; if (!PE.h.length) w.append(el('p', 'hint', 'חורים שכבר יש בקובץ נשארים כמו שהם.'));
  PE.h.forEach((h, i) => { const r = el('div', 'peh'), f = (t, k, ph) => { const l = el('label', null, t), x = el('input'); x.type = 'number'; x.step = 'any'; x.inputMode = 'decimal'; x.value = h[k]; if (ph) x.placeholder = ph; x.oninput = () => { h[k] = x.value; peDraw(); }; l.append(x); return l; };
    const s = el('label', null, 'צד'), q = el('select'); for (const k in PE_F) q.append(new Option(PE_F[k][0], k)); q.value = h.f; q.onchange = () => { h.f = q.value; peDraw(); }; s.append(q);
    const t = el('label', 'chk'), c = el('input'); c.type = 'checkbox'; c.checked = h.thru; c.onchange = () => { h.thru = c.checked; }; t.append(c, document.createTextNode('דרך שני הצדדים'));
    const x = el('button', null, 'הסרת החור'); x.type = 'button'; x.onclick = () => { PE.h.splice(i, 1); peHoles(); peDraw(); }; r.append(s, f('מרחק מההתחלה (מ״מ)', 'x'), f('קוטר (מ״מ)', 'd'), f('היסט מהמרכז (מ״מ)', 'o'), t, x); w.append(r); }); }
// the ends as typed: the cut starts at the longest point, a positive angle opens towards the top (or the right)
const peEnd = i => ({ c: +$('peC' + i).value || 0, a: +$('peA' + i).value || 0, d: $('peD' + i).value });
const peSpan = e => { const t = Math.tan(Math.abs(e.a) * Math.PI / 180); return t * (e.d === 'y' ? PE.H : PE.B); };
function peBad() { const e = [peEnd(0), peEnd(1)], L = PE.L; if (e.some(x => x.c < 0)) return 'הקיצור לא יכול להיות שלילי.'; if (e.some(x => Math.abs(x.a) > 70)) return 'הזווית היא עד 70°.'; if (e[0].c + e[1].c + Math.max(peSpan(e[0]), peSpan(e[1])) > L - 5) return 'לא נשאר מספיק מהפרופיל. הקטינו את הקיצור או את הזווית.';
  for (const h of PE.h) { const d = +h.d, x = +h.x, o = +h.o || 0, w = PE_F[h.f][1] ? PE.B : PE.H; if (!(d > 0) || h.x === '') return 'השלימו לכל חור מרחק וקוטר.'; if (Math.abs(o) + d / 2 > w / 2 - .5) return 'חור יוצא מהדופן. הקטינו את הקוטר או את ההיסט.'; if (x - d / 2 < 0 || x + d / 2 > L) return 'חור יוצא מאורך הפרופיל.'; }
  if (!PE.h.length && e.every(x => !x.c && !x.a)) return 'עוד לא שיניתם כלום.'; return ''; }
function peDraw() {
  const { L, H, B, x0 } = PE, W = 640, kx = 600 / L, e = [peEnd(0), peEnd(1)]; let out = '', y = 18;
  for (const [k, S2, nm, off] of [['y', H, 'מהצד', 0], ['z', B, 'מלמעלה', B / 2]]) { const hh = Math.max(34, Math.min(84, S2 * kx)), ky = hh / S2, X = v => 20 + v * kx, Y = v => y + hh - v * ky, t = i => e[i].d === k ? Math.tan(e[i].a * Math.PI / 180) * S2 : 0, s = i => e[i].d === k ? 0 : 0;
    const a = [e[0].c + s(0) + Math.max(0, -t(0)), e[0].c + s(0) + Math.max(0, t(0))], b = [L - e[1].c - s(1) - Math.max(0, -t(1)), L - e[1].c - s(1) - Math.max(0, t(1))];
    out += `<rect class="was" x="20" y="${y}" width="600" height="${hh}"/><path class="now" d="M${X(a[0])} ${Y(0)}L${X(a[1])} ${Y(S2)}L${X(b[1])} ${Y(S2)}L${X(b[0])} ${Y(0)}Z"/>`; let q = '';
    if (PE.ed) for (let i = 0; i < PE.ed.length; i += 6) { const p = PE.ed, j = k === 'y' ? 1 : 2; q += `M${X(p[i] - x0).toFixed(1)} ${Y(p[i + j] + off).toFixed(1)}L${X(p[i + 3] - x0).toFixed(1)} ${Y(p[i + 3 + j] + off).toFixed(1)}`; } out += `<path class="ed" d="${q}"/>`;
    for (const h of PE.h) { const d = +h.d, vert = PE_F[h.f][1]; if (!(d > 0) || h.x === '' || vert !== (k === 'z' ? 1 : 0)) continue; out += `<ellipse class="ho" cx="${X(+h.x)}" cy="${Y(S2 / 2 + (+h.o || 0))}" rx="${Math.max(2, d / 2 * kx)}" ry="${d / 2 * ky}"/>`; }
    out += `<text x="${W - 20}" y="${y - 5}">${MW_LANG.t(nm)}</text>`; y += hh + 30; }
  $('peV').innerHTML = `<svg viewBox="0 0 ${W} ${y - 14}" role="img" aria-label="${MW_LANG.t('הפרופיל אחרי השינוי')}">${out}</svg>`; const n = L - e[0].c - e[1].c; $('peL').textContent = `אורך: ⁦${fmt(L)}⁩ מ״מ בקובץ, ⁦${fmt(Math.max(0, n))}⁩ מ״מ אחרי השינוי. ההתחלה בצד שמאל של הציור.`; if (!$('peE').hidden) $('peE').hidden = true; }
const peErr = t => { $('peE').hidden = false; $('peE').textContent = t; $('peE').scrollIntoView({ block: 'nearest' }); };
async function peSave() {
  if (PE.busy) return; const bad = peBad(); if (bad) { peErr(bad); return; } const { F, P } = PE, b = $('peOk'); PE.busy = true; b.disabled = true; b.textContent = 'מכין את הפרופיל…'; await new Promise(r => setTimeout(r, 40));
  try { const R = await loadOCC(), sec = profNow().sec, all = [], e = [peEnd(0), peEnd(1)], hs = PE.h.map(h => ({ ...h, x: +h.x, o: +h.o || 0, d: +h.d })), BIG = 2 * (PE.H + PE.B) + 50, V = x => R.measureVolume(x);
    for (const p of PE.ps) for (let i = 0; i < p.solid.shapes.length; i++) { let sh = p.solid.shapes[i]; if (p === P) {
        const Fr = barFrame(p.solid.inst[i], sec), AX = a => a === 'x' ? [1, 0, 0] : a === 'y' ? [0, 1, 0] : [0, 0, 1]; let s = sh.clone(); for (const [a, d] of Fr.ops) s = s.rotate(d, [0, 0, 0], AX(a)); s = s.translate(Fr.tr); const L = s.boundingBox.bounds[1][0];
        const wedge = (v, a, d, end) => { // everything beyond the cut: a prism along the other axis
          const w = d === 'y' ? PE.H : PE.B, t = Math.tan(a * Math.PI / 180), lo = d === 'y' ? 0 : -w / 2, at = q => { const u = (q - lo) - (t < 0 ? w : 0); return end ? v - t * u : v + t * u; }, q0 = lo - 2, q1 = lo + w + 2, far = end ? L + BIG : -BIG;
          let g = R.draw([far, q0]).lineTo([at(q0), q0]).lineTo([at(q1), q1]).lineTo([far, q1]).close().sketchOnPlane('XY', -BIG).extrude(2 * BIG); if (d === 'z') g = g.rotate(90, [0, 0, 0], [1, 0, 0]); return g; };
        const v0 = V(s); if (e[0].c || e[0].a) s = s.cut(wedge(e[0].c, e[0].a, e[0].d, false)); if (e[1].c || e[1].a) s = s.cut(wedge(L - e[1].c, e[1].a, e[1].d, true));
        for (const h of hs) { const up = PE_F[h.f][1], M = up ? PE.H / 2 : 0, len = up ? PE.H : PE.B, sg = h.f === 'top' || h.f === 'right' ? 1 : -1, c = up ? [h.x, M, h.o] : [h.x, PE.H / 2 + h.o, 0], dir = up ? [0, sg, 0] : [0, 0, sg]; if (h.thru) { c[up ? 1 : 2] -= sg * (len / 2 + 2); } const was = V(s); s = s.cut(R.makeCylinder(h.d / 2, h.thru ? len + 4 : len / 2 + 2, c, dir)); if (was - V(s) < .01) throw new Error('hole'); }
        const so = (s.solids || [s]).filter(q => V(q) > .5); if (so.length !== 1) throw new Error('pieces'); if (Math.abs(v0 - V(so[0])) < .01) throw new Error('same'); s = so[0].translate(Fr.tr.map(x => -x)); for (const [a, d] of [...Fr.ops].reverse()) s = s.rotate(-d, [0, 0, 0], AX(a)); sh = s; }
      all.push({ shape: sh.clone(), name: `${p.id}_${i + 1}` }); }
    const f = new File([R.exportSTEP(all)], F.name.replace(/\.stp$/i, '.step'), { type: 'application/step' }); await peApply(f, F.src || F.file); }
  catch (e) { console.warn('profile edit', e); PE.busy = false; b.disabled = false; b.textContent = 'שמירת השינויים'; peErr({ hole: 'אחד החורים לא נוגע במתכת. בדקו את המרחק ואת הצד.', pieces: 'השינוי מפריד את הפרופיל לשני חלקים. שנו את המידות.' }[e.message] || 'השינוי לא הצליח. בדקו את המידות ונסו שוב.'); } }
// the new file takes the place of the old one; quantities, name and colour stay
async function peApply(file, src) {
  const { F } = PE, old = S.parts.filter(p => p.fid === F.fid), at = Math.max(0, S.parts.findIndex(p => p.fid === F.fid)), np = await solidPartsFromSTEP(file, F.fid); if (!np.length) throw new Error('empty'); if (np.length === old.length) np.forEach((p, i) => { p.qty = old[i].qty; if (old[i].base) p.base = old[i].base; });
  else if (old.length === 1) np.forEach(p => { p.qty = Math.max(1, p.qty) * (F.mult || 1); });
  F.file = file; F.src = src; S.parts = S.parts.filter(p => p.fid !== F.fid); S.parts.splice(at, 0, ...np); const n = np.reduce((s, p) => s + p.qty, 0); F.note = n === 1 ? 'חלק אחד' : n + ' חלקים'; S.ack.clear(); S.checkNotes = []; S.nSel = null; S.nHi = null; S.nIso = false; S.sel = null; S.dwg = null; S.hid.clear(); S.asm = null; renumber(); syncStock(); sceneDirty = true; PE.busy = false; $('peOk').disabled = false; $('peDlg').close(); afterParts(); drSoon(); }
