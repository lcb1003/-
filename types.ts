export enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST',
}

export enum TileType {
  SHEEP = 'SHEEP',
  CARROT = 'CARROT',
  FIRE = 'FIRE',
  WOOL = 'WOOL',
  GLOVES = 'GLOVES',
  TREE = 'TREE',
  GRASS = 'GRASS',
  CORN = 'CORN',
  BUCKET = 'BUCKET',
  // New Types
  BELL = 'BELL',
  MILK = 'MILK',
  FLOWER = 'FLOWER',
  MUSHROOM = 'MUSHROOM',
  STUMP = 'STUMP',
  FENCE = 'FENCE',
}

export interface TileData {
  id: string;
  type: TileType;
  x: number; // Grid x position (relative unit)
  y: number; // Grid y position (relative unit)
  layer: number; // Z-index layer
  isBlocked: boolean; // Whether it is covered by another tile
  zIndex: number; // Calculated z-index for rendering
}

export interface LevelConfig {
  tileTypes: TileType[];
  totalTiles: number; // Should be divisible by 3
  layers: number;
  timeLimit: number; // Seconds
}