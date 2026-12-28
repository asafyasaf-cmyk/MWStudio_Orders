/**
 * MW Studio – order mailer and drawing reader.
 * 1. action "read": the website sends a photo or PDF of a drawing; Claude reads the part and returns its flat geometry.
 * 2. action "visit": a signed-in customer entered the website; the shop gets a notification on the phone (ntfy), or a short mail.
 * 3. otherwise: the website sends an order; it is emailed to the shop with the customer's file, DXF and drawing PDF.
 * Paste into script.google.com → New project, then Deploy → Web app (see README.md).
 * The Anthropic API key lives in Project Settings → Script properties as ANTHROPIC_API_KEY, never in this file.
 */
const OWNER_EMAIL = 'mwstudiofiles@gmail.com';   // where orders arrive
const MAX_BYTES = 20 * 1024 * 1024;            // total attachments per order (Gmail allows 25 MB)

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  if (d && d.action === 'read') return json_(readDrawing_(d));
  if (d && d.action === 'otp') return json_(otpSend_(d));
  if (d && d.action === 'otpCheck') return json_(otpCheck_(d));
  if (d && d.action === 'link') return json_(linkPhone_(d));
  if (d && d.action === 'move') return json_(movePhone_(d));
  if (d && d.action === 'share') return json_(shareSms_(d));
  if (d && d.action === 'visit') return json_(visitMail_(d));
  if (d && d.action === 'guest') return json_(guestPush_(d));
  if (!d || d.website) return json_({ ok: true });                       // hidden field filled = bot
  if (!d.id || !d.name || !d.phone) return json_({ ok: false, error: 'missing_fields' });
  try {
    let total = 0;
    const attachments = (Array.isArray(d.files) ? d.files : []).slice(0, 60).map(f => {
      const bytes = Utilities.base64Decode(String(f.data || ''));
      total += bytes.length;
      return Utilities.newBlob(bytes, String(f.type || 'application/octet-stream'), safeName_(f.name));
    });
    if (total > MAX_BYTES) return json_({ ok: false, error: 'too_large' });
    const opts = { attachments: attachments, name: 'MW Studio – הזמנות' };
    const email = String(d.email || '').trim();
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) opts.replyTo = email;  // "Reply" answers the customer
    const what = [clip_(d.product, 60), clip_(d.project, 60)].filter(String).join(' / ');
    MailApp.sendEmail(OWNER_EMAIL, `הזמנה חדשה ${clip_(d.id, 40)} – ${clip_(d.name, 60)}${what ? ' – ' + what : ''}`, clip_(d.text, 10000), opts);
    return json_({ ok: true, id: d.id });
  } catch (err) {
    return json_({ ok: false, error: String(err).slice(0, 200) });
  }
}

function doGet() { return json_({ ok: true, service: 'MW Studio order mailer' }); }

/** Run once from the editor (▶ testMail) to approve sending mail and see a sample order arrive. */
function testMail() {
  MailApp.sendEmail(OWNER_EMAIL, 'בדיקה – MW Studio', 'אם המייל הזה הגיע, שליחת ההזמנות מהאתר מוכנה.');
}

const clip_ = (v, n) => String(v == null ? '' : v).slice(0, n);
const safeName_ = n => clip_(n || 'file', 120).replace(/[\\/:*?"<>|\r\n]+/g, '_');
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/* ---------- SMS with the link of a shared project (019 SMS, https://docs.019sms.co.il) ----------
   Script properties: SMS_USER, SMS_TOKEN, and SMS_SOURCE = the sender name approved by 019 (MWstudio).
   The signed-in customer's own token reads the order, so the access rules decide; the number must already be on the project's share list.
   The text is written here, so nobody can use this to send anything else. */
const FB_PROJECT = 'mw-studio-orders', SITE_URL = 'https://orders.mwstudio.ai/';
const SMS_DAILY_LIMIT = 100;

function shareSms_(d) {
  const P = PropertiesService.getScriptProperties(), user = P.getProperty('SMS_USER'), token = P.getProperty('SMS_TOKEN');
  if (!user || !token) return { ok: false, error: 'sms_not_configured' };
  const id = String(d.order || ''), to = String(d.to || ''), jwt = String(d.token || '');
  if (!/^[\w-]{4,40}$/.test(id) || !/^\+9725\d{8}$/.test(to) || jwt.split('.').length !== 3) return { ok: false, error: 'bad_request' };
  const res = UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/orders/${id}`,
    { headers: { Authorization: 'Bearer ' + jwt }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'not_allowed' };
  const f = JSON.parse(res.getContentText()).fields || {}, list = v => ((v && v.arrayValue && v.arrayValue.values) || []).map(x => x.stringValue);
  const me = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(jwt.split('.')[1])).getDataAsString());   // Firestore has just accepted this token
  const own = (f.uid && f.uid.stringValue === me.sub) || (me.phone_number && list(f.phones).indexOf(me.phone_number) >= 0);
  if (!own || list(f.sharePhones).indexOf(to) < 0) return { ok: false, error: 'not_allowed' };
  if (!smsCount_(id + to)) return { ok: false, error: 'rate_limited' };
  const s = k => clip_(f[k] && f[k].stringValue, 40).replace(/[\r\n]+/g, ' '), by = clip_(f.by && f.by.mapValue && f.by.mapValue.fields.name && f.by.mapValue.fields.name.stringValue, 30) || s('name') || 'MWstudio';
  const text = `${by} שיתף איתך את הפרויקט "${s('project') || s('product') || id}" ב-MWstudio:\n${SITE_URL}#p=${id}\nנכנסים עם המספר הזה וקוד שמגיע ב-SMS.`;
  const r = UrlFetchApp.fetch('https://019sms.co.il/api', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify({ sms: { user: { username: user }, source: P.getProperty('SMS_SOURCE') || 'MWstudio', destinations: { phone: [{ $: { id: id }, _: '0' + to.slice(4) }] }, message: text } }) });
  let j = {};
  try { j = JSON.parse(r.getContentText() || '{}'); } catch (err) { /* keep empty */ }
  const ok = r.getResponseCode() < 300 && String(j.status) === '0';
  if (!ok) console.warn('sms', r.getResponseCode(), clip_(r.getContentText(), 300));
  return ok ? { ok: true, sms: true } : { ok: false, error: 'sms_failed' };
}

// At most SMS_DAILY_LIMIT messages a day, and 3 a day to one number for one project.
function smsCount_(key) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const C = CacheService.getScriptCache(), P = PropertiesService.getScriptProperties(), k = 'sms_' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd');
    const n = Number(P.getProperty(k) || 0), m = Number(C.get(key) || 0);
    if (n >= SMS_DAILY_LIMIT || m >= 3) return false;
    P.setProperty(k, String(n + 1)); C.put(key, String(m + 1), 21600);
    return true;
  } finally { lock.releaseLock(); }
}

/* ---------- sign-in code by SMS (SMS4FREE, https://sms4free.co.il/docs/otp-api.html) ----------
   Script properties, pasted by hand and never written in this file:
   SMS4_KEY, SMS4_USER, SMS4_PASS = the SMS4FREE account · SMS4_SENDER = the sender's name (empty = MWstudio)
   FB_SA = the JSON key of a service account whose only role is Firebase Authentication Admin.
   The code is made and checked here. A right code gives a sign-in token for the user of that phone number, the same user Firebase's own SMS gives. */
const OTP_DAILY_LIMIT = 80, OTP_MIN = 10, OTP_TRIES = 5;

function otpSend_(d) {
  const P = PropertiesService.getScriptProperties(), user = P.getProperty('SMS4_USER'), pass = P.getProperty('SMS4_PASS'), key = P.getProperty('SMS4_KEY'), to = String(d.phone || '');
  if (!user || !pass || !key || !P.getProperty('FB_SA')) return { ok: false, error: 'not_configured' };
  if (!/^\+9725\d{8}$/.test(to)) return { ok: false, error: 'bad_phone' };
  const C = CacheService.getScriptCache(), lock = LockService.getScriptLock();
  lock.waitLock(8000);
  try {
    const k = 'otpn_' + to, day = 'otpd_' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd'), all = Number(P.getProperty(day) || 0), n = Number(C.get(k) || 0);
    if (n >= 4) return { ok: false, error: 'too_many' };
    if (all >= OTP_DAILY_LIMIT) return { ok: false, error: 'daily_limit' };
    if (!all) P.getKeys().filter(x => /^otpd_/.test(x)).forEach(x => P.deleteProperty(x));
    P.setProperty(day, String(all + 1)); C.put(k, String(n + 1), 3600);
  } finally { lock.releaseLock(); }
  const code = otpCode_(), send = sender => {
    const r = UrlFetchApp.fetch('https://api.sms4free.co.il/ApiSMS/v2/SendSMS', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ key: key, user: user, pass: pass, sender: sender, recipient: '0' + to.slice(4), msg: `קוד הכניסה שלך ל-MWstudio: ${code}\n\n@orders.mwstudio.ai #${code}` }) });
    let o = {};
    try { o = JSON.parse(r.getContentText() || '{}'); } catch (err) { /* keep empty */ }
    if (!(Number(o.status) > 0)) console.warn('otp', sender === user ? 'number' : sender, r.getResponseCode(), o.status, clip_(o.message, 200));
    return o;
  };
  // the message comes from the name. SMS4FREE lets the sender be changed only once a package is active: until then it refuses, and the account's own number is used
  let j = send(P.getProperty('SMS4_SENDER') || 'MWstudio');
  if (!(Number(j.status) > 0)) j = send(user);
  if (!(Number(j.status) > 0)) { return { ok: false, error: 'sms_failed', status: Number(j.status) || 0 }; }
  C.put('otp_' + to, JSON.stringify({ h: otpHash_(to, code), t: 0, x: Date.now() + OTP_MIN * 60000 }), OTP_MIN * 60);
  return { ok: true };
}

// null = the code is right (and is used up now), otherwise what is wrong
function otpBad_(d) {
  const to = String(d.phone || ''), code = String(d.code || ''), C = CacheService.getScriptCache(), lock = LockService.getScriptLock();
  if (!/^\+9725\d{8}$/.test(to) || !/^\d{6}$/.test(code)) return 'bad_code';
  lock.waitLock(8000);
  try {
    const o = JSON.parse(C.get('otp_' + to) || 'null');
    if (!o || o.x < Date.now()) return 'expired';
    if (o.h !== otpHash_(to, code)) {
      o.t++;
      if (o.t >= OTP_TRIES) C.remove('otp_' + to); else C.put('otp_' + to, JSON.stringify(o), Math.max(1, Math.ceil((o.x - Date.now()) / 1000)));
      return o.t >= OTP_TRIES ? 'expired' : 'bad_code';
    }
    C.remove('otp_' + to);
  } finally { lock.releaseLock(); }
  return null;
}
function otpCheck_(d) {
  const bad = otpBad_(d);
  if (bad) return { ok: false, error: bad };
  try { return { ok: true, token: fbToken_(fbUid_(String(d.phone))) }; } catch (err) { console.warn('otp token', String(err).slice(0, 300)); return { ok: false, error: 'token_failed' }; }
}

/* a customer who signed in with Google proves a phone number. "link": the number is free, it is added to his account; or it has an account of its own,
   and then a sign-in token for that account is given, so the site can hand its projects over. "move": called from that account, brings the number to the Google account.
   The caller is known by his own Firebase token, which Firestore checks. */
function whoIs_(jwt) {
  const t = String(jwt || '');
  if (t.split('.').length !== 3) return '';
  let sub = '';
  try { sub = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(t.split('.')[1])).getDataAsString()).sub; } catch (err) { return ''; }
  if (!/^[\w-]{6,128}$/.test(sub || '')) return '';
  const c = UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/users/${sub}`, { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true }).getResponseCode();
  return c === 200 || c === 404 ? sub : '';
}
const user_ = q => (fbCall_('accounts:lookup', q).users || [])[0] || null;
const google_ = u => ((u && u.providerUserInfo) || []).filter(p => p.providerId === 'google.com')[0];
function linkPhone_(d) {
  const G = whoIs_(d.token);
  if (!G) return { ok: false, error: 'not_allowed' };
  const bad = otpBad_(d);
  if (bad) return { ok: false, error: bad };
  try {
    const phone = String(d.phone), g = user_({ localId: [G] }), x = user_({ phoneNumber: [phone] });
    if (!g || !google_(g)) return { ok: false, error: 'not_allowed' };
    if (g.phoneNumber) return g.phoneNumber === phone ? { ok: true, token: fbToken_(G) } : { ok: false, error: 'has_phone' };
    if (!x) { fbCall_('accounts:update', { localId: G, phoneNumber: phone }); return { ok: true, token: fbToken_(G) }; }
    if (x.disabled) return { ok: false, error: 'not_allowed' };
    if (google_(x)) return { ok: false, error: 'other_google' };
    CacheService.getScriptCache().put('mv_' + x.localId, JSON.stringify({ to: G, phone: phone }), 900);
    return { ok: true, other: true, token: fbToken_(x.localId) };
  } catch (err) { console.warn('link', String(err).slice(0, 300)); return { ok: false, error: 'link_failed' }; }
}
function movePhone_(d) {
  const X = whoIs_(d.token), C = CacheService.getScriptCache(), o = X && JSON.parse(C.get('mv_' + X) || 'null');
  if (!o) return { ok: false, error: 'not_allowed' };
  try {
    fbCall_('accounts:update', { localId: X, deleteProvider: ['phone'] });
    try { fbCall_('accounts:update', { localId: o.to, phoneNumber: o.phone }); } catch (err) { fbCall_('accounts:update', { localId: X, phoneNumber: o.phone }); throw err; }
    C.remove('mv_' + X);
    return { ok: true, token: fbToken_(o.to) };
  } catch (err) { console.warn('move', String(err).slice(0, 300)); return { ok: false, error: 'link_failed' }; }
}

// six digits from random UUIDs (Math.random can be guessed)
function otpCode_() {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid());
  return String(b.slice(0, 6).reduce((n, x) => n * 256 + (x & 255), 0) % 1000000).padStart(6, '0');
}
function otpHash_(phone, code) { return Utilities.base64Encode(Utilities.computeHmacSha256Signature(phone + ':' + code, JSON.parse(PropertiesService.getScriptProperties().getProperty('FB_SA')).private_key_id)); }
function saJwt_(claims) {
  const A = JSON.parse(PropertiesService.getScriptProperties().getProperty('FB_SA')), now = Math.floor(Date.now() / 1000), b = o => Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, '');
  const t = b({ alg: 'RS256', typ: 'JWT', kid: A.private_key_id }) + '.' + b(Object.assign({ iss: A.client_email, iat: now, exp: now + 3600 }, claims(A)));
  return t + '.' + Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(t, A.private_key)).replace(/=+$/, '');
}
const fbToken_ = uid => saJwt_(A => ({ sub: A.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', uid: uid }));
// the Firebase user of a phone number; opened at the first sign-in
function fbCall_(p, o) {
  const C = CacheService.getScriptCache();
  let t = C.get('fb_at');
  if (!t) {
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: saJwt_(() => ({ aud: 'https://oauth2.googleapis.com/token', scope: 'https://www.googleapis.com/auth/identitytoolkit' })) } });
    if (r.getResponseCode() !== 200) throw new Error('service account ' + r.getContentText());
    t = JSON.parse(r.getContentText()).access_token; C.put('fb_at', t, 3000);
  }
  const r = UrlFetchApp.fetch(`https://identitytoolkit.googleapis.com/v1/projects/${FB_PROJECT}/${p}`, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + t }, payload: JSON.stringify(o) });
  if (r.getResponseCode() !== 200) throw new Error(p + ' ' + r.getContentText());
  return JSON.parse(r.getContentText());
}
function fbUid_(phone) {
  const f = fbCall_('accounts:lookup', { phoneNumber: [phone] }).users;
  if (f && f.length) { if (f[0].disabled) throw new Error('disabled'); return f[0].localId; }
  return fbCall_('accounts', { phoneNumber: phone }).localId;
}

/** Run once from the editor (▶ otpSetupCheck): are the details in place? Sends nothing, shows no secret. */
function otpSetupCheck() {
  const P = PropertiesService.getScriptProperties(), miss = ['SMS4_KEY', 'SMS4_USER', 'SMS4_PASS', 'FB_SA'].filter(k => !P.getProperty(k));
  if (miss.length) { console.log('חסר: ' + miss.join(', ')); return; }
  try { const A = JSON.parse(P.getProperty('FB_SA')); if (A.project_id !== FB_PROJECT) throw new Error('FB_SA של פרויקט אחר'); saJwt_(() => ({ aud: 'x' })); console.log('הכל במקום. אפשר לנסות כניסה באתר.'); } catch (err) { console.log('FB_SA לא תקין: ' + String(err).slice(0, 120)); }
}

/* ---------- a customer entered the website ----------
   The signed-in customer's own token reads his own record, so nobody can use this to send anything else. No mail for the shop's own (admin) accounts.
   The notification goes to the phone through the ntfy app once ntfySetup was run; if it cannot be sent, a mail goes out instead.
   Gmail sends about 100 mails a day from a free account and orders go out from the same quota, so visits stop at VISIT_DAILY_LIMIT. */
const VISIT_MAIL = true;                        // false = no mails about visits
const VISIT_DAILY_LIMIT = 50;
const PUSH_DAILY_LIMIT = 100;
const MAIL_KEEP = 40;                           // mails of the day that notifications never use

function visitMail_(d) {
  if (!VISIT_MAIL) return { ok: true, off: true };
  const jwt = String(d.token || '');
  if (jwt.split('.').length !== 3) return { ok: false, error: 'bad_request' };
  let me; try { me = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(jwt.split('.')[1])).getDataAsString()); } catch (err) { return { ok: false, error: 'bad_request' }; }
  const uid = String(me.sub || '');
  if (!/^[\w-]{6,128}$/.test(uid)) return { ok: false, error: 'bad_request' };
  const get = p => UrlFetchApp.fetch(`https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/${p}`, { headers: { Authorization: 'Bearer ' + jwt }, muteHttpExceptions: true });
  const res = get('users/' + uid);
  if (res.getResponseCode() !== 200) return { ok: false, error: 'not_allowed' };
  if (get('admins/' + uid).getResponseCode() === 200) return { ok: true, own: true };
  const val = v => !v ? null : 'mapValue' in v ? obj(v.mapValue.fields) : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : null;
  const obj = f => { const o = {}; for (const k in f || {}) o[k] = val(f[k]); return o; };
  const u = obj(JSON.parse(res.getContentText()).fields), a = u.act || {}, line = (v, n) => clip_(v, n).replace(/[\r\n]+/g, ' ');
  if (!(a.lastIn > Date.now() - 600000)) return { ok: false, error: 'no_visit' };
  if (!visitCount_(uid)) return { ok: false, error: 'rate_limited' };
  const tz = 'Asia/Jerusalem', at = new Date(a.lastIn), m = (a.m || {})[Utilities.formatDate(at, tz, 'yyyy-MM')] || {};
  const ph = String(me.phone_number || u.phone || '').replace(/^\+972/, '0'), who = line(u.name || a.name || me.email || ph || 'לקוח', 60), isNew = !u.name && a.n === 1;
  const text = [isNew ? 'משתמש חדש נכנס לאתר ההזמנות בפעם הראשונה.' : `${who} נכנס/ה עכשיו לאתר ההזמנות.`, '',
    `שעה: ${Utilities.formatDate(at, tz, 'dd/MM/yyyy HH:mm')}`, u.company ? `חברה: ${line(u.company, 60)}` : '', ph ? `טלפון: ${line(ph, 20)}` : '', u.email || me.email ? `מייל: ${line(u.email || me.email, 80)}` : '',
    `כניסות החודש: ${m.n || 1}`, `זמן שימוש החודש: ${Math.round((m.s || 0) / 60)} דק׳`, '', `הכרטיס שלו: ${SITE_URL}admin.html#u=${uid}`].filter((x, i, l) => x || (i && l[i - 1])).join('\n');
  if (push_(isNew ? 'משתמש חדש באתר' : 'כניסה לאתר ההזמנות', `${isNew && ph ? 'מספר שמסתיים ב-' + ph.slice(-4) : who}\nכניסה ${m.n || 1} החודש · ${Utilities.formatDate(at, tz, 'HH:mm')}`, `${SITE_URL}admin.html#u=${uid}`)) return { ok: true, push: true };
  if (!mailLeft_()) return { ok: false, error: 'rate_limited' };
  MailApp.sendEmail(OWNER_EMAIL, isNew ? `משתמש חדש באתר: ${who}` : `כניסה לאתר: ${who}`, text, { name: 'MW Studio – כניסות' });
  return { ok: true };
}

/* A notification on the phone, through the free ntfy app. The channel name works like a password: whoever knows it can read the notifications.
   It is made here once, kept in Script properties (NTFY_TOPIC) and never written in this file. No phone numbers or e-mail addresses are sent.
   NTFY_TOKEN (optional) = access token of an ntfy account, if ntfy refuses messages because Google's servers are shared. */
function push_(title, message, click) {
  const P = PropertiesService.getScriptProperties(), topic = P.getProperty('NTFY_TOPIC'), token = P.getProperty('NTFY_TOKEN');
  if (!topic) return false;
  // Through ntfy's mail address: web requests from Google's servers to ntfy.sh often hang for a minute or more. The last MAIL_KEEP mails of the day are kept for orders.
  try {
    if (MailApp.getRemainingDailyQuota() > MAIL_KEEP) { MailApp.sendEmail('ntfy-' + topic + '@ntfy.sh', title, message + (click ? '\n' + click : ''), { name: 'MW Studio' }); return true; }
  } catch (err) { console.warn('ntfy mail', String(err)); }
  try {
    const r = UrlFetchApp.fetch('https://ntfy.sh/', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: token ? { Authorization: 'Bearer ' + token } : {},
      payload: JSON.stringify({ topic: topic, title: title, message: message, click: click, tags: ['bust_in_silhouette'], priority: 4 }) });
    if (r.getResponseCode() === 200) return true;
    console.warn('ntfy', r.getResponseCode(), clip_(r.getContentText(), 200));
  } catch (err) { console.warn('ntfy', String(err)); }
  return false;
}

/** Run once from the editor (▶ ntfySetup): makes the channel, writes its name in the log and sends a test notification. */
function ntfySetup() {
  const P = PropertiesService.getScriptProperties();
  if (!P.getProperty('NTFY_TOPIC')) P.setProperty('NTFY_TOPIC', 'mw' + Utilities.getUuid().replace(/-/g, '').slice(0, 14));
  console.log('channel: ' + P.getProperty('NTFY_TOPIC'));
  console.log('sent: ' + push_('MW Studio', 'בדיקה: ההתראות מאתר ההזמנות מחוברות.', SITE_URL + 'admin.html'));
}

/* Someone chose "לקוח מזדמן" on the website. He is not signed in, so nothing he sends is shown: the text is fixed, only the kind of device is picked from two words.
   At most 5 in ten minutes and GUEST_DAILY_LIMIT a day, and only on the phone (no mails). */
const GUEST_DAILY_LIMIT = 40;
function guestPush_(d) {
  const now = new Date(), day = Utilities.formatDate(now, 'Asia/Jerusalem', 'yyyyMMdd'), slot = 'guest_' + Math.floor(now.getTime() / 600000), lock = LockService.getScriptLock();
  let n = 0;
  lock.waitLock(5000);
  try {   // only the counting is locked, so a slow notification never holds up an order
    const C = CacheService.getScriptCache(), P = PropertiesService.getScriptProperties(), v = String(P.getProperty('guests') || '').split(':'), k = Number(C.get(slot) || 0);
    n = v[0] === day ? Number(v[1]) : 0;
    if (n >= GUEST_DAILY_LIMIT || k >= 5) return { ok: false, error: 'rate_limited' };
    P.setProperty('guests', day + ':' + (n + 1)); C.put(slot, String(k + 1), 900);
  } finally { lock.releaseLock(); }
  return { ok: push_('לקוח מזדמן באתר', `נכנס עכשיו ${d.dev === 'ph' ? 'מהטלפון' : 'מהמחשב'} · ${Utilities.formatDate(now, 'Asia/Jerusalem', 'HH:mm')}\nלקוח מזדמן מספר ${n + 1} היום`, SITE_URL + 'admin.html') };
}

// mails about visits: at most VISIT_DAILY_LIMIT a day
function mailLeft_() {
  const P = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd'), v = String(P.getProperty('visit_mails') || '').split(':'), n = v[0] === day ? Number(v[1]) : 0;
  if (n >= VISIT_DAILY_LIMIT) return false;
  P.setProperty('visit_mails', day + ':' + (n + 1));
  return true;
}

// One notification for a visit, and at most PUSH_DAILY_LIMIT a day.
function visitCount_(uid) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const C = CacheService.getScriptCache(), P = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd');
    const v = String(P.getProperty('visits') || '').split(':'), n = v[0] === day ? Number(v[1]) : 0;
    if (n >= PUSH_DAILY_LIMIT || C.get('visit_' + uid)) return false;
    P.setProperty('visits', day + ':' + (n + 1)); C.put('visit_' + uid, '1', 1500);
    return true;
  } finally { lock.releaseLock(); }
}

/* ---------- reading a drawing with Claude ---------- */
const AI_MODEL = 'claude-opus-5-5';
const AI_DAILY_LIMIT = 150;                     // drawings read per day, against misuse

const AI_SYSTEM = `You read customer drawings for MW Studio, an Israeli laser-cutting and sheet-metal shop. Drawings are often hand sketches in pen photographed on a phone, sometimes CAD PDFs, with Hebrew notes. Turn the drawing into the FLAT laser-cut part so the website can show it in 3D, price it and draw it.

Return the part in millimetres, origin at the bottom-left corner of the part's bounding box, x to the right, y up:
- outline.kind "rect": w, h and r (corner radius, 0 = sharp). "circle": d. "polygon": points listed in order around the outline (for shapes that are not rectangles or circles; approximate arcs with several points).
- holes: every hole or cut-out drawn inside the part. kind "circle" with x, y (centre) and d; "rect" with x, y (centre), w, h; "slot" (rounded ends) with x, y (centre), w (overall length along x), h (width).
- Fill fields that do not apply with 0 and an empty points list.
- thickness in mm if written ("עובי", "t=", "מ\"מ"), else 0.
- name: a short Hebrew name for the part (e.g. "פלטת עיגון", "תושבת").

Reading rules: numbers are millimetres unless the drawing says ס"מ / cm / m. "Ø" or "קוטר" is a diameter; a bolt Mx needs a hole of x+1 mm. Chained dimensions add up from one edge. Holes drawn symmetric are symmetric. If a part is drawn bent (L, U, box), return its flat blank and say so in assumptions. Never invent holes that are not drawn. If a dimension is missing or unreadable, use the most plausible value, list it in assumptions, and ask about the most important one in question. If the image is not a drawing of a part, set readable false and part null.

reply: one short Hebrew sentence (max 20 words) naming what you read. assumptions: short Hebrew items. question: one Hebrew question or "".`;

const NUM = { type: 'number' };
const PART_SCHEMA = { type: 'object', additionalProperties: false, required: ['name', 'thickness', 'outline', 'holes'],
  properties: {
    name: { type: 'string' }, thickness: NUM,
    outline: { type: 'object', additionalProperties: false, required: ['kind', 'w', 'h', 'r', 'd', 'points'],
      properties: { kind: { type: 'string', enum: ['rect', 'circle', 'polygon'] }, w: NUM, h: NUM, r: NUM, d: NUM,
        points: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['x', 'y'], properties: { x: NUM, y: NUM } } } } },
    holes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'x', 'y', 'd', 'w', 'h'],
      properties: { kind: { type: 'string', enum: ['circle', 'rect', 'slot'] }, x: NUM, y: NUM, d: NUM, w: NUM, h: NUM } } } } };
const READ_SCHEMA = { type: 'object', additionalProperties: false, required: ['readable', 'reply', 'part', 'assumptions', 'question'],
  properties: { readable: { type: 'boolean' }, reply: { type: 'string' }, part: { anyOf: [{ type: 'null' }, PART_SCHEMA] },
    assumptions: { type: 'array', items: { type: 'string' } }, question: { type: 'string' } } };

function readDrawing_(d) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) return { ok: false, error: 'ai_not_configured' };
  const data = String(d.data || ''), type = String(d.type || '');
  if (!data) return { ok: false, error: 'no_file' };
  if (data.length > 14000000) return { ok: false, error: 'too_large' };
  const images = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  let block;
  if (type === 'application/pdf') block = { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: data } };
  else if (images.indexOf(type) >= 0) block = { type: 'image', source: { type: 'base64', media_type: type, data: data } };
  else return { ok: false, error: 'bad_type' };
  if (!countToday_()) return { ok: false, error: 'rate_limited' };
  const note = clip_(d.note, 500);
  const body = {
    model: AI_MODEL,
    max_tokens: 8000,
    fallbacks: 'default',
    system: AI_SYSTEM,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: READ_SCHEMA } },
    messages: [{ role: 'user', content: [block, { type: 'text', text: 'קראו את החלק מהשרטוט.' + (note ? '\nהערת הלקוח: ' + note : '') }] }]
  };
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body),
    headers: { 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }
  });
  const code = res.getResponseCode();
  let j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (err) { /* keep empty */ }
  if (code === 429 || code === 529) return { ok: false, error: 'rate_limited' };
  if (code >= 400) return { ok: false, error: 'api_error', status: code, detail: clip_(j.error && j.error.message, 300) };
  if (j.stop_reason === 'refusal') return { ok: false, error: 'refused' };
  if (j.stop_reason === 'max_tokens') return { ok: false, error: 'incomplete' };
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  try { return { ok: true, result: JSON.parse(text) }; } catch (err) { return { ok: false, error: 'invalid_json' }; }
}

// Counts today's readings; false once AI_DAILY_LIMIT is reached.
function countToday_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const props = PropertiesService.getScriptProperties();
    const k = 'ai_' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyyMMdd');
    const n = Number(props.getProperty(k) || 0);
    if (n >= AI_DAILY_LIMIT) return false;
    props.setProperty(k, String(n + 1));
    return true;
  } finally { lock.releaseLock(); }
}
