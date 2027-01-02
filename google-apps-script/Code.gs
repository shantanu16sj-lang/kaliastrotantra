/* ==========================================================================
   Kaali Astro Spiritual Sadhna Peeth — Google Sheets Auto-Save Backend
   --------------------------------------------------------------------------
   SETUP (एक बार, 2 मिनट):
   1. Google Sheet बनाएँ: "Kaali Astro — Admin Master"
   2. Extensions → Apps Script → पूरा कोड paste करें → Save
   3. Deploy → New deployment → Web app:
        Execute as: Me
        Who has access: Anyone
      → Deploy → Authorize → Web app URL (/exec) copy करें
   4. Website me assets/js/data.js → CONFIG.SHEETS.url me वो URL paste करें
   5. (Optional) Apps Script me Run → setup → Authorize: formatting + Dashboard बनेगा
   ========================================================================== */

const TOKEN = 'kasp-peeth-2026'; // assets/js/data.js → CONFIG.SHEETS.token से मेल खाना चाहिए
const TZ = 'Asia/Kolkata';
/* नई booking / payment / शिविर entry आने पर email alert यहाँ जाएगा। बदलना हो तो यही email बदलें। */
const NOTIFY_EMAIL = 'shantanu16sj@gmail.com';

const HEADERS = {
  'Appointments': [
    'Ref Code', 'IST Timestamp', 'Name', 'Phone', 'DOB', 'TOB', 'Birth Place',
    'Service', 'Amount (₹)', 'Appointment Date', 'Slot', 'Problem',
    'Status', 'Payment Status', 'UTR / Ref', 'Portal', 'utm_source',
    'utm_medium', 'utm_campaign', 'Referrer', 'Session ID',
    'Last Action', 'Action By', 'Notes', 'WhatsApp Link'
  ],
  'Actions': [
    'IST Timestamp', 'Ref Code', 'Actor', 'Action',
    'Old Date / Slot', 'New Date / Slot', 'Refund (₹)', 'Refund UTR', 'Note', 'Session ID'
  ],
  'Shivir Registrations': [
    'Ref Code', 'IST Timestamp', 'Name', 'Phone', 'City', 'Shivir',
    'Arrival Date', 'Batch / Time', 'Amount (₹)', 'Payment Status',
    'UTR / Ref', 'Check-in', 'Portal', 'utm_source', 'Referrer', 'Notes', 'WhatsApp Link'
  ],
  'Payments': [
    'IST Timestamp', 'Ref Code', 'Name', 'Phone', 'Type', 'Amount (₹)',
    'UPI ID', 'Declared UTR', 'Screenshot Link', 'Verified?',
    'Verified By', 'Verified At', 'Refund (₹)', 'Refund UTR', 'Reason', 'Session ID'
  ],
  'Traffic': [
    'IST Timestamp', 'Event', 'Portal', 'Session ID', 'Landing', 'Device',
    'Viewport', 'src', 'utm_source', 'utm_medium', 'utm_campaign',
    'Referrer', 'Linked Ref', 'Service', 'Amount (₹)'
  ],
  'Reviews': [
    'Ref Code', 'IST Timestamp', 'Name', 'Email', 'Rating', 'Review Text',
    'Approved', 'Email Domain Check', 'Portal', 'utm_source', 'Referrer', 'Session ID'
  ]
};

function istNow_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
}

function authorized_(e) {
  const p = e && e.parameter ? e.parameter : {};
  const body = parseBody_(e);
  return (p.t || (body && body.token)) === TOKEN;
}

function sheetUrl_() {
  try { return SpreadsheetApp.getActiveSpreadsheet().getUrl(); } catch (e) { return ''; }
}

/* Email alert कभी भी Sheet save को रोक नहीं सकता — best-effort */
function notifyEmail_(subject, body) {
  if (!NOTIFY_EMAIL || NOTIFY_EMAIL.indexOf('@') < 0) return false;
  try {
    MailApp.sendEmail({ to: NOTIFY_EMAIL, subject: subject, body: body, name: 'Kaali Astro Spiritual Sadhna Peeth' });
    return true;
  } catch (err) {
    return false;
  }
}

/* Apps Script editor में एक बार Run करें — email permission मिलेगी और test email जाएगा */
function sendTestEmail() {
  const ok = notifyEmail_(
    '✅ Email Alert Test — Kaali Astro Spiritual Sadhna Peeth',
    'बधाई! Email alert चालू हो गया है।\n\nअब जब भी कोई नई booking या UPI जानकारी आपकी website से Google Sheet में save होगी, ' +
    'इसी email पर तुरंत message आ जाएगा।\n\nEmail: ' + NOTIFY_EMAIL
  );
  if (!ok) throw new Error('Email नहीं गई — MailApp permission authorize करें और NOTIFY_EMAIL जाँचें।');
  return 'Test email sent to ' + NOTIFY_EMAIL;
}

/* ==================== VISITOR EMAIL (100% FREE — Google MailApp) ====================
   Visitor ko pankijan/booking par turant email receipt jati hai. Free Gmail account par
   ~100 email recipients/day ka free quota hota hai — koi paid API/Twilio nahi chahiye.
   Email fail hone par bhi Sheet save aur WhatsApp flow kabhi nahi rukta. */
function validVisitorEmail_(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e || e.length > 120 || e.indexOf('..') > -1) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

function escHtml_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function sendVisitorEmail_(toEmail, subject, htmlBody, plainBody) {
  if (!validVisitorEmail_(toEmail)) return false;
  try {
    MailApp.sendEmail({
      to: String(toEmail).trim(),
      subject: subject,
      htmlBody: htmlBody,
      body: plainBody || '',
      name: 'Kaali Astro Spiritual Sadhna Peeth',
      replyTo: NOTIFY_EMAIL
    });
    return true;
  } catch (err) {
    return false;
  }
}

function visitorEmailShell_(innerHtml, titleText) {
  return '<div style="background:#1a040d;padding:22px 10px;font-family:Georgia,Arial,sans-serif;color:#f7e8c8">' +
    '<div style="max-width:560px;margin:0 auto;background:linear-gradient(180deg,#3a0b18,#1c0510);border:1.5px solid #d4a437;border-radius:16px;padding:24px 20px">' +
    '<div style="text-align:center;color:#f5cd74;font-size:14px;letter-spacing:1px">ॐ काली आनंदम्</div>' +
    '<h2 style="color:#f5cd74;text-align:center;margin:8px 0 4px;font-size:22px;line-height:1.4">' + escHtml_(titleText) + '</h2>' +
    '<div style="text-align:center;color:#e8d5a8;font-size:12px;margin-bottom:16px">Kaali Astro Spiritual Sadhna Peeth · योगी शाधनाथ, बीकानेर</div>' +
    innerHtml +
    '<div style="text-align:center;margin:20px 0"><a href="https://www.kalisadhnapeeth.com/" style="display:inline-block;background:#d4a437;color:#1a0508;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:999px">Website पर जाएँ</a></div>' +
    '<hr style="border:0;border-top:1px solid rgba(212,164,55,.35);margin:18px 0">' +
    '<div style="font-size:12px;color:#cbb27a;text-align:center;line-height:1.7">यह ईमेल आपके पंजीकरण / booking के लिए स्वचालित भेजा गया है।<br>किसी सवाल के लिए इसी ईमेल का उत्तर (Reply) करें या WhatsApp करें: <a href="https://wa.me/917568567131" style="color:#f5cd74">+91 75685 67131</a></div>' +
    '</div></div>';
}

function visitorRow_(label, val) {
  return '<tr><td style="padding:8px 6px;color:#cbb27a;font-size:14px;border-bottom:1px solid rgba(212,164,55,.16);width:38%">' + escHtml_(label) + '</td>' +
    '<td style="padding:8px 6px;color:#fff3d6;font-size:14px;font-weight:bold;border-bottom:1px solid rgba(212,164,55,.16)">' + escHtml_(val) + '</td></tr>';
}

function sendVisitorShivirEmail_(d, ref, t) {
  const email = String(d.email || '').trim();
  if (!validVisitorEmail_(email)) return false;
  const name = String(d.name || 'भक्त').trim();
  const shivir = String(d.shivir || 'Ganpati Sadhna').trim();
  const amount = Number(d.amount) || 541;
  const isGanpati = shivir.toLowerCase().indexOf('ganpati') > -1;
  const dateText = isGanpati ? '11 से 13 जनवरी 2027 (पूरे 3 दिन)' : (d.arrivalDate || '') + ' · ' + (d.arrivalTime || '');
  const utr = String(d.utr || '').trim();
  const waText = encodeURIComponent('🙏 जय माँ काली, मेरा पंजीकरण: ' + ref + ' (' + shivir + ', नाम: ' + name + ') — पुष्टि करें।');

  const statusHtml = utr
    ? '<div style="background:rgba(212,164,55,.12);border:1px solid #d4a437;border-radius:10px;padding:12px;font-size:14px;color:#fff3d6">आपका UTR: <b>' + escHtml_(utr) + '</b> दर्ज हो गया है। पीठ द्वारा भुगतान जाँचने के बाद अंतिम पुष्टि भेजी जाएगी।</div>'
    : '<div style="background:rgba(212,164,55,.12);border:1px solid #d4a437;border-radius:10px;padding:12px;font-size:14px;color:#fff3d6">कृपया दक्षिणा <b>₹' + amount + '</b> इस UPI ID पर भेजें: <b style="color:#f5cd74">' + escHtml_(C_UPI_HINT_()) + '</b><br>भुगतान के बाद UTR/Ref नंबर WhatsApp पर भेजें ताकि पंजीकरण पक्का हो सके।</div>';

  const inner = '<p style="font-size:16px;color:#fff3d6">ॐ काली आनंदम् <b>' + escHtml_(name) + '</b> जी 🙏</p>' +
    '<p style="font-size:14px;color:#e8d5a8">आपका पंजीकरण विवरण पीठ के रजिस्टर में दर्ज कर लिया गया है:</p>' +
    '<table style="width:100%;border-collapse:collapse">' +
    visitorRow_('संदर्भ (Ref No.)', ref) +
    visitorRow_('शिविर / साधना', shivir) +
    visitorRow_('तिथि', dateText) +
    (d.city ? visitorRow_('शहर', d.city) : '') +
    visitorRow_('दक्षिणा', '₹' + amount) +
    visitorRow_('दर्ज समय (IST)', t) +
    '</table>' +
    '<div style="margin-top:16px">' + statusHtml + '</div>' +
    '<div style="text-align:center;margin-top:16px"><a href="https://wa.me/917568567131?text=' + waText + '" style="display:inline-block;background:#1faa55;color:#fff;text-decoration:none;font-weight:bold;padding:11px 22px;border-radius:999px">WhatsApp पर UTR / पुष्टि भेजें</a></div>';

  const plain = 'ॐ काली आनंदम् ' + name + ' जी\n\nआपका पंजीकरण दर्ज हो गया है।\nसंदर्भ: ' + ref + '\nशिविर: ' + shivir + '\nतिथि: ' + dateText + '\nदक्षिणा: ₹' + amount +
    (utr ? '\nदर्ज UTR: ' + utr : '\nकृपया दक्षिणा UPI ' + C_UPI_HINT_() + ' पर भेजकर UTR WhatsApp पर भेजें।') + '\n\nपीठ: +91 75685 67131';

  return sendVisitorEmail_(email, '✓ ' + shivir + ' — पंजीकरण प्राप्त हुआ (' + ref + ')', visitorEmailShell_(inner, shivir + ' — पंजीकरण पुष्टि'), plain);
}

function C_UPI_HINT_() {
  return 'teamkaaliastrotantra@axl';
}

function sendVisitorBookingEmail_(d, ref, t) {
  const email = String(d.email || '').trim();
  if (!validVisitorEmail_(email)) return false;
  const name = String(d.name || 'भक्त').trim();
  const service = String(d.service || 'परामर्श').trim();
  const amount = Number(d.amount) || 0;
  const waText = encodeURIComponent('🙏 जय माँ काली, मेरी परामर्श booking पुष्टि करें। Ref: ' + ref + ' (नाम: ' + name + ')');

  const inner = '<p style="font-size:16px;color:#fff3d6">ॐ काली आनंदम् <b>' + escHtml_(name) + '</b> जी 🙏</p>' +
    '<p style="font-size:14px;color:#e8d5a8">आपकी परामर्श booking का विवरण पीठ के पास पहुँच गया है:</p>' +
    '<table style="width:100%;border-collapse:collapse">' +
    visitorRow_('संदर्भ (Ref No.)', ref) +
    visitorRow_('सेवा', service) +
    visitorRow_('तिथि', d.date || '') +
    visitorRow_('समय', d.slot || '') +
    (amount ? visitorRow_('तय दक्षिणा', '₹' + amount) : '') +
    visitorRow_('दर्ज समय (IST)', t) +
    '</table>' +
    '<div style="margin-top:16px;background:rgba(212,164,55,.12);border:1px solid #d4a437;border-radius:10px;padding:12px;font-size:14px;color:#fff3d6">पुष्टि और समय सुसंगत करने के लिए हमारी टीम आपसे WhatsApp पर संपर्क करेगी। दक्षिणा का भुगतान UPI: <b>' + escHtml_(C_UPI_HINT_()) + '</b></div>' +
    '<div style="text-align:center;margin-top:16px"><a href="https://wa.me/917568567131?text=' + waText + '" style="display:inline-block;background:#1faa55;color:#fff;text-decoration:none;font-weight:bold;padding:11px 22px;border-radius:999px">WhatsApp पर Booking पुष्टि करें</a></div>';

  const plain = 'ॐ काली आनंदम् ' + name + ' जी\n\nआपकी booking विवरण दर्ज हो गई है।\nRef: ' + ref + '\nसेवा: ' + service + '\nतिथि: ' + (d.date || '') + ' | समय: ' + (d.slot || '') + '\nदक्षिणा: ₹' + amount + '\n\nपीठ: +91 75685 67131';
  return sendVisitorEmail_(email, '✓ परामर्श Booking प्राप्त हुई (' + ref + ')', visitorEmailShell_(inner, 'परामर्श Booking पुष्टि'), plain);
}

/* Payment gateway / manual verify होने पर — भुगतान की पक्की receipt email visitor को (FREE MailApp) */
function sendPaymentConfirmedEmail_(opts) {
  const email = String((opts && opts.email) || '').trim();
  const ref = String((opts && opts.ref) || '').trim();
  const amount = Number((opts && opts.amount)) || 0;
  if (!validVisitorEmail_(email)) return false;
  const name = String((opts && opts.name) || 'भक्त').trim();
  const item = String((opts && opts.item) || 'परामर्श / साधना').trim();
  const payId = String((opts && opts.paymentId) || '').trim();

  const inner = '<p style="font-size:16px;color:#fff3d6">ॐ काली आनंदम् <b>' + escHtml_(name) + '</b> जी 🙏</p>' +
    '<div style="text-align:center;background:rgba(46,160,80,.18);border:1.5px solid #2ea050;color:#a9f3c2;font-weight:bold;padding:14px;border-radius:12px;margin:12px 0;font-size:18px">✓ Payment Confirmed — भुगतान सफल रहा</div>' +
    '<table style="width:100%;border-collapse:collapse">' +
    visitorRow_('संदर्भ (Ref No.)', ref) +
    visitorRow_('विषय', item) +
    visitorRow_('भुगतान रकम', '₹' + amount) +
    (payId ? visitorRow_('Payment ID / UTR', payId) : '') +
    visitorRow_('दिनांक', istNow_()) +
    '</table>' +
    '<p style="font-size:14px;color:#e8d5a8;text-align:center;margin-top:14px">आपका पंजीकरण / booking अब पक्की है। माँ काली कृपा करें 🙏</p>';

  const plain = 'ॐ काली आनंदम् ' + name + ' जी\n✓ PAYMENT CONFIRMED — भुगतान सफल रहा\nRef: ' + ref + '\nविषय: ' + item + '\nरकम: ₹' + amount + (payId ? '\nPayment ID/UTR: ' + payId : '') + '\nपीठ: +91 75685 67131';
  return sendVisitorEmail_(email, '✅ Payment Confirmed — ₹' + amount + ' प्राप्त हुई (' + ref + ')', visitorEmailShell_(inner, 'भुगतान की पक्की रसीद'), plain);
}

/* Editor में Run करें — अपने ही inbox में sample visitor email design देखने के लिए (FREE) */
function sendTestVisitorEmail() {
  const ok = sendVisitorShivirEmail_({ email: NOTIFY_EMAIL, name: 'टेस्ट भक्त', shivir: 'Ganpati Sadhna', amount: 541, city: 'बीकानेर', utr: '' }, 'SHV-TEST01', istNow_());
  if (!ok) throw new Error('MailApp से email नहीं जा पाई — MailApp permission और quota जाँचें।');
  return 'Sample visitor email sent to ' + NOTIFY_EMAIL;
}
function setTz_() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss && ss.setSpreadsheetTimeZone) ss.setSpreadsheetTimeZone(TZ);
  } catch (err) { /* timezone set fail ho to booking save kabhi block na ho */ }
}

/* Payment screenshot ko Peeth ke Google Drive folder me save karta hai (link shareable) */
function paymentDriveFolder_() {
  const FOLDER_NAME = 'KASP Payment Screenshots';
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function savePaymentScreenshot_(opts) {
  try {
    const data = String((opts && opts.data) || '');
    if (!data || data.length > 3000000) return { ok: false, error: 'image_empty_or_too_large' };
    const bytes = Utilities.base64Decode(data);
    const mime = (opts.mime && /^image\//.test(opts.mime)) ? opts.mime : 'image/jpeg';
    const ext = mime.indexOf('png') > -1 ? '.png' : '.jpg';
    const refSafe = String(opts.ref || 'KASP').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'KASP';
    const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd_HHmmss');
    const blob = Utilities.newBlob(bytes, mime, refSafe + '_' + stamp + ext);
    const file = paymentDriveFolder_().createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const fileId = file.getId();
    return { ok: true, fileId: fileId, url: 'https://drive.google.com/file/d/' + fileId + '/view' };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/* ==================== PRIVATE MEMBERS LIVE VIDEO (HIDDEN LINK + 6-CHAR CODE) ====================
   - Video room ka naam aur password Script Properties me raheta hai (public code me nahi).
   - Members ke 6-character alphanumeric codes Sheet ke 'Live Access' tab me rehte hain.
   - Guruji ka code jis row me col C = 'Host' hai woh Host role deta hai (sirf Guruji ko dein).
   - Galat code par rate-limit (10 galti = 10 minute temporary block). */
function liveAccessSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Live Access');
  if (!sh) {
    sh = ss.insertSheet('Live Access');
    sh.appendRow(['Code (6 char alpha-numeric)', 'Member Name', 'Type / Status (Host / Active / Blocked)', 'Expires At (optional dd-mm-yyyy)', 'Notes']);
    let hostCode = randomAlnum_(6);
    let sampleCode = randomAlnum_(6);
    while (sampleCode === hostCode) sampleCode = randomAlnum_(6);
    sh.appendRow([hostCode, 'योगी शाधनाथ (Guruji — Host)', 'Host', '', 'Sirf Guruji ke liye — ise edit kar sakte hain']);
    sh.appendRow([sampleCode, 'Test Member (Sample — badal dein)', 'Active', '', 'Sample member code']);
    const rule = SpreadsheetApp.newDataValidation().requireValueInList(['Host', 'Active', 'Blocked'], true).setAllowInvalid(false).build();
    sh.getRange('C2:C1000').setDataValidation(rule);
  }
  return sh;
}

function randomAlnum_(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function liveRoomProps_(createIfMissing) {
  const sp = PropertiesService.getScriptProperties();
  let room = sp.getProperty('LIVE_JITSI_ROOM');
  let pass = sp.getProperty('LIVE_JITSI_PASSWORD');
  if ((!room || !pass) && createIfMissing !== false) {
    room = 'KaaliAstroSatang-' + randomAlnum_(12);
    pass = randomAlnum_(10);
    sp.setProperties({ LIVE_JITSI_ROOM: room, LIVE_JITSI_PASSWORD: pass });
  }
  return { room: room || '', pass: pass || '' };
}

function parseExpiry_(v) {
  if (!v) return null;
  if (v instanceof Date) return v.getTime();
  const s = String(v).trim();
  // dd-mm-yyyy format support
  const m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || '23'), Number(m[5] || '59')).getTime();
  }
  const t = new Date(s).getTime();
  return isNaN(t) ? null : t;
}

function verifyLiveCode_(d, sid) {
  const raw = String(d.code || '').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{6}$/.test(raw)) {
    return { ok: false, error: 'format', message: '6-character ka alphanumeric code daalein (letters + numbers, jaise K7P2M9).' };
  }

  const cache = CacheService.getScriptCache();
  const failKey = 'liveFail_' + String(sid || 'anon').slice(0, 40);
  const fails = Number(cache.get(failKey) || '0');
  if (fails >= 10) {
    return { ok: false, error: 'too_many_attempts', message: '10 baar galat code — suraksha ke liye 10 minute baad try karein.' };
  }

  liveRoomProps_(true);
  const sh = liveAccessSheet_();
  const lastRow = sh.getLastRow();
  let found = null;
  if (lastRow >= 2) {
    const vals = sh.getRange(2, 1, lastRow - 1, 5).getValues();
    for (let i = 0; i < vals.length; i++) {
      if (String(vals[i][0]).trim().toUpperCase() === raw) {
        found = { name: String(vals[i][1] || 'Member'), status: String(vals[i][2] || 'Active').trim(), expires: vals[i][3] };
        break;
      }
    }
  }

  if (!found) {
    cache.put(failKey, String(fails + 1), 600);
    return { ok: false, error: 'invalid_code', message: 'Galat access code — sirf valid member code hi kaam karega.' };
  }

  const statusLow = found.status.toLowerCase();
  if (statusLow === 'blocked' || statusLow === 'inactive' || statusLow === 'बंद') {
    return { ok: false, error: 'blocked', message: 'Aapka access band kar diya gaya hai (Blocked) — Peeth se sampark karein.' };
  }

  const expMs = parseExpiry_(found.expires);
  if (expMs && Date.now() > expMs) {
    return { ok: false, error: 'expired', message: 'Aapka access code expire ho gaya hai — naya code Peeth se lein.' };
  }

  cache.remove(failKey);
  const cfg = liveRoomProps_(true);
  const isHost = (statusLow === 'host' || statusLow === 'guruji' || statusLow === 'admin');
  return {
    ok: true,
    role: isHost ? 'host' : 'member',
    memberName: found.name,
    room: cfg.room,
    password: cfg.pass
  };
}

/* Naya room naam + password generate karta hai — agar purana room leak lage toh Run karein */
function regenerateLiveRoom() {
  const props = PropertiesService.getScriptProperties();
  const room = 'KaaliAstroSatang-' + randomAlnum_(12);
  const pass = randomAlnum_(10);
  props.setProperties({ LIVE_JITSI_ROOM: room, LIVE_JITSI_PASSWORD: pass });
  return 'New live room generated. Codes wahi rahenge, purana room band.';
}

/* Live Access tab + codes + Guruji Host code dekhne ke liye — ek baar Run karein */
function liveVideoSetup() {
  const sh = liveAccessSheet_();
  liveRoomProps_(true);
  return 'Live Access tab ready. Guruji code (Host row) aur member codes: ' + sh.getUrl();
}

/* ==================== 1-CLICK PIN / CODE GENERATOR (Sheet Menu) ==================== */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🔱 Peeth Live')
    .addItem('➕ 5 Alphanumeric Codes (A–Z + 0–9)', 'menuGenAlpha5')
    .addItem('➕ 20 Alphanumeric Codes', 'menuGenAlpha20')
    .addSeparator()
    .addItem('➕ 5 Numeric PIN (6 अंक)', 'menuGenNum5')
    .addItem('➕ 20 Numeric PIN (6 अंक)', 'menuGenNum20')
    .addSeparator()
    .addItem('👁 Guruji Host Code & Link Dikhao', 'menuShowHostInfo')
    .addItem('🔄 Emergency: Naya Room/Password', 'menuRegenRoomNow')
    .addToUi();
}

function menuGenAlpha5() { menuGenLive_(5, 'alpha'); }
function menuGenAlpha20() { menuGenLive_(20, 'alpha'); }
function menuGenNum5() { menuGenLive_(5, 'numeric'); }
function menuGenNum20() { menuGenLive_(20, 'numeric'); }
function menuRegenRoomNow() {
  regenerateLiveRoom();
  SpreadsheetApp.getUi().alert('✓ Naya video room ban gaya!', 'Purana video room turant band ho gaya. Members ke code wahi kaam karenge. Guruji ko session wapas join karna hoga.', SpreadsheetApp.getUi().ButtonSet.OK);
}

function uniqueLiveCode_(sh, mode) {
  const last = sh.getLastRow();
  const existing = {};
  if (last >= 2) {
    sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) {
      existing[String(r[0]).trim().toUpperCase()] = true;
    });
  }
  for (let tries = 0; tries < 200; tries++) {
    let code = '';
    if (mode === 'numeric') {
      code = String(100000 + Math.floor(Math.random() * 900000));
    } else {
      code = randomAlnum_(6);
    }
    if (!existing[code]) return code;
  }
  throw new Error('Code generate error — dobara try karein');
}

function generateLiveCodesPublic_(count, mode) {
  const sh = liveAccessSheet_();
  const out = [];
  for (let i = 0; i < count; i++) {
    const code = uniqueLiveCode_(sh, mode);
    sh.appendRow([code, '', 'Active', '', mode === 'numeric' ? 'Auto 6-digit PIN' : 'Auto alphanumeric code']);
    out.push(code);
  }
  return out;
}

function menuGenLive_(count, mode) {
  const codes = generateLiveCodesPublic_(count, mode);
  const links = codes.map(function(c) { return 'https://www.kalisadhnapeeth.com/vmember/' + c; }).join(String.fromCharCode(10));
  const body = 'Google Sheet ke Live Access tab me add ho gaye hain:' + String.fromCharCode(10, 10) + links + String.fromCharCode(10, 10) + 'Har member ko uska personal link bhej dein — click karte hi seedha join hoga.';
  SpreadsheetApp.getUi().alert('New Active codes ready!', body, SpreadsheetApp.getUi().ButtonSet.OK);
}

function menuShowHostInfo() {
  const sh = liveAccessSheet_();
  const last = sh.getLastRow();
  let hostCode = '(Live Access tab me Type = Host wali row banayein)';
  if (last >= 2) {
    const vals = sh.getRange(2, 1, last - 1, 3).getValues();
    for (let i = 0; i < vals.length; i++) {
      if (String(vals[i][2]).toLowerCase() === 'host') { hostCode = String(vals[i][0]); break; }
    }
  }
  const url = PropertiesService.getScriptProperties().getProperty('LIVE_PUBLIC_URL') || 'https://www.kalisadhnapeeth.com/vmember';
  SpreadsheetApp.getUi().alert(
    '🔐 Guruji Host Code (sirf Guruji ko)',
    'Guruji Host Code: ' + hostCode + '\n\nHidden Link:\n' + url + '\n\nMembers ko in codes me se koi na dein jo Host hai.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}
function parseBody_(e) {
  try {
    if (e && e.postData && e.postData.contents) return JSON.parse(e.postData.contents);
  } catch (err) {}
  return null;
}

function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const d = parseBody_(e);
  if (!d || (e.parameter.t || d.token) !== TOKEN) return respond_({ ok: false, error: 'unauthorized' });
  try {
    setTz_();
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const t = istNow_();
      const sid = d.sid || '';
      const portal = d.portal || 'Direct';
      const ref = String(d.ref || '').trim();
      const name = String(d.name || '').trim();
      const phone = String(d.phone || '').trim();
      const wa = phone ? 'https://wa.me/91' + phone.replace(/\D/g, '') : '';

      switch (d.type) {
        case 'booking':
          append_('Appointments', [
            ref, t, name, phone, d.dob || '', d.tob || '', d.place || '',
            d.service || '', Number(d.amount) || 0, d.date || '', d.slot || '',
            d.problem || '', 'New', 'Pending', '', portal,
            d.utmSource || d.src || '', d.utmMedium || '', d.utmCampaign || '',
            d.referrer || '', sid, 'Booking Submitted', 'Website', '', wa
          ]);
          append_('Actions', [t, ref, 'Website', 'Booking Submitted',
            '', '', '', '', (d.service || '') + ' · ' + (d.date || '') + ' ' + (d.slot || ''), sid]);
          notifyEmail_(
            '🪔 नई Booking — ' + name + ' (' + ref + ')',
            'ॐ काली! Website से नई परामर्श booking आई है।\n\n' +
            'Ref Code: ' + ref + '\n' +
            'नाम: ' + name + '\n' +
            'WhatsApp नंबर: ' + phone + '\n' +
            'WhatsApp खोलें: ' + wa + '\n' +
            'सेवा: ' + (d.service || '') + '\n' +
            'दक्षिणा: ₹' + (Number(d.amount) || 0) + '\n' +
            'तिथि: ' + (d.date || '') + ' | समय: ' + (d.slot || '') + '\n' +
            'जन्म तिथि: ' + (d.dob || '') + ' | जन्म समय: ' + (d.tob || '') + ' | स्थान: ' + (d.place || '') + '\n' +
            'समस्या: ' + (d.problem || '—') + '\n\n' +
            'Portal / स्रोत: ' + portal + ' ' + (d.utmSource || '') + '\n' +
            'दर्ज हुआ समय (IST): ' + t + '\n\n' +
            'पुष्टि के लिए WhatsApp पर बात करें और Sheet में Status को "Confirmed" करें:\n' + sheetUrl_() +
            '\n\n(यह email automatic alert है — website का booking WhatsApp भेजने पर भी भेजेगी, तो दोनों में मिलान कर लें।)'
          );
          break;

        case 'action':
          append_('Actions', [
            t, ref, d.actor || 'Team', d.action || 'Note',
            d.oldSlot || '', d.newSlot || '', Number(d.refundAmount) || 0,
            d.refundUtr || '', d.note || '', sid
          ]);
          if (ref && d.action) {
            const row = findRowByRef_('Appointments', ref);
            if (row) sheet_('Appointments').getRange(row, 22).setValue(d.action);
            if (row) sheet_('Appointments').getRange(row, 23).setValue(d.actor || 'Team');
            if (row && d.status) sheet_('Appointments').getRange(row, 13).setValue(d.status);
            if (row && d.paymentStatus) sheet_('Appointments').getRange(row, 14).setValue(d.paymentStatus);
          }
                    sendVisitorBookingEmail_(d, ref, t);
          break;

        case 'shivir':
          append_('Shivir Registrations', [
            ref, t, name, phone, d.city || '', d.shivir || 'साधना शिविर',
            d.arrivalDate || '', d.arrivalTime || '', Number(d.amount) || 0,
            (Number(d.amount) > 0 || d.utr) ? 'Pending' : 'Not Required',
            d.utr || '', 'Not Arrived', portal, d.utmSource || d.src || '',
            d.referrer || '', '', wa
          ]);
          append_('Actions', [t, ref, 'Website', 'Shivir Registered',
            '', d.arrivalDate + ' ' + (d.arrivalTime || ''), '', '', d.shivir || '', sid]);
          notifyEmail_(
            '🕉️ शिविर पंजीकरण — ' + name + ' (' + ref + ')',
            'नया शिविर पंजीकरण आया है:\n\nनाम: ' + name + '\nWhatsApp: ' + phone + '\nशहर: ' + (d.city || '') +
            '\nशिविर: ' + (d.shivir || 'साधना शिविर') + '\nआगमन: ' + (d.arrivalDate || '') + ' ' + (d.arrivalTime || '') +
            '\nरकम: ₹' + (Number(d.amount) || 0) + '\nRef: ' + ref + '\nसमय: ' + t + '\n\nSheet: ' + sheetUrl_()
          );
                    sendVisitorShivirEmail_(d, ref, t);
          break;

        case 'payment':
          append_('Payments', [
            t, ref, name, phone, d.paymentType || 'Consultancy Dakshina',
            Number(d.amount) || 0, d.upiId || '', d.utr || '', d.screenshot || '',
            'No', '', '', '', '', '', sid
          ]);
          if (ref && d.utr) {
            const a = findRowByRef_('Appointments', ref);
            if (a) sheet_('Appointments').getRange(a, 15).setValue(d.utr);
            const s = findRowByRef_('Shivir Registrations', ref);
            if (s) sheet_('Shivir Registrations').getRange(s, 11).setValue(d.utr);
          }
          notifyEmail_(
            '💳 UPI दक्षिणा जानकारी दर्ज हुई — ₹' + (Number(d.amount) || 0) + ' (' + (ref || '—') + ')',
            'एक साधक ने UPI भुगतान की जानकारी भेजी है (स्वयंसूचित — ज़रूर verify करें):\n\n' +
            'नाम: ' + name + '\nWhatsApp: ' + phone + '\nRef: ' + (ref || '—') +
            '\nरकम: ₹' + (Number(d.amount) || 0) + '\nUPI Ref / UTR: ' + (d.utr || 'नहीं भरा') +
            '\nPortal: ' + portal + '\nसमय (IST): ' + t + '\n\nSheet में Verified चुनने से पहले खाते में रकम देख लें:\n' + sheetUrl_()
          );
          break;

        case 'traffic':
          append_('Traffic', [
            t, d.event || 'pageview', portal, sid, d.landing || '', d.device || '',
            d.viewport || '', d.src || '', d.utmSource || '', d.utmMedium || '',
            d.utmCampaign || '', d.referrer || '', ref, d.service || '',
            Number(d.amount) || 0
          ]);
          break;

        case 'review':
          append_('Reviews', [
            ref, t, name, String(d.email || '').trim().toLowerCase(), Number(d.rating) || 0,
            String(d.text || '').trim().slice(0, 1000),
            'Pending', d.emailDomainCheck || '', portal,
            d.utmSource || d.src || '', d.referrer || '', sid
          ]);
          append_('Actions', [t, ref, 'Website', 'Review Submitted', '', '', '', '', 'Rating ' + (Number(d.rating) || 0) + '/5', sid]);
          break;

        case 'screenshotUpload': {
          const up = savePaymentScreenshot_({
            ref: ref || ('PAY-' + String(phone || '').slice(-6)),
            data: d.data || '',
            mime: d.mime || 'image/jpeg'
          });
          if (!up.ok) return respond_(up);
          return respond_({ ok: true, type: 'screenshotUpload', fileId: up.fileId, url: up.url });
        }

        case 'verifyLiveCode':
          return respond_(verifyLiveCode_(d, sid));

        default:
          return respond_({ ok: false, error: 'unknown type' });
      }
      return respond_({ ok: true, type: d.type });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return respond_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  if (!authorized_(e)) return respond_({ ok: false, error: 'unauthorized' });
  return respond_({
    ok: true,
    tabs: Object.keys(HEADERS),
    rows: {
      Appointments: sheet_('Appointments').getLastRow() - 1,
      Actions: sheet_('Actions').getLastRow() - 1,
      'Shivir Registrations': sheet_('Shivir Registrations').getLastRow() - 1,
      Payments: sheet_('Payments').getLastRow() - 1,
      Traffic: sheet_('Traffic').getLastRow() - 1,
      Reviews: sheet_('Reviews').getLastRow() - 1
    }
  });
}

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]]);
  return sh;
}

function append_(name, row) {
  const sh = sheet_(name);
  sh.appendRow(row);
}

function findRowByRef_(name, ref) {
  if (!ref) return 0;
  const vals = sheet_(name).getRange(2, 1, Math.max(1, sheet_(name).getLastRow() - 1), 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === ref) return i + 2;
  return 0;
}

/* एक बार Run करें: सभी tabs, headers, dropdowns, frozen rows और Dashboard बनाता है */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  setTz_();
  Object.keys(HEADERS).forEach(function (name) {
    const sh = sheet_(name);
    const lastCol = HEADERS[name].length;
    const hdr = sh.getRange(1, 1, 1, lastCol);
    hdr.setBackground('#2a0c13').setFontColor('#f0cd7a').setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.autoResizeColumns(1, lastCol);
    if (!sh.getFilter()) sh.getRange(1, 1, Math.max(2, sh.getLastRow()), lastCol).createFilter();
  });

  const rule = function (sh, col, values) {
    sh.getRange(2, col, 1000, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(values, true).build()
    );
  };
  rule(sheet_('Appointments'), 13, ['New', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled', 'Refunded']);
  rule(sheet_('Appointments'), 14, ['Pending', 'Verified', 'Refunded', 'Not Required']);
  rule(sheet_('Shivir Registrations'), 10, ['Pending', 'Verified', 'Refunded', 'Not Required']);
  rule(sheet_('Shivir Registrations'), 12, ['Not Arrived', 'Checked In', 'Completed']);
  rule(sheet_('Payments'), 10, ['Yes', 'No']);

  let dash = ss.getSheetByName('Dashboard');
  if (!dash) dash = ss.insertSheet('Dashboard', 0);
  dash.clear();
  dash.getRange('A1').setValue('Kaali Astro Spiritual Sadhna Peeth — Live Admin Dashboard').setFontWeight('bold').setFontSize(16).setFontColor('#2a0c13');
  const kpis = [
    ['Total Appointments', '=COUNTA(Appointments!A2:A)'],
    ['New / Pending Confirmation', '=COUNTIF(Appointments!M2:M,"New")'],
    ['Confirmed Appointments', '=COUNTIF(Appointments!M2:M,"Confirmed")'],
    ['Refunded Appointments', '=COUNTIF(Appointments!M2:M,"Refunded")'],
    ['Shivir Registrations', '=COUNTA(\'Shivir Registrations\'!A2:A)'],
    ['Verified Dakshina (₹)', '=SUMIF(Payments!J2:J,"Yes",Payments!F2:F)'],
    ['Total Refunds (₹)', '=SUM(Payments!M2:M)'],
    ['Total Traffic Hits', '=COUNTIF(Traffic!B2:B,"pageview")']
  ];
  kpis.forEach(function (kv, i) {
    dash.getRange(i + 3, 1).setValue(kv[0]);
    dash.getRange(i + 3, 2).setValue(kv[1]).setFontWeight('bold');
  });
  dash.getRange(12, 1, 1, 4).setValues([['Portal', 'Pageviews', 'Bookings', 'Shivir Registrations']])
    .setBackground('#2a0c13').setFontColor('#f0cd7a').setFontWeight('bold');
  ['Instagram', 'YouTube', 'Facebook', 'WhatsApp', 'Google', 'Direct'].forEach(function (p, i) {
    const r = 13 + i;
    dash.getRange(r, 1).setValue(p);
    dash.getRange(r, 2).setValue('=COUNTIFS(Traffic!C2:C,A' + r + ',Traffic!B2:B,"pageview")');
    dash.getRange(r, 3).setValue('=COUNTIFS(Traffic!C2:C,A' + r + ',Traffic!B2:B,"booking")');
    dash.getRange(r, 4).setValue('=COUNTIFS(\'Shivir Registrations\'!M2:M,A' + r + ')');
  });
  dash.getRange(20, 1, 1, 2).setValues([['Other / Referral Traffic', '=COUNTA(Traffic!A2:A)-SUM(B13:B18)']]);
  dash.autoResizeColumns(1, 4);
  return 'Setup complete';
}
