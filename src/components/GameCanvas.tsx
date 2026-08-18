import React, { useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine';
import { getMarbleCanvas } from '../utils/flagRenderer';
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

  // Click on marble to track that country!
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

    // Pulsing Outer Glow
    const pulse = Math.sin(time * 0.005) * 6 + 12;
    ctx.shadowColor = theme.portalColor;
    ctx.shadowBlur = pulse;

    // Portal Frame Base
    const portalGrad = ctx.createLinearGradient(cx - pw / 2, cy, cx + pw / 2, cy);
    portalGrad.addColorStop(0, theme.portalColor);
    portalGrad.addColorStop(0.5, '#FFFFFF');
    portalGrad.addColorStop(1, theme.portalColor);

    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 16);
    ctx.fill();

    // Rotating Event Horizon Aura
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, pw * 0.45, ph * 0.4, time * 0.003, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#050510';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('QUALIFY PORTAL', cx, cy);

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
    const showNames = eng.showCountryNames || competitors.length <= 15;

    for (const comp of competitors) {
      if (comp.eliminated) continue;

      // 1. Motion Trail
      if (comp.trail.length > 1) {
        for (let i = 0; i < comp.trail.length; i++) {
          const t = comp.trail[i];
          ctx.fillStyle = `rgba(255, 255, 255, ${t.alpha * 0.25})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, comp.radius * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Pre-rendered 3D Marble Bitmap
      const marbleCanvas = getMarbleCanvas(comp.country, 64);
      const diameter = comp.radius * 2;

      ctx.save();
      ctx.translate(comp.x, comp.y);

      // Qualified glow or focus highlight
      if (comp.qualified) {
        ctx.shadowColor = theme.portalColor;
        ctx.shadowBlur = 16;
      } else if (focusCountry === comp.country.id) {
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 20;

        // Draw tracking chevron over focused country
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.moveTo(0, -comp.radius - 14);
        ctx.lineTo(-7, -comp.radius - 24);
        ctx.lineTo(7, -comp.radius - 24);
        ctx.closePath();
        ctx.fill();
      }

      ctx.drawImage(
        marbleCanvas,
        -comp.radius,
        -comp.radius,
        diameter,
        diameter
      );

      ctx.restore();

      // 3. Country Name Tag
      if (showNames && !comp.qualified) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        const text = comp.country.name;
        ctx.font = 'bold 11px sans-serif';
        const tw = ctx.measureText(text).width;

        ctx.fillRect(comp.x - tw / 2 - 4, comp.y - comp.radius - 18, tw + 8, 14);
        ctx.strokeRect(comp.x - tw / 2 - 4, comp.y - comp.radius - 18, tw + 8, 14);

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
      ctx.globalAlpha = p.alpha * 0.6;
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
      className="relative w-full h-full overflow-hidden select-none bg-black flex items-center justify-center cursor-pointer"
    >
      <canvas
        id="world-marble-canvas"
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-full block"
      />
    </div>
  );
};
