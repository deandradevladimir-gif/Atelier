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
        {/* Mask to create empty space around the swooshes */}
        <mask id="swoosh-cutout">
          <rect width="200" height="200" fill="white" />
          
          {/* Main Swoosh Mask - Tight gap */}
          <path 
            d="M 50 180 Q 130 160 170 30" 
            stroke="black" 
            strokeWidth="20" 
            strokeLinecap="round" 
            fill="none" 
          />
          
          {/* Secondary Swoosh Mask */}
          <path 
            d="M 70 190 Q 140 170 185 45" 
            stroke="black" 
            strokeWidth="10" 
            strokeLinecap="round" 
            fill="none" 
          />
        </mask>
      </defs>

      {/* --- BACKGROUND LAYER: CLOUD AND GAMEPAD (Masked by swooshes) --- */}
      <g mask="url(#swoosh-cutout)">
        
        {/* Outer Cloud */}
        <path 
          d="M 35 125 
             A 30 30 0 0 1 55 75 
             A 50 50 0 0 1 145 75 
             A 30 30 0 0 1 165 125"
          stroke="var(--color-gvault-accent)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Gamepad Outline */}
        <path 
          d="M 40 130 
             C 40 100, 50 90, 80 90 
             H 120 
             C 150 90, 160 100, 160 130 
             C 160 145, 140 160, 130 140 
             Q 100 120, 70 140 
             C 60 160, 40 145, 40 130 Z"
          stroke="var(--color-gvault-accent)" 
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* D-Pad */}
        <path 
          d="M 70 105 V 125 M 60 115 H 80" 
          stroke="var(--color-gvault-accent)" 
          strokeWidth="6" 
          strokeLinecap="round" 
        />

        {/* Action Buttons */}
        <circle cx="130" cy="105" r="4" fill="var(--color-gvault-accent)" />
        <circle cx="130" cy="125" r="4" fill="var(--color-gvault-accent)" />
        <circle cx="120" cy="115" r="4" fill="var(--color-gvault-accent)" />
        <circle cx="140" cy="115" r="4" fill="var(--color-gvault-accent)" />

        {/* Analog Sticks */}
        <circle cx="85" cy="135" r="7" stroke="var(--color-gvault-accent)" strokeWidth="4" fill="none" />
        <circle cx="115" cy="135" r="7" stroke="var(--color-gvault-accent)" strokeWidth="4" fill="none" />
      </g>

      {/* --- FOREGROUND LAYER: SWOOSHES AND PIXELS --- */}
      
      {/* Main Swoosh (Ornate Color) */}
      <path 
        d="M 50 180 Q 130 160 170 30" 
        stroke="var(--color-gvault-ornate)" 
        strokeWidth="10" 
        strokeLinecap="round" 
        fill="none" 
      />
      
      {/* Secondary Swoosh (Accent Color) */}
      <path 
        d="M 70 190 Q 140 170 185 45" 
        stroke="var(--color-gvault-accent)" 
        strokeWidth="4" 
        strokeLinecap="round" 
        fill="none" 
      />

      {/* Floating Pixels / Tech particles */}
      <g>
        <rect x="160" y="20" width="10" height="10" rx="2" fill="var(--color-gvault-ornate)" />
        <rect x="175" y="30" width="12" height="12" rx="2" fill="var(--color-gvault-accent)" />
        <rect x="180" y="15" width="6" height="6" rx="1.5" fill="var(--color-gvault-ornate)" />
        <rect x="150" y="30" width="8" height="8" rx="1.5" fill="var(--color-gvault-accent)" />
        <rect x="190" y="45" width="8" height="8" rx="1.5" fill="var(--color-gvault-ornate)" />
        <rect x="170" y="50" width="6" height="6" rx="1" fill="var(--color-gvault-accent)" />
      </g>
    </svg>
  );
};
