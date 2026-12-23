import React, { useId } from 'react';

interface TravelReadinessIllustrationProps {
  className?: string;
}

/**
 * Minimal vector illustration representing international travel readiness:
 * a globe, flight trajectory with airplane, and connected smartphone.
 */
export const TravelReadinessIllustration: React.FC<TravelReadinessIllustrationProps> = ({
  className = '',
}) => {
  const titleId = useId();

  return (
    <svg
      viewBox="0 0 320 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-labelledby={titleId}
      className={`w-full h-auto block ${className}`.trim()}
    >
      <title id={titleId}>
        Globe, airplane route, and connected smartphone representing international travel eSIM readiness
      </title>

      {/* Subtle neutral backdrop stage matching Home illustration */}
      <circle cx="160" cy="100" r="82" fill="#E8F2EF" />
      <path
        d="M44 172H276"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="3 5"
      />

      {/* World globe */}
      <circle
        cx="116"
        cy="112"
        r="54"
        fill="#FFFFFF"
        stroke="#182635"
        strokeWidth="2"
      />

      {/* Subtle stylized continent shapes */}
      <path
        d="M84 86C94 82 104 88 102 98C100 106 88 110 82 104C77 99 78 89 84 86Z"
        fill="#E8F2EF"
        stroke="#087E78"
        strokeWidth="1.25"
      />
      <path
        d="M126 76C139 74 150 83 148 94C146 102 135 104 128 99C121 94 119 78 126 76Z"
        fill="#E8F2EF"
        stroke="#087E78"
        strokeWidth="1.25"
      />
      <path
        d="M108 118C122 115 134 124 131 136C128 146 113 149 104 142C98 136 99 120 108 118Z"
        fill="#E8F2EF"
        stroke="#087E78"
        strokeWidth="1.25"
      />

      {/* Latitude and longitude lines */}
      <ellipse
        cx="116"
        cy="112"
        rx="25"
        ry="54"
        stroke="#536273"
        strokeWidth="1.2"
      />
      <path d="M62 112H170" stroke="#536273" strokeWidth="1.2" />
      <path d="M72 86H160" stroke="#536273" strokeWidth="1.1" strokeDasharray="3 3" />
      <path d="M72 138H160" stroke="#536273" strokeWidth="1.1" strokeDasharray="3 3" />

      {/* Home origin node and destination arrival node */}
      <circle cx="88" cy="126" r="4.5" fill="#182635" />
      <circle cx="152" cy="84" r="5.5" fill="#FFFFFF" stroke="#087E78" strokeWidth="2" />
      <circle cx="152" cy="84" r="2.2" fill="#087E78" />

      {/* International flight path arc */}
      <path
        d="M91 122C106 72 146 42 204 54"
        stroke="#087E78"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />

      {/* Minimal geometric airplane along trajectory */}
      <g transform="translate(154 44) rotate(-8)">
        <path
          d="M-16 0L-4 -3L6 -13L11 -13L5 -2L16 -1L20 -6H23L20 0L23 6H20L16 1L5 2L11 13L6 13L-4 3L-16 0Z"
          fill="#FFFFFF"
          stroke="#182635"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M-10 0H12"
          stroke="#087E78"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      {/* Signal handshake arcs linking destination node to connected phone */}
      <path
        d="M190 96C196 90 205 90 211 96"
        stroke="#087E78"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M184 90C194 80 207 80 217 90"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="200.5" cy="103" r="2.5" fill="#087E78" />

      {/* Connected smartphone (right) */}
      <rect
        x="212"
        y="62"
        width="68"
        height="112"
        rx="12"
        fill="#FFFFFF"
        stroke="#182635"
        strokeWidth="2"
      />
      <rect x="236" y="70" width="20" height="3" rx="1.5" fill="#536273" />
      <rect
        x="220"
        y="78"
        width="52"
        height="86"
        rx="6"
        fill="#F5F6F3"
        stroke="#536273"
        strokeWidth="1.25"
      />

      {/* Signal & roaming status inside connected phone */}
      <rect x="227" y="90" width="3.5" height="5" rx="1" fill="#087E78" />
      <rect x="232.5" y="87.5" width="3.5" height="7.5" rx="1" fill="#087E78" />
      <rect x="238" y="85" width="3.5" height="10" rx="1" fill="#087E78" />
      <rect x="243.5" y="82.5" width="3.5" height="12.5" rx="1" fill="#087E78" />
      <path
        d="M253 91H265"
        stroke="#536273"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Travel SIM line card on screen */}
      <rect
        x="226"
        y="102"
        width="40"
        height="26"
        rx="4"
        fill="#FFFFFF"
        stroke="#087E78"
        strokeWidth="1.4"
      />
      <path
        d="M232 111H258M232 118H250"
        stroke="#182635"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Secondary SIM line row on screen */}
      <rect
        x="226"
        y="134"
        width="40"
        height="22"
        rx="4"
        fill="#FFFFFF"
        stroke="#536273"
        strokeWidth="1.2"
      />
      <circle cx="234" cy="145" r="3" fill="#E8F2EF" stroke="#536273" strokeWidth="1.2" />
      <path
        d="M242 145H258"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Travel readiness confirmation badge */}
      <circle cx="278" cy="68" r="10" fill="#087E78" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M274.2 68.2L276.8 70.8L281.8 65.8"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
