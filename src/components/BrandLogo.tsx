import React from 'react';

export const BrandLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M32 4L56 17.8V45.4L32 59.2L8 45.4V17.8L32 4Z"
      fill="#0A5C36"
      stroke="#C89B3C"
      strokeWidth="2.5"
    />
    <path
      d="M32 11L49 20.8V42.4L32 52.2L15 42.4V20.8L32 11Z"
      stroke="#FFFFFF"
      strokeOpacity="0.25"
      strokeWidth="1.2"
    />
    <path
      d="M23 40V30C23 25.029 27.029 21 32 21C36.971 21 41 25.029 41 30V40"
      stroke="#C89B3C"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M27.5 40V32C27.5 29.515 29.515 27.5 32 27.5C34.485 27.5 36.5 29.515 36.5 32V40"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <circle cx="32" cy="15.5" r="2" fill="#C89B3C" />
  </svg>
);
