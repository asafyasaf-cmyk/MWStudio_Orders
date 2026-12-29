/* MW Studio – the customer card of the back office: what he has on the site (projects, drafts, files), how he uses it, and a way into each of them.
   Uses $, el, tsD, fdate, money, sums, STN, PAYN, LIVE, ordersOf, accOf, editCust, e164, local, nO of admin.html and stTime, stKey, stMon, stN of stats.js.
   Opening and changing is done by the order site itself (index.html?adm=…), which saves back to the customer. */
const CU = { key: '', want: '', n: 0, tab: 'proj' };
const cuEditable = o => o.status === 'draft' || (o.status !== 'canceled' && o.workN > 0);
const cuDay = v => { const d = tsD(v); return d ? d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: '2-digit' }) : ''; };
const cuGo = adm => { location.href = `index.html?${DEMO ? 'demo&' : ''}adm=${adm}&ret=${CU.key}`; };
function closeCust() { CU.key = ''; CU.n++; $('cuCard').hidden = true; $('cuCard').innerHTML = ''; $('cuEd').innerHTML = ''; for (const i of ['cuTop', 'cuHint', 'cuList']) $(i).hidden = false; if (/^#c=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
function cuThumb(text) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), b = [1e9, 1e9, -1e9, -1e9]; let d = ''; s.setAttribute('aria-hidden', 'true');
  for (const e of MW_GEO.fromDXF(text).L) { const l = MW_GEO.flat(e); l.forEach((q, i) => { const x = q.x ?? q[0], y = -(q.y ?? q[1]); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }); }
  if (!d) return null; const w = b[2] - b[0], h = b[3] - b[1], m = Math.max(w, h) * .06 || 1; s.setAttribute('viewBox', `${b[0] - m} ${b[1] - m} ${w + 2 * m} ${h + 2 * m}`); p.setAttribute('d', d); s.append(p); return s; }
const cuUnzip = async z => JSON.parse(z[0] === 'R' ? new TextDecoder().decode(b64u8(z.slice(1))) : await new Response(new Blob([b64u8(z)]).stream().pipeThrough(new DecompressionStream('gzip'))).text());

async function openCust(r) {
  const same = CU.key === custKey(r), n = ++CU.n; CU.key = custKey(r); if (!same) CU.tab = 'proj'; history.replaceState(null, '', '#c=' + CU.key);
  for (const i of ['cuTop', 'cuHint', 'cuList']) $(i).hidden = true; $('cuEd').innerHTML = ''; $('cuMsg').textContent = '';
  const W = $('cuCard'); W.hidden = false; if (!same) { W.innerHTML = ''; W.append(el('p', 'hint', 'טוען…')); scrollTo(0, 0); }
  // the people of this customer, and everything that is theirs
  const U = users.filter(u => u.uid === (r.u && r.u.uid) || (u.phone && r.phones.includes(e164(u.phone)))), ids = U.map(u => u.uid), db = firebase.firestore(), bad = [];
  const get = (c, f, op, v) => db.collection(c).where(f, op, v).get().then(q => q.docs.map(d => Object.assign({ id: d.id }, d.data()))).catch(e => { console.warn(c, e); bad.push(c); return []; });
  const [os, fs] = await Promise.all([Promise.all([...ids.map(i => get('orders', 'uid', '==', i)), ...r.phones.map(p => get('orders', 'phones', 'array-contains', p))]), Promise.all(ids.map(i => get('files', 'uid', '==', i)))]);
  if (n !== CU.n) return;
  const seen = new Map(ordersOf(r.a && r.a.id, r.phones).map(o => [o.id, o])); for (const o of os.flat()) if (!seen.has(o.id)) seen.set(o.id, o);
  const O = [...seen.values()].sort((a, b) => (+tsD(b.createdAt) || 0) - (+tsD(a.createdAt) || 0)), used = new Set(O.filter(o => o.status === 'draft').map(o => o.draftId));
  const D = U.flatMap(u => (u.drafts || []).filter(d => !used.has(d.id)).map(d => ({ ...d, u }))).sort((a, b) => b.at - a.at), F = fs.flat().sort((a, b) => b.at - a.at);
  const sent = O.filter(o => o.status !== 'draft'), sum = l => l.reduce((s, o) => { const z = sums(o); return s + (z ? z.net : 0); }, 0), ok = sent.filter(o => o.status !== 'canceled'), src = r.a || r.u, cl = r.a ? r.a.client || {} : r.u;
  const A = U.map(u => u.act || {}), add = k => A.reduce((s, a) => s + (a[k] || 0), 0), mon = k => A.reduce((s, a) => s + (((a.m || {})[stKey()] || {})[k] || 0), 0), last = Math.max(0, ...A.map(a => a.lastIn || a.last || 0));
  W.innerHTML = '';
  const B = (t, f, c) => { const b = el('button', c || null, t); b.type = 'button'; b.onclick = () => f(b); return b; };
  // head
  const hd = el('div', 'cuhd'), nm = el('div'), ac = el('div', 'al-b'); nm.append(el('h2', null, r.name), el('p', 'hint', [r.sub, ...r.phones.map(p => `\u2066${local(p)}\u2069`), src.email].filter(Boolean).join(' · ')));
  if (r.phones[0]) { const a = el('a', 'btn', 'וואטסאפ'); a.href = `https://wa.me/${r.phones[0].slice(1)}`; a.target = '_blank'; a.rel = 'noopener'; ac.append(a); }
  ac.append(B('+ פרויקט חדש', () => newProj({ name: r.name, phone: r.phones[0] ? local(r.phones[0]) : '', email: src.email, user: U[0] || (r.a ? { ...cl } : r.u) }, CU.key), 'pri'));
  ac.append(B('עריכת פרטים', () => { editCust(r); $('cuEd').scrollIntoView({ block: 'start' }); })); hd.append(nm, ac); W.append(B('כל הלקוחות', closeCust, 'back'), hd);
  // what matters at a glance
  const T = el('div', 'sttiles'), tile = (v, t, s) => T.append(stTile(v, t, s));
  tile(sent.length, 'הזמנות', ok.length ? `${money(sum(ok))} לפני מע״מ` : ''); { const k = O.length - sent.length; tile(k + D.length, 'טיוטות', !k ? '' : k === 1 ? 'כולל פרויקט שמור אחד' : `כולל ${k} פרויקטים שמורים`); } tile(F.length, 'קבצים בעורך');
  tile(stTime(add('s')), 'זמן שימוש באתר', `החודש: ${stTime(mon('s'))}`); tile(add('n'), 'כניסות', `החודש: ${mon('n')}`); tile(last ? cuDay(last) : '—', 'כניסה אחרונה', U.length ? '' : 'עוד לא נכנס לאתר'); W.append(T);
  if (bad.length) W.append(el('p', 'err', 'חלק מהנתונים לא נטענו. נסו לרענן את הדף.'));
  // projects, drafts, files, details
  const tb = el('div', 'seg cutabs'), box = el('div'), P = { proj: ['פרויקטים והזמנות', O.length], draft: ['טיוטות', D.length], file: ['קבצים', F.length], info: ['פרטים ושימוש', null] };
  const row = (t, sub, chips, ...bs) => { const c = el('div', 'curow'), l = el('div', 'cux'), h = el('div', 'cut'), z = el('div', 'al-b'); h.append(el('b', null, t), ...chips); l.append(h, el('div', 'hint', sub)); z.append(...bs); c.append(l, z); box.append(c); return c; };
  const none = t => box.append(el('p', 'hint', t));
  const DR = { proj() {
      if (!O.length) none('ללקוח הזה אין עדיין פרויקטים.');
      for (const o of O) { const z = sums(o), bs = []; if (cuEditable(o)) bs.push(B('פתיחה ועריכה', () => cuGo('o:' + o.id), 'pri')); bs.push(B('כרטיס ההזמנה', () => cuGo('p:' + o.id)));
        if (o.status !== 'draft') bs.push(B('ניהול ההזמנה', () => { openId = o.id; if (!orders.some(q => q.id === o.id)) orders.push(o); for (const i of ['q', 'fSt', 'fPay']) $(i).value = ''; $('q').value = o.id; showTab('app'); render(); scrollTo(0, 0); }));
        row(o.project || o.product || 'ללא שם', [o.project ? o.product : '', o.id, cuDay(o.createdAt), o.material, z ? `${money(z.net)} לפני מע״מ` : ''].filter(Boolean).join(' · '), [el('span', 'chip st-' + o.status, STN[o.status] || o.status), ...(o.status === 'draft' || o.payment === 'unset' ? [] : [el('span', 'chip pay-' + o.payment, PAYN[o.payment])])], ...bs); } },
    draft() {
      if (!D.length) none('אין טיוטות שמורות. טיוטה עם קבצים גדולים נשארת רק במכשיר של הלקוח ולא מופיעה כאן.');
      for (const d of D) row(d.name || 'טיוטה', [!d.n ? 'עוד בלי קבצים' : stN(d.n, 'חלק אחד', 'חלקים'), `נשמרה ${fdate(d.at)}`, U.length > 1 ? d.u.name : ''].filter(Boolean).join(' · '), [], B('פתיחה ועריכה', () => cuGo(`d:${d.u.uid}:${d.id}`), 'pri')); },
    file() {
      if (!F.length) none('הלקוח עוד לא שמר קבצים בעורך. הקבצים שצורפו להזמנה נמצאים בתוך ההזמנה עצמה.');
      for (const f of F) { const nm = String(f.name || 'קובץ').replace(/\.dxf$/i, ''); let t = null; const txt = async () => t || (t = await cuUnzip(f.z)); const c = row(nm, [f.w ? `\u2066${Math.round(f.w * 10) / 10}×${Math.round(f.h * 10) / 10}\u2069 מ״מ` : '', f.n > 1 ? `${f.n} חלקים` : '', cuDay(f.at)].filter(Boolean).join(' · '), [], B('פתיחה ועריכה', () => cuGo('f:' + f.id), 'pri'), B('הורדת DXF', async () => saveAs(await txt(), nm + '.dxf', 'image/vnd.dxf')));
        const th = el('div', 'cuth'); c.prepend(th); txt().then(x => { const s = cuThumb(x); if (s) th.append(s); }).catch(e => console.warn('thumb', e)); } },
    info() {
      const g = el('div', 'stgrid'), sec = (h, l) => { const c = el('div', 'stsec'), d = el('dl'); c.append(el('h3', null, h)); for (const [k, v] of l) if (v !== '' && v != null) d.append(el('dt', null, k), el('dd', null, String(v))); c.append(d); g.append(c); };
      sec('פרטי הלקוח', [['שם', src.name], ['חברה / עסק', cl.company], ['ח.פ / ע.מ', cl.taxId], ['מייל', src.email], ['כתובת', [cl.address, cl.city, cl.zip].filter(Boolean).join(', ')], ['מייל לחשבוניות', cl.billEmail]]);
      sec('הזמנות', [['נשלחו', sent.length], ['סכום לפני מע״מ', money(sum(ok))], ['שולם לפני מע״מ', money(sum(ok.filter(o => o.payment === 'paid')))], ['ממתינות לתשלום', ok.filter(o => o.payment === 'required').length], ['בייצור', ok.filter(o => o.status === 'production').length]]);
      for (const u of U) { const a = u.act || {}, m = (a.m || {})[stKey()] || {}; sec(`שימוש באתר · ${u.name || a.name || local(e164(u.phone))}`, [['כניסה אחרונה', a.lastIn ? fdate(a.lastIn) : 'לא ידוע'], ['כניסות סה״כ', a.n || 0], ['זמן כולל', stTime(a.s)], [`כניסות ב${stMon(stKey())}`, m.n || 0], [`זמן ב${stMon(stKey())}`, stTime(m.s)], ['נרשם', a.created ? cuDay(a.created) : ''], ['טיוטות', (u.drafts || []).filter(d => !used.has(d.id)).length]]); }
      box.append(g); } };
  const show = k => { CU.tab = k; for (const b of tb.children) b.setAttribute('aria-pressed', b.dataset.k === k); box.innerHTML = ''; DR[k](); };
  for (const [k, [t, c]] of Object.entries(P)) { const b = B(c == null ? t : `${t} · ${c}`, () => show(k)); b.dataset.k = k; tb.append(b); } W.append(tb, box); show(CU.tab); }
