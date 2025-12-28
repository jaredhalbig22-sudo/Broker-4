import React from 'react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={`drop-shadow-lg ${className}`}>
      <defs>
        <linearGradient id="orangeLogoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="50%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id="silverLogoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#d1d5db" />
          <stop offset="100%" stopColor="#9ca3af" />
        </linearGradient>
        <filter id="logoShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="1"/>
            <feOffset dx="1" dy="1" result="offsetblur"/>
            <feComponentTransfer>
                <feFuncA type="linear" slope="0.3"/>
            </feComponentTransfer>
            <feMerge> 
                <feMergeNode in="offsetblur"/>
                <feMergeNode in="SourceGraphic"/> 
            </feMerge>
        </filter>
      </defs>
      
      {/* Silver Frame: Top-Left Angle */}
      <path 
        d="M 25 65 L 25 25 L 65 25" 
        stroke="url(#silverLogoGradient)" 
        strokeWidth="10" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        filter="url(#logoShadow)"
      />
      
      {/* Orange Frame: Bottom-Right Angle */}
      <path 
        d="M 75 35 L 75 75 L 35 75" 
        stroke="url(#orangeLogoGradient)" 
        strokeWidth="10" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        filter="url(#logoShadow)"
      />
      
      {/* Orange Chart Line */}
      <path 
        d="M 20 80 L 45 45 L 60 55 L 85 15" 
        stroke="url(#orangeLogoGradient)" 
        strokeWidth="10" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        filter="url(#logoShadow)"
      />
    </svg>
);

export default Logo;