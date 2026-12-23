import React, { useId } from 'react';

interface HomeEsimIllustrationProps {
  className?: string;
}

/**
 * Minimal vector illustration representing smartphone eSIM setup,
 * mobile network signal reception, and structured diagnostic checks.
 */
export const HomeEsimIllustration: React.FC<HomeEsimIllustrationProps> = ({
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
        Smartphone connected to an eSIM chip with active network signal and diagnostic status checks
      </title>

      {/* Subtle neutral backdrop stage */}
      <circle cx="160" cy="100" r="82" fill="#E8F2EF" />
      <path
        d="M52 172H268"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="3 5"
      />

      {/* Diagnostic signal indicator pill (top left) */}
      <rect
        x="24"
        y="48"
        width="64"
        height="30"
        rx="7"
        fill="#FFFFFF"
        stroke="#182635"
        strokeWidth="1.75"
      />
      <circle cx="38" cy="63" r="6" fill="#087E78" />
      <path
        d="M35.5 63L37.3 64.8L40.8 61.2"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M50 60H77M50 66H69"
        stroke="#536273"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Connector between diagnostic pill and smartphone */}
      <path
        d="M88 63H100"
        stroke="#087E78"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />

      {/* Smartphone device chassis */}
      <rect
        x="100"
        y="20"
        width="92"
        height="152"
        rx="14"
        fill="#FFFFFF"
        stroke="#182635"
        strokeWidth="2"
      />
      {/* Top earpiece speaker */}
      <rect x="134" y="29" width="24" height="3.5" rx="1.75" fill="#536273" />

      {/* Smartphone display */}
      <rect
        x="109"
        y="38"
        width="74"
        height="122"
        rx="7"
        fill="#F5F6F3"
        stroke="#536273"
        strokeWidth="1.25"
      />

      {/* Signal bars inside device screen */}
      <rect x="117" y="54" width="4" height="6" rx="1.5" fill="#087E78" />
      <rect x="123.5" y="51" width="4" height="9" rx="1.5" fill="#087E78" />
      <rect x="130" y="48" width="4" height="12" rx="1.5" fill="#087E78" />
      <rect x="136.5" y="45" width="4" height="15" rx="1.5" fill="#536273" />
      <path
        d="M150 54H174"
        stroke="#536273"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Diagnostic result card inside phone */}
      <rect
        x="116"
        y="68"
        width="60"
        height="42"
        rx="6"
        fill="#FFFFFF"
        stroke="#536273"
        strokeWidth="1.25"
      />
      <circle cx="129" cy="83" r="6.5" fill="#E8F2EF" stroke="#087E78" strokeWidth="1.5" />
      <path
        d="M126.5 83L128.3 84.8L131.8 81.2"
        stroke="#087E78"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M141 80H168M141 86H162"
        stroke="#182635"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M123 99H167"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Active eSIM line status bar inside phone */}
      <rect
        x="116"
        y="118"
        width="60"
        height="30"
        rx="6"
        fill="#FFFFFF"
        stroke="#087E78"
        strokeWidth="1.5"
      />
      <rect x="123" y="126" width="14" height="14" rx="3" fill="#E8F2EF" stroke="#087E78" strokeWidth="1.25" />
      <path
        d="M143 130H168M143 136H160"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Mobile network signal arcs (top right) */}
      <circle cx="246" cy="54" r="5" fill="#087E78" />
      <path
        d="M235 45.5C229 51 229 60 235 65.5"
        stroke="#087E78"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M227.5 39C218.5 47.5 218.5 63.5 227.5 72"
        stroke="#087E78"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M220 32.5C208 44 208 67 220 78.5"
        stroke="#536273"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="2 3"
      />

      {/* Dashed data link between smartphone and eSIM chip */}
      <path
        d="M192 133H212"
        stroke="#087E78"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />
      <circle cx="192" cy="133" r="2.75" fill="#087E78" />

      {/* eSIM chip card (bottom right) with notched corner */}
      <path
        d="M220 102H272L286 116V156C286 160.418 282.418 164 278 164H220C215.582 164 212 160.418 212 156V110C212 105.582 215.582 102 220 102Z"
        fill="#FFFFFF"
        stroke="#182635"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* eSIM metallic contact pad */}
      <rect
        x="227"
        y="117"
        width="44"
        height="32"
        rx="4"
        fill="#E8F2EF"
        stroke="#087E78"
        strokeWidth="1.5"
      />
      <path
        d="M242 117V149M256 117V149M227 128H242M256 128H271M227 138H242M256 138H271M242 133H256"
        stroke="#087E78"
        strokeWidth="1.35"
        strokeLinecap="round"
      />

      {/* Verified badge on eSIM */}
      <circle cx="282" cy="108" r="10" fill="#087E78" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M278.2 108.2L280.8 110.8L285.8 105.8"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
