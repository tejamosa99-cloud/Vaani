/**
 * Friendly people showing each health need (fever, body pain, ear pain, ...), so people who
 * don't read easily can still find what they need. Characters vary in age, gender and skin
 * tone; several are older, like our users. Animation is gentle and only on when `animate`
 * is set (category tiles); product cards use the still version.
 */
import "./illustrations.css";

const INK = "#2b2b2b";
const LIPS = "#7a2e2e";
const SKIN = { light: "#EBC08F", medium: "#C68B59", deep: "#8D5524" };
const HAIR = { black: "#232323", grey: "#cfd2d4" };

function Eyes({ type }) {
  const line = { fill: "none", stroke: INK, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" };
  if (type === "happy") return <g {...line}><path d="M48.5 53 q3.5 -4 7 0" /><path d="M64.5 53 q3.5 -4 7 0" /></g>;
  if (type === "squeeze") return <g {...line}><path d="M49 49.5 l5.5 2.5 l-5.5 2.5" /><path d="M71 49.5 l-5.5 2.5 l5.5 2.5" /></g>;
  if (type === "closed") return <g {...line}><path d="M48.5 52 q3.5 3 7 0" /><path d="M64.5 52 q3.5 3 7 0" /></g>;
  return <g fill={INK}><circle cx="52" cy="52" r="2.6" /><circle cx="68" cy="52" r="2.6" /></g>;
}

function Mouth({ type }) {
  const line = { fill: "none", stroke: INK, strokeWidth: 2.4, strokeLinecap: "round" };
  switch (type) {
    case "grin": return <path d="M52 61 h16 q-1 9 -8 9 q-7 0 -8 -9z" fill={LIPS} />;
    case "wavy": return <path d="M52 65 q2 -2.5 4 0 t4 0 t4 0 t4 0" {...line} />;
    case "frown": return <path d="M54 66.5 q6 -5 12 0" {...line} />;
    case "o": return <ellipse cx="60" cy="65" rx="3.2" ry="4" fill={LIPS} />;
    case "grit": return <g><rect x="53" y="61" width="14" height="7" rx="3" fill="#fff" stroke={INK} strokeWidth="1.8" /><path d="M53 64.5 h14" stroke={INK} strokeWidth="1.2" /></g>;
    case "none": return null;
    default: return <path d="M53 62 q7 6 14 0" {...line} />;
  }
}

function Person({ skin, hair = HAIR.black, hairStyle = "short", shirt, eyes = "open", mouth = "smile",
  worried = false, blush = false, glasses = false, bindi = false, children }) {
  return (
    <g>
      {hairStyle === "long" && <path d="M37 52 C37 30 83 30 83 52 L86 82 Q60 90 34 82 Z" fill={hair} />}
      {hairStyle === "bun" && <circle cx="60" cy="27" r="9.5" fill={hair} />}
      <path d="M18 124 C18 97 38 85 60 85 C82 85 102 97 102 124 Z" fill={shirt} />
      <rect x="53" y="68" width="14" height="19" rx="5" fill={skin} />
      <circle cx="38" cy="54" r="5" fill={skin} />
      <circle cx="82" cy="54" r="5" fill={skin} />
      <circle cx="60" cy="52" r="22" fill={skin} />
      {hairStyle === "bald" ? (
        <g fill="none" stroke={hair} strokeWidth="6" strokeLinecap="round">
          <path d="M39 57 C36.5 48 39.5 40 45 36.5" /><path d="M81 57 C83.5 48 80.5 40 75 36.5" />
        </g>
      ) : (
        <path d="M38 50 C37 34 47 28 60 28 C74 28 84 35 82 50 C78 42 70 38 60 38 C51 38 43 41 38 50 Z" fill={hair} />
      )}
      {worried && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
          <path d="M47 45.5 L55 43" /><path d="M65 43 L73 45.5" />
        </g>
      )}
      <Eyes type={eyes} />
      {glasses && (
        <g fill="none" stroke={INK} strokeWidth="1.8"><circle cx="52" cy="52" r="6.5" /><circle cx="68" cy="52" r="6.5" /><path d="M58.5 51.5 h3" /></g>
      )}
      {blush && <g fill="#ff5a5a" opacity="0.32"><circle cx="46" cy="59" r="4.5" /><circle cx="74" cy="59" r="4.5" /></g>}
      {bindi && <circle cx="60" cy="42.5" r="1.7" fill="#d63031" />}
      <Mouth type={mouth} />
      {children}
    </g>
  );
}

/** An arm in a sleeve ending in a hand. `d` runs from the shoulder to the hand. */
const Arm = ({ d, sleeve, skin, hand: [hx, hy], r = 6.5 }) => (
  <g>
    <path d={d} fill="none" stroke={sleeve} strokeWidth="11" strokeLinecap="round" />
    <circle cx={hx} cy={hy} r={r} fill={skin} />
  </g>
);

const Star = ({ x, y, delay = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="ill-twinkle" style={{ animationDelay: `${delay}s` }} d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#F4C430" />
  </g>
);

const Germ = ({ x, y, delay = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="ill-float" style={{ animationDelay: `${delay}s` }}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx={9 * Math.cos((a * Math.PI) / 180)} cy={9 * Math.sin((a * Math.PI) / 180)} r="1.8" fill="#27AE60" />
      ))}
      <circle r="6.5" fill="#A9DFBF" stroke="#27AE60" strokeWidth="1.8" />
      <circle cx="-2.2" cy="-1" r="1.1" fill={INK} /><circle cx="2.2" cy="-1" r="1.1" fill={INK} />
    </g>
  </g>
);

const Drop = ({ x, y, color = "#5dade2", className = "ill-drip", delay = 0 }) => (
  <path className={className} style={{ animationDelay: `${delay}s` }} d={`M${x} ${y} q-3.6 5.6 0 8.2 q3.6 -2.6 0 -8.2z`} fill={color} />
);

const ACHE = { fill: "none", stroke: "#e74c3c", strokeWidth: 3, strokeLinecap: "round" };

export const SCENES = {
  welcome: {
    bg: "#E2F1EE",
    label: "A smiling woman waving hello",
    art: () => (
      <Person skin={SKIN.medium} hairStyle="bun" shirt="#0b6e63" eyes="happy" mouth="grin" bindi>
        <g className="ill-wave" style={{ transformOrigin: "92px 108px" }}>
          <Arm d="M92 108 Q106 94 102 72" sleeve="#095a51" skin={SKIN.medium} hand={[102, 67]} r={7} />
        </g>
      </Person>
    ),
  },
  fever: {
    bg: "#FDE6E1",
    label: "A man with a fever and a thermometer in his mouth",
    art: () => (
      <Person skin={SKIN.medium} shirt="#E5735F" eyes="closed" mouth="none" worried blush>
        <g className="ill-float" {...ACHE} strokeWidth="2.4" opacity="0.85">
          <path d="M42 20 q3 -3 6 0 t6 0" /><path d="M57 14 q3 -3 6 0 t6 0" /><path d="M72 20 q3 -3 6 0 t6 0" />
        </g>
        <path d="M60 64 L85 74" stroke="#9aa4ab" strokeWidth="6.6" strokeLinecap="round" />
        <path d="M60 64 L85 74" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M60 64 L71 68.4" stroke="#e74c3c" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="60" cy="64" r="3.4" fill="#e74c3c" />
        <Drop x={43} y={35} />
      </Person>
    ),
  },
  bodyPain: {
    bg: "#E3EDF8",
    label: "An older man holding his aching shoulder",
    art: () => (
      <Person skin={SKIN.deep} hair={HAIR.grey} hairStyle="bald" shirt="#4A7FB5" eyes="squeeze" mouth="grit" worried glasses>
        <Arm d="M94 124 Q82 102 46 91" sleeve="#3b6a99" skin={SKIN.deep} hand={[44, 90]} />
        <g className="ill-pulse" {...ACHE}><path d="M27 80 l-7 -5" /><path d="M24 90 l-9 0" /><path d="M27 100 l-7 5" /></g>
      </Person>
    ),
  },
  earPain: {
    bg: "#EFE7FA",
    label: "A woman holding her ear in pain",
    art: () => (
      <Person skin={SKIN.light} hairStyle="bun" shirt="#8E6CC8" eyes="squeeze" mouth="frown" worried bindi>
        <Arm d="M100 124 Q107 92 87 62" sleeve="#7656b0" skin={SKIN.light} hand={[86, 57]} r={7.5} />
        <g className="ill-pulse" {...ACHE}><path d="M96 44 l6 -5" /><path d="M98 55 l8 0" /><path d="M96 66 l6 5" /></g>
      </Person>
    ),
  },
  cold: {
    bg: "#E3F4EC",
    label: "A man sneezing",
    art: () => (
      <Person skin={SKIN.medium} shirt="#3FA37A" eyes="closed" mouth="o" worried>
        <circle cx="60" cy="58" r="3.4" fill="#e57373" />
        <g fill="#8fc1e3">
          <circle className="ill-puff" cx="42" cy="67" r="3" />
          <circle className="ill-puff" style={{ animationDelay: "0.25s" }} cx="34" cy="62" r="2.4" />
          <circle className="ill-puff" style={{ animationDelay: "0.5s" }} cx="31" cy="72" r="2" />
        </g>
      </Person>
    ),
  },
  acidity: {
    bg: "#FFF1DC",
    label: "An older woman with a burning feeling in her chest",
    art: () => (
      <Person skin={SKIN.deep} hair={HAIR.grey} hairStyle="bun" shirt="#E39B2D" mouth="wavy" worried glasses>
        <Arm d="M22 124 Q28 103 56 101" sleeve="#c7821c" skin={SKIN.deep} hand={[58, 101]} />
        <g transform="translate(70 89)">
          <path className="ill-pulse" d="M8 22 C2 22 0 16 3 11 C4 14 6 15 7 14 C6 9 9 4 12 2 C11 7 16 10 16 15 C16 19 13 22 8 22 Z" fill="#e74c3c" />
        </g>
      </Person>
    ),
  },
  hydration: {
    bg: "#E1F0FA",
    label: "A young man drinking a glass of water",
    art: () => (
      <Person skin={SKIN.light} shirt="#2E86C1" eyes="happy">
        <Arm d="M98 124 Q102 98 86 80" sleeve="#2471a3" skin={SKIN.light} hand={[84, 78]} />
        <rect x="76" y="56" width="13" height="21" rx="2.5" fill="#eaf4fb" stroke="#5dade2" strokeWidth="1.8" />
        <rect x="77.5" y="64" width="10" height="11.5" rx="1.5" fill="#5dade2" />
        <Drop x={98} y={36} />
        <Drop x={24} y={44} delay={1.1} />
      </Person>
    ),
  },
  vitamins: {
    bg: "#E5F6E8",
    label: "A strong, happy older man flexing his arm",
    art: () => (
      <Person skin={SKIN.medium} hair={HAIR.grey} shirt="#27AE60" eyes="happy" mouth="grin">
        <Arm d="M88 106 Q107 104 104 80" sleeve="#1f8a4c" skin={SKIN.medium} hand={[103, 75]} r={7.5} />
        <Star x={20} y={30} /><Star x={96} y={26} delay={0.6} /><Star x={20} y={80} delay={1.2} />
      </Person>
    ),
  },
  infection: {
    bg: "#EEF2F4",
    label: "A woman unwell with germs around her",
    art: () => (
      <Person skin={SKIN.deep} hairStyle="long" shirt="#5D6D7E" eyes="closed" mouth="frown" worried>
        <path d="M41 78 Q60 89 79 78 L81 87 Q60 97 39 87 Z" fill="#E74C3C" />
        <Germ x={21} y={34} /><Germ x={100} y={30} delay={0.8} /><Germ x={18} y={92} delay={1.5} />
      </Person>
    ),
  },
  diabetes: {
    bg: "#FCE8EC",
    label: "An older man checking his sugar level",
    art: () => (
      <Person skin={SKIN.light} hair={HAIR.grey} hairStyle="bald" shirt="#8E44AD" glasses>
        <rect x="52" y="86" width="20" height="26" rx="4" fill="#34495E" />
        <rect x="55" y="89" width="14" height="9" rx="1.5" fill="#A9DFBF" />
        <circle cx="62" cy="105" r="2.6" fill="#5d6d7e" />
        <Arm d="M24 124 Q30 107 50 101" sleeve="#763a91" skin={SKIN.light} hand={[52, 100]} />
        <Drop x={84} y={76} color="#e74c3c" className="ill-pulse" />
      </Person>
    ),
  },
};

// Added scenes: blood pressure and thyroid.
SCENES.bloodPressure = {
  bg: "#FDECEA",
  label: "An older woman with a beating heart, for blood pressure",
  art: () => (
    <Person skin={SKIN.medium} hair={HAIR.grey} hairStyle="bun" shirt="#C0504D" glasses bindi>
      <path d="M14 30 h12 l4 -8 l5 16 l4 -8 h10" fill="none" stroke="#e74c3c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="ill-float" />
      <g transform="translate(84 92)">
        <path className="ill-pulse" d="M0 4 C0 -2 -9 -2 -9 4 C-9 9 0 14 0 14 C0 14 9 9 9 4 C9 -2 0 -2 0 4Z" fill="#fff" stroke="#e74c3c" strokeWidth="2" />
      </g>
    </Person>
  ),
};
SCENES.thyroid = {
  bg: "#E8F1FB",
  label: "A man touching his neck, for thyroid",
  art: () => (
    <Person skin={SKIN.deep} shirt="#3D7CC9" mouth="smile">
      <circle className="ill-pulse" cx="60" cy="79" r="9" fill="none" stroke="#F4A62A" strokeWidth="3" />
      <Arm d="M28 124 Q30 98 54 82" sleeve="#3168a8" skin={SKIN.deep} hand={[55, 81]} />
    </Person>
  ),
};
// The human in the loop: a pharmacist in a white coat checking a prescription.
SCENES.pharmacist = {
  bg: "#E2F1EE",
  label: "A pharmacist in a white coat checking a prescription",
  art: () => (
    <Person skin={SKIN.medium} hairStyle="long" shirt="#ffffff" glasses bindi>
      <path d="M18 124 C18 97 38 85 60 85 C82 85 102 97 102 124" fill="none" stroke="#c9d6d3" strokeWidth="1.5" />
      <path d="M50 86 L60 104 L70 86" fill="none" stroke="#0b6e63" strokeWidth="4" strokeLinejoin="round" />
      <path d="M60 104 V124" stroke="#c9d6d3" strokeWidth="1.5" />
      <g className="ill-float">
        <rect x="70" y="92" width="26" height="32" rx="3" fill="#fff" stroke="#0b6e63" strokeWidth="2.4" />
        <rect x="77" y="89" width="12" height="6" rx="2" fill="#0b6e63" />
        <path d="M75 104 l4 4 l8 -9" fill="none" stroke="#1d7a3a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M75 116 h16" stroke="#9fb3ae" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </Person>
  ),
};

// Scenes for the larger catalog: heart, digestion, skin, eyes, women, children, first aid, tonics, devices, sleep.
SCENES.heart = {
  bg: "#FDE9E7",
  label: "An older man with his hand on his heart",
  art: () => (
    <Person skin={SKIN.medium} hair={HAIR.grey} hairStyle="bald" shirt="#B03A2E" mouth="smile" glasses>
      <Arm d="M24 124 Q30 104 54 98" sleeve="#922f26" skin={SKIN.medium} hand={[56, 97]} />
      <g transform="translate(86 34)"><path className="ill-pulse" d="M0 4 C0 -2 -9 -2 -9 4 C-9 9 0 14 0 14 C0 14 9 9 9 4 C9 -2 0 -2 0 4Z" fill="#e74c3c" /></g>
    </Person>
  ),
};
SCENES.digestion = {
  bg: "#FFF3E0",
  label: "A woman holding her upset stomach",
  art: () => (
    <Person skin={SKIN.light} hairStyle="long" shirt="#D98E3A" eyes="squeeze" mouth="wavy" worried>
      <Arm d="M100 124 Q96 110 70 112" sleeve="#bd7a2f" skin={SKIN.light} hand={[66, 112]} />
      <g className="ill-pulse" {...ACHE}><path d="M34 106 q4 -4 8 0" /><path d="M30 116 q4 -4 8 0" /></g>
    </Person>
  ),
};
SCENES.skin = {
  bg: "#FBEFF3",
  label: "A woman putting cream on her cheek",
  art: () => (
    <Person skin={SKIN.deep} hairStyle="bun" shirt="#C2577A" eyes="happy" mouth="smile" bindi>
      <Arm d="M100 124 Q106 96 82 70" sleeve="#a64868" skin={SKIN.deep} hand={[80, 67]} r={7} />
      <circle cx="74" cy="64" r="4" fill="#fff" opacity="0.9" />
      <Star x={22} y={34} /><Star x={98} y={30} delay={0.7} />
    </Person>
  ),
};
SCENES.eyes = {
  bg: "#E6F2FA",
  label: "An older woman putting in eye drops",
  art: () => (
    <Person skin={SKIN.medium} hair={HAIR.grey} hairStyle="bun" shirt="#3A86B4" mouth="o">
      <rect x="66" y="22" width="9" height="18" rx="3" fill="#fff" stroke="#3A86B4" strokeWidth="2" />
      <Drop x={70.5} y={43} className="ill-drip" />
      <Arm d="M100 124 Q108 80 78 40" sleeve="#2f6f95" skin={SKIN.medium} hand={[76, 38]} r={6} />
    </Person>
  ),
};
SCENES.women = {
  bg: "#F6ECFA",
  label: "A young woman smiling, for women's health",
  art: () => (
    <Person skin={SKIN.medium} hairStyle="long" shirt="#9B59B6" eyes="happy" mouth="smile" bindi>
      <g transform="translate(92 30)"><circle r="7" fill="none" stroke="#9B59B6" strokeWidth="2.6" /><path d="M0 7 V17 M-5 12 H5" stroke="#9B59B6" strokeWidth="2.6" strokeLinecap="round" /></g>
    </Person>
  ),
};
SCENES.child = {
  bg: "#E8F8F0",
  label: "A happy child, for child care",
  art: () => (
    <g transform="translate(15 22) scale(0.75)">
      <Person skin={SKIN.light} shirt="#F4B400" eyes="happy" mouth="grin">
        <Star x={18} y={30} /><Star x={100} y={36} delay={0.8} />
      </Person>
    </g>
  ),
};
SCENES.firstAid = {
  bg: "#FDECEC",
  label: "A man with a bandage on his arm",
  art: () => (
    <Person skin={SKIN.deep} shirt="#5D6D7E" mouth="smile">
      <Arm d="M94 124 Q104 104 98 82" sleeve="#4a5866" skin={SKIN.deep} hand={[97, 78]} />
      <rect x="94" y="94" width="14" height="8" rx="2" fill="#f5deb3" transform="rotate(-70 101 98)" />
      <g transform="translate(22 30)"><rect x="-8" y="-3" width="16" height="6" fill="#e74c3c" /><rect x="-3" y="-8" width="6" height="16" fill="#e74c3c" /></g>
    </Person>
  ),
};
SCENES.ayurveda = {
  bg: "#EFF6E4",
  label: "An older woman with a jar of tonic and leaves",
  art: () => (
    <Person skin={SKIN.medium} hair={HAIR.grey} hairStyle="bun" shirt="#6B8E23" eyes="happy" mouth="smile" bindi>
      <rect x="74" y="92" width="20" height="24" rx="4" fill="#7b3f00" />
      <rect x="72" y="88" width="24" height="7" rx="2" fill="#c0392b" />
      <path className="ill-float" d="M22 34 q10 -14 22 -4 q-10 14 -22 4z" fill="#58a83a" />
    </Person>
  ),
};
SCENES.devices = {
  bg: "#E8EEF6",
  label: "A man checking his blood pressure with a machine",
  art: () => (
    <Person skin={SKIN.light} hair={HAIR.grey} shirt="#34495E" glasses mouth="smile">
      <rect x="66" y="94" width="30" height="22" rx="4" fill="#ecf0f1" stroke="#34495E" strokeWidth="2" />
      <rect x="70" y="98" width="22" height="9" rx="1.5" fill="#A9DFBF" />
      <path className="ill-float" d="M14 30 h10 l4 -8 l5 16 l4 -8 h10" fill="none" stroke="#2E86C1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </Person>
  ),
};
SCENES.sleep = {
  bg: "#E9E8F7",
  label: "A woman sleeping peacefully",
  art: () => (
    <Person skin={SKIN.medium} hairStyle="long" shirt="#5B5EA6" eyes="closed" mouth="smile">
      <g className="ill-float" fill="#5B5EA6" fontFamily="Lexend, sans-serif" fontWeight="700"><text x="86" y="34" fontSize="14">z</text><text x="96" y="22" fontSize="11">z</text></g>
    </Person>
  ),
};

export default function HealthIllustration({ scene = "welcome", size = 96, animate = false }) {
  const s = SCENES[scene] ?? SCENES.welcome;
  return (
    <span className="ill-frame" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={s.label} className={animate ? "ill-animate" : undefined}>
        <rect width="120" height="120" fill={s.bg} />
        {s.art()}
      </svg>
    </span>
  );
}
