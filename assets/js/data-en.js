/* ==========================================================================
   Kaali Astro Spiritual Sadhna Peeth — English + pure-Hindi display data
   Canonical `name` values in data.js stay untouched so Google Sheets, Apps
   Script and WhatsApp messages always receive the exact same strings.
   ========================================================================== */
(function () {
  "use strict";
  window.KASP = window.KASP || {};
  const K = window.KASP;

  /* Display names: Hindi UI gets clean pure-Hindi names, English UI gets English.
     `SERVICES[i].name` stays the canonical backend/Sheet value. */
  const svcDisplay = [
    { nameHi: "कुंडली विश्लेषण", nameEn: "Kundali Analysis",
      descEn: "Deep analysis of every house, dasha and yoga in your birth chart — career, marriage, finances and health." },
    { nameHi: "तंत्र परामर्श", nameEn: "Tantra Consultation",
      descEn: "Identification of negative energy, tantric obstacles and unseen problems, with a clear path to resolution." },
    { nameHi: "मानसिक शांति परामर्श", nameEn: "Spiritual Counselling",
      descEn: "Calm, sadhana-based guidance for mental unrest, fear and inner conflicts in life." },
    { nameHi: "तंत्र और कुंडली विश्लेषण", nameEn: "Tantra & Kundali Analysis",
      descEn: "Complete consultation from both perspectives — kundali and tantra — to reach the root of the problem." },
    { nameHi: "अदृश्य एवं परानॉर्मल परामर्श", nameEn: "Paranormal Consultation",
      descEn: "Special consultation for unusual experiences, place-related afflictions and unseen forces." },
    { nameHi: "आध्यात्मिक परामर्श", nameEn: "Basic Spiritual Guidance",
      descEn: "Simple, clear guidance for beginning sadhana, choosing a mantra and living a balanced spiritual life." }
  ];
  (K.SERVICES || []).forEach((s, i) => {
    if (svcDisplay[i]) Object.assign(s, svcDisplay[i]);
  });

  (K.SLOTS || []).forEach((s) => {
    const t = s.t.split(":");
    let h = Number(t[0]);
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    s.labelEn = h + ":" + t[1] + " " + ampm;
    s.groupEn = s.t < "12:00" ? "Morning (10 AM – 12 PM)" : "Evening (5 PM – 8 PM)";
  });

  const topicEn = {
    tantra: {
      title: "Tantra Consultation",
      short: "Remedies for obstacles and negative energy",
      tagline: "Resolution of negative energy, obstacles and unseen influences",
      body: [
        "Gurudev first performs an <b>aura reading</b> — understanding the level of energy around you and how it affects your life.",
        "Next, a <b>negative energy check</b> reveals where obstacles are arising from — place, time, karma or external influences.",
        "We do not stop at naming the problem; <b>remedies for the root cause</b> are given with the right sadhana, mantra and sequence for lasting relief. Every consultation is 100% confidential."
      ],
      features: [["✨", "Aura Reading"], ["⚡", "Energy Check"], ["🪔", "Remedial Measures"], ["🔒", "Confidential"]]
    },
    jyotish: {
      title: "Vedic Jyotish (Astrology)",
      short: "Clear analysis of every house of your kundali",
      tagline: "Deep and clear analysis of every house in your birth chart",
      body: [
        "A <b>deep analysis</b> of your birth chart — the clear meaning of every house, planet and dasha explained in simple language.",
        "Gurudev's approach is unique: <b>a dosh itself can become a rajyog</b> — recognising the hidden strength and opportunity within an affliction and turning it in your favour.",
        "No fear, only direction — you are also told what to do and when, in a clear sequence."
      ],
      features: [["🪔", "Kundali Analysis"], ["✨", "Dosh to Rajyog"], ["🧘", "Dasha Guidance"], ["🔒", "Confidential"]]
    },
    mantra: {
      title: "Mantra Siddhi",
      short: "Right method, right time — mantra japa guidance",
      tagline: "Right method, right time — complete guidance for mantra japa",
      body: [
        "A mantra is not perfected by repetition alone — its <b>method, rules and sequence</b> must be correct. Gurudev explains the full vidhi, timing, count and discipline.",
        "Which mantra is meant for you, how to begin, and how to cross obstacles on the path — complete personal guidance is given.",
        "In <b>shivir guidance</b> you also receive the strength of collective sadhana — one chants for all, all chant for one."
      ],
      features: [["📿", "Vidhi & Rules"], ["🔢", "Japa Sequence"], ["🕉️", "Shivir Guidance"], ["🔒", "Confidential"]]
    },
    spiritual: {
      title: "Spiritual Guidance",
      short: "A calm path through mental unrest",
      tagline: "Calm guidance for mental unrest and inner conflict",
      body: [
        "This is <b>Spiritual Counselling</b> — calm, confidential guidance on mental unrest, life conflicts and inner questions, without instilling fear.",
        "Gurudev listens to your situation and shows a path of sadhana that you can genuinely follow in your daily life.",
        "<b>Stability through sadhana</b> — a steady mind, clear decisions and balance in life — this is the goal of this consultation."
      ],
      features: [["🕉️", "Spiritual Counselling"], ["🧘", "Inner Peace"], ["✨", "Sadhana Path"], ["🔒", "Confidential"]]
    }
  };
  (K.TOPICS || []).forEach((t) => { t.en = topicEn[t.key] || null; });

  const dharaEn = [
    {
      nameEn: "Maa Kali Sadhana",
      roman: "Gatistvam gatistvam tvameka bhavani",
      textEn: "Worship of Maa Kali destroys fear and makes the sadhak fearless. At Kaali Astro Spiritual Sadhna Peeth, from simple Kali puja for householders to deeper tantric sadhana, the path is given according to each seeker's capacity."
    },
    {
      nameEn: "Bhairav Upasana",
      roman: "Hreem Asitanga Bhairavaya Namah",
      textEn: "Worship of Kaal Bhairav and the Ashta Bhairav is performed for protection, stability and removal of obstacles. Right mantra, right method and right timing — this is the key to siddhi."
    },
    {
      nameEn: "Vedic Jyotish",
      roman: "Jyotisham Vedachakshuh",
      textEn: "Kundali is the map of life. By studying planetary dashas, transits and yogas, we explain when and why a problem arises and what its remedy is — clearly and without fear."
    },
    {
      nameEn: "Mantra Siddhi",
      roman: "Mantro hi devata",
      textEn: "A mantra is not mere sound, it is energy. Which mantra suits you, how many repetitions and by what method — Gurudev explains this personally, so that japa becomes siddhi and not just counting."
    }
  ];
  (K.DHARA || []).forEach((d, i) => Object.assign(d, dharaEn[i] || {}));

  const rashiEn = [
    ["Mesha (Aries)", "Mars", "Fire"],
    ["Vrishabha (Taurus)", "Venus", "Earth"],
    ["Mithuna (Gemini)", "Mercury", "Air"],
    ["Karka (Cancer)", "Moon", "Water"],
    ["Simha (Leo)", "Sun", "Fire"],
    ["Kanya (Virgo)", "Mercury", "Earth"],
    ["Tula (Libra)", "Venus", "Air"],
    ["Vrishchika (Scorpio)", "Mars", "Water"],
    ["Dhanu (Sagittarius)", "Jupiter", "Fire"],
    ["Makara (Capricorn)", "Saturn", "Earth"],
    ["Kumbha (Aquarius)", "Saturn", "Air"],
    ["Meena (Pisces)", "Jupiter", "Water"]
  ];
  (K.RASHIS || []).forEach((r, i) => {
    r.nameEn = rashiEn[i][0];
    r.grahEn = rashiEn[i][1];
    r.tatvaEn = rashiEn[i][2];
    r.shortEn = rashiEn[i][0].split(" ")[0];
  });

  /* Same array lengths as HORO in data.js so the daily seed picks the exact same index */
  K.HORO_EN = {
    open: [
      "Today brings abundant energy for {rashi} natives — the grace of ruling planet {grah} strengthens your confidence. Tasks pending for many days gain momentum today.",
      "Today is a day of balance for {rashi}. The influence of the {tatva} element will be strong, so thoughtful, unhurried steps will bring success.",
      "For {rashi}, {grah}'s influence keeps your mind calm and decisions clear today. The morning hours are favourable for beginning something auspicious.",
      "{rashi} natives are likely to see rewards for past hard work today. The {tatva} element becomes your strength — stay patient, the day turns in your favour.",
      "For {rashi}, today favours a fresh start. Ruling planet {grah} gives you courage — only avoid making big promises in an emotional surge.",
      "{rashi} natives may feel slightly restless early on, but {grah}'s grace brings steady improvement after noon. Small successes will lift your spirits.",
      "Luck gradually builds for {rashi} today. Work connected with the {tatva} element yields special results — the second half of the day is more auspicious.",
      "Today is a day to recognise your inner strength, {rashi}. {grah}'s support is with you — once you resolve to do something, see it through."
    ],
    karya: [
      "Your hard work will be noticed at work today. Seniors will cooperate and a new opportunity may appear — do not let it slip away.",
      "Be careful with money today. Postponing lending or a big purchase until tomorrow is wise; pending dues have good chances of arriving.",
      "Steady progress is indicated in both business and job today. Maintain transparency in partnerships and the path to profit opens up.",
      "Minor delays may slow your work early on, but the way clears after noon. Read documents carefully before signing.",
      "Discussions about a new income source may come up. Seek advice from someone experienced before investing — haste can cause loss.",
      "You begin to reap the fruits of your effort today. Work done with sincerity earns appreciation and builds confidence.",
      "Yogas for financial gain are forming, especially through old contacts. Keep expenses in check and savings will follow.",
      "Communication is your strength at work today. Express yourself calmly — even opponents may come around to your view."
    ],
    sambandh: [
      "An atmosphere of affection prevails at home today. Listening to a loved one clears an old misunderstanding.",
      "Spending time with your spouse or loved ones brings peace today. Do not nurse resentment over small matters.",
      "A meeting or conversation with an old friend is possible today — it will brighten your mood and may bring useful information.",
      "An auspicious family discussion is indicated at home. Move ahead with the blessings of elders — their experience will help you.",
      "Patience is needed in relationships today. Speak understanding the other person's situation — harsh words could cause friction.",
      "A family member's success brings joy at home today. Auspicious news related to children may arrive.",
      "Sweetness grows in love relationships today. A good day to express what is in your heart openly.",
      "Pay attention to household order and the needs of loved ones — a small gesture of help deepens bonds."
    ],
    swasthya: [
      "Health remains normal; just guard against fatigue. Adequate sleep and light food work like medicine today.",
      "Mental restlessness eases with meditation and pranayama today. Sit facing the morning sun for a while.",
      "Watch your digestion — avoid outside food. Drink more water and keep meals light.",
      "Energy levels are good today. Walking and light exercise will keep both body and mind cheerful.",
      "Take care of your eyes and head — excess screen time can cause strain. Take breaks regularly.",
      "Minor lingering discomforts ease today. Still, do not be careless with medicines or dietary precautions.",
      "The mind may feel emotional today. Japa of Maa Kali's mantra will steady the mind and remove fear.",
      "You will feel energetic, but staying awake too late at night can spoil tomorrow — sleep on time."
    ],
    savdhani: [
      "Drive with special care and do not take decisions in a hurry.",
      "Do not lend or transfer money just on someone's word today; verify all details first.",
      "Keep anger under control — a harsh word spoken today may linger for a long time.",
      "Keep important papers and valuables safely; a tendency to forget things is possible.",
      "Do not trust strangers quickly, especially in money matters.",
      "Stay away from disputes — staying silent today is your victory.",
      "Plan your expenses — impulse purchases may lead to regret later.",
      "Avoid arguments with others and do not reveal all your plans to everyone."
    ],
    upay: [
      "After your morning bath, offer red flowers to Maa Kali and chant “ॐ काली आनंदम्” 108 times.",
      "Offer food to someone in need today — annadan (food charity) pacifies planetary afflictions.",
      "Light a mustard oil lamp at your doorway in the evening and remember Baba Bhairav.",
      "Chant your Ishta Dev's mantra today and touch the feet of elders to begin the day.",
      "Feed green fodder or roti to a cow — both Mercury and Venus are pleased.",
      "Recite the Hanuman Chalisa today — fear and obstacles in the mind fade away.",
      "Offer water to the rising sun in the morning — inner strength and honour increase.",
      "Offer a lamp (deepdan) at a temple today and place your heart's wish at Maa's feet."
    ],
    rang: ["Red", "Golden", "Saffron", "Green", "Yellow", "Pink", "Blue", "White", "Maroon", "Purple"],
    samay: [
      "7:30 AM – 9:00 AM", "9:00 AM – 10:30 AM", "12:00 PM – 1:30 PM", "2:00 PM – 3:30 PM",
      "5:00 PM – 6:30 PM", "6:30 PM – 8:00 PM", "6:00 AM – 7:30 AM", "1:30 PM – 3:00 PM"
    ]
  };

  K.NUM_MEANING_EN = {
    1: { grah: "Sun", text: "Leadership and self-confidence are your nature. You carve your own path and inspire others.", shakti: "Strong willpower, independent thinking and achievement of honour.", savdhani: "Avoid ego and haste; learn to listen to others too." },
    2: { grah: "Moon", text: "A gentle heart, sensitivity and imagination define you. You nurture relationships deeply.", shakti: "Intuition, patience and the art of bringing people together.", savdhani: "Restlessness and overthinking delay decisions." },
    3: { grah: "Jupiter", text: "Knowledge, expansion and ambition are central to your life. Wherever you go, you guide others.", shakti: "Intelligence, impactful speech and the ability to achieve big goals.", savdhani: "Keep overconfidence and a tendency to overspend under control." },
    4: { grah: "Rahu", text: "You think beyond convention and build order your own way. Sudden changes come in life.", shakti: "Original thinking, hard work and resilience in difficult times.", savdhani: "Avoid stubbornness and discontent; stability is your strength." },
    5: { grah: "Mercury", text: "Curiosity, wit and change appeal to you. You succeed notably in business, communication and travel.", shakti: "Sharp intellect, adaptability and spotting opportunities.", savdhani: "Learn to stick to one task; scattering energy reduces results." },
    6: { grah: "Venus", text: "Love, beauty and family are the centre of your life. You are one who turns a house into a home.", shakti: "Affection, artistic taste and harmony in relationships.", savdhani: "Avoid attachment and laziness; make time for yourself too." },
    7: { grah: "Ketu", text: "Your mind seeks depth — spirituality, mystery and solitude draw you. Intuition is your guide.", shakti: "Spiritual inclination, analytical ability and inner peace.", savdhani: "Too much solitude and doubt can weigh heavily on the mind." },
    8: { grah: "Saturn", text: "Hard work, discipline and patience are your keys. Results come later, but lasting and significant.", shakti: "Endurance, fairness and strength to accomplish difficult tasks.", savdhani: "Do not harbour despair or loneliness; Saturn always rewards sincere effort." },
    9: { grah: "Mars", text: "Courage, energy and a spirit of service define you. You stand firm on every front of life like a warrior.", shakti: "Fearlessness, leadership and readiness to stand for others.", savdhani: "Control anger — directed into sadhana, this energy brings siddhi." },
    11: { grah: "Moon · Master Number", text: "This is a master number — deep intuition and spiritual inspiration are with you from birth. You can be a guiding light for others.", shakti: "Insight, the power to inspire and spiritual heights.", savdhani: "Balance emotional ups and downs through sadhana." },
    22: { grah: "Saturn · Master Number", text: "This is a master number — the ability to turn big dreams into reality lies within you. You are a builder.", shakti: "Practicality with vision — yoga for accomplishing great works.", savdhani: "Do not put excessive pressure on yourself; steady growth is your pace." }
  };

  K.SHIVIR_EN = {
    name: "Ganpati Sadhana",
    heading: "Ganpati Sadhana — Spiritual Camp",
    intro: "A 3-day Ganpati Sadhana camp — 11 to 13 January 2027. Registration starts today (2 January) and closes strictly at 10:00 AM on 10 January 2027.",
    eventDateText: "11 to 13 January 2027 (Full 3 days)",
    chipDates: "11 – 13 January 2027",
    chipDays: "3 days",
    chipWindow: "Registration period: 2 January to 10 January 2027, 10:00 AM",
    feeLabel: "Dakshina:",
    periodLabel: "Registration period:",
    statusBefore: "⏳ Registration opens on 2 January 2027.",
    statusOpen: "🟢 Registration is OPEN — closes 10 January at 10:00 AM",
    statusClosed: "🔴 Registration is closed — the deadline of 10 January, 10:00 AM has passed.",
    statusOver: "🔴 The Ganpati Sadhana camp (11–13 January) has concluded.",
    countdownPrefix: "Registration closes in: ",
    cdDays: "d", cdHours: "h", cdMins: "m", cdSecs: "s",
    submitBtn: "Register for Ganpati Sadhana Camp",
    doneMsg: "✓ Your Ganpati Sadhana camp registration has been recorded. A confirmation receipt has been emailed to your Email ID (if not in Inbox, please check Spam/Promotions). Send the details on WhatsApp below to speak directly with the Peeth.",
    waBtn: "Send Registration on WhatsApp",
    againBtn: "New Registration",
    deadlineNote: "Note: Send your registration strictly by 10 January, 10:00 AM — the camp runs 11–13 January (3 days).",
    igBtn: "Follow on Instagram",
    toastOver: "⚠ The registration deadline (10 January, 10:00 AM) has passed — registration is closed.",
    toastInvalid: "Please fill in the required (*) details correctly — the registration receipt will be sent by email.",
    toastDone: "✓ Registration recorded — confirm by sending the details on WhatsApp."
  };

  const reviewEn = [
    { nameEn: "Rahul Sharma", placeEn: "Delhi", textEn: "Yogi Shadhnath Ji gave guidance with great calm and clarity. The experience was very good." },
    { nameEn: "Pooja", placeEn: "Jaipur", textEn: "The kundali analysis was accurate and the remedies explained simply. Thank you." },
    { nameEn: "Amit", placeEn: "Bikaner", textEn: "The conversation was natural and I received the right direction." }
  ];
  (K.REVIEWS || []).forEach((r, i) => {
    if (reviewEn[i]) Object.assign(r, reviewEn[i]);
  });
})();
