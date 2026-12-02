/**
 * Speech-to-text provider contract. To add a provider: create one file that exports an object
 * of this shape, register it in ./index.js, and set STT_PROVIDER. Nothing else changes.
 *
 * @typedef {string} Lang   e.g. "te", "ta", "hi" (shared/languages.js)
 * @typedef {{ transcriptNative: string, translationEnglish: string, detectedLanguage: Lang | "other" }} Transcript
 * @typedef {{
 *   name: string,
 *   transcribe(audio: Buffer, mimeType: string, lang: Lang | null): Promise<Transcript>
 *   lang = the language chosen in the app (null = "Any language")
 * }} SpeechToTextProvider
 */
export {};
