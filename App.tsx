import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TileData, GameStatus, TileType } from './types';
import { LEVEL_CONFIGS, SLOT_CAPACITY, TILE_EMOJIS, POWERUP_INFOS, TILE_HEIGHT } from './constants';
import { generateLevel, updateBlockedStatus, checkMatch } from './utils/gameEngine';
import { Tile } from './components/Tile';
import { SlotBar } from './components/SlotBar';
import { TutorialOverlay } from './components/TutorialOverlay';
import { getGameCommentary } from './services/gemini';
import { playClickSound, playMatchSound, playWinSound, playLoseSound, MusicSystem } from './utils/audio';
import { RefreshCw, Undo2, Shuffle, Volume2, VolumeX, Clock, AlertTriangle, DoorOpen, Plus, Play, Gift, HeartPulse } from 'lucide-react';
import clsx from 'clsx';

export default function App() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [boardTiles, setBoardTiles] = useState<TileData[]>([]);
  const [slotTiles, setSlotTiles] = useState<TileType[]>([]);
  const [tempTiles, setTempTiles] = useState<TileType[]>([]);
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [history, setHistory] = useState<TileData[]>([]); 
  const [commentary, setCommentary] = useState<string>('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Power-up State
  const [powerUpCounts, setPowerUpCounts] = useState({ moveOut: 0, undo: 0, shuffle: 0 });
  const [activePowerUpModal, setActivePowerUpModal] = useState<keyof typeof POWERUP_INFOS | null>(null);

  // Revive State
  const [hasRevived, setHasRevived] = useState(false);

  // Timer State
  const [timeRemaining, setTimeRemaining] = useState(0);
  
  // Bug fix: Prevent clicks while match animation is processing
  const [isProcessing, setIsProcessing] = useState(false);

  // Reset Confirmation Modal
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  // Tutorial State
  const [tutorialStep, setTutorialStep] = useState<number>(-1);

  // Initialize Game
  const startLevel = useCallback((index: number) => {
    // If we exceed config length, wrap around (or handle based on win logic)
    // But for startLevel we ensure valid index
    const actualIndex = index % LEVEL_CONFIGS.length;
    const config = LEVEL_CONFIGS[actualIndex];
    const newTiles = generateLevel(config);
    setBoardTiles(newTiles);
    setSlotTiles([]);
    setTempTiles([]);
    setHistory([]);
    setStatus(GameStatus.PLAYING);
    setCommentary('');
    setTimeRemaining(config.timeLimit);
    setIsProcessing(false);
    setShowResetConfirm(false);
    setActivePowerUpModal(null);
    setHasRevived(false); // Reset revive status
    
    // Activate tutorial only for the first level (index 0)
    if (actualIndex === 0) {
      setTutorialStep(0);
    } else {
      setTutorialStep(-1);
    }
  }, []);

  useEffect(() => {
    startLevel(0);
  }, [startLevel]);

  // Timer Effect
  useEffect(() => {
    if (status !== GameStatus.PLAYING || activePowerUpModal) return; // Pause if modal open

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleGameOver('LOST', true); // True = time out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [status, activePowerUpModal]);

  // Helper to process matches
  const processMatch = (currentSlot: TileType[]) => {
    const { newSlot, removedCount } = checkMatch(currentSlot);
    
    if (removedCount > 0) {
      setIsProcessing(true);
      if (!isMuted) playMatchSound();
      
      if (tutorialStep === 1) {
        setTimeout(() => setTutorialStep(2), 800);
      }

      setTimeout(() => {
        setSlotTiles(newSlot);
        setIsProcessing(false);
      }, 300);
      
      return true; // Match found
    }
    
    return false; // No match
  };

  // Handle Tile Click (From Board)
  const handleTileClick = useCallback((tile: TileData) => {
    if (isProcessing || activePowerUpModal) return;
    
    MusicSystem.init(); 
    if (!isMuted) MusicSystem.play();
    
    if (status !== GameStatus.PLAYING) return;
    if (slotTiles.length >= SLOT_CAPACITY) return;

    if (!isMuted) playClickSound();

    if (tutorialStep === 0) {
      setTutorialStep(1);
    }

    const newBoard = boardTiles.filter(t => t.id !== tile.id);
    
    // Grouping logic for slot
    const newSlotRaw = [...slotTiles];
    const lastIndex = newSlotRaw.lastIndexOf(tile.type);
    if (lastIndex >= 0) {
      newSlotRaw.splice(lastIndex + 1, 0, tile.type);
    } else {
      newSlotRaw.push(tile.type);
    }

    setBoardTiles(updateBlockedStatus(newBoard));
    setSlotTiles(newSlotRaw);
    setHistory(prev => [...prev, tile]);

    const matched = processMatch(newSlotRaw);

    if (!matched) {
        if (newSlotRaw.length >= SLOT_CAPACITY) {
            handleGameOver('LOST');
        }
    }
  }, [boardTiles, slotTiles, status, isMuted, tutorialStep, isProcessing, activePowerUpModal]);

  // Handle Tile Click (From Temp Stack)
  const handleTempTileClick = () => {
    if (isProcessing || status !== GameStatus.PLAYING || activePowerUpModal) return;
    if (tempTiles.length === 0) return;
    if (slotTiles.length >= SLOT_CAPACITY) return;

    if (!isMuted) playClickSound();

    const tileType = tempTiles[tempTiles.length - 1];
    const newTemp = tempTiles.slice(0, -1);
    setTempTiles(newTemp);

    const newSlotRaw = [...slotTiles];
    const lastIndex = newSlotRaw.lastIndexOf(tileType);
    if (lastIndex >= 0) {
      newSlotRaw.splice(lastIndex + 1, 0, tileType);
    } else {
      newSlotRaw.push(tileType);
    }
    setSlotTiles(newSlotRaw);

    const matched = processMatch(newSlotRaw);
    if (!matched && newSlotRaw.length >= SLOT_CAPACITY) {
       handleGameOver('LOST');
    }
  };

  // Global Win Check Effect
  useEffect(() => {
    if (status === GameStatus.PLAYING && !isProcessing) {
        if (boardTiles.length === 0 && slotTiles.length === 0 && tempTiles.length === 0) {
             const timer = setTimeout(() => handleGameOver('WON'), 300);
             return () => clearTimeout(timer);
        }
    }
  }, [boardTiles.length, slotTiles.length, tempTiles.length, status, isProcessing]);


  // Toggle Music
  const toggleMute = () => {
    if (isMuted) {
      MusicSystem.play();
      setIsMuted(false);
    } else {
      MusicSystem.stop();
      setIsMuted(true);
    }
  };

  // Game Over Handler
  const handleGameOver = async (result: 'WON' | 'LOST', isTimeout: boolean = false) => {
    setStatus(result === 'WON' ? GameStatus.WON : GameStatus.LOST);
    MusicSystem.stop();
    setTutorialStep(-1);
    setIsProcessing(false); 
    
    if (!isMuted) {
      result === 'WON' ? playWinSound() : playLoseSound();
    }

    setLoadingAI(true);
    let text = "";
    if (isTimeout) {
        text = "时间到啦！动作要再快一点哦～ 🕒";
        setCommentary(text);
    } else {
        const isFinalWin = result === 'WON' && levelIndex === LEVEL_CONFIGS.length - 1;
        const displayLevel = levelIndex + 1;
        
        // Custom message for beating the whole game
        if (isFinalWin) {
             // Mock response for final win to ensure it feels epic
             text = await getGameCommentary('WON', displayLevel); 
             if (!text || text.includes("AI")) text = "太神了！你竟然通关了！简直是羊了个羊的神！🐑👑";
             setCommentary(text);
        } else {
             text = await getGameCommentary(result, displayLevel);
             setCommentary(text);
        }
    }
    setLoadingAI(false);
  };

  // --- Revive Logic ---
  const handleRevive = () => {
    if (hasRevived) return;

    // Logic similar to Move Out
    // Move up to 3 tiles from slot to temp
    const tilesToMove = slotTiles.slice(0, 3);
    const remainingSlot = slotTiles.slice(3);

    setSlotTiles(remainingSlot);
    setTempTiles(prev => [...prev, ...tilesToMove]);
    
    // Resume Game
    setHasRevived(true);
    setStatus(GameStatus.PLAYING);
    if (!isMuted) MusicSystem.play();
    playMatchSound(); // Success sound
  };

  // --- Power Ups Logic ---

  const checkPowerUp = (type: keyof typeof powerUpCounts) => {
    if (powerUpCounts[type] > 0) {
      return true;
    }
    setActivePowerUpModal(type);
    return false;
  };

  const grantPowerUp = () => {
    if (!activePowerUpModal) return;
    setPowerUpCounts(prev => ({
      ...prev,
      [activePowerUpModal]: prev[activePowerUpModal] + 1
    }));
    setActivePowerUpModal(null);
    if (!isMuted) playMatchSound(); // Reuse pleasant sound for reward
  };

  const handleUndo = () => {
    if (isProcessing || status !== GameStatus.PLAYING || activePowerUpModal) return;
    if (history.length === 0 || tutorialStep !== -1) return;
    
    // Check usage
    if (!checkPowerUp('undo')) return;

    if (!isMuted) playClickSound(); 

    // Decrease count
    setPowerUpCounts(prev => ({ ...prev, undo: prev.undo - 1 }));

    const lastTile = history[history.length - 1];
    const newHistory = history.slice(0, -1);
    
    const slotIndex = slotTiles.lastIndexOf(lastTile.type);
    if (slotIndex === -1) return; 

    const newSlot = [...slotTiles];
    newSlot.splice(slotIndex, 1);

    const newBoard = [...boardTiles, lastTile];
    newBoard.sort((a, b) => a.layer - b.layer || a.zIndex - b.zIndex);

    setSlotTiles(newSlot);
    setBoardTiles(updateBlockedStatus(newBoard));
    setHistory(newHistory);
  };

  const handleShuffle = () => {
    if (isProcessing || status !== GameStatus.PLAYING || activePowerUpModal) return;
    if (tutorialStep !== -1) return;
    
    // Check usage
    if (!checkPowerUp('shuffle')) return;
    
    if (!isMuted) playClickSound();

    // Decrease count
    setPowerUpCounts(prev => ({ ...prev, shuffle: prev.shuffle - 1 }));

    const types = boardTiles.map(t => t.type);
    types.sort(() => Math.random() - 0.5);
    
    const newBoard = boardTiles.map((t, i) => ({ ...t, type: types[i] }));
    setBoardTiles(updateBlockedStatus(newBoard));
  };

  const handleMoveOut = () => {
    if (isProcessing || status !== GameStatus.PLAYING || activePowerUpModal) return;
    if (slotTiles.length === 0) return;
    
    // Check usage
    if (!checkPowerUp('moveOut')) return;
    
    if (!isMuted) playClickSound();

    // Decrease count
    setPowerUpCounts(prev => ({ ...prev, moveOut: prev.moveOut - 1 }));

    const tilesToMove = slotTiles.slice(0, 3);
    const remainingSlot = slotTiles.slice(3);

    setSlotTiles(remainingSlot);
    setTempTiles(prev => [...prev, ...tilesToMove]);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const confirmReset = () => {
    startLevel(levelIndex);
  };

  const handleWinContinue = () => {
    const isFinalLevel = levelIndex === LEVEL_CONFIGS.length - 1;
    
    if (status === GameStatus.WON) {
      if (isFinalLevel) {
        // Loop back to start (Game Clear)
        setLevelIndex(0);
        startLevel(0);
      } else {
        // Next Level
        const nextIndex = levelIndex + 1;
        setLevelIndex(nextIndex);
        startLevel(nextIndex);
      }
    } else {
      // LOST: Restart current level
      startLevel(levelIndex);
    }
    
    if (!isMuted) MusicSystem.play();
  };

  const nextTutorialStep = () => {
    if (tutorialStep === 2) setTutorialStep(3);
    else if (tutorialStep === 3) setTutorialStep(-1);
  };

  // Render Powerup Button Helper
  const renderPowerUpBtn = (
    type: keyof typeof powerUpCounts, 
    icon: React.ReactNode, 
    label: string, 
    onClick: () => void,
    colorClass: string,
    borderColorClass: string,
    disabled: boolean
  ) => (
    <div className="relative">
      <button 
        onClick={onClick}
        disabled={disabled}
        className="flex flex-col items-center gap-1 disabled:opacity-50 disabled:grayscale group"
      >
        <div className={clsx(
            "w-12 h-12 rounded-full flex items-center justify-center shadow-lg border-b-4 active:border-b-0 active:translate-y-1 transition-all group-active:scale-95",
            colorClass, borderColorClass
        )}>
            {icon}
        </div>
        <span className="text-xs font-bold text-slate-600 shadow-white drop-shadow-md">{label}</span>
      </button>
      <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm z-10">
        {powerUpCounts[type]}
      </div>
    </div>
  );

  return (
    <div className="w-full h-[100dvh] overflow-hidden flex flex-col relative font-sans text-slate-800 select-none bg-green-50 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      
      {/* 1. HEADER AREA */}
      <div className="flex-none px-4 pt-4 pb-2 z-30 pointer-events-none flex justify-between items-start w-full max-w-2xl mx-auto">
        {/* Level Indicator */}
        <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-green-100 pointer-events-auto flex flex-col items-center min-w-[90px]">
          <span className="font-black text-green-600 text-sm tracking-wide leading-tight whitespace-nowrap">第 {levelIndex + 1} 关</span>
          <div className="flex space-x-1 mt-1.5">
             {LEVEL_CONFIGS.map((_, idx) => {
                const isActive = idx === levelIndex;
                const isPast = idx < levelIndex;
                return (
                  <div 
                    key={idx} 
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive ? 'w-5 bg-green-500 shadow-sm' : isPast ? 'w-1.5 bg-green-300' : 'w-1.5 bg-gray-200'
                    }`}
                  />
                );
             })}
          </div>
        </div>

        {/* Timer */}
        <div className={`bg-white/90 backdrop-blur-md px-3 py-2 rounded-2xl shadow-lg border border-green-100 pointer-events-auto flex items-center gap-1.5 font-mono font-bold text-lg ${timeRemaining <= 30 ? 'text-red-500 animate-pulse' : 'text-slate-700'}`}>
            <Clock size={18} />
            {formatTime(timeRemaining)}
        </div>
        
        {/* Controls */}
        <div className="flex gap-2 pointer-events-auto">
          <button onClick={toggleMute} className="bg-white/80 backdrop-blur-sm w-10 h-10 flex items-center justify-center rounded-full shadow-sm hover:bg-white hover:shadow-md active:scale-95 transition-all border border-gray-100">
            {isMuted ? <VolumeX size={18} className="text-slate-400" /> : <Volume2 size={18} className="text-green-600" />}
          </button>
          <button onClick={() => setShowResetConfirm(true)} className="bg-white/80 backdrop-blur-sm w-10 h-10 flex items-center justify-center rounded-full shadow-sm hover:bg-white hover:shadow-md active:scale-95 transition-all border border-gray-100">
            <RefreshCw size={18} className="text-slate-600" />
          </button>
        </div>
      </div>

      {/* 2. GAME BOARD */}
      <div className="flex-1 w-full relative z-10 overflow-hidden flex items-center justify-center">
        <div className="absolute top-20 left-10 text-4xl opacity-20 animate-pulse" style={{ animationDuration: '4s' }}>☁️</div>
        <div className="absolute top-40 right-20 text-5xl opacity-20 animate-pulse" style={{ animationDuration: '6s' }}>☁️</div>
        <div className="absolute bottom-40 left-10 text-6xl opacity-10">🌱</div>

        <div className="relative w-full h-full max-w-[400px]">
             {boardTiles.map((tile) => (
               <Tile key={tile.id} data={tile} onClick={handleTileClick} />
             ))}
        </div>
      </div>

      {/* 3. BOTTOM CONTROL AREA */}
      <div className="flex-none w-full bg-gradient-to-t from-green-50/90 to-transparent z-40 pb-6 pt-2 px-2 flex flex-col gap-3 items-center justify-end">
        
        {/* Power Ups */}
        <div className="flex gap-8 mb-1">
            {renderPowerUpBtn(
              'moveOut', 
              <DoorOpen className="text-white" size={24} />, 
              "移出", 
              handleMoveOut, 
              "bg-amber-500", "border-amber-700",
              slotTiles.length === 0 || isProcessing
            )}
            
            {renderPowerUpBtn(
              'undo', 
              <Undo2 className="text-white" size={24} />, 
              "撤销", 
              handleUndo, 
              "bg-blue-500", "border-blue-700",
              history.length === 0 || tutorialStep !== -1 || isProcessing
            )}

            {renderPowerUpBtn(
              'shuffle', 
              <Shuffle className="text-white" size={24} />, 
              "打乱", 
              handleShuffle, 
              "bg-purple-500", "border-purple-700",
              tutorialStep !== -1 || isProcessing
            )}
        </div>

        {/* Slot Bar Container + Temp Stack */}
        <div className="w-full max-w-lg h-20 sm:h-24 relative">
            <SlotBar tiles={slotTiles} />
            
            {/* Temp Stack */}
            {tempTiles.length > 0 && (
              <div 
                className="absolute -top-[90px] right-2 sm:-right-6 w-14 cursor-pointer z-50 animate-pop-in"
                style={{ height: '80px' }}
                onClick={handleTempTileClick}
                title="点击移回"
              >
                 {tempTiles.map((type, i) => {
                    // Visual Logic:
                    // We want to show the Top Tile (index length-1) fully.
                    // We want to show the Second Tile (index length-2) partially behind it (revealing its top half).
                    // All other tiles are hidden behind the Second Tile.
                    
                    const total = tempTiles.length;
                    const revIndex = total - 1 - i; // 0 = Top, 1 = Second, etc.
                    
                    // Top tile at bottom: 0.
                    // Second tile at bottom: 25px (pushed UP, so we see its top part behind the first one).
                    // Wait, if Second is at bottom: 25, it is physically higher on screen.
                    // Top tile (bottom: 0) is physically lower.
                    // If Top tile has z-index 10, it covers bottom part of Second tile.
                    // This reveals the TOP part of Second tile.
                    
                    let bottomOffset = 0;
                    let zIndexVal = 0;
                    let scaleVal = 1;
                    
                    if (revIndex === 0) {
                        // Top Tile
                        bottomOffset = 0;
                        zIndexVal = 10;
                        scaleVal = 1.05;
                    } else {
                        // All others stacked at offset position
                        bottomOffset = 25;
                        zIndexVal = 5 - (revIndex > 5 ? 5 : revIndex); // slight z layering for others
                        scaleVal = 1;
                    }

                    return (
                        <div 
                          key={i}
                          className={clsx(
                            "absolute w-12 h-14 rounded-lg flex items-center justify-center text-2xl shadow-md border border-slate-300 bg-gradient-to-br from-white to-slate-100",
                            "transition-all duration-300"
                          )}
                          style={{
                            bottom: `${bottomOffset}px`,
                            zIndex: zIndexVal,
                            transform: `scale(${scaleVal})`,
                            // Hide tiles deep in stack to prevent rendering glitch/mess
                            opacity: revIndex > 5 ? 0 : 1 
                          }}
                        >
                          {TILE_EMOJIS[type]}
                        </div>
                    );
                 })}
                 
                 {/* Count Badge - Repositioned to top right of container */}
                 {tempTiles.length > 0 && (
                   <div className="absolute -top-2 -right-2 z-[20]">
                      <span className="bg-red-500 text-white text-xs w-6 h-6 flex items-center justify-center rounded-full font-bold shadow-md border-2 border-white">
                        {tempTiles.length}
                      </span>
                   </div>
                 )}
              </div>
            )}
        </div>
      </div>
      
      {/* Tutorial Overlay */}
      {tutorialStep >= 0 && <TutorialOverlay step={tutorialStep} onNext={nextTutorialStep} />}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && status === GameStatus.PLAYING && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-xs w-full text-center animate-pop-in border-4 border-gray-100">
                <div className="mb-4 text-amber-500 flex justify-center"><AlertTriangle size={48} /></div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">重新开始?</h3>
                <p className="text-slate-600 mb-6">当前进度将丢失，确定要重置本关吗？</p>
                <div className="flex gap-3">
                    <button onClick={() => setShowResetConfirm(false)} className="flex-1 bg-gray-200 hover:bg-gray-300 text-slate-700 font-bold py-3 rounded-xl transition-colors">取消</button>
                    <button onClick={confirmReset} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl shadow-md border-b-4 border-red-700 active:border-b-0 active:translate-y-1 transition-all">重置</button>
                </div>
             </div>
        </div>
      )}

      {/* Power-Up Info Modal */}
      {activePowerUpModal && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full text-center animate-pop-in border-4 border-gray-100 relative">
                <button 
                    onClick={() => setActivePowerUpModal(null)} 
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                    <Plus size={24} className="rotate-45" />
                </button>
                
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600 shadow-inner">
                    <Gift size={40} />
                </div>
                
                <h3 className="text-2xl font-black text-slate-800 mb-2">
                    {POWERUP_INFOS[activePowerUpModal].title}
                </h3>
                <p className="text-slate-600 mb-8 px-4 leading-relaxed">
                    {POWERUP_INFOS[activePowerUpModal].desc}
                </p>
                
                <button 
                    onClick={grantPowerUp}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg border-b-4 border-green-700 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2"
                >
                    <Play size={20} fill="currentColor" />
                    获取次数 (+1)
                </button>
             </div>
        </div>
      )}

      {/* Win/Loss Modal */}
      {(status === GameStatus.WON || status === GameStatus.LOST) && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center animate-pop-in border-4 border-gray-100">
            <div className="text-6xl mb-4">{status === GameStatus.WON ? '🏆' : '🪦'}</div>
            <h2 className="text-3xl font-black mb-2 text-slate-800">
                {status === GameStatus.WON 
                    ? (levelIndex === LEVEL_CONFIGS.length - 1 ? '完美通关！' : '挑战成功！')
                    : '游戏结束'
                }
            </h2>
            <div className="min-h-[60px] flex items-center justify-center my-4">
              {loadingAI ? (
                 <span className="text-sm text-gray-400 animate-pulse">正在咨询羊羊先知...</span>
              ) : (
                <p className="text-lg text-slate-600 font-medium italic">"{commentary}"</p>
              )}
            </div>
            
            <div className="flex gap-3 mt-4">
               {/* Revive Button - Only visible if LOST and not used yet */}
               {status === GameStatus.LOST && !hasRevived && (
                   <button
                     onClick={handleRevive}
                     className="flex-1 bg-pink-500 hover:bg-pink-600 text-white font-bold py-3 rounded-xl shadow-lg border-b-4 border-pink-700 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2"
                   >
                     <HeartPulse size={20} />
                     复活
                   </button>
               )}

               <button
                 onClick={handleWinContinue}
                 className={clsx(
                   "bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-xl shadow-lg border-b-4 border-green-700 active:border-b-0 active:translate-y-1 transition-all",
                   status === GameStatus.LOST && !hasRevived ? "flex-1" : "w-full"
                 )}
               >
                 {status === GameStatus.WON 
                   ? (levelIndex === LEVEL_CONFIGS.length - 1 ? '重新开始' : '下一关')
                   : '再次挑战'
                 }
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}