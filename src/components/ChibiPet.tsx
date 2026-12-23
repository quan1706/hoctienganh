import React from 'react';
import type { PetMood, PetType } from '../types';

interface ChibiPetProps {
  petType: PetType;
  mood?: PetMood;
  equippedHat?: string | null;
  size?: number;
  className?: string;
}

export const ChibiPet: React.FC<ChibiPetProps> = ({
  petType,
  mood = 'happy',
  equippedHat = null,
  size = 180,
  className = '',
}) => {
  const palette =
    petType === 'mochi'
      ? { body: '#FFF9F0', earInner: '#FFB6C1', outline: '#4A3B47', accent: '#FFD6E0', belly: '#FFFFFF' }
      : petType === 'corgi'
      ? { body: '#F8B968', earInner: '#FFE3B8', outline: '#4A3728', accent: '#FFF6E8', belly: '#FFF9F0' }
      : { body: '#FCE7F3', earInner: '#F9A8D4', outline: '#4C364A', accent: '#FBCFE8', belly: '#FFFFFF' };

  const renderEyes = () => {
    if (mood === 'excited') {
      return (
        <>
          <path d="M 65 98 Q 73 88 81 98" fill="none" stroke={palette.outline} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M 119 98 Q 127 88 135 98" fill="none" stroke={palette.outline} strokeWidth="4.5" strokeLinecap="round" />
          <text x="48" y="84" fontSize="14">✨</text>
          <text x="140" y="84" fontSize="14">✨</text>
        </>
      );
    }
    if (mood === 'sleepy') {
      return (
        <>
          <path d="M 65 98 Q 73 105 81 98" fill="none" stroke={palette.outline} strokeWidth="4" strokeLinecap="round" />
          <path d="M 119 98 Q 127 105 135 98" fill="none" stroke={palette.outline} strokeWidth="4" strokeLinecap="round" />
          <text x="148" y="65" fontSize="16" fontWeight="bold" fill="#7C83FD">Z</text>
          <text x="160" y="52" fontSize="12" fontWeight="bold" fill="#A5A6F6">z</text>
        </>
      );
    }
    if (mood === 'hungry') {
      return (
        <>
          <circle cx="73" cy="96" r="8.5" fill={palette.outline} />
          <circle cx="70" cy="92" r="3" fill="#FFF" />
          <circle cx="76" cy="99" r="1.8" fill="#FFF" />
          <circle cx="127" cy="96" r="8.5" fill={palette.outline} />
          <circle cx="124" cy="92" r="3" fill="#FFF" />
          <circle cx="130" cy="99" r="1.8" fill="#FFF" />
          <path d="M 60 85 Q 72 80 82 86" fill="none" stroke={palette.outline} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M 118 86 Q 128 80 140 85" fill="none" stroke={palette.outline} strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    }
    if (mood === 'thinking') {
      return (
        <>
          <circle cx="73" cy="94" r="7.5" fill={palette.outline} />
          <circle cx="75" cy="91" r="2.6" fill="#FFF" />
          <circle cx="127" cy="94" r="7.5" fill={palette.outline} />
          <circle cx="129" cy="91" r="2.6" fill="#FFF" />
          <text x="150" y="64" fontSize="18" fontWeight="bold" fill="#FF8BA7">?</text>
        </>
      );
    }
    // happy default
    return (
      <>
        <circle cx="73" cy="95" r="8" fill={palette.outline} />
        <circle cx="70" cy="91.5" r="3" fill="#FFF" />
        <circle cx="76" cy="98" r="1.5" fill="#FFF" />
        <circle cx="127" cy="95" r="8" fill={palette.outline} />
        <circle cx="124" cy="91.5" r="3" fill="#FFF" />
        <circle cx="130" cy="98" r="1.5" fill="#FFF" />
      </>
    );
  };

  const renderMouth = () => {
    if (mood === 'excited') {
      return (
        <path
          d="M 90 107 Q 100 123 110 107 Z"
          fill="#FF7B9C"
          stroke={palette.outline}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
    }
    if (mood === 'hungry') {
      return <ellipse cx="100" cy="112" rx="6" ry="5" fill="#FF8BA7" stroke={palette.outline} strokeWidth="3" />;
    }
    if (mood === 'thinking') {
      return <path d="M 93 111 Q 100 107 107 111" fill="none" stroke={palette.outline} strokeWidth="3.2" strokeLinecap="round" />;
    }
    return (
      <path
        d="M 91 107 Q 95.5 113 100 108 Q 104.5 113 109 107"
        fill="none"
        stroke={palette.outline}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    );
  };

  const renderHat = () => {
    if (!equippedHat) return null;
    if (equippedHat === 'crown') {
      return (
        <g transform="translate(72, 16)">
          <path d="M 5 32 L 0 8 L 16 20 L 28 2 L 40 20 L 56 8 L 51 32 Z" fill="#FFD166" stroke="#8A5A00" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="28" cy="22" r="4" fill="#FF5D8F" />
        </g>
      );
    }
    if (equippedHat === 'wizard') {
      return (
        <g transform="translate(56, 4)">
          <ellipse cx="44" cy="40" rx="38" ry="10" fill="#6D5BD0" stroke="#36287D" strokeWidth="3" />
          <path d="M 20 38 L 46 2 L 68 38 Z" fill="#7C6AF0" stroke="#36287D" strokeWidth="3" strokeLinejoin="round" />
          <text x="38" y="30" fontSize="14">⭐</text>
        </g>
      );
    }
    if (equippedHat === 'grad') {
      return (
        <g transform="translate(54, 14)">
          <polygon points="46,4 90,19 46,34 2,19" fill="#2D3142" stroke="#111" strokeWidth="2.5" />
          <rect x="24" y="24" width="44" height="14" rx="4" fill="#3D4259" />
          <line x1="82" y1="21" x2="86" y2="40" stroke="#FFD166" strokeWidth="3" />
          <circle cx="86" cy="42" r="4" fill="#FFD166" />
        </g>
      );
    }
    if (equippedHat === 'bow') {
      return (
        <g transform="translate(68, 28)">
          <path d="M 32 16 L 8 4 Q 2 16 8 28 Z" fill="#FF5D8F" stroke="#7A1D3D" strokeWidth="2.5" />
          <path d="M 32 16 L 56 4 Q 62 16 56 28 Z" fill="#FF5D8F" stroke="#7A1D3D" strokeWidth="2.5" />
          <circle cx="32" cy="16" r="7" fill="#FF85A1" stroke="#7A1D3D" strokeWidth="2.5" />
        </g>
      );
    }
    if (equippedHat === 'shades') {
      return (
        <g transform="translate(54, 83)">
          <rect x="4" y="2" width="36" height="22" rx="7" fill="#1F2937" stroke="#111827" strokeWidth="3" />
          <rect x="52" y="2" width="36" height="22" rx="7" fill="#1F2937" stroke="#111827" strokeWidth="3" />
          <line x1="40" y1="10" x2="52" y2="10" stroke="#111827" strokeWidth="3.5" />
          <line x1="11" y1="8" x2="20" y2="8" stroke="#9CA3AF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="59" y1="8" x2="68" y2="8" stroke="#9CA3AF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }
    if (equippedHat === 'mini_cap') {
      return (
        <g transform="translate(56, 20)">
          <path d="M 16 28 C 16 6 72 6 72 28 Z" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="2.8" />
          <path d="M 14 27 Q 46 23 84 31 Q 62 38 14 29 Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="2.5" />
          <circle cx="44" cy="10" r="3.5" fill="#FDE68A" stroke="#1E3A8A" strokeWidth="2" />
        </g>
      );
    }
    if (equippedHat === 'scholar_glasses') {
      return (
        <g transform="translate(53, 81)">
          <circle cx="20" cy="14" r="15" fill="rgba(186, 230, 253, 0.35)" stroke="#D97706" strokeWidth="3" />
          <circle cx="74" cy="14" r="15" fill="rgba(186, 230, 253, 0.35)" stroke="#D97706" strokeWidth="3" />
          <path d="M 35 13 Q 47 8 59 13" fill="none" stroke="#D97706" strokeWidth="3" />
        </g>
      );
    }
    if (equippedHat === 'halo' || equippedHat === 'angel_wings') {
      return (
        <ellipse cx="100" cy="24" rx="30" ry="9" fill="none" stroke="#FFD166" strokeWidth="6" />
      );
    }
    return null;
  };

  return (
    <div
      className={`chibi-pet-wrapper ${mood === 'excited' ? 'chibi-jump' : 'chibi-float'} ${className}`}
      style={{ width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={`Chibi ${petType}`}>
        {/* Ground shadow */}
        <ellipse cx="100" cy="182" rx="48" ry="10" fill="rgba(74, 59, 71, 0.12)" />

        {/* Ears based on petType */}
        {petType === 'mochi' && (
          <>
            <path d="M 48 80 L 42 36 Q 42 30 50 34 L 82 56 Z" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M 52 70 L 49 44 L 72 58 Z" fill={palette.earInner} />
            <path d="M 152 80 L 158 36 Q 158 30 150 34 L 118 56 Z" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M 148 70 L 151 44 L 128 58 Z" fill={palette.earInner} />
          </>
        )}

        {petType === 'corgi' && (
          <>
            <path d="M 50 78 L 32 28 Q 34 20 46 26 L 84 54 Z" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M 52 68 L 42 38 L 73 56 Z" fill={palette.earInner} />
            <path d="M 150 78 L 168 28 Q 166 20 154 26 L 116 54 Z" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M 148 68 L 158 38 L 127 56 Z" fill={palette.earInner} />
          </>
        )}

        {petType === 'bunny' && (
          <>
            <ellipse cx="70" cy="36" rx="14" ry="32" transform="rotate(-12 70 36)" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" />
            <ellipse cx="70" cy="38" rx="7" ry="20" transform="rotate(-12 70 38)" fill={palette.earInner} />
            <ellipse cx="130" cy="36" rx="14" ry="32" transform="rotate(12 130 36)" fill={palette.body} stroke={palette.outline} strokeWidth="4.5" />
            <ellipse cx="130" cy="38" rx="7" ry="20" transform="rotate(12 130 38)" fill={palette.earInner} />
          </>
        )}

        {/* Chubby Chibi Body */}
        <path
          d="M 48 122 C 44 166 64 176 100 176 C 136 176 156 166 152 122 C 150 96 132 52 100 52 C 68 52 50 96 48 122 Z"
          fill={palette.body}
          stroke={palette.outline}
          strokeWidth="4.5"
        />

        {/* Cute white tummy / corgi chest patch */}
        <ellipse cx="100" cy="142" rx="32" ry="24" fill={palette.belly} opacity="0.92" />

        {/* Corgi white muzzle */}
        {petType === 'corgi' && (
          <ellipse cx="100" cy="110" rx="22" ry="15" fill="#FFF9F0" />
        )}

        {/* Cute tiny paws */}
        <ellipse cx="66" cy="144" rx="12" ry="9" fill={palette.body} stroke={palette.outline} strokeWidth="4" />
        <ellipse cx="134" cy="144" rx="12" ry="9" fill={palette.body} stroke={palette.outline} strokeWidth="4" />

        {/* Rosy cheeks */}
        <ellipse cx="58" cy="107" rx="9" ry="5.5" fill="#FF8BA7" opacity="0.55" />
        <ellipse cx="142" cy="107" rx="9" ry="5.5" fill="#FF8BA7" opacity="0.55" />

        {/* Whiskers for mochi cat */}
        {petType === 'mochi' && (
          <g stroke={palette.outline} strokeWidth="2.5" strokeLinecap="round" opacity="0.6">
            <line x1="36" y1="100" x2="50" y2="102" />
            <line x1="35" y1="109" x2="50" y2="108" />
            <line x1="164" y1="100" x2="150" y2="102" />
            <line x1="165" y1="109" x2="150" y2="108" />
          </g>
        )}

        {/* Cute little nose */}
        <ellipse cx="100" cy="102" rx="4" ry="2.8" fill={petType === 'corgi' ? '#4A3728' : '#FF7B9C'} />

        {/* Eyes & Mouth */}
        {renderEyes()}
        {renderMouth()}

        {/* Accessory / Hat */}
        {renderHat()}
      </svg>
    </div>
  );
};
