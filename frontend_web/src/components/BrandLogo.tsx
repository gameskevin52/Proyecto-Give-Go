import React from 'react';

interface BrandIconProps {
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <g stroke="#FF3131" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M32 18.5C27.2 18.5 21 15.8 21.8 10.6C22.4 7.1 26.8 6.4 29.5 10.2C31 12.3 31.7 15.4 32 18.5Z" />
      <path d="M32 18.5C36.8 18.5 43 15.8 42.2 10.6C41.6 7.1 37.2 6.4 34.5 10.2C33 12.3 32.3 15.4 32 18.5Z" />
      <path d="M29 52H17C13.7 52 11 49.3 11 46V24.5C11 21.2 13.7 18.5 17 18.5H47C50.3 18.5 53 21.2 53 24.5V46C53 49.3 50.3 52 47 52H35L43.8 42.8C47.1 39.2 47.4 33.4 44.1 29.7C40.9 26.1 35.1 26.6 32 30.8C28.9 26.6 23.1 26.1 19.9 29.7C16.6 33.4 16.9 39.2 20.2 42.8L29 52Z" />
    </g>
  </svg>
);
