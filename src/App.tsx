import React, { useEffect, useState } from 'react';
import { Play, Flame, Trophy, Users, RefreshCw, Settings, Sparkles, Volume2, Globe } from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';
import { LeaderboardModal } from './components/LeaderboardModal';
import { StatsModal } from './components/StatsModal';
import { SettingsModal } from './components/SettingsModal';
import { gameEngine } from './game/engine';
import { ALL_195_COUNTRIES } from './data/countries';
import { preloadAllMarbles } from './utils/flagRenderer';
import { soundManager } from './utils/audio';

export default function App() {
  const [engine] = useState(() => gameEngine);
  const [, setTick] = useState(0);
  const [showRoster, setShowRoster] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    // Preload 195 marble textures in background for smooth 60fps
    preloadAllMarbles(ALL_195_COUNTRIES, 64);

    return engine.subscribe(() => {
      setTick((t) => t + 1);
    });
  }, [engine]);

  const handleStartMarathon = () => {
    soundManager.playMilestoneChime();
    engine.setGameMode('survival');
    engine.startTournament(1);
  };

  const handleStartStream = () => {
    soundManager.playMilestoneChime();
    engine.setGameMode('stream');
    engine.startTournament(1);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950 flex flex-col font-sans text-slate-100 selection:bg-cyan-500/30">
      {/* Frosted Glass Atmospheric Ambient Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-orange-600/15 blur-[130px] pointer-events-none" />
      <div className="absolute top-[30%] right-[15%] w-[35%] h-[35%] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />

      {/* Interactive Physics Simulation Stage */}
      <div className="relative flex-1 w-full h-full">
        <GameCanvas engine={engine} />

        {/* Live Broadcast HUD Overlay when race is active */}
        {engine.state !== 'idle' && (
          <HUD
            engine={engine}
            onOpenRoster={() => setShowRoster(true)}
            onOpenStats={() => setShowStats(true)}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {/* Initial Start / Title Screen Overlay with Frosted Glass */}
        {engine.state === 'idle' && (
          <div
            id="start-screen-overlay"
            className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
          >
            <div className="max-w-2xl w-full bg-white/[0.04] backdrop-blur-2xl border border-white/15 rounded-3xl p-6 sm:p-10 shadow-2xl shadow-black/80 text-center flex flex-col items-center animate-in fade-in zoom-in duration-300 relative overflow-hidden">
              {/* Subtle top glare line */}
              <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />

              {/* Badge */}
              <div className="flex items-center gap-2 text-cyan-300 bg-white/5 backdrop-blur-md border border-white/15 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-5 shadow-inner">
                <Globe className="w-4 h-4 animate-spin text-cyan-400" />
                <span>195 Sovereign Nations • Procedural Physics</span>
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white uppercase drop-shadow-2xl">
                World Marble <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-amber-300">Survival</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-200 font-semibold mt-2.5 max-w-lg tracking-wide">
                195 COUNTRIES. ENDLESS LEVELS. ONE SURVIVOR.
              </p>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md leading-relaxed">
                Automated continuous physics simulation designed for endless spectator gameplay & YouTube recording.
              </p>

              {/* Primary Action Buttons */}
              <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5 w-full max-w-md">
                <button
                  id="btn-start-marathon"
                  onClick={handleStartMarathon}
                  className="w-full sm:flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-black text-base tracking-wide flex items-center justify-center gap-2.5 shadow-xl shadow-cyan-500/25 border border-cyan-300/40 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-slate-950" />
                  <span>START MARATHON</span>
                </button>

                <button
                  id="btn-start-stream"
                  onClick={handleStartStream}
                  className="w-full sm:flex-1 py-4 px-6 rounded-2xl bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/15 hover:border-white/30 text-white font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-amber-400" />
                  <span>ENDLESS STREAM</span>
                </button>
              </div>

              {/* Auxiliary Quick Links */}
              <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-300">
                <button
                  id="btn-splash-roster"
                  onClick={() => setShowRoster(true)}
                  className="flex items-center gap-1.5 hover:text-cyan-400 transition-colors cursor-pointer px-3 py-1 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 backdrop-blur-sm"
                >
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span>195 Nations Roster</span>
                </button>
                <button
                  id="btn-splash-stats"
                  onClick={() => setShowStats(true)}
                  className="flex items-center gap-1.5 hover:text-amber-400 transition-colors cursor-pointer px-3 py-1 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 backdrop-blur-sm"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Hall of Fame</span>
                </button>
                <button
                  id="btn-splash-settings"
                  onClick={() => setShowSettings(true)}
                  className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer px-3 py-1 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 backdrop-blur-sm"
                >
                  <Settings className="w-4 h-4 text-slate-300" />
                  <span>Settings & Speeds</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showRoster && (
        <LeaderboardModal engine={engine} onClose={() => setShowRoster(false)} />
      )}
      {showStats && (
        <StatsModal engine={engine} onClose={() => setShowStats(false)} />
      )}
      {showSettings && (
        <SettingsModal engine={engine} onClose={() => setShowSettings(false)} />
      )}
    </main>
  );
}
