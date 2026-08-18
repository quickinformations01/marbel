import React, { useState } from 'react';
import { X, Sliders, Volume2, FastForward, Film, RefreshCw, Zap } from 'lucide-react';
import { GameEngine } from '../game/engine';
import { soundManager } from '../utils/audio';
import { GameMode } from '../types';

interface SettingsModalProps {
  engine: GameEngine;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ engine, onClose }) => {
  const [vol, setVol] = useState(soundManager.getVolume());
  const [bgmEnabled, setBgmEnabled] = useState(soundManager.getBgmEnabled());
  const [transitionDelay, setTransitionDelay] = useState(engine.transitionDelay);
  const [showNames, setShowNames] = useState(engine.showCountryNames);
  const [gameMode, setGameModeState] = useState<GameMode>(engine.gameMode);
  const [autoRestart, setAutoRestart] = useState(engine.autoRestartTournament);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVol(v);
    soundManager.setVolume(v);
  };

  const handleToggleBgm = () => {
    const next = !bgmEnabled;
    setBgmEnabled(next);
    soundManager.setBgmEnabled(next);
  };

  const handleDelayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = parseFloat(e.target.value);
    setTransitionDelay(d);
    engine.transitionDelay = d;
  };

  const handleToggleNames = () => {
    const next = !showNames;
    setShowNames(next);
    engine.showCountryNames = next;
  };

  const handleToggleAutoRestart = () => {
    const next = !autoRestart;
    setAutoRestart(next);
    engine.autoRestartTournament = next;
  };

  const handleModeChange = (mode: GameMode) => {
    setGameModeState(mode);
    engine.setGameMode(mode);
  };

  return (
    <div
      id="modal-settings-backdrop"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        id="modal-settings-container"
        className="w-full max-w-lg bg-slate-950/80 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl shadow-black/80 flex flex-col overflow-hidden text-white relative"
      >
        {/* Subtle top glare highlight */}
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-cyan-400" />
              <span>Simulation & Broadcast Settings</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize physics speed, auto-transitions, and audio
            </p>
          </div>
          <button
            id="btn-close-settings"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5">
          {/* Game Mode Selection */}
          <div>
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
              Endless Tournament Mode
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                id="btn-mode-survival"
                onClick={() => handleModeChange('survival')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer backdrop-blur-md ${
                  gameMode === 'survival'
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-white shadow-lg shadow-cyan-500/10'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.06] hover:border-white/20'
                }`}
              >
                <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  <span>Battle Royale</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  195 countries eliminate until 1 champion remains, then resets.
                </div>
              </button>

              <button
                id="btn-mode-stream"
                onClick={() => handleModeChange('stream')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer backdrop-blur-md ${
                  gameMode === 'stream'
                    ? 'bg-amber-500/15 border-amber-400/60 text-white shadow-lg shadow-amber-500/10'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white hover:bg-white/[0.06] hover:border-white/20'
                }`}
              >
                <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-amber-400" />
                  <span>Never-Ending Stream</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Continuously respawns balls to keep an infinite flow.
                </div>
              </button>
            </div>
          </div>

          {/* Sound Volume */}
          <div className="bg-white/[0.02] border border-white/10 p-3.5 rounded-2xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <span>Audio Synthesis Volume</span>
              </label>
              <span className="text-xs font-mono font-bold text-cyan-300">
                {Math.round(vol * 100)}%
              </span>
            </div>
            <input
              id="slider-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={vol}
              onChange={handleVolumeChange}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Transition Delay */}
          <div className="bg-white/[0.02] border border-white/10 p-3.5 rounded-2xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <FastForward className="w-4 h-4 text-amber-400" />
                <span>Level Transition Duration</span>
              </label>
              <span className="text-xs font-mono font-bold text-amber-300">
                {transitionDelay.toFixed(1)}s
              </span>
            </div>
            <input
              id="slider-transition-delay"
              type="range"
              min="0.4"
              max="3.0"
              step="0.2"
              value={transitionDelay}
              onChange={handleDelayChange}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {/* Toggles */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-cyan-400" />
                  <span>Background Music (BGM)</span>
                </div>
                <div className="text-xs text-slate-400">
                  Uplifting procedural electronic sports race broadcast soundtrack
                </div>
              </div>
              <input
                id="toggle-bgm"
                type="checkbox"
                checked={bgmEnabled}
                onChange={handleToggleBgm}
                className="w-5 h-5 accent-cyan-400 cursor-pointer rounded"
              />
            </div>

            <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/5">
              <div>
                <div className="text-sm font-bold text-white">Country Name Tags</div>
                <div className="text-xs text-slate-400">
                  Render floating country names above active marbles
                </div>
              </div>
              <input
                id="toggle-names"
                type="checkbox"
                checked={showNames}
                onChange={handleToggleNames}
                className="w-5 h-5 accent-cyan-400 cursor-pointer rounded"
              />
            </div>

            <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/5">
              <div>
                <div className="text-sm font-bold text-white">Auto-Restart Tournaments</div>
                <div className="text-xs text-slate-400">
                  Automatically start next tournament when champion is crowned
                </div>
              </div>
              <input
                id="toggle-auto-restart"
                type="checkbox"
                checked={autoRestart}
                onChange={handleToggleAutoRestart}
                className="w-5 h-5 accent-cyan-400 cursor-pointer rounded"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
