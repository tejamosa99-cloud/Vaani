// Simple stroke icons. Always shown next to a text label, never alone.
const svg = (size, children, extra = {}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra}>{children}</svg>
);

export const MicIcon = ({ size = 24 }) => svg(size, <><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5 10.5a7 7 0 0 0 14 0" /><path d="M12 17.5V21" /><path d="M8.5 21h7" /></>);
export const StopIcon = ({ size = 24 }) => svg(size, <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />);
export const CartIcon = ({ size = 24 }) => svg(size, <><circle cx="9" cy="20" r="1.6" /><circle cx="18" cy="20" r="1.6" /><path d="M2.5 3.5h2.8l2.4 11a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 1.9-1.5L21.5 7.5H6.2" /></>);
export const CheckIcon = ({ size = 24 }) => svg(size, <path d="M20 6.5 9.5 17 4 11.5" />, { strokeWidth: 3 });
export const CloseIcon = ({ size = 24 }) => svg(size, <path d="M18 6 6 18M6 6l12 12" />);
export const PlusIcon = ({ size = 24 }) => svg(size, <path d="M12 5v14M5 12h14" />, { strokeWidth: 2.8 });
export const MinusIcon = ({ size = 24 }) => svg(size, <path d="M5 12h14" />, { strokeWidth: 2.8 });
export const SearchIcon = ({ size = 24 }) => svg(size, <><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.2-4.2" /></>);
export const KeyboardIcon = ({ size = 24 }) => svg(size, <><rect x="2" y="6" width="20" height="12" rx="2.5" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></>);
export const GlobeIcon = ({ size = 24 }) => svg(size, <><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5a14.5 14.5 0 0 1 0 19M12 2.5a14.5 14.5 0 0 0 0 19" /></>);
export const AlertIcon = ({ size = 24 }) => svg(size, <><path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4.5M12 17.2h.01" /></>);
export const DocIcon = ({ size = 24 }) => svg(size, <><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" /><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h5" /></>);
export const ArrowRightIcon = ({ size = 24 }) => svg(size, <path d="M5 12h14M13 6l6 6-6 6" />);
export const UserIcon = ({ size = 24 }) => svg(size, <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></>);
export const LogoutIcon = ({ size = 24 }) => svg(size, <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></>);
export const ShieldCheckIcon = ({ size = 24 }) => svg(size, <><path d="M12 2.5 4 5.5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10v-6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>);
export const PharmacistIcon = ({ size = 24 }) => svg(size, <><circle cx="12" cy="7" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /><path d="M12 15.5v4M10 17.5h4" /></>);
export const ClockIcon = ({ size = 24 }) => svg(size, <><circle cx="12" cy="12" r="9.5" /><path d="M12 7v5l3.5 2" /></>);
export const CameraIcon = ({ size = 24 }) => svg(size, <><path d="M3 8.5a2 2 0 0 1 2-2h2.6l1.6-2.5h5.6l1.6 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.8" /></>);
export const PhoneIcon = ({ size = 24 }) => svg(size, <><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" /></>);

/** Paper with "Rx" and a camera badge: reads as "photo of my prescription" at a glance. */
export const PrescriptionIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M9 3.5h19l10 10V40a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3z" fill="#fff" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M28 3.5v10h10" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
    <text x="10.5" y="24" fontSize="13" fontWeight="700" fill="currentColor" fontFamily="Georgia, 'Times New Roman', serif">Rx</text>
    <path d="M11 30.5h14M11 36h9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="36.5" cy="36.5" r="10.5" fill="currentColor" />
    <rect x="30" y="33" width="13" height="9" rx="2" fill="#fff" />
    <rect x="33.5" y="31.3" width="6" height="3" rx="1" fill="#fff" />
    <circle cx="36.5" cy="37.5" r="2.6" fill="currentColor" />
  </svg>
);

/** Logo mark: a speech bubble with a medical cross. */
export const LogoMark = ({ size = 42 }) => (
  <svg width={size} height={size} viewBox="0 0 42 42" aria-hidden="true">
    <rect width="42" height="42" rx="12" fill="var(--brand)" />
    <path d="M10 13a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-8l-6 5v-5a4 4 0 0 1-4-4z" fill="#fff" />
    <path d="M21 13.5v9M16.5 18h9" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
