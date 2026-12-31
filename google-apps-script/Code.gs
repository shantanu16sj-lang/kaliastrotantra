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
