/* MW Studio – ending an order from the back office: cancel it (it stays, the customer sees that it was canceled, and it can be brought back),
   or cancel and delete it for good, here and at the customer. Shared by admin.html and by the order card (index.html?adm=p:…).
   MWEnd.box(order, done): done('canceled' | 'back' | 'unsent' | 'deleted') runs after it was saved. */
const MWEnd = (() => {
  const $e = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, name = o => o.project || o.product || o.id;
  const css = $e('style'); css.textContent = '.oend{display:grid;gap:8px;margin-top:10px}.oend .r{display:flex;gap:8px;flex-wrap:wrap}.oend .r button{flex:1 1 150px}button.danger{border-color:rgba(255,150,140,.7)!important;color:#FFC2BA!important}button.danger:hover:not(:disabled){background:rgba(255,120,110,.2)!important}#endDlg{width:min(440px,calc(100vw - 32px));padding:22px;border:1px solid rgba(255,255,255,.45);background:#123F74;color:#fff;font:inherit;line-height:1.5}#endDlg::backdrop{background:rgba(4,20,45,.7)}#endDlg h2{margin:0 0 8px;font-size:20px;font-weight:600}#endDlg p{margin:0 0 10px}#endDlg .w{color:#FFCB8A}#endDlg .r{display:flex;gap:8px;margin-top:14px}#endDlg .r button{flex:1;min-height:46px;border:1px solid rgba(255,255,255,.4);border-radius:5px;background:rgba(255,255,255,.1);color:#fff;font:inherit;cursor:pointer}#endDlg .r button:disabled{opacity:.5}'; document.head.append(css);
  const db = () => firebase.firestore(), log = (o, t) => (o.log || []).length >= 190 ? {} : { log: firebase.firestore.FieldValue.arrayUnion({ at: Date.now(), uid: 'shop', name: 'MWstudio', t: [t] }) };
  const put = async (o, v, t) => { await db().collection('orders').doc(o.id).update({ ...v, ...log(o, t), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }); Object.assign(o, v); };
  // the working files go first: if that is refused, nothing was touched yet. The order itself goes last, so a deletion that stopped can be run again
  async function drop(o) {
    const R = db().collection('orders').doc(o.id);
    // the internal prices: where the rules do not know them yet there are none
    try { for (const d of (await R.collection('shop').get()).docs) await R.collection('shop').doc(d.id).delete(); } catch (e) { if (!/permission/.test(e.code || '')) throw e; }
    for (const c of ['work', 'view']) for (const d of (await R.collection(c).get()).docs) await R.collection(c).doc(d.id).delete();
    const P = [...(o.files || []), ...(o.invoices || []), o.drawing].filter(f => f && f.path).map(f => f.path);
    for (const p of P) try { const r = firebase.storage().ref(p); if (r.delete) await r.delete(); } catch (e) { if (e.code !== 'storage/object-not-found') throw e; }
    await R.delete(); }
  function ask(h, lines, yes, run) { let D = document.getElementById('endDlg'); if (D) D.remove(); D = $e('dialog'); D.id = 'endDlg'; D.dir = 'rtl'; D.setAttribute('aria-labelledby', 'endT'); const t = $e('h2', null, h), r = $e('div', 'r'), a = $e('button', 'danger', yes), b = $e('button', null, 'חזרה'), m = $e('p', 'w'); t.id = 'endT'; a.type = b.type = 'button'; m.setAttribute('role', 'alert'); m.hidden = true;
    D.append(t, ...lines.filter(Boolean).map(([x, w]) => $e('p', w ? 'w' : null, x)), m, r); r.append(b, a); document.body.append(D); D.addEventListener('cancel', e => { if (a.disabled) e.preventDefault(); }); b.onclick = () => D.close(); D.onclose = () => D.remove();
    a.onclick = async () => { a.disabled = b.disabled = true; a.textContent = 'רגע…'; m.hidden = true; try { await run(); D.close(); } catch (e) { console.warn('order end', e); a.disabled = b.disabled = false; a.textContent = yes; m.hidden = false; m.textContent = /permission|unauthorized/.test(e.code || '') ? 'אין עדיין הרשאה לפעולה הזו. צריך לפרסם את ההרשאות החדשות ב-Firebase.' : 'הפעולה לא הצליחה. בדקו את החיבור ונסו שוב.'; } };
    D.showModal(); b.focus(); }
  const UNSENT = { status: 'draft', payment: 'unset', payUrl: '', alertOpen: false }, canUnsend = o => ['received', 'review', 'quote'].includes(o.status) && o.payment !== 'paid' && o.workN > 0 && !(o.invoices || []).length;
  function box(o, done) {
    const w = $e('div', 'oend'), r = $e('div', 'r btns'), B = (t, c, f) => { const b = $e('button', c, t); b.type = 'button'; b.onclick = f; r.append(b); }, off = o.status === 'canceled', dr = o.status === 'draft', paid = o.payment === 'paid', id = `\u2066${o.id}\u2069`;
    if (off) B('החזרת ההזמנה', null, async e => { const b = e.currentTarget; b.disabled = true; try { await put(o, { status: o.canceledFrom || 'received' }, 'ביטול ההזמנה בוטל'); done('back'); } catch (x) { console.warn(x); b.disabled = false; b.textContent = 'לא הצליח. נסו שוב'; } });
    else if (!dr) B('ביטול הזמנה', 'danger', () => ask('לבטל את ההזמנה?', [[`${name(o)} · ${o.name || ''} · ${id}`], ['ההזמנה נשארת אצלך ואצל הלקוח, מסומנת "בוטלה", ואי אפשר לערוך או לשלם עליה. אפשר להחזיר אותה בכל זמן.'], paid && ['ההזמנה שולמה. החזר כספי לא נעשה מכאן.', 1]], 'ביטול הזמנה', async () => { await put(o, { status: 'canceled', canceledFrom: o.status, alertOpen: false }, 'ההזמנה בוטלה'); done('canceled'); }));
    const n = (o.invoices || []).length;
    // back to the customer as a project that was not sent yet: only while the work did not begin, nothing was paid and the working files are here
    if (canUnsend(o)) B('ביטול שליחה', null, () => ask('לבטל את השליחה?', [[`${name(o)} · ${o.name || ''} · ${id}`], ['הפרויקט חוזר ללקוח כפרויקט שעוד לא נשלח. הקבצים, החומר והסידור נשמרים, והוא יכול לערוך ולשלוח שוב.'], ['ההזמנה יורדת מהרשימה כאן. מוצאים אותה בסינון "לפני שליחה" ובכרטיס הלקוח.'], o.payUrl && ['הקישור לתשלום יימחק. אם הלקוח כבר פתח אותו, בטלו אותו גם באתר התשלומים.', 1]], 'ביטול שליחה', async () => { await put(o, UNSENT, 'השליחה בוטלה'); done('unsent'); }));
    B(off || dr ? 'מחיקה' : 'ביטול הזמנה ומחיקה', 'danger', () => ask(dr ? 'למחוק את הפרויקט?' : off ? 'למחוק את ההזמנה?' : 'לבטל ולמחוק את ההזמנה?', [[`${name(o)} · ${o.name || ''} · ${id}`], ['ההזמנה נמחקת לתמיד אצלך ואצל הלקוח, עם הקבצים, ההדמיה והשרטוט. אי אפשר לשחזר.', 1], paid && ['ההזמנה שולמה. החזר כספי לא נעשה מכאן.', 1], n && [n === 1 ? 'גם החשבונית שצורפה להזמנה תימחק. שמרו עותק לפני המחיקה.' : `גם ${n} החשבוניות שצורפו להזמנה יימחקו. שמרו עותק לפני המחיקה.`, 1]], 'מחיקה לתמיד', async () => { await drop(o); done('deleted'); }));
    w.append(r); return w; }
  return { box };
})();
