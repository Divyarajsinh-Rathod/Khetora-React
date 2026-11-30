import { PATHOLOGY_UI_MORE } from "./pathologyI18nMore.js";

/**
 * Full 10-language agronomic pathology strings for Khetora Crop Doctor.
 * Every visual pattern, symptom metric sentence, treatment checklist, organic bio-control,
 * CIBRC chemical caution, and KVK referral message is written directly in each language.
 */

export const DISEASE_TERM_MAP = {
  "Rice Blast": { hi: "धान का झोंका (ब्लास्ट)", gu: "ડાંગરનો કરમો / બ્લાસ્ટ", mr: "करपा (ब्लास्ट)", kn: "ಭತ್ತದ ಬೆಂಕಿ ರೋಗ (ಬ್ಲಾಸ್ಟ್)", ta: "நெல் குலைநோய் (பிளாஸ்ட்)", te: "వరి అగ్గి తెగులు (బ్లాస్ట్)", bn: "ধানের ব্লাস্ট রোগ", ml: "നെല്ലിലെ ബ്ലാസ്റ്റ് രോഗം", pa: "ਝੋਨੇ ਦਾ ਭੁਰੜ ਰੋਗ (ਬਲਾਸਟ)" },
  "Bacterial Leaf Blight": { hi: "जीवाणु पर्ण झुलसा (BLB)", gu: "જીવાણુ પાન સુકારો (BLB)", mr: "करपा (बॅक्टेरियल ब्लाइट)", kn: "ಬ್ಯಾಕ್ಟೀರಿಯಲ್ ಎಲೆ ಕರಗು", ta: "பாக்டீரியா இலை கருகல்", te: "బ్యాక్టీరియా ఆకు ఎండు", bn: "ব্যাকটেরিয়াল লিফ ব্লাইট", ml: "ബാക്ടീരിയൽ ഇല കരിച്ചിൽ", pa: "ਬੈਕਟੀਰੀਆ ਪੱਤਾ ਝੁਲਸ ਰੋਗ" },
  "Early Blight": { hi: "अगेती झुलसा (अर्ली ब्लाइट)", gu: "અર્લી બ્લાઇટ (આગોતરો સુકારો)", mr: "लवकर येणारा करपा", kn: "ಮುಂಚಿನ ಅಂಗಮಾರಿ (Early Blight)", ta: "முன்கூட்டிய கருகல் நோய்", te: "ముందస్తు ఆకు మచ్చ తెగులు", bn: "আর্লি ব্লাইট / পাতা পোড়া", ml: "നേരത്തെയുള്ള ഇല കരിച്ചിൽ", pa: "ਅਗੇਤਾ ਝੁਲਸ ਰੋਗ" },
  "Late Blight": { hi: "पछेती झुलसा (लेट ब्लाइट)", gu: "લેટ બ્લાઇટ (પાછોતરો સુકારો)", mr: "उशिरा येणारा करपा", kn: "ತಡವಾದ ಅಂಗಮಾರಿ (Late Blight)", ta: "பின்கூட்டிய கருகல் நோய்", te: "ఆలస్యపు ఆకు మాడు తెగులు", bn: "লেট ব্লাইট / নাবি ধসা", ml: "ലേറ്റ് ബ്ലൈറ്റ്", pa: "ਪਛੇਤਾ ਝੁਲਸ ਰੋਗ" },
  "Powdery Mildew": { hi: "चूर्णिल आसिता / भभूतिया रोग", gu: "ભૂકી છારો (પાવડરી મિલ્ડ્યુ)", mr: "भुरी रोग (पावडरी मिल्ड्यू)", kn: "ಬೂದು ರೋಗ (Powdery Mildew)", ta: "சாம்பல் நோய்", te: "బూడిద తెగులు", bn: "পাউডারি মিলডিউ (সাদা গুঁড়ো রোগ)", ml: "വെള്ളപ്പൊടി പൂപ്പൽ രോഗം", pa: "ਚਿੱਟਾ ਰੋਗ (ਪਾਊਡਰੀ ਮਿਲਡਿਊ)" },
  "Yellow Rust": { hi: "पीला रतुआ (येलो रस्ट)", gu: "પીળો ગેરુ (રસ્ટ)", mr: "पिवळा तांबेरा", kn: "ಹಳದಿ ತುಕ್ಕು ರೋಗ", ta: "மஞ்சள் துரு நோய்", te: "పసుపు తుప్పు తెగులు", bn: "হলুদ মরিচা রোগ", ml: "മഞ്ഞ തുരുമ്പ് രോഗം", pa: "ਪੀਲੀ ਕੁੰਗੀ (ਰਸਟ)" },
  "Brown Rust": { hi: "भूरा रतुआ (ब्राउन रस्ट)", gu: "ભૂરો ગેરુ (રસ્ટ)", mr: "तांबेरा रोग", kn: "ಕಂದು ತುಕ್ಕು ರೋಗ", ta: "பழுப்பு துரு நோய்", te: "గోధుమ తుప్పు తెగులు", bn: "বাদামি মরিচা রোগ", ml: "തവിട്ട് തുരുമ്പ് രോഗം", pa: "ਭੂਰੀ ਕੁੰਗੀ (ਰਸਟ)" },
  "Black Spot": { hi: "काला धब्बा रोग", gu: "કાળા ટપકાંનો રોગ", mr: "काळे ठिपके रोग", kn: "ಕಪ್ಪು ಚುಕ್ಕೆ ರೋಗ", ta: "கரும்புள்ளி நோய்", te: "నల్ల మచ్చ తెగులు", bn: "কালো দাগ রোগ", ml: "കറുത്ത പുള്ളി രോഗം", pa: "ਕਾਲੇ ਧੱਬਿਆਂ ਦਾ ਰੋਗ" },
  "Leaf Curl": { hi: "पत्ती मरोड़ / कोकड़ा रोग", gu: "પાન કોકડામણ (લીફ કર્લ)", mr: "चुरडा मुरडा / पान वळणे", kn: "ಎಲೆ ಸುರುಳಿ ರೋಗ", ta: "இலை சுருட்டல் நோய்", te: "ఆకు ముడుత తెగులు", bn: "পাতা কোঁকড়ানো রোগ", ml: "ഇല ചുരുളൽ രോഗം", pa: "ਪੱਤਾ ਮਰੋੜ ਰੋਗ" },
  "Tikka Leaf Spot": { hi: "टिक्का पत्ती धब्बा रोग", gu: "ટિક્કા પાનના ટપકાંનો રોગ", mr: "टिक्का पान ठिपके रोग", kn: "ಟಿಕ್ಕಾ ಎಲೆ ಚುಕ್ಕೆ ರೋಗ", ta: "டிக்கா இலைப்புள்ளி நோய்", te: "తిక్కా ఆకు మచ్చ తెగులు", bn: "টিক্কা পাতার দাগ রোগ", ml: "ടിക്ക ഇലപ്പുള്ളി രോഗം", pa: "ਟਿੱਕਾ ਪੱਤਾ ਧੱਬਾ ਰੋਗ" },
  "Anthracnose": { hi: "एन्थ्रेक्नोज / फल सड़न व डाई-बैक", gu: "એન્થ્રેકનોઝ / કોહવારો", mr: "करपा / फळसड (अँथ्रॅकनोज)", kn: "ಆಂಥ್ರಾಕ್ನೋಸ್ / ಹಣ್ಣು ಕೊಳೆ", ta: "ஆந்த்ராக்னோஸ் / பழ அழுகல்", te: "ఆంత్రాక్నోస్ / కాయ కుళ్ళు", bn: "অ্যানথ্রাকনোজ / ফল পচা", ml: "ആന്ത്രാക്നോസ് / കായ ചീയൽ", pa: "ਐਂਥਰੈਕਨੋਜ਼ / ਫਲ ਸੜਨ" },
  "Shoot and Fruit Borer": { hi: "तना एवं फल छेदक इल्ली", gu: "ડાળી અને ફળ કોરી ખાનાર ઈયળ", mr: "शेंडे व फळ पोखरणारी अळी", kn: "ಕುಡಿ ಮತ್ತು ಕಾಯಿ ಕೊರಕ ಹುಳು", ta: "தண்டு மற்றும் காய் துளைப்பான்", te: "కొమ్మ మరియు కాయ తొలుచు పురుగు", bn: "কাণ্ড ও ফল ছিদ্রকারী পোকা", ml: "തണ്ടും കായും തുരപ്പൻ പുഴു", pa: "ਤਣਾ ਤੇ ਫਲ ਗੜੂੰਆਂ" },
  "Whitefly": { hi: "सफेद मक्खी", gu: "સફેદ માખી", mr: "पांढरी माशी", kn: "ಬಿಳಿ ನೊಣ", ta: "வெள்ளை ஈ", te: "తెల్లదోమ", bn: "সাদা মাছি", ml: "വെള്ളീച്ച", pa: "ਚਿੱਟੀ ਮੱਖੀ" },
  "Thrips": { hi: "थ्रिप्स (रस चूसक कीट)", gu: "થ્રિપ્સ (ચૂસિયા)", mr: "फुलकिडे (थ्रिप्स)", kn: "ಥ್ರಿಪ್ಸ್ ನುಸಿ", ta: "இலைப்பேன் (திரிப்ஸ்)", te: "తామర పురుగులు", bn: "থ্রিপস / চোষক পোকা", ml: "ഇലപ്പേൻ (ത്രിപ്സ്)", pa: "ਥ੍ਰਿਪਸ (ਚਿਪਕਣ ਵਾਲਾ ਕੀੜਾ)" },
  "Aphids": { hi: "माहू / चेपा (एफिड)", gu: "મોલોમશી (એફિડ્સ)", mr: "मावा कीड", kn: "ಹೇನು (ಅಫಿಡ್ಸ್)", ta: "அசுவினிப் பூச்சி", te: "పేనుబంక", bn: "জাব পোকা", ml: "മുഞ്ഞ (എഫിഡ്സ്)", pa: "ਚੇਪਾ / ਤੇਲਾ (Aphids)" },
  "Bollworm": { hi: "सुंडी / इल्ली (बॉलवर्म)", gu: "જીંડવાની ઈયળ (બોલવોર્મ)", mr: "बोंडअळी", kn: "ಕಾಯಿ ಕೊರಕ (ಬಾಲ್‌ವರ್ಮ್)", ta: "காய்ப்புழு", te: "పత్తి కాయ పురుగు", bn: "ফল ছিদ্রকারী লেদা পোকা", ml: "ബോൾവോം പുഴു", pa: "ਸੁੰਡੀ (ਬੌਲਵਰਮ)" }
};

export function translateDiseaseName(rawName, lang = "en") {
  if (!rawName || lang === "en") return rawName;
  for (const [engKey, map] of Object.entries(DISEASE_TERM_MAP)) {
    if (rawName.toLowerCase().includes(engKey.toLowerCase()) && map[lang]) {
      return map[lang];
    }
  }
  return rawName;
}

export const PATHOLOGY_UI = {
  en: {
    prefixNote: "This photo check is an estimate, not a confirmed diagnosis. Ask a local agriculture expert before treatment, especially if symptoms are spreading.",
    safety: "Never guess chemical dosages. Verify CIBRC crop registration, read exact product-label dilution and Pre-Harvest Interval (PHI), and wear protective gloves and mask.",
    expert: "Contact your local Krishi Vigyan Kendra (KVK) if spots spread quickly over 48 hours, collar/stem rots occur, plants wilt suddenly, or before chemical spraying.",
    sourceCv: "Photo symptom estimate",
    sourceIcar: "Helpful guides",
    sym: {
      inspected: (part, cov, sharp) => `Inspected part: ${part} (${cov}% plant area in frame; image sharpness score ${sharp}).`,
      healthyGreen: (pct) => `Healthy green tissue detected: ${pct}%.`,
      chlorosis: (pct) => `Leaf yellowing (chlorosis) measured across ${pct}% of plant area.`,
      necrosis: (pct, spots, large) => `Brown/dark leaf spots & necrotic lesions: ${pct}% across ${spots} spot regions${large > 0 ? ` (${large} larger blight patch)` : ""}.`,
      powdery: (pct) => `Pale / whitish powdery surface measured across ${pct}%.`,
      rust: (pct) => `Orange / rust-colored spots measured across ${pct}%.`,
      sooty: (pct) => `Dark / sooty fungal specks measured across ${pct}%.`,
      stipple: (count) => `Fine tiny specks counted (${count}) — check leaf undersides closely for mites, thrips, or whiteflies.`
    },
    patterns: {
      UNCLEAR_PHOTO: {
        title: (crop) => `Clearer Close-Up Photo Needed for ${crop}`,
        causes: ["The photo is blurry, too dark, backlit, or shows too little plant tissue (<6%) for reliable screening."],
        treatment: ["Hold your phone 15–25 cm from one affected leaf in morning sunlight.", "Tap the leaf on screen to lock focus before capturing."],
        prevention: ["Check both upper and underside surfaces of affected leaves clearly."],
        organic: ["Do not spray anything until inspecting a clear close-up leaf photo."],
        chemical: ["Never spray chemicals based on an unclear photo."]
      },
      APPEARS_HEALTHY: {
        title: (crop) => `Healthy ${crop} Tissue Profile`,
        causes: (crop, part) => [`Strong green chlorophyll and minimal yellowing or spot clusters observed on ${crop} (${part}).`, "No urgent blight, mildew, or rust pattern detected."],
        treatment: (crop) => [`No treatment spray is needed right now; keep morning scouting every 3–4 days on ${crop}.`, "Irrigate based on soil moisture rather than fixed heavy flooding."],
        prevention: ["Remove occasional dry lowest leaves touching wet soil.", "Balance NPK nutrition using your Soil Health Card rather than excess Urea."],
        organic: ["Apply well-rotted FYM/vermicompost enriched with Trichoderma near roots cleanly."],
        chemical: ["No chemical spray needed on healthy foliage."]
      },
      PALE_POWDERY_SURFACE: {
        title: (crop, match) => `Possible ${match || "Powdery Mildew"} on ${crop}`,
        causes: (crop, match) => [`${match || "Powdery mildew fungus"} forming white/grey floury patches on ${crop}.`, "Warm days with humid cool nights or shaded crowded canopy reducing air movement."],
        treatment: ["Prune dense overlapping inner leaves/shoots to improve morning sunlight and airflow.", "Avoid wetting foliage in late afternoon or evening.", "Spray neem oil (azadirachtin) cleanly early morning under dry calm weather."],
        prevention: ["Maintain clean row spacing and balanced Potash nutrition (avoid soft succulent growth from excess Urea).", "Keep bund weeds trimmed."],
        organic: ["Cold-pressed Neem oil or NSKE 5% early morning.", "Check KVK guidance for potassium bicarbonate or bio-fungicides."],
        chemical: (crop) => [`Ask your local KVK about CIBRC-registered sulphur/systemic mildewcides approved for ${crop}, strictly following label dilution and PHI.`]
      },
      RUST_LIKE_DISCOLORATION: {
        title: (crop, match) => `Possible ${match || "Rust / Leaf Spot"} on ${crop}`,
        causes: (crop, match) => [`${match || "Fungal rust pustules"} showing orange/ochre spots on ${crop}.`, "Morning dew and windborne spores in susceptible varieties."],
        treatment: (crop) => [`Rub a finger lightly over an orange spot — dusty orange powder confirms fungal rust on ${crop}.`, "Inspect the surrounding field perimeter and report quickly to KVK if spreading rapidly.", "Pause excess Nitrogen top-dressing cleanly."],
        prevention: ["Grow rust-tolerant ICAR/SAU varieties in the next season.", "Clear grass/weed hosts along field bunds."],
        organic: ["Remove isolated heavily infected leaves cleanly.", "Use copper/neem preventive bio-guidance where suitable per KVK."],
        chemical: (crop) => [`Confirm rust identity with local KVK quickly before selecting CIBRC-registered triazole/protectant sprays for ${crop}.`]
      },
      NECROTIC_SPOTS_OR_BLIGHT: {
        title: (crop, match) => `Possible ${match || "Leaf Spot / Blight"} on ${crop}`,
        causes: (crop, match) => [`${match || "Fungal/bacterial leaf spot or blight"} causing brown or dark necrotic lesions on ${crop}.`, "Splashing rain or evening overhead irrigation spreading spores onto lower leaves.", "If dark shoots droop or holes appear on fruits, inspect for borers cleanly."],
        treatment: ["Prune and remove heavily spotted lower leaves away from the plot (do not compost diseased leaves in field).", "Switch irrigation strictly to morning root-zone watering cleanly.", "Inspect nearby 10 plants on both leaf sides before taking spray action."],
        prevention: ["Maintain good ridge drainage and wider plant spacing.", "Use clean certified seed/seedlings treated with Trichoderma bio-agent."],
        organic: ["Remove spotted lower leaves immediately.", "Apply Trichoderma viride or Pseudomonas fluorescens / Neem bio-sprays cleanly per KVK advisory."],
        chemical: (crop) => [`If lesions climb rapidly up healthy upper leaves of ${crop}, verify with KVK whether fungal (copper/mancozeb/azoxystrobin classes) or bacterial care is appropriate under CIBRC label rules.`]
      },
      CHLOROSIS_YELLOWING: {
        title: (crop, match) => `Possible Chlorosis (Nitrogen/Micronutrient Deficiency) or ${match || "Leaf Curl / Vector Stress"} on ${crop}`,
        causes: (crop, match) => [`Older lower leaves yellowing evenly indicates Nitrogen deficit or waterlogged roots on ${crop}.`, "Yellowing with green veins suggests Magnesium or Iron/Zinc deficit.", `If young top leaves curl and yellow cleanly, inspect undersides for whiteflies/thrips carrying ${match || "viral curl"}.`],
        treatment: ["Check root-zone drainage immediately so standing water drains cleanly.", "Hang yellow/blue sticky traps (15–20/ha) and check leaf undersides for whiteflies, aphids, or thrips.", "Rogue out severely stunted virus-curled plants promptly."],
        prevention: ["Balance Urea with Phosphorus, Potash, and micronutrients per Soil Health Card.", "Raise nursery beds cleanly under insect-proof net."],
        organic: ["Apply vermicompost / FYM or foliar seaweed/micronutrient tea cleanly.", "Spray NSKE 5% or neem oil early morning if whiteflies/thrips are spotted."],
        chemical: (crop) => [`Do not spray fungicides blindly for yellowing — verify nutrient deficiency vs insect-vectored curl on ${crop} with KVK before using CIBRC controls.`]
      },
      MILD_VISUAL_STRESS: {
        title: (crop, match) => `Mild Visual Stress on ${crop}${match ? ` (Watch for ${match})` : ""}`,
        causes: (crop, match) => [`Early mild discoloration or moisture/nutrient stress on ${crop}.`, match ? `Keep early watch for common ${crop} stress: ${match}.` : "Inspect undersides cleanly for tiny mites or thrips."],
        treatment: ["Monitor affected leaves for 48 hours and check topsoil moisture 5 cm deep.", "Check leaf undersides for small aphids, thrips, or spider mites."],
        prevention: ["Avoid erratic irrigation swings and follow balanced Soil Health Card nutrition."],
        organic: ["Light morning neem oil spray only if tiny sucking pests appear cleanly."],
        chemical: ["No chemical spray needed at mild stress stage."]
      }
    }
  },
  hi: {
    prefixNote: "यह फोटो से मिला अनुमान है, पक्की बीमारी की पहचान नहीं। लक्षण फैल रहे हों तो इलाज से पहले स्थानीय कृषि विशेषज्ञ से पूछें।",
    safety: "दवा की मात्रा का अंदाज़ा कभी न लगाएं। अपनी फसल के लिए CIBRC मंजूरी, लेबल पर सही घोल, कटाई पूर्व प्रतीक्षा अवधि (PHI) तथा दस्ताने व मास्क का ध्यान रखें।",
    expert: "यदि 48 घंटों में धब्बे तेजी से बढ़ें, तने के पास सड़न दिखे, पौधा अचानक मुरझाए या छिड़काव करना हो, तो तुरंत अपने कृषि विज्ञान केंद्र (KVK) से संपर्क करें।",
    sourceCv: "फोटो में दिखने वाले लक्षणों का अनुमान",
    sourceIcar: "उपयोगी खेती गाइड",
    sym: {
      inspected: (part, cov, sharp) => `जांचा गया भाग: ${part} (फोटो में पौधे का हिस्सा ${cov}%; स्पष्टता अंक ${sharp})।`,
      healthyGreen: (pct) => `स्वस्थ हरा भाग: ${pct}%।`,
      chlorosis: (pct) => `पीलापन (क्लोरोसिस): पौधे के ${pct}% हिस्से पर दिखाई दिया।`,
      necrosis: (pct, spots, large) => `भूरे/काले धब्बे व झुलसा क्षेत्र: ${pct}% (${spots} धब्बे${large > 0 ? `, ${large} बड़ा धब्बा क्षेत्र` : ""})।`,
      powdery: (pct) => `सफेद/धूसर चूर्ण जैसी परत: ${pct}% हिस्से पर।`,
      rust: (pct) => `नारंगी/जंग जैसा रतुआ रंग: ${pct}% हिस्से पर।`,
      sooty: (pct) => `गहरे काले धब्बे/फफूंद: ${pct}% हिस्से पर।`,
      stipple: (count) => `छोटे बिंदु (${count}) मिले — माइट्स, थ्रिप्स या सफेद मक्खी के लिए पत्ती के नीचे जांचें।`
    },
    patterns: {
      UNCLEAR_PHOTO: {
        title: (crop) => `${crop} की अधिक साफ़ नज़दीकी फोटो आवश्यक है`,
        causes: ["फोटो धुंधली है, रोशनी कम है या पत्ती बहुत दूर होने से स्पष्ट विश्लेषण नहीं हो सका।"],
        treatment: ["सुबह की प्राकृतिक रोशनी में एक प्रभावित पत्ती से 15–25 सेमी दूर से फोटो लें।", "फोटो लेने से पहले मोबाइल स्क्रीन पर पत्ती को टच कर फोकस करें।"],
        prevention: ["पत्ती की ऊपरी और निचली दोनों सतहों की साफ जांच करें।"],
        organic: ["स्पष्ट फोटो या प्रत्यक्ष जांच के बिना किसी स्प्रे का उपयोग न करें।"],
        chemical: ["अस्पष्ट फोटो पर कभी भी रासायनिक दवा न छिड़कें।"]
      },
      APPEARS_HEALTHY: {
        title: (crop) => `${crop} का पौधा मुख्यतः स्वस्थ दिखाई दे रहा है`,
        causes: (crop, part) => [`${crop} के ${part} में अच्छा हरापन है और गंभीर झुलसा, रतुआ या पीलापन नहीं मिला।`],
        treatment: (crop) => [`अभी किसी दवा के छिड़काव की आवश्यकता नहीं है; ${crop} की हर 3–4 दिन में सुबह निगरानी करते रहें।`, "कैलेंडर के बजाय मिट्टी की नमी देखकर ही सिंचाई करें।"],
        prevention: ["गीली मिट्टी को छूती सूखी निचली पत्तियां हटा दें।", "सॉयल हेल्थ कार्ड के अनुसार संतुलित खाद दें; अनावश्यक यूरिया से बचें।"],
        organic: ["ट्राइकोडर्मा युक्त सड़ी गोबर खाद या वर्मीकम्पोस्ट जड़ क्षेत्र में प्रयोग करें।"],
        chemical: ["स्वस्थ फसल पर किसी रासायनिक स्प्रे की जरूरत नहीं है।"]
      },
      PALE_POWDERY_SURFACE: {
        title: (crop, match) => `${crop} में संभावित ${match || "चूर्णिल आसिता (पाउडरी मिल्ड्यू)"} का संकेत`,
        causes: (crop, match) => [`${crop} पर ${match || "चूर्णिल आसिता फफूंद"} के कारण सफेद पाउडर जैसी परत बन रही है।`, "दिन में गर्मी और रात में नमी या घनी छाया से हवा का प्रवाह रुकना।"],
        treatment: ["धूप और हवा आने के लिए सघन अंदरूनी टहनियां/पत्तियां हल्की छांट दें।", "दोपहर बाद या शाम को पत्तियों को गीला न करें।", "सुबह शांत मौसम में नीम का तेल (अज़ादिरेक्टिन) हल्का स्प्रे करें।"],
        prevention: ["कतारों की दूरी सही रखें और यूरिया संतुलित दें।", "खेत की मेड़ों से खरपतवार साफ रखें।"],
        organic: ["सुबह के समय नीम तेल या NSKE 5% का छिड़काव।", "KVK सलाह अनुसार जैविक फफूंदनाशी का उपयोग।"],
        chemical: (crop) => [`${crop} के लिए CIBRC द्वारा अनुमोदित घुलनशील सल्फर या फफूंदनाशी की पुष्टि स्थानीय KVK से करें और लेबल मात्रा व PHI का पालन करें।`]
      },
      RUST_LIKE_DISCOLORATION: {
        title: (crop, match) => `${crop} में संभावित ${match || "रतुआ (रस्ट) या पत्ती धब्बा"} का संकेत`,
        causes: (crop, match) => [`${crop} पर ${match || "रतुआ फफूंद"} के नारंगी/भूरे दानों जैसे लक्षण दिख रहे हैं।`, "सुबह की ओस और हवा से फैलने वाले फफूंद बीजाणु।"],
        treatment: (crop) => [`नारंगी धब्बे पर हल्की उंगली रगड़ें — यदि नारंगी पाउडर उंगली पर लगे, तो यह ${crop} में रतुआ है।`, "तेजी से फैलने पर तुरंत KVK अधिकारी को दिखाएं और अतिरिक्त यूरिया रोकें।"],
        prevention: ["अगले मौसम में विश्वविद्यालय/ICAR की रतुआ-प्रतिरोधी किस्में लगाएं।", "मेड़ों के पास के खरपतवार हटा दें।"],
        organic: ["शुरुआती संक्रमित पत्तियां सावधानी से हटाकर नष्ट करें।"],
        chemical: (crop) => [`${crop} में रतुआ की पुष्टि KVK से कर के ही CIBRC अनुमोदित उचित फफूंदनाशी का उपयोग करें।`]
      },
      NECROTIC_SPOTS_OR_BLIGHT: {
        title: (crop, match) => `${crop} में संभावित ${match || "पत्ती धब्बा / झुलसा (ब्लाइट)"} का संकेत`,
        causes: (crop, match) => [`${crop} पर ${match || "फफूंद या जीवाणु जनित धब्बा/झुलसा"} के कारण भूरे या गहरे धब्बे उभर रहे हैं।`, "शाम की सिंचाई या बारिश की छींटों से निचली पत्तियों से संक्रमण ऊपर फैलना।", "यदि टहनियां मुरझाएं या फलों में छेद दिखें तो छेदक कीट की भी जांच करें।"],
        treatment: ["खराब हो चुकी निचली पत्तियों को तोड़कर खेत से दूर नष्ट करें (खेत में न छोड़ें)।", "शाम के बजाय केवल सुबह जड़ों के पास सिंचाई करें।", "दवा से पहले आसपास के 10 पौधों के ऊपर-नीचे की पत्तियां जरूर जांचें।"],
        prevention: ["जल निकासी अच्छी रखें और पौधों के बीच पर्याप्त दूरी बनाए रखें।", "बीजाई से पहले प्रमाणित बीज व ट्राइकोडर्मा उपचार अपनाएं।"],
        organic: ["संक्रमित निचली पत्तियां तुरंत हटाएं।", "KVK सलाह अनुसार ट्राइकोडर्मा विरिडी, स्यूडोमोनास या नीम तेल का प्रयोग।"],
        chemical: (crop) => [`यदि ${crop} की ऊपरी नई पत्तियों पर धब्बे तेजी से बढ़ें, तो फफूंद व जीवाणु रोग में अंतर जानने हेतु KVK से मिलें और CIBRC लेबल अनुसार सुरक्षित दवा चुनें।`]
      },
      CHLOROSIS_YELLOWING: {
        title: (crop, match) => `${crop} में पीलापन (नाइट्रोजन/सूक्ष्म पोषक कमी) या ${match || "पत्ती मरोड़"} का संकेत`,
        causes: (crop, match) => [`नीचे की पुरानी पत्तियों का पीला होना ${crop} में नाइट्रोजन कमी या जड़ों में पानी भरने से होता है।`, "नसों के बीच पीलापन मैग्नीशियम, आयरन या जिंक की कमी दर्शाता है।", `यदि ऊपर की नई कोपलें मुड़कर पीली पड़ रही हैं, तो सफेद मक्खी/थ्रिप्स से फैलने वाले ${match || "पत्ती मरोड़ वायरस"} की जांच करें।`],
        treatment: ["सबसे पहले खेत की जल निकासी सुधारें ताकि जड़ों को हवा मिले।", "पीले व नीले चिपचिपे जाल (स्टिकी ट्रैप) लगाएं और पत्तियों के नीचे सफेद मक्खी या थ्रिप्स देखें।", "ज्यादा सिकुड़े वायरस वाले पौधे सावधानी से उखाड़कर नष्ट करें।"],
        prevention: ["सॉयल हेल्थ कार्ड के अनुसार संतुलित NPK व सूक्ष्म पोषक तत्व दें।"],
        organic: ["वर्मीकम्पोस्ट या गोबर खाद के साथ सूक्ष्म पोषक प्रबंधन।", "रस चूसक कीट दिखने पर सुबह NSKE 5% या नीम तेल का छिड़काव।"],
        chemical: (crop) => [`बिना कारण फफूंदनाशी न डालें — ${crop} में पोषक कमी या कीट-जनित रोग की पहचान KVK से कर के ही CIBRC उपाय अपनाएं।`]
      },
      MILD_VISUAL_STRESS: {
        title: (crop, match) => `${crop} में हल्के शुरुआती तनाव के संकेत${match ? ` (${match} पर नज़र रखें)` : ""}`,
        causes: (crop, match) => [`${crop} में हल्का रंग बदलाव, नमी असंतुलन या शुरुआती कीट दबाव हो सकता है।`, match ? `${crop} में मुख्यतः ${match} पर नियमित नज़र रखें।` : "पत्ती के नीचे छोटे कीटों की जांच करें।"],
        treatment: ["48 घंटे तक लक्षणों पर नज़र रखें और मिट्टी में 5 सेमी गहराई की नमी जांचें।", "पत्तियों के नीचे माहू, थ्रिप्स या लाल मकड़ी देखें।"],
        prevention: ["सिंचाई का अंतराल नियमित रखें और संतुलित उर्वरक दें।"],
        organic: ["केवल छोटे रस चूसक कीट दिखने पर हल्का नीम तेल स्प्रे करें।"],
        chemical: ["हल्के तनाव स्तर पर रासायनिक छिड़काव की आवश्यकता नहीं है।"]
      }
    }
  },
  gu: {
    prefixNote: "આ ફોટા પરથી મળેલો અંદાજ છે, પાકું નિદાન નથી. લક્ષણો ફેલાય તો સારવાર પહેલાં સ્થાનિક કૃષિ નિષ્ણાતને પૂછો.",
    safety: "દવાની માત્રા અંદાજથી ન નાખો. તમારા પાક માટે CIBRC મંજૂરી, લેબલ પ્રમાણે માપ, મોજા-માસ્ક અને લણણી પહેલાં રાહ જોવાનો સમય (PHI) જાળવો.",
    expert: "જો 48 કલાકમાં ડાઘ ઝડપથી વધે, મૂળ/થડ સડે, છોડ અચાનક કરમાય કે છંટકાવ જરૂરી હોય, તો નજીકના કૃષિ વિજ્ઞાન કેન્દ્ર (KVK) નો સંપર્ક કરો.",
    sourceCv: "ફોટામાં દેખાતા લક્ષણોનો અંદાજ",
    sourceIcar: "ઉપયોગી માર્ગદર્શન",
    sym: {
      inspected: (part, cov, sharp) => `તપાસેલો ભાગ: ${part} (ફોટામાં છોડનો વિસ્તાર ${cov}%; સ્પષ્ટતા સ્કોર ${sharp}).`,
      healthyGreen: (pct) => `સ્વસ્થ લીલો ભાગ: ${pct}%.`,
      chlorosis: (pct) => `પાન પીળા પડવું (ક્લોરોસિસ): છોડના ${pct}% વિસ્તારમાં જોવા મળ્યું.`,
      necrosis: (pct, spots, large) => `ભૂરા/કાળા ડાઘ અને સુકારો: ${pct}% (${spots} ડાઘ વિસ્તાર${large > 0 ? `, ${large} મોટો ડાઘ` : ""}).`,
      powdery: (pct) => `સફેદ પાવડર જેવો ભૂકી છારો: ${pct}% ભાગમાં.`,
      rust: (pct) => `નારાંગી/ગેરુ રંગના ટપકાં: ${pct}% ભાગમાં.`,
      sooty: (pct) => `ઘેરા કાળા ડાઘ/ફૂગ: ${pct}% ભાગમાં.`,
      stipple: (count) => `ઝીણા ટપકાં (${count}) મળ્યા — થ્રિપ્સ, કથીરી કે સફેદ માખી માટે પાનની નીચે તપાસો.`
    },
    patterns: {
      UNCLEAR_PHOTO: {
        title: (crop) => `${crop} નો વધુ સ્પષ્ટ નજીકનો ફોટો જરૂરી છે`,
        causes: ["ફોટો ઝાંખો છે, અંધારું છે અથવા ફોટામાં છોડ બહુ દૂર છે."],
        treatment: ["સવારના કુદરતી પ્રકાશમાં એક અસરગ્રસ્ત પાનથી 15–25 સેમી દૂરથી સ્પષ્ટ ફોટો લો.", "ફોટો પાડતા પહેલાં સ્ક્રીન પર પાન પર ટચ કરીને ફોકસ કરો."],
        prevention: ["પાનની ઉપરની અને નીચેની બંને બાજુ ધ્યાનથી તપાસો."],
        organic: ["સ્પષ્ટ ફોટો લીધા વગર કોઈપણ દવા ન છાંટો."],
        chemical: ["અસ્પષ્ટ ફોટા પરથી ક્યારેય રાસાયણિક છંટકાવ ન કરો."]
      },
      APPEARS_HEALTHY: {
        title: (crop) => `${crop} નો છોડ મોટે ભાગે સ્વસ્થ જણાય છે`,
        causes: (crop, part) => [`${crop} ના ${part} માં તંદુરસ્ત લીલાશ છે અને મોટા રોગના લક્ષણો નથી.`],
        treatment: (crop) => [`અત્યારે કોઈ દવાના છંટકાવની જરૂર નથી; ${crop} માં દર 3–4 દિવસે સવારે નિરીક્ષણ કરતા રહો.`, "જમીનનો ભેજ જોઈને જ પિયત આપો."],
        prevention: ["ભીની જમીનને અડતા નીચેના સુકાયેલા પાન દૂર કરો.", "સોઇલ હેલ્થ કાર્ડ મુજબ ખાતર આપો; વધારાના યુરિયાથી બચો."],
        organic: ["મૂળ વિસ્તારમાં ટ્રાઇકોડર્મા સમૃદ્ધ છાણિયું ખાતર કે અળસિયાનું ખાતર વાપરો."],
        chemical: ["સ્વસ્થ પાક પર રાસાયણિક દવાની જરૂર નથી."]
      },
      PALE_POWDERY_SURFACE: {
        title: (crop, match) => `${crop} માં સંભવિત ${match || "ભૂકી છારો (પાવડરી મિલ્ડ્યુ)"} નો સંકેત`,
        causes: (crop, match) => [`${crop} પર ${match || "ભૂકી છારાની ફૂગ"} ના કારણે સફેદ લોટ જેવો છારો દેખાય છે.`, "દિવસે ગરમી અને રાત્રે ભેજ કે ગીચ છોડમાં હવાની અવરજવર ઓછી હોવી."],
        treatment: ["સૂર્યપ્રકાશ અને હવા માટે અંદરની ગીચ ડાળીઓ/પાન હળવા હાથે કાપો.", "સાંજના સમયે પાન ભીના થાય તે રીતે પિયત ન આપો.", "સવારના શાંત સમયે લીમડાનું તેલ છાંટો."],
        prevention: ["છોડ વચ્ચે યોગ્ય અંતર રાખો અને યુરિયાનું પ્રમાણ મર્યાદિત રાખો.", "શેઢા પરથી નીંદણ સાફ રાખો."],
        organic: ["સવારના સમયે લીમડાનું તેલ અથવા NSKE 5% નો છંટકાવ.", "KVK સલાહ મુજબ જૈવિક નિયંત્રણ."],
        chemical: (crop) => [`${crop} માટે CIBRC માન્ય સલ્ફર કે ફૂગનાશકની પુષ્ટિ KVK પાસેથી કરાવી લેબલ મુજબ વાપરો.`]
      },
      RUST_LIKE_DISCOLORATION: {
        title: (crop, match) => `${crop} માં સંભવિત ${match || "ગેરુ (રસ્ટ)"} નો સંકેત`,
        causes: (crop, match) => [`${crop} પર ${match || "ગેરુની ફૂગ"} ના નારાંગી ટપકાં દેખાય છે.`, "સવારનો ઝાકળ અને હવા દ્વારા ફેલાતા ફૂગના બીજકણો."],
        treatment: (crop) => [`ટપકાં પર આંગળી ફેરવો — નારાંગી રજ લાગે તો તે ${crop} માં ગેરુ છે.`, "વધારે ફેલાવો જણાય તો તરત KVK નો સંપર્ક કરો અને યુરિયા બંધ કરો."],
        prevention: ["આગળની સિઝનમાં ગેરુ-પ્રતિરોધક જાતો પસંદ કરો.", "ખેતરની આસપાસના નીંદણ દૂર કરો."],
        organic: ["શરૂઆતી અસરગ્રસ્ત પાન સાવચેતીથી કાપી નાશ કરો."],
        chemical: (crop) => [`${crop} માં ગેરુની પુષ્ટિ KVK પાસેથી કર્યા પછી જ CIBRC માન્ય દવા વાપરો.`]
      },
      NECROTIC_SPOTS_OR_BLIGHT: {
        title: (crop, match) => `${crop} માં સંભવિત ${match || "પાનના ટપકાં / સુકારો (બ્લાઇટ)"} નો સંકેત`,
        causes: (crop, match) => [`${crop} માં ${match || "ફૂગ કે જીવાણુના ટપકાં"} ના કારણે ભૂરા-કાળા ડાઘ પડ્યા છે.`, "વરસાદના છાંટા કે સાંજના પિયતથી નીચેના પાનથી રોગ ઉપર ફેલાય છે.", "જો ડૂંખ ચીમળાય કે ફળમાં કાણાં દેખાય તો કોરી ખાનાર ઈયળ પણ તપાસો."],
        treatment: ["વધુ બગડેલા નીચેના પાન તોડી ખેતર બહાર દૂર નાશ કરો.", "માત્ર સવારના સમયે મૂળ પાસે પિયત આપો.", "આસપાસના 10 છોડના પાનની બંને બાજુ તપાસો."],
        prevention: ["પાણીનો નિકાલ વ્યવસ્થિત રાખો અને પ્રમાણિત બીજ-પટ (ટ્રાઇકોડર્મા) વાપરો."],
        organic: ["રોગગ્રસ્ત નીચેના પાન તરત દૂર કરો.", "KVK મુજબ ટ્રાઇકોડર્મા, સ્યુડોમોનાસ કે લીમડાનું તેલ વાપરો."],
        chemical: (crop) => [`${crop} ના ઉપરના નવા પાનમાં રોગ વધે તો KVK દ્વારા ફૂગ કે જીવાણુ નિદાન કરાવી CIBRC માન્ય ઉપાય કરો.`]
      },
      CHLOROSIS_YELLOWING: {
        title: (crop, match) => `${crop} માં પાન પીળા પડવું (પોષક તત્વની ઉણપ) અથવા ${match || "કોકડામણ"} નો સંકેત`,
        causes: (crop, match) => [`નીચેના જૂના પાન પીળા પડવા ${crop} માં નાઇટ્રોજનની ઉણપ કે પાણી ભરાવાથી થાય છે.`, "નસો વચ્ચે પીળાશ મેગ્નેશિયમ કે આયર્ન/ઝીંકની ઉણપ બતાવે છે.", `જો ઉપરની નવી કૂંપળો વળીને પીળી પડતી હોય તો સફેદ માખી/થ્રિપ્સથી થતા ${match || "કોકડામણ વાયરસ"} ની તપાસ કરો.`],
        treatment: ["ખેતરમાંથી વધારાના પાણીનો નિકાલ તરત જ કરો.", "પીળા અને ભૂરા ચીકણા પિંજરા (સ્ટિકી ટ્રેપ) લગાવો અને પાનની નીચે જીવાત તપાસો.", "વધુ સંક્રમિત કોકડાયેલા છોડ સાવચેતીથી કાઢી નાખો."],
        prevention: ["સોઇલ હેલ્થ કાર્ડ મુજબ NPK અને સૂક્ષ્મ પોષક તત્વો આપો."],
        organic: ["વર્મીકમ્પોસ્ટ કે છાણિયું ખાતર વાપરો; ચૂસિયા જીવાત માટે NSKE 5% અથવા લીમડાનું તેલ છાંટો."],
        chemical: (crop) => [`કારણ વગર ફૂગનાશક ન છાંટો — ${crop} માં પોષક ઉણપ કે જીવાતની પુષ્ટિ KVK પાસેથી કરો.`]
      },
      MILD_VISUAL_STRESS: {
        title: (crop, match) => `${crop} માં હળવા પ્રારંભિક તણાવના સંકેત${match ? ` (${match} પર નજર રાખો)` : ""}`,
        causes: (crop, match) => [`${crop} માં હળવો રંગ ફેરફાર, ભેજની વધઘટ કે શરૂઆતી જીવાતની અસર હોઈ શકે.`, match ? `${crop} માં ખાસ કરીને ${match} માટે સતર્ક રહો.` : "પાનની નીચે નાની જીવાત તપાસો."],
        treatment: ["48 કલાક નિરીક્ષણ કરો અને જમીનમાં 5 સેમી ઊંડે ભેજ તપાસો.", "પાનની નીચે મોલો, થ્રિપ્સ કે લાલ કથીરી જુઓ."],
        prevention: ["નિયમિત પિયત અને સંતુલિત ખાતર જાળવો."],
        organic: ["માત્ર જીવાત દેખાય તો જ સવારે હળવું લીમડાનું તેલ છાંટો."],
        chemical: ["હળવા તણાવમાં રાસાયણિક દવાની જરૂર નથી."]
      }
    }
  }
};

export const ALL_PATHOLOGY_UI = { ...PATHOLOGY_UI, ...PATHOLOGY_UI_MORE };

export function getPathologyLocale(lang = "en") {
  return ALL_PATHOLOGY_UI[lang] || ALL_PATHOLOGY_UI.en;
}
