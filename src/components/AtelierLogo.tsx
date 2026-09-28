import React from 'react';

export const AtelierLogo: React.FC<React.ImgHTMLAttributes<HTMLImageElement>> = ({ className, style, ...props }) => {
  return (
    <img 
      src="/atelier-logo.png" 
      alt="Atelier Logo"
      className={className}
      style={{ width: '100%', height: '100%', objectFit: 'contain', ...style }}
      {...props}
    />
  );
};
