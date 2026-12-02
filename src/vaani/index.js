/**
 * Vaani — the ordering module (shown to customers as "Aarogya").
 *
 *   <VaaniProvider onOrderPlaced={(order) => ...}>
 *     ...your app...
 *     <VaaniMicButton variant="hero" />      // speak  ("hero" | "pill")
 *     <VaaniUploadButton variant="hero" />   // prescription photo / PDF ("hero" | "pill")
 *     <VaaniUploadButton variant="hero" scan />  // "Show the strip": camera photo of a strip, box or prescription
 *   </VaaniProvider>
 *
 * useVaani().open(...) starts the flow from anywhere (see VaaniProvider.jsx); useVaani().profile is
 * the demo customer with their regular medicines.
 */
export { VaaniProvider, useVaani } from "./VaaniProvider.jsx";
export { default as VaaniMicButton } from "./VaaniMicButton.jsx";
export { default as VaaniUploadButton } from "./VaaniUploadButton.jsx";
