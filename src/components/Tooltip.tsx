import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';

export const Tooltip = ({ children, content }: { children: React.ReactNode; content: React.ReactNode }) => {
  const [show, setShow] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setCoords({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
      setShow(true);
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="inline-block flex-shrink-0" 
      onMouseEnter={handleMouseEnter} 
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && createPortal(
        <div 
          className="fixed z-[9999] -translate-x-1/2 -translate-y-full pointer-events-none"
          style={{ top: coords.top, left: coords.left }}
        >
          <div className="bg-black/90 border border-gvault-ornate/50 text-white text-[11px] font-black uppercase tracking-widest p-2 whitespace-nowrap shadow-2xl">
            {content}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
