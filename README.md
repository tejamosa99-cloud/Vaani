# Aarogya — order your medicines by speaking

*Concept for Tata 1mg. All customer data in this repo is made up.*

Aarogya lets an older customer order medicines by **speaking in their own language**, any of India's **22 scheduled languages or English**, or by **uploading a prescription** photo or PDF.
**Gemini** listens, writes down what was said in that language's own script, translates it to English and picks the products from a catalog of **126 medicines, tonics, devices and first-aid items**. Code then checks the AI's answer against the customer's past orders and safety rules. The customer **sees and hears** the order (pack picture, tablets per strip, price, read aloud in their language) before anything is placed.

There is no mock or keyword mode: a `GEMINI_API_KEY` is required.

The demo customer is **Lakshmi garu**: 64, from Visakhapatnam, speaks Telugu. Her son Ravi lives in Hyderabad.
She takes Telma 40 (blood pressure), Glycomet 500 (sugar) and Dolo 650 (fever) regularly. Her Thyronorm (thyroid) prescription has expired.

## The flow

```
 1 Speak or upload          2 Check                         3 Confirm ("see it and hear it")
 ─────────────────          ───────                         ─────────────────────────────────
 🎙 any language     ─►  1. LISTEN  Gemini: audio → words in  ─►  pack picture, tablets per strip
    "இரண்டு டோலோ           their own script + language +        "used for" line in her language + English
     650 அனுப்புங்க"         English (sees NO customer data)     total, delivery day, pay on delivery
 💬 sample / typed  ─►  2. UNDERSTAND  Gemini: words →        read aloud in her language (Replay / Slow)
                           products from the 126-item catalog
 📄 prescription    ─►  read prescription (Gemini)
                        3. CHECK  guardrails (code, not AI)
                                                                │
                                                                ▼
                                         Order placed · "Prescription checked by pharmacist …"
                                         simulated message to Ravi: "Amma ordered Telma 40 …"
```

## Home screen extras

- **App language** (globe button in the header, next to Log in): all 22 scheduled languages + English, each shown in its own script. Picking one changes the **whole app**: home page, login, cart, and every screen of the ordering sheet (steps, check, confirm, read-aloud text, order placed, family message, camera screens, errors). One language on screen at a time; the English line under each text is gone. Saved on the device (`aarogya.appLanguage`, default English). It also becomes the language she is expected to speak (the sheet's "I will speak in" chip still lets her speak another one). The pharmacist desk stays in English.
  - Texts: `shared/uiTexts.js` (English master copy, ~300 labels) + `shared/texts.js`. Hand-written Telugu/Hindi win; everything else is translated once by Gemini and cached in `server/data/translations/<lang>.json`. `npm run translate` fills all languages ahead of time. **Machine translations need a native speaker's review**, e.g. Telugu "Pharmacist check" first came out as "మందుల బాబు" and was replaced by hand.
  - If the phone has no voice for her language, the Confirm screen still SHOWS the words in her language and says it will read them in English.
- **A– / A+** in the header: scales the whole page in 3 steps (1×, 1.15×, 1.3×), saved on the device.
- **Search** in the Shop filters products as you type (name, generic, category, aliases); its small mic opens the same speak flow.
- **Days of tablets left**: each regular medicine card shows "Tablets left for about N days" (red ≤ 3, amber ≤ 7, green after that); none for medicines taken only when needed.
- **Refill nudge**: computed from the last order date × pack size ÷ daily dose, e.g. "Your Telma 40 will run out in about 5 days. Send it again?". "Yes, send" goes straight to Confirm (or to Check if a pharmacist must look first); "Not now" hides it for the day.
- **Caregiver view**: "View list" on the son's (simulated) notification opens "Amma's medicines": the order just placed, her regular medicines with last ordered dates and prescription status, and "Notify me for every order" (on by default, saved on the device).
- **One demo customer**: **Lakshmi garu**, 64, Visakhapatnam (Telugu; son Ravi). All data is made up.
- The app name comes from `HOST_BRAND.name` in `src/host/config.js` everywhere (header, page titles, the family notification).

## Mobile app (install on a phone)

The same app installs on a phone like a normal app (a "PWA"; no app store and no extra library):

- **Android (Chrome):** the home page shows **"Put Aarogya on your home screen"** with an **Add to home screen** button. iPhone (Safari) shows how: Share → *Add to Home Screen*. After that, the Aarogya icon opens the app full screen, without the browser bar.
- Files: `public/manifest.webmanifest` (name, colours, icons), `public/icons/` (app icon), `public/sw.js` (service worker: the home screen opens even on a weak network; `/api` is never cached, so orders and prescriptions are always live), `src/host/components/InstallApp.jsx` (the install card).
- The service worker runs only in the built app (`npm run build`, then serve `dist/`), not in `npm run dev`.
- Installing needs **https** (or localhost). On the public link it works as is; on your own Wi-Fi the phone needs an https tunnel (see "Testing the camera on your phone").
- Phone layout: the header scrolls away (Speak / Show strip stay at the bottom), buttons fit a 360 px screen, and the iPhone notch and home bar are kept clear.

## "Show the strip" (camera)

For someone who can't pronounce a medicine's name: show the strip, box, bottle or prescription to the camera.

- **Entry points.**
  - The home screen's second big button (it replaced "Upload prescription"): **Show the strip**, "Can't say the name? Show the strip, box or prescription."
  - The bottom bar's camera pill and the "Show the strip" tile in the ordering sheet.
  - **Show the strip instead**, offered whenever the AI is unsure (the "which one?" question) and after a voice or typing error.
  - PDFs still go through the old prescription reader, via the "Upload a prescription (photo or PDF)" link in the sheet.
- **Camera.**
  - **Live camera inside the app** wherever the browser allows a camera (https, or localhost on a laptop). She sees a viewfinder (back camera on phones, the webcam on laptops) with "Keep the name inside the box" and one big **Take photo** button. The camera turns off as soon as the photo is taken.
  - **Otherwise** (plain http on a phone, an old browser, camera refused): `<input type="file" accept="image/*" capture="environment">`. Phones still open the back camera straight away; laptops get a file picker.
  - "Choose a photo instead" is always there too.
  - Code: `src/vaani/components/LiveCamera.jsx`, with no new library. The photo is shrunk in the browser (long side 1280 px, JPEG 0.8, about 40–300 KB) and shown first with **Use this photo** / **Retake**.
- **Privacy.** The server reads the photo in memory and drops it. It is never written to disk, logged or sent to the pharmacist desk. The line "Your photo is only used to read the name. It is not saved." appears under every camera button.
- **Gemini only reads** (`POST /api/scan`, structured JSON: kind, photo quality, the text on the pack, strength, salt, up to 2 candidate ids with a confidence, prescription checks). **Code decides** (`server/services/scan.service.js`):
  - Candidate ids must exist in the catalogue.
  - Her own past orders are matched first, then the catalogue. Names are compared after normalising, so "TELMA-40" = "Telma 40". Matching runs on the full name, then brand plus strength, then a near-miss spelling, then the generic name.
  - A medicine is offered only if the name on the pack supports it. Gemini's own suggestion alone is never enough: for a "DOLO 500" strip it suggested Calpol 500.
  - Matching on the generic name ("Telmisartan 40 mg" with no brand) points only to **her own** medicines. Another brand with the same salt would be a substitution.
  - A brand with no visible strength never counts as a clear match. The Glycomet sample shows this: Gemini said 95 % sure, and the code still asks "500 or 1000?".

  | What code finds | She sees |
  |---|---|
  | Photo not readable (blurry, glare, cut off, dark) | "We couldn't read this clearly", 3 picture tips, **Retake**. The 2nd unreadable photo gives "A pharmacist will call you to help". |
  | One match, confidence ≥ 0.85 | The Check screen with the card highlighted: "We read: TELMA 40 on your strip". |
  | Two matches, or 0.5–0.85 | "Which one is yours?" with two cards (drawn strip, name in her script and English, strength in large text), **This one** ×2 and **Neither – call me**. The question is read aloud. |
  | Same brand, but a strength we don't sell ("DOLO 500"; we sell Dolo 650) | "We don't have this strength", with our card and a caution. What she can do depends on a fixed risk rule in code (`strengthChangeRisk`), not the AI: |
  | – low risk: needs no prescription and isn't dose-sensitive (Dolo, Calpol, Shelcal…) | Caution "This is a different strength from your strip (500 mg)…", with **Order this strength** and **Ask a pharmacist to call me**. Ordering goes to Check, where the card says "Different strength from your strip (500 mg)", then Confirm. |
  | – high risk: any prescription medicine (the doctor set the dose), or BP, diabetes, thyroid, heart, antibiotics, child care, sleep | "The dose of this medicine is set by your doctor. A pharmacist must check before the strength is changed." There's no order button, only **Ask a pharmacist to call me**. |
  | < 0.5 or nothing | "We couldn't find this medicine": **Retake**, **Upload prescription**, **Call me instead**. |
  | A prescription | Cards marked "Read from your prescription – a pharmacist will check it before your order ships". Lines that couldn't be read clearly are greyed out. A missing registration number or date, or a date older than 6 months, shows "Your prescription may need a doctor's check" with **Book a doctor call**. |

- **What the order rules do with a match.**
  - A strip match runs through the same rules as a voice order: expired → renew screen, not her medicine and needs a prescription → upload screen, controlled → "a pharmacist will call you".
  - Controlled medicines are never added from a photo.
  - The AI never approves a prescription. An order from a prescription photo is accepted but **held**, and its success screen says **"Pharmacist check pending"**. Nothing ships until a pharmacist has checked it.
- **Demo without a camera.** "Try a sample photo" shows 4 drawings in `public/samples` (no real photos, no real people), sent through the same resize step and the same route:
  - clear TELMA 40 strip → one match
  - GLYCOMET with the strength torn off → "Which one is yours?"
  - blurry strip with glare → Retake
  - typed demo prescription (Dr. A. Rao, Reg. No. DEMO-0000, Lakshmi (demo), Telma 40 + Dolo 650, watermark "SAMPLE – NOT A REAL PRESCRIPTION") → cards with pharmacist check pending
- **Mock mode.** With `USE_MOCK_AI=true`, `/api/scan` answers the 4 samples with fixed results and makes no Gemini call. The same code checks still run.
- **Errors.** If Gemini fails or is rate-limited: "Our photo reader is busy", with **Try again** (same photo) and **Take a new photo**. "Call me instead" keeps working.
- "Show AI reasoning" shows the scan JSON and the code's decision.

## Human in the loop: the pharmacist check

On the **Check** step every medicine shows its prescription status:

| Status | What the customer sees |
|---|---|
| Verified | ✅ "ఈ ప్రిస్క్రిప్షన్ 31 మే 2027 వరకు వెరిఫై అయింది" / "Prescription verified till 31 May 2027 · checked by pharmacist Sunita R." |
| Not verified yet (or a new upload) | 🟨 "Not checked by a pharmacist yet". The main button becomes **"Get it checked by a pharmacist"** |
| Not a prescription medicine | "No prescription needed" |

```
 Customer's phone                                   Pharmacist desk (/pharmacist-desk.html)
 ────────────────                                   ──────────────────────────────────
 [Get it checked by a pharmacist] ──► queue (chime, oldest first)
 "Sent. Please wait."  0:04                        opens it ──► phone: "Sunita R. is checking"
                                                    sees: prescription (photo or the one on file),
                                                          what the AI understood, order history,
                                                          dose, "more than usual" flags
                                                    ticks 4 checks, sets "valid until"
 "Verified till 31 May 2027" ◄──────────────────── [Verify]   or   [Reject: reason + note]
 [Continue] → Confirm → order placed                 rejected → fixed message in her language,
                                                      "order just Telma 40", "send a clearer photo"
```

- The Check step always shows a **Pharmacist check** panel with a choice:
  - If something needs checking: **Get it checked by a pharmacist**, or **Order only the verified medicines for now**.
  - If everything is already verified: **Continue to confirm**, or **Ask a pharmacist to check again**.
  - If no prescription is needed: **Continue to confirm**.
- The phone polls every 1.5 s, so each pharmacist action shows up almost at once. The desk also polls every 1.5 s and chimes for new requests.
- `POST /api/orders` refuses any prescription medicine whose prescription is not **verified** and in date. The client cannot skip the pharmacist.
- Approving updates the prescription on file, so the next reorder shows "verified till …" straight away.
- An uploaded prescription photo stays in memory only until the pharmacist decides. Then it is deleted.
- Demo data: Telma 40 is already verified. Lakshmi's **new Glycomet prescription** (from her 28 Nov doctor visit) is **not verified yet**. Dolo 650 needs no prescription. Thyronorm's prescription has expired.
- The desk asks for a PIN (`PHARMACIST_PIN`, demo default `2468`). "Reset demo" on the desk puts the prescriptions back to how they started.

Special screens that interrupt the flow:

| Situation | What the customer sees |
|---|---|
| Red-flag symptom ("chest pain", "ఛాతీలో నొప్పి", "મને છાતીમાં દુખાવો") | Order stopped, call doctor / **112** |
| Prescription expired | "Book a doctor call to renew" |
| New or controlled medicine (e.g. sleeping tablets) | "A pharmacist will call you" |
| Off-topic ("tell me a joke") | A friendly "I can only help with medicines" |
| Unclear ("send my tablets") | **One** question with two big answer buttons |

"Call me instead" is on every screen. "Show AI reasoning" opens the model's raw answer next to what the code decided, which is useful in the interview.

## Pharmacist view (demo): `/pharmacist`

What the pharmacist sees and does when an order comes in, for showing how Aarogya could plug into Tata 1mg's pharmacy. Desktop layout, English only; the customer's messages are in her language. Open it from the **Pharmacist view** link in the customer app's footer (next to **Restart demo**). It is a front-end demo: the queue, saved prescriptions and activity log live in this browser's localStorage (`aarogya.pharmacistView.v1`). The live, PIN-protected desk for the customer's "Get it checked by a pharmacist" button is still at `/pharmacist-desk.html`.

- **Order queue**, two tabs: **New prescriptions – full check** and **Reorders – quick check**. Each card: patient, age, language, waiting time, status (Ready to confirm / Needs review / On hold – waiting for customer).
- **Full check** (first orders): the prescription on the left (for a non-English one, the AI's English translation beside it), what the AI read on the right as editable fields with its confidence (low ones highlighted, ticked or corrected before Approve), the customer's order against the prescription (medicines not on it are flagged). **Approve and save prescription** saves a record with a valid-until date (prescription date + longest duration); reorders are checked against it. **Put on hold** takes ONE reason from a fixed list.
- **Quick check** (reorders): her words (original + English), the medicine Aarogya matched, and 5 AI pre-checks (same medicine and strength, within the doctor's duration "Day 62 of 90", not too early, not controlled, she confirmed after seeing and hearing). All green: one **Confirm reorder** button. Anything red: no Confirm, only **Needs review** with the reason list, or **Send to full check** (always for new or controlled medicines).
- **What the customer sees** after every decision: the fixed message in her language (`pv.*` in `shared/uiTexts.js`, en/te/hi hand-written), one big next-step button, and ▶ Play (the app's read-aloud). The pharmacist never types a message to the customer.
- **Activity** on every order: who, when, what, why. The AI never approves anything; only the pharmacist's buttons change an order.
- **Live orders**: an order placed in the customer app in the same browser appears at the top of the right tab, tagged **New** (prescription medicines only; a prescription photo goes to the full check with what the AI read).
- **Demo controls**: **Demo: split view** shows the customer app (phone width) and the pharmacist view side by side, so a reorder goes from Lakshmi garu to the pharmacist's one-tap confirm live. **Reset demo** here, or **Restart demo** in the customer app, puts the queue back to the seeded state.

Seeded scenarios (made-up clinics, doctors and patients; registration numbers like `DEMO-12345`; every slip says "SAMPLE – NOT A REAL PRESCRIPTION"):

| | Scenario | Expected |
|---|---|---|
| A1 | Clear printed prescription, all high confidence | Approve |
| A2 | Blurry photo, dose not readable | Hold: Dose not readable ("Take photo again") |
| A3 | No registration number | Hold: Registration number missing ("Talk to a 1mg doctor") |
| A4 | Ordered a medicine that is not on the prescription | Flagged; hold: Medicine not on prescription |
| A5 | Handwritten Telugu prescription | English translation beside it; approve after checking the 2 unsure fields |
| B1 | Lakshmi garu, Telma 40, day 62 of 90 | All green, one-tap confirm |
| B2 | Prescription duration over | Red; "Please see your doctor" in Telugu + 1mg doctor |
| B3 | Asked for 80 mg, prescription says 40 mg | Red, needs review |
| B4 | Medicine not in her past orders | Send to full check |
| B5 | Last order 10 days ago, 30-day supply | Red, early refill |

Code: `pharmacist/index.html` + `src/pharmacist-view/` (scenarios.js = seeded data, logic.js = pre-checks and status, actions.js = the pharmacist's actions + activity log, store.js = shared demo store, live.js = orders from the customer app).

## Safety: the AI suggests, code decides

`server/ai/guardrails.js` re-checks every AI answer:

- Red-flag words are checked in the customer's own words **and** in the English translation. If one is found, the order stops, whatever the AI said.
- Her regular medicines (order history) can be ordered by what they are for ("BP tablets").
- A **new** medicine that needs **no prescription** (Vicks, ORS, Volini…) can be ordered by voice when she names it. It is marked "New for you".
- A **new prescription** medicine is never ordered by voice. It becomes "new medicine": upload the prescription, and a pharmacist checks it.
- Controlled medicines are never ordered by voice.
- Expired prescriptions block the order.
- Quantities are clamped to 1–5 strips. Low confidence turns into a clarifying question.
- `POST /api/orders` validates all of this again, so a tampered client can't skip it.
- Medicine "used for" texts are **fixed** in `server/data/catalog.json` (English, plus hand-written Telugu/Hindi). Other languages are translated **once**, cached in `server/data/translations/<lang>.json` for review, and never written by the AI during an order.
- **Silence never becomes an order.** In testing, the light Gemini model sometimes "heard" the customer's usual order in a near-silent recording. So: the phone measures loudness and does not send a recording with no speech; the server rejects audio with too little data to hold speech; and the listening step sees only the audio, never her past orders.
- Answer buttons for a vague request must be real catalog products, and never controlled medicines.
- The language must match the script of the words (`languageForScript` in `shared/languages.js`): Telugu words labelled "Urdu" are corrected to Telugu.

## Run it locally

```bash
cp .env.example .env     # add GEMINI_API_KEY (free-tier key from aistudio.google.com)
npm install
npm run dev              # app: http://localhost:5173   API: http://localhost:8788
npm run translate        # optional, once: translate the fixed app texts into all 21 other languages ahead of time
```

Without a key the server starts, but every AI step answers "The AI is not set up yet". `GET /api/health` shows `ai: "gemini"` or `"missing_key"`.

**Models.** `GEMINI_MODEL` is tried first, then `GEMINI_FALLBACK_MODELS` in order. A model that is overloaded (503) or too slow (`AI_TIMEOUT_MS`, 15 s) is skipped for 1 minute; one that is out of free quota (429) for 10 minutes. If every model is busy, the last one is retried twice (after 1 s and 2.5 s). The server log shows which model answered, and `[voice] heard te: "…"` for every voice request.

**Listening** has its own order (`GEMINI_LISTEN_MODELS`): gemini-3.8-flash, gemini-3.1-flash-lite, gemini-3.7-flash, then gemini-3.5-flash-lite as the last resort. 3.5-flash-lite sometimes mishears (in testing it wrote Telugu speech in another script and once heard "Telma 40" as "sugar medicine"), so it is used only when the others are out of quota or overloaded; its result still goes through Check and the see-and-hear Confirm. If no listening model answers, the customer is asked to try again. The app language is only a hint: speaking Tamil with the app in Telugu is detected as Tamil.

### What to try

0. **Pharmacist check (best demo, two windows side by side):**
   - Open http://localhost:5173 and http://localhost:5173/pharmacist-desk.html (PIN 2468).
   - In the app, tap the sample *"मेरी बीपी और शुगर की गोलियाँ फिर से भेज दो"*. Telma shows "verified till …" and Glycomet shows "not checked yet".
   - Tap **Get it checked by a pharmacist**.
   - On the desk, open the request (the phone now shows "Sunita R. is checking"), tick the checks, then **Verify**.
   - The phone shows "verified till 31 May 2027". Continue, then Confirm. Try **Reject** too.
1. **Try a sample** (no microphone needed): 12 sample cards, 10 languages. The 2 newest test pronunciation: *"డెల్మా టాబ్లెట్ పంపండి"* (Telugu, "Delma" for Telma) and *"वो छोटी सफ़ेद BP वाली गोली भेजो"* (Hindi, "the small white BP tablet"). Both match Telma 40 with the existing prompt, which was not changed. Each is sent as text to Gemini, which detects the language on its own:
   Telugu BP reorder · Hindi BP + sugar · Tamil Vicks + 2 ORS · Bengali sugar (pharmacist check) · Marathi thyroid (expired) ·
   Kannada cough syrup (asks which one) · Punjabi Chyawanprash + BP machine · Malayalam sleeping pills (controlled) ·
   Gujarati chest pain (emergency) · English joke (off-topic).
2. **Order again**: tap "Order again" on a card under "Your regular medicines".
3. **Speak** in any language: tap the marigold mic, say e.g. *"இரண்டு டோலோ 650 அனுப்புங்க"* or *"ਇੱਕ ਚਵਨਪ੍ਰਾਸ਼ ਭੇਜ ਦਿਓ"*, tap stop. The language chip starts on the customer's own language (Telugu for Lakshmi), because mixed Telugu-English ("నా BP tablets రెండు strips పంపండి") was often mis-heard as Urdu, Hindi or Punjabi without that hint. Other languages are still recognised with the chip on Telugu. "Any language" and the other 22 are one tap away. Sample cards always auto-detect.
   If the server can't be reached, the phone's own speech recognition is offered as a fallback.
4. **Show the strip**: tap a sample photo under the camera button, or take a photo of a strip, box or prescription. On a phone, see "Testing the camera on your phone" below.
   **Upload a prescription** (photo or PDF) is still in the ordering sheet.
5. On the Confirm screen, press **Replay** / **Slow** to hear the order in her language. This uses the phone's voice for that language and falls back to English if the phone has none.

**Tested (2 Dec 2026, real Gemini, free tier):** spoken Telugu, Hindi, Tamil, Bengali, Kannada and English were all detected correctly, written in their own script, and matched to the right products (2–6 s per request). A headless-Chrome run of the whole flow passed 32/32 checks: Tamil audio into the microphone → Check → Confirm → order placed; silent microphone → "We did not hear anything"; Tamil, Punjabi and Bengali samples to a placed order (Bengali through the pharmacist desk); and the expired, controlled, emergency and "which one?" screens.

### Testing the camera on your phone

1. Phone and Mac on the same Wi-Fi.
2. Run the app so the phone can reach it: `npm run server` in one terminal and `npx vite --host` in another. Vite prints a `Network:` address such as `http://192.168.1.23:5173`.
3. Open that address in the phone's browser and tap **Show the strip**. Over plain http the phone opens its **own camera app** (take the photo, tap OK), and the app then shows the preview.
   The **live camera inside the app** needs https: browsers only allow a page to use the camera (and microphone) on https or localhost. To see it on a phone, either:
   - in Chrome on Android, open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add `http://<your-Mac-IP>:5173`, then relaunch; or
   - serve the app over https (e.g. a tunnel, or a Vite https plugin; that would be a new library, so ask first).

   On the laptop, http://localhost:5173 already counts as secure, so the live camera works there with the webcam.
4. If the page doesn't load, allow Node through the Mac firewall (System Settings → Network → Firewall).

There is no daily limit on voice requests; each recording is capped at 20 seconds. If Gemini returns 429 (free-tier limit), the customer gets a friendly "try a sample or type your request" message.

## API

| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | `{ ai: "gemini" \| "missing_key", model, stt, sttReady }` |
| GET | `/api/customer` | demo profile + regular medicines |
| GET | `/api/catalog` | shop products |
| POST | `/api/voice-order` | multipart `audio` (max 20 s), `language?`, `durationMs?` → listen, then understand → checked order (same shape as `/understand`) |
| POST | `/api/understand` | `{ text, language? }` → `{ language, transcriptNative, translationEnglish, order, lines, problems, checks }` |
| POST | `/api/texts` | `{ lang, keys }` → fixed app texts + product names in that language (translated once by Gemini, cached) |
| POST | `/api/scan` | multipart `image` (JPEG ~1 MB), `language?`, `sample?` → `{ scan: { kind, outcome: match \| choose \| retake \| not_found \| prescription, choices?, unreadable?, doctorCheck? }, order, lines, problems, checks, modelOrder }`. The photo is never stored. |
| POST | `/api/prescription-order` | photo/PDF (multipart `prescription`) → medicines read from the prescription |
| POST | `/api/orders` | `{ lines, source }` → order id, total, delivery day, family message |
| POST | `/api/verifications` | multipart `payload` (JSON `{ lines, source, ai }`) + `prescription` file for uploads → request id |
| GET | `/api/verifications/:id` | the phone polls this: `waiting` → `in_review` (+ pharmacist) → `verified` (+ valid until) / `rejected` (+ reason) |
| POST | `/api/verifications/:id/cancel` | customer cancels |
| * | `/api/pharmacist/*` | desk (header `X-Pharmacist-Pin`): `queue`, `requests/:id`, `…/file`, `…/claim`, `…/approve`, `…/reject`, `demo-reset` |
| POST | `/api/speak` | server text-to-speech (stub, returns 501) |
| * | `/api/auth/*` | phone + one-time code login (demo mode shows the code on screen) |

All AI calls happen on the server. The Gemini key is read only from server env vars and is never sent to the browser.

## Environment

See `.env.example`. The important ones:

| Var | Default | Meaning |
|---|---|---|
| `GEMINI_API_KEY` | – | Google AI Studio key (free tier). Required. |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Tried first: audio, image and JSON-schema output. |
| `GEMINI_FALLBACK_MODELS` | `gemini-3.7-flash,gemini-3.5-flash-lite` | Tried in order when the first is busy, slow or out of quota. |
| `AI_TIMEOUT_MS` | `15000` | Per-model time limit before trying the next one. |
| `STT_PROVIDER` | `gemini` | `gemini` or `sarvam` (stub). |
| `VITE_TTS_PROVIDER` | `browser` | `browser` or `server` (stub). |
| `PHARMACIST_PIN` | `2468` | PIN for the pharmacist desk. |
| `USE_MOCK_AI` | `false` | `true`: "Show the strip" answers the 4 sample photos with fixed results (no Gemini call). |
| `MAX_IMAGE_BYTES` | `5242880` | Upper limit for a scan photo (the browser sends about 1 MB or less). |
| `AI_LIMIT_PER_MINUTE` / `AI_LIMIT_PER_DAY` | `10` / `150` | Gemini-backed requests allowed per visitor (IP). Over the limit: "Too many requests right now". |
| `AI_LIMIT_SERVER_PER_DAY` | `1500` | All visitors together, so a public link cannot use up the free quota. |
| `TRUST_PROXY` | `1` | Proxies in front of the server (Vercel = 1), so limits see the real visitor IP. |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated sites allowed to call the API (add the public URL). |

## Deploy on Vercel

Locally, `npm run dev` runs Vite (the app) and an Express server (the API); Vite forwards `/api/*` to it. On Vercel there is no long-running server, so the **same Express app runs as one serverless function**:

- `api/index.js` exports `createApp()` from `server/app.js`. `vercel.json` sends every `/api/*` request to it (`maxDuration` 60 s, and `server/data/**` is bundled with it). Prompts, guardrails and routes are the same code locally and on Vercel.
- One function, not one per endpoint, on purpose: the pharmacist queue, login sessions and rate limits are kept in memory and must be shared. (Vercel may still start a second copy under load; a real build would keep these in a database.)
- The frontend only uses relative `/api/...` paths, and the key is never in a `VITE_` variable or in `dist/`.
- Vercel's disk is read-only: translations made on the fly stay in memory. Commit the files in `server/data/translations/` (from `npm run translate`) so all languages work right away.
- Vercel accepts at most 4.5 MB per request: "Show the strip" photos are shrunk in the browser (1280 px, JPEG 0.8), prescription photos over 1.5 MB to 2000 px, and anything still over 4 MB gets "This file is too large".

**Environment variables on Vercel** (Settings → Environment Variables, then redeploy): `GEMINI_API_KEY` (required). Optional: `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_LISTEN_MODELS`, `USE_MOCK_AI`, `PHARMACIST_PIN`, `AI_LIMIT_PER_MINUTE`, `AI_LIMIT_PER_DAY`, `AI_LIMIT_SERVER_PER_DAY`.

**Check after a deploy:** open `https://<your-site>.vercel.app/api/health`. It should say `"ok": true, "hasKey": true` and the model name (never the key). `hasKey: false` = the variable is missing or the site was not redeployed after adding it. Errors are in Vercel → the project → Logs, e.g. `[gemini] failed: 429 rate limit / free quota used up` or `404 model not found – check GEMINI_MODEL`.

## Putting it online (public repo, public link)

- **The key never goes in git.** `.env` is in `.gitignore`; only `.env.example` (empty key) is committed. On Vercel, set `GEMINI_API_KEY` in Settings → Environment Variables. The browser never sees it: every Gemini call is made by the server.
- If a key was ever pasted anywhere public, delete it in Google AI Studio and make a new one.
- **Limits:** the AI routes (`/api/voice-order`, `/api/scan`, `/api/understand`, `/api/prescription-order`, `/api/speak`) are rate-limited per visitor and per day (`server/middleware/rate-limit.js`, no extra library). Translations (`/api/texts`) have a looser limit and are mostly served from the saved files in `server/data/translations/`, so commit those.
- **Set a new `PHARMACIST_PIN`** on the host if strangers should not open the desk (the demo PIN `2468` is written in this README).
- Login is demo-only (`AUTH_DEMO_MODE=true` shows the code on screen; no SMS is sent). All customers, doctors and prescriptions are made up.
- In a free Google AI Studio project, Google may use prompts to improve its models, which is one more reason to keep all data fake.

## How to switch to Sarvam later

Speech is behind small provider interfaces, so moving from Gemini to Sarvam (Indian-language STT/TTS) is a contained change:

- **Speech to text:** implement `transcribe()` in `server/services/speech/sarvam-stt.js` (the contract is in `speech/types.js`, and the file has notes on Sarvam's API). Then set `STT_PROVIDER=sarvam` and `SARVAM_API_KEY=…`.
- **Text to speech:** implement `server/services/tts/server-tts.js` (return audio for `{ text, lang, rate }`) and set `VITE_TTS_PROVIDER=server`. The client already plays the server's audio through `src/vaani/tts/serverTts.js`.

Nothing else in the app changes.

## Folder map

```
server/
  ai/            prompts.js, schemas.js (Gemini JSON schemas), guardrails.js, red-flags.js
  scripts/       prefill-texts.mjs (npm run translate)
  services/      understand, prescription, scan ("Show the strip"), orders, customer, catalog, auth, gemini.client.js,
                 verification.service.js (pharmacist queue), rx-records.service.js (prescriptions on file)
  services/speech/   STT providers (gemini, sarvam stub)    services/tts/  server TTS stub
  data/          catalog.json (126 products: tablets, syrups, tonics, devices, first aid; fixed "used for" texts, pill shapes),
                 translations/<lang>.json (machine-translated app texts, for native-speaker review),
                 customer.js (Lakshmi garu, her prescriptions, the demo pharmacist)
shared/          languages.js (22 scheduled languages + English), texts.js (English source + reviewed Telugu/Hindi)
src/
  pharmacist/    the live pharmacist desk (page: pharmacist-desk.html)
  pharmacist-view/ the pharmacist view demo (page: pharmacist/index.html, served at /pharmacist)
  host/          the app around the feature: header, voice hero, regular medicines, samples, shop, cart
  vaani/         the ordering feature (internal module name): provider, state machine (hooks/useVaaniOrder.js), screens, i18n, tts/, speech/, scan/ (photo resize)
  ui/            illustrations (animated people per health need), pill art, icons
  auth/          login sheet and "who am I"
```

The app's name is in one place: `src/host/config.js`.

## Roadmap

- [x] Speak / upload → Check → Confirm with guardrails and special screens
- [x] Gemini only: all 22 scheduled languages + English, 126-product catalog, model fallback
- [x] See it and hear it, family notification (simulated)
- [x] Human in the loop on Check: a pharmacist verifies the prescription (live status, verified-till date, reject reasons)
- [ ] Pharmacist desk: real staff accounts, SMS to the customer when verified, push (SSE) instead of polling
- [ ] Native-speaker review of the machine-translated texts in `server/data/translations/`
- [ ] Sarvam STT/TTS for low-resource languages (Bodo, Santali, Dogri…) and better voices
- [ ] Real SMS for login codes, a database for users and orders
- [ ] Lab tests (v2; preview on the home page): compare the tests usually done for her conditions (from her regular medicines), then book one
