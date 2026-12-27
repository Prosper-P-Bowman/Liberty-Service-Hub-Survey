const PALETTES = [
  ["#c4b5fd", "#93c5fd", "#a7f3d0"],
  ["#fbcfe8", "#c4b5fd", "#fde68a"],
  ["#99f6e4", "#a5b4fc", "#fbcfe8"],
  ["#fed7aa", "#fca5a5", "#c4b5fd"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Decorative per-survey artwork derived from its id. */
export function SurveyArt({ seed, className = "" }: { seed: string; className?: string }) {
  const h = hash(seed);
  const [a, b, c] = PALETTES[h % PALETTES.length];
  const gid = `g${h}`;
  return (
    <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="200" height="110" fill={`url(#${gid})`} />
      <path d={`M0 ${70 + (h % 20)} C 50 ${40 + (h % 30)}, 110 ${100 - (h % 25)}, 200 ${55 + (h % 20)} L200 110 L0 110 Z`} fill={c} opacity="0.75" />
      <circle cx={150 - (h % 50)} cy={30 + (h % 20)} r={18 + (h % 10)} fill="#fff" opacity="0.35" />
    </svg>
  );
}
