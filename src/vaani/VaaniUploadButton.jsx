import { useVaani } from "./VaaniProvider.jsx";
import PrescriptionPicker from "./components/PrescriptionPicker.jsx";

/**
 * One tap opens the photo/file picker; once a file is chosen Vaani opens with it.
 *   scan: "Show the strip": the live camera inside the app where the browser allows it, else the phone's
 *         camera / a file picker. Strip, box, bottle or prescription, read by /api/scan.
 *   otherwise: prescription photo / PDF (read by /api/prescription-order)
 */
export default function VaaniUploadButton({ variant = "hero", label, sub, scan = false }) {
  const { open } = useVaani();
  return <PrescriptionPicker variant={variant} label={label} sub={sub} camera={scan} onLive={() => open({ liveCamera: true })}
    onPick={(file) => open(scan ? { scanFile: file } : { file })} />;
}
