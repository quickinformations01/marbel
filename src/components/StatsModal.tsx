import React from 'react';
import { X, Trophy, Award, Flame, Skull, Clock, History } from 'lucide-react';
import { GameEngine } from '../game/engine';

interface StatsModalProps {
  engine: GameEngine;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ engine, onClose }) => {
  const stats = engine.stats;

  return (
    <div
      id="modal-stats-backdrop"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        id="modal-stats-container"
        className="w-full max-w-3xl max-h-[85vh] bg-slate-950/80 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl shadow-black/80 flex flex-col overflow-hidden text-white relative"
      >
        {/* Subtle top glare highlight */}
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>World Championship Hall of Fame</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Historical records, tournament champions, and career statistics
            </p>
          </div>
          <button
            id="btn-close-stats"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Summary Stats Cards */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-white/[0.01] grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 p-3.5 rounded-2xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Tourneys</span>
            </div>
            <div className="text-2xl font-black text-amber-300">
              {stats.totalTournamentsCompleted}
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 p-3.5 rounded-2xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4 text-cyan-400" />
              <span>Levels Cleared</span>
            </div>
            <div className="text-2xl font-black text-cyan-300">
              {stats.totalLevelsCompleted}
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 p-3.5 rounded-2xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">
              <Skull className="w-4 h-4 text-rose-400" />
              <span>Eliminations</span>
            </div>
            <div className="text-2xl font-black text-rose-300">
              {stats.totalEliminations}
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 p-3.5 rounded-2xl">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider mb-1">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Current Mode</span>
            </div>
            <div className="text-sm font-black text-emerald-300 uppercase tracking-tight mt-1 truncate">
              {engine.gameMode === 'survival' ? 'Endless Battle' : 'Marble Stream'}
            </div>
          </div>
        </div>

        {/* Champions Log */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <span>Tournament Champions History</span>
          </h3>

          {stats.allTimeChampions.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl text-slate-400 text-sm bg-white/[0.01]">
              No champions crowned yet! Run the tournament to crown the first World Marble Champion.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.allTimeChampions.map((champ, idx) => (
                <div
                  key={`${champ.tournament}_${idx}`}
                  id={`stat-champion-row-${champ.tournament}`}
                  className="bg-white/[0.03] backdrop-blur-md border border-white/10 hover:border-white/20 p-3.5 rounded-2xl flex items-center justify-between transition-all"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-7 h-7 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black text-xs flex items-center justify-center shadow-inner">
                      #{stats.allTimeChampions.length - idx}
                    </div>
                    <div
                      className="w-9 h-9 rounded-full border border-white/30 shadow-md flex items-center justify-center font-black text-xs"
                      style={{
                        backgroundColor: champ.country.primaryColor,
                        color: champ.country.secondaryColor || '#FFF',
                      }}
                    >
                      {champ.country.id}
                    </div>
                    <div>
                      <div className="text-sm font-black text-white">
                        {champ.country.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Tournament #{champ.tournament} • Level {champ.level} Finalist
                      </div>
                    </div>
                  </div>

                  <div className="text-right text-xs text-slate-400">
                    <span className="font-semibold text-amber-400">1st Place Trophy</span>
                    <div className="text-[10px] text-slate-500">{champ.date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
