import Matter from 'matter-js';
import { LevelObstacleData, ThemeConfig } from '../types';

export interface DynamicObstacle {
  id: string;
  type: string;
  bodies: Matter.Body[];
  constraints?: Matter.Constraint[];
  update: (time: number, delta: number, speedMult: number) => void;
  render?: (ctx: CanvasRenderingContext2D, theme: ThemeConfig) => void;
}

/**
 * Creates Funnel Chute walls that guide marbles into bottlenecks
 */
export function createFunnelObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const opening = params.opening || width * 0.22;
  const wallThick = 24;

  const leftX1 = x - width / 2;
  const leftY1 = y - height / 2;
  const leftX2 = x - opening / 2;
  const leftY2 = y + height / 2;

  const rightX1 = x + width / 2;
  const rightY1 = y - height / 2;
  const rightX2 = x + opening / 2;
  const rightY2 = y + height / 2;

  // Left slanted wall
  const leftLen = Math.hypot(leftX2 - leftX1, leftY2 - leftY1);
  const leftAngle = Math.atan2(leftY2 - leftY1, leftX2 - leftX1);
  const leftWall = Matter.Bodies.rectangle(
    (leftX1 + leftX2) / 2,
    (leftY1 + leftY2) / 2,
    leftLen,
    wallThick,
    {
      isStatic: true,
      angle: leftAngle,
      restitution: 0.5,
      friction: 0.05,
      label: 'wall',
    }
  );

  // Right slanted wall
  const rightLen = Math.hypot(rightX2 - rightX1, rightY2 - rightY1);
  const rightAngle = Math.atan2(rightY2 - rightY1, rightX2 - rightX1);
  const rightWall = Matter.Bodies.rectangle(
    (rightX1 + rightX2) / 2,
    (rightY1 + rightY2) / 2,
    rightLen,
    wallThick,
    {
      isStatic: true,
      angle: rightAngle,
      restitution: 0.5,
      friction: 0.05,
      label: 'wall',
    }
  );

  return {
    id: `funnel_${x}_${y}`,
    type: 'funnel',
    bodies: [leftWall, rightWall],
    update: () => {},
  };
}

/**
 * Creates Rotating Wheel / Cross / Propeller
 */
export function createRotatingCrossObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const armCount = params.armCount || 4;
  const rotSpeed = (params.speed || 0.035) * (params.direction || 1);
  const length = width * 0.45;
  const armThick = 18;

  const crossParts: Matter.Body[] = [];
  const hub = Matter.Bodies.circle(x, y, 22, { isStatic: false, label: 'obstacle_hub' });
  crossParts.push(hub);

  for (let i = 0; i < armCount; i++) {
    const angle = (i * Math.PI * 2) / armCount;
    const armX = x + (Math.cos(angle) * length) / 2;
    const armY = y + (Math.sin(angle) * length) / 2;
    const arm = Matter.Bodies.rectangle(armX, armY, length, armThick, {
      angle: angle,
      restitution: 0.8,
      friction: 0.02,
      label: 'obstacle_spinner',
    });
    crossParts.push(arm);
  }

  const crossBody = Matter.Body.create({
    parts: crossParts,
    isStatic: true, // Motorized static body rotated via manual angle update
    label: 'obstacle_motor',
  });

  let currentAngle = 0;

  return {
    id: `cross_${x}_${y}`,
    type: 'rotating_cross',
    bodies: [crossBody],
    update: (time, delta, speedMult) => {
      currentAngle += rotSpeed * (delta / 16.66) * speedMult;
      Matter.Body.setAngle(crossBody, currentAngle);
    },
  };
}

/**
 * Creates Pinball Bumper Matrix with high restitution (bouncy elastic kick!)
 */
export function createPinballBumpersObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const rows = params.rows || 3;
  const cols = params.cols || 4;
  const radius = params.radius || 24;
  const bumpers: Matter.Body[] = [];

  const xSpacing = width / (cols + 1);
  const ySpacing = height / (rows + 1);

  for (let r = 0; r < rows; r++) {
    const rowOffset = r % 2 === 1 ? xSpacing * 0.5 : 0;
    for (let c = 0; c < cols; c++) {
      const bx = x - width / 2 + (c + 1) * xSpacing + (rowOffset - xSpacing * 0.25);
      const by = y - height / 2 + (r + 1) * ySpacing;
      
      const bumper = Matter.Bodies.circle(bx, by, radius, {
        isStatic: true,
        restitution: 1.45, // Super bouncy!
        friction: 0.01,
        label: 'bumper',
      });
      bumpers.push(bumper);
    }
  }

  return {
    id: `bumpers_${x}_${y}`,
    type: 'pinball_bumpers',
    bodies: bumpers,
    update: () => {},
  };
}

/**
 * Creates Plinko Pegs Grid
 */
export function createPegsGridObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const rows = params.rows || 5;
  const cols = params.cols || 6;
  const radius = 10;
  const pegs: Matter.Body[] = [];

  const xSpacing = width / (cols + 1);
  const ySpacing = height / (rows + 1);

  for (let r = 0; r < rows; r++) {
    const isStagger = r % 2 === 1;
    const numColsInRow = isStagger ? cols - 1 : cols;
    const startX = isStagger ? x - width / 2 + xSpacing : x - width / 2 + xSpacing * 0.5;

    for (let c = 0; c < numColsInRow; c++) {
      const px = startX + c * xSpacing;
      const py = y - height / 2 + (r + 1) * ySpacing;
      const peg = Matter.Bodies.circle(px, py, radius, {
        isStatic: true,
        restitution: 0.9,
        friction: 0.02,
        label: 'peg',
      });
      pegs.push(peg);
    }
  }

  return {
    id: `pegs_${x}_${y}`,
    type: 'pegs_grid',
    bodies: pegs,
    update: () => {},
  };
}

/**
 * Creates Reciprocating Sliding Gates / Pistons
 */
export function createMovingGatesObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const gateCount = params.gateCount || 2;
  const gateWidth = width * 0.38;
  const gateHeight = 22;
  const moveRange = width * 0.28;
  const frequency = params.speed || 0.0025;

  const gates: Matter.Body[] = [];
  const basePositions: { x: number; y: number; phase: number }[] = [];

  for (let i = 0; i < gateCount; i++) {
    const gy = y - height / 2 + ((i + 1) * height) / (gateCount + 1);
    const gx = x;
    const gate = Matter.Bodies.rectangle(gx, gy, gateWidth, gateHeight, {
      isStatic: true,
      restitution: 0.6,
      friction: 0.1,
      label: 'moving_gate',
    });
    gates.push(gate);
    basePositions.push({ x: gx, y: gy, phase: (i * Math.PI) });
  }

  return {
    id: `moving_gates_${x}_${y}`,
    type: 'moving_gates',
    bodies: gates,
    update: (time, delta, speedMult) => {
      for (let i = 0; i < gates.length; i++) {
        const base = basePositions[i];
        const offset = Math.sin(time * frequency * speedMult + base.phase) * moveRange;
        Matter.Body.setPosition(gates[i], {
          x: base.x + offset,
          y: base.y,
        });
      }
    },
  };
}

/**
 * Creates Swinging Pendulum Hammers
 */
export function createPendulumHammersObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const count = params.count || 2;
  const hammerBodies: Matter.Body[] = [];
  const swingConfig: { pivotX: number; pivotY: number; armLen: number; phase: number; speed: number; angleMax: number }[] = [];

  const spacing = width / (count + 1);

  for (let i = 0; i < count; i++) {
    const pivotX = x - width / 2 + (i + 1) * spacing;
    const pivotY = y - height * 0.45;
    const armLen = height * 0.65;
    const headRadius = 26;

    const hammerHead = Matter.Bodies.circle(pivotX, pivotY + armLen, headRadius, {
      isStatic: true,
      restitution: 1.1,
      label: 'hammer_head',
    });

    hammerBodies.push(hammerHead);
    swingConfig.push({
      pivotX,
      pivotY,
      armLen,
      phase: i * Math.PI * 0.7,
      speed: (params.speed || 0.003),
      angleMax: 0.9,
    });
  }

  return {
    id: `hammers_${x}_${y}`,
    type: 'pendulum_hammers',
    bodies: hammerBodies,
    update: (time, delta, speedMult) => {
      for (let i = 0; i < hammerBodies.length; i++) {
        const cfg = swingConfig[i];
        const angle = Math.sin(time * cfg.speed * speedMult + cfg.phase) * cfg.angleMax;
        const hx = cfg.pivotX + Math.sin(angle) * cfg.armLen;
        const hy = cfg.pivotY + Math.cos(angle) * cfg.armLen;
        Matter.Body.setPosition(hammerBodies[i], { x: hx, y: hy });
      }
    },
    render: (ctx, th) => {
      // Draw pendulum rod
      ctx.save();
      for (let i = 0; i < hammerBodies.length; i++) {
        const cfg = swingConfig[i];
        const body = hammerBodies[i];
        ctx.strokeStyle = th.accentColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cfg.pivotX, cfg.pivotY);
        ctx.lineTo(body.position.x, body.position.y);
        ctx.stroke();

        // Draw pivot pin
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cfg.pivotX, cfg.pivotY, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}

/**
 * Creates Slalom Ramps / Slanted Alternating Guides
 */
export function createSlalomSlopesObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const tiers = params.tiers || 3;
  const rampWidth = width * 0.72;
  const rampHeight = 20;
  const ramps: Matter.Body[] = [];

  const tierSpacing = height / (tiers + 1);

  for (let i = 0; i < tiers; i++) {
    const isLeft = i % 2 === 0;
    const rx = isLeft ? x - width * 0.12 : x + width * 0.12;
    const ry = y - height / 2 + (i + 1) * tierSpacing;
    const angle = isLeft ? 0.22 : -0.22;

    const ramp = Matter.Bodies.rectangle(rx, ry, rampWidth, rampHeight, {
      isStatic: true,
      angle: angle,
      restitution: 0.4,
      friction: 0.05,
      label: 'slalom_ramp',
    });
    ramps.push(ramp);
  }

  return {
    id: `slalom_${x}_${y}`,
    type: 'slalom_slopes',
    bodies: ramps,
    update: () => {},
  };
}

/**
 * Creates Split & Merge Lanes with central diamond divider
 */
export function createSplitLanesObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height } = data;
  const diamondSize = Math.min(width * 0.35, height * 0.45);

  const divider = Matter.Bodies.polygon(x, y, 4, diamondSize / 2, {
    isStatic: true,
    angle: Math.PI / 4, // 45 degree diamond
    restitution: 0.8,
    label: 'lane_divider',
  });

  // Lateral boundary guides
  const leftGuide = Matter.Bodies.rectangle(x - width * 0.42, y, 18, height * 0.8, {
    isStatic: true,
    label: 'wall',
  });
  const rightGuide = Matter.Bodies.rectangle(x + width * 0.42, y, 18, height * 0.8, {
    isStatic: true,
    label: 'wall',
  });

  return {
    id: `split_${x}_${y}`,
    type: 'split_lanes',
    bodies: [divider, leftGuide, rightGuide],
    update: () => {},
  };
}

/**
 * Creates Spiral Drop / Whirlpool guides
 */
export function createSpiralDropObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height } = data;
  const bodies: Matter.Body[] = [];
  const segments = 12;
  const maxRadius = Math.min(width, height) * 0.42;

  for (let i = 0; i < segments; i++) {
    const fraction = i / segments;
    const angle = fraction * Math.PI * 2.8;
    const r = maxRadius * (1 - fraction * 0.65);
    const px = x + Math.cos(angle) * r;
    const py = y - height * 0.35 + fraction * height * 0.7;

    const seg = Matter.Bodies.circle(px, py, 14, {
      isStatic: true,
      restitution: 0.8,
      friction: 0.05,
      label: 'spiral_post',
    });
    bodies.push(seg);
  }

  return {
    id: `spiral_${x}_${y}`,
    type: 'spiral_drop',
    bodies,
    update: () => {},
  };
}

/**
 * Creates Rotating Bars / Windmill
 */
export function createRotatingBarsObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  return createRotatingCrossObstacle(
    {
      ...data,
      params: { armCount: 2, speed: 0.045, ...data.params },
    },
    theme
  );
}

/**
 * Creates Vortex Flipper / Kinetic Paddle that bounces marbles upward or across
 */
export function createVortexFlipperObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const paddleLen = width * 0.38;
  const paddleThick = 20;

  // Left Flipper
  const leftPivotX = x - width * 0.32;
  const leftPivotY = y;
  const leftPaddle = Matter.Bodies.rectangle(leftPivotX + paddleLen / 2, leftPivotY, paddleLen, paddleThick, {
    isStatic: true,
    restitution: 1.3,
    label: 'obstacle_flipper',
  });

  // Right Flipper
  const rightPivotX = x + width * 0.32;
  const rightPivotY = y;
  const rightPaddle = Matter.Bodies.rectangle(rightPivotX - paddleLen / 2, rightPivotY, paddleLen, paddleThick, {
    isStatic: true,
    restitution: 1.3,
    label: 'obstacle_flipper',
  });

  const speed = params.speed || 0.0035;
  const maxSwing = 0.55;

  return {
    id: `flipper_${x}_${y}`,
    type: 'vortex_flipper',
    bodies: [leftPaddle, rightPaddle],
    update: (time, delta, speedMult) => {
      const swing = Math.sin(time * speed * speedMult) * maxSwing;
      // Left flipper rotates around left pivot
      const leftAngle = 0.2 + swing;
      Matter.Body.setAngle(leftPaddle, leftAngle);
      Matter.Body.setPosition(leftPaddle, {
        x: leftPivotX + (Math.cos(leftAngle) * paddleLen) / 2,
        y: leftPivotY + (Math.sin(leftAngle) * paddleLen) / 2,
      });

      // Right flipper rotates around right pivot
      const rightAngle = -0.2 - swing;
      Matter.Body.setAngle(rightPaddle, rightAngle);
      Matter.Body.setPosition(rightPaddle, {
        x: rightPivotX - (Math.cos(rightAngle) * paddleLen) / 2,
        y: rightPivotY - (Math.sin(rightAngle) * paddleLen) / 2,
      });
    },
  };
}

/**
 * Creates Pulsing Energy Gateways (opening/closing forcefields)
 */
export function createPulsingEnergyGateObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const gateW = width * 0.35;
  const gateH = 22;

  const leftGate = Matter.Bodies.rectangle(x - width * 0.25, y, gateW, gateH, {
    isStatic: true,
    restitution: 0.6,
    label: 'obstacle_gate',
  });

  const rightGate = Matter.Bodies.rectangle(x + width * 0.25, y, gateW, gateH, {
    isStatic: true,
    restitution: 0.6,
    label: 'obstacle_gate',
  });

  const speed = params.speed || 0.002;
  const maxOpen = width * 0.22;

  return {
    id: `energy_gate_${x}_${y}`,
    type: 'pulsing_energy_gate',
    bodies: [leftGate, rightGate],
    update: (time, delta, speedMult) => {
      // Oscillate open and close
      const openOffset = (Math.sin(time * speed * speedMult) * 0.5 + 0.5) * maxOpen;
      Matter.Body.setPosition(leftGate, {
        x: x - width * 0.2 - openOffset,
        y,
      });
      Matter.Body.setPosition(rightGate, {
        x: x + width * 0.2 + openOffset,
        y,
      });
    },
  };
}

/**
 * Creates Zigzag Cascade (Tiered staggered ledges with drop holes)
 */
export function createZigzagCascadeObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height } = data;
  const tiers = 3;
  const shelfW = width * 0.65;
  const shelfH = 20;
  const shelves: Matter.Body[] = [];

  for (let i = 0; i < tiers; i++) {
    const isLeft = i % 2 === 0;
    const sx = isLeft ? x - width * 0.15 : x + width * 0.15;
    const sy = y - height * 0.35 + (i * height) / (tiers - 0.2);
    const shelf = Matter.Bodies.rectangle(sx, sy, shelfW, shelfH, {
      isStatic: true,
      angle: isLeft ? 0.18 : -0.18,
      restitution: 0.5,
      label: 'slalom_ramp',
    });
    shelves.push(shelf);
  }

  return {
    id: `zigzag_${x}_${y}`,
    type: 'zigzag_cascade',
    bodies: shelves,
    update: () => {},
  };
}

/**
 * Creates Dual Interlocking Turbine Cogs
 */
export function createTurbineCogsObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const radius = Math.min(width * 0.24, height * 0.4);
  const spokeLen = radius * 1.8;
  const spokeThick = 18;

  // Left turbine
  const leftX = x - radius * 1.1;
  const rightX = x + radius * 1.1;

  const leftSpoke1 = Matter.Bodies.rectangle(leftX, y, spokeLen, spokeThick, { isStatic: true, label: 'obstacle_spinner' });
  const leftSpoke2 = Matter.Bodies.rectangle(leftX, y, spokeThick, spokeLen, { isStatic: true, label: 'obstacle_spinner' });
  const rightSpoke1 = Matter.Bodies.rectangle(rightX, y, spokeLen, spokeThick, { isStatic: true, label: 'obstacle_spinner' });
  const rightSpoke2 = Matter.Bodies.rectangle(rightX, y, spokeThick, spokeLen, { isStatic: true, label: 'obstacle_spinner' });

  let angle = 0;
  const speed = params.speed || 0.03;

  return {
    id: `turbine_${x}_${y}`,
    type: 'turbine_cogs',
    bodies: [leftSpoke1, leftSpoke2, rightSpoke1, rightSpoke2],
    update: (time, delta, speedMult) => {
      angle += speed * (delta / 16.66) * speedMult;
      Matter.Body.setAngle(leftSpoke1, angle);
      Matter.Body.setAngle(leftSpoke2, angle + Math.PI / 2);
      Matter.Body.setAngle(rightSpoke1, -angle);
      Matter.Body.setAngle(rightSpoke2, -angle + Math.PI / 2);
    },
  };
}

/**
 * Creates Sweeper Bar (Horizontal traversing sweeper)
 */
export function createSweeperBarObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height, params = {} } = data;
  const barW = width * 0.32;
  const barH = 22;
  const range = width * 0.32;
  const speed = params.speed || 0.0022;

  const sweeper = Matter.Bodies.rectangle(x, y, barW, barH, {
    isStatic: true,
    restitution: 0.7,
    label: 'moving_gate',
  });

  return {
    id: `sweeper_${x}_${y}`,
    type: 'sweeper_bar',
    bodies: [sweeper],
    update: (time, delta, speedMult) => {
      const offsetX = Math.sin(time * speed * speedMult) * range;
      Matter.Body.setPosition(sweeper, {
        x: x + offsetX,
        y,
      });
    },
  };
}

/**
 * Creates Slingshot Bumper Field (Diamond & angled bumpers)
 */
export function createSlingshotBumpersObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  const { x, y, width, height } = data;
  const bumpers: Matter.Body[] = [];

  const centerBumper = Matter.Bodies.circle(x, y, 32, {
    isStatic: true,
    restitution: 1.5,
    label: 'bumper',
  });
  const leftBumper = Matter.Bodies.circle(x - width * 0.28, y - height * 0.2, 24, {
    isStatic: true,
    restitution: 1.5,
    label: 'bumper',
  });
  const rightBumper = Matter.Bodies.circle(x + width * 0.28, y - height * 0.2, 24, {
    isStatic: true,
    restitution: 1.5,
    label: 'bumper',
  });
  const bottomBumper = Matter.Bodies.circle(x, y + height * 0.3, 26, {
    isStatic: true,
    restitution: 1.5,
    label: 'bumper',
  });

  bumpers.push(centerBumper, leftBumper, rightBumper, bottomBumper);

  return {
    id: `slingshot_${x}_${y}`,
    type: 'slingshot_bumpers',
    bodies: bumpers,
    update: () => {},
  };
}

/**
 * Factory dispatcher for creating any obstacle type
 */
export function instantiateObstacle(
  data: LevelObstacleData,
  theme: ThemeConfig
): DynamicObstacle {
  switch (data.type) {
    case 'funnel':
      return createFunnelObstacle(data, theme);
    case 'rotating_cross':
      return createRotatingCrossObstacle(data, theme);
    case 'rotating_bars':
      return createRotatingBarsObstacle(data, theme);
    case 'pinball_bumpers':
      return createPinballBumpersObstacle(data, theme);
    case 'pegs_grid':
      return createPegsGridObstacle(data, theme);
    case 'moving_gates':
      return createMovingGatesObstacle(data, theme);
    case 'pendulum_hammers':
      return createPendulumHammersObstacle(data, theme);
    case 'slalom_slopes':
      return createSlalomSlopesObstacle(data, theme);
    case 'split_lanes':
      return createSplitLanesObstacle(data, theme);
    case 'spiral_drop':
      return createSpiralDropObstacle(data, theme);
    case 'vortex_flipper':
      return createVortexFlipperObstacle(data, theme);
    case 'pulsing_energy_gate':
      return createPulsingEnergyGateObstacle(data, theme);
    case 'zigzag_cascade':
      return createZigzagCascadeObstacle(data, theme);
    case 'turbine_cogs':
      return createTurbineCogsObstacle(data, theme);
    case 'sweeper_bar':
      return createSweeperBarObstacle(data, theme);
    case 'slingshot_bumpers':
      return createSlingshotBumpersObstacle(data, theme);
    default:
      return createPinballBumpersObstacle(data, theme);
  }
}
