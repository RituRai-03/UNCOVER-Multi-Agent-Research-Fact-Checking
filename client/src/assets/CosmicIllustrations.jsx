/**
 * UNCOVER - Custom Cosmic SVG Illustrations & Agent Emblems
 * Lightweight, responsive, accessible vector visuals for cosmic storytelling.
 */

export function StarfieldBackdrop() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
        background:
          'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(108, 155, 255, 0.14), transparent 70%), radial-gradient(ellipse 60% 45% at 85% 25%, rgba(157, 140, 255, 0.10), transparent 65%), #06080F'
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        style={{ opacity: 0.55 }}
      >
        <circle cx="120" cy="140" r="1.3" fill="#F4F6FB" />
        <circle cx="290" cy="80" r="1.8" fill="#D7FF3C" opacity="0.7" />
        <circle cx="460" cy="210" r="1.1" fill="#C5CEE0" />
        <circle cx="670" cy="95" r="1.5" fill="#6C9BFF" />
        <circle cx="840" cy="180" r="1.2" fill="#F4F6FB" />
        <circle cx="1020" cy="65" r="2" fill="#D7FF3C" opacity="0.65" />
        <circle cx="1220" cy="190" r="1.4" fill="#9D8CFF" />
        <circle cx="1360" cy="110" r="1.2" fill="#F4F6FB" />
        <circle cx="180" cy="490" r="1.4" fill="#6C9BFF" opacity="0.8" />
        <circle cx="520" cy="620" r="1.1" fill="#F4F6FB" />
        <circle cx="910" cy="540" r="1.6" fill="#C5CEE0" />
        <circle cx="1280" cy="660" r="1.4" fill="#D7FF3C" opacity="0.6" />
        <circle cx="340" cy="780" r="1.3" fill="#9D8CFF" />
        <circle cx="1080" cy="810" r="1.2" fill="#F4F6FB" />
      </svg>
    </div>
  );
}

export function CosmicAstronautHeroSvg() {
  return (
    <svg
      viewBox="0 0 520 460"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Cosmic research orbit illustration"
      style={{ width: '100%', maxWidth: 500, height: 'auto', display: 'block' }}
    >
      <defs>
        <radialGradient id="planetGlow" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#6C9BFF" />
          <stop offset="55%" stopColor="#1B2A52" />
          <stop offset="100%" stopColor="#0C1222" />
        </radialGradient>
        <radialGradient id="limeAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#D7FF3C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#D7FF3C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric Aura */}
      <circle cx="265" cy="225" r="190" fill="url(#limeAura)" />

      {/* Outer Orbit Ring */}
      <ellipse
        cx="260"
        cy="230"
        rx="215"
        ry="92"
        transform="rotate(-14 260 230)"
        stroke="rgba(197, 206, 224, 0.25)"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />

      {/* Inner Orbit Ring */}
      <ellipse
        cx="260"
        cy="230"
        rx="145"
        ry="60"
        transform="rotate(18 260 230)"
        stroke="rgba(108, 155, 255, 0.35)"
        strokeWidth="1.5"
      />

      {/* Secondary Moon */}
      <circle cx="430" cy="112" r="24" fill="#182342" stroke="#9D8CFF" strokeWidth="1.8" />
      <circle cx="423" cy="105" r="5" fill="rgba(157, 140, 255, 0.35)" />

      {/* Central Planet */}
      <circle cx="260" cy="240" r="88" fill="url(#planetGlow)" stroke="rgba(197, 206, 224, 0.35)" strokeWidth="1.5" />
      <path
        d="M180 250C215 268 300 264 342 232"
        stroke="#D7FF3C"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Floating Astronaut Explorer */}
      <g style={{ animation: 'floatGentle 5.5s ease-in-out infinite' }}>
        {/* Tether */}
        <path d="M225 180 C190 140, 170 155, 148 134" stroke="#D7FF3C" strokeWidth="1.6" strokeDasharray="4 4" />
        {/* Backpack */}
        <rect x="115" y="106" width="18" height="36" rx="6" fill="#1B2A52" stroke="#C5CEE0" strokeWidth="1.6" />
        {/* Torso */}
        <rect x="128" y="102" width="32" height="42" rx="12" fill="#F4F6FB" stroke="#0C1222" strokeWidth="1.5" />
        {/* Chest Beacon */}
        <rect x="137" y="114" width="14" height="10" rx="3" fill="#0C1222" />
        <circle cx="144" cy="119" r="3" fill="#D7FF3C" />
        {/* Helmet */}
        <circle cx="144" cy="86" r="19" fill="#F4F6FB" stroke="#0C1222" strokeWidth="1.5" />
        <rect x="132" y="77" width="24" height="15" rx="7" fill="#0C1222" stroke="#6C9BFF" strokeWidth="1.5" />
        {/* Visor Glint */}
        <path d="M137 81 L143 81" stroke="#D7FF3C" strokeWidth="2" strokeLinecap="round" />
        {/* Arms */}
        <path d="M128 112 L112 126" stroke="#F4F6FB" strokeWidth="8" strokeLinecap="round" />
        <path d="M160 112 L177 100" stroke="#F4F6FB" strokeWidth="8" strokeLinecap="round" />
        {/* Legs */}
        <path d="M136 144 L128 166" stroke="#F4F6FB" strokeWidth="9" strokeLinecap="round" />
        <path d="M152 144 L162 164" stroke="#F4F6FB" strokeWidth="9" strokeLinecap="round" />
      </g>

      {/* 4 Orbiting Agent Satellites */}
      <g>
        <circle cx="88" cy="274" r="18" fill="#0C1222" stroke="#6C9BFF" strokeWidth="2" />
        <text x="88" y="278" textAnchor="middle" fill="#6C9BFF" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700">01</text>

        <circle cx="388" cy="296" r="18" fill="#0C1222" stroke="#D7FF3C" strokeWidth="2" />
        <text x="388" y="300" textAnchor="middle" fill="#D7FF3C" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700">02</text>

        <circle cx="352" cy="144" r="18" fill="#0C1222" stroke="#9D8CFF" strokeWidth="2" />
        <text x="352" y="148" textAnchor="middle" fill="#9D8CFF" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700">03</text>

        <circle cx="248" cy="368" r="18" fill="#0C1222" stroke="#5CE0A0" strokeWidth="2" />
        <text x="248" y="372" textAnchor="middle" fill="#5CE0A0" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="700">04</text>
      </g>
    </svg>
  );
}

export function AgentEmblemSvg({ agentKey }) {
  if (agentKey === 'research') {
    return (
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="rgba(108, 155, 255, 0.14)" stroke="#6C9BFF" strokeWidth="1.6" />
        <circle cx="22" cy="22" r="8" stroke="#F4F6FB" strokeWidth="2.2" />
        <path d="M28 28L35 35" stroke="#6C9BFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (agentKey === 'factchecker') {
    return (
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="rgba(215, 255, 60, 0.12)" stroke="#D7FF3C" strokeWidth="1.6" />
        <path d="M24 11L35 16V24C35 30.5 30.5 35.5 24 38C17.5 35.5 13 30.5 13 24V16L24 11Z" stroke="#D7FF3C" strokeWidth="2" />
        <path d="M19 24L22.5 27.5L30 20" stroke="#F4F6FB" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (agentKey === 'conflict') {
    return (
      <svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="rgba(157, 140, 255, 0.14)" stroke="#9D8CFF" strokeWidth="1.6" />
        <path d="M15 18H33M28 13L33 18L28 23" stroke="#9D8CFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M33 30H15M20 25L15 30L20 35" stroke="#F4F6FB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" width="42" height="42" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="rgba(92, 224, 160, 0.14)" stroke="#5CE0A0" strokeWidth="1.6" />
      <rect x="15" y="13" width="18" height="22" rx="3" stroke="#5CE0A0" strokeWidth="2" />
      <path d="M19 20H29M19 25H29M19 30H25" stroke="#F4F6FB" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
