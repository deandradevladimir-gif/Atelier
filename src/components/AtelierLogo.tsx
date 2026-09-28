import React from 'react';

export const AtelierLogo: React.FC<React.SVGProps<SVGSVGElement>> = (props) => {
  return (
    <svg 
      viewBox="0 0 200 200" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      {...props}
    >
      <defs>
        <linearGradient id="cloudGradient" x1="30" y1="40" x2="170" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--color-gvault-accent)" />
          <stop offset="1" stopColor="var(--color-gvault-ornate)" />
        </linearGradient>
      </defs>
      
      {/* Cloud-Controller Body */}
      <path 
        d="M 60 65 
           A 30 30 0 0 1 100 40
           A 40 40 0 0 1 160 65
           A 30 30 0 0 1 170 120
           C 170 160, 140 155, 130 135
           Q 100 115, 70 135
           C 60 155, 30 160, 30 120
           A 30 30 0 0 1 60 65 Z" 
        stroke="url(#cloudGradient)" 
        strokeWidth="12" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        fill="none" 
      />
      
      {/* D-Pad */}
      <path 
        d="M 65 100 V 120 M 55 110 H 75" 
        stroke="url(#cloudGradient)" 
        strokeWidth="6" 
        strokeLinecap="round" 
      />

      {/* Action Buttons */}
      <circle cx="135" cy="100" r="4" fill="url(#cloudGradient)" />
      <circle cx="145" cy="110" r="4" fill="url(#cloudGradient)" />
      <circle cx="125" cy="110" r="4" fill="url(#cloudGradient)" />
      <circle cx="135" cy="120" r="4" fill="url(#cloudGradient)" />

      {/* Analog Sticks */}
      <circle cx="85" cy="130" r="6" stroke="url(#cloudGradient)" strokeWidth="4" fill="none" />
      <circle cx="115" cy="130" r="6" stroke="url(#cloudGradient)" strokeWidth="4" fill="none" />
    </svg>
  );
};
