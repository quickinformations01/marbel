import React, { useEffect, useState, useRef } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Music,
  Maximize2,
  Minimize2,
  Trophy,
  Users,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Settings,
  Crown,
  Medal,
  Zap,
} from 'lucide-react';
import { GameEngine } from '../game/engine';
import { soundManager } from '../utils/audio';
import { getMarbleCanvas } from '../utils/flagRenderer';
import { Country } from '../types';

interface HUDProps {
  engine: GameEngine;
  onOpenRoster: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

/**
 * Big, high-clarity 3D Country Marble Canvas for Winner Announcement
 */
const WinnerBallCanvas: React.FC<{ country: Country; size?: number }> = ({ country, size = 110 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    const marble = getMarbleCanvas(country, 192);
    ctx.drawImage(marble, 0, 0, size, size);
  }, [country, size]);

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer Golden Glow Halo */}
      <div
        className="absolute rounded-full bg-amber-400/35 blur-xl animate-pulse"
        style={{ width: size * 1.15, height: size * 1.15 }}
      />
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="relative z-10 drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)] animate-bounce"
        style={{ width: size, height: size, animationDuration: '2.2s' }}
      />
    </div>
  );
};

export const HUD: React.FC<HUDProps> = ({
  engine,
  onOpenRoster,
  onOpenStats,
  onOpenSettings,
}) => {
  const [, setTick] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(soundManager.getEnabled());
  const [bgmEnabled, setBgmEnabled] = useState(soundManager.getBgmEnabled());
  const [isLandscape, setIsLandscape] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimeoutRef = useRef<any>(null);

  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window !== 'undefined') {
        const landscape = window.innerWidth > window.innerHeight && window.innerWidth >= 500;
        setIsLandscape(landscape);
      }
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    // Auto-hide controls in landscape mode after inactivity
    const resetAutoHide = () => {
      setControlsVisible(true);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3200);
    };

    resetAutoHide();

    window.addEventListener('pointerdown', resetAutoHide, { passive: true });
    window.addEventListener('touchstart', resetAutoHide, { passive: true });
    window.addEventListener('mousemove', resetAutoHide, { passive: true });

    const unsubscribe = engine.subscribe(() => {
      setTick((t) => t + 1);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      window.removeEventListener('pointerdown', resetAutoHide);
      window.removeEventListener('touchstart', resetAutoHide);
      window.removeEventListener('mousemove', resetAutoHide);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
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

  const toggleBgm = () => {
    const next = !bgmEnabled;
    soundManager.setBgmEnabled(next);
    setBgmEnabled(next);
  };

  const focusedCountryId = engine.camera.getFocusCountry();
  const focusedCountry = focusedCountryId
    ? engine.survivingCountries.find((c) => c.id === focusedCountryId) ||
      engine.activeCompetitors.find((c) => c.country.id === focusedCountryId)?.country
    : null;

  const currentLeader = engine.currentLeader;

  // In landscape mode or cinematic mode during active race, fade out buttons unless touched
  const shouldHideBars =
    (isLandscape || isFullscreen || engine.cinematicMode) &&
    !controlsVisible &&
    engine.state === 'running';

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5 select-none z-10 overflow-hidden">
      {/* Top TV Broadcast Header */}
      <div
        className={`w-full flex items-start justify-between gap-2.5 sm:gap-4 pointer-events-auto transition-all duration-500 ease-out ${
          shouldHideBars ? 'opacity-0 -translate-y-6 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        {/* Main Tournament / Level Card */}
        <div
          id="hud-tournament-card"
          className="bg-slate-950/70 backdrop-blur-xl border border-white/15 rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 shadow-2xl shadow-black/60 flex items-center gap-2.5 sm:gap-4 text-white relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <div className="flex items-center gap-1.5 sm:gap-2 border-r border-white/10 pr-2.5 sm:pr-3.5">
            <Globe className="w-4 sm:w-5 h-4 sm:h-5 text-cyan-400 animate-pulse" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-cyan-300/80 font-bold">
                Tourney
              </div>
              <div className="text-sm sm:text-lg font-black tracking-tight leading-none text-white">
                #{String(engine.currentTournament).padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 border-r border-white/10 pr-2.5 sm:pr-3.5">
            <Flame className="w-4 sm:w-5 h-4 sm:h-5 text-amber-400" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">
                Level
              </div>
              <div className="text-sm sm:text-lg font-black tracking-tight leading-none text-amber-300">
                {engine.currentLevel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Users className="w-4 sm:w-5 h-4 sm:h-5 text-emerald-400" />
            <div>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
                Survivors
              </div>
              <div className="text-sm sm:text-lg font-black tracking-tight leading-none text-emerald-300">
                {engine.survivingCountries.length}{' '}
                <span className="text-[10px] sm:text-xs text-slate-400 font-normal">/ 195</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Right Quick Controls */}
        <div
          id="hud-controls-group"
          className="flex items-center gap-1 sm:gap-2 bg-slate-950/70 backdrop-blur-xl border border-white/15 rounded-2xl p-1 sm:p-1.5 shadow-2xl shadow-black/60 relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          
          {/* Speed Buttons */}
          <div className="flex bg-white/[0.05] rounded-xl p-0.5 border border-white/10 backdrop-blur-md">
            {([1, 2, 4, 8] as const).map((spd) => (
              <button
                key={spd}
                id={`btn-speed-${spd}x`}
                onClick={() => engine.setGameSpeed(spd)}
                className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded-lg transition-all ${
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
            className="p-1.5 sm:p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md cursor-pointer"
            title={engine.state === 'paused' ? 'Resume' : 'Pause'}
          >
            {engine.state === 'paused' ? (
              <Play className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-emerald-400 fill-emerald-400" />
            ) : (
              <Pause className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
            )}
          </button>

          {/* Background Music Toggle */}
          <button
            id="btn-toggle-bgm"
            onClick={toggleBgm}
            className="p-1.5 sm:p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md cursor-pointer"
            title={bgmEnabled ? 'Music On' : 'Music Off'}
          >
            <Music className={`w-3.5 sm:w-4 h-3.5 sm:h-4 ${bgmEnabled ? 'text-amber-400' : 'text-slate-500'}`} />
          </button>

          {/* Master Sound SFX Toggle */}
          <button
            id="btn-toggle-sound"
            onClick={toggleSound}
            className="p-1.5 sm:p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md cursor-pointer"
            title={soundEnabled ? 'Mute' : 'Unmute'}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-cyan-400" />
            ) : (
              <VolumeX className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-rose-400" />
            )}
          </button>

          {/* Cinematic Mode Toggle */}
          <button
            id="btn-toggle-cinematic"
            onClick={() => engine.setCinematicMode(!engine.cinematicMode)}
            className={`p-1.5 sm:p-2 rounded-xl transition-all border backdrop-blur-md cursor-pointer ${
              engine.cinematicMode
                ? 'bg-cyan-500/25 text-cyan-300 border-cyan-400/50'
                : 'text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 border-white/10'
            }`}
            title="Cinematic Clean Mode"
          >
            {engine.cinematicMode ? <EyeOff className="w-3.5 sm:w-4 h-3.5 sm:h-4" /> : <Eye className="w-3.5 sm:w-4 h-3.5 sm:h-4" />}
          </button>

          {/* Fullscreen */}
          <button
            id="btn-toggle-fullscreen"
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/15 rounded-xl transition-all border border-white/10 backdrop-blur-md cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 sm:w-4 h-3.5 sm:h-4" /> : <Maximize2 className="w-3.5 sm:w-4 h-3.5 sm:h-4" />}
          </button>
        </div>
      </div>

      {/* Manual Touch Zoom Reset Float Indicator */}
      {engine.camera.isManualZoomActive && (
        <div className="self-center my-2 pointer-events-auto">
          <button
            id="btn-reset-user-zoom"
            onClick={() => engine.camera.resetUserZoom()}
            className="bg-slate-950/85 hover:bg-white/15 backdrop-blur-xl border border-cyan-400/50 text-cyan-300 px-3.5 py-1.5 rounded-full text-xs font-black flex items-center gap-2 shadow-2xl transition-all cursor-pointer"
          >
            <span>Zoom: {Math.round(engine.camera.userZoomMultiplier * 100)}%</span>
            <span className="text-[10px] uppercase bg-cyan-400/30 text-white px-2 py-0.5 rounded-full font-extrabold">
              Reset
            </span>
          </button>
        </div>
      )}

      {/* Center Screen Modals: Clean Winner and Champion Announcements */}

      {/* 1. TOURNAMENT CHAMPION CORONATION */}
      {engine.state === 'tournament_victory' && engine.champion && (
        <div
          id="hud-champion-victory-modal"
          className="self-center my-auto w-full max-w-sm sm:max-w-md mx-3 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500 pointer-events-auto"
        >
          <div className="w-full bg-slate-950/90 backdrop-blur-2xl border-2 border-amber-400/80 rounded-3xl p-5 sm:p-7 shadow-2xl shadow-amber-500/30 flex flex-col items-center relative overflow-hidden text-white">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-500 animate-pulse" />

            {/* Crown Badge */}
            <div className="text-xs font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5 mb-2">
              <Crown className="w-4 h-4 text-amber-400 animate-bounce" />
              <span>TOURNAMENT CHAMPION</span>
              <Crown className="w-4 h-4 text-amber-400 animate-bounce" />
            </div>

            {/* Giant Champion Ball on Screen */}
            <div className="flex flex-col items-center my-2">
              <WinnerBallCanvas country={engine.champion} size={120} />

              <div className="mt-3">
                <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-lg">
                  {engine.champion.name}
                </h1>
                <div className="inline-flex items-center gap-1.5 bg-amber-400/25 border border-amber-400/50 text-amber-300 text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full mt-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Sole Survivor of all 195 Nations!</span>
                </div>
              </div>
            </div>

            {/* Countdown to Next Tournament */}
            <div className="w-full mt-4 pt-3.5 border-t border-white/10 flex flex-col items-center">
              <div className="text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>Next 195 Tournament in {Math.max(0, engine.stateTimer).toFixed(1)}s</span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden border border-white/10">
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
          className="self-center my-auto w-full max-w-sm sm:max-w-md mx-3 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-300 pointer-events-auto"
        >
          <div className="w-full bg-slate-950/90 backdrop-blur-2xl border-2 border-amber-400/60 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-amber-500/20 flex flex-col items-center relative overflow-hidden text-white">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400" />

            {/* Header Badge */}
            <div className="flex items-center gap-1.5 text-amber-300 font-black text-xs uppercase tracking-widest mb-2">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>ROUND {engine.currentLevel} WINNER</span>
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
            </div>

            {/* Big Winner Marble */}
            {engine.levelWinner && (
              <div className="flex flex-col items-center my-1.5">
                <WinnerBallCanvas country={engine.levelWinner} size={105} />

                <div className="mt-2.5">
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
                    {engine.levelWinner.name}
                  </h1>
                  <div className="inline-flex items-center gap-1.5 bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-black px-3 py-1 rounded-full mt-1.5">
                    <Medal className="w-3.5 h-3.5 text-amber-400" />
                    <span>1st Across the Winning Post!</span>
                  </div>
                </div>
              </div>
            )}

            {/* Simple Status Summary */}
            <div className="w-full grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-white/10 text-center">
              <div className="bg-white/5 border border-white/10 py-1.5 px-2.5 rounded-xl">
                <div className="text-[10px] text-emerald-400 font-bold uppercase">Qualified</div>
                <div className="text-sm sm:text-base font-black text-white">
                  {engine.survivingCountries.length} Safe
                </div>
              </div>
              <div className="bg-white/5 border border-white/10 py-1.5 px-2.5 rounded-xl">
                <div className="text-[10px] text-rose-400 font-bold uppercase">Eliminated</div>
                <div className="text-sm sm:text-base font-black text-white">
                  {engine.eliminatedThisRound.length} Out
                </div>
              </div>
            </div>

            {/* Simple Countdown Progress */}
            <div className="w-full mt-3 flex flex-col items-center">
              <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                <span>Next Round in {Math.max(0, engine.stateTimer).toFixed(1)}s</span>
              </div>
              <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-200 transition-all duration-100"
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
          <div className="px-6 sm:px-8 py-4 sm:py-5 rounded-3xl bg-slate-950/80 backdrop-blur-2xl border border-cyan-400/40 shadow-2xl shadow-cyan-500/20 flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-[10px] sm:text-xs uppercase tracking-widest mb-1">
              <Flame className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-amber-400 animate-pulse" />
              <span>{engine.currentConfig.name.toUpperCase()}</span>
              <Flame className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-amber-400 animate-pulse" />
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-md">
              {engine.currentConfig.theme.name}
            </h1>
            <div className="flex items-center gap-3 sm:gap-4 mt-2 text-xs sm:text-sm text-slate-300 font-semibold">
              <span>{engine.survivingCountries.length} Competitors</span>
              <span>•</span>
              <span className="text-amber-400">{engine.currentConfig.targetSurvivors} Advance</span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar: Live Roster Button, Leaderboard, Country Spotlight, Settings */}
      {!engine.cinematicMode && (
        <div
          className={`w-full flex flex-wrap items-end justify-between gap-2.5 sm:gap-3 pointer-events-auto transition-all duration-500 ease-out ${
            shouldHideBars ? 'opacity-0 translate-y-6 pointer-events-none' : 'opacity-100 translate-y-0'
          }`}
        >
          {/* Active Spotlight or Current Leader */}
          <div className="flex items-center gap-2">
            {focusedCountry ? (
              <div
                id="hud-spotlight-card"
                className="bg-slate-950/70 backdrop-blur-xl border border-amber-400/40 rounded-2xl p-2.5 sm:p-3 shadow-2xl flex items-center gap-2.5 sm:gap-3 text-white relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/40 to-transparent" />
                <div
                  className="w-8 sm:w-9 h-8 sm:h-9 rounded-full border-2 border-amber-400 shadow-md flex items-center justify-center font-black text-xs"
                  style={{
                    backgroundColor: focusedCountry.primaryColor,
                    color: focusedCountry.secondaryColor || '#FFF',
                  }}
                >
                  {focusedCountry.id}
                </div>
                <div>
                  <div className="text-[9px] sm:text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                    Tracking Country
                  </div>
                  <div className="text-xs sm:text-sm font-black">{focusedCountry.name}</div>
                  <div className="text-[10px] sm:text-[11px] text-slate-400 font-medium">
                    Levels Cleared: {focusedCountry.levelsCleared}
                  </div>
                </div>
                <button
                  id="btn-clear-spotlight"
                  onClick={() => engine.setFocusCountry(null)}
                  className="ml-1 sm:ml-2 text-xs text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            ) : currentLeader ? (
              <div
                id="hud-leader-card"
                className="bg-slate-950/70 backdrop-blur-xl border border-white/15 rounded-2xl p-2.5 sm:p-3 shadow-2xl flex items-center gap-2.5 sm:gap-3 text-white relative overflow-hidden"
              >
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div
                  className="w-7 sm:w-8 h-7 sm:h-8 rounded-full border border-cyan-400/60 shadow-md flex items-center justify-center font-bold text-xs"
                  style={{
                    backgroundColor: currentLeader.primaryColor,
                    color: currentLeader.secondaryColor || '#FFF',
                  }}
                >
                  {currentLeader.id}
                </div>
                <div>
                  <div className="text-[9px] sm:text-[10px] uppercase font-bold text-cyan-300 tracking-wider">
                    Race Leader
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold">{currentLeader.name}</div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Navigation Modal Triggers */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              id="btn-open-roster"
              onClick={onOpenRoster}
              className="bg-slate-950/70 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 shadow-2xl transition-all cursor-pointer"
            >
              <Users className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-cyan-400" />
              <span>195 Roster</span>
            </button>

            <button
              id="btn-open-stats"
              onClick={onOpenStats}
              className="bg-slate-950/70 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 shadow-2xl transition-all cursor-pointer"
            >
              <Trophy className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-amber-400" />
              <span>Hall of Fame</span>
            </button>

            <button
              id="btn-open-settings"
              onClick={onOpenSettings}
              className="bg-slate-950/70 hover:bg-white/10 backdrop-blur-xl border border-white/15 hover:border-white/30 text-slate-200 hover:text-white p-2 sm:p-2.5 rounded-2xl shadow-2xl transition-all cursor-pointer"
              title="Settings"
            >
              <Settings className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-slate-300" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
