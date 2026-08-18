import React, { useState } from 'react';
import { X, Search, Crosshair, CheckCircle2, Skull, Trophy } from 'lucide-react';
import { GameEngine } from '../game/engine';
import { Continent, Country } from '../types';

interface LeaderboardModalProps {
  engine: GameEngine;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ engine, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedContinent, setSelectedContinent] = useState<string>('All');

  const allCountries = engine.survivingCountries;
  const eliminatedCountries = engine.eliminatedThisRound;

  // Build unified status list
  const roster: { country: Country; status: 'alive' | 'qualified' | 'eliminated'; rank: number }[] = [];

  // 1. Qualified in current level
  engine.qualifiedThisRound.forEach((c, idx) => {
    roster.push({ country: c, status: 'qualified', rank: idx + 1 });
  });

  // 2. Currently Racing / Alive
  engine.activeCompetitors
    .filter((ac) => !ac.qualified && !ac.eliminated)
    .sort((a, b) => b.y - a.y)
    .forEach((ac, idx) => {
      roster.push({
        country: ac.country,
        status: 'alive',
        rank: engine.qualifiedThisRound.length + idx + 1,
      });
    });

  // 3. Eliminated in previous rounds or this round
  engine.survivingCountries.forEach((c) => {
    if (!roster.some((r) => r.country.id === c.id)) {
      roster.push({ country: c, status: 'alive', rank: roster.length + 1 });
    }
  });

  const continents: (string | Continent)[] = [
    'All',
    'Africa',
    'Asia',
    'Europe',
    'North America',
    'South America',
    'Oceania',
  ];

  const filtered = roster.filter((item) => {
    const matchesSearch =
      item.country.name.toLowerCase().includes(search.toLowerCase()) ||
      item.country.id.toLowerCase().includes(search.toLowerCase());
    const matchesContinent =
      selectedContinent === 'All' || item.country.continent === selectedContinent;
    return matchesSearch && matchesContinent;
  });

  const handleSelectCountry = (countryId: string) => {
    engine.setFocusCountry(countryId);
    onClose();
  };

  return (
    <div
      id="modal-roster-backdrop"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        id="modal-roster-container"
        className="w-full max-w-4xl max-h-[88vh] bg-slate-950/80 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl shadow-black/80 flex flex-col overflow-hidden text-white relative"
      >
        {/* Subtle top glare highlight */}
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>195 Nations Competitor Roster</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live tournament standings, qualification status & spectator tracking
            </p>
          </div>
          <button
            id="btn-close-roster"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="p-4 border-b border-white/10 bg-white/[0.01] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-search-countries"
              type="text"
              placeholder="Search country or code (e.g. Japan, US, BR)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-400 backdrop-blur-md focus:outline-none focus:border-cyan-400/80 focus:bg-white/[0.08] transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {continents.map((cont) => (
              <button
                key={cont}
                id={`btn-filter-${cont.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSelectedContinent(cont)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer border ${
                  selectedContinent === cont
                    ? 'bg-white/20 border-white/40 text-white shadow-md backdrop-blur-md font-black'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/10 hover:border-white/20'
                }`}
              >
                {cont}
              </button>
            ))}
          </div>
        </div>

        {/* Competitor List */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {filtered.map((item) => (
            <div
              key={item.country.id}
              id={`roster-card-${item.country.id}`}
              className={`p-3 rounded-2xl border flex items-center justify-between transition-all backdrop-blur-md ${
                item.status === 'qualified'
                  ? 'bg-emerald-950/30 border-emerald-500/40 shadow-emerald-950/20'
                  : item.status === 'alive'
                  ? 'bg-white/[0.03] border-white/10 hover:border-white/25 hover:bg-white/[0.06]'
                  : 'bg-rose-950/20 border-rose-900/30 opacity-60'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center font-black text-xs border border-white/30 shadow-sm"
                  style={{
                    backgroundColor: item.country.primaryColor,
                    color: item.country.secondaryColor || '#FFF',
                  }}
                >
                  {item.country.id}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                    {item.country.name}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                    <span>{item.country.continent}</span>
                    <span>•</span>
                    <span>Cleared: {item.country.levelsCleared}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.status === 'qualified' ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-lg">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Safe</span>
                  </span>
                ) : item.status === 'alive' ? (
                  <button
                    id={`btn-track-${item.country.id}`}
                    onClick={() => handleSelectCountry(item.country.id)}
                    className="p-1.5 text-cyan-300 hover:text-white bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/50 rounded-xl transition-all cursor-pointer"
                    title="Lock Camera Spotlight"
                  >
                    <Crosshair className="w-4 h-4" />
                  </button>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 rounded-lg">
                    <Skull className="w-3 h-3" />
                    <span>Out</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing <strong className="text-white">{filtered.length}</strong> of{' '}
            <strong className="text-white">195</strong> countries
          </div>
          <div className="text-slate-400 text-[11px]">
            Click the target icon on any country to track them with the camera!
          </div>
        </div>
      </div>
    </div>
  );
};
