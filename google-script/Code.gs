/**
 * MW Studio – order mailer.
 * The website sends each order here; this script emails it, with the customer's file and the drawing PDF attached,
 * to the shop. Paste into script.google.com → New project, then Deploy → Web app (see README.md).
 */
const OWNER_EMAIL = 'MWstudio66@gmail.com';   // where orders arrive
const MAX_BYTES = 20 * 1024 * 1024;            // total attachments per order (Gmail allows 25 MB)

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  if (!d || d.website) return json_({ ok: true });                       // hidden field filled = bot
  if (!d.id || !d.name || !d.phone) return json_({ ok: false, error: 'missing_fields' });
  try {
    let total = 0;
    const attachments = (Array.isArray(d.files) ? d.files : []).slice(0, 4).map(f => {
      const bytes = Utilities.base64Decode(String(f.data || ''));
      total += bytes.length;
      return Utilities.newBlob(bytes, String(f.type || 'application/octet-stream'), safeName_(f.name));
    });
    if (total > MAX_BYTES) return json_({ ok: false, error: 'too_large' });
    const opts = { attachments: attachments, name: 'MW Studio – הזמנות' };
    const email = String(d.email || '').trim();
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) opts.replyTo = email;  // "Reply" answers the customer
    MailApp.sendEmail(OWNER_EMAIL, `הזמנה חדשה ${clip_(d.id, 40)} – ${clip_(d.name, 60)}`, clip_(d.text, 10000), opts);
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
