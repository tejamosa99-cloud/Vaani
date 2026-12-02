/**
 * Read-aloud provider contract. Chosen with VITE_TTS_PROVIDER = "browser" (default) | "server".
 * @typedef {"te" | "hi" | "en"} Lang
 * @typedef {{
 *   name: string,
 *   canSpeak(lang: Lang): Promise<boolean>,   // false = no voice for this language on this device
 *   speak(text: string, opts: { lang: Lang, rate?: number }): Promise<void>,
 *   stop(): void,
 * }} TtsProvider
 */
export {};
