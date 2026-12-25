export function IranFlag() {
  return (
    <svg className="flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false">
      <rect width="24" height="5.34" fill="#239F40" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#DA0000" />
      <g fill="#DA0000">
        <path d="M12 5.15c.95 1.05.95 2.35 0 3.4-.95-1.05-.95-2.35 0-3.4Z" />
        <path d="M9.75 6.05c1.05.3 1.9 1.15 2.2 2.2-1.05-.3-1.9-1.15-2.2-2.2Z" />
        <path d="M14.25 6.05c-1.05.3-1.9 1.15-2.2 2.2 1.05-.3 1.9-1.15 2.2-2.2Z" />
        <rect x="10.85" y="10" width="2.3" height=".95" rx=".35" />
        <path d="M7.4 6.85h3.1M13.5 6.85h3.1" stroke="#DA0000" strokeWidth=".55" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function UsFlag() {
  return (
    <svg className="flag" viewBox="0 0 24 16" aria-hidden="true" focusable="false">
      <rect width="24" height="16" fill="#FFFFFF" />
      {[0, 2, 4, 6, 8, 10, 12].map((row) => (
        <rect key={row} y={(row * 16) / 13} width="24" height={16 / 13 + 0.02} fill="#D64550" />
      ))}
      <rect width="10.2" height="8.62" fill="#3C5BA9" />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3, 4].map((col) => (
          <circle
            key={`${row}-${col}`}
            cx={1.25 + col * 1.92 + (row % 2 === 1 ? 0.55 : 0)}
            cy={1.2 + row * 1.95}
            r="0.42"
            fill="#FFFFFF"
          />
        )),
      )}
    </svg>
  );
}
