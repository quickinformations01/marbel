import Matter from 'matter-js';
import { Country, LevelConfig, MarbleCompetitor } from '../types';
import { DynamicObstacle, instantiateObstacle } from './obstacles';
import { soundManager } from '../utils/audio';

export interface PhysicsEngineCallbacks {
  onMarbleQualify: (competitor: MarbleCompetitor) => void;
  onMarbleEliminate: (competitor: MarbleCompetitor) => void;
  onCollision: (bodyA: Matter.Body, bodyB: Matter.Body, speed: number) => void;
}

export class PhysicsWorld {
  private engine: Matter.Engine;
  private competitors: Map<number, MarbleCompetitor> = new Map();
  private dynamicObstacles: DynamicObstacle[] = [];
  private boundaryBodies: Matter.Body[] = [];
  private portalSensor: Matter.Body | null = null;
  private currentConfig: LevelConfig | null = null;
  private callbacks: PhysicsEngineCallbacks;
  private accumulatedTime: number = 0;
  private arenaBounds: { width: number; height: number } = { width: 1400, height: 2400 };

  constructor(callbacks: PhysicsEngineCallbacks) {
    this.callbacks = callbacks;
    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 0.22, scale: 0.001 },
      enableSleeping: false,
    });

    this.setupCollisionEvents();
  }

  private setupCollisionEvents() {
    Matter.Events.on(this.engine, 'collisionStart', (event) => {
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;

        // Check if one is a marble
        const isMarbleA = bodyA.label === 'marble';
        const isMarbleB = bodyB.label === 'marble';

        if (isMarbleA || isMarbleB) {
          const marbleBody = isMarbleA ? bodyA : bodyB;
          const otherBody = isMarbleA ? bodyB : bodyA;

          // Check if entered exit portal sensor (Winning Post)
          if (otherBody.label === 'portal_sensor') {
            const comp = this.competitors.get(marbleBody.id);
            if (comp && !comp.qualified && !comp.eliminated) {
              const currentRank = Array.from(this.competitors.values()).filter((c) => c.qualified).length + 1;
              comp.qualified = true;
              comp.finishRank = currentRank;
              comp.finishedAt = performance.now();

              if (currentRank === 1) {
                comp.isWinner = true;
                // High-energy celebratory bounce for 1st place winner!
                Matter.Body.setVelocity(marbleBody, { x: (Math.random() - 0.5) * 1.5, y: -7.5 });
                Matter.Body.setAngularVelocity(marbleBody, 0.15);
              } else {
                // Gentle podium landing hop for other qualifiers
                Matter.Body.setVelocity(marbleBody, { x: (Math.random() - 0.5) * 2, y: -4.2 });
              }

              soundManager.playQualifyChime();
              this.callbacks.onMarbleQualify(comp);
            }
            continue;
          }

          // Check bumper collision
          if (otherBody.label === 'bumper') {
            const relVel = Math.hypot(
              marbleBody.velocity.x - otherBody.velocity.x,
              marbleBody.velocity.y - otherBody.velocity.y
            );
            soundManager.playBumperBounce(Math.min(2.5, relVel * 0.15 + 0.5));
            
            // Give marble extra dynamic impulse away from bumper center
            const dx = marbleBody.position.x - otherBody.position.x;
            const dy = marbleBody.position.y - otherBody.position.y;
            const dist = Math.hypot(dx, dy) || 1;
            const kick = 0.007;
            Matter.Body.applyForce(marbleBody, marbleBody.position, {
              x: (dx / dist) * kick,
              y: (dy / dist) * kick,
            });
          } else if (otherBody.label === 'hammer_head' || otherBody.label === 'obstacle_motor') {
            soundManager.playHeavyThud();
          } else if (isMarbleA && isMarbleB) {
            const relVel = Math.hypot(
              bodyA.velocity.x - bodyB.velocity.x,
              bodyA.velocity.y - bodyB.velocity.y
            );
            if (relVel > 1.2) {
              soundManager.playMarbleClack(relVel);
            }
          }
        }
      }
    });
  }

  /**
   * Initializes or loads a new level course
   */
  public loadLevel(config: LevelConfig, survivors: Country[]): MarbleCompetitor[] {
    this.currentConfig = config;
    this.arenaBounds = { width: config.arenaWidth, height: config.arenaHeight };

    // Clear old physics bodies cleanly
    Matter.Composite.clear(this.engine.world, false, true);
    this.competitors.clear();
    this.dynamicObstacles = [];
    this.boundaryBodies = [];

    const wallThick = 60;
    const w = config.arenaWidth;
    const h = config.arenaHeight;

    // Outer Containment Walls
    const leftWall = Matter.Bodies.rectangle(-wallThick / 2, h / 2, wallThick, h + 200, {
      isStatic: true,
      restitution: 0.5,
      friction: 0.05,
      label: 'boundary_wall',
    });

    const rightWall = Matter.Bodies.rectangle(w + wallThick / 2, h / 2, wallThick, h + 200, {
      isStatic: true,
      restitution: 0.5,
      friction: 0.05,
      label: 'boundary_wall',
    });

    const topWall = Matter.Bodies.rectangle(w / 2, -wallThick / 2, w + 200, wallThick, {
      isStatic: true,
      label: 'boundary_wall',
    });

    // Bottom floor flanking the portal
    const portalW = config.exitPortal.width;
    const portalY = config.exitPortal.y;
    const leftFloorW = (w - portalW) / 2;

    const leftFloor = Matter.Bodies.rectangle(leftFloorW / 2, portalY + 20, leftFloorW, 40, {
      isStatic: true,
      restitution: 0.4,
      label: 'boundary_wall',
    });

    const rightFloor = Matter.Bodies.rectangle(w - leftFloorW / 2, portalY + 20, leftFloorW, 40, {
      isStatic: true,
      restitution: 0.4,
      label: 'boundary_wall',
    });

    // Portal Exit Sensor (Non-colliding trigger sensor)
    this.portalSensor = Matter.Bodies.rectangle(
      config.exitPortal.x,
      config.exitPortal.y + 15,
      portalW,
      config.exitPortal.height,
      {
        isStatic: true,
        isSensor: true,
        label: 'portal_sensor',
      }
    );

    this.boundaryBodies = [leftWall, rightWall, topWall, leftFloor, rightFloor, this.portalSensor];
    Matter.Composite.add(this.engine.world, this.boundaryBodies);

    // Instantiate dynamic procedural obstacles
    for (const obsData of config.obstacles) {
      const obs = instantiateObstacle(obsData, config.theme);
      this.dynamicObstacles.push(obs);
      Matter.Composite.add(this.engine.world, obs.bodies);
      if (obs.constraints) {
        Matter.Composite.add(this.engine.world, obs.constraints);
      }
    }

    // Spawn Country Marbles (Large, highly recognizable balls)
    const marbleList: MarbleCompetitor[] = [];
    const marbleRadius = survivors.length > 80 ? 32 : survivors.length > 30 ? 40 : survivors.length > 10 ? 50 : 60;

    // Grid dispersion in launch chute
    const cols = Math.min(12, Math.max(5, Math.floor(config.launchChute.width / (marbleRadius * 2.3))));
    const startX = config.launchChute.x - (cols * marbleRadius * 2.2) / 2;
    const startY = config.launchChute.y;

    // Shuffle starting grid order slightly for organic drops
    const shuffled = [...survivors].sort(() => Math.random() - 0.5);

    shuffled.forEach((country, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const jitterX = (Math.random() - 0.5) * 6;
      const jitterY = (Math.random() - 0.5) * 6;

      const px = startX + col * marbleRadius * 2.25 + (row % 2 === 1 ? marbleRadius * 1.12 : 0) + jitterX;
      const py = startY + row * marbleRadius * 2.1 + jitterY;

      const body = Matter.Bodies.circle(px, py, marbleRadius, {
        restitution: 0.55,
        friction: 0.015,
        frictionAir: 0.015,
        density: 0.0025,
        label: 'marble',
      });

      // Give gentle initial drop
      Matter.Body.setVelocity(body, {
        x: (Math.random() - 0.5) * 0.5,
        y: Math.random() * 0.15,
      });

      Matter.Composite.add(this.engine.world, body);

      const competitor: MarbleCompetitor = {
        country,
        bodyId: body.id,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        radius: marbleRadius,
        qualified: false,
        eliminated: false,
        finishedAt: null,
        finishRank: null,
        trail: [],
        highlighted: false,
        score: 0,
      };

      this.competitors.set(body.id, competitor);
      marbleList.push(competitor);
    });

    return marbleList;
  }

  /**
   * Physics Stepping with sub-stepping for extreme speed (1x, 2x, 4x, 8x)
   */
  public update(deltaMs: number, speedMult: number = 1.0) {
    if (!this.currentConfig) return;

    this.accumulatedTime += deltaMs * speedMult;

    // Substepping prevents tunneling at 2x, 4x, 8x
    const subSteps = Math.min(8, Math.max(1, speedMult));
    const stepDelta = (deltaMs * speedMult) / subSteps;

    for (let s = 0; s < subSteps; s++) {
      // Update dynamic motorized obstacles at calm pacing
      for (const obs of this.dynamicObstacles) {
        obs.update(this.accumulatedTime, stepDelta, 0.75);
      }

      // Step physics engine
      Matter.Engine.update(this.engine, stepDelta);

      // Boundary safety check & marble position sync
      for (const [bodyId, comp] of this.competitors.entries()) {
        if (comp.eliminated) continue;

        const body = this.engine.world.bodies.find((b) => b.id === bodyId);
        if (!body) continue;

        if (comp.qualified) {
          // Keep syncing qualified ball physics for joyful victory hop
          comp.x = body.position.x;
          comp.y = body.position.y;
          comp.vx = body.velocity.x;
          comp.vy = body.velocity.y;

          // If winner, apply rhythmic victory bounce physics if resting
          if (comp.isWinner && Math.abs(comp.vy) < 0.2 && comp.y > this.arenaBounds.height - 120) {
            Matter.Body.setVelocity(body, {
              x: (Math.random() - 0.5) * 0.3,
              y: -4.5,
            });
          }
          continue;
        }

        // Soft terminal velocity cap so falling speed stays slow, smooth and readable
        const maxVelY = 5.8;
        const maxVelX = 7.2;
        if (body.velocity.y > maxVelY) {
          Matter.Body.setVelocity(body, {
            x: Math.max(-maxVelX, Math.min(maxVelX, body.velocity.x)),
            y: maxVelY,
          });
        } else if (Math.abs(body.velocity.x) > maxVelX) {
          Matter.Body.setVelocity(body, {
            x: Math.sign(body.velocity.x) * maxVelX,
            y: body.velocity.y,
          });
        }

        comp.x = body.position.x;
        comp.y = body.position.y;
        comp.vx = body.velocity.x;
        comp.vy = body.velocity.y;

        // Add to motion trail
        if (s === 0 && (Math.abs(comp.vx) > 3 || Math.abs(comp.vy) > 3)) {
          comp.trail.unshift({ x: comp.x, y: comp.y, alpha: 0.6 });
          if (comp.trail.length > 8) comp.trail.pop();
        }

        // Check if fallen past bottom without qualifying (Elimination Pit)
        if (comp.y > this.arenaBounds.height + 60) {
          comp.eliminated = true;
          soundManager.playEliminationSound();
          this.callbacks.onMarbleEliminate(comp);
          Matter.Composite.remove(this.engine.world, body);
        }

        // Anti-stuck gentle nudge: if a ball is barely moving for too long in middle of level
        if (Math.abs(comp.vx) < 0.1 && Math.abs(comp.vy) < 0.1 && comp.y > 300 && comp.y < this.arenaBounds.height - 300) {
          Matter.Body.applyForce(body, body.position, {
            x: (Math.random() - 0.5) * 0.002,
            y: 0.001,
          });
        }
      }
    }

    // Fade motion trails
    for (const comp of this.competitors.values()) {
      for (const t of comp.trail) {
        t.alpha *= 0.85;
      }
    }
  }

  /**
   * Sudden Death Gravity Surge to push any lingering stuck balls
   */
  public applySuddenDeathSurge() {
    for (const [bodyId, comp] of this.competitors.entries()) {
      if (comp.qualified || comp.eliminated) continue;
      const body = this.engine.world.bodies.find((b) => b.id === bodyId);
      if (body) {
        Matter.Body.applyForce(body, body.position, {
          x: (this.arenaBounds.width / 2 - comp.x) * 0.0001,
          y: 0.005,
        });
      }
    }
  }

  public getObstacles(): DynamicObstacle[] {
    return this.dynamicObstacles;
  }

  public getCompetitors(): MarbleCompetitor[] {
    return Array.from(this.competitors.values());
  }

  public getBodies(): Matter.Body[] {
    return this.engine.world.bodies;
  }

  public cleanup() {
    Matter.Composite.clear(this.engine.world, false, true);
    this.competitors.clear();
    this.dynamicObstacles = [];
    this.boundaryBodies = [];
  }
}
