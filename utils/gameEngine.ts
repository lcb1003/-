import { TileData, TileType, LevelConfig } from '../types';

/**
 * Checks if tile A blocks tile B.
 * A blocks B if A is on a higher layer and their rectangles overlap.
 * We assume tiles are roughly circles/squares for gameplay feel, 
 * but using a simple distance metric is often smoother for this specific game style.
 */
function isOverlapping(t1: TileData, t2: TileData): boolean {
  // Simple rectangular overlap logic
  // Assume tile size is roughly 1x1 unit in our relative grid
  const threshold = 0.85; // Slightly less than 1 to allow tiny gaps visually but still block
  return Math.abs(t1.x - t2.x) < threshold && Math.abs(t1.y - t2.y) < threshold;
}

export const generateLevel = (config: LevelConfig): TileData[] => {
  const tiles: TileData[] = [];
  const { tileTypes, totalTiles, layers } = config;

  // 1. Create the pool of types (ensure multiples of 3)
  let pool: TileType[] = [];
  const numTriplets = Math.floor(totalTiles / 3);
  for (let i = 0; i < numTriplets; i++) {
    const type = tileTypes[i % tileTypes.length];
    pool.push(type, type, type);
  }
  
  // Shuffle pool
  pool = pool.sort(() => Math.random() - 0.5);

  // 2. Generate positions
  
  for (let i = 0; i < pool.length; i++) {
    // Distribute layers. We want a pyramid shape, so more tiles at bottom layers?
    // Actually, "Yang Le Ge Yang" is often an inverted pyramid or chaotic piles.
    // We will distribute layers relatively evenly but allow stacking.
    
    const layer = Math.floor((i / pool.length) * layers); 
    
    // Position Logic:
    // To prevent clipping on mobile sides, we constrain the X range more than Y.
    // To make it harder (more blocking), we concentrate tiles in the center.
    
    // Reduce spread range to fit mobile screens better (was 3.5)
    const rangeX = 3.0; 
    const rangeY = 3.5; 

    // Use a slight gaussian bias towards center for density
    const randX = (Math.random() + Math.random() - 1) * rangeX; 
    const randY = (Math.random() + Math.random() - 1) * rangeY;

    // Snap to grid (0.5 steps) creates the "messy but structured" look
    const snap = 0.5;
    const snappedX = Math.round(randX / snap) * snap;
    const snappedY = Math.round(randY / snap) * snap;

    tiles.push({
      id: `tile-${i}-${Date.now()}`,
      type: pool[i],
      x: snappedX,
      y: snappedY,
      layer: layer, 
      isBlocked: false,
      zIndex: layer * 10 + i, // Base Z on layer + insert order
    });
  }

  // Sort tiles by layer (low to high) to ensure rendering order is correct
  tiles.sort((a, b) => a.layer - b.layer || a.zIndex - b.zIndex);

  // Re-calculate blocked status
  return updateBlockedStatus(tiles);
};

export const updateBlockedStatus = (tiles: TileData[]): TileData[] => {
  // A tile is blocked if any tile with a HIGHER layer overlaps it.
  // Optimization: Only check against tiles with layer > current
  return tiles.map(tile => {
    const isBlocked = tiles.some(other => 
      other.layer > tile.layer && isOverlapping(other, tile)
    );
    return { ...tile, isBlocked };
  });
};

export const checkMatch = (currentSlot: TileType[]): { newSlot: TileType[], removedCount: number } => {
  // Count frequency
  const counts: Record<string, number> = {};
  currentSlot.forEach(t => counts[t] = (counts[t] || 0) + 1);

  // Find type to remove
  let typeToRemove: TileType | null = null;
  for (const t in counts) {
    if (counts[t] >= 3) {
      typeToRemove = t as TileType;
      break;
    }
  }

  if (typeToRemove) {
    // Remove 3 instances of this type
    let removed = 0;
    const newSlot = currentSlot.filter(t => {
      if (t === typeToRemove && removed < 3) {
        removed++;
        return false;
      }
      return true;
    });
    return { newSlot, removedCount: 3 };
  }

  return { newSlot: currentSlot, removedCount: 0 };
};