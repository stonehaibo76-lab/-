import React from 'react';
import { Word, ReviewState, DailyStat } from '../types';
import { isDue } from '../utils/srs';
import { Play, BookOpen, Trophy, TrendingUp, Clock, Plus, Brain, Bell, BellOff } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  words: Word[];
  reviews: Record<string, ReviewState>;
  dailyStats: DailyStat[];
  notificationPermission: NotificationPermission;
  onStartStudy: () => void;
  onAddWord: () => void;
  onGoToLibrary: () => void;
  onRequestNotification: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  words, 
  reviews, 
  dailyStats, 
  notificationPermission,
  onStartStudy, 
  onAddWord,
  onGoToLibrary,
  onRequestNotification
}) => {
  const reviewValues = Object.values(reviews) as ReviewState[];
  const dueCount = reviewValues.filter(isDue).length;
  const totalLearned = reviewValues.filter(r => r.repetition > 0).length;
  const totalMastered = reviewValues.filter(r => r.interval > 21).length;

  // Prepare data for the chart (Last 7 days)
  const chartData = dailyStats.slice(-7);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">你好，学习者! 👋</h1>
          <p className="text-slate-500">坚持背单词，积少成多。</p>
        </div>
        <div className="flex gap-3">
           <button 
             onClick={onRequestNotification}
             title={notificationPermission === 'granted' ? '复习提醒已开启' : '开启复习提醒'}
             className={`p-2 rounded-lg border transition-colors flex items-center justify-center ${
                notificationPermission === 'granted' 
                ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                : 'bg-white border-slate-200 text-slate-400 hover:text-indigo-600'
             }`}
           >
             {notificationPermission === 'granted' ? <Bell size={18} /> : <BellOff size={18} />}
           </button>
           <button 
             onClick={onAddWord}
             className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium shadow-sm"
           >
             <Plus size={18} />
             添加新词
           </button>
        </div>
      </div>

      {/* Hero Action Card */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">
            {dueCount > 0 ? `今日待复习: ${dueCount} 个单词` : "今日任务已完成!"}
          </h2>
          <p className="text-indigo-100 text-lg mb-6 max-w-lg">
            {dueCount > 0 
              ? "基于艾宾浩斯记忆曲线，现在是最佳的复习时间。" 
              : "你可以去词库添加新词，或者休息一下。"}
          </p>
          <button 
            onClick={onStartStudy}
            disabled={dueCount === 0 && words.length > 0 && Object.keys(reviews).length === words.length}
            className={`flex items-center gap-3 px-8 py-3 rounded-full font-bold text-indigo-700 transition-all shadow-lg ${
              dueCount > 0 
                ? 'bg-white hover:bg-indigo-50 transform hover:scale-105' 
                : 'bg-indigo-200 cursor-not-allowed opacity-80'
            }`}
          >
            <Play fill="currentColor" />
            {dueCount > 0 ? '开始复习' : '暂无待复习'}
          </button>
        </div>
        
        {/* Decorative Background */}
        <div className="absolute right-0 top-0 h-full w-1/3 bg-white opacity-5 transform skew-x-12 translate-x-12"></div>
        <Brain className="absolute -right-8 -bottom-8 text-white opacity-10 w-64 h-64" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <BookOpen size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">词库总量</p>
              <h3 className="text-2xl font-bold text-slate-800">{words.length}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-lg">
              <Trophy size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">已熟练掌握</p>
              <h3 className="text-2xl font-bold text-slate-800">{totalMastered}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-50 text-orange-600 rounded-lg">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">正在学习</p>
              <h3 className="text-2xl font-bold text-slate-800">{totalLearned}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Chart */}
      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Clock size={20} className="text-slate-400" />
            近期学习趋势
          </h3>
        </div>
        <div className="h-64 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#94a3b8', fontSize: 12}} 
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{fill: '#f1f5f9', radius: 4}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" radius={[4, 4, 4, 4]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === chartData.length - 1 ? '#4f46e5' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-sm">
              暂无复习数据，开始学习来点亮图表！
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;