import React, { useState } from 'react';
import { 
  X, Flame, Clock, Award, Activity, Calendar, TrendingUp, Sparkles, 
  CheckCircle2, Lock, BarChart3, Sun, Sunset, Moon, Timer, PlusCircle
} from 'lucide-react';
import { UserStats } from '../types/breathwork';
import { 
  ALL_ACHIEVEMENTS, 
  computeEnhancedAnalytics, 
  getLast14DaysActivity 
} from '../utils/storage';

interface StatsDrawerProps {
  stats: UserStats;
  onClose: () => void;
  onRefreshData?: () => void;
  onOpenPatternStudio?: () => void;
}

export const StatsDrawer: React.FC<StatsDrawerProps> = ({
  stats,
  onClose,
  onRefreshData: _onRefreshData,
  onOpenPatternStudio,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'achievements' | 'log'>('overview');

  const analytics = computeEnhancedAnalytics(stats);
  const activity14Days = getLast14DaysActivity(stats.history);
  const unlockedAchievementsList = stats.achievements || stats.unlockedAchievements || [];

  // Formatter for minutes
  const formatTime = (mins: number) => {
    if (mins < 60) return `${Math.round(mins)}m`;
    const hrs = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${hrs}h ${m}m`;
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg h-full bg-[#08150f] border-l border-emerald-950 text-slate-200 p-5 sm:p-7 flex flex-col justify-between overflow-y-auto no-scrollbar shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-emerald-950">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Somatic Telemetry</h2>
                <p className="text-xs text-slate-400 font-mono">Habits, streaks &amp; clinical milestones</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-full bg-[#0d2217] text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-[#0a1a12]/80 border border-emerald-950/80 rounded-2xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-400 mb-1">
                <Flame className="w-4 h-4 fill-amber-400" />
                <span className="font-mono font-bold text-lg text-white">{stats.currentStreak}</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Day Streak</div>
            </div>

            <div className="bg-[#0a1a12]/80 border border-emerald-950/80 rounded-2xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-emerald-400 mb-1">
                <Clock className="w-4 h-4" />
                <span className="font-mono font-bold text-lg text-white">{formatTime(stats.totalMinutes)}</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Mindful Time</div>
            </div>

            <div className="bg-[#0a1a12]/80 border border-emerald-950/80 rounded-2xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-teal-400 mb-1">
                <Activity className="w-4 h-4" />
                <span className="font-mono font-bold text-lg text-white">{stats.totalSessions}</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">Sessions</div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex rounded-2xl bg-[#06120c] p-1 border border-emerald-950">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 py-2 rounded-xl text-xs font-medium transition text-center ${
                activeTab === 'overview'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('achievements')}
              className={`flex-1 py-2 rounded-xl text-xs font-medium transition text-center ${
                activeTab === 'achievements'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Milestones ({unlockedAchievementsList.length})
            </button>
            <button
              onClick={() => setActiveTab('log')}
              className={`flex-1 py-2 rounded-xl text-xs font-medium transition text-center ${
                activeTab === 'log'
                  ? 'bg-emerald-950/80 text-white font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Recent History
            </button>
          </div>

          {/* TAB 1: ADVANCED ANALYTICS OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* 30-Day Activity Bar Chart */}
              <div className="bg-[#0a1a12]/80 border border-emerald-950/90 rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    30-Day Practice Frequency
                  </span>
                  <span className="text-[11px] font-mono text-emerald-300">
                    {analytics.monthlyMinutes}m this month
                  </span>
                </div>

                <div className="h-24 flex items-end gap-1 pt-4 pb-2 px-1 border-b border-emerald-950">
                  {analytics.rolling30Days.map((d: { date: string; shortDate: string; minutes: number; sessions: number }, i: number) => {
                    const maxVal = Math.max(1, ...analytics.rolling30Days.map((x: { minutes: number }) => x.minutes));
                    const heightPct = Math.max(8, (d.minutes / maxVal) * 100);
                    const isToday = i === analytics.rolling30Days.length - 1;

                    return (
                      <div
                        key={d.date}
                        className="flex-1 flex flex-col items-center group relative h-full justify-end"
                      >
                        {/* Hover Tooltip */}
                        <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-[#0d261a] border border-emerald-800 text-[10px] font-mono py-1 px-2 rounded-lg whitespace-nowrap shadow-xl z-20 text-slate-200">
                          {d.date}: {d.minutes}m ({d.sessions} sessions)
                        </div>

                        <div
                          style={{ height: d.sessions > 0 ? `${heightPct}%` : '4px' }}
                          className={`w-full rounded-t transition-all ${
                            d.sessions > 0
                              ? (isToday ? 'bg-emerald-400 shadow-sm shadow-emerald-500/50' : 'bg-emerald-600/80')
                              : 'bg-emerald-950/40 opacity-40'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-2 px-1">
                  <span>30 days ago</span>
                  <span>15 days ago</span>
                  <span className="text-emerald-400">Today</span>
                </div>
              </div>

              {/* 3 Analytics Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#0a1a12]/60 border border-emerald-950 rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    Retention Rate
                  </div>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-white mb-1">
                    {analytics.completionRate}%
                  </div>
                  <p className="text-[11px] text-slate-400">Sessions finished completely</p>
                </div>

                <div className="bg-[#0a1a12]/60 border border-emerald-950 rounded-2xl p-4">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5 text-emerald-400" />
                    Total Breath Retention
                  </div>
                  <div className="text-xl sm:text-2xl font-mono font-bold text-emerald-300 mb-1">
                    {formatTime(analytics.totalHoldMinutes)}
                  </div>
                  <p className="text-[11px] text-slate-400">Diaphragmatic pauses</p>
                </div>

                <div className="bg-[#0a1a12]/60 border border-emerald-950 rounded-2xl p-4 col-span-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    Most Practiced Flow
                  </div>
                  <div className="text-base sm:text-lg font-semibold text-white mb-0.5">
                    {analytics.topTechnique.name}
                  </div>
                  <p className="text-xs text-slate-400">
                    {analytics.topTechnique.count} completed sessions ({formatTime(analytics.topTechnique.minutes)})
                  </p>
                </div>
              </div>

              {/* Circadian Cadence breakdown */}
              <div className="bg-[#0a1a12]/80 border border-emerald-950/90 rounded-2xl p-4 sm:p-5">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-3">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  Circadian Practice Distribution
                </span>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Morning (6-12h)', icon: <Sun className="w-3.5 h-3.5 text-amber-400" />, data: analytics.circadian.morning },
                    { label: 'Afternoon (12-18h)', icon: <Sun className="w-3.5 h-3.5 text-teal-400" />, data: analytics.circadian.afternoon },
                    { label: 'Evening (18-22h)', icon: <Sunset className="w-3.5 h-3.5 text-emerald-400" />, data: analytics.circadian.evening },
                  ].map((c, i) => (
                    <div key={i} className="bg-[#0d261a]/80 border border-emerald-950 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 text-slate-300 text-xs mb-1">
                        {c.icon}
                        <span className="font-semibold">{c.data.count}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-emerald-950/80 overflow-hidden mb-1">
                        <div style={{ width: `${c.data.pct}%` }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" />
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{c.data.pct}%</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 14-Day Consistency Track */}
              <div className="bg-[#0a1a12]/50 border border-emerald-950/80 rounded-2xl p-4">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-300 block mb-2.5">
                  14-Day Consistency Matrix
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {activity14Days.map((item, idx) => {
                    let dotBg = 'bg-[#0d261a] border-emerald-950 text-slate-600';
                    if (item.count === 1) dotBg = 'bg-emerald-500/30 border-emerald-400/50 text-emerald-200';
                    else if (item.count >= 2) dotBg = 'bg-emerald-600 border-emerald-300 text-white font-bold shadow-md shadow-emerald-950/40';

                    return (
                      <div
                        key={idx}
                        title={`${item.date}: ${item.count} sessions, ${item.minutes}m`}
                        className={`h-9 rounded-xl border flex flex-col items-center justify-center text-xs font-mono transition-transform hover:scale-105 ${dotBg}`}
                      >
                        <span className="text-[9px] opacity-70">{item.date.split('-')[2]}</span>
                        {item.count > 0 && <span className="text-[10px] font-bold">{item.count}</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLINICAL ACHIEVEMENTS & MILESTONES */}
          {activeTab === 'achievements' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#06120c] border border-emerald-950">
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Practitioner Mastery: </span>
                  <span>{unlockedAchievementsList.length} of {ALL_ACHIEVEMENTS.length} unlocked</span>
                </div>
                <div className="text-xs font-mono text-emerald-300 font-bold">
                  {Math.round((unlockedAchievementsList.length / ALL_ACHIEVEMENTS.length) * 100)}%
                </div>
              </div>

              <div className="space-y-2.5">
                {ALL_ACHIEVEMENTS.map((ach: { id: string; title: string; clinicalMeaning: string; desc: string; icon: string; calcProgress: (stats: UserStats) => number }) => {
                  const unlocked = unlockedAchievementsList.includes(ach.id);
                  const progressPct = ach.calcProgress(stats);

                  return (
                    <div
                      key={ach.id}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        unlocked
                          ? 'bg-[#0a1a12]/90 border-emerald-900/80 shadow-lg shadow-emerald-950/20'
                          : 'bg-[#07130d]/50 border-emerald-950/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${
                          unlocked 
                            ? 'bg-gradient-to-tr from-emerald-600 to-teal-700 shadow-emerald-950/40' 
                            : 'bg-[#0d261a] border border-emerald-950'
                        }`}>
                          {unlocked ? ach.icon : <Lock className="w-4 h-4 text-slate-500" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs sm:text-sm font-semibold text-white truncate">
                              {ach.title}
                            </h4>
                            {unlocked && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-emerald-300 mb-1">
                            {ach.clinicalMeaning}
                          </p>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {ach.desc}
                          </p>

                          {!unlocked && (
                            <div className="mt-3 pt-2.5 border-t border-emerald-950/60">
                              <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                                <span>Progress</span>
                                <span>{progressPct}%</span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-emerald-950/80 overflow-hidden">
                                <div
                                  style={{ width: `${progressPct}%` }}
                                  className={`h-full rounded-full transition-all ${
                                    unlocked ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-emerald-500'
                                  }`}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: RECENT SESSION HISTORY LOG */}
          {activeTab === 'log' && (
            <div className="space-y-3">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-1 flex items-center justify-between">
                <span>Recent Completed Sessions</span>
                <span>{stats.history?.length || 0} total</span>
              </div>

              {(!stats.history || stats.history.length === 0) ? (
                <div className="p-8 text-center bg-[#0a1a12]/40 rounded-2xl border border-emerald-950">
                  <p className="text-xs text-slate-400">No practice sessions recorded yet.</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Complete your first breathwork cycle to start your telemetry streak!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {stats.history.slice(0, 30).map((record, i) => {
                    const d = new Date(record.completedAt || record.timestamp || record.date);
                    const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                    const timeStr = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

                    return (
                      <div
                        key={i}
                        className="p-3 sm:p-3.5 rounded-2xl bg-[#0a1a12]/70 border border-emerald-950 flex items-center justify-between hover:border-emerald-800 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono text-xs font-bold">
                            {record.completedCycles ?? record.cyclesCompleted ?? 0}c
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-semibold text-white">
                              {record.techniqueName}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {dateStr} at {timeStr}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">
                            {Math.round(record.durationSeconds / 60)}m {record.durationSeconds % 60}s
                          </div>
                          {(record.holdSeconds ?? 0) > 0 && (
                            <div className="text-[10px] font-mono text-slate-400">
                              {record.holdSeconds}s hold
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-emerald-950/60 flex items-center justify-between text-xs text-slate-500 font-mono">
          <span>Local IndexedDB &amp; Cloud Sync</span>
          <button
            onClick={onOpenPatternStudio}
            className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create Custom Routine</span>
          </button>
        </div>
      </div>
    </div>
  );
};
