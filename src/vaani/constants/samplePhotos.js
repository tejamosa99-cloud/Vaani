/**
 * Demo-proofing for a laptop without a camera: drawings (no real photos, no real people) in /public/samples.
 * They go through the same resize step and the same /api/scan route as a camera photo.
 * `id` is sent along; it is only used when the server runs with USE_MOCK_AI=true.
 */
export const SAMPLE_PHOTOS = [
  { id: "telma", src: "/samples/telma-strip.svg", label: "Clear strip", labelHi: "साफ़ पत्ता", expect: "One clear match" },
  { id: "glycomet", src: "/samples/glycomet-strip.svg", label: "Strength hidden", labelHi: "ताक़त छिपी", expect: "Which one is yours?" },
  { id: "blurry", src: "/samples/blurry-strip.svg", label: "Blurry photo", labelHi: "धुंधली फ़ोटो", expect: "Retake" },
  { id: "prescription", src: "/samples/sample-prescription.svg", label: "Sample prescription", labelHi: "नमूना पर्चा", expect: "Pharmacist check" },
];
