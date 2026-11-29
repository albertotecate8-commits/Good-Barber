/** Ilustraciones simples (SVG propio, sin fotos de terceros). */
export function CameraArt({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <ellipse cx="48" cy="86" rx="26" ry="5" fill="#dfe5ee" />
      <rect x="30" y="62" width="36" height="20" rx="10" fill="#f4f6fa" stroke="#c9d2de" />
      <circle cx="48" cy="40" r="28" fill="#fbfcfe" stroke="#c9d2de" strokeWidth="1.5" />
      <circle cx="48" cy="44" r="15" fill="#1c2129" />
      <circle cx="48" cy="44" r="8" fill="#2f80ed" opacity="0.85" />
      <circle cx="44" cy="40" r="3" fill="#ffffff" opacity="0.8" />
      <circle cx="48" cy="21" r="2" fill="#9aa6b6" />
    </svg>
  );
}

export function ChairArt({ size = 80 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <ellipse cx="48" cy="88" rx="24" ry="4" fill="#dfe5ee" />
      <rect x="30" y="10" width="36" height="38" rx="12" fill="#1c2129" />
      <rect x="26" y="46" width="44" height="14" rx="7" fill="#2b313b" />
      <rect x="20" y="40" width="8" height="18" rx="4" fill="#9aa6b6" />
      <rect x="68" y="40" width="8" height="18" rx="4" fill="#9aa6b6" />
      <rect x="45" y="60" width="6" height="18" fill="#9aa6b6" />
      <rect x="32" y="78" width="32" height="6" rx="3" fill="#c0c9d6" />
    </svg>
  );
}

export function TableArt({ size = 80 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden>
      <ellipse cx="48" cy="88" rx="30" ry="4" fill="#dfe5ee" />
      <rect x="12" y="36" width="72" height="10" rx="5" fill="#f4f6fa" stroke="#c9d2de" />
      <rect x="18" y="46" width="6" height="38" rx="3" fill="#9aa6b6" />
      <rect x="72" y="46" width="6" height="38" rx="3" fill="#9aa6b6" />
      <circle cx="36" cy="30" r="5" fill="#e9a7c4" />
      <rect x="52" y="22" width="5" height="14" rx="2" fill="#2f80ed" />
      <rect x="60" y="26" width="5" height="10" rx="2" fill="#d98bb0" />
    </svg>
  );
}
