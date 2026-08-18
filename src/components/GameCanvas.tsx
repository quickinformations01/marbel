import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine';
import { getMarbleCanvas, drawWavingFlag } from '../utils/flagRenderer';
import { ThemeConfig } from '../types';

interface GameCanvasProps {
  engine: GameEngine;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      if (!containerRef.current || !canvas) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      engine.camera.resize(rect.width, rect.height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    handleResize();

    // Render loop
    const render = (time: number) => {
      const delta = Math.min(time - lastTimeRef.current, 50);
      lastTimeRef.current = time;

      // Update engine
      engine.update(delta);

      // Render frame
      drawScene(ctx, canvas, engine, delta);

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      resizeObserver.disconnect();
    };
  }, [engine]);

  const initialTouchDistanceRef = useRef<number | null>(null);
  const initialZoomMultRef = useRef<number>(1.0);
  const lastTapTimeRef = useRef<number>(0);

  // Click / Tap on marble to track that country!
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !engine.currentConfig) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert screen coordinates to world coordinates via inverted camera transform
    const cam = engine.camera;
    const worldX = (clickX - rect.width / 2) / cam.zoom + cam.x;
    const worldY = (clickY - rect.height / 2) / cam.zoom + cam.y;

    // Find clicked marble
    const clicked = engine.activeCompetitors.find((c) => {
      if (c.eliminated) return false;
      const dist = Math.hypot(c.x - worldX, c.y - worldY);
      return dist <= c.radius * 2.2;
    });

    if (clicked) {
      if (engine.camera.getFocusCountry() === clicked.country.id) {
        engine.setFocusCountry(null); // Toggle off
      } else {
        engine.setFocusCountry(clicked.country.id);
      }
    } else {
      engine.setFocusCountry(null);
    }
  };

  // Touch Pinch-to-Zoom handling for mobile
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      initialTouchDistanceRef.current = dist;
      initialZoomMultRef.current = engine.camera.userZoomMultiplier;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && initialTouchDistanceRef.current !== null) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const ratio = dist / Math.max(1, initialTouchDistanceRef.current);
      engine.camera.setUserZoomMultiplier(initialZoomMultRef.current * ratio);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length < 2) {
      initialTouchDistanceRef.current = null;
    }

    // Double tap detector to reset zoom on touch
    if (e.changedTouches.length === 1 && e.touches.length === 0) {
      const now = performance.now();
      if (now - lastTapTimeRef.current < 320) {
        engine.camera.resetUserZoom();
        engine.setFocusCountry(null);
      }
      lastTapTimeRef.current = now;
    }
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    engine.camera.adjustUserZoom(factor);
  };

  /**
   * Main Drawing Pipeline
   */
  const drawScene = (
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    eng: GameEngine,
    delta: number
  ) => {
    const config = eng.currentConfig;
    const theme = config?.theme || {
      id: 'world',
      name: 'World',
      bgGradient: ['#0B1B2B', '#0E2E3B', '#114B3E'],
      wallColor: '#1A4D59',
      wallBorder: '#38D9A9',
      accentColor: '#38D9A9',
      secondaryAccent: '#4DABF7',
      obstacleColor: '#1F5A68',
      obstacleBorder: '#63E6BE',
      hazardColor: '#FF6B6B',
      bumperGlow: '#20C997',
      particleColor: '#63E6BE',
      portalColor: '#20C997',
      gridColor: 'rgba(56, 217, 169, 0.08)',
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = canvas.width / dpr;
    const cssHeight = canvas.height / dpr;

    // 1. Clear Screen with Background Gradient
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, cssHeight);
    bgGrad.addColorStop(0, theme.bgGradient[0]);
    bgGrad.addColorStop(0.5, theme.bgGradient[1]);
    bgGrad.addColorStop(1, theme.bgGradient[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Subtle background grid
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 1;
    const gridSize = 48;
    ctx.beginPath();
    for (let x = 0; x < cssWidth; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssHeight);
    }
    for (let y = 0; y < cssHeight; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(cssWidth, y);
    }
    ctx.stroke();

    // 2. Apply Camera World Transform
    eng.camera.applyTransform(ctx);

    if (config) {
      // 3. Draw Arena Outer Boundaries
      drawArenaBounds(ctx, config, theme);

      // 4. Draw Qualification Exit Portal Vortex
      drawExitPortal(ctx, config, theme, performance.now());

      // 5. Draw Dynamic Obstacles
      drawObstacles(ctx, eng, theme);

      // 6. Draw Country Marbles
      drawMarbles(ctx, eng, theme);

      // 7. Update & Draw Ambient Particles
      drawParticles(ctx, theme, delta);
    }

    ctx.restore();
  };

  const drawArenaBounds = (ctx: CanvasRenderingContext2D, config: any, theme: ThemeConfig) => {
    const w = config.arenaWidth;
    const h = config.arenaHeight;

    // Arena Background Area
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(0, 0, w, h);

    // Outer Boundaries Glow & Border
    ctx.strokeStyle = theme.wallBorder;
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, w, h);

    // Launch Chute Header
    ctx.fillStyle = theme.wallColor;
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = theme.accentColor;
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`START ZONE`, w / 2, 28);
  };

  const drawExitPortal = (
    ctx: CanvasRenderingContext2D,
    config: any,
    theme: ThemeConfig,
    time: number
  ) => {
    const portal = config.exitPortal;
    const cx = portal.x;
    const cy = portal.y;
    const pw = portal.width;
    const ph = portal.height;

    ctx.save();

    // 1. Grand Winning Post Archway / Gate Towers
    const postHeight = 110;
    const postWidth = 26;
    const leftX = cx - pw / 2 - postWidth / 2;
    const rightX = cx + pw / 2 + postWidth / 2;
    const archTopY = cy - postHeight;

    // Left Goal Post Pillar (Checkered / Golden Metallic)
    const leftGrad = ctx.createLinearGradient(leftX - postWidth / 2, 0, leftX + postWidth / 2, 0);
    leftGrad.addColorStop(0, '#B8860B');
    leftGrad.addColorStop(0.5, '#FFDF00');
    leftGrad.addColorStop(1, '#8B6508');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(leftX - postWidth / 2, archTopY, postWidth, postHeight + 25);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(leftX - postWidth / 2, archTopY, postWidth, postHeight + 25);

    // Right Goal Post Pillar
    const rightGrad = ctx.createLinearGradient(rightX - postWidth / 2, 0, rightX + postWidth / 2, 0);
    rightGrad.addColorStop(0, '#B8860B');
    rightGrad.addColorStop(0.5, '#FFDF00');
    rightGrad.addColorStop(1, '#8B6508');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(rightX - postWidth / 2, archTopY, postWidth, postHeight + 25);
    ctx.strokeRect(rightX - postWidth / 2, archTopY, postWidth, postHeight + 25);

    // Beacon Globes on top of twin pillars
    const beaconPulse = Math.sin(time * 0.008) * 4 + 10;
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = beaconPulse;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(leftX, archTopY, 14, 0, Math.PI * 2);
    ctx.arc(rightX, archTopY, 14, 0, Math.PI * 2);
    ctx.fill();

    // 2. Cross-Arch Banner: "★ WINNING POST • 1ST WINS ★"
    const bannerH = 34;
    const bannerY = archTopY + 12;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#000000';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(leftX, bannerY, rightX - leftX, bannerH);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(leftX, bannerY, rightX - leftX, bannerH);

    // Animated marquee dots on the banner
    const dotCount = 10;
    for (let d = 0; d < dotCount; d++) {
      const dx = leftX + 16 + (d * (rightX - leftX - 32)) / (dotCount - 1);
      const isLit = Math.floor((time * 0.004 + d) % dotCount) === 0;
      ctx.fillStyle = isLit ? '#FFDF00' : '#475569';
      ctx.beginPath();
      ctx.arc(dx, bannerY + 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#FFD700';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ WINNING POST • 1ST ADVANCES ★', cx, bannerY + bannerH / 2 + 2);

    // 3. Illuminated Laser Finish Tape / Gate
    const laserPulse = Math.sin(time * 0.01) * 0.2 + 0.8;
    ctx.shadowColor = theme.portalColor;
    ctx.shadowBlur = 20 * laserPulse;

    const portalGrad = ctx.createLinearGradient(cx - pw / 2, cy, cx + pw / 2, cy);
    portalGrad.addColorStop(0, 'rgba(255, 215, 0, 0.3)');
    portalGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
    portalGrad.addColorStop(1, 'rgba(255, 215, 0, 0.3)');

    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 12);
    ctx.fill();

    // Checkered Racing Finish Line Tape
    const checkW = 16;
    const checkH = 10;
    const numChecks = Math.floor(pw / checkW);
    for (let i = 0; i < numChecks; i++) {
      ctx.fillStyle = (i + Math.floor(time * 0.003)) % 2 === 0 ? '#FFFFFF' : '#000000';
      ctx.fillRect(cx - pw / 2 + i * checkW, cy - 5, checkW, checkH);
    }

    // "FINISH LINE" floating tag
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#000000';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('FINISH LINE', cx, cy + ph / 2 + 14);

    ctx.restore();
  };

  const drawObstacles = (ctx: CanvasRenderingContext2D, eng: GameEngine, theme: ThemeConfig) => {
    const obstacles = eng.physics.getObstacles();

    for (const obs of obstacles) {
      if (obs.render) {
        obs.render(ctx, theme);
      }

      for (const body of obs.bodies) {
        if (body.label === 'wall' || body.label === 'boundary_wall') {
          ctx.save();
          ctx.fillStyle = theme.wallColor;
          ctx.strokeStyle = theme.wallBorder;
          ctx.lineWidth = 3;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (body.label === 'bumper') {
          ctx.save();
          ctx.shadowColor = theme.bumperGlow;
          ctx.shadowBlur = 14;
          ctx.fillStyle = theme.obstacleColor;
          ctx.strokeStyle = theme.bumperGlow;
          ctx.lineWidth = 4;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();

          // Center bumper core
          ctx.fillStyle = theme.secondaryAccent;
          ctx.beginPath();
          ctx.arc(body.position.x, body.position.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (body.label === 'peg' || body.label === 'spiral_post') {
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = theme.obstacleBorder;
          ctx.lineWidth = 2.5;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (body.label === 'obstacle_spinner' || body.label === 'moving_gate' || body.label === 'lane_divider' || body.label === 'slalom_ramp') {
          ctx.save();
          ctx.fillStyle = theme.obstacleColor;
          ctx.strokeStyle = theme.obstacleBorder;
          ctx.lineWidth = 3;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (body.label === 'obstacle_hub') {
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = theme.obstacleBorder;
          ctx.lineWidth = 3;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (body.label === 'hammer_head') {
          ctx.save();
          ctx.fillStyle = '#E63946';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          drawBodyPath(ctx, body);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  };

  const drawBodyPath = (ctx: CanvasRenderingContext2D, body: Matter.Body) => {
    ctx.beginPath();
    const vertices = body.vertices;
    if (vertices && vertices.length > 0) {
      ctx.moveTo(vertices[0].x, vertices[0].y);
      for (let i = 1; i < vertices.length; i++) {
        ctx.lineTo(vertices[i].x, vertices[i].y);
      }
      ctx.closePath();
    }
  };

  const drawMarbles = (ctx: CanvasRenderingContext2D, eng: GameEngine, theme: ThemeConfig) => {
    const competitors = eng.activeCompetitors;
    const focusCountry = eng.camera.getFocusCountry();
    const showNames = eng.showCountryNames || competitors.length <= 25;
    const time = performance.now();

    // Identify current leader in pack (highest Y coordinate)
    let leadMarble: any = null;
    let maxLeadY = -1;
    for (const c of competitors) {
      if (!c.eliminated && !c.qualified && c.y > maxLeadY) {
        maxLeadY = c.y;
        leadMarble = c;
      }
    }

    for (const comp of competitors) {
      if (comp.eliminated) continue;

      // 1. Dynamic Motion Trail
      if (comp.trail.length > 1) {
        for (let i = 0; i < comp.trail.length; i++) {
          const t = comp.trail[i];
          ctx.fillStyle = `rgba(255, 255, 255, ${t.alpha * 0.28})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, comp.radius * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Pre-rendered High-Res 3D Marble Bitmap
      const marbleCanvas = getMarbleCanvas(comp.country, 192);
      const diameter = comp.radius * 2;

      ctx.save();
      ctx.translate(comp.x, comp.y);

      // Is this marble the Level Winner?
      const isWinner = comp.isWinner || (comp.qualified && comp.finishRank === 1);

      if (isWinner) {
        // Energetic victory bounce squash & stretch + grand winner size boost
        const bounceSquash = 1.0 + Math.sin(time * 0.014) * 0.12;
        const winScale = 1.4;
        ctx.scale((2.0 - bounceSquash) * winScale, bounceSquash * winScale);

        // Golden Victory Aura & Pulsing Halo Rings
        const auraPulse = Math.sin(time * 0.008) * 10 + 28;
        ctx.shadowColor = '#FFDF00';
        ctx.shadowBlur = auraPulse;

        // Radiating victory shockwave ring
        const ringRad = comp.radius * winScale + ((time * 0.05) % (comp.radius * 2.2));
        const ringAlpha = Math.max(0, 1 - (ringRad - comp.radius * winScale) / (comp.radius * 2.2));
        ctx.strokeStyle = `rgba(255, 223, 0, ${ringAlpha})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringRad, 0, Math.PI * 2);
        ctx.stroke();
      } else if (comp.qualified) {
        ctx.shadowColor = theme.portalColor;
        ctx.shadowBlur = 18;
      } else if (focusCountry === comp.country.id) {
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 22;

        // Tracking Chevron over focused country
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(0, -comp.radius - 14);
        ctx.lineTo(-9, -comp.radius - 26);
        ctx.lineTo(9, -comp.radius - 26);
        ctx.closePath();
        ctx.fill();
      } else if (leadMarble && leadMarble.country.id === comp.country.id && competitors.length > 5) {
        // Golden aura for race leader
        ctx.shadowColor = '#F59E0B';
        ctx.shadowBlur = 16;
      }

      ctx.drawImage(
        marbleCanvas,
        -comp.radius,
        -comp.radius,
        diameter,
        diameter
      );

      ctx.restore();

      // 3. WINNER SPECIAL: Waving National Flag & Golden Victory Crown!
      if (isWinner) {
        // Draw Animated Realistic Waving Silk Flag
        const flagW = Math.max(52, comp.radius * 1.5);
        const flagH = Math.max(32, comp.radius * 0.9);
        drawWavingFlag(
          ctx,
          comp.country,
          comp.x + comp.radius * 0.65,
          comp.y - comp.radius * 0.75,
          flagW,
          flagH,
          time,
          true
        );

        // Draw Golden Champion Crown on Winner
        ctx.save();
        ctx.translate(comp.x, comp.y - comp.radius - 16 + Math.sin(time * 0.008) * 4);
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 10;
        
        // Crown Base
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(-16, 4);
        ctx.lineTo(16, 4);
        ctx.lineTo(20, -14);
        ctx.lineTo(9, -6);
        ctx.lineTo(0, -18);
        ctx.lineTo(-9, -6);
        ctx.lineTo(-20, -14);
        ctx.closePath();
        ctx.fill();

        // Crown Jewels
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(0, -10, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.arc(-11, -4, 2.5, 0, Math.PI * 2);
        ctx.arc(11, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // "1ST PLACE WINNER" Banner
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 1.5;
        const winText = `🏆 1ST PLACE WINNER!`;
        ctx.font = 'bold 11px sans-serif';
        const wtw = ctx.measureText(winText).width;
        ctx.fillRect(-wtw / 2 - 6, 12, wtw + 12, 18);
        ctx.strokeRect(-wtw / 2 - 6, 12, wtw + 12, 18);
        ctx.fillStyle = '#FFD700';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(winText, 0, 21);
        ctx.restore();
      } else if (comp.qualified) {
        // Qualified Ribbon Badge
        ctx.save();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        const qText = `QUALIFIED #${comp.finishRank || '✓'}`;
        ctx.font = 'bold 10px sans-serif';
        const qtw = ctx.measureText(qText).width;
        ctx.fillRect(comp.x - qtw / 2 - 5, comp.y - comp.radius - 18, qtw + 10, 16);
        ctx.strokeRect(comp.x - qtw / 2 - 5, comp.y - comp.radius - 18, qtw + 10, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(qText, comp.x, comp.y - comp.radius - 10);
        ctx.restore();
      } else if (leadMarble && leadMarble.country.id === comp.country.id && competitors.length <= 15) {
        // Racing leader mini waving pennant
        drawWavingFlag(
          ctx,
          comp.country,
          comp.x + comp.radius * 0.6,
          comp.y - comp.radius * 0.6,
          36,
          22,
          time,
          false
        );
      }

      // 4. Country Name Tag
      if (showNames && !comp.qualified && !isWinner) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1.2;
        const text = `${comp.country.id} • ${comp.country.name}`;
        ctx.font = 'bold 12px sans-serif';
        const tw = ctx.measureText(text).width;

        ctx.fillRect(comp.x - tw / 2 - 6, comp.y - comp.radius - 20, tw + 12, 17);
        ctx.strokeRect(comp.x - tw / 2 - 6, comp.y - comp.radius - 20, tw + 12, 17);

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, comp.x, comp.y - comp.radius - 11);
        ctx.restore();
      }
    }
  };

  const drawParticles = (ctx: CanvasRenderingContext2D, theme: ThemeConfig, delta: number) => {
    const particles = particlesRef.current;

    // If level is complete or champion crowned, spawn celebration gold/colored confetti
    const isCelebrating = engine.levelWinner !== null || engine.tournamentWinner !== null;
    if (isCelebrating && particles.length < 90 && Math.random() > 0.3) {
      const confColors = ['#FFD700', '#FF4500', '#00E5FF', '#76FF03', '#FF007F', '#FFFFFF', '#FFDF00'];
      particles.push({
        x: engine.currentLevelConfig ? engine.currentLevelConfig.exitPortal.x + (Math.random() - 0.5) * 350 : 700 + (Math.random() - 0.5) * 400,
        y: engine.currentLevelConfig ? engine.currentLevelConfig.exitPortal.y - Math.random() * 80 : 800,
        vx: (Math.random() - 0.5) * 6,
        vy: -3 - Math.random() * 5,
        color: confColors[Math.floor(Math.random() * confColors.length)],
        size: 3 + Math.random() * 4,
        alpha: 1.0,
        life: 0,
        maxLife: 100 + Math.random() * 60,
      });
    }

    // Spawn subtle ambient floating embers/dust
    if (particles.length < 35 && Math.random() > 0.4) {
      particles.push({
        x: Math.random() * 1400,
        y: Math.random() * 2000,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -0.5 - Math.random() * 0.8,
        color: theme.particleColor,
        size: 2 + Math.random() * 3,
        alpha: 0.8,
        life: 0,
        maxLife: 150 + Math.random() * 100,
      });
    }

    // Update and draw
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += delta / 16.66;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }

      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * 0.75;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  };

  return (
    <div
      id="game-canvas-container"
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none bg-black flex items-center justify-center cursor-pointer touch-none"
    >
      <canvas
        id="world-marble-canvas"
        ref={canvasRef}
        onClick={handleCanvasClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        className="w-full h-full block touch-none"
      />
    </div>
  );
};
