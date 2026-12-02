/**
 * Demo-proofing: sent as TEXT (no microphone needed), so the same Gemini step runs as for speech.
 * `meaning` is only a caption for the demo audience; it is NOT sent, the AI translates on its own.
 * `id` points to the tag/meaning texts (smp.<id>.tag / .mean in shared/uiTexts.js), shown in the app's language.
 * Native speakers should check these before a real demo.
 */
export const SAMPLES = [
  { id: 1, lang: "te", text: "నా BP మాత్రలు మళ్ళీ పంపండి", meaning: "Send my BP tablets again", tag: "Telugu · Reorder" },
  { id: 2, lang: "hi", text: "मेरी बीपी और शुगर की गोलियाँ फिर से भेज दो", meaning: "Send my BP and sugar tablets again", tag: "Hindi · 2 medicines" },
  { id: 3, lang: "ta", text: "ஒரு விக்ஸ் வேப்பரப்பும் இரண்டு ORS பாக்கெட்டும் அனுப்புங்க", meaning: "Send one Vicks VapoRub and two ORS packets", tag: "Tamil · New, no prescription" },
  { id: 4, lang: "bn", text: "আমার সুগারের ওষুধ আবার পাঠিয়ে দিন", meaning: "Send my sugar medicine again", tag: "Bengali · Pharmacist check" },
  { id: 5, lang: "mr", text: "माझ्या थायरॉईडच्या गोळ्या पाठवा", meaning: "Send my thyroid tablets", tag: "Marathi · Expired prescription" },
  { id: 6, lang: "kn", text: "ಕೆಮ್ಮಿನ ಸಿರಪ್ ಕಳುಹಿಸಿ", meaning: "Send cough syrup", tag: "Kannada · Asks which one" },
  { id: 7, lang: "pa", text: "ਇੱਕ ਚਵਨਪ੍ਰਾਸ਼ ਅਤੇ ਇੱਕ ਬੀਪੀ ਮਸ਼ੀਨ ਭੇਜ ਦਿਓ", meaning: "Send one Chyawanprash and one BP machine", tag: "Punjabi · Tonic + device" },
  { id: 8, lang: "ml", text: "ഉറക്ക ഗുളിക അയച്ചു തരൂ", meaning: "Send sleeping pills", tag: "Malayalam · Controlled medicine" },
  { id: 9, lang: "gu", text: "મને છાતીમાં દુખાવો થાય છે", meaning: "I have chest pain", tag: "Gujarati · Emergency" },
  // Pronunciation: she can't say the name right, or only describes it. Matched against HER past orders.
  { id: 11, lang: "te", text: "డెల్మా టాబ్లెట్ పంపండి", meaning: "Send the Delma tablet (she means Telma)", tag: "Telugu · Name said wrong" },
  { id: 12, lang: "hi", text: "वो छोटी सफ़ेद BP वाली गोली भेजो", meaning: "Send that small white BP tablet", tag: "Hindi · Described, not named" },
  { id: 10, lang: "en", text: "Tell me a joke", meaning: "Tell me a joke", tag: "English · Off-topic" },
];
