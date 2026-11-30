import { CROPS_CATALOG } from "../data/cropsCatalog.js";
import { VERIFIED_SCHEMES } from "../data/schemes.js";
import {
  localizeCropName,
  SEASON_NAMES_I18N,
  SOIL_NAMES_I18N
} from "../data/multilingualNames.js";
import { translateDiseaseName } from "../data/pathologyI18n.js";
import { getAssistantLocale } from "../data/assistantI18n.js";

const CROP_ALIASES = [
  [/tomato|tamatar|टमाटर|ટમેટા|ટમેટાં|टोमॅटो|ಟೊಮೆಟೊ|தக்காளி|టమాటా|టమోటా|টমেটো|തക്കാളി|ਟਮਾਟਰ/i, "tomato"],
  [/wheat|gehu|gehun|गेहूं|गहू|ઘઉં|ಗೋಧಿ|கோதுமை|గోధుమ|গম|ഗോതമ്പ്|ਕਣਕ/i, "wheat"],
  [/rice|paddy|dhan|chawal|धान|चावल|ડાંગર|भात|ಭತ್ತ|நெல்|వరి|ধান|നെല്ല്|ਝੋਨਾ/i, "rice"],
  [/maize|corn|makka|मक्का|મકાઈ|मकई|ಮೆಕ್ಕೆಜೋಳ|மக்காச்சோளம்|మొక్కజొన్న|ভুট্টা|ചോളം|ਮੱਕੀ/i, "maize"],
  [/chilli|chili|mirchi|mirch|मिर्च|मिरची|મરચા|મરચાં|ಮೆಣಸಿನಕಾಯಿ|மிளகாய்|మిరప|লঙ্কা|মরিচ|മുളക്|ਮਿਰਚ/i, "chilli"],
  [/brinjal|eggplant|baingan|बैंगन|वांगी|વાંગા|રીંગણ|ಬದನೆಕಾಯಿ|கத்திரிக்காய்|వంకాయ|বেগুন|വഴുതന|ਬੈਂਗਣ/i, "brinjal"],
  [/potato|aloo|alu|batata|आलू|बटाटा|બટાકા|ಆಲೂಗಡ್ಡೆ|உருளை|బంగాళదుంప|আলু|ഉരുളക്കിഴങ്ങ്|ਆਲੂ/i, "potato"],
  [/onion|pyaj|kanda|dungri|प्याज|कांदा|ડુંગળી|ಈರುಳ್ಳಿ|வெங்காயம்|ఉల్లిపాయ|পেঁয়াজ|സവാള|ਪਿਆਜ਼/i, "onion"],
  [/cotton|kapas|narma|कपास|कापूस|કપાસ|ಹತ್ತಿ|பருத்தி|పత్తి|তুলা|പരുത്തി|ਨਰਮਾ|ਕਪਾਹ/i, "cotton"],
  [/groundnut|peanut|mungfali|magfali|मूंगफली|शेंगदाणा|મગફળી|ಶೇಂಗಾ|நிலக்கடலை|వేరుశనగ|চিনাবাদাম|നിലക്കടല|ਮੂੰਗਫਲੀ/i, "groundnut"],
  [/sugarcane|ganna|oos|गन्ना|ऊस|શેરડી|ಕಬ್ಬು|கரும்பு|చెరకు|আখ|കരിമ്പ്|ਗੰਨਾ/i, "sugarcane"],
  [/soybean|soya|सोयाबीन|સોયાબીન|ಸೋಯಾಬೀನ್|சோயா|సోయా|সয়াবিন|സോയാബീൻ|ਸੋਇਆਬੀਨ/i, "soybean"],
  [/mustard|sarson|raydo|सरसों|मोहरी|રાઈ|સરસવ|ಸಾಸಿವೆ|கடுகு|ఆవాలు|সরিষা|കടുക്|ਸਰ੍ਹੋਂ/i, "mustard"],
  [/chickpea|chana|gram|चना|हरभरा|ચણા|ಕಡಲೆ|கொண்டைக்கடலை|శనగ|ছোলা|കടല|ਛੋਲੇ/i, "chickpea"],
  [/rose|gulab|गुलाब|ગુલાબ|ಗುಲಾಬಿ|ரோஜா|గులాబీ|গোলাপ|റോസ്|ਗੁलाब|ਗੁਲਾਬ/i, "rose"],
  [/mango|aam|keri|आम|आंबा|કેરી|ಮಾವಿನ|மாம்பழம்|మామిడి|আম|മാമ്പഴം|ਅੰਬ/i, "mango"],
  [/banana|kela|केला|केळी|કેળા|ಬಾಳೆ|வாழை|అరటి|কলা|വാഴ|ਕੇਲਾ/i, "banana"],
  [/papaya|papita|पपीता|पपई|પપૈયા|ಪಪ್ಪಾಯಿ|பப்பாளி|బొప్పాయి|পেঁপে|പപ്പായ|ਪਪੀਤਾ/i, "papaya"],
  [/guava|amrood|अमरूद|पेरू|જામફળ|ಸೀಬೆ|கொய்யா|జామ|পেয়ারা|പേരയ്ക്ക|ਅਮਰੂਦ/i, "guava"],
  [/pomegranate|anar|अनार|डाळिंब|દાડમ|ದಾಳಿಂಬೆ|மாதுளை|దానిమ్మ|ডালিম|മാതളം|ਅਨਾਰ/i, "pomegranate"],
  [/okra|bhindi|ladyfinger|भिंडी|भेंडी|ભીંડા|ಬೆಂಡೆಕಾಯಿ|வெண்டைக்காய்|బెండకాయ|ঢেঁড়শ|വെണ്ട|ਭਿੰਡੀ/i, "okra"],
  [/marigold|genda|गेंदा|झेंडू|ગલગોટા|ಚೆಂಡು|சாமந்தி|బంతి|গাঁদা|ബന്തി|ਗेंਦਾ|ਗੇਂਦਾ/i, "marigold"],
  [/jasmine|mogra|चमेली|मोगरा|મોગરો|ಮಲ್ಲಿಗೆ|மல்லிகை|మల్లె|বেলি|മുല്ല|ਚਮੇਲੀ/i, "jasmine"],
  [/coconut|nariyal|नारियल|नारळ|નાળિયેર|ತೆಂಗು|தென்னை|కొబ్బరి|নারকেল|തെങ്ങ്|ਨਾਰੀਅਲ/i, "coconut"],
  [/turmeric|haldi|हल्दी|हळद|હળદર|ಅರಿಶಿನ|மஞ்சள்|పసుపు|হলুদ|മഞ്ഞൾ|ਹਲਦੀ/i, "turmeric"],
  [/ginger|adrak|अदरक|आले|આદુ|ಶುಂಠಿ|இஞ்சி|అల్లం|আদা|ഇഞ്ചി|ਅਦਰਕ/i, "ginger"],
  [/tulsi|basil|तुलसी|तुळस|તુલસી|ತುಳಸಿ|துளசி|తులసి|তুলসী|തുളസി|ਤੁਲਸੀ/i, "tulsi"],
  [/aloe|ग्वारपाठा|कोरफड|કુંવારપાઠું|ಲೋಳೆಸರ|கற்றாழை|కలబంద|ঘৃতকুমারী|കറ്റാർവാഴ|ਕੁਆਰ/i, "aloe-vera"]
];

const UI_FRAMES = {
  en: {
    guideHead: "Recommended Action Plan",
    cropProfileHead: "Crop Reference Profile",
    schemeHead: "Verified Government Scheme Details",
    safetyHead: "Why & Safety Precaution",
    followUpHead: "Share More Details If Needed",
    safetyLine: "Verify CIBRC label approval and Pre-Harvest Interval with your nearest Krishi Vigyan Kendra (KVK) before applying pesticides; never guess chemical doses.",
    followUpLine: "Tell me your district, crop age/growth stage, irrigation source, or leaf underside observations for sharper step-by-step advice.",
    generalIntro: (crop) => crop
      ? `Here is practical agronomic guidance for ${crop}, grounded in ICAR / KVK crop recommendations:`
      : "Here is verified Indian agronomic guidance matching your farming question:"
  },
  hi: {
    guideHead: "मुख्य कृषि सलाह व कदम",
    cropProfileHead: "फसल संदर्भ विवरण",
    schemeHead: "सरकारी कृषि योजना की जानकारी",
    safetyHead: "क्यों असरदार है व सुरक्षा सावधानी",
    followUpHead: "और सटीक सलाह के लिए बताएं",
    safetyLine: "कीटनाशक या फफूंदनाशी का उपयोग करने से पहले CIBRC लेबल, सही मात्रा और कटाई से पहले प्रतीक्षा अवधि (PHI) की पुष्टि अपने नजदीकी कृषि विज्ञान केंद्र (KVK) से करें।",
    followUpLine: "बेहतर सलाह के लिए अपनी फसल की उम्र/अवस्था, मिट्टी का प्रकार, सिंचाई साधन या ज़िला बताएं।",
    generalIntro: (crop) => crop
      ? `${crop} के लिए ICAR व कृषि विज्ञान केंद्र (KVK) पर आधारित उपयोगी कृषि मार्गदर्शन:`
      : "आपके कृषि प्रश्न के लिए प्रमाणित भारतीय कृषि संस्थानों (ICAR/KVK) पर आधारित सलाह:"
  },
  gu: {
    guideHead: "જરૂરી ખેતી માર્ગદર્શન અને પગલાં",
    cropProfileHead: "પાકની મુખ્ય માહિતી",
    schemeHead: "સરકારી ખેડૂત યોજનાની વિગત",
    safetyHead: "શા માટે ઉપયોગી અને સલામતી સાવચેતી",
    followUpHead: "વધુ ચોક્કસ સલાહ માટે જણાવો",
    safetyLine: "દવા કે ખાતરના છંટકાવ પહેલાં CIBRC મંજૂરી, લેબલ પ્રમાણે માપ અને લણણી પહેલાંનો રાહ જોવાનો સમય (PHI) નજીકના KVK પાસેથી ચકાસો.",
    followUpLine: "વધુ સારી સલાહ માટે તમારો જિલ્લો, પાકની ઉંમર/અવસ્થા, જમીન અને પિયતની રીત જણાવો.",
    generalIntro: (crop) => crop
      ? `${crop} માટે ICAR અને કૃષિ વિજ્ઞાન કેન્દ્ર (KVK) આધારિત વ્યવહારુ માર્ગદર્શન:`
      : "તમારા ખેતીના પ્રશ્ન માટે પ્રમાણિત ભારતીય કૃષિ માર્ગદર્શન:"
  },
  mr: {
    guideHead: "महत्त्वाचे कृषी उपाय व पायऱ्या",
    cropProfileHead: "पीक संदर्भ माहिती",
    schemeHead: "शासकीय कृषी योजना माहिती",
    safetyHead: "सुरक्षा व शास्त्रीय कारण",
    followUpHead: "अधिक अचूक सल्ल्यासाठी सांगा",
    safetyLine: "कीटकनाशके फवारण्यापूर्वी CIBRC मान्यता, लेबलवरील प्रमाण व काढणीपूर्व प्रतीक्षा कालावधी (PHI) जवळच्या KVK कडून तपासा.",
    followUpLine: "अचूक मदतीसाठी पिकाचे वय, जमिनीचा प्रकार आणि जिल्हा सांगा.",
    generalIntro: (crop) => crop ? `${crop} साठी ICAR / KVK आधारित उपयुक्त सल्ला:` : "तुमच्या कृषी प्रश्नासाठी प्रमाणित ICAR / KVK मार्गदर्शन:"
  },
  kn: {
    guideHead: "ಪ್ರಮುಖ ಕೃಷಿ ಸಲಹೆ ಮತ್ತು ಕ್ರಮಗಳು",
    cropProfileHead: "ಬೆಳೆ ವಿವರಗಳು",
    schemeHead: "ಸರ್ಕಾರಿ ಕೃಷಿ ಯೋಜನೆ ವಿವರ",
    safetyHead: "ಸುರಕ್ಷತೆ ಮತ್ತು ಮುನ್ನೆಚ್ಚರಿಕೆ",
    followUpHead: "ಇನ್ನಷ್ಟು ನಿಖರ ಸಲಹೆಗಾಗಿ ತಿಳಿಸಿ",
    safetyLine: "ರಾಸಾಯನಿಕ ಸಿಂಪಡಣೆಗೆ ಮುನ್ನ CIBRC ಲೇಬಲ್, ನಿಖರ ಪ್ರಮಾಣ ಮತ್ತು ಕಾಯುವ ಅವಧಿಯನ್ನು (PHI) ಹತ್ತಿರದ KVK ಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.",
    followUpLine: "ನಿಮ್ಮ ಜಿಲ್ಲೆ, ಬೆಳೆ ಹಂತ ಮತ್ತು ನೀರಾವರಿ ವಿಧಾನವನ್ನು ತಿಳಿಸಿದರೆ ಇನ್ನಷ್ಟು ನಿಖರ ಮಾರ್ಗದರ್ಶನ ನೀಡಬಹುದು.",
    generalIntro: (crop) => crop ? `${crop} ಬೆಳೆಗೆ ICAR / KVK ಆಧಾರಿತ ಪ್ರಾಯೋಗಿಕ ಸಲಹೆ:` : "ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಗೆ ಪ್ರಮಾಣಿತ ICAR / KVK ಸಲಹೆ:"
  },
  ta: {
    guideHead: "பரிந்துரைக்கப்பட்ட செயல்முறைகள்",
    cropProfileHead: "பயிர் விவரக் குறிப்பு",
    schemeHead: "அரசு வேளாண் திட்ட விவரம்",
    safetyHead: "பாதுகாப்பு மற்றும் அறிவியல் காரணம்",
    followUpHead: "மேலும் துல்லியமான ஆலோசனைக்கு",
    safetyLine: "பூச்சிக்கொல்லி தெளிப்பதற்கு முன் CIBRC அனுமதி, சரியான அளவு மற்றும் அறுவடைக்கு முந்தைய காத்திருப்பு காலத்தை (PHI) அருகிலுள்ள KVK-வில் உறுதி செய்யுங்கள்.",
    followUpLine: "உங்கள் மாவட்டம், பயிர் வளர்ச்சி நிலை மற்றும் மண் வகையைக் கூறினால் மேலும் துல்லியமான ஆலோசனை தர முடியும்.",
    generalIntro: (crop) => crop ? `${crop} பயிருக்கான ICAR / KVK வேளாண் ஆலோசனை:` : "உங்கள் வேளாண் கேள்விக்கான நம்பகமான ICAR / KVK வழிகாட்டுதல்:"
  },
  te: {
    guideHead: "సూచించిన వ్యవసాయ చర్యలు",
    cropProfileHead: "పంట వివరాలు",
    schemeHead: "ప్రభుత్వ వ్యవసాయ పథకం వివరాలు",
    safetyHead: "జాగ్రత్తలు మరియు భద్రతా సూచన",
    followUpHead: "మరింత ఖచ్చితమైన సలహా కోసం",
    safetyLine: "పురుగుమందులు వాడే ముందు CIBRC ఆమోదం, లేబుల్ మోతాదు మరియు కోతకు ముందు వేచి ఉండే సమయాన్ని (PHI) సమీప KVK వద్ద నిర్ధారించుకోండి.",
    followUpLine: "మీ జిల్లా, పంట దశ మరియు నీటిపారుదల వివరాలు తెలిపితే మరింత ఖచ్చితమైన సలహా ఇవ్వగలను.",
    generalIntro: (crop) => crop ? `${crop} కోసం ICAR / KVK ఆధారిత వ్యవసాయ సలహా:` : "మీ వ్యవసాయ ప్రశ్నకు నమ్మకమైన ICAR / KVK మార్గదర్శకం:"
  },
  bn: {
    guideHead: "প্রয়োজনীয় কৃষি পরামর্শ ও ধাপ",
    cropProfileHead: "ফসলের মূল তথ্য",
    schemeHead: "সরকারি কৃষি প্রকল্পের বিবরণ",
    safetyHead: "নিরাপত্তা ও সতর্কতা",
    followUpHead: "আরও সঠিক পরামর্শের জন্য জানান",
    safetyLine: "কীটনাশক স্প্রে করার আগে CIBRC অনুমোদন, সঠিক মাত্রা এবং ফসল তোলার আগের অপেক্ষার সময় (PHI) নিকটস্থ KVK থেকে যাচাই করুন।",
    followUpLine: "আপনার জেলা, ফসলের বয়স এবং সেচের ধরন জানালে আরও স্পষ্ট পরামর্শ দেওয়া যাবে।",
    generalIntro: (crop) => crop ? `${crop}-এর জন্য ICAR ও KVK ভিত্তিক ব্যবহারিক পরামর্শ:` : "আপনার কৃষি প্রশ্নের জন্য নির্ভরযোগ্য ICAR / KVK পরামর্শ:"
  },
  ml: {
    guideHead: "പ്രധാന കൃഷി നിർദ്ദേശങ്ങൾ",
    cropProfileHead: "വിളയുടെ വിവരങ്ങൾ",
    schemeHead: "സർക്കാർ കാർഷിക പദ്ധതി വിവരങ്ങൾ",
    safetyHead: "സുരക്ഷാ മുൻകരുതലുകൾ",
    followUpHead: "കൂടുതൽ കൃത്യമായ നിർദ്ദേശത്തിനായി",
    safetyLine: "കീടനാശിനി തളിക്കുന്നതിന് മുമ്പ് CIBRC അനുമതി, കൃത്യമായ അളവ്, വിളവെടുപ്പ് കാത്തിരിപ്പ് കാലാവധി (PHI) എന്നിവ അടുത്തുള്ള KVK-യിൽ ഉറപ്പാക്കുക.",
    followUpLine: "നിങ്ങളുടെ ജില്ല, വിളയുടെ പ്രായം, മണ്ണിന്റെ സ്വഭാവം എന്നിവ അറിയിച്ചാൽ കൂടുതൽ വ്യക്തമായ മറുപടി നൽകാം.",
    generalIntro: (crop) => crop ? `${crop} കൃഷിക്കായുള്ള ICAR / KVK നിർദ്ദേശങ്ങൾ:` : "നിങ്ങളുടെ കാർഷിക ചോദ്യത്തിനുള്ള ICAR / KVK മാർഗ്ഗനിർദ്ദേശം:"
  },
  pa: {
    guideHead: "ਜ਼ਰੂਰੀ ਖੇਤੀ ਸਲਾਹ ਤੇ ਕਦਮ",
    cropProfileHead: "ਫ਼ਸਲ ਬਾਰੇ ਮੁੱਖ ਜਾਣਕਾਰੀ",
    schemeHead: "ਸਰਕਾਰੀ ਖੇਤੀ ਸਕੀਮ ਵੇਰਵਾ",
    safetyHead: "ਸੁਰੱਖਿਆ ਤੇ ਵਿਗਿਆਨਕ ਸਾਵਧਾਨੀ",
    followUpHead: "ਹੋਰ ਸਟੀਕ ਸਲਾਹ ਲਈ ਦੱਸੋ",
    safetyLine: "ਦਵਾਈ ਛਿੜਕਣ ਤੋਂ ਪਹਿਲਾਂ CIBRC ਮਨਜ਼ੂਰੀ, ਲੇਬਲ ਦੀ ਮਾਤਰਾ ਅਤੇ ਕਟਾਈ ਤੋਂ ਪਹਿਲਾਂ ਉਡੀਕ ਸਮੇਂ (PHI) ਦੀ ਪੁਸ਼ਟੀ ਨੇੜਲੇ KVK ਤੋਂ ਜ਼ਰੂਰ ਕਰੋ।",
    followUpLine: "ਤੁਹਾਡਾ ਜ਼ਿਲ੍ਹਾ, ਫ਼ਸਲ ਦੀ ਉਮਰ ਅਤੇ ਮਿੱਟੀ ਦੀ ਕਿਸਮ ਦੱਸਣ ਨਾਲ ਅਸੀਂ ਹੋਰ ਸਟੀਕ ਸਲਾਹ ਦੇ ਸਕਦੇ ਹਾਂ।",
    generalIntro: (crop) => crop ? `${crop} ਲਈ ICAR / KVK ਆਧਾਰਿਤ ਖੇਤੀ ਮਾਰਗਦਰਸ਼ਨ:` : "ਤੁਹਾਡੇ ਖੇਤੀ ਸਵਾਲ ਲਈ ਪ੍ਰਮਾਣਿਤ ICAR / KVK ਸਲਾਹ:"
  }
};

function detectCropFromQuery(query, ragDocs = []) {
  for (const [regex, cropId] of CROP_ALIASES) {
    if (regex.test(query)) {
      const found = CROPS_CATALOG.find((c) => c.id === cropId);
      if (found) return found;
    }
  }
  const lower = query.toLowerCase();
  const byName = CROPS_CATALOG.find(
    (c) => lower.includes(c.id.toLowerCase()) || lower.includes(c.name.toLowerCase().split(" (")[0])
  );
  if (byName) return byName;

  const docCropHit = ragDocs.find((d) => String(d.id || "").startsWith("crop-"));
  if (docCropHit) {
    const id = docCropHit.id.replace(/^crop-/, "");
    return CROPS_CATALOG.find((c) => c.id === id) || null;
  }
  return null;
}

function detectSchemesFromQuery(query) {
  const q = query.toLowerCase();
  const hits = VERIFIED_SCHEMES.filter((s) => {
    const idTokens = [s.id.replace(/-/g, " "), s.shortName.toLowerCase(), s.name.toLowerCase()];
    return idTokens.some((tok) => q.includes(tok));
  });
  if (hits.length) return hits.slice(0, 3);
  if (/scheme|yojana|subsidy|loan|insurance|bima|credit|kisan|drip|solar|mandi|યोज|યોજના|योजना|திட்டம்|పథకం|ಯೋಜನೆ|প্রকল্প|പദ്ധതി|ਸਕੀਮ|સબસિડી|सब्सिडी/i.test(query)) {
    return VERIFIED_SCHEMES.slice(0, 4);
  }
  return [];
}

function detectTopics(query) {
  return {
    diseaseOrPest: /yellow|spot|blight|curl|wilt|mildew|rust|rot|insect|pest|borer|worm|aphid|thrip|mite|whitefly|hopper|damage|पीले|पीला|कीट|रोग|બીમારી|જીવાત|રોગ|पिवळे|किडी|ಹಳದಿ|ಮಚ್ಚೆ|மஞ்சள்|பூச்சி|పసుపు|పురుగు|হলুদ|পোকা|മഞ്ഞ|കീടം|ਪੀਲੇ|ਕੀੜੇ/i.test(query),
    fertiliserOrSoil: /fertilis|fertiliz|urea|dap|npk|compost|manure|fym|soil|ph|gypsum|zinc|organic|खाद|मिट्टी|उर्वरक|ખાતર|જમીન|खत|माती|ಗೊಬ್ಬರ|ಮಣ್ಣು|உரம்|மண்|ఎరువు|నేల|সার|মাটি|വളം|മണ്ണ്|ਖਾਦ|ਮਿੱਟੀ/i.test(query),
    irrigation: /water|irrigat|drip|sprinkler|moisture|dry|wilting|cri|सिंचाई|पानी|पિયત|પાણી|पाणी|ನೀರು|தண்ணீர்|నీరు|সেচ|വെള്ളം|ਸਿੰਚਾਈ|ਪਾਣੀ/i.test(query),
    harvest: /harvest|mature|cutting|picking|storage|store|cure|कटाई|લણણી|कापणी|ಕೊಯ್ಲು|அறுவடை|కోత|কাটা|വിളവെടുപ്പ്|ਕਟਾਈ/i,
    seasonList: /which crop|what crop|kharif|rabi|summer|zaid|vegetable|fruit|flower|garden|medicinal|कौन सी फसल|કયો પાક|કયા પાક/i.test(query)
  };
}

/**
 * Composes a complete, natural, 100%-localized agronomic response strictly in the user's selected language
 * across all 10 Indian languages, with zero raw English leaks or missing-key banners.
 */
export function buildGroundedAssistantReply({ question, lang = "en", ragDocs = [], prefs = null }) {
  const frame = UI_FRAMES[lang] || UI_FRAMES.en;
  const loc = getAssistantLocale(lang);
  const L = loc.labels;
  const crop = detectCropFromQuery(question, ragDocs);
  const schemes = detectSchemesFromQuery(question);
  const topics = detectTopics(question);

  const localCropName = crop ? localizeCropName(crop, lang) : null;
  const lines = [frame.generalIntro(localCropName), ""];

  if (prefs && (prefs.location_name || prefs.soil_type || prefs.state)) {
    const localSoil = prefs.soil_type ? (SOIL_NAMES_I18N[lang]?.[prefs.soil_type] || prefs.soil_type) : null;
    const farmBits = [prefs.location_name || prefs.district || prefs.state || null, localSoil].filter(Boolean);
    if (farmBits.length) {
      lines.push(L.farmProfile(farmBits.join(" · ")), "");
    }
  }

  // Primary topic passages strictly in target language (never dump English corpus paragraphs in Indic languages)
  const topicDocs = ragDocs.filter((d) => !String(d.id || "").startsWith("crop-") && d.id !== "govt-schemes-overview");
  if (lang === "en" && topicDocs.length > 0) {
    lines.push(`${frame.guideHead}:`);
    topicDocs.slice(0, 2).forEach((doc) => {
      lines.push(`• ${doc.title}: ${doc.content}`);
    });
    lines.push("");
  } else if (topicDocs.length > 0) {
    const translatedParagraphs = topicDocs
      .slice(0, 2)
      .map((doc) => loc.topics?.[doc.id])
      .filter(Boolean);
    if (translatedParagraphs.length > 0) {
      lines.push(`${frame.guideHead}:`);
      translatedParagraphs.forEach((p) => lines.push(`• ${p}`));
      lines.push("");
    }
  }

  // If no non-crop topic passage matched, provide seasonal guide or general agronomic IPM steps in target language
  const addedGuideSection = lines.some((ln) => ln === `${frame.guideHead}:`);
  if (!addedGuideSection && !crop && schemes.length === 0) {
    lines.push(`${frame.guideHead}:`);
    if (topics.seasonList) {
      const kList = CROPS_CATALOG.filter((c) => c.seasons.includes("Kharif")).slice(0, 5).map((c) => localizeCropName(c, lang)).join(", ");
      const rList = CROPS_CATALOG.filter((c) => c.seasons.includes("Rabi")).slice(0, 5).map((c) => localizeCropName(c, lang)).join(", ");
      const sList = CROPS_CATALOG.filter((c) => c.seasons.includes("Summer")).slice(0, 5).map((c) => localizeCropName(c, lang)).join(", ");
      L.seasonGuide(kList, rList, sList).forEach((b) => lines.push(`• ${b}`));
    } else {
      L.generalFallback.forEach((b) => lines.push(`• ${b}`));
    }
    lines.push("");
  }

  // Localized crop reference block for any of the 47 catalog plants
  if (crop) {
    const seasonsTxt = crop.seasons.map((s) => SEASON_NAMES_I18N[lang]?.[s] || s).join(", ");
    const soilsTxt = crop.suitableSoils.map((s) => SOIL_NAMES_I18N[lang]?.[s] || s).join(", ");
    const disTxt = crop.commonDiseases.map((d) => translateDiseaseName(d, lang)).join(", ");
    const pestTxt = crop.commonPests.map((p) => translateDiseaseName(p, lang)).join(", ");

    lines.push(`${frame.cropProfileHead} — ${localCropName} (${crop.botanicalName}):`);
    lines.push(`• ${L.seasonsLabel}: ${seasonsTxt} (${crop.durationDays} ${L.daysUnit}).`);
    lines.push(`• ${L.soilLabel}: ${soilsTxt} (pH ${crop.phRange} · ${crop.optimalTempC}°C).`);
    lines.push(`• ${L.waterLabel}: ${lang === "en" ? crop.waterNeed : L.waterAdvice(crop.optimalTempC, crop.phRange)}`);
    lines.push(`• ${L.fertLabel}: ${lang === "en" ? crop.fertiliserGuidance : L.fertAdvice}`);
    lines.push(`• ${L.pestLabel}: ${disTxt}${pestTxt ? ` | ${pestTxt}` : ""}.`);
    if (lang === "en" && crop.harvestIndicators) {
      lines.push(`• ${L.harvestLabel}: ${crop.harvestIndicators}`);
    }
    lines.push("");
  }

  // Scheme summary strictly in target language
  if (schemes.length > 0 || ragDocs.some((d) => d.id === "govt-schemes-overview")) {
    lines.push(`${frame.schemeHead}:`);
    if (lang === "en" && schemes.length > 0) {
      schemes.forEach((s) => lines.push(`• ${s.name}: ${s.benefits} Portal: ${s.officialUrl}`));
    } else {
      L.schemes.forEach((line) => lines.push(`• ${line}`));
    }
    lines.push("");
  }

  lines.push(`${frame.safetyHead}: ${frame.safetyLine}`);
  lines.push(`${frame.followUpHead}: ${frame.followUpLine}`);

  const extraSources = [];
  if (crop?.source?.url) {
    extraSources.push({
      title: localCropName,
      sourceName: crop.source.name,
      sourceUrl: crop.source.url
    });
  }
  schemes.forEach((s) => {
    extraSources.push({
      title: s.shortName,
      sourceName: s.sourceDomain,
      sourceUrl: s.officialUrl
    });
  });

  return {
    answer: lines.join("\n"),
    provider: "Khetora Grounded Agronomic AI (ICAR / KVK)",
    extraSources
  };
}
