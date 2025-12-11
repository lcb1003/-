import React, { useMemo } from 'react';
import { TileType } from '../types';
import { TILE_EMOJIS, SLOT_CAPACITY } from '../constants';
import clsx from 'clsx';

interface SlotBarProps {
  tiles: TileType[];
}

export const SlotBar: React.FC<SlotBarProps> = ({ tiles }) => {
  const slots = Array.from({ length: SLOT_CAPACITY });
  const tileCount = tiles.length;

  // Warning thresholds
  const isWarning = tileCount === SLOT_CAPACITY - 2; // 5 tiles
  const isCritical = tileCount >= SLOT_CAPACITY - 1; // 6 or 7 tiles

  // Identify matching tiles (triplets) to apply special styling
  const matchingType = useMemo(() => {
    const counts: Record<string, number> = {};
    tiles.forEach(t => counts[t] = (counts[t] || 0) + 1);
    return Object.keys(counts).find(type => counts[type] >= 3);
  }, [tiles]);

  return (
    <div className={clsx(
      "w-full h-full", // Fill the container in App.tsx
      "backdrop-blur-sm border-4 rounded-xl flex items-center justify-center px-1 py-2 z-50 transition-all duration-300",
      // Default State
      !isWarning && !isCritical && "bg-amber-50/90 border-amber-800/80 ring-2 ring-amber-900/20 shadow-xl",
      // Warning State (5 tiles)
      isWarning && "bg-orange-50/95 animate-border-pulse-orange",
      // Critical State (6+ tiles)
      isCritical && "animate-border-pulse-red"
    )}>
      <div className="flex justify-between w-full h-full px-1 gap-1">
        {slots.map((_, index) => {
          const tileType = tiles[index];
          const isMatch = tileType === matchingType;

          return (
            <div
              key={index}
              className="flex-1 h-full bg-black/10 rounded-md flex items-center justify-center relative min-w-0"
            >
              {tileType && (
                <div 
                  className={clsx(
                    "w-[90%] h-[90%] rounded-md flex items-center justify-center text-3xl sm:text-4xl shadow-sm transition-all duration-300",
                    "border-b-[3px] border-r-[3px]",
                    isMatch 
                      ? "bg-green-100 border-green-400 scale-110 shadow-[0_0_15px_rgba(74,222,128,0.6)] z-10 animate-bounce"
                      : "bg-gradient-to-br from-white to-slate-100 border-slate-300 animate-pop-in"
                  )}
                >
                  {TILE_EMOJIS[tileType]}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};