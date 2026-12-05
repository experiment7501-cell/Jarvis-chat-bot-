import React from 'react';

interface JarvisMarkProps {
  size?: number;
  className?: string;
}

export const JarvisMark: React.FC<JarvisMarkProps> = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="2.65" fill="currentColor" fillOpacity="0.92" />
    <path
      d="M12 1.75V4.25M12 19.75V22.25"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);
