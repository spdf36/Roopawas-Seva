import { CONTACT_EMAIL, L, l } from '@shared/data';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/ui';
import { useT } from '../store';

// The privacy policy and the account-deletion page. The Play Store links to both, so their addresses (/privacy,
// /delete-account) must not change. Every sentence must stay true to what the website, app and server do.

const UPDATED = l('30 नवंबर 2026', '30 November 2026');

const POLICY: { title: L; points: L[] }[] = [
  {
    title: l('यह नीति किसकी है', 'Who we are'),
    points: [
      l(
        'रूपावास सेवा (वेबसाइट roopawas.in और Android ऐप) ग्राम पंचायत रूपावास की डिजिटल सेवा है: योजनाओं की जानकारी, शिकायतें और उनके समाधान की निगरानी। आपकी जानकारी ग्राम पंचायत रूपावास के पास रहती है।',
        'Roopawas Seva (the website roopawas.in and the Android app) is the digital service of Gram Panchayat Roopawas: scheme information, complaints and tracking how they are resolved. Gram Panchayat Roopawas is responsible for your data.',
      ),
    ],
  },
  {
    title: l('हम कौन-सी जानकारी रखते हैं', 'What we collect'),
    points: [
      l(
        'खाते की जानकारी: नाम, मोबाइल नंबर, आयु वर्ग, वार्ड, पेशा और (वैकल्पिक) परिवार के सदस्यों की संख्या। नागरिकों के खाते पंचायत कार्यालय बनाता है; आप अपनी जानकारी बाद में खुद बदल सकते हैं।',
        'Account details: name, mobile number, age group, ward, occupation and (optionally) the number of family members. Citizen accounts are created by the Panchayat office; you can change your details yourself later.',
      ),
      l('आपका 4 अंकों का पिन, जो केवल एन्क्रिप्टेड (hash) रूप में रखा जाता है – कोई भी, पंचायत भी, उसे पढ़ नहीं सकता।', 'Your 4-digit PIN, stored only in hashed form – nobody, including the Panchayat, can read it.'),
      l(
        'आपकी शिकायतें और योजना आवेदन: श्रेणी, विवरण, पता, और यदि आप जोड़ें तो एक फोटो और फ़ोन का GPS स्थान। स्थान केवल तभी लिया जाता है जब आप शिकायत में उसे जोड़ने का बटन दबाते हैं।',
        'Your complaints and scheme applications: category, description, address and, if you add them, one photo and your phone’s GPS location. Location is only read when you press the button to add it to a complaint.',
      ),
      l('पंचायत कर्मचारियों के खाते: नाम, मोबाइल नंबर, यूज़र आईडी और पद।', 'Panchayat staff accounts: name, mobile number, user ID and designation.'),
      l('लॉगिन बना रहे, इसके लिए एक लॉगिन टोकन (सर्वर पर hash के रूप में, 30 दिन तक)।', 'A login token so you stay logged in (kept hashed on the server, for up to 30 days).'),
      l('हम विज्ञापन, ट्रैकिंग या एनालिटिक्स टूल का उपयोग नहीं करते, और आपकी संपर्क सूची, फ़ाइलें या अन्य ऐप की जानकारी नहीं पढ़ते।', 'We use no advertising, tracking or analytics tools, and we do not read your contacts, files or other apps.'),
    ],
  },
  {
    title: l('जानकारी का उपयोग', 'How we use it'),
    points: [
      l('आपकी शिकायतों और आवेदनों पर कार्रवाई करने और आपको उनकी स्थिति दिखाने के लिए।', 'To act on your complaints and applications and show you their status.'),
      l('आपके पेशे से जुड़ी योजनाएँ पहले दिखाने के लिए।', 'To show schemes for your occupation first.'),
      l('गाँव के कुल आँकड़े (जैसे कितनी शिकायतें निपटीं) बनाने के लिए, जिनमें किसी का नाम नहीं होता।', 'To produce village totals (such as how many complaints were resolved), which name nobody.'),
    ],
  },
  {
    title: l('कौन देख सकता है', 'Who can see it'),
    points: [
      l('आपकी शिकायतें, आवेदन और फोटो केवल आप और ग्राम पंचायत के कर्मचारी देख सकते हैं।', 'Your complaints, applications and photos can be seen only by you and the Gram Panchayat staff.'),
      l(
        'सूचनाएँ, योजनाएँ, गाँव की विकास योजनाएँ (उनके खर्च और बिल की फोटो सहित) और गाँव के कुल आँकड़े सबके लिए सार्वजनिक हैं। इनमें नागरिकों की निजी जानकारी नहीं होती।',
        'Notices, schemes, village yojnas (including their expenses and bill photos) and village totals are public. They contain no citizen’s personal details.',
      ),
      l('हम आपकी जानकारी बेचते नहीं हैं और किसी को नहीं देते, सिवाय कानून द्वारा माँगे जाने पर।', 'We do not sell your data or give it to anyone, unless the law requires it.'),
      l(
        'सेवा चलाने के लिए हम इनका उपयोग करते हैं: एक किराए का सर्वर (जहाँ फोटो रखी जाती हैं), MongoDB Atlas (डेटाबेस) और Cloudflare (सुरक्षित कनेक्शन)। ये हमारी ओर से जानकारी रखते या पहुँचाते हैं, अपने उपयोग के लिए नहीं।',
        'To run the service we use a rented server (where photos are kept), MongoDB Atlas (the database) and Cloudflare (secure connections). They store or carry data on our behalf, not for their own use.',
      ),
    ],
  },
  {
    title: l('सुरक्षा', 'Security'),
    points: [
      l(
        'सारा कनेक्शन HTTPS से एन्क्रिप्टेड है। पिन और लॉगिन टोकन hash करके रखे जाते हैं। शिकायत की फोटो केवल कुछ समय के लिए वैध लिंक से खुलती हैं। गलत पिन बार-बार डालने पर लॉगिन कुछ समय के लिए रुक जाता है।',
        'All connections are encrypted with HTTPS. PINs and login tokens are stored hashed. Complaint photos open only through links that expire. Repeated wrong PINs pause logging in for a while.',
      ),
    ],
  },
  {
    title: l('ऐप की अनुमतियाँ', 'App permissions'),
    points: [
      l('स्थान: केवल जब आप शिकायत में अपना स्थान जोड़ते हैं।', 'Location: only when you add your location to a complaint.'),
      l('फोटो: केवल वह फोटो जो आप शिकायत या बिल के लिए चुनते हैं।', 'Photos: only the photo you choose for a complaint or a bill.'),
      l('इंटरनेट: सर्वर से जुड़ने के लिए।', 'Internet: to reach the server.'),
    ],
  },
  {
    title: l('जानकारी कितने समय रखी जाती है', 'How long we keep it'),
    points: [
      l(
        'जब तक आपका खाता है। खाता हटाने पर आपकी जानकारी, सभी शिकायतें, आवेदन और फोटो तुरंत हमेशा के लिए हटा दिए जाते हैं।',
        'For as long as you have an account. When your account is deleted, your details and all your complaints, applications and photos are permanently deleted at once.',
      ),
    ],
  },
];

function Contact() {
  const { t } = useT();
  return (
    <p>
      {t('ग्राम पंचायत कार्यालय, रूपावास', 'Gram Panchayat office, Roopawas')}
      {CONTACT_EMAIL ? <>{' • '}<a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></> : null}
    </p>
  );
}

export function Privacy() {
  const { t, tl } = useT();
  return (
    <div className="container page" style={{ maxWidth: 820 }}>
      <PageHead icon="shield-lock-outline" title={t('गोपनीयता नीति', 'Privacy Policy')} subtitle={t(`अंतिम बदलाव: ${UPDATED.hi}`, `Last updated: ${UPDATED.en}`)} />
      <div className="stack" style={{ gap: 18 }}>
        {POLICY.map((s) => (
          <section key={s.title.en} className="card stack" style={{ gap: 8 }}>
            <h3>{tl(s.title)}</h3>
            <ul className="stack" style={{ gap: 6, paddingLeft: 20, margin: 0 }}>
              {s.points.map((p) => <li key={p.en}>{tl(p)}</li>)}
            </ul>
          </section>
        ))}
        <section className="card stack" style={{ gap: 8 }}>
          <h3>{t('आपके अधिकार', 'Your choices')}</h3>
          <p>
            {t('आप लॉगिन करके अपनी जानकारी देख और बदल सकते हैं और अपना पिन बदल सकते हैं। खाता और सारी जानकारी हटवाने के लिए देखें: ', 'You can log in to see and change your details and change your PIN. To have your account and all your data deleted, see: ')}
            <Link to="/delete-account">{t('खाता हटवाएँ', 'Delete my account')}</Link>
          </p>
        </section>
        <section className="card stack" style={{ gap: 8 }}>
          <h3>{t('संपर्क', 'Contact')}</h3>
          <Contact />
          <p className="small sub">{t('इस नीति में बदलाव होने पर इस पेज की तारीख बदल दी जाएगी।', 'If this policy changes, the date on this page is updated.')}</p>
        </section>
      </div>
    </div>
  );
}

export function DeleteAccount() {
  const { t } = useT();
  return (
    <div className="container page" style={{ maxWidth: 820 }}>
      <PageHead icon="account-remove-outline" color="var(--red)" title={t('खाता हटवाएँ', 'Delete your account')} subtitle={t('रूपावास सेवा – ग्राम पंचायत रूपावास', 'Roopawas Seva – Gram Panchayat Roopawas')} />
      <div className="stack" style={{ gap: 18 }}>
        <section className="card stack" style={{ gap: 8 }}>
          <h3>{t('कैसे', 'How')}</h3>
          <ol className="stack" style={{ gap: 6, paddingLeft: 20, margin: 0 }}>
            <li>{t('ग्राम पंचायत कार्यालय, रूपावास में आएँ (या नीचे दिए ईमेल पर लिखें) और अपना पंजीकृत मोबाइल नंबर बताएँ।', 'Visit the Gram Panchayat office in Roopawas (or write to the email below) and give your registered mobile number.')}</li>
            <li>{t('पंचायत कर्मचारी पुष्टि करेंगे कि खाता आपका है।', 'The Panchayat staff confirm that the account is yours.')}</li>
            <li>{t('कर्मचारी आपका खाता हटा देंगे। आप सभी डिवाइस पर तुरंत लॉग आउट हो जाएँगे।', 'The staff delete your account. You are logged out on every device at once.')}</li>
          </ol>
        </section>
        <section className="card stack" style={{ gap: 8 }}>
          <h3>{t('क्या हटाया जाता है', 'What is deleted')}</h3>
          <ul className="stack" style={{ gap: 6, paddingLeft: 20, margin: 0 }}>
            <li>{t('आपका खाता: नाम, मोबाइल नंबर, आयु वर्ग, वार्ड, पेशा, परिवार की जानकारी और पिन।', 'Your account: name, mobile number, age group, ward, occupation, family details and PIN.')}</li>
            <li>{t('आपकी सभी शिकायतें और योजना आवेदन, उनकी फोटो, स्थान और पंचायत की टिप्पणियों के साथ।', 'All your complaints and scheme applications, with their photos, locations and the Panchayat’s notes.')}</li>
            <li>{t('आपके सभी लॉगिन।', 'All your logins.')}</li>
          </ul>
          <p>{t('यह सब तुरंत और हमेशा के लिए हटता है; कुछ भी अलग से नहीं रखा जाता।', 'All of this is deleted at once and for good; nothing is kept back.')}</p>
        </section>
        <section className="card stack" style={{ gap: 8 }}>
          <h3>{t('संपर्क', 'Contact')}</h3>
          <Contact />
          <p className="small sub"><Link to="/privacy">{t('गोपनीयता नीति', 'Privacy policy')}</Link></p>
        </section>
      </div>
    </div>
  );
}
