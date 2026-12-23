import React from 'react';

function WelcomeIllustration() {
  return (
    <svg
      viewBox="0 0 540 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-100 h-auto"
      role="img"
      aria-label="Illustration of personal and family management cards"
    >
      <circle cx="270" cy="210" r="185" fill="#3454D1" fillOpacity="0.08" />
      <circle cx="270" cy="210" r="135" fill="#6C63FF" fillOpacity="0.08" />

      {/* Main dashboard card */}
      <rect x="115" y="75" width="310" height="265" rx="22" fill="#FFFFFF" stroke="#E5E9F2" strokeWidth="2" />
      <rect x="140" y="102" width="110" height="14" rx="7" fill="#3454D1" />
      <rect x="140" y="124" width="165" height="9" rx="4.5" fill="#D8DFEE" />

      {/* Home badge top-right */}
      <rect x="355" y="96" width="44" height="44" rx="12" fill="#3454D1" fillOpacity="0.12" />
      <path
        d="M367 119L377 110L387 119V127C387 127.8 386.3 128.5 385.5 128.5H368.5C367.7 128.5 367 127.8 367 127V119Z"
        fill="#3454D1"
      />

      {/* Row 1: Bill paid */}
      <rect x="140" y="155" width="260" height="48" rx="12" fill="#F5F7FB" />
      <circle cx="166" cy="179" r="14" fill="#28A745" fillOpacity="0.18" />
      <path d="M161 179L165 183L172 175" stroke="#28A745" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="190" y="169" width="115" height="9" rx="4.5" fill="#202124" fillOpacity="0.78" />
      <rect x="190" y="184" width="75" height="7" rx="3.5" fill="#A0A8BA" />
      <rect x="330" y="170" width="54" height="18" rx="9" fill="#28A745" fillOpacity="0.16" />

      {/* Row 2: Reminder */}
      <rect x="140" y="213" width="260" height="48" rx="12" fill="#F5F7FB" />
      <circle cx="166" cy="237" r="14" fill="#FFC107" fillOpacity="0.25" />
      <circle cx="166" cy="237" r="5" fill="#D39E00" />
      <rect x="190" y="227" width="130" height="9" rx="4.5" fill="#202124" fillOpacity="0.78" />
      <rect x="190" y="242" width="90" height="7" rx="3.5" fill="#A0A8BA" />
      <rect x="330" y="228" width="54" height="18" rx="9" fill="#FFC107" fillOpacity="0.28" />

      {/* Row 3: Vehicle & docs */}
      <rect x="140" y="271" width="260" height="48" rx="12" fill="#F5F7FB" />
      <circle cx="166" cy="295" r="14" fill="#6C63FF" fillOpacity="0.2" />
      <rect x="160" y="289" width="12" height="12" rx="3" fill="#6C63FF" />
      <rect x="190" y="285" width="120" height="9" rx="4.5" fill="#202124" fillOpacity="0.78" />
      <rect x="190" y="300" width="84" height="7" rx="3.5" fill="#A0A8BA" />
      <rect x="330" y="286" width="54" height="18" rx="9" fill="#3454D1" fillOpacity="0.14" />

      {/* Floating Family Card left */}
      <rect x="42" y="195" width="132" height="82" rx="16" fill="#FFFFFF" stroke="#E5E9F2" strokeWidth="2" />
      <circle cx="72" cy="227" r="14" fill="#3454D1" />
      <circle cx="94" cy="227" r="14" fill="#6C63FF" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="116" cy="227" r="14" fill="#28A745" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="58" y="252" width="96" height="8" rx="4" fill="#D8DFEE" />

      {/* Floating Expenses Card right */}
      <rect x="366" y="110" width="138" height="96" rx="16" fill="#FFFFFF" stroke="#E5E9F2" strokeWidth="2" />
      <rect x="384" y="128" width="66" height="8" rx="4" fill="#A0A8BA" />
      <rect x="384" y="176" width="16" height="16" rx="4" fill="#3454D1" fillOpacity="0.35" />
      <rect x="408" y="160" width="16" height="32" rx="4" fill="#3454D1" fillOpacity="0.65" />
      <rect x="432" y="148" width="16" height="44" rx="4" fill="#6C63FF" />
      <rect x="456" y="166" width="16" height="26" rx="4" fill="#28A745" />
      <rect x="480" y="156" width="10" height="36" rx="4" fill="#3454D1" />

      {/* Floating Health pill bottom-right */}
      <rect x="348" y="308" width="142" height="58" rx="16" fill="#FFFFFF" stroke="#E5E9F2" strokeWidth="2" />
      <circle cx="378" cy="337" r="16" fill="#DC3545" fillOpacity="0.14" />
      <path d="M378 329V345M370 337H386" stroke="#DC3545" strokeWidth="3" strokeLinecap="round" />
      <rect x="404" y="328" width="68" height="8" rx="4" fill="#202124" fillOpacity="0.78" />
      <rect x="404" y="342" width="48" height="6" rx="3" fill="#A0A8BA" />
    </svg>
  );
}

export default WelcomeIllustration;
