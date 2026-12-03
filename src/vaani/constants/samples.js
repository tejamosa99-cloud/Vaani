/**
 * Demo-proofing: "Try a sample" requests, sent as TEXT (no microphone needed), so the same Gemini step runs as for speech.
 * She can read only her own language, so every card is shown in the app's language:
 *  - `native`: hand-written lines (Telugu, Hindi and Tamil for every sample, plus one line each in a few more languages);
 *  - otherwise the English line `smp.<id>.say` (shared/uiTexts.js), translated like the rest of the app;
 *  - a sample not yet in her language is left out, never shown in English.
 * `smp.<id>.label` names what the sample shows (also translated). Native speakers should check these before a real demo.
 */
export const SAMPLES = [
  { id: 1, native: {
    te: "నా BP మాత్రలు మళ్ళీ పంపండి",
    hi: "मेरी बीपी की गोलियाँ फिर से भेज दो",
    ta: "என் BP மாத்திரைகளை மறுபடியும் அனுப்புங்க",
  } },
  { id: 2, native: {
    te: "నా BP, షుగర్ మాత్రలు మళ్ళీ పంపండి",
    hi: "मेरी बीपी और शुगर की गोलियाँ फिर से भेज दो",
    ta: "என் BP, சுகர் மாத்திரைகளை மறுபடியும் அனுப்புங்க",
  } },
  { id: 3, native: {
    te: "ఒక విక్స్ వేపరబ్, రెండు ORS ప్యాకెట్లు పంపండి",
    hi: "एक विक्स वेपोरब और दो ORS के पैकेट भेज दो",
    ta: "ஒரு விக்ஸ் வேப்பரப்பும் இரண்டு ORS பாக்கெட்டும் அனுப்புங்க",
  } },
  { id: 4, native: {
    te: "నా షుగర్ మందు మళ్ళీ పంపండి",
    hi: "मेरी शुगर की दवा फिर से भेज दो",
    ta: "என் சுகர் மருந்தை மறுபடியும் அனுப்புங்க",
    bn: "আমার সুগারের ওষুধ আবার পাঠিয়ে দিন",
  } },
  { id: 5, native: {
    te: "నా థైరాయిడ్ మాత్రలు పంపండి",
    hi: "मेरी थायरॉइड की गोलियाँ भेज दो",
    ta: "என் தைராய்டு மாத்திரைகளை அனுப்புங்க",
    mr: "माझ्या थायरॉईडच्या गोळ्या पाठवा",
  } },
  { id: 6, native: {
    te: "దగ్గు సిరప్ పంపండి",
    hi: "खाँसी का सिरप भेज दो",
    ta: "இருமல் சிரப் அனுப்புங்க",
    kn: "ಕೆಮ್ಮಿನ ಸಿರಪ್ ಕಳುಹಿಸಿ",
  } },
  { id: 7, native: {
    te: "ఒక చ్యవన్‌ప్రాశ్, ఒక BP మెషిన్ పంపండి",
    hi: "एक च्यवनप्राश और एक बीपी मशीन भेज दो",
    ta: "ஒரு சியவன்பிராஷ், ஒரு BP மெஷின் அனுப்புங்க",
    pa: "ਇੱਕ ਚਵਨਪ੍ਰਾਸ਼ ਅਤੇ ਇੱਕ ਬੀਪੀ ਮਸ਼ੀਨ ਭੇਜ ਦਿਓ",
  } },
  { id: 8, native: {
    te: "నిద్ర మాత్రలు పంపండి",
    hi: "नींद की गोलियाँ भेज दो",
    ta: "தூக்க மாத்திரை அனுப்புங்க",
    ml: "ഉറക്ക ഗുളിക അയച്ചു തരൂ",
  } },
  { id: 9, native: {
    te: "నాకు ఛాతీలో నొప్పిగా ఉంది",
    hi: "मेरे सीने में दर्द हो रहा है",
    ta: "எனக்கு நெஞ்சு வலிக்குது",
    gu: "મને છાતીમાં દુખાવો થાય છે",
  } },
  // Pronunciation: she can't say the name right, or only describes it. Matched against HER past orders.
  { id: 11, native: {
    te: "డెల్మా టాబ్లెట్ పంపండి",
    hi: "डेल्मा की गोली भेज दो",
    ta: "டெல்மா மாத்திரை அனுப்புங்க",
  } },
  { id: 12, native: {
    te: "ఆ చిన్న తెల్ల BP మాత్ర పంపండి",
    hi: "वो छोटी सफ़ेद BP वाली गोली भेजो",
    ta: "அந்த சின்ன வெள்ளை BP மாத்திரையை அனுப்புங்க",
  } },
  { id: 10, native: {
    te: "నాకు ఒక జోక్ చెప్పు",
    hi: "मुझे एक चुटकुला सुनाओ",
    ta: "எனக்கு ஒரு ஜோக் சொல்லுங்க",
  } },
];

/**
 * What the card shows and sends, in `lang`: hand-written if we have it, else the translated line.
 * `tr` gives null for a text not translated yet: that card is not shown (she could not read it).
 */
export const sampleText = (s, lang, tr) => s.native[lang] ?? tr(`smp.${s.id}.say`, lang);
