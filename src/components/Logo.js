import React from 'react';

function Logo({ size = 36, showText = true, textClass = '' }) {
  return (
    <span className="d-inline-flex align-items-center gap-2 text-decoration-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="url(#laLogoGrad)" />
        <path
          d="M11 20.8L20 12.5L29 20.8V28.5C29 29.3284 28.3284 30 27.5 30H23.2V23.8C23.2 23.0268 22.5732 22.4 21.8 22.4H18.2C17.4268 22.4 16.8 23.0268 16.8 23.8V30H12.5C11.6716 30 11 29.3284 11 28.5V20.8Z"
          fill="#FFFFFF"
        />
        <circle cx="29.5" cy="11.5" r="4.5" fill="#28A745" stroke="#FFFFFF" strokeWidth="1.5" />
        <path
          d="M27.8 11.6L29 12.8L31.4 10.2"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="laLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3454D1" />
            <stop offset="1" stopColor="#6C63FF" />
          </linearGradient>
        </defs>
      </svg>
      {showText && (
        <span
          className={`fw-bold ${textClass}`}
          style={{
            fontSize: size >= 40 ? '1.35rem' : '1.18rem',
            letterSpacing: '-0.02em',
            color: 'var(--la-text)',
          }}
        >
          Life<span style={{ color: 'var(--la-primary)' }}>Admin</span>
        </span>
      )}
    </span>
  );
}

export default Logo;
