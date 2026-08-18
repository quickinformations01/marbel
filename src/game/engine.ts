import confetti from 'canvas-confetti';
import { ALL_195_COUNTRIES } from '../data/countries';
import {
  Country,
  GameMode,
  GameState,
  LevelConfig,
  MarbleCompetitor,
  MilestoneEvent,
  TournamentStats,
} from '../types';
import { soundManager } from '../utils/audio';
import { CinematicCamera } from './camera';
import { generateLevel } from './levelGenerator';
import { PhysicsWorld } from './physics';

const STORAGE_KEY_STATS = 'world_marble_stats_v1';
const STORAGE_KEY_SETTINGS = 'world_marble_settings_v1';

export class GameEngine {
  public state: GameState = 'idle';
  public gameMode: GameMode = 'survival';
  public currentTournament: number = 1;
  public currentLevel: number = 1;
  public currentConfig: LevelConfig | null = null;
  public activeCompetitors: MarbleCompetitor[] = [];
  public survivingCountries: Country[] = [];
  public qualifiedThisRound: Country[] = [];
  public eliminatedThisRound: Country[] = [];
  public champion: Country | null = null;
  public levelWinner: Country | null = null;
  public currentLeader: Country | null = null;

  public camera: CinematicCamera;
  public physics: PhysicsWorld;
  public stats: TournamentStats;

  public gameSpeed: 1 | 2 | 4 | 8 = 1;
  public transitionDelay: number = 3.2; // seconds
  public isMarathonRunning: boolean = false;
  public autoRestartTournament: boolean = true;
  public showCountryNames: boolean = true;
  public cinematicMode: boolean = false;

  // Timers & State transitions
  public stateTimer: number = 0;
  public stateTimerTotal: number = 3.2;
  private levelStartTime: number = 0;
  private milestoneQueue: MilestoneEvent[] = [];
  private currentMilestone: MilestoneEvent | null = null;
  private onStateChangeListeners: Set<() => void> = new Set();
  private baseSeed: number = Math.floor(Math.random() * 100000);

  constructor() {
    this.camera = new CinematicCamera();
    this.stats = this.loadStats();

    this.physics = new PhysicsWorld({
      onMarbleQualify: (comp) => this.handleMarbleQualify(comp),
      onMarbleEliminate: (comp) => this.handleMarbleEliminate(comp),
      onCollision: (_bodyA, _bodyB, _speed) => {
        // Rock-solid canvas: no camera screen shake
      },
    });

    this.survivingCountries = this.cloneCountryRoster();
  }

  public subscribe(listener: () => void): () => void {
    this.onStateChangeListeners.add(listener);
    return () => this.onStateChangeListeners.delete(listener);
  }

  private notify() {
    for (const listener of this.onStateChangeListeners) {
      listener();
    }
  }

  private cloneCountryRoster(): Country[] {
    return ALL_195_COUNTRIES.map((c) => ({
      ...c,
      alive: true,
      eliminatedAtLevel: null,
      eliminatedRank: null,
      levelQualifiedTime: null,
      survivalTime: 0,
    }));
  }

  /**
   * Starts a new Tournament from Level 1
   */
  public startTournament(tournamentNumber: number = 1) {
    this.currentTournament = tournamentNumber;
    this.currentLevel = 1;
    this.champion = null;
    this.isMarathonRunning = true;

    // Start upbeat background music
    soundManager.startBgm();

    // Reset countries
    this.survivingCountries = this.cloneCountryRoster();

    this.triggerMilestone({
      id: `tourney_${tournamentNumber}`,
      title: `TOURNAMENT ${tournamentNumber}`,
      subtitle: `195 COUNTRIES ENTER THE ARENA`,
      type: 'milestone',
      timestamp: performance.now(),
      duration: 2500,
    });

    this.loadAndStartLevel(1);
  }

  /**
   * Loads and begins a specific procedural level
   */
  public loadAndStartLevel(levelNum: number) {
    this.currentLevel = levelNum;
    this.qualifiedThisRound = [];
    this.eliminatedThisRound = [];
    this.levelWinner = null;

    // Check Stream Mode replenishment
    if (this.gameMode === 'stream' && this.survivingCountries.length < 40) {
      // Re-introduce fresh challengers to keep marble stream full
      const freshRoster = this.cloneCountryRoster();
      const existingIds = new Set(this.survivingCountries.map((c) => c.id));
      const needed = freshRoster.filter((c) => !existingIds.has(c.id));
      this.survivingCountries.push(...needed.slice(0, 40));
    }

    // Milestone Announcements
    if (levelNum === 10 || levelNum === 25 || levelNum === 50 || levelNum === 100 || levelNum === 250 || levelNum === 500 || levelNum === 1000) {
      this.triggerMilestone({
        id: `level_milestone_${levelNum}`,
        title: `LEVEL ${levelNum}!`,
        subtitle: `CRITICAL GAUNTLET REACHED`,
        type: 'milestone',
        timestamp: performance.now(),
        duration: 2800,
      });
      soundManager.playMilestoneChime();
    } else if (this.survivingCountries.length === 10) {
      this.triggerMilestone({
        id: `final_10`,
        title: `FINAL 10 COUNTRIES!`,
        subtitle: `SURVIVAL AT MAXIMUM STAKES`,
        type: 'alert',
        timestamp: performance.now(),
        duration: 2500,
      });
      soundManager.playMilestoneChime();
    } else if (this.survivingCountries.length === 4) {
      this.triggerMilestone({
        id: `final_4`,
        title: `SEMI-FINALS: FINAL 4!`,
        subtitle: `WHO WILL REACH THE PODIUM?`,
        type: 'alert',
        timestamp: performance.now(),
        duration: 2500,
      });
      soundManager.playMilestoneChime();
    } else if (this.survivingCountries.length === 2) {
      this.triggerMilestone({
        id: `final_2`,
        title: `GRAND DUEL: 1 VS 1!`,
        subtitle: `${this.survivingCountries[0].name} VS ${this.survivingCountries[1].name}`,
        type: 'alert',
        timestamp: performance.now(),
        duration: 2800,
      });
      soundManager.playMilestoneChime();
    }

    // Generate Level Config
    const config = generateLevel(
      levelNum,
      this.currentTournament,
      this.survivingCountries.length,
      this.baseSeed
    );
    this.currentConfig = config;

    // Load Physics
    this.activeCompetitors = this.physics.loadLevel(config, this.survivingCountries);

    // Enter Level Intro
    this.state = 'level_intro';
    this.stateTimerTotal = 0.9;
    this.stateTimer = 0.9; // 0.9s intro banner
    this.levelStartTime = performance.now();

    this.notify();
  }

  private handleMarbleQualify(comp: MarbleCompetitor) {
    const isFirstWinner = this.qualifiedThisRound.length === 0;

    if (!this.qualifiedThisRound.some((c) => c.id === comp.country.id)) {
      comp.country.levelsCleared += 1;
      this.qualifiedThisRound.push(comp.country);
    }

    if (isFirstWinner) {
      this.levelWinner = comp.country;
      // Broadcast instant celebration for 1st qualifier / level winner!
      this.triggerMilestone({
        id: `level_winner_${this.currentLevel}_${comp.country.id}`,
        title: `${comp.country.name.toUpperCase()} WINS LEVEL ${this.currentLevel}!`,
        subtitle: `1ST TO REACH THE QUALIFYING PORTAL`,
        type: 'milestone',
        timestamp: performance.now(),
        duration: 2600,
      });
    }

    // Check if target quota reached or all balls accounted for
    this.checkLevelCompletionCondition();
  }

  private handleMarbleEliminate(comp: MarbleCompetitor) {
    comp.country.alive = false;
    comp.country.eliminatedAtLevel = this.currentLevel;
    comp.country.eliminatedRank = this.survivingCountries.length;
    this.eliminatedThisRound.push(comp.country);
    this.stats.totalEliminations += 1;

    this.checkLevelCompletionCondition();
  }

  private checkLevelCompletionCondition() {
    if (this.state !== 'running') return;
    if (!this.currentConfig) return;

    const remainingInChamber = this.activeCompetitors.filter((c) => !c.qualified && !c.eliminated);

    // Complete level if:
    // 1. All balls have either qualified or eliminated
    // 2. Or the survivors target has been satisfied
    const enoughQualified = this.qualifiedThisRound.length >= this.currentConfig.targetSurvivors;
    const chamberEmpty = remainingInChamber.length === 0;

    if (enoughQualified || chamberEmpty) {
      this.finishLevel();
    }
  }

  private finishLevel() {
    if (this.state !== 'running') return;
    this.state = 'level_complete';
    this.stateTimerTotal = this.transitionDelay;
    this.stateTimer = this.transitionDelay; // Automated delay before next level

    // If some qualified, they form the new survivor roster
    if (this.qualifiedThisRound.length > 0) {
      if (!this.levelWinner) {
        this.levelWinner = this.qualifiedThisRound[0];
      }
      this.survivingCountries = [...this.qualifiedThisRound];
    } else {
      // Edge-case fallback: if none reached exit, the highest Y positioned survive
      const sorted = [...this.activeCompetitors].sort((a, b) => b.y - a.y);
      const survivors = sorted.slice(0, Math.max(1, this.currentConfig?.targetSurvivors || 1)).map((c) => c.country);
      this.survivingCountries = survivors;
      if (survivors.length > 0) {
        this.levelWinner = survivors[0];
      }
    }

    soundManager.playLevelCompleteFanfare(this.levelWinner?.name, this.currentLevel);

    this.stats.totalLevelsCompleted += 1;
    this.stats.currentLevel = this.currentLevel;
    this.saveStats();

    // Check Championship Victory!
    if (this.survivingCountries.length === 1 && this.gameMode === 'survival') {
      this.declareChampion(this.survivingCountries[0]);
    }

    this.notify();
  }

  private declareChampion(winner: Country) {
    this.state = 'tournament_victory';
    this.champion = winner;
    this.stateTimerTotal = 7.0;
    this.stateTimer = 7.0; // 7-second victory showcase before next endless tournament

    winner.totalWins += 1;
    winner.bestRank = 1;

    this.stats.totalTournamentsCompleted += 1;
    this.stats.allTimeChampions.unshift({
      country: winner,
      tournament: this.currentTournament,
      level: this.currentLevel,
      date: new Date().toLocaleDateString(),
    });

    this.saveStats();
    soundManager.playChampionVictoryAnthem(winner.name);

    // Launch celebratory confetti!
    try {
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.6 },
      });
      setTimeout(() => {
        confetti({
          particleCount: 80,
          angle: 60,
          spread: 70,
          origin: { x: 0.1, y: 0.7 },
        });
        confetti({
          particleCount: 80,
          angle: 120,
          spread: 70,
          origin: { x: 0.9, y: 0.7 },
        });
      }, 800);
    } catch {
      // Confetti fallback safe
    }

    this.triggerMilestone({
      id: `champion_${this.currentTournament}`,
      title: `WORLD MARBLE CHAMPION`,
      subtitle: `${winner.name.toUpperCase()} HAS CONQUERED LEVEL ${this.currentLevel}!`,
      type: 'champion',
      timestamp: performance.now(),
      duration: 6500,
    });
  }

  public triggerMilestone(milestone: MilestoneEvent) {
    this.currentMilestone = milestone;
    this.milestoneQueue.push(milestone);
    this.notify();
  }

  /**
   * Primary Game Loop Tick
   */
  public update(deltaMs: number) {
    if (this.state === 'paused' || this.state === 'idle') return;

    const dt = deltaMs / 1000;

    // 1. Milestone Banner Decay
    if (this.currentMilestone) {
      if (performance.now() - this.currentMilestone.timestamp > this.currentMilestone.duration) {
        this.currentMilestone = null;
        this.notify();
      }
    }

    // 2. State Machine Transitions
    if (this.state === 'level_intro') {
      this.stateTimer -= dt * this.gameSpeed;
      if (this.stateTimer <= 0) {
        this.state = 'running';
        this.notify();
      }
    } else if (this.state === 'running') {
      // Step Physics
      this.physics.update(deltaMs, this.gameSpeed);

      // Track active leader (furthest down the track)
      const active = this.activeCompetitors.filter((c) => !c.qualified && !c.eliminated);
      if (active.length > 0) {
        let maxComp = active[0];
        for (const c of active) {
          if (c.y > maxComp.y) {
            maxComp = c;
          }
        }
        this.currentLeader = maxComp.country;
      }

      // Check anti-stall time limit
      const elapsed = (performance.now() - this.levelStartTime) / 1000;
      if (this.currentConfig && elapsed > this.currentConfig.timeLimit) {
        this.physics.applySuddenDeathSurge();
      }
      if (this.currentConfig && elapsed > this.currentConfig.timeLimit + 12) {
        // Force finish level if taking too long
        this.finishLevel();
      }
    } else if (this.state === 'level_complete') {
      this.stateTimer -= dt * this.gameSpeed;
      if (this.stateTimer <= 0) {
        // Seamless transition to next level!
        this.loadAndStartLevel(this.currentLevel + 1);
      }
    } else if (this.state === 'tournament_victory') {
      if (this.autoRestartTournament) {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          // Automatic seamless new tournament!
          this.startTournament(this.currentTournament + 1);
        }
      }
    }

    // 3. Update Camera
    if (this.currentConfig) {
      this.camera.update(
        this.activeCompetitors,
        this.currentConfig.arenaWidth,
        this.currentConfig.arenaHeight,
        deltaMs,
        this.gameSpeed
      );
    }
  }

  public togglePause() {
    if (this.state === 'paused') {
      this.state = 'running';
    } else if (this.state === 'running') {
      this.state = 'paused';
    }
    this.notify();
  }

  public setGameSpeed(speed: 1 | 2 | 4 | 8) {
    this.gameSpeed = speed;
    this.notify();
  }

  public setGameMode(mode: GameMode) {
    this.gameMode = mode;
    this.notify();
  }

  public setCinematicMode(enabled: boolean) {
    this.cinematicMode = enabled;
    this.notify();
  }

  public setFocusCountry(countryId: string | null) {
    this.camera.setFocusCountry(countryId);
    this.notify();
  }

  public getCurrentMilestone(): MilestoneEvent | null {
    return this.currentMilestone;
  }

  private loadStats(): TournamentStats {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_STATS);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      tournamentNumber: 1,
      currentLevel: 1,
      totalTournamentsCompleted: 0,
      totalLevelsCompleted: 0,
      allTimeChampions: [],
      totalEliminations: 0,
      startTime: Date.now(),
      longestSurvivalTime: 0,
      longestSurvivorCountry: 'None',
    };
  }

  private saveStats() {
    try {
      localStorage.setItem(STORAGE_KEY_STATS, JSON.stringify(this.stats));
    } catch {}
  }
}

export const gameEngine = new GameEngine();
