import React, { useState } from 'react';
import { TileData } from '../types';
import { TILE_EMOJIS, TILE_WIDTH, TILE_HEIGHT } from '../constants';
import { playBlockedSound } from '../utils/audio';
import clsx from 'clsx';

interface TileProps {
  data: TileData;
  onClick: (tile: TileData) => void;
}

export const Tile: React.FC<TileProps> = ({ data, onClick }) => {
  const { type, x, y, isBlocked, zIndex } = data;
  const [isShaking, setIsShaking] = useState(false);
  
  // Center is 50%, 50%. 1 unit = TILE_WIDTH
  const style: React.CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: '40%', 
    width: `${TILE_WIDTH}px`,
    height: `${TILE_HEIGHT}px`,
    transform: `translate(${x * TILE_WIDTH}px, ${y * TILE_HEIGHT}px)`,
    zIndex: zIndex,
    transition: 'top 0.3s, left 0.3s, transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
    cursor: isBlocked ? 'default' : 'pointer',
    touchAction: 'none', // Prevent scrolling when interacting with tiles
  };

  const handleClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation(); // Prevent clicks from passing through
    
    if (isBlocked) {
      // Trigger shake animation and sound
      playBlockedSound();
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 300);
      return;
    }
    
    onClick(data);
  };

  return (
    <div
      style={style}
      onClick={handleClick}
      // Add touch start for faster response on some devices, though standard onClick is usually fine with viewport meta
      // Keeping it simple with onClick to avoid ghost clicks, but ensuring stopPropagation
      className="select-none"
    >
      <div className={clsx(
        "w-full h-full relative flex items-center justify-center",
        "bg-gradient-to-br from-white to-slate-100", // Subtle gradient for depth
        "border-t border-l border-white/60", // Top-left highlight
        "border-b-[4px] border-r-[4px] border-b-slate-300 border-r-slate-300", // Bottom-right shadow (3D effect)
        "rounded-xl shadow-md",
        !isBlocked && "group hover:shadow-xl hover:-translate-y-1 active:translate-y-0.5 active:shadow-sm active:border-b-[2px] active:border-r-[2px]",
        isBlocked && "border-b-slate-300 border-r-slate-300",
        isShaking && "animate-shake"
      )}>
        <span className={clsx(
          "text-3xl transition-transform duration-200", 
          !isBlocked && "group-hover:scale-110 group-hover:rotate-3"
        )}>
          {TILE_EMOJIS[type]}
        </span>
        
        {/* Blocked Overlay: Darkens the tile without messing up colors/filters */}
        {isBlocked && (
          <div className="absolute inset-0 bg-slate-900/50 rounded-xl backdrop-blur-[0.5px] transition-all duration-300" />
        )}
      </div>
    </div>
  );
};