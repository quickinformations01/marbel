import { LevelConfig, LevelObstacleData, ObstacleType, ThemeConfig } from '../types';
import { getThemeForLevel } from './themes';

/**
 * Fast seedable PRNG (Mulberry32)
 */
function createPRNG(seed: number) {
  let s = seed >>> 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBSTACLE_POOL: ObstacleType[] = [
  'funnel',
  'pinball_bumpers',
  'rotating_cross',
  'rotating_bars',
  'moving_gates',
  'pegs_grid',
  'pendulum_hammers',
  'slalom_slopes',
  'split_lanes',
  'spiral_drop',
  'vortex_flipper',
  'pulsing_energy_gate',
  'zigzag_cascade',
  'turbine_cogs',
  'sweeper_bar',
  'slingshot_bumpers',
];

const STAGE_NAMES = [
  'Gauntlet of Fate',
  'Whirlpool Chasm',
  'Pinball Alley',
  'Piston Labyrinth',
  'The Great Slalom',
  'Pendulum Gorge',
  'Vortex Falls',
  'The Spire of Velocity',
  'Quantum Drop',
  'Chaos Spiral',
  'Gravity Descent',
  'Orbital Siphon',
  'Titan Traverse',
  'Prism Run',
  'Neon Canyon',
  'Apex Precipice',
  'The Grand Filter',
  'Velocity Gate',
  'The Infinite Sieve',
  'Turbine Overdrive',
  'Kinetic Labyrinth',
  'Prismatic Cascade',
  'Solar Flare Gauntlet',
  'Championship Crucible',
];

// Memory to avoid repeating exact layout combinations in adjacent levels
let recentLayoutHashes: string[] = [];

/**
 * Procedurally generates any Level (from Level 1 to 100,000+)
 */
export function generateLevel(
  levelNumber: number,
  tournamentNumber: number,
  currentSurvivorsCount: number,
  baseSeed: number = 42
): LevelConfig {
  const seed = (baseSeed * 10007 + tournamentNumber * 3571 + levelNumber * 7919) >>> 0;
  const rng = createPRNG(seed);

  const theme: ThemeConfig = getThemeForLevel(levelNumber);
  const difficulty = 1 + Math.log2(levelNumber + 1) * 0.35;

  // Arena Dimensions (Virtual coordinates for physics & camera)
  const arenaWidth = 1400;
  // Dynamic height based on tier count
  const tierCount = Math.min(6, 2 + Math.floor(rng() * 2) + (levelNumber > 10 ? 1 : 0) + (levelNumber > 30 ? 1 : 0));
  const sectionHeight = 420;
  const arenaHeight = 600 + tierCount * sectionHeight;

  const obstacles: LevelObstacleData[] = [];

  // Top Launch Funnel
  obstacles.push({
    type: 'funnel',
    x: arenaWidth / 2,
    y: 220,
    width: arenaWidth * 0.92,
    height: 320,
    params: { opening: Math.max(260, arenaWidth * 0.35 - difficulty * 8) },
  });

  let currentY = 460;

  // Track recent obstacle types to ensure variety within the same level
  const usedThisLevel = new Set<ObstacleType>();

  for (let tier = 0; tier < tierCount; tier++) {
    // Select 1 or 2 obstacles for this tier
    const available = OBSTACLE_POOL.filter((t) => !usedThisLevel.has(t));
    const pool = available.length > 0 ? available : OBSTACLE_POOL;
    const chosenType = pool[Math.floor(rng() * pool.length)];
    usedThisLevel.add(chosenType);

    const tierHeight = sectionHeight;
    const tierCenterY = currentY + tierHeight / 2;

    switch (chosenType) {
      case 'pinball_bumpers':
        obstacles.push({
          type: 'pinball_bumpers',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.82,
          height: tierHeight * 0.75,
          params: {
            rows: 2 + Math.floor(rng() * 2),
            cols: 3 + Math.floor(rng() * 3),
            radius: 20 + Math.floor(rng() * 8),
          },
        });
        break;

      case 'rotating_cross':
      case 'rotating_bars':
        // Generate 1 central or 2 side-by-side rotating spinners
        const count = rng() > 0.45 ? 2 : 1;
        if (count === 1) {
          obstacles.push({
            type: chosenType,
            x: arenaWidth / 2,
            y: tierCenterY,
            width: arenaWidth * 0.55,
            height: tierHeight * 0.7,
            params: {
              armCount: chosenType === 'rotating_bars' ? 2 : 4,
              speed: (0.025 + rng() * 0.035) * (rng() > 0.5 ? 1 : -1) * (1 + difficulty * 0.05),
            },
          });
        } else {
          obstacles.push({
            type: chosenType,
            x: arenaWidth * 0.3,
            y: tierCenterY,
            width: arenaWidth * 0.42,
            height: tierHeight * 0.65,
            params: {
              armCount: chosenType === 'rotating_bars' ? 2 : 3,
              speed: (0.03 + rng() * 0.03) * (1 + difficulty * 0.05),
            },
          });
          obstacles.push({
            type: chosenType,
            x: arenaWidth * 0.7,
            y: tierCenterY,
            width: arenaWidth * 0.42,
            height: tierHeight * 0.65,
            params: {
              armCount: chosenType === 'rotating_bars' ? 2 : 3,
              speed: -(0.03 + rng() * 0.03) * (1 + difficulty * 0.05),
            },
          });
        }
        break;

      case 'moving_gates':
        obstacles.push({
          type: 'moving_gates',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.8,
          height: tierHeight * 0.8,
          params: {
            gateCount: 2 + Math.floor(rng() * 2),
            speed: 0.002 + rng() * 0.002 + difficulty * 0.0003,
          },
        });
        break;

      case 'pegs_grid':
        obstacles.push({
          type: 'pegs_grid',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.85,
          height: tierHeight * 0.8,
          params: {
            rows: 3 + Math.floor(rng() * 3),
            cols: 5 + Math.floor(rng() * 3),
          },
        });
        break;

      case 'pendulum_hammers':
        obstacles.push({
          type: 'pendulum_hammers',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.82,
          height: tierHeight * 0.9,
          params: {
            count: 2 + (rng() > 0.6 ? 1 : 0),
            speed: 0.0025 + rng() * 0.002,
          },
        });
        break;

      case 'slalom_slopes':
        obstacles.push({
          type: 'slalom_slopes',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.88,
          height: tierHeight * 0.85,
          params: {
            tiers: 2 + Math.floor(rng() * 2),
          },
        });
        break;

      case 'split_lanes':
        obstacles.push({
          type: 'split_lanes',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.8,
          height: tierHeight * 0.75,
        });
        break;

      case 'vortex_flipper':
        obstacles.push({
          type: 'vortex_flipper',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.8,
          height: tierHeight * 0.7,
          params: {
            speed: 0.003 + rng() * 0.002 + difficulty * 0.0003,
          },
        });
        break;

      case 'pulsing_energy_gate':
        obstacles.push({
          type: 'pulsing_energy_gate',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.85,
          height: tierHeight * 0.7,
          params: {
            speed: 0.0018 + rng() * 0.0015,
          },
        });
        break;

      case 'zigzag_cascade':
        obstacles.push({
          type: 'zigzag_cascade',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.88,
          height: tierHeight * 0.85,
        });
        break;

      case 'turbine_cogs':
        obstacles.push({
          type: 'turbine_cogs',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.75,
          height: tierHeight * 0.75,
          params: {
            speed: (0.025 + rng() * 0.025) * (rng() > 0.5 ? 1 : -1) * (1 + difficulty * 0.04),
          },
        });
        break;

      case 'sweeper_bar':
        obstacles.push({
          type: 'sweeper_bar',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.85,
          height: tierHeight * 0.7,
          params: {
            speed: 0.002 + rng() * 0.0015,
          },
        });
        break;

      case 'slingshot_bumpers':
        obstacles.push({
          type: 'slingshot_bumpers',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.8,
          height: tierHeight * 0.75,
        });
        break;

      case 'spiral_drop':
      default:
        obstacles.push({
          type: 'spiral_drop',
          x: arenaWidth / 2,
          y: tierCenterY,
          width: arenaWidth * 0.65,
          height: tierHeight * 0.8,
        });
        break;
    }

    currentY += tierHeight;
  }

  // Pre-exit funnel hopper leading to the winning post
  obstacles.push({
    type: 'funnel',
    x: arenaWidth / 2,
    y: arenaHeight - 260,
    width: arenaWidth * 0.88,
    height: 280,
    params: { opening: Math.max(280, 380 - difficulty * 10) },
  });

  // Calculate target survivors & elimination quota
  let targetSurvivors: number;
  if (currentSurvivorsCount > 100) {
    targetSurvivors = Math.max(75, Math.floor(currentSurvivorsCount * (0.65 + rng() * 0.15)));
  } else if (currentSurvivorsCount > 50) {
    targetSurvivors = Math.max(30, Math.floor(currentSurvivorsCount * (0.6 + rng() * 0.15)));
  } else if (currentSurvivorsCount > 20) {
    targetSurvivors = Math.max(12, Math.floor(currentSurvivorsCount * (0.55 + rng() * 0.2)));
  } else if (currentSurvivorsCount > 8) {
    targetSurvivors = Math.max(4, Math.floor(currentSurvivorsCount * 0.5));
  } else if (currentSurvivorsCount > 4) {
    targetSurvivors = 2;
  } else if (currentSurvivorsCount > 2) {
    targetSurvivors = 2;
  } else {
    // 2 survivors -> 1 Winner!
    targetSurvivors = 1;
  }

  const eliminationQuota = Math.max(1, currentSurvivorsCount - targetSurvivors);
  const nameIndex = (levelNumber - 1 + Math.floor(rng() * 3)) % STAGE_NAMES.length;
  const name = STAGE_NAMES[nameIndex];

  return {
    levelNumber,
    tournamentNumber,
    seed,
    name: `Level ${levelNumber}: ${name}`,
    theme,
    arenaWidth,
    arenaHeight,
    difficulty,
    obstacles,
    startingBallCount: currentSurvivorsCount,
    eliminationQuota,
    targetSurvivors,
    timeLimit: 25 + tierCount * 5, // generous limit before gravity purge
    launchChute: {
      x: arenaWidth / 2,
      y: 70,
      width: arenaWidth * 0.72,
    },
    exitPortal: {
      x: arenaWidth / 2,
      y: arenaHeight - 75,
      width: 280,
      height: 55,
    },
  };
}
