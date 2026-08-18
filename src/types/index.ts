export type GameMode = 'survival' | 'stream';

export type GameState = 
  | 'idle'
  | 'level_intro'
  | 'running'
  | 'level_complete'
  | 'tournament_victory'
  | 'paused';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export type Continent = 'Africa' | 'Asia' | 'Europe' | 'North America' | 'South America' | 'Oceania';

export interface Country {
  id: string; // ISO 2-letter code e.g. "US", "JP"
  name: string;
  code: string; // lowercase for flag cdn/svg
  continent: Continent;
  primaryColor: string;
  secondaryColor: string;
  flagColors: string[];
  flagSvg?: string;
  // Simulation runtime state
  alive: boolean;
  eliminatedAtLevel: number | null;
  eliminatedRank: number | null;
  levelQualifiedTime: number | null;
  survivalTime: number; // in seconds
  totalWins: number;
  bestRank: number;
  levelsCleared: number;
}

export interface MarbleCompetitor {
  country: Country;
  bodyId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  qualified: boolean;
  eliminated: boolean;
  finishedAt: number | null;
  finishRank: number | null;
  isWinner?: boolean;
  bounceOffset?: number;
  flagWavePhase?: number;
  trail: { x: number; y: number; alpha: number }[];
  highlighted: boolean;
  score: number;
}

export type ThemeType = 
  | 'world'
  | 'jungle'
  | 'desert'
  | 'ice'
  | 'volcano'
  | 'space'
  | 'cyber'
  | 'factory'
  | 'ocean'
  | 'neon'
  | 'crystal'
  | 'storm'
  | 'ancient'
  | 'night';

export interface ThemeConfig {
  id: ThemeType;
  name: string;
  bgGradient: [string, string, string];
  wallColor: string;
  wallBorder: string;
  accentColor: string;
  secondaryAccent: string;
  obstacleColor: string;
  obstacleBorder: string;
  hazardColor: string;
  bumperGlow: string;
  particleColor: string;
  portalColor: string;
  gridColor: string;
}

export type ObstacleType =
  | 'funnel'
  | 'pinball_bumpers'
  | 'rotating_cross'
  | 'rotating_bars'
  | 'moving_gates'
  | 'pegs_grid'
  | 'pendulum_hammers'
  | 'slalom_slopes'
  | 'split_lanes'
  | 'spiral_drop'
  | 'vortex_flipper'
  | 'pulsing_energy_gate'
  | 'zigzag_cascade'
  | 'turbine_cogs'
  | 'sweeper_bar'
  | 'slingshot_bumpers';

export interface LevelObstacleData {
  type: ObstacleType;
  x: number;
  y: number;
  width: number;
  height: number;
  params?: Record<string, any>;
}

export interface LevelConfig {
  levelNumber: number;
  tournamentNumber: number;
  seed: number;
  name: string;
  theme: ThemeConfig;
  arenaWidth: number;
  arenaHeight: number;
  difficulty: number;
  obstacles: LevelObstacleData[];
  startingBallCount: number;
  eliminationQuota: number; // how many will be eliminated this round (or cutoff)
  targetSurvivors: number;
  timeLimit: number; // max seconds before sudden death push
  launchChute: { x: number; y: number; width: number };
  exitPortal: { x: number; y: number; width: number; height: number };
}

export interface TournamentStats {
  tournamentNumber: number;
  currentLevel: number;
  totalTournamentsCompleted: number;
  totalLevelsCompleted: number;
  allTimeChampions: { country: Country; tournament: number; level: number; date: string }[];
  totalEliminations: number;
  startTime: number;
  longestSurvivalTime: number;
  longestSurvivorCountry: string;
}

export interface MilestoneEvent {
  id: string;
  title: string;
  subtitle?: string;
  type: 'milestone' | 'elimination' | 'champion' | 'alert';
  timestamp: number;
  duration: number; // ms
}

export interface GameSettings {
  soundEnabled: boolean;
  sfxVolume: number;
  announcerVolume: number;
  gameSpeed: 1 | 2 | 4 | 8;
  quality: QualityLevel;
  cinematicMode: boolean;
  gameMode: GameMode;
  autoRestartTournament: boolean;
  showCountryNames: boolean;
  autoCameraTracking: boolean;
  transitionDelay: number; // seconds (0.5 to 3.0)
}
