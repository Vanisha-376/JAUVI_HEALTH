import React from 'react';

interface JauviLogoProps {
  size?: number;
  showText?: boolean;
  darkBg?: boolean;
  subtitle?: string;
}

/**
 * Original provisional logo for JAUVI HEALTH — "VISION OF CARE".
 * Combines:
 *  - Abstract human eye contour
 *  - Golden circular iris representing awareness (#E9B949)
 *  - Protective deep teal curve representing care & healthcare (#087F8C)
 */
export const JauviLogo: React.FC<JauviLogoProps> = ({
  size = 40,
  showText = true,
  darkBg = false,
  subtitle,
}) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="JAUVI HEALTH logo"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={darkBg ? '#1D3A5B' : '#FFFFFF'}
          stroke={darkBg ? '#2B4E75' : '#DDE6EC'}
          strokeWidth="2"
        />
        {/* Protective Teal Care Curve (outer arc cradling the eye) */}
        <path
          d="M11 33C15.5 45.5 23.8 51.5 32.5 51.5C43.2 51.5 50.8 44.5 54 33"
          stroke="#087F8C"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Abstract Human Eye Outline */}
        <path
          d="M12 31C17.2 21.8 24.4 17 32 17C39.6 17 46.8 21.8 52 31C46.8 39.2 39.6 43.5 32 43.5C24.4 43.5 17.2 39.2 12 31Z"
          fill={darkBg ? '#142B45' : '#F5F8FA'}
          stroke="#087F8C"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Soft Gold Awareness Iris */}
        <circle cx="32" cy="30.2" r="8.2" fill="#E9B949" />
        {/* Dark Navy Pupil */}
        <circle cx="32" cy="30.2" r="3.8" fill="#142B45" />
        {/* Specular highlight */}
        <circle cx="34.8" cy="27.5" r="1.5" fill="#FFFFFF" />
      </svg>
      {showText && (
        <div className="leading-tight min-w-0">
          <div
            className={`font-display font-extrabold tracking-tight text-base ${
              darkBg ? 'text-white' : 'text-[#142B45]'
            }`}
          >
            JAUVI <span className="text-[#087F8C]">HEALTH</span>
          </div>
          <div
            className={`text-[10px] font-semibold tracking-widest uppercase truncate ${
              darkBg ? 'text-[#CFE6EA]' : 'text-[#52677C]'
            }`}
          >
            {subtitle ?? 'Vision of Care'}
          </div>
        </div>
      )}
    </div>
  );
};
