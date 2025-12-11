import React from 'react';
import { Hand, Layers, Trophy } from 'lucide-react';

interface TutorialOverlayProps {
  step: number;
  onNext: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ step, onNext }) => {
  // Step 0: Welcome / Pick a tile
  if (step === 0) {
    return (
      <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
        <div className="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-24 flex flex-col items-center animate-bounce">
           <Hand className="text-white fill-white rotate-180 drop-shadow-lg mb-2" size={48} />
           <div className="bg-white/95 text-slate-800 px-5 py-3 rounded-2xl shadow-xl font-bold border-2 border-green-500 max-w-[220px] text-center backdrop-blur-sm">
             点击3个相同的方块消除！
           </div>
        </div>
      </div>
    );
  }

  // Step 1: Explain Slot Bar (After first click)
  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 pointer-events-none">
        <div className="absolute bottom-36 left-1/2 -translate-x-1/2 flex flex-col items-center animate-bounce">
           <div className="bg-white/95 text-slate-800 px-5 py-3 rounded-2xl shadow-xl mb-3 font-bold border-2 border-green-500 max-w-[260px] text-center backdrop-blur-sm">
             方块会进入这里。集齐3个即可消除！
           </div>
           <Hand className="text-white fill-white drop-shadow-lg" size={48} />
        </div>
      </div>
    );
  }

  // Step 2: Explain Blocked Tiles (After first match)
  if (step === 2) {
    return (
      <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
        <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full text-center border-4 border-slate-100 animate-pop-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-400 to-purple-500"></div>
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600">
             <Layers size={32} />
          </div>
          <h3 className="text-2xl font-black text-slate-800 mb-2">被遮挡的方块</h3>
          <p className="text-slate-600 mb-8 leading-relaxed">
            暗色的方块被压在下面。<br/>
            <strong>先消除上层方块</strong>才能解锁它们！
          </p>
          <button 
            onClick={onNext}
            className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg active:scale-95 transition-all"
          >
            明白了
          </button>
        </div>
      </div>
    );
  }

  // Step 3: Explain Winning Condition
  if (step === 3) {
    return (
      <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
        <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-sm w-full text-center border-4 border-green-100 animate-pop-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-400 to-emerald-500"></div>
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
             <Trophy size={32} />
          </div>
          <h3 className="text-2xl font-black text-slate-800 mb-2">胜利条件</h3>
          <p className="text-slate-600 mb-8 leading-relaxed">
            消除<strong>所有</strong>方块即可过关。<br/>
            <span className="text-red-500 text-sm font-bold block mt-2">⚠️ 注意：别让底部槽位填满！</span>
          </p>
          <button 
            onClick={onNext}
            className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3.5 px-8 rounded-xl shadow-lg border-b-4 border-green-700 active:border-b-0 active:translate-y-1 transition-all"
          >
            开始挑战！
          </button>
        </div>
      </div>
    );
  }

  return null;
};