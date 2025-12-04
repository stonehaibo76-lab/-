import React, { useState, useEffect, useCallback } from 'react';
import { Word, ReviewState, SRSGrade, DailyStat, View, Deck } from './types';
import { getInitialReviewState, calculateReview, isDue } from './utils/srs';
import { enrichWordWithAI } from './services/gemini';
import Dashboard from './components/Dashboard';
import Library from './components/Library';
import StudySession from './components/StudySession';
import { Layout, Book, Loader2, Sparkles, X, FileJson, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';

// Main App Component
export default function App() {
  // State
  const [decks, setDecks] = useState<Deck[]>([]);
  const [words, setWords] = useState<Word[]>([]);
  const [reviews, setReviews] = useState<Record<string, ReviewState>>({});
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [view, setView] = useState<View>('dashboard');
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  
  // Notification State
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [lastNotificationTime, setLastNotificationTime] = useState<number>(0);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newWordTerm, setNewWordTerm] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Import Preview State
  const [importPreview, setImportPreview] = useState<{
    type: 'backup' | 'list' | 'text';
    data: any;
    summary: string;
    targetDeckName?: string;
  } | null>(null);

  // Check initial notification permission
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Load data and migrate if necessary
  useEffect(() => {
    const storedDecksRaw = localStorage.getItem('lexicon_decks');
    const storedWordsRaw = localStorage.getItem('lexicon_words');
    const storedReviews = localStorage.getItem('lexicon_reviews');
    const storedStats = localStorage.getItem('lexicon_stats');

    let loadedDecks: Deck[] = storedDecksRaw ? JSON.parse(storedDecksRaw) : [];
    let loadedWords: Word[] = storedWordsRaw ? JSON.parse(storedWordsRaw) : [];
    
    // Migration: Create default deck if no decks exist
    if (loadedDecks.length === 0) {
      const defaultDeck: Deck = { 
        id: 'default-deck', 
        name: '默认词库', 
        description: '系统自动创建的词库', 
        createdAt: Date.now() 
      };
      loadedDecks = [defaultDeck];
    }

    // Migration: Assign orphan words to the first deck and Ensure IDs are strings
    const defaultDeckId = loadedDecks[0].id;
    let hasMigration = false;
    
    // Ensure Deck IDs are strings
    loadedDecks = loadedDecks.map(d => {
        if (typeof d.id !== 'string') {
            hasMigration = true;
            return { ...d, id: String(d.id) };
        }
        return d;
    });

    loadedWords = loadedWords.map(w => {
      let changed = false;
      
      // Ensure ID is string
      if (w.id && typeof w.id !== 'string') {
          w.id = String(w.id);
          changed = true;
      }
      
      // Ensure DeckID is string
      if (w.deckId && typeof w.deckId !== 'string') {
          w.deckId = String(w.deckId);
          changed = true;
      }

      if (!w.deckId) {
        w.deckId = String(defaultDeckId);
        changed = true;
      }
      
      if (changed) hasMigration = true;
      return w;
    });

    setDecks(loadedDecks);
    setWords(loadedWords);
    if (storedReviews) setReviews(JSON.parse(storedReviews));
    if (storedStats) setDailyStats(JSON.parse(storedStats));

    // Save migrated data immediately if changed
    if (hasMigration || !storedDecksRaw) {
       localStorage.setItem('lexicon_decks', JSON.stringify(loadedDecks));
       localStorage.setItem('lexicon_words', JSON.stringify(loadedWords));
    }
  }, []);

  // Persist State
  useEffect(() => {
    localStorage.setItem('lexicon_decks', JSON.stringify(decks));
  }, [decks]);

  useEffect(() => {
    localStorage.setItem('lexicon_words', JSON.stringify(words));
  }, [words]);

  useEffect(() => {
    localStorage.setItem('lexicon_reviews', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('lexicon_stats', JSON.stringify(dailyStats));
  }, [dailyStats]);

  // -- Notification Logic --
  const handleRequestNotification = useCallback(async () => {
    if (!('Notification' in window)) {
      alert("您的浏览器不支持桌面通知");
      return;
    }

    if (Notification.permission === 'denied') {
      alert("通知权限已被禁用。请在浏览器地址栏点击【锁图标】或【设置】中，手动允许通知权限，以便接收复习提醒。");
      return;
    }

    if (Notification.permission === 'granted') {
      alert("复习提醒功能已开启。");
      setNotificationPermission('granted');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      
      if (permission === 'granted') {
        new Notification('Lexicon AI', { 
          body: '复习提醒已开启！我们将根据记忆曲线在合适的时间提醒你。',
        });
      } else if (permission === 'denied') {
        alert("您拒绝了通知权限，将无法收到复习提醒。如需开启，请在浏览器设置中修改。");
      }
    } catch (e) {
      console.error("Notification permission error", e);
      alert("请求通知权限时发生未知错误。");
    }
  }, []);

  useEffect(() => {
    if (notificationPermission !== 'granted') return;

    const checkAndNotify = () => {
      const now = Date.now();
      // Throttle: Notify max once every hour
      if (now - lastNotificationTime < 3600000) return;

      const dueCount = (Object.values(reviews) as ReviewState[]).filter(isDue).length;
      
      if (dueCount > 0) {
        new Notification('该复习啦 🔔', {
          body: `你有 ${dueCount} 个单词达到了遗忘临界点，快来巩固记忆吧！`,
          tag: 'review-reminder'
        });
        setLastNotificationTime(now);
      }
    };
    
    checkAndNotify();
    const interval = setInterval(checkAndNotify, 60000);
    return () => clearInterval(interval);
  }, [reviews, notificationPermission, lastNotificationTime]);


  // -- Deck Management --
  const handleCreateDeck = (name: string, description: string) => {
    const newDeck: Deck = {
      id: crypto.randomUUID(),
      name,
      description,
      createdAt: Date.now()
    };
    setDecks(prev => [...prev, newDeck]);
  };

  const handleDeleteDeck = (deckId: string) => {
    // Strict string comparison
    setDecks(prev => prev.filter(d => String(d.id) !== String(deckId)));
    const wordsToDelete = words.filter(w => String(w.deckId) === String(deckId));
    setWords(prev => prev.filter(w => String(w.deckId) !== String(deckId)));
    setReviews(prev => {
      const next = { ...prev };
      wordsToDelete.forEach(w => delete next[w.id]);
      return next;
    });
    if (activeDeckId === deckId) setActiveDeckId(null);
  };

  // -- Import / Export --
  const handleExport = () => {
    const data = {
      version: 2,
      timestamp: new Date().toISOString(),
      decks,
      words,
      reviews,
      dailyStats
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lexicon-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) return;

      const targetDeckId = activeDeckId || decks[0]?.id;
      const targetDeckName = decks.find(d => d.id === targetDeckId)?.name || '默认词库';

      // 1. Try parsing as JSON first
      let jsonData: any = null;
      try {
        jsonData = JSON.parse(content);
      } catch (e) {
        // Not JSON
      }

      // --- STRATEGY A: JSON Data ---
      if (jsonData && typeof jsonData === 'object') {
        // Scenario 1: Full Backup
        const isFullBackup = !Array.isArray(jsonData) && (
            'decks' in jsonData || 'words' in jsonData || 'version' in jsonData
        );

        if (isFullBackup) {
            const deckCount = Array.isArray(jsonData.decks) ? jsonData.decks.length : 0;
            const wordCount = Array.isArray(jsonData.words) ? jsonData.words.length : 0;
            
            setImportPreview({
                type: 'backup',
                data: jsonData,
                summary: `包含 ${deckCount} 个词库，${wordCount} 个单词，以及学习进度。`,
                targetDeckName: '所有词库 (合并模式)'
            });
            return;
        }

        // Scenario 2: Simple Word List (Array)
        if (Array.isArray(jsonData)) {
            setImportPreview({
                type: 'list',
                data: jsonData,
                summary: `包含 ${jsonData.length} 条数据 (JSON 列表模式)。`,
                targetDeckName
            });
            return;
        }
      }

      // --- STRATEGY B: Plain Text / CSV Import ---
      const lines = content.split(/\r?\n/).filter(line => line.trim());
      setImportPreview({
          type: 'text',
          data: lines,
          summary: `包含 ${lines.length} 行文本 (TXT/CSV 模式)。`,
          targetDeckName
      });
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = () => {
      if (!importPreview) return;
      const { type, data } = importPreview;

      try {
          if (type === 'backup') {
              // ... Restore Logic ...
              const importedDecksRaw = Array.isArray(data.decks) ? data.decks : [];
              const importedDecks = importedDecksRaw.map((d: any) => ({
                  ...d,
                  id: String(d.id),
                  createdAt: Number(d.createdAt) || Date.now()
              }));

              const importedWordsRaw = Array.isArray(data.words) ? data.words : [];
              const importedWords = importedWordsRaw.map((w: any) => ({
                  ...w,
                  id: String(w.id),
                  deckId: String(w.deckId),
                  createdAt: Number(w.createdAt) || Date.now()
              }));

              const importedReviews = data.reviews || {};
              const importedStats = (Array.isArray(data.dailyStats) ? data.dailyStats : []) as DailyStat[];

              // 1. Merge Decks
              const deckMap = new Map<string, Deck>(decks.map(d => [String(d.id), d]));
              importedDecks.forEach((d: Deck) => deckMap.set(d.id, d));
              if (deckMap.size === 0) {
                  deckMap.set('default-deck', { id: 'default-deck', name: '默认词库', description: '', createdAt: Date.now() });
              }
              const newDecks = Array.from(deckMap.values());

              // 2. Merge Words
              const wordMap = new Map<string, Word>(words.map(w => [String(w.id), w]));
              const validDeckIds = new Set(newDecks.map(d => d.id));
              const fallbackDeckId = newDecks[0].id;

              importedWords.forEach((w: Word) => {
                  const safeDeckId = validDeckIds.has(w.deckId) ? w.deckId : fallbackDeckId;
                  wordMap.set(w.id, { ...w, deckId: safeDeckId });
              });
              const newWords = Array.from(wordMap.values());

              // 3. Merge Reviews
              const nextReviews = { ...reviews };
              Object.entries(importedReviews).forEach(([k, v]) => {
                  nextReviews[k] = v as ReviewState;
              });
              newWords.forEach(w => {
                  if (!nextReviews[w.id]) nextReviews[w.id] = getInitialReviewState(w.id);
              });

              // 4. Merge Stats
              const statMap = new Map<string, DailyStat>(dailyStats.map(s => [s.date, s]));
              importedStats.forEach((s) => {
                  if (statMap.has(s.date)) {
                      const prev = statMap.get(s.date)!;
                      statMap.set(s.date, { ...prev, count: Math.max(prev.count, s.count) });
                  } else {
                      statMap.set(s.date, s);
                  }
              });

              setDecks(newDecks);
              setWords(newWords);
              setReviews(nextReviews);
              setDailyStats(Array.from(statMap.values()).sort((a, b) => a.date.localeCompare(b.date)));
              alert("备份已成功恢复！");
          } else if (type === 'list' || type === 'text') {
              // ... Import List Logic ...
              const targetDeckId = activeDeckId || decks[0]?.id;
              if (!targetDeckId) throw new Error("无可用词库");

              const newWords: Word[] = [];
              const newReviews: Record<string, ReviewState> = {};
              let count = 0;

              if (type === 'list') {
                  // JSON Array import
                  data.forEach((item: any) => {
                      // Support both Object {term: '...'} and String "word"
                      let term = '';
                      let translation = '';
                      let definition = '';
                      let phonetic = '';
                      let mnemonics = '';
                      let exampleSentence = '';
                      let exampleTranslation = '';
                      let tags = ['导入'];

                      if (typeof item === 'string') {
                          term = item;
                      } else if (typeof item === 'object' && item !== null) {
                          term = item.term || item.word || '';
                          translation = item.translation || item.definition || '';
                          definition = item.definition || '';
                          phonetic = item.phonetic || '';
                          mnemonics = item.mnemonics || '';
                          exampleSentence = item.exampleSentence || '';
                          exampleTranslation = item.exampleTranslation || '';
                          if (item.tags) tags = item.tags;
                      }

                      if (term) {
                          const id = crypto.randomUUID();
                          newWords.push({
                              id,
                              deckId: targetDeckId,
                              term,
                              translation,
                              definition,
                              phonetic,
                              mnemonics,
                              exampleSentence,
                              exampleTranslation,
                              tags,
                              createdAt: Date.now()
                          });
                          newReviews[id] = getInitialReviewState(id);
                          count++;
                      }
                  });
              } else {
                  // Text Lines import
                  (data as string[]).forEach(line => {
                      const text = line.trim();
                      if (!text) return;
                      let term = text;
                      let translation = '';
                      
                      if (text.includes('\t')) {
                          const parts = text.split('\t');
                          term = parts[0].trim();
                          translation = parts.slice(1).join(' ').trim();
                      } else if (text.includes(',')) {
                          const parts = text.split(',');
                          term = parts[0].trim();
                          translation = parts.slice(1).join(',').trim();
                      }

                      if (term) {
                          const id = crypto.randomUUID();
                          newWords.push({
                              id,
                              deckId: targetDeckId,
                              term,
                              translation,
                              definition: '',
                              phonetic: '',
                              mnemonics: '',
                              exampleSentence: '',
                              exampleTranslation: '',
                              tags: ['导入'],
                              createdAt: Date.now()
                          });
                          newReviews[id] = getInitialReviewState(id);
                          count++;
                      }
                  });
              }

              if (count > 0) {
                  setWords(prev => [...prev, ...newWords]);
                  setReviews(prev => ({ ...prev, ...newReviews }));
                  alert(`成功导入 ${count} 个单词！`);
              } else {
                  alert("未能识别出有效单词。");
              }
          }
      } catch (err: any) {
          console.error(err);
          alert(`导入出错: ${err.message}`);
      } finally {
          setImportPreview(null);
      }
  };

  // -- Word Management --
  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWordTerm.trim()) return;
    
    const targetDeckId = activeDeckId || decks[0]?.id;
    if (!targetDeckId) {
        alert("请先创建一个词库");
        return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const aiData = await enrichWordWithAI(newWordTerm);
      
      const newWord: Word = {
        id: crypto.randomUUID(),
        deckId: targetDeckId,
        term: newWordTerm,
        definition: aiData.definition,
        translation: aiData.translation,
        phonetic: aiData.phonetic,
        mnemonics: aiData.mnemonics,
        exampleSentence: aiData.exampleSentence,
        exampleTranslation: aiData.exampleTranslation,
        tags: aiData.tags || [],
        createdAt: Date.now()
      };

      setWords(prev => [newWord, ...prev]);
      setReviews(prev => ({ ...prev, [newWord.id]: getInitialReviewState(newWord.id) }));
      setNewWordTerm('');
      setIsAddModalOpen(false);
    } catch (error) {
      console.error(error);
      setGenerationError("AI 生成失败，请检查网络或 API Key。");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateWord = (updatedWord: Word) => {
    setWords(prev => prev.map(w => String(w.id) === String(updatedWord.id) ? updatedWord : w));
  };

  const handleDeleteWord = (id: string) => {
    // Strict string comparison
    setWords(prev => prev.filter(w => String(w.id) !== String(id)));
    setReviews(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
    });
  };

  const handleReviewResult = useCallback((wordId: string, grade: SRSGrade) => {
    setReviews(prev => {
      const current = prev[wordId] || getInitialReviewState(wordId);
      const next = calculateReview(current, grade);
      return { ...prev, [wordId]: next };
    });

    const today = new Date().toISOString().split('T')[0];
    setDailyStats(prev => {
      const existing = prev.find(s => s.date === today);
      if (existing) {
        return prev.map(s => s.date === today ? { ...s, count: s.count + 1 } : s);
      }
      return [...prev, { date: today, count: 1 }];
    });
  }, []);

  const getStudyQueue = () => {
    // Global review: Get all due words from ALL decks
    const dueReviewIds = (Object.values(reviews) as ReviewState[])
      .filter(isDue)
      .map(r => r.wordId);
    
    return words
      .filter(w => dueReviewIds.includes(w.id))
      .map(w => ({ word: w, review: reviews[w.id] }))
      .sort(() => Math.random() - 0.5);
  };

  const renderContent = () => {
    switch (view) {
      case 'dashboard':
        return (
          <Dashboard 
            words={words}
            reviews={reviews}
            dailyStats={dailyStats}
            notificationPermission={notificationPermission}
            onStartStudy={() => setView('study')}
            onAddWord={() => {
                if (decks.length === 0) {
                    alert('请先在词库页面创建一个词库。');
                    setView('library');
                } else {
                    setIsAddModalOpen(true);
                }
            }}
            onGoToLibrary={() => setView('library')}
            onRequestNotification={handleRequestNotification}
          />
        );
      case 'library':
        return (
          <Library 
            words={words} 
            decks={decks}
            reviews={reviews}
            activeDeckId={activeDeckId}
            onSelectDeck={setActiveDeckId}
            onCreateDeck={handleCreateDeck}
            onDeleteDeck={handleDeleteDeck}
            onDeleteWord={handleDeleteWord}
            onUpdateWord={handleUpdateWord}
            onAddWord={() => setIsAddModalOpen(true)}
            onExport={handleExport}
            onImport={handleImport}
          />
        );
      case 'study':
        return (
          <StudySession 
            queue={getStudyQueue()}
            onResult={handleReviewResult}
            onComplete={() => setView('dashboard')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-20 md:w-64 bg-white border-r border-slate-200 flex flex-col justify-between z-20">
        <div>
            <div className="h-16 flex items-center justify-center md:justify-start md:px-6 border-b border-slate-100">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">L</div>
            <span className="ml-3 font-bold text-xl hidden md:block text-slate-800">Lexicon AI</span>
            </div>
            <nav className="p-4 space-y-2">
            <button 
                onClick={() => { setView('dashboard'); setActiveDeckId(null); }}
                className={`w-full flex items-center p-3 rounded-xl transition-all ${view === 'dashboard' ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
            >
                <Layout size={20} />
                <span className="ml-3 hidden md:block">概览</span>
            </button>
            <button 
                onClick={() => { setView('library'); setActiveDeckId(null); }}
                className={`w-full flex items-center p-3 rounded-xl transition-all ${view === 'library' ? 'bg-indigo-50 text-indigo-600 font-medium' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
            >
                <Book size={20} />
                <span className="ml-3 hidden md:block">词库</span>
            </button>
            </nav>
        </div>
        <div className="p-4 border-t border-slate-100">
            <div className="bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl p-4 text-white hidden md:block">
                <h4 className="font-bold text-sm mb-1">Gemini Pro Inside</h4>
                <p className="text-xs text-indigo-100 opacity-80">AI 驱动的学习体验</p>
            </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center px-6 justify-between sticky top-0 z-10">
            <h2 className="text-lg font-semibold capitalize text-slate-700">
                {view === 'dashboard' ? '学习概览' : view === 'library' ? '单词管理' : '专注模式'}
            </h2>
        </header>
        <div className="flex-1 overflow-y-auto no-scrollbar">
             {renderContent()}
        </div>
      </main>

      {/* Add Word Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 transform transition-all scale-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="text-amber-400" size={20} />
                AI 添加单词
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleAddWord}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-600 mb-2">输入你想学习的单词</label>
                <input 
                  type="text" 
                  autoFocus
                  placeholder="例如：Serendipity"
                  value={newWordTerm}
                  onChange={(e) => setNewWordTerm(e.target.value)}
                  className="w-full p-4 text-lg border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>目标词库: <span className="text-indigo-600 font-semibold">{decks.find(d => d.id === (activeDeckId || decks[0]?.id))?.name || "未选择"}</span></span>
                  <span>Gemini AI 自动生成</span>
                </div>
              </div>

              {generationError && (
                  <div className="mb-4 p-3 bg-rose-50 text-rose-600 text-sm rounded-lg">
                      {generationError}
                  </div>
              )}
              
              <button 
                type="submit" 
                disabled={isGenerating || !newWordTerm.trim()}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl font-semibold transition-all flex justify-center items-center gap-2 shadow-lg shadow-indigo-200"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    正在生成中...
                  </>
                ) : '生成并添加'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Import Confirmation Modal */}
      {importPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 transform transition-all scale-100">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4 text-indigo-600">
                  {importPreview.type === 'backup' ? <AlertTriangle size={24} /> : <FileText size={24} />}
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  确认导入?
                </h3>
                <div className="text-sm text-slate-500 mt-2 bg-slate-50 p-3 rounded-lg w-full text-left border border-slate-100">
                    <p className="font-semibold mb-1 text-slate-700">内容分析:</p>
                    <p>{importPreview.summary}</p>
                    {importPreview.targetDeckName && (
                        <p className="mt-2 text-xs text-indigo-600 font-medium">目标: {importPreview.targetDeckName}</p>
                    )}
                </div>
                {importPreview.type === 'backup' && (
                    <p className="text-xs text-rose-500 mt-3">注意：导入备份可能会覆盖现有的相同ID数据。</p>
                )}
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setImportPreview(null)}
                  className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={handleExecuteImport}
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                >
                  开始导入
                </button>
              </div>
            </div>
          </div>
      )}
    </div>
  );
}