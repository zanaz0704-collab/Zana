import React from 'react';

interface FlagProps {
  className?: string;
}

/**
 * Authentic Kurdistan Flag (ئاڵای کوردستان):
 * Red, White, Green horizontal stripes with a golden 21-ray sun centered.
 */
export const KurdistanFlag: React.FC<FlagProps> = ({ className = 'w-7 h-5' }) => {
  // Build a crisp 21-pointed golden sun starburst path centered at (45, 30)
  const rays = 21;
  const cx = 45;
  const cy = 30;
  const outerR = 13.5;
  const innerR = 6.2;
  const points: string[] = [];
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / rays - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <svg
      viewBox="0 0 90 60"
      className={`rounded-[3px] shadow-sm ring-1 ring-black/15 shrink-0 ${className}`}
      role="img"
      aria-label="Kurdistan Flag"
    >
      <rect width="90" height="20" y="0" fill="#ED2024" />
      <rect width="90" height="20" y="20" fill="#FFFFFF" />
      <rect width="90" height="20" y="40" fill="#278E43" />
      <polygon points={points.join(' ')} fill="#FEBD11" />
      <circle cx={cx} cy={cy} r="5.6" fill="#FEBD11" />
    </svg>
  );
};

/**
 * Minimalist geometric logo mark representing "EZ" and a structural arch.
 */
export const EZLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ez-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7B2CBF" />
        <stop offset="65%" stopColor="#9D4EDD" />
        <stop offset="100%" stopColor="#00F5D4" />
      </linearGradient>
    </defs>
    <rect
      x="2"
      y="2"
      width="36"
      height="36"
      rx="10"
      fill="url(#ez-grad)"
      fillOpacity="0.14"
      stroke="url(#ez-grad)"
      strokeWidth="1.5"
    />
    {/* Structural arch */}
    <path
      d="M8.5 29 V21 A11.5 11.5 0 0 1 31.5 21 V29"
      fill="none"
      stroke="url(#ez-grad)"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <text
      x="20"
      y="26.5"
      textAnchor="middle"
      fill="currentColor"
      fontSize="12"
      fontWeight="800"
      fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
      letterSpacing="-0.5"
    >
      EZ
    </text>
  </svg>
);

/**
 * Architectural structural blueprint artwork rendered cleanly inside the Hero portrait slot
 * whenever the site owner has not uploaded a custom portrait photo yet.
 */
export const HeroPortraitArt: React.FC<{ caption: string }> = ({ caption }) => (
  <div className="relative w-full h-full min-h-[360px] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#140B29] via-[#1C1140] to-[#0B1F2E] text-white p-8">
    <svg
      viewBox="0 0 400 460"
      className="absolute inset-0 w-full h-full opacity-55"
      aria-hidden="true"
    >
      <defs>
        <pattern id="cad-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(157,78,221,0.22)" strokeWidth="0.7" />
        </pattern>
        <linearGradient id="truss-line" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9D4EDD" />
          <stop offset="100%" stopColor="#00F5D4" />
        </linearGradient>
      </defs>
      <rect width="400" height="460" fill="url(#cad-grid)" />
      {/* Structural arch elevation */}
      <path
        d="M50 380 V200 A150 150 0 0 1 350 200 V380"
        fill="none"
        stroke="url(#truss-line)"
        strokeWidth="2.2"
      />
      <path
        d="M80 380 V205 A120 120 0 0 1 320 205 V380"
        fill="none"
        stroke="rgba(0,245,212,0.35)"
        strokeWidth="1.2"
        strokeDasharray="6 6"
      />
      {/* Isometric structural truss geometry */}
      <g stroke="rgba(196,181,253,0.45)" strokeWidth="1">
        <line x1="50" y1="310" x2="350" y2="310" />
        <line x1="70" y1="250" x2="330" y2="250" />
        <line x1="120" y1="120" x2="280" y2="120" />
        <line x1="120" y1="120" x2="200" y2="250" />
        <line x1="280" y1="120" x2="200" y2="250" />
        <line x1="200" y1="50" x2="200" y2="380" strokeDasharray="4 4" stroke="rgba(0,245,212,0.4)" />
      </g>
      <circle cx="200" cy="200" r="78" fill="rgba(123,44,191,0.22)" stroke="url(#truss-line)" strokeWidth="1.6" />
      <circle cx="200" cy="200" r="5" fill="#00F5D4" opacity="0.8" />
      {/* Base footing lines */}
      <line x1="28" y1="380" x2="372" y2="380" stroke="#00F5D4" strokeWidth="1.8" strokeOpacity="0.65" />
      <line x1="36" y1="392" x2="364" y2="392" stroke="rgba(157,78,221,0.5)" strokeWidth="1" />
    </svg>

    <div className="relative z-10 flex flex-col items-center text-center gap-4">
      <div className="w-28 h-28 rounded-3xl bg-white/8 border border-white/20 backdrop-blur-md flex items-center justify-center shadow-[0_0_50px_rgba(123,44,191,0.35)]">
        <span className="text-4xl font-extrabold tracking-tight bg-gradient-to-br from-white via-purple-200 to-[#00F5D4] bg-clip-text text-transparent font-sans">
          EZ
        </span>
      </div>
      <div className="space-y-1">
        <p className="text-xl font-bold tracking-tight text-white">Eng. Zana</p>
        <p className="text-xs text-[#C7C1E3] font-mono tracking-wide">@eng.zana_</p>
      </div>
      <p className="text-xs text-[#A8A2C5] max-w-[220px] leading-relaxed">{caption}</p>
    </div>
  </div>
);

/**
 * Clean architectural blueprint artwork for the About visual card before an owner photo is uploaded.
 */
export const AboutVisualArt: React.FC = () => (
  <div className="relative w-full h-full min-h-[240px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-900 text-white p-6">
    <svg viewBox="0 0 360 240" className="w-full h-full max-w-[340px]" aria-hidden="true">
      <defs>
        <linearGradient id="beam-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9D4EDD" />
          <stop offset="100%" stopColor="#00F5D4" />
        </linearGradient>
      </defs>
      {/* Retaining wall cross-section schematic */}
      <path
        d="M80 190 L280 190 L280 164 L165 164 L152 46 L128 46 L128 164 L80 164 Z"
        fill="rgba(157,78,221,0.18)"
        stroke="url(#beam-grad)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Rebar steel lines */}
      <path
        d="M142 56 L154 176 L268 176"
        fill="none"
        stroke="#00F5D4"
        strokeWidth="2"
        strokeDasharray="6 3"
      />
      {/* Lateral earth pressure arrows */}
      <g stroke="rgba(255,255,255,0.65)" strokeWidth="1.4">
        <line x1="255" y1="76" x2="174" y2="76" />
        <line x1="268" y1="106" x2="176" y2="106" />
        <line x1="282" y1="136" x2="178" y2="136" />
      </g>
      <polygon points="168,76 177,72 177,80" fill="#00F5D4" />
      <polygon points="170,106 179,102 179,110" fill="#00F5D4" />
      <polygon points="172,136 181,132 181,140" fill="#00F5D4" />
      <text x="140" y="216" textAnchor="middle" fill="#C7C1E3" fontSize="11" fontFamily="'JetBrains Mono', monospace">
        CANTILEVER RETAINING WALL · UoD
      </text>
    </svg>
  </div>
);
