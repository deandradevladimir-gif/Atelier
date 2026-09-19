import React, { useEffect, useState, useRef } from 'react';

const VirtualGamepadMouse: React.FC = () => {
  const [position, setPosition] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const posRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [isVisible, setIsVisible] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const lastButtonState = useRef(false);

  useEffect(() => {
    let animationFrameId: number;
    let speed = 12; // Base speed

    const update = () => {
      const gamepads = navigator.getGamepads();
      let active = false;

      for (const gp of gamepads) {
        if (!gp) continue;

        // Left stick axes (usually 0 and 1)
        const axisX = gp.axes[0] || 0;
        const axisY = gp.axes[1] || 0;

        // Deadzone
        if (Math.abs(axisX) > 0.1 || Math.abs(axisY) > 0.1) {
          active = true;
          posRef.current = {
            x: Math.max(0, Math.min(window.innerWidth, posRef.current.x + axisX * speed)),
            y: Math.max(0, Math.min(window.innerHeight, posRef.current.y + axisY * speed))
          };
        }

        // Right stick axes (usually 2 and 3) for scrolling
        const axisRX = gp.axes[2] || 0;
        const axisRY = gp.axes[3] || 0;

        if (Math.abs(axisRX) > 0.1 || Math.abs(axisRY) > 0.1) {
          active = true;
          const scrollSpeed = 15;
          const el = document.elementFromPoint(posRef.current.x, posRef.current.y) as HTMLElement;
          if (el) {
            let target: HTMLElement | null = el;
            let scrolled = false;
            while (target && target !== document.documentElement) {
              const overflowY = window.getComputedStyle(target).overflowY;
              const overflowX = window.getComputedStyle(target).overflowX;
              const isScrollableY = (overflowY === 'auto' || overflowY === 'scroll') && target.scrollHeight > target.clientHeight;
              const isScrollableX = (overflowX === 'auto' || overflowX === 'scroll') && target.scrollWidth > target.clientWidth;

              if (isScrollableY || isScrollableX) {
                target.scrollBy({ top: axisRY * scrollSpeed, left: axisRX * scrollSpeed });
                scrolled = true;
                break;
              }
              target = target.parentElement;
            }
            if (!scrolled) {
              window.scrollBy({ top: axisRY * scrollSpeed, left: axisRX * scrollSpeed });
            }
          }
        }
        // Button A (usually button 0)
        const buttonA = gp.buttons[0]?.pressed || false;
        if (buttonA !== lastButtonState.current) {
          active = true;
          lastButtonState.current = buttonA;
          setIsClicking(buttonA);

          if (buttonA) {
            // Trigger click
            const el = document.elementFromPoint(posRef.current.x, posRef.current.y) as HTMLElement;
            if (el) {
              el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: posRef.current.x, clientY: posRef.current.y }));
              if (typeof (el as any).click === 'function') {
                (el as any).click();
              } else {
                el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: posRef.current.x, clientY: posRef.current.y }));
                el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: posRef.current.x, clientY: posRef.current.y }));
                el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: posRef.current.x, clientY: posRef.current.y }));
              }
            }
          }
        }
      }

      if (active) {
        setIsVisible(true);
        setPosition({ ...posRef.current });
      }

      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  if (!isVisible) return null;

  return (
    <div
      className={`pointer-events-none fixed z-[9999] transition-transform duration-75 ${isClicking ? 'scale-75' : 'scale-100'}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, -50%)',
        filter: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.8))'
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86c.15-.15.35-.23.56-.23h6.63c.45 0 .67-.54.35-.85L6.35 2.86c-.31-.31-.85-.09-.85.35z" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

export default VirtualGamepadMouse;
