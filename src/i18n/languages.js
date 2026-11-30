export const SUPPORTED_LANGUAGES = [
  { code: "en", nativeName: "English", englishName: "English", bcp47: "en-IN", speechLang: "en-IN", shortCode: "EN" },
  { code: "hi", nativeName: "हिन्दी", englishName: "Hindi", bcp47: "hi-IN", speechLang: "hi-IN", shortCode: "हिं" },
  { code: "gu", nativeName: "ગુજરાતી", englishName: "Gujarati", bcp47: "gu-IN", speechLang: "gu-IN", shortCode: "ગુ" },
  { code: "kn", nativeName: "ಕನ್ನಡ", englishName: "Kannada", bcp47: "kn-IN", speechLang: "kn-IN", shortCode: "ಕ" },
  { code: "ta", nativeName: "தமிழ்", englishName: "Tamil", bcp47: "ta-IN", speechLang: "ta-IN", shortCode: "த" },
  { code: "te", nativeName: "తెలుగు", englishName: "Telugu", bcp47: "te-IN", speechLang: "te-IN", shortCode: "తె" },
  { code: "mr", nativeName: "मराठी", englishName: "Marathi", bcp47: "mr-IN", speechLang: "mr-IN", shortCode: "म" },
  { code: "bn", nativeName: "বাংলা", englishName: "Bengali", bcp47: "bn-IN", speechLang: "bn-IN", shortCode: "বা" },
  { code: "ml", nativeName: "മലയാളം", englishName: "Malayalam", bcp47: "ml-IN", speechLang: "ml-IN", shortCode: "മ" },
  { code: "pa", nativeName: "ਪੰਜਾਬੀ", englishName: "Punjabi", bcp47: "pa-IN", speechLang: "pa-IN", shortCode: "ਪੰ" }
];

export function getLanguageMeta(code) {
  return SUPPORTED_LANGUAGES.find((item) => item.code === code) || SUPPORTED_LANGUAGES[0];
}
