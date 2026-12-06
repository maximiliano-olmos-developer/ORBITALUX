// Original mark: a planet-sized dot circled by two crossing orbits. No third-party marks.
export function Logo({ size = 32, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg className={spin ? 'orbit' : undefined} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Orbital Intelligence">
      <defs>
        <linearGradient id="oi-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b6cff" /><stop offset="1" stopColor="#2dd4bf" />
        </linearGradient>
      </defs>
      <g className="ring">
        <ellipse cx="32" cy="32" rx="27" ry="10" fill="none" stroke="url(#oi-g)" strokeWidth="3" transform="rotate(-28 32 32)" />
        <ellipse cx="32" cy="32" rx="27" ry="10" fill="none" stroke="#3b6cff" strokeOpacity=".45" strokeWidth="2" transform="rotate(32 32 32)" />
        <circle cx="55" cy="21" r="3.2" fill="#2dd4bf" />
      </g>
      <circle cx="32" cy="32" r="9" fill="url(#oi-g)" />
    </svg>
  );
}
