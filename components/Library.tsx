import React, { useState, useRef } from 'react';
import { Word, ReviewState, Deck } from '../types';
import { getReviewStatusLabel, isDue } from '../utils/srs';
import { Trash2, Search, Plus, Download, Upload, Folder, ChevronLeft, BookOpen, MoreVertical, Calendar, FileText, Pencil, X, Save, AlertTriangle } from 'lucide-react';

interface LibraryProps {
  words: Word[];
  decks: Deck[];
  reviews: Record<string, ReviewState>;
  activeDeckId: string | null;
  onSelectDeck: (id: string | null) => void;
  onCreateDeck: (name: string, description: string) => void;
  onDeleteDeck: (id: string) => void;
  onDeleteWord: (id: string) => void;
  onUpdateWord: (word: Word) => void;
  onAddWord: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

interface DeleteAction {
  type: 'deck' | 'word';
  id: string;
  name?: string; // For display in modal
}

const Library: React.FC<LibraryProps> = ({ 
  words, 
  decks,
  reviews, 
  activeDeckId,
  onSelectDeck,
  onCreateDeck,
  onDeleteDeck,
  onDeleteWord, 
  onUpdateWord,
  onAddWord,
  onExport,
  onImport
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreatingDeck, setIsCreatingDeck] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');
  const [editingWord, setEditingWord] = useState<Word | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteAction | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // -- Render Deck List View --
  if (!activeDeckId) {
    return (
      <div className="max-w-5xl mx-auto p-6 h-full flex flex-col">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">我的词库</h2>
            <p className="text-slate-500 mt-1">管理你的单词本</p>
          </div>
          
          <div className="flex gap-2">
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              accept=".json,.txt,.csv"
              className="hidden"
            />
             <button 
               onClick={onExport}
               className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
             >
               <Download size={18} />
               <span className="hidden sm:inline">备份</span>
             </button>
             <button 
               onClick={() => fileInputRef.current?.click()}
               className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm"
             >
               <Upload size={18} />
               <span className="hidden sm:inline">导入 / 恢复</span>
             </button>
             <button 
              onClick={() => setIsCreatingDeck(true)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-200 ml-2"
            >
              <Plus size={18} />
              新建词库
            </button>
          </div>
        </div>

        {/* Create Deck Form */}
        {isCreatingDeck && (
          <div className="mb-8 bg-indigo-50 p-6 rounded-xl border border-indigo-100 animate-in slide-in-from-top-4">
            <h3 className="font-bold text-indigo-900 mb-4">新建词库</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <input 
                type="text" 
                placeholder="词库名称 (例如: 考研英语)" 
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                className="p-3 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                autoFocus
              />
              <input 
                type="text" 
                placeholder="描述 (可选)" 
                value={newDeckDesc}
                onChange={(e) => setNewDeckDesc(e.target.value)}
                className="p-3 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  if (newDeckName.trim()) {
                    onCreateDeck(newDeckName, newDeckDesc);
                    setNewDeckName('');
                    setNewDeckDesc('');
                    setIsCreatingDeck(false);
                  }
                }}
                disabled={!newDeckName.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                创建
              </button>
              <button 
                onClick={() => setIsCreatingDeck(false)}
                className="px-4 py-2 bg-white text-slate-600 rounded-lg font-medium hover:bg-slate-50 border border-slate-200"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* Deck Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {decks.map(deck => {
            const deckWords = words.filter(w => w.deckId === deck.id);
            const dueCount = deckWords.filter(w => isDue(reviews[w.id])).length;
            
            return (
              <div 
                key={deck.id}
                onClick={() => onSelectDeck(deck.id)}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <Folder size={24} />
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirmation({ type: 'deck', id: deck.id, name: deck.name });
                    }}
                    className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors z-10"
                    type="button"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                
                <h3 className="text-xl font-bold text-slate-800 mb-1">{deck.name}</h3>
                <p className="text-slate-500 text-sm mb-4 line-clamp-1">{deck.description || '暂无描述'}</p>
                
                <div className="flex items-center gap-4 text-sm text-slate-500 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <FileText size={14} />
                    <span>{deckWords.length} 单词</span>
                  </div>
                  {dueCount > 0 && (
                    <div className="flex items-center gap-1 text-amber-600 font-medium">
                      <Calendar size={14} />
                      <span>{dueCount} 待复习</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {/* Empty State Helper */}
          {decks.length === 0 && (
            <div className="col-span-full text-center py-12 text-slate-400 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
              <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
              <p>还没有创建词库</p>
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirmation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 transform transition-all scale-100">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mb-4 text-rose-600">
                  <AlertTriangle size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  确认删除?
                </h3>
                <p className="text-slate-500 mt-2">
                  {deleteConfirmation.type === 'deck' 
                    ? `你确定要删除词库 "${deleteConfirmation.name}" 吗？该操作将永久删除其中的所有单词，且无法撤销。`
                    : `你确定要删除这个单词吗？该操作无法撤销。`
                  }
                </p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirmation(null)}
                  className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={() => {
                    if (deleteConfirmation.type === 'deck') {
                      onDeleteDeck(deleteConfirmation.id);
                    } else {
                      onDeleteWord(deleteConfirmation.id);
                    }
                    setDeleteConfirmation(null);
                  }}
                  className="flex-1 py-2.5 bg-rose-600 text-white rounded-lg font-medium hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -- Render Word List View (Inside a Deck) --
  const activeDeck = decks.find(d => d.id === activeDeckId);
  const filteredWords = words
    .filter(w => w.deckId === activeDeckId)
    .filter(w => 
      w.term.toLowerCase().includes(searchTerm.toLowerCase()) || 
      w.translation.includes(searchTerm)
    )
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="max-w-5xl mx-auto p-6 h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-2">
           <button 
             onClick={() => onSelectDeck(null)}
             className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
           >
             <ChevronLeft size={24} />
           </button>
           <div>
             <h2 className="text-2xl font-bold text-slate-800">{activeDeck?.name || '词库'}</h2>
             <p className="text-sm text-slate-500">{filteredWords.length} 个单词</p>
           </div>
        </div>
        
        <div className="flex gap-2 w-full md:w-auto">
           <div className="relative flex-1 md:w-64">
             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
             <input 
               type="text" 
               placeholder="搜索..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
             />
           </div>
           <input 
              type="file" 
              ref={fileInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              accept=".json,.txt,.csv"
              className="hidden"
            />
           <button 
               onClick={() => fileInputRef.current?.click()}
               className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm whitespace-nowrap"
             >
               <Upload size={18} />
               <span className="hidden sm:inline">导入</span>
             </button>
           <button 
            onClick={onAddWord}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-200 ml-2 whitespace-nowrap"
          >
            <Plus size={18} />
            <span className="hidden sm:inline">添加单词</span>
          </button>
        </div>
      </div>

      {/* Word List Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto overflow-y-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr>
                <th className="p-4 font-semibold text-slate-500 text-sm w-1/4">单词</th>
                <th className="p-4 font-semibold text-slate-500 text-sm w-1/3">释义</th>
                <th className="p-4 font-semibold text-slate-500 text-sm hidden md:table-cell">标签</th>
                <th className="p-4 font-semibold text-slate-500 text-sm">状态</th>
                <th className="p-4 font-semibold text-slate-500 text-sm text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWords.length > 0 ? (
                filteredWords.map(word => {
                  const review = reviews[word.id];
                  const status = review ? getReviewStatusLabel(review) : '未开始';
                  
                  return (
                    <tr key={word.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="p-4 align-top">
                        <div className="font-bold text-slate-800 text-lg">{word.term}</div>
                        <div className="text-xs text-slate-400 font-mono mt-1">{word.phonetic}</div>
                      </td>
                      <td className="p-4 align-top">
                        <div className="text-slate-700 font-medium">{word.translation}</div>
                        <div className="text-xs text-slate-400 mt-1 italic line-clamp-2">{word.definition}</div>
                      </td>
                       <td className="p-4 hidden md:table-cell align-top">
                         <div className="flex gap-1 flex-wrap">
                           {word.tags?.slice(0,3).map(t => (
                             <span key={t} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                               {t}
                             </span>
                           ))}
                         </div>
                      </td>
                      <td className="p-4 align-top">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          status === '已掌握' ? 'bg-emerald-100 text-emerald-700' :
                          status === '复习中' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {status}
                        </span>
                      </td>
                      <td className="p-4 text-right align-top">
                        <div className="flex justify-end gap-2">
                           <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                setEditingWord(word);
                            }}
                            className="p-2 text-slate-300 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="编辑"
                            type="button"
                          >
                            <Pencil size={18} />
                          </button>
                          <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmation({ type: 'word', id: word.id, name: word.term });
                            }}
                            className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="删除"
                            type="button"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-400">
                    {words.filter(w => w.deckId === activeDeckId).length === 0 
                      ? "这个词库是空的，快去添加单词吧！" 
                      : "没有找到匹配的单词"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editingWord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                      <Pencil className="text-indigo-600" size={20} />
                      编辑单词
                    </h3>
                    <button onClick={() => setEditingWord(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                      <X size={24} />
                    </button>
                </div>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">单词拼写</label>
                            <input type="text" value={editingWord.term} 
                                onChange={e => setEditingWord({...editingWord, term: e.target.value})}
                                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">音标</label>
                            <input type="text" value={editingWord.phonetic || ''} 
                                onChange={e => setEditingWord({...editingWord, phonetic: e.target.value})}
                                className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono" />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">中文释义</label>
                        <input type="text" value={editingWord.translation} 
                            onChange={e => setEditingWord({...editingWord, translation: e.target.value})}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">助记 (Mnemonics)</label>
                        <textarea rows={2} value={editingWord.mnemonics || ''} 
                            onChange={e => setEditingWord({...editingWord, mnemonics: e.target.value})}
                            className="w-full p-2 border border-amber-200 bg-amber-50 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                            placeholder="输入记忆小贴士..." />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">英文定义</label>
                        <textarea rows={2} value={editingWord.definition} 
                            onChange={e => setEditingWord({...editingWord, definition: e.target.value})}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">例句 (英文)</label>
                        <textarea rows={2} value={editingWord.exampleSentence} 
                            onChange={e => setEditingWord({...editingWord, exampleSentence: e.target.value})}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">例句 (中文)</label>
                        <input type="text" value={editingWord.exampleTranslation} 
                            onChange={e => setEditingWord({...editingWord, exampleTranslation: e.target.value})}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">标签 (逗号分隔)</label>
                        <input type="text" value={editingWord.tags.join(', ')} 
                            onChange={e => setEditingWord({...editingWord, tags: e.target.value.split(/[,，]/).map(t => t.trim()).filter(Boolean)})}
                            placeholder="例如: TOEFL, 名词, 商务"
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                </div>
                 <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-slate-100">
                     <button 
                        onClick={() => setEditingWord(null)} 
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                    >
                        取消
                     </button>
                     <button 
                        onClick={() => { onUpdateWord(editingWord); setEditingWord(null); }} 
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium flex items-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        <Save size={18} />
                        保存修改
                     </button>
                 </div>
            </div>
        </div>
      )}

      {/* Reused Delete Modal */}
      {deleteConfirmation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 transform transition-all scale-100">
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mb-4 text-rose-600">
                  <AlertTriangle size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  确认删除?
                </h3>
                <p className="text-slate-500 mt-2">
                  {deleteConfirmation.type === 'deck' 
                    ? `你确定要删除词库 "${deleteConfirmation.name}" 吗？该操作将永久删除其中的所有单词，且无法撤销。`
                    : `你确定要删除单词 "${deleteConfirmation.name}" 吗？该操作无法撤销。`
                  }
                </p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirmation(null)}
                  className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={() => {
                    if (deleteConfirmation.type === 'deck') {
                      onDeleteDeck(deleteConfirmation.id);
                    } else {
                      onDeleteWord(deleteConfirmation.id);
                    }
                    setDeleteConfirmation(null);
                  }}
                  className="flex-1 py-2.5 bg-rose-600 text-white rounded-lg font-medium hover:bg-rose-700 transition-colors shadow-lg shadow-rose-200"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default Library;