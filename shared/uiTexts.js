/**
 * Every label of the customer app (home page + ordering sheet), so the WHOLE app follows the language she
 * picks in the header. English is the master copy. Hindi home labels below were hand-written earlier; every
 * other language (and the remaining Hindi/Telugu labels) is translated once by Gemini, saved in
 * server/data/translations/<lang>.json, and reviewable there. The pharmacist desk stays in English.
 * Keys: max 40 characters. {placeholders} are filled in by code.
 */
/**
 * FIRST LAUNCH (language screen, login, restart demo): every language side by side, so the Telugu and Hindi
 * can be reviewed and edited here. Short, simple words for older users. Merged into UI / UI_TE / UI_HI below
 * and into REVIEWED (shared/texts.js) for the other languages.
 *
 * The language screen's title and Continue button are written here in ALL 23 languages, so the very first
 * screen never waits for (or depends on) a Gemini translation. Only Telugu and Hindi have been checked by
 * us; the others still need a native speaker's check (marked "check"). A key with only en/te/hi is
 * machine-translated for the other languages, like every other label.
 */
export const FIRST_LAUNCH = {
  "first.title": {
    en: "Choose your language",
    te: "మీ భాష ఎంచుకోండి",
    hi: "अपनी भाषा चुनें",
    bn: "আপনার ভাষা বেছে নিন", // check
    mr: "तुमची भाषा निवडा", // check
    ta: "உங்கள் மொழியைத் தேர்ந்தெடுங்கள்", // check
    ur: "اپنی زبان چنیں", // check
    gu: "તમારી ભાષા પસંદ કરો", // check
    kn: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ", // check
    or: "ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ", // check
    ml: "നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കൂ", // check
    pa: "ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ", // check
    as: "আপোনাৰ ভাষা বাছনি কৰক", // check
    mai: "अपन भाषा चुनू", // check
    sat: "ᱟᱢᱟᱜ ᱯᱟᱹᱨᱥᱤ ᱵᱟᱪᱷᱟᱣ ᱢᱮ", // check
    ks: "پنٕنۍ زبان ژارِو", // check
    ne: "आफ्नो भाषा छान्नुहोस्", // check
    kok: "तुमची भास वेंचात", // check
    sd: "پنهنجي ٻولي چونڊيو", // check
    doi: "अपनी भाशा चुनो", // check
    mni: "ꯅꯍꯥꯛꯀꯤ ꯂꯣꯜ ꯈꯅꯕꯤꯌꯨ", // check
    brx: "नोंथांनि राव सायख", // check
    sa: "स्वभाषां चिनोतु", // check
  },
  "first.continue": {
    en: "Continue",
    te: "కొనసాగించండి",
    hi: "आगे बढ़ें",
    bn: "এগিয়ে যান", // check
    mr: "पुढे चला", // check
    ta: "தொடருங்கள்", // check
    ur: "آگے بڑھیں", // check
    gu: "આગળ વધો", // check
    kn: "ಮುಂದುವರಿಸಿ", // check
    or: "ଆଗକୁ ବଢ଼ନ୍ତୁ", // check
    ml: "തുടരുക", // check
    pa: "ਅੱਗੇ ਵਧੋ", // check
    as: "আগবাঢ়ক", // check
    mai: "आगाँ बढ़ू", // check
    sat: "ᱞᱟᱦᱟᱜ ᱢᱮ", // check
    ks: "برونٹھ کُن پَکِو", // check
    ne: "अगाडि बढ्नुहोस्", // check
    kok: "फुडें वचात", // check
    sd: "اڳتي وڌو", // check
    doi: "अग्गें बधो", // check
    mni: "ꯃꯈꯥ ꯆꯠꯊꯕꯤꯌꯨ", // check
    brx: "सिगाङाव थां", // check
    sa: "अग्रे गच्छतु", // check
  },
  "first.restart": { en: "Restart demo", te: "డెమో మళ్ళీ మొదలుపెట్టండి", hi: "डेमो फिर से शुरू करें" },
};
/** The first-launch texts written here for one language (keys without that language are left out). */
export const firstLaunchIn = (lang) =>
  Object.fromEntries(Object.entries(FIRST_LAUNCH).filter(([, t]) => t[lang]).map(([key, t]) => [key, t[lang]]));

export const UI = {
  ...firstLaunchIn("en"),

  // ---------- Header ----------
  "home.login": "Log in",
  "home.cart": "Cart",
  "home.easyMode": "Easy Mode",
  "home.textSmaller": "Smaller text",
  "home.textBigger": "Bigger text",
  "home.installTitle": "Put Aarogya on your home screen",
  "home.installSub": "Open it with one tap, like any other app.",
  "home.installBtn": "Add to home screen",
  "home.installIos": "Tap the Share button below, then “Add to Home Screen”.",
  "ui.hiName": "Hi, {name}",
  "ui.myAccount": "My account",
  "ui.noNameYet": "No name yet",
  "ui.logout": "Log out",
  "ui.language": "Language",
  "ui.chooseLanguage": "Choose your language",
  "ui.chooseLanguageSub": "The whole app will change to this language.",
  "ui.close": "Close",

  // ---------- Home: hero ----------
  "home.hello": "Namaste",
  "home.h1": "Order your medicines by speaking.",
  "home.sub": "Say it in your own language – Telugu, Hindi, Tamil and 7 more. Or show your prescription. You will see and hear the order before it is placed.",
  "home.step1": "Speak or upload",
  "home.step2": "Check",
  "home.step3": "Confirm",
  "home.tapToSpeak": "Tap to speak",
  "home.speakSub": "In your own language",
  "home.showStrip": "Show the strip",
  "home.showStripSub": "Can't say the name? Show the strip, box or prescription.",
  "home.photoPrivacy": "Your photo is only used to read the name. It is not saved.",
  "home.samplePhotos": "No camera? Try a sample photo:",
  "home.sp.telma": "Clear strip",
  "home.sp.glycomet": "Strength hidden",
  "home.sp.blurry": "Blurry photo",
  "home.sp.prescription": "Sample prescription",

  // ---------- Home: refill, regular medicines, samples ----------
  "home.refill": "Your {name} will run out in about {n} days. Send it again?",
  "home.refillToday": "Your {name} runs out today. Send it again?",
  "home.yesSend": "Yes, send",
  "home.notNow": "Not now",
  "home.preview": "Preview – coming in v2",
  "home.regularTitle": "Your regular medicines",
  "home.regularSub": "From your past orders · demo profile: {who}",
  "home.usually": "Usually {qty} {unit} · last ordered {date}",
  "home.daysLeft": "Tablets left for about {n} days",
  "home.dayLeft": "Tablets left for about 1 day",
  "home.runsOutToday": "Tablets run out today",
  "home.rxExpired": "Prescription expired",
  "home.rxVerified": "Verified till {date}",
  "home.rxTodo": "Pharmacist check needed",
  "home.orderAgain": "Order again",
  "home.checkup": "Book a health checkup",
  "home.comingV2": "Coming in v2",
  "home.samplesTitle": "Try a sample",
  "home.samplesSub": "No microphone needed. Each one is sent as text to Gemini, which works out the language and the medicines on its own.",
  "smp.1.tag": "Telugu · Reorder", "smp.1.mean": "Send my BP tablets again",
  "smp.2.tag": "Hindi · 2 medicines", "smp.2.mean": "Send my BP and sugar tablets again",
  "smp.3.tag": "Tamil · New, no prescription", "smp.3.mean": "Send one Vicks VapoRub and two ORS packets",
  "smp.4.tag": "Bengali · Pharmacist check", "smp.4.mean": "Send my sugar medicine again",
  "smp.5.tag": "Marathi · Expired prescription", "smp.5.mean": "Send my thyroid tablets",
  "smp.6.tag": "Kannada · Asks which one", "smp.6.mean": "Send cough syrup",
  "smp.7.tag": "Punjabi · Tonic + device", "smp.7.mean": "Send one Chyawanprash and one BP machine",
  "smp.8.tag": "Malayalam · Controlled medicine", "smp.8.mean": "Send sleeping pills",
  "smp.9.tag": "Gujarati · Emergency", "smp.9.mean": "I have chest pain",
  "smp.11.tag": "Telugu · Name said wrong", "smp.11.mean": "Send the Delma tablet (she means Telma)",
  "smp.12.tag": "Hindi · Described, not named", "smp.12.mean": "Send that small white BP tablet",
  "smp.10.tag": "English · Off-topic", "smp.10.mean": "Tell me a joke",

  // ---------- Home: shop and cart ----------
  "home.shop": "Shop",
  "home.searchPh": "Or type a medicine name here",
  "home.searchMic": "Speak instead",
  "home.byNeed": "Shop by health need",
  "home.everything": "Everything",
  "home.common": "Common medicines",
  "home.noResults": "No medicines found. Try the yellow button and say the name, or upload your prescription.",
  "home.loadError": "Sorry, we could not load medicines right now.",
  "home.showMore": "Show more ({n} left)",
  "home.needsRx": "Needs prescription",
  "home.youSave": "You save {amt}",
  "home.addToCart": "Add to cart",
  "home.inCart": "in cart",
  "home.speak": "Speak",
  "home.showStripShort": "Show strip",
  "home.items": "{n} items",
  "home.item": "1 item",
  "home.seeCart": "See cart",
  "ui.myCart": "My cart",
  "ui.cartEmpty": "Your cart is empty.",
  "ui.each": "{price} each",
  "ui.totalToPay": "Total to pay",
  "cat.Blood Pressure": "BP (blood pressure)",
  "cat.Diabetes": "Sugar (diabetes)",
  "cat.Thyroid": "Thyroid",
  "cat.Fever": "Fever",
  "cat.Body Pain": "Body pain",
  "cat.Ear Care": "Ear pain",
  "cat.Cold & Allergy": "Cold & sneezing",
  "cat.Acidity": "Acidity & gas",
  "cat.Hydration": "Weakness & ORS",
  "cat.Vitamins": "Vitamins & strength",
  "cat.Antibiotics": "Infection",
  "cat.Heart & Cholesterol": "Heart & cholesterol",
  "cat.Digestion": "Stomach & digestion",
  "cat.Ayurveda & Tonics": "Ayurveda & tonics",
  "cat.Skin Care": "Skin care",
  "cat.Eye Care": "Eye care",
  "cat.Women's Health": "Women's health",
  "cat.Child Care": "Child care",
  "cat.First Aid": "First aid",
  "cat.Health Devices": "BP & sugar machines",
  "cat.Sleep": "Sleep",

  // ---------- Log in ----------
  "ui.welcome": "Welcome!",
  "ui.mobileNumber": "Your mobile number",
  "ui.codeInfo": "We will send a 4-digit code to this number. No password needed.",
  "ui.sending": "Sending…",
  "ui.sendCode": "Send code",
  "ui.enterCode": "Enter the 4-digit code sent to {phone}",
  "ui.demoCode": "Demo mode (no SMS yet): your code is {code}",
  "ui.checking": "Checking…",
  "ui.changeNumber": "Change number",
  "ui.sendAgain": "Send code again",
  "ui.whatName": "What should we call you?",
  "ui.yourName": "Your name",
  "ui.save": "Save",
  "ui.skip": "Skip for now",

  // ---------- Ordering sheet ----------
  "ui.orderMedicines": "Order medicines",
  "ui.speakOrShow": "Speak, or show us your prescription",
  "ui.upTo20": "Up to 20 seconds",
  "ui.forExample": "You can say, for example:",
  "ui.exampleSay": "Send my BP tablets again",
  "ui.typeInstead": "I want to type instead",
  "ui.typeInsteadShort": "Type instead",
  "ui.send": "Send",
  "ui.speakNow": "Listening… speak now",
  "ui.finishedSpeaking": "I have finished speaking",
  "ui.listeningIn": "Listening in {lang}",
  "ui.wordsAppear": "Your words will appear here as you speak.",
  "ui.tryOnceMore": "Let’s try once more",
  "ui.voiceBusy": "Our voice service is busy. Tap the button and speak again – your phone will listen this time.",
  "ui.listening": "Listening…",
  "ui.fewSeconds": "This takes a few seconds.",
  "ui.oneMoment": "One moment…",
  "ui.ph.transcribing": "Listening and translating…",
  "ui.ph.understanding": "Understanding your request…",
  "ui.ph.reading": "Reading your prescription…",
  "ui.ph.sending": "Sending to the pharmacist…",
  "ui.ph.placing": "Placing your order…",
  "ui.ph.preparing": "Getting your photo ready…",
  "ui.ph.scanning": "Reading the name on your photo…",
  "ui.isThisCorrect": "Is this correct?",
  "ui.tryAgain": "Try again",
  "ui.takeNewPhoto": "Take a new photo",
  "ui.speakLanguage": "I will speak in: {lang}",
  "ui.change": "Change",
  "ui.anyLanguage": "Any language",
  "ui.callMe": "Call me instead",
  "ui.startAgain": "Start again",
  "ui.sayAgain": "Say it again",
  "ui.speakInstead": "Speak instead",
  "ui.showAiReasoning": "Show AI reasoning",
  "ui.typeAny": "Type your request in any language",
  "ui.stopSpeaking": "Stop, I am done speaking",
  "ui.speakAgain": "Speak again",
  "ui.yourPhoto": "Your photo",

  // What we understood
  "ui.whatWeUnderstood": "What we understood",
  "ui.youSaid": "You said",
  "ui.writtenOnRx": "Written on your prescription",
  "ui.writtenOn": "Written on your {kind}",
  "ui.inEnglish": "In English",
  "ui.kind.strip": "Written on your strip",
  "ui.kind.box": "Written on your box",
  "ui.kind.bottle": "Written on your bottle",
  "ui.kind.unclear": "Written on your photo",

  // Check step
  "ui.doctorsNote": "Doctor’s note: {note}",
  "ui.checkRight": "Please check this is the right medicine",
  "ui.perUnit": "{price} per {unit}",
  "ui.pharmacistCheck": "Pharmacist check",
  "ui.orderOnly": "Order only {names} for now",
  "ui.tickToContinue": "Tick a medicine to continue",
  "ui.checkedBy": "Checked by pharmacist {name}",

  // Confirm step
  "ui.seeAndHear": "See it and hear it before you order",
  "ui.total": "Total",
  "ui.arrives": "Arrives",
  "ui.payment": "Payment",
  "ui.payOnDelivery": "Pay on delivery (cash or UPI)",
  "ui.payOnlineSoon": "Pay online now – coming soon",
  "ui.youWillHear": "You will hear",
  "ui.replay": "Replay",
  "ui.reading": "Reading…",
  "ui.slow": "Slow",
  "ui.confirmOrder": "Confirm order · {total}",
  "ui.changeSomething": "Change something",
  "ui.noVoice": "This phone has no voice for this language, so it reads in English.",
  "ui.cannotRead": "This phone could not read it aloud. Please read the words above.",

  // Special screens
  "ui.orderJust": "Order just {names}",
  "ui.callDoctor": "Call doctor",
  "ui.connectingDoctor": "Connecting you to a doctor… (demo)",
  "ui.emergency": "Emergency: 112",
  "ui.expiredOn": "{name} – prescription expired on {date}",
  "ui.bookRenew": "Book a doctor call to renew",
  "ui.bookedRenew": "Doctor call booked for today, 6 pm. The doctor can renew your prescription. (demo)",
  "ui.onlyAfterCall": "{name} – can only be ordered after a pharmacist call",
  "ui.notInPast": "{name} – not in your past orders",
  "ui.askPharmacistCall": "Ask a pharmacist to call me",
  "ui.pharmacistIn10": "A pharmacist will call you in 10 minutes. (demo)",
  "ui.noMedsOnRx": "We could not find medicines on this prescription",
  "ui.hardToRead": "Hard to read: {list}",
  "ui.clearerPhoto": "Try a clearer photo",

  // Pharmacist (human in the loop)
  "ui.sentToPharmacist": "Sent to the pharmacist",
  "ui.openedRx": "{name} opened your prescription",
  "ui.waitingOpen": "Waiting for a pharmacist to open it",
  "ui.checkedApproved": "Checked and approved",
  "ui.checkingList": "Checking: {names}",
  "ui.usuallyUnder2": "usually under 2:00",
  "ui.cancel": "Cancel",
  "ui.demoDesk": "Demo: open the pharmacist’s screen in a new tab ↗",
  "ui.noteFromPharmacist": "Note from the pharmacist: “{note}”",
  "ui.continue": "Continue",
  "ui.sendClearer": "Send a clearer photo",
  "ui.askThePharmacist": "Ask the pharmacist to call me",

  // Order placed + family
  "ui.rxCheckedBy": "Prescription checked by pharmacist {names}",
  "ui.shipsAfterCheck": "It ships after a pharmacist checks your prescription",
  "ui.orderLine": "Order {id} · {total} · pay on delivery · arrives {day}",
  "ui.familyPhone": "{name}’s phone ({relation}, {city}) · simulated",
  "ui.familyMsg": "{callsHer} ordered {names} – {total} – arriving {day}",
  "ui.now": "now",
  "ui.viewList": "View list",
  "ui.done": "Done",
  "ui.orderElse": "Order something else",
  "ui.cgTitle": "{callsHer}’s medicines",
  "ui.cgView": "{name}’s view",
  "ui.cgJustPlaced": "Order just placed · {id}",
  "ui.cgTotal": "Total {total} · pay on delivery · arrives {day}",
  "ui.cgRegular": "Regular medicines",
  "ui.cgLast": "Last ordered {date} · usually {qty}",
  "ui.cgToday": "today ({date})",
  "ui.cgVerified": "Prescription verified till {date}",
  "ui.cgExpired": "Prescription expired on {date}",
  "ui.cgWaiting": "Waiting for a pharmacist check",
  "ui.cgNoRx": "No prescription on file",
  "ui.cgNotify": "Notify me for every order",
  "ui.cgNotifySub": "A message to {name} each time {callsHer} orders (simulated)",
  "ui.back": "Back",

  // "Show the strip"
  "ui.uploadRx": "Upload prescription",
  "ui.uploadRxSub": "Take a photo or choose a file",
  "ui.uploadRxLink": "Upload a prescription (photo or PDF)",
  "ui.showStripInstead": "Show the strip instead",
  "ui.showStripSub": "Strip, box, bottle or prescription",
  "ui.retake": "Retake",
  "ui.useThisPhoto": "Use this photo",
  "ui.nameEasyToSee": "Is the name easy to see?",
  "ui.problem.blurry": "The photo is blurry. Please try once more:",
  "ui.problem.glare": "There is a shine on the pack. Please try once more:",
  "ui.problem.cut_off": "Part of the name is cut off. Please try once more:",
  "ui.problem.too_dark": "The photo is too dark. Please try once more:",
  "ui.hardTwice": "The photo was hard to read twice. A pharmacist can find your medicine with you on the phone.",
  "ui.orderedBefore": "You have ordered this before",
  "ui.neitherCall": "Neither – call me",
  "ui.noVoiceRead": "Read aloud in English: this device has no voice for this language.",
  "ui.readNoMatch": "We read “{text}”, but it does not match a medicine we can safely send.",
  "ui.weHave": "We have:",
  "ui.weHaveOnly": "We have only {names} – a different strength. The pharmacist will confirm.",
  "ui.bookDoctor": "Book a doctor call",
  "ui.bookedCheck": "Doctor call booked for today, 6 pm. The doctor can check your prescription. (demo)",
  "ui.rx.noReg": "No doctor's registration number",
  "ui.rx.noDate": "No date we could read",
  "ui.rx.old": "Older than 6 months",
  "ui.showName": "Show the name to the camera",
  "ui.keepInBox": "Keep the name inside the box",
  "ui.openingCamera": "Opening the camera…",
  "ui.takePhoto": "Take photo",
  "ui.cameraTip": "Good light · hold it flat · name facing the camera",
  "ui.choosePhotoInstead": "Choose a photo instead",
  "ui.choosePhoto": "Choose a photo",
  "ui.cameraDenied": "The camera is not allowed",
  "ui.cameraDeniedSub": "Allow the camera for this site in your browser settings, or choose a photo instead.",
  "ui.cameraError": "We could not open the camera",
  "ui.cameraErrorSub": "Choose a photo of the strip, box or prescription instead.",

  // Problems (errors)
  "err.notUnderstood": "Sorry, we could not understand that",
  "err.notUnderstoodSub": "Please try once more, or type your request.",
  "err.notRead": "Sorry, we could not read that",
  "err.notReadSub": "Please take a clear photo in good light, with the whole page showing.",
  "err.tooMany": "Too many requests right now",
  "err.tooManySub": "Try a sample or type your request.",
  "err.noMic": "We cannot use your microphone",
  "err.noMicSub": "Please allow the microphone, or type your request instead.",
  "err.needNet": "Voice needs the internet",
  "err.needNetSub": "Please check your connection, or type your request.",
  "err.heardNothing": "We did not hear anything",
  "err.heardNothingSub": "Tap the yellow button, then say the medicine names, close to the phone.",
  "err.noWords": "We did not hear any words",
  "err.noWordsSub": "Please speak a little louder and closer to the phone.",
  "err.notClear": "We could not hear that clearly",
  "err.notClearSub": "Please type your request, or try a sample.",
  "err.noVoiceBrowser": "Voice does not work in this browser",
  "err.noVoiceBrowserSub": "Please open the app in Chrome, or type your request.",
  "err.notPhotoOrPdf": "This is not a photo or PDF",
  "err.notPhotoOrPdfSub": "Please choose a photo of your prescription, or a PDF file.",
  "err.tooLarge": "This file is too large",
  "err.tooLargeSub": "Please take a new photo of your prescription.",
  "err.noPharmacist": "We could not reach the pharmacist",
  "err.tryOrCall": "Please try again, or tap “Call me instead”.",
  "err.notPlaced": "The order could not be placed",
  "err.scanBusy": "Our photo reader is busy",
  "err.scanBusySub": "Please try again in a minute, or tap “Call me instead”.",
  "err.notPhoto": "This is not a photo",
  "err.notPhotoSub": "Please take a photo of the strip, box or prescription.",
  "err.photoOpen": "We could not open this photo",
  "err.photoOpenSub": "Please take the photo again.",
  "err.sampleOpen": "We could not open this sample",
  "err.sampleOpenSub": "Please try another one.",
};

/** Telugu labels written by hand (the machine translation got these wrong). */
export const UI_TE = {
  ...firstLaunchIn("te"),
  "ui.exampleSay": "నా BP మాత్రలు మళ్ళీ పంపండి",
  "home.showStrip": "స్ట్రిప్ చూపించండి",
  "ui.pharmacistCheck": "ఫార్మసిస్ట్ తనిఖీ",
  "home.installTitle": "ఆరోగ్యను మీ ఫోన్ హోమ్ స్క్రీన్‌పై పెట్టుకోండి",
  "home.installSub": "ఇతర యాప్‌ల లాగే ఒక్క టచ్‌తో తెరవండి.",
  "home.installBtn": "హోమ్ స్క్రీన్‌కు జోడించండి",
  "home.daysLeft": "మాత్రలు సుమారు {n} రోజులకు సరిపడా ఉన్నాయి",
  "home.dayLeft": "మాత్రలు సుమారు 1 రోజుకు సరిపడా ఉన్నాయి",
  "home.runsOutToday": "మాత్రలు ఈరోజే అయిపోతున్నాయి",
};

/** Hindi labels that were already hand-written for the home screen (Kamla ji). */
export const UI_HI = {
  ...firstLaunchIn("hi"),
  "home.installTitle": "आरोग्य को अपने फ़ोन की होम स्क्रीन पर रखिए",
  "home.installSub": "बाकी ऐप की तरह एक बार छूकर खोलिए।",
  "home.installBtn": "होम स्क्रीन पर जोड़ें",
  "home.login": "लॉग इन", "home.cart": "कार्ट", "home.easyMode": "आसान मोड", "home.textSmaller": "छोटे अक्षर", "home.textBigger": "बड़े अक्षर",
  "home.hello": "नमस्ते",
  "home.h1": "बोलकर अपनी दवाइयाँ मँगाइए।",
  "home.sub": "अपनी भाषा में बोलिए – हिंदी, तेलुगु, तमिल और 7 और भाषाएँ। या अपना पर्चा दिखाइए। ऑर्डर देने से पहले आप उसे देखेंगे और सुनेंगे।",
  "home.step1": "बोलें या पर्चा भेजें", "home.step2": "जाँचें", "home.step3": "पक्का करें",
  "home.tapToSpeak": "बोलने के लिए दबाएँ",
  "home.showStrip": "पत्ता दिखाएँ",
  "home.showStripSub": "नाम नहीं बोल पा रहे? दवा का पत्ता, डिब्बा या पर्चा दिखाइए।",
  "home.photoPrivacy": "आपकी फ़ोटो सिर्फ़ नाम पढ़ने के लिए है। इसे रखा नहीं जाता।",
  "home.samplePhotos": "कैमरा नहीं? नमूना फ़ोटो आज़माएँ:",
  "home.sp.telma": "साफ़ पत्ता", "home.sp.glycomet": "ताक़त छिपी", "home.sp.blurry": "धुंधली फ़ोटो", "home.sp.prescription": "नमूना पर्चा",
  "home.refill": "आपकी {name} लगभग {n} दिन में ख़त्म हो जाएगी। फिर से भेजें?",
  "home.refillToday": "आपकी {name} आज ख़त्म हो रही है। फिर से भेजें?",
  "home.yesSend": "हाँ, भेजें", "home.notNow": "अभी नहीं", "home.preview": "झलक – v2 में आ रहा है",
  "home.regularTitle": "आपकी रोज़ की दवाइयाँ",
  "home.regularSub": "आपके पिछले ऑर्डर से · डेमो प्रोफ़ाइल: {who}",
  "home.usually": "आम तौर पर {qty} {unit} · पिछला ऑर्डर {date}",
  "home.daysLeft": "लगभग {n} दिन की गोलियाँ बची हैं", "home.dayLeft": "लगभग 1 दिन की गोलियाँ बची हैं", "home.runsOutToday": "गोलियाँ आज ख़त्म हो रही हैं",
  "home.rxExpired": "पर्चे की तारीख़ निकल गई", "home.rxVerified": "{date} तक जाँचा हुआ", "home.rxTodo": "फ़ार्मासिस्ट की जाँच ज़रूरी",
  "home.orderAgain": "फिर से मँगाएँ", "home.checkup": "हेल्थ चेकअप बुक करें", "home.comingV2": "v2 में आ रहा है",
  "home.samplesTitle": "एक नमूना आज़माएँ",
  "home.samplesSub": "माइक की ज़रूरत नहीं। हर नमूना टेक्स्ट के रूप में Gemini को जाता है, जो भाषा और दवाइयाँ खुद पहचानता है।",
  "home.shop": "दुकान", "home.searchPh": "या यहाँ दवा का नाम लिखें", "home.searchMic": "बोलकर बताएँ",
  "home.byNeed": "ज़रूरत के हिसाब से दवाइयाँ", "home.everything": "सब कुछ", "home.common": "आम दवाइयाँ",
  "home.noResults": "कोई दवा नहीं मिली। पीला बटन दबाकर नाम बोलें, या अपना पर्चा भेजें।",
  "home.loadError": "माफ़ कीजिए, अभी दवाइयाँ नहीं दिख पा रहीं।",
  "home.showMore": "और देखें ({n} बाकी)", "home.needsRx": "पर्चा ज़रूरी", "home.youSave": "आपकी बचत {amt}",
  "home.addToCart": "कार्ट में डालें", "home.inCart": "कार्ट में", "home.speak": "बोलें", "home.showStripShort": "पत्ता दिखाएँ",
  "home.items": "{n} चीज़ें", "home.item": "1 चीज़", "home.seeCart": "कार्ट देखें",
  "cat.Blood Pressure": "बीपी (ब्लड प्रेशर)", "cat.Diabetes": "शुगर (डायबिटीज़)", "cat.Thyroid": "थायरॉइड", "cat.Fever": "बुखार",
  "cat.Body Pain": "बदन दर्द", "cat.Ear Care": "कान का दर्द", "cat.Cold & Allergy": "सर्दी-ज़ुकाम", "cat.Acidity": "एसिडिटी और गैस",
  "cat.Hydration": "कमज़ोरी और ORS", "cat.Vitamins": "विटामिन और ताक़त", "cat.Antibiotics": "संक्रमण (इन्फ़ेक्शन)",
  "cat.Heart & Cholesterol": "दिल और कोलेस्ट्रॉल", "cat.Digestion": "पेट और पाचन", "cat.Ayurveda & Tonics": "आयुर्वेद और टॉनिक",
  "cat.Skin Care": "त्वचा की देखभाल", "cat.Eye Care": "आँखों की देखभाल", "cat.Women's Health": "महिलाओं का स्वास्थ्य",
  "cat.Child Care": "बच्चों की देखभाल", "cat.First Aid": "प्राथमिक उपचार", "cat.Health Devices": "बीपी और शुगर मशीन", "cat.Sleep": "नींद",
};
