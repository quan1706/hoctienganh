import React from 'react';

export const PetRoomBgSvg: React.FC = () => {
  return (
    <svg
      className="pet-room-bg-svg"
      viewBox="0 0 560 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="roomWallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF5F8" />
          <stop offset="68%" stopColor="#FFF8F1" />
          <stop offset="100%" stopColor="#FDEEE4" />
        </linearGradient>
        <linearGradient id="roomFloorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F6E6D8" />
          <stop offset="100%" stopColor="#EEDAC8" />
        </linearGradient>
        <linearGradient id="windowSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D7F3FF" />
          <stop offset="100%" stopColor="#FFF6DC" />
        </linearGradient>
        <linearGradient id="sunBeamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF7C8" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#FFF7C8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#FFF7C8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="rugGrad" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#FFE4EF" />
          <stop offset="72%" stopColor="#FFD2E3" />
          <stop offset="100%" stopColor="#F8BCD4" />
        </radialGradient>
        <radialGradient id="petGroundShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8A5E73" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#8A5E73" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#8A5E73" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm pastel wall */}
      <rect x="0" y="0" width="560" height="216" fill="url(#roomWallGrad)" />

      {/* Subtle wallpaper dots */}
      <g fill="#F4D7E3" opacity="0.45">
        <circle cx="48" cy="44" r="3" />
        <circle cx="96" cy="78" r="2.5" />
        <circle cx="152" cy="40" r="3" />
        <circle cx="424" cy="46" r="2.8" />
        <circle cx="496" cy="64" r="3" />
        <circle cx="520" cy="118" r="2.5" />
      </g>

      {/* Cozy window (left) */}
      <g transform="translate(36, 30)">
        <rect x="0" y="0" width="118" height="114" rx="18" fill="#FFFFFF" stroke="#F0D8E2" strokeWidth="3" />
        <rect x="9" y="9" width="100" height="96" rx="12" fill="url(#windowSkyGrad)" />
        {/* Soft clouds */}
        <ellipse cx="42" cy="42" rx="18" ry="8" fill="#FFFFFF" opacity="0.88" />
        <ellipse cx="54" cy="39" rx="12" ry="7" fill="#FFFFFF" opacity="0.88" />
        <ellipse cx="82" cy="66" rx="14" ry="6" fill="#FFFFFF" opacity="0.72" />
        {/* Window mullions */}
        <line x1="59" y1="9" x2="59" y2="105" stroke="#FFFFFF" strokeWidth="4" />
        <line x1="9" y1="57" x2="109" y2="57" stroke="#FFFFFF" strokeWidth="4" />
        {/* Window sill */}
        <rect x="-8" y="108" width="134" height="11" rx="5.5" fill="#F9E5D8" stroke="#E8CEBE" strokeWidth="1.5" />
      </g>

      {/* Diagonal warm sunlight beam */}
      <polygon points="48,136 144,136 332,296 154,296" fill="url(#sunBeamGrad)" />

      {/* Small wall shelf & framed decor (right) */}
      <g transform="translate(416, 48)">
        <rect x="20" y="0" width="54" height="44" rx="10" fill="#FFFFFF" stroke="#F0D8E2" strokeWidth="2.5" />
        <rect x="27" y="7" width="40" height="30" rx="6" fill="#EEF9FF" />
        <circle cx="55" cy="18" r="5" fill="#FFD166" />
        <path d="M 27 37 L 41 22 L 51 31 L 58 25 L 67 37 Z" fill="#9EDAC7" />
        {/* Floating shelf */}
        <rect x="4" y="64" width="90" height="8" rx="4" fill="#EBD2BE" />
        {/* Tiny books on shelf */}
        <rect x="16" y="47" width="10" height="17" rx="2.5" fill="#FF9EB8" />
        <rect x="28" y="50" width="9" height="14" rx="2.5" fill="#9B8CFF" />
        <rect x="39" y="45" width="11" height="19" rx="2.5" fill="#63D2C4" />
      </g>

      {/* Baseboard & wooden floor */}
      <rect x="0" y="206" width="560" height="10" fill="#FFFDFB" />
      <line x1="0" y1="216" x2="560" y2="216" stroke="#E7D1BE" strokeWidth="1.5" />
      <rect x="0" y="216" width="560" height="84" fill="url(#roomFloorGrad)" />
      {/* Subtle floor plank lines */}
      <line x1="0" y1="244" x2="560" y2="244" stroke="#E3C9B4" strokeWidth="1" opacity="0.6" />
      <line x1="0" y1="274" x2="560" y2="274" stroke="#E3C9B4" strokeWidth="1" opacity="0.5" />

      {/* Cozy round pastel rug under pet */}
      <ellipse cx="280" cy="252" rx="146" ry="30" fill="url(#rugGrad)" stroke="#FFF7FA" strokeWidth="3" />
      <ellipse cx="280" cy="252" rx="124" ry="22" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 6" opacity="0.7" />

      {/* Soft ground shadow directly under ChibiPet */}
      <ellipse cx="280" cy="249" rx="68" ry="14" fill="url(#petGroundShadow)" />

      {/* Small potted plant (bottom right) */}
      <g transform="translate(462, 168)">
        {/* Leaves */}
        <path d="M 28 48 C 14 34 8 18 18 10 C 28 16 32 32 30 48 Z" fill="#63C7A6" />
        <path d="M 32 48 C 46 32 54 16 44 8 C 34 14 30 30 31 48 Z" fill="#4BB594" />
        <path d="M 30 46 C 24 26 26 8 31 2 C 37 10 37 28 31 46 Z" fill="#7BD6B7" />
        {/* Terracotta pastel pot */}
        <path d="M 14 48 L 46 48 L 41 74 Q 40 78 36 78 L 24 78 Q 20 78 19 74 Z" fill="#F2A98A" />
        <rect x="11" y="44" width="38" height="8" rx="4" fill="#F7BA9F" />
        <ellipse cx="30" cy="80" rx="16" ry="4" fill="#C9A890" opacity="0.35" />
      </g>
    </svg>
  );
};
