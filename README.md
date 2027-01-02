# Kaali Astro Spiritual Sadhna Peeth — Static Website (Production)

योगी शाधनाथ (बीकानेर, राजस्थान) के लिए production-ready **static website** — बिना किसी build step या server के चलती है।

## Files

```
index.html                  # सभी pages/views, SEO meta, JSON-LD
assets/css/styles.css       # डिज़ाइन (maroon/gold), responsive, accessibility
assets/js/data.js           # सेवाएँ, कीमतें, राशिफल, साधना, शहर, contacts, UPI ID, Sheets URL
assets/js/qr.js             # Zero-dependency offline QR generator (UPI QR, कोई API नहीं)
assets/js/sheets.js         # Google Sheets / Apps Script bridge (booking, actions, shivir, payment, traffic, reviews)
assets/js/app.js            # router, calculator, japa, booking, shivir, WhatsApp & UPI logic
assets/images/              # site-bg.webp, gurudev-transparent.png, maa-kali-transparent.png, gallery SVG, og-image.jpg, favicon.svg
google-apps-script/Code.gs  # Apps Script backend: 5 tabs + Dashboard + dropdowns
vercel.json                 # Vercel security headers (कोई build step नहीं)
robots.txt / sitemap.xml    # SEO
```

## Bilingual Website — हिन्दी | English (jaise Bhairavidham)

- **हिन्दी (default):** Mojeooda URLs wahi rehte hain (`/` aur `/panchang.html`…).
- **English:** Clean `/en/` URLs — `/en/` (home) aur `/en/panchang.html`, `/en/upay.html`, `/en/vichar.html`, `/en/dosh-rajyog.html`, `/en/man-samasya.html`, `/en/mantra-jap.html` (`vercel.json` mein rewrites se wahi single HTML files serve hote hain — koi duplicate HTML copy nahi hai).
- **Language switcher:** Har public page ke header top bar mein **हिन्दी | English** pill hai. Bhasha badalne par form inputs aur mala counter preserve rehte hain, aur `localStorage` (`kasp_lang`) mein choice save hoti hai. Local test ke liye `?lang=en` parameter bhi kaam karta hai.
- **SEO:** Per-language `<title>`, meta description, `canonical`, `hreflang` (`hi`, `en`, `x-default`) aur saaf hreflang `sitemap.xml` (bina `#hash` URLs ke).

### Nayi files
| File | Kya hai |
|---|---|
| `assets/js/i18n-dict.js` | Saare UI labels, buttons, toasts, meta titles/descriptions aur feature pages ke Hindi/English strings (`window.KASP_DICT` + `KASP_FEATURE_EN`) |
| `assets/js/data-en.js` | `data.js` ke data (`SERVICES`, `TOPICS`, `DHARA`, `RASHIS`, `HORO_EN`, `NUM_MEANING_EN`, `SHIVIR_EN`, `REVIEWS`) ki English + shuddh Hindi display names |
| `assets/js/i18n.js` | Language engine: switcher, `/en/` URL helper, links, canonical/hreflang aur `kasp:lang` event |
| `assets/css/i18n.css` | Language switcher pill styles, English headings font (`Cormorant Garamond`) aur gradient-title visibility fix |

> **Backend & WhatsApp niyam:** `SERVICES[i].name` (canonical string) Sheet/WhatsApp ke liye fixed hai — Google Sheets, `Code.gs` aur `admin.html` mein koi badlav nahi karna padta. Gurudev ko bheja jaane wala WhatsApp booking message Hindi labels mein hi jata hai (English booking par message mein `भाषा: English` line judti hai). Admin/Meet/Member-Live (`admin.html`, `vmember.html`, `meet.html`) pehle ki tarah hain.

## Local preview

```powershell
python -m http.server 8080
# http://localhost:8080
```

या VS Code का **Live Server** extension use करें। (`file://` पर भी चलती है, पर WhatsApp/SEO टेस्टिंग के लिए local server बेहतर है।)

## आसान बदलाव (सिर्फ `assets/js/data.js`)

| क्या बदलना है | कहाँ |
|---|---|
| WhatsApp / फ़ोन नंबर | `CONFIG.whatsapp`, `CONFIG.phoneDisplay` (सभी links/text JS से अपने आप अपडेट होते हैं) |
| Common UPI ID | `CONFIG.UPI.id` (अभी `teamkaaliastrotantra@axl`) — सभी सेवाओं का amount अपने आप भरता है |
| सेवाएँ, कीमतें, विवरण | `SERVICES` |
| Booked slots का pattern | `BOOKED_PATTERNS` (हर दिन के लिए बंद slots; खुली तिथि पर सब slots खुले रखने के लिए `[]`) |
| परामर्श समय / slots | `SLOTS`, `CONFIG.consultationHours` |
| साधना धाराएँ | `DHARA` |
| राशिफल टेक्स्ट | `HORO`, `RASHIS` |
| मूलांक अर्थ | `NUM_MEANING` |
| शहर की सूची | `PLACES` |
| Instagram / YouTube / WhatsApp Channel | `CONFIG.social` (और `index.html` footer) |
| Domain / canonical | `index.html` में `<link rel="canonical">`, `sitemap.xml` |

> **महत्वपूर्ण:** `BOOKED_PATTERNS` केवल **display** के लिए है — एक ही slot को कई लोग book कर सकते हैं। अंतिम पुष्टि गुरुदेव / पीठ WhatsApp (+91 75685 67131) पर होती है। Real-time slot locking चाहिए तो Phase 2 में backend + admin panel जोड़ना होगा।

## Features (Phase 1)

- Home / परिचय / 4 सेवा pillar / Choose Your Path (5 options)
- Hash routing: `#top`, `#parichay`, `#rashifal`, `#seva`, `#mulank`, `#japa`, `#sadhna`, `#shivir`, `#jhalak`, `#booking` — direct links और browser back/forward काम करते हैं
- **रोज़ का राशिफल** — 12 राशियाँ, तिथि के अनुसार रोज़ बदलता हुआ विवरण, शुभ अंक/रंग/समय/उपाय
- **मूलांक Calculator** — मूलांक (जन्म दिनांक) + भाग्यांक (पूर्ण जन्म तिथि), 11/22 master अंक सहित
- **मंत्र जाप** — "क्रीं कालिकायै नमः" 108-माला counter, progress ring, माला गिनती, `localStorage` में सुरक्षित
- **साधना / शिविर / झलकियाँ** — 4 tabs, शिविर घोषणा placeholder, gallery
- **Booking** — 7 तिथियाँ, time slots (Already Booked disabled), शहर autocomplete, validation, `KASP-XXXXXX` ref, formatted WhatsApp message, Copy/Share/Edit, `?src=` / `?utm_source=` platform tracking
- **UPI (Phase 2)** — एक common UPI ID (`teamkaaliastrotantra@axl`); चुनी हुई सेवा के अनुसार `am=` amount **auto-fill** (`upi://pay?pa=...&pn=...&am=1300&cu=INR&tn=KASP-XXXXXX...`), मोबाइल पर "UPI App में खोलें", डेस्कटॉप के लिए **offline QR code** (कोई API/CDN नहीं), UPI ID Copy button, WhatsApp मैसेज में भी UPI ID + रकम
- SEO (Open Graph, Twitter card, LocalBusiness JSON-LD), mobile-first, keyboard accessible, reduced-motion support

## Image replace कैसे करें

`assets/images/` में visuals हैं:
- `site-bg.webp` — **Website background** (desktop + mobile, `body::before` + hero)
- `gurudev-transparent.png` — **Guru ji की तस्वीर, ब्लैक बॉक्स हटाकर transparent** — hero में background पर सीधे place की गई है (कोई frame/card नहीं)
- `maa-kali-transparent.png` — **माँ काली की तस्वीर, किनारे soften/transparent** — परिचय section में background पर सीधे (उसी pattern)
- `gurudev.png`, `maa-kali-original.jpg`, `site-bg-original.webp` — मूल images के backup
- `maa-kali.svg`, `mandir.svg`, `og-image.svg`, `favicon.svg` (+ Social preview `og-image.jpg`)

अपनी असली तस्वीरें रखकर `index.html` में `src` बदल दें (WebP/AVIF recommend):

```html
<img src="assets/images/maa-kali-transparent.png" ...>
```

OG image के लिए `og:image` / `twitter:image` URL को **absolute HTTPS URL** करना न भूलें (सोशल शेयर के लिए ज़रूरी)।

## WhatsApp test कैसे करें

1. **बिना message भेजे (सबसे सुरक्षित):** booking भरकर `Book Now` दबाइए → summary में `विवरण Copy करें` से पूरा मैसेज copy करें, या `WhatsApp पर विवरण भेजें` link का URL inspect करें (`https://wa.me/917568567131?text=...`)। मैसेज सही बना है या नहीं यहीं verify हो जाता है।
2. **अपने नंबर पर असली test (फ़ाइल एडिट किए बिना):** URL में `?testwa=` जोड़ें, जैसे  
   `http://localhost:8765/?testwa=919876543210`  
   इस mode में **सभी** WhatsApp/Call links आपके test number पर जाएँगे और एक test-mode toast दिखेगा। Test खत्म होते ही param हटा दें — असली नंबर `917568567131` वापस आ जाएगा।
3. **Desktop:** WhatsApp button पर click → WhatsApp Web खुलेगा → QR scan करके login करें → pre-filled message दिखेगा; `Send` दबाने से पहले रुककर जाँच सकते हैं।
4. **Mobile:** deploy के बाद फ़ोन में site खोलें → booking भरें → WhatsApp app में pre-filled message आएगा → Send करके पुष्टि देखें।

> Production में जाने से पहले `?testwa=` हटा कर सामान्य URL पर once check कर लें कि सही नंबर (+91 75685 67131) पर जा रहा है।

## Live launch checklist (Phase 1 + UPI)

1. `assets/js/data.js` में WhatsApp नंबर (`CONFIG.whatsapp`), UPI ID (`CONFIG.UPI.id`), समय और सोशल लिंक एक बार verify करें।
2. `?testwa=` के बिना normal URL पर booking submit करें — `wa.me/917568567131` और `upi://pay?pa=teamkaaliastrotantra@axl...` जाँच लें।
3. **Domain मिलने पर** `index.html` (`canonical`), `sitemap.xml` (`<loc>`) और `robots.txt` (`Sitemap:`) में `https://kaaliastrosadhnapeeth.in/` को अपने असली domain से बदलें। OG/Twitter preview के लिए `og:image` को absolute URL (`https://आपका-डोमेन/assets/images/og-image.jpg`) कर दें।
4. `_headers` / HTTPS सुनिश्चित करें (Netlify/Vercel/GitHub Pages सब HTTPS देते हैं)।
5. **Google Sheets:** `CONFIG.SHEETS.url` में Apps Script `/exec` URL paste करें, 1 test booking + 1 शिविर registration + 1 payment declaration भरकर 5 tabs में rows verify करें।
6. पीठ के फ़ोन पर 1 असली test booking करके WhatsApp मैसेज + UPI amount + QR scan verify करें।

## Deploy — GitHub + Vercel (Recommended)

**सबसे आसान: ZIP सीधा Vercel पर (बिना GitHub)**
1. [vercel.com/drop](https://vercel.com/drop) खोलें (अच्छा हो login कर लें; बिना account deployment ~1 घंटे में expire हो जाता है)।
2. `kaali-astro-vercel-deploy.zip` को सीधे drag & drop करें — unzip करने की ज़रूरत नहीं।
3. Team + Project name चुनें → **Deploy** → `https://<project>.vercel.app` live।
4. बाद में update करना हो तो Vercel dashboard में उसी project पर नया ZIP drop कर दें (या GitHub connect कर दें)।

**GitHub पर upload:**
1. GitHub.com → **New repository** (Public), name जैसे `kaali-astro-sadhna-peeth` → Create.
2. Repository पर **Add file → Upload files** → deployment ZIP को extract करके **अंदर के सभी files/folders** (`index.html`, `assets/`, `robots.txt`, `sitemap.xml`, `vercel.json`, `README.md`) drag & drop करें (ZIP खुद upload न करें) → **Commit changes**।
   - या local से: `git init && git add . && git commit -m "Kaali Astro site" && git branch -M main && git remote add origin https://github.com/<user>/<repo>.git && git push -u origin main`
3. Verify: repo root में `index.html` दिखना चाहिए, `assets/`folder के अंदर।

**Vercel पर host:**
1. [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo **Import** करें।
2. **Configure Project:** Framework Preset = **Other** (auto-detect), **Build Command खाली**, **Output Directory = `./`** (root), Install Command खाली → **Deploy**।
3. ~30 सेकंड में `https://<project>.vercel.app` live हो जाएगा। Custom domain आने पर **Project Settings → Domains → Add** करें।

> Domain मिलने के बाद `index.html` (`canonical`, `og:image`, `twitter:image`), `sitemap.xml` और `robots.txt` में `https://kaaliastrosadhnapeeth.in/` / relative OG URL को अपने असली domain से बदलें, फिर **Redeploy** करें।

**Netlify / GitHub Pages** पर भी यही folder बिना build command के चलता है।

> **ध्यान रखें:** "Already Booked" slots केवल display के लिए हैं; असली पुष्टि WhatsApp पर होती है। एक ही slot को कई लोग चुन सकते हैं — real-time locking चाहिए तो आगे backend + admin panel जोड़ना होगा।

## Google Sheets Auto-Save + Team Admin (Level 1)

सभी bookings, team actions, शिविर registrations, payment declarations और portal-wise traffic **अपने आप Google Sheet में** save होते हैं। WhatsApp + UPI flow बिल्कुल वही रहता है; Sheets URL न होने पर website बिना किसी error के चलती है।

### 1) Google Sheet + Apps Script (एक बार, ~2 मिनट)
1. [sheets.new](https://sheets.new) पर Sheet बनाएँ: **Kaali Astro — Admin Master** (इसे सिर्फ team के साथ share करें)।
2. Sheet me **Extensions → Apps Script** खोलें → `google-apps-script/Code.gs` का पूरा कोड paste करें → **Save**।
3. Apps Script me **Run → `setup`** चुनें → Authorize → 5 tabs + `Dashboard` + dropdowns बन जाएँगे।
4. **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** → Authorize → **Web app URL** (`https://script.google.com/macros/s/.../exec`) copy करें।
5. `assets/js/data.js` me `CONFIG.SHEETS.url` me वो URL paste करें; `CONFIG.SHEETS.token` (`kasp-peeth-2026`) Code.gs के `TOKEN` से मेल खाता है (बदलें तो दोनों जगह बदलें) → **Redeploy**।

> Verify: browser me `https://script.google.com/macros/s/.../exec?t=kasp-peeth-2026` खोलें → `{"ok":true,"tabs":[...],"rows":{...}}` दिखेगा।

### Email Alerts (har nayi booking / UPI entry par Gmail notification)
- `google-apps-script/Code.gs` me sabse upar `NOTIFY_EMAIL` set hai — jis email par alert chahiye wahi rakhein.
- Naya code Apps Script me paste + Save karein, function dropdown me **`sendTestEmail`** chun kar ek baar **Run** karein → Gmail **"Send email"** permission dein. Inbox me test email aayega (Spam/Promotions folder bhi check karein).
- Phir **Deploy → Manage deployments → ✏️ Edit → Version: `New version` → Deploy** karein (jo URL website use kar rahi hai usi deployment par — `Anyone` access rehne den). Booking, UPI daksina (`payment`) aur शिविर entry ke email alerts chalu ho jayenge; email fail hone par bhi Sheet me row save hoti rahegi.

### 2) Sheet ke 6 tabs (auto columns)
| Tab | क्या दर्ज होता है |
|---|---|
| `Appointments` | `KASP-XXXXXX`, नाम, फ़ोन, जन्म विवरण, सेवा, रकम, तिथि/स्लॉट, **Status** dropdown, Payment Status, UTR, **Portal**, `utm_source`, referrer, Session ID, Last Action |
| `Actions` | हर booking/shivir/payment का **audit trail** — कब, किसने, क्या action, पुराना → नया स्लॉट, refund रकम/UTR, note |
| `Shivir Registrations` | नाम, फ़ोन, शहर, शिविर, **कब आएगा** (तिथि + बैच), रकम, Payment Status, UTR, **Check-in** dropdown, Portal |
| `Payments` | Ref, नाम, रकम, UPI ID, Declared UTR, **Verified? (Yes/No)**, Verified By, **Refund रकम + UTR + कारण** |
| `Traffic` | हर page load/book/shivir event, **Portal** (Instagram/YouTube/Facebook/WhatsApp/Google/Direct), `utm_source`, referrer, device, landing, Linked Ref |

`Dashboard` tab me ready formulas: कुल appointments, pending, confirmed, refunded, शिविर registrations, verified dakshina, refunds, और **portal-wise Pageviews / Bookings / Shivir**।

### 3) Team kaise use kare
- **Appointment confirm / reschedule / refund:** `Appointments` me Status dropdown badलें (`Confirmed`, `Rescheduled`, `Refunded`…), `Actions` tab me ek नई पंक्ति जोड़ें: `IST Timestamp | Ref Code | Actor | Action (Confirmed/Rescheduled/Refunded/Call/Note) | Old Date/Slot | New Date/Slot | Refund ₹ | Refund UTR | Note` — इससे पूरा इतिहास रहता है।
- **Payment verify:** UTR मिलने पर `Payments` me `Verified? = Yes`, `Verified By` और `Verified At` भरें; refund ho to `Refund (₹)`, `Refund UTR`, `Reason` भरें और `Appointments` ka Status `Refunded` करें।
- **शिविर:** शिविर घोषित होने पर `assets/js/data.js` me `CONFIG.SHIVIR` (`enabled`, `name`, `defaultDate`, `fee`) अपडेट करें → website पर registration form सक्रिय होगा; `Shivir Registrations` me आने वालों की तिथि/बैच/भुगतान अपने आप आएगा; आने पर `Check-in = Checked In` करें।

### 4) Portal-wise traffic ke liye tagged links (ज़रूरी)
Instagram/YouTube/Facebook के in-app browser referrer हटा देते हैं, isliye har platform ke link me tag lagayें:
- Instagram bio: `https://आपका-डोमेन/?utm_source=instagram`
- YouTube description: `.../?utm_source=youtube`
- Facebook post: `.../?utm_source=facebook`
- WhatsApp broadcast: `.../?utm_source=whatsapp`
`Traffic` tab + `Dashboard` me portal-wise count और booking conversion दिखेगा; `Session ID` se कौन-सा visit booking bana है मिलाया जा सकता है।

> **सीमा:** Google Sheets free me लगभग 10,000 rows/sheet तक आराम से चलता है; staff auth Google account sharing पर आधारित है। बड़े scale ya proper role-based admin UI के लिए Supabase + `admin.` subdomain par upgrade kiya ja sakta है।

## UPI कैसे काम करता है (Phase 2 — complete)

- सभी सेवाओं के लिए एक ही ID: `CONFIG.UPI.id` (`assets/js/data.js`), payee नाम `CONFIG.UPI.payeeName`
- सेवा बदलते ही `upi://pay` link और QR **दोनों** का `am=` amount अपने आप बदलता है (जैसे कुंडली विश्लेषण → `am=1300`, तंत्र परामर्श → `am=1700`)
- Booking submit के बाद `tn=` में `KASP-XXXXXX | Consultancy Dakshina` जुड़ जाता है ताकि भुगतान का मिलान हो सके
- **कोई payment gateway / API नहीं** — सीधा UPI deep link + locally generated QR; पुष्टि WhatsApp पर होती है
- **Mobile (≤680px / touch):** QR **default छिपा** रहता है — "**Pay with UPI**" बटन दबाते ही GPay / PhonePe / Paytm / BHIM में amount pre-filled खुलता है (scan की ज़रूरत नहीं); अगर QR चाहिए तो "**Generate QR**" बटन से QR generate/show हो जाता है (दूसरे डिवाइस से scan करने के लिए) · **Desktop:** "Pay with UPI" + "UPI ID Copy करें" + offline QR दिखता है

### Payment Screenshot + UTR सीधे पीठ के WhatsApp नंबर पर (Google Drive upload)
- सदस्य UTR + screenshot डालकर "पीठ के WhatsApp नंबर पर भेजें" दबाता है।
- Website screenshot को Apps Script (`type: "screenshotUpload"`) से **आपके Google Drive के `KASP Payment Screenshots` folder** में save करती है (`Anyone with link` view permission)।
- फिर WhatsApp **सीधे पीठ के नंबर** पर खुलता है (`https://wa.me/917568567131?text=...`) — message में UTR और screenshot का Drive link पहले से लगा होता है, सदस्य को **सिर्फ Send** दबाना होता है (WhatsApp contact picker नहीं आता)।
- Screenshot का Drive link Google Sheet के `Payments` टैब (`Screenshot Link` column) में भी सेव होता है — सदस्य Send दबाए न दबाए, screenshot आपके पास रहता है।
- **एक बार ज़रूरी:** नया `google-apps-script/Code.gs` Apps Script में paste करें, **Save** करें और **Deploy → Manage deployments → ✏️ Edit → New version → Deploy** करें। Drive scope के लिए जब पूछे तो **Review permissions → Allow** दबाएँ (Drive folder `KASP Payment Screenshots` अपने आप बन जाता है)। Apps Script update नहीं होने तक पुराना flow fallback की तरह सीधे नंबर पर UTR message खोलता है।
- UPI ID बदलनी हो तो सिर्फ `data.js` में `CONFIG.UPI.id` बदलें — सभी links, QR, टेक्स्ट और WhatsApp मैसेज अपने आप अपडेट हो जाएँगे

## Agla optional upgrade

- Supabase + `admin.` subdomain पर login-protected admin UI (role-based access, real-time slot locking, auto-confirmation)

## Disclaimer

राशिफल और मूलांक सामान्य मार्गदर्शन हेतु हैं; कोई चिकित्सा/कानूनी/वित्तीय सलाह नहीं। व्यक्तिगत मार्गदर्शन के लिए परामर्श बुक करें।
