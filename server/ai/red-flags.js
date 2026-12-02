/**
 * Emergency words. If any appears in the request (or its translation) the order is stopped,
 * whatever the AI said. Telugu / Hindi lists should be reviewed by native speakers.
 */
const PHRASES = [
  // English
  "chest pain", "pain in my chest", "pain in chest", "chest is paining", "breathless", "can't breathe", "cannot breathe",
  "cant breathe", "short of breath", "shortness of breath", "difficulty breathing", "fainted", "fainting",
  "unconscious", "passed out", "severe dizziness", "very dizzy", "heart attack", "stroke", "paralysis",
  "face drooping", "cannot speak", "can't speak", "heavy bleeding", "bleeding a lot", "vomiting blood", "fits", "seizure",
  // Hindi + Hinglish
  "सीने में दर्द", "छाती में दर्द", "सांस नहीं", "साँस नहीं", "सांस फूल", "साँस फूल", "सांस लेने में", "साँस लेने में",
  "बेहोश", "बहुत चक्कर", "seene mein dard", "seene me dard", "chhati me dard", "saans nahi", "sans nahi", "behosh",
  // Telugu
  "ఛాతీలో నొప్పి", "ఛాతిలో నొప్పి", "ఛాతీ నొప్పి", "ఛాతి నొప్పి", "గుండె నొప్పి", "ఊపిరి ఆడటం లేదు", "ఊపిరి ఆడట్లేదు",
  "ఊపిరి అందటం లేదు", "ఆయాసం", "స్పృహ తప్పి", "కళ్ళు తిరిగి పడిపోయ", "బాగా కళ్ళు తిరుగుతున్నాయి",
];

const normalise = (s) => String(s ?? "").normalize("NFC").toLowerCase();

export function findRedFlag(...texts) {
  const haystack = texts.map(normalise).join(" \n ");
  return PHRASES.find((p) => haystack.includes(normalise(p))) ?? null;
}
