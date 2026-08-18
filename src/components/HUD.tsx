import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  FastForward,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Trophy,
  Users,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Settings,
  Sparkles,
  Crown,
  ShieldCheck,
  Skull,
  ArrowRight,
  Medal,
  Zap,
} from 'lucide-react';
import { GameEngine } from '../game/engine';
import { soundManager } from '../utils/audio';

interface HUDProps {
  engine: GameEngine;
  onOpenRoster: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  engine,
  onOpenRoster,
  onOpenStats,
  onOpenSettings,
}) => {
  const [, setTick] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(soundManager.getEnabled());

  useEffect(() => {
    return engine.subscribe(() => {
      setTick((t) => t + 1);
    });
  }, [engine]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    soundManager.setEnabled(next);
    setSoundEnabled(next);
  };

  const milestone = engine.getCurrentMilestone();
  const focusedCountryId = engine.camera.getFocusCountry();
  const focusedCountry = focusedCountryId
    ? engine.survivingCountries.find((c) => c.id === focusedCountryId) ||
      engine.activeCompetitors.find((c) => c.country.id === focusedCountryId)?.country
    : null;

  const currentLeader = engine.currentLeader;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5 select-none z-10">
      {/* Top TV Broadcast Header */}
      <div className="w-full flex items-start justify-between gap-4 pointer-events-auto">
        {/* Main Tournament / Level Card */}
        <div
          id="hud-tournament-card"
          className="bg-slate-950/60 backdrop-blur-xl border border-white/15 rounded-2xl px-4 py-2.5 shadow-2xl shadow-black/60 flex items-center gap-4 text-white relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <div className="flex items-center gap-2 border-r border-white/10 pr-3.5">
            <Globe className="w-5 h-5 text-cyan-400 animate-pulse" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
                Tourney
              </div>
              <div className="text-base sm:text-lg font-black tracking-tight leading-none text-white">
                #{String(engine.currentTournament).padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-r border-white/10 pr-3.5">
            <Flame className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">
                Level
              </div>
              <div className="text-base sm:text-lg font-black tracking-tight leading-none text-amber-300">
                {engine.currentLevel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
                Survivors
              </div>
              <div className="text-base sm:text-lg font-black tracking-tight leading-none text-emerald-300">
                {engine.survivingCountries.length}{' '}
                <span className="text-xs text-slate-400 font-normal">/ 195</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Right Quick Controls */}
        <div
          id="hud-controls-group"
          className="flex items-center gap-1.5 sm:gap-2 bg-slate-950/60 backdrop-blur-xl border border-white/15 rounded-2xl p-1.5 shadow-2xl shadow-black/60 relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          {/* Speed Buttons */}
          <div className="flex bg-white/[0.05] rounded-xl p-0.5 border border-white/10 backdrop-blur-md">
            {([1, 2, 4, 8] as const).map((spd) => (
              <button
                key={spd}
                id={`btn-speed-${spd}x`}
                onClick={() => engine.setGameSpeed(spd)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  engine.gameSpeed === spd
                    ? 'bg-white/25 text-white border border-white/40 shadow-sm backdrop-blur-md font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}X
              </button>
            ))}
          </div>

          {/* Pause / Resume */}
          <button
            id="btn-toggle-pause"
            onClick={() => engine.togglePause()}
            className="p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md"
            title={engine.state === 'paused' ? 'Resume' : 'Pause'}
          >
            {engine.state === 'paused' ? (
              <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </button>

          {/* Sound Toggle */}
          <button
            id="btn-toggle-sound"
            onClick={toggleSound}
            className="p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md"
            title={soundEnabled ? 'Mute' : 'Unmute'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-rose-400" />
            )}
          </button>

          {/* Cinematic Mode Toggle */}
          <button
            id="btn-toggle-cinematic"
            onClick={() => engine.setCinematicMode(!engine.cinematicMode)}
            className={`p-2 rounded-xl transition-all border backdrop-blur-md ${
              engine.cinematicMode
                ? 'bg-cyan-500/25 text-cyan-300 border-cyan-400/50'
                : 'text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 border-white/10'
            }`}
            title="Cinematic Clean Mode for YouTube Recording"
          >
            {engine.cinematicMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          {/* Fullscreen */}
          <button
            id="btn-toggle-fullscreen"
            onClick={toggleFullscreen}
            className="p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Screen Broadcast Modules */}
      
      {/* 1. TOURNAMENT CHAMPION CORONATION */}
      {engine.state === 'tournament_victory' && engine.champion && (
        <div
          id="hud-champion-victory-modal"
          className="self-center my-auto w-full max-w-xl flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500 pointer-events-auto"
        >
          <div className="w-full bg-slate-950/85 backdrop-blur-2xl border-2 border-amber-400/60 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-amber-500/30 flex flex-col items-center relative overflow-hidden text-white">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-500 animate-pulse" />
            
            {/* Crown Icon */}
            <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center mb-3 shadow-lg shadow-amber-400/30">
              <Crown className="w-9 h-9 text-amber-300 animate-bounce" />
            </div>

            <div className="text-xs font-black uppercase tracking-widest text-amber-300 flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>TOURNAMENT #{engine.currentTournament} CHAMPION</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow-lg mb-2">
              {engine.champion.name.toUpperCase()}
            </h1>

            {/* Champion Flag Avatar */}
            <div className="flex items-center gap-4 my-3 bg-white/5 border border-white/10 px-5 py-3 rounded-2xl backdrop-blur-md">
              <div
                className="w-14 h-14 rounded-full border-2 border-amber-400 shadow-xl flex items-center justify-center font-black text-lg text-white"
                style={{
                  backgroundColor: engine.champion.primaryColor,
                  color: engine.champion.secondaryColor || '#FFFFFF',
                }}
              >
                {engine.champion.id}
              </div>
              <div className="text-left">
                <div className="text-xs text-amber-300/90 font-bold uppercase">Last Standing Nation</div>
                <div className="text-sm font-black text-white">Survived All 195 Competitors!</div>
                <div className="text-[11px] text-slate-300">Conquered Level {engine.currentLevel}</div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-md mt-1 leading-relaxed">
              Outlasted the world across gauntlets of spinning turbines, kinetic flippers, gravity plunges, and pendulum crushers!
            </p>

            {/* Automated Restart Countdown Bar */}
            <div className="w-full mt-5 pt-4 border-t border-white/10 flex flex-col items-center">
              <div className="text-xs font-bold text-slate-400 mb-2 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Next 195-Nation Tournament in {Math.max(0, engine.stateTimer).toFixed(1)}s</span>
              </div>
              <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (1 - engine.stateTimer / engine.stateTimerTotal) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. LEVEL COMPLETE & LEVEL WINNER ANNOUNCEMENT */}
      {engine.state === 'level_complete' && (
        <div
          id="hud-level-complete-modal"
          className="self-center my-auto w-full max-w-lg flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-300 pointer-events-auto"
        >
          <div className="w-full bg-slate-950/85 backdrop-blur-2xl border border-cyan-400/50 rounded-3xl p-5 sm:p-7 shadow-2xl shadow-cyan-500/20 flex flex-col items-center relative overflow-hidden text-white">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
            
            {/* Header / Level Badge */}
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-widest mb-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>LEVEL {engine.currentLevel} COMPLETE</span>
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>

            {/* Level Winner Spotlight */}
            {engine.levelWinner && (
              <div className="w-full bg-gradient-to-b from-amber-500/20 to-slate-900/60 border-2 border-amber-400/60 rounded-2xl p-4 my-2.5 flex items-center justify-between gap-3 shadow-xl shadow-amber-500/10">
                <div className="flex items-center gap-3.5">
                  <div className="relative">
                    <div
                      className="w-14 h-14 rounded-full border-2 border-amber-300 shadow-lg flex items-center justify-center font-black text-lg text-white overflow-hidden relative"
                      style={{
                        backgroundColor: engine.levelWinner.primaryColor,
                      }}
                    >
                      {/* Flag stripe accents */}
                      {engine.levelWinner.flagColors.length > 1 && (
                        <div className="absolute inset-0 flex flex-col opacity-80 pointer-events-none">
                          {engine.levelWinner.flagColors.map((color, idx) => (
                            <div key={idx} className="flex-1 w-full" style={{ backgroundColor: color }} />
                          ))}
                        </div>
                      )}
                      <span className="relative z-10 font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                        {engine.levelWinner.id}
                      </span>
                    </div>
                    <div className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 rounded-full p-1 shadow-md">
                      <Trophy className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-left">
                    <div className="text-[11px] uppercase font-black tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Medal className="w-3.5 h-3.5 text-amber-400" />
                      <span>1st Across Winning Post!</span>
                    </div>
                    <div className="text-xl font-black text-white">{engine.levelWinner.name}</div>
                    <div className="text-[11px] text-amber-200/80 font-semibold">Level {engine.currentLevel} Champion</div>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  <div className="text-[10px] uppercase text-emerald-300 font-bold">Finish Rank</div>
                  <div className="text-sm font-black text-emerald-400 flex items-center gap-1 bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 rounded-lg mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>#1 WINNER</span>
                  </div>
                </div>
              </div>
            )}

            {/* Stats Overview */}
            <div className="w-full grid grid-cols-2 gap-2 my-2 text-left">
              <div className="bg-white/[0.04] border border-white/10 p-2.5 rounded-xl">
                <div className="text-[10px] text-emerald-400 font-bold uppercase flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Advancing Nations</span>
                </div>
                <div className="text-base font-black text-white mt-0.5">
                  {engine.survivingCountries.length} Countries Safe
                </div>
              </div>

              <div className="bg-white/[0.04] border border-white/10 p-2.5 rounded-xl">
                <div className="text-[10px] text-rose-400 font-bold uppercase flex items-center gap-1">
                  <Skull className="w-3.5 h-3.5" />
                  <span>Eliminated This Stage</span>
                </div>
                <div className="text-base font-black text-white mt-0.5">
                  {engine.eliminatedThisRound.length} Eliminated
                </div>
              </div>
            </div>

            {/* Automatic Progression Progress Bar */}
            <div className="w-full mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Loading Level {engine.currentLevel + 1} with new hurdles...</span>
                </span>
                <span className="font-mono text-cyan-400">
                  {Math.max(0, engine.stateTimer).toFixed(1)}s
                </span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (1 - engine.stateTimer / engine.stateTimerTotal) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. LEVEL INTRO TITLE CARD */}
      {engine.state === 'level_intro' && engine.currentConfig && (
        <div
          id="hud-level-intro-card"
          className="self-center my-auto flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-200"
        >
          <div className="px-8 py-5 rounded-3xl bg-slate-950/80 backdrop-blur-2xl border border-cyan-400/40 shadow-2xl shadow-cyan-500/20 flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-widest mb-1">
              <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>{engine.currentConfig.name.toUpperCase()}</span>
              <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow-md">
              {engine.currentConfig.theme.name}
            </h1>
            <div className="flex items-center gap-4 mt-2 text-xs sm:text-sm text-slate-300 font-semibold">
              <span>{engine.survivingCountries.length} Competitors Enter</span>
              <span>•</span>
              <span className="text-amber-400">{engine.currentConfig.targetSurvivors} Will Survive</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. LIVE IN-GAME MILESTONE BANNER */}
      {engine.state === 'running' && milestone && (
        <div
          id="hud-milestone-banner"
          className="self-center my-auto flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-300"
        >
          <div
            className={`px-8 py-5 rounded-3xl backdrop-blur-2xl border shadow-2xl flex flex-col items-center relative overflow-hidden ${
              milestone.type === 'champion'
                ? 'bg-amber-950/80 border-amber-400/50 shadow-amber-500/20'
                : milestone.type === 'alert'
                ? 'bg-rose-950/80 border-rose-400/50 shadow-rose-500/20'
                : 'bg-slate-950/75 border-white/20 shadow-cyan-500/20'
            }`}
          >
            <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest mb-1.5">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Broadcast Announcement</span>
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-md">
              {milestone.title}
            </h1>
            {milestone.subtitle && (
              <p className="text-sm sm:text-base text-slate-200 mt-1.5 font-semibold tracking-wide">
                {milestone.subtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bottom Bar: Live Roster Button, Leaderboard, Country Spotlight, Mode info */}
      {!engine.cinematicMode && (
        <div className="w-full flex flex-wrap items-end justify-between gap-3 pointer-events-auto">
          {/* Active Spotlight or Current Leader */}
          <div className="flex items-center gap-2">
            {focusedCountry ? (
              <div
                id="hud-spotlight-card"
                className="bg-slate-950/60 backdrop-blur-xl border border-amber-400/40 rounded-2xl p-3 shadow-2xl flex items-center gap-3 text-white relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/40 to-transparent" />
                <div
                  className="w-9 h-9 rounded-full border-2 border-amber-400 shadow-md flex items-center justify-center font-black text-xs"
                  style={{
                    backgroundColor: focusedCountry.primaryColor,
                    color: focusedCountry.secondaryColor || '#FFF',
                  }}
                >
                  {focusedCountry.id}
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Tracking Country
                  </div>
                  <div className="text-sm font-black">{focusedCountry.name}</div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    Levels Cleared: {focusedCountry.levelsCleared}
                  </div>
                </div>
                <button
                  id="btn-clear-spotlight"
                  onClick={() => engine.setFocusCountry(null)}
                  className="ml-2 text-xs text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            ) : currentLeader ? (
              <div
                id="hud-leader-card"
                className="bg-slate-950/60 backdrop-blur-xl border border-white/15 rounded-2xl p-3 shadow-2xl flex items-center gap-3 text-white relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div
                  className="w-8 h-8 rounded-full border border-cyan-400/60 shadow-md flex items-center justify-center font-bold text-xs"
                  style={{
                    backgroundColor: currentLeader.primaryColor,
                    color: currentLeader.secondaryColor || '#FFF',
                  }}
                >
                  {currentLeader.id}
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-cyan-300 tracking-wider">
                    Race Leader
                  </div>
                  <div className="text-sm font-extrabold">{currentLeader.name}</div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Navigation Modal Triggers */}
          <div className="flex items-center gap-2">
            <button
              id="btn-open-roster"
              onClick={onOpenRoster}
              className="bg-slate-950/60 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-2xl transition-all cursor-pointer"
            >
              <Users className="w-4 h-4 text-cyan-400" />
              <span>195 Roster</span>
            </button>

            <button
              id="btn-open-stats"
              onClick={onOpenStats}
              className="bg-slate-950/60 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-2xl transition-all cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Hall of Fame</span>
            </button>

            <button
              id="btn-open-settings"
              onClick={onOpenSettings}
              className="bg-slate-950/60 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white p-2.5 rounded-2xl shadow-2xl transition-all cursor-pointer"
              title="Settings"
            >
              <Settings className="w-4 h-4 text-slate-300" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
