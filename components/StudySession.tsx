import React, { useState, useEffect } from 'react';
import { Word, ReviewState, SRSGrade } from '../types';
import { CheckCircle2, XCircle, RotateCcw, Brain, Volume2, Lightbulb } from 'lucide-react';

interface StudySessionProps {
  queue: { word: Word; review: ReviewState }[];
  onResult: (wordId: string, grade: SRSGrade) => void;
  onComplete: () => void;
}

const StudySession: React.FC<StudySessionProps> = ({ queue, onResult, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Reset state when queue changes significantly (e.g. starting new session)
  useEffect(() => {
    if (queue.length === 0) return;
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [queue.length]); // Simplified dependency

  if (queue.length === 0 || currentIndex >= queue.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-12 h-12 text-green-600" />
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-2">今日任务完成!</h2>
        <p className="text-slate-500 max-w-md">
          你已经完成了所有待复习的单词。保持这个节奏，记忆力会越来越强！
        </p>
        <button
          onClick={onComplete}
          className="mt-8 px-8 py-3 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
        >
          返回主页
        </button>
      </div>
    );
  }

  const currentItem = queue[currentIndex];
  const { word } = currentItem;

  const handleGrade = (grade: SRSGrade) => {
    onResult(word.id, grade);
    setIsFlipped(false);
    if (currentIndex < queue.length) {
        setCurrentIndex(prev => prev + 1);
    }
  };

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const utterance = new SpeechSynthesisUtterance(word.term);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col py-4">
      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
        <div 
          className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${((currentIndex) / queue.length) * 100}%` }}
        ></div>
      </div>

      <div className="text-center mb-4 text-slate-500 font-medium">
        剩余 {queue.length - currentIndex} 个单词
      </div>

      {/* Flashcard Area - Preserves 3D perspective */}
      <div className="flex-1 relative perspective-1000 group cursor-pointer" onClick={() => !isFlipped && setIsFlipped(true)}>
        <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          {/* Front */}
          <div className="absolute w-full h-full backface-hidden bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center justify-center p-8 hover:shadow-2xl transition-shadow">
            <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold tracking-wide mb-4 uppercase">
              Word
            </span>
            <h1 className="text-5xl md:text-6xl font-bold text-slate-800 mb-4">{word.term}</h1>
            {word.phonetic && (
               <div className="flex items-center gap-2 text-slate-500 text-xl font-mono bg-slate-50 px-4 py-1 rounded-lg">
                  <span>{word.phonetic}</span>
                  <button onClick={playAudio} className="p-1 hover:text-indigo-600 transition-colors">
                    <Volume2 size={20} />
                  </button>
               </div>
            )}
             <p className="mt-12 text-slate-400 text-sm">点击卡片查看释义</p>
          </div>

          {/* Back */}
          <div className="absolute w-full h-full backface-hidden rotate-y-180 bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col p-8 overflow-y-auto">
             <div className="flex justify-between items-start mb-6 border-b pb-4 border-slate-100">
                <div>
                  <h2 className="text-3xl font-bold text-slate-800">{word.term}</h2>
                  <p className="text-indigo-600 font-medium mt-1">{word.translation}</p>
                </div>
                <button onClick={playAudio} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
                   <Volume2 size={20} className="text-slate-700" />
                </button>
             </div>

             <div className="space-y-6 text-left flex-1">
                {word.mnemonics && (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                     <h3 className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                       <Lightbulb size={14} /> 记忆小贴士
                     </h3>
                     <p className="text-amber-800 text-sm leading-relaxed">{word.mnemonics}</p>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">English Definition</h3>
                  <p className="text-slate-700 leading-relaxed italic">{word.definition}</p>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Example</h3>
                  <p className="text-slate-800 text-lg font-medium leading-relaxed">"{word.exampleSentence}"</p>
                  <p className="text-slate-500 mt-1">{word.exampleTranslation}</p>
                </div>

                {word.tags && word.tags.length > 0 && (
                  <div>
                     <div className="flex flex-wrap gap-2">
                       {word.tags.map(tag => (
                         <span key={tag} className="px-2 py-1 bg-slate-100 text-slate-500 rounded text-xs">#{tag}</span>
                       ))}
                     </div>
                  </div>
                )}
             </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      {isFlipped ? (
        <div className="h-24 grid grid-cols-4 gap-3 mt-6 animate-slide-up">
          <button onClick={() => handleGrade(SRSGrade.AGAIN)} className="flex flex-col items-center justify-center bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200 transition-all">
            <span className="font-bold text-lg">忘记</span>
            <span className="text-xs opacity-75">重来</span>
          </button>
          <button onClick={() => handleGrade(SRSGrade.HARD)} className="flex flex-col items-center justify-center bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-xl border border-orange-200 transition-all">
            <span className="font-bold text-lg">困难</span>
            <span className="text-xs opacity-75">3天</span>
          </button>
          <button onClick={() => handleGrade(SRSGrade.GOOD)} className="flex flex-col items-center justify-center bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl border border-blue-200 transition-all">
            <span className="font-bold text-lg">记得</span>
            <span className="text-xs opacity-75">7天</span>
          </button>
          <button onClick={() => handleGrade(SRSGrade.EASY)} className="flex flex-col items-center justify-center bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl border border-emerald-200 transition-all">
            <span className="font-bold text-lg">简单</span>
            <span className="text-xs opacity-75">14天</span>
          </button>
        </div>
      ) : (
         <div className="h-24 flex items-center justify-center mt-6">
           <p className="text-slate-400 animate-pulse">思考一下，然后翻转卡片</p>
         </div>
      )}
      
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
        @keyframes slide-up {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default StudySession;