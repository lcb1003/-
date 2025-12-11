import { TileType } from './types';

export const SLOT_CAPACITY = 7;
// Reduced size to fit more tiles on mobile screens without clipping
export const TILE_WIDTH = 42; 
export const TILE_HEIGHT = 48; 

export const TILE_EMOJIS: Record<TileType, string> = {
  [TileType.SHEEP]: '🐑',
  [TileType.CARROT]: '🥕',
  [TileType.FIRE]: '🔥',
  [TileType.WOOL]: '🧶',
  [TileType.GLOVES]: '🧤',
  [TileType.TREE]: '🌲',
  [TileType.GRASS]: '🌿',
  [TileType.CORN]: '🌽',
  [TileType.BUCKET]: '🪣',
  [TileType.BELL]: '🔔',
  [TileType.MILK]: '🥛',
  [TileType.FLOWER]: '🌸',
  [TileType.MUSHROOM]: '🍄',
  [TileType.STUMP]: '🪵',
  [TileType.FENCE]: '🚧',
};

export const LEVEL_CONFIGS = [
  // Level 1: Teaching Level - Very Easy
  {
    tileTypes: [TileType.SHEEP, TileType.CARROT, TileType.GRASS],
    totalTiles: 24,
    layers: 3, 
    timeLimit: 180, 
  },
  // Level 2: The Real Game starts here - Massive Difficulty Spike
  {
    tileTypes: [
      TileType.SHEEP, TileType.CARROT, TileType.WOOL, 
      TileType.TREE, TileType.GRASS, TileType.CORN,
      TileType.FIRE, TileType.BUCKET, TileType.BELL,
      TileType.MILK
    ],
    totalTiles: 240, // 80 matches
    layers: 30, // Deeper
    timeLimit: 600, 
  },
  // Level 3: Extreme Challenge
  {
    tileTypes: [
      TileType.SHEEP, TileType.CARROT, TileType.FIRE, 
      TileType.WOOL, TileType.GLOVES, TileType.TREE, 
      TileType.GRASS, TileType.CORN, TileType.BUCKET,
      TileType.BELL, TileType.MILK, TileType.FLOWER,
      TileType.MUSHROOM
    ],
    totalTiles: 360, // 120 matches
    layers: 45, // Much deeper
    timeLimit: 900,
  },
  // Level 4: Final Boss - Insane Depth
  {
    tileTypes: Object.values(TileType),
    totalTiles: 510, // 170 matches
    layers: 65, // Extremely deep pile
    timeLimit: 1200, 
  },
];

export const POWERUP_INFOS = {
  moveOut: {
    title: "移出道具",
    desc: "将卡槽前3个方块移出到临时区域，腾出空间。",
    icon: 'DoorOpen'
  },
  undo: {
    title: "撤销道具",
    desc: "撤回上一步操作，将方块放回原处。",
    icon: 'Undo2'
  },
  shuffle: {
    title: "洗牌道具",
    desc: "打乱所有未消除方块的顺序，寻找新机会。",
    icon: 'Shuffle'
  }
};