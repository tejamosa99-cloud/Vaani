import { useId } from "react";
import "./pill-art.css";

const STROKE = "#8f9aa3";

/** One tablet, centred on (x, y). Shapes come from the catalog: oval | round | small-round | oblong. */
export function PillShape({ shape, color = "#fff", x = 0, y = 0, s = 1 }) {
  const common = { fill: color, stroke: STROKE, strokeWidth: 1.1 };
  if (shape === "oval") return <ellipse cx={x} cy={y} rx={8 * s} ry={5.2 * s} {...common} />;
  if (shape === "small-round") return <circle cx={x} cy={y} r={4.2 * s} {...common} />;
  if (shape === "oblong") {
    return (
      <g>
        <rect x={x - 9 * s} y={y - 4 * s} width={18 * s} height={8 * s} rx={4 * s} {...common} />
        <line x1={x} y1={y - 3 * s} x2={x} y2={y + 3 * s} stroke={STROKE} strokeWidth="0.9" />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={5.8 * s} {...common} />;
}

function Strip({ product, width }) {
  const id = useId();
  const n = product.tabletsPerPack;
  const cols = Math.ceil(n / 2);
  const cell = 24;
  const w = cols * cell + 16;
  const h = 2 * cell + 34;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={width} className="pack-art" role="img"
      aria-label={`${product.name}: a strip of ${n} ${product.pill.shape.replace("-", " ")} tablets`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef1f4" /><stop offset="0.5" stopColor="#d6dce2" /><stop offset="1" stopColor="#e9edf1" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width={w - 1} height={h - 1} rx="8" fill={`url(#${id})`} stroke="#b9c2ca" />
      <rect x="0.5" y="0.5" width={w - 1} height="20" rx="8" fill="var(--brand)" />
      <rect x="0.5" y="12" width={w - 1} height="9" fill="var(--brand)" />
      <text x="10" y="15" fontSize="11" fontWeight="700" fill="#fff" fontFamily="inherit">{product.name.replace(/ (Tablet|mcg Tablet)$/, "")}</text>
      {Array.from({ length: n }, (_, i) => {
        const cx = 8 + (i % cols) * cell + cell / 2;
        const cy = 26 + Math.floor(i / cols) * cell + cell / 2;
        return (
          <g key={i}>
            <rect x={cx - 10.5} y={cy - 10} width="21" height="20" rx="7" fill="#f6f8fa" stroke="#c6cdd4" />
            <PillShape shape={product.pill.shape} color={product.pill.color} x={cx} y={cy} s={0.95} />
          </g>
        );
      })}
    </svg>
  );
}

function Bottle({ product, width }) {
  return (
    <svg viewBox="0 0 130 100" width={width} className="pack-art" role="img"
      aria-label={`${product.name}: a bottle of ${product.tabletsPerPack} small round tablets`}>
      <rect x="26" y="6" width="40" height="16" rx="4" fill="var(--brand)" />
      <rect x="20" y="20" width="52" height="74" rx="10" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
      <rect x="20" y="42" width="52" height="30" fill="var(--brand-tint)" />
      <text x="46" y="55" fontSize="10" fontWeight="700" textAnchor="middle" fill="var(--brand-ink)" fontFamily="inherit">{product.name.split(" ")[0]}</text>
      <text x="46" y="67" fontSize="9" textAnchor="middle" fill="var(--brand-ink)" fontFamily="inherit">{product.tabletsPerPack} tablets</text>
      {[[92, 86], [106, 90], [98, 74], [114, 78]].map(([x, y]) => (
        <PillShape key={`${x}${y}`} shape={product.pill.shape} color={product.pill.color} x={x} y={y} s={1.2} />
      ))}
    </svg>
  );
}

const short = (product) => product.name.replace(/ (Tablet|mcg Tablet|Pain Relief Spray|Pain Relief Cream|Cough Syrup|Antacid Gel Mint|Ear Drops|ORS Powder Orange)$/, "");

/** Jar, tube, spray can, sachet, syrup/lotion bottle, dropper bottle, box or pack, with the brand and amount on it. */
function OtherPack({ product, width }) {
  const name = short(product);
  const amount = product.packAmount ?? "";
  const label = (x, y, w) => (
    <g>
      <text x={x} y={y} fontSize={name.length > 10 ? 8 : 10} fontWeight="700" textAnchor="middle" fill="var(--brand-ink)" fontFamily="inherit">{name.length > 15 ? `${name.slice(0, 14)}…` : name}</text>
      <text x={x} y={y + 12} fontSize="9" textAnchor="middle" fill="var(--brand-ink)" fontFamily="inherit">{amount}</text>
      <rect x={x - w / 2} y={y - 13} width={w} height="30" fill="none" />
    </g>
  );
  const shapes = {
    jar: (
      <g>
        <rect x="22" y="22" width="86" height="16" rx="4" fill="var(--brand)" />
        <rect x="18" y="36" width="94" height="58" rx="14" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="18" y="50" width="94" height="30" fill="var(--brand-tint)" />
        {label(65, 63, 90)}
      </g>
    ),
    tube: (
      <g>
        <path d="M14 34 H96 L112 44 V70 L96 80 H14 Z" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="112" y="48" width="12" height="18" rx="2" fill="var(--brand)" />
        <rect x="8" y="32" width="8" height="50" rx="2" fill="#d6dce2" />
        <rect x="26" y="42" width="64" height="30" rx="4" fill="var(--brand-tint)" />
        {label(58, 55, 64)}
      </g>
    ),
    spray: (
      <g>
        <rect x="52" y="4" width="26" height="12" rx="3" fill="#8f9aa3" />
        <rect x="46" y="14" width="38" height="12" rx="4" fill="var(--brand)" />
        <rect x="40" y="24" width="50" height="72" rx="12" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="40" y="42" width="50" height="34" fill="var(--brand-tint)" />
        {label(65, 57, 50)}
      </g>
    ),
    sachet: (
      <g>
        <path d="M24 16 H106 V90 H24 Z" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <path d="M24 16 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l4 6" fill="none" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="24" y="36" width="82" height="34" fill="#ffe2c2" />
        {label(65, 51, 80)}
      </g>
    ),
    syrup: (
      <g>
        <rect x="50" y="4" width="30" height="14" rx="3" fill="var(--brand)" />
        <path d="M54 18 H76 V28 Q96 32 96 50 V92 Q96 96 92 96 H38 Q34 96 34 92 V50 Q34 32 54 28 Z" fill="#c98a4b" stroke="#a86e35" strokeWidth="1.5" />
        <rect x="36" y="48" width="58" height="34" fill="#fff" />
        {label(65, 62, 56)}
      </g>
    ),
    drops: (
      <g>
        <path d="M60 2 L70 2 L72 22 H58 Z" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="52" y="20" width="26" height="12" rx="3" fill="var(--brand)" />
        <rect x="44" y="30" width="42" height="66" rx="8" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="44" y="46" width="42" height="34" fill="var(--brand-tint)" />
        {label(65, 60, 40)}
        <path d="M104 56 q6 9 0 12 q-6 -3 0 -12z" fill="#7fb7e8" />
      </g>
    ),
    lotion: (
      <g>
        <rect x="54" y="2" width="22" height="16" rx="3" fill="var(--brand)" />
        <path d="M50 18 H80 Q92 22 92 36 V92 Q92 96 88 96 H42 Q38 96 38 92 V36 Q38 22 50 18 Z" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="38" y="44" width="54" height="34" fill="#fde3ea" />
        {label(65, 58, 52)}
      </g>
    ),
    box: (
      <g>
        <path d="M20 30 L40 14 H112 L92 30 Z" fill="#dfe8e6" stroke="#b9c2ca" strokeWidth="1.5" />
        <path d="M92 30 L112 14 V78 L92 94 Z" fill="#c9d6d3" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="20" y="30" width="72" height="64" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <rect x="20" y="46" width="72" height="32" fill="var(--brand-tint)" />
        {label(56, 59, 70)}
      </g>
    ),
    pack: (
      <g>
        <path d="M22 12 H108 L104 94 H26 Z" fill="#fff" stroke="#b9c2ca" strokeWidth="1.5" />
        <path d="M22 12 H108 V22 H22 Z" fill="var(--brand)" />
        <rect x="27" y="40" width="76" height="34" fill="#ffe9b8" />
        {label(65, 54, 74)}
      </g>
    ),
  };
  shapes.bottle = shapes.syrup; // liquids in a bottle (antiseptic, tonic) without tablets
  const shape = shapes[product.packType] ?? shapes.jar;
  return (
    <svg viewBox="0 0 130 100" width={width * 0.65} className="pack-art" role="img"
      aria-label={`${product.name}: ${product.packSize ?? amount}`}>
      {shape}
    </svg>
  );
}

/** A drawing of the actual pack: a foil strip with the right number of tablets, a bottle, a jar, a tube… */
export function MedicinePack({ product, width = 200 }) {
  if (!product) return null;
  if (!product.pill) return product.packType ? <OtherPack product={product} width={width} /> : null;
  return product.packType === "bottle" ? <Bottle product={product} width={width} /> : <Strip product={product} width={width} />;
}

/** "15 tablets" shown as 15 little tablets. */
export function PillCount({ product, max = 30 }) {
  const n = product.tabletsPerPack;
  return (
    <div className="pill-count" role="img" aria-label={`${n} tablets`}>
      {Array.from({ length: Math.min(n, max) }, (_, i) => (
        <svg key={i} viewBox="-11 -7 22 14" width="26" height="17" aria-hidden="true">
          <PillShape shape={product.pill.shape} color={product.pill.color} />
        </svg>
      ))}
      {n > max && <span className="pill-count-more">+{n - max} more</span>}
    </div>
  );
}
