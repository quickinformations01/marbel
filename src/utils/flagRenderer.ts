import { Country } from '../types';

// In-memory cache for pre-rendered country marble bitmaps
const marbleCache = new Map<string, HTMLCanvasElement>();

/**
 * Draws a gorgeous 3D spherical country marble onto a dedicated canvas
 */
export function createMarbleTexture(country: Country, size: number = 192): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const radius = size / 2;
  const cx = radius;
  const cy = radius;

  // 1. Base Circular Clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
  ctx.clip();

  // 2. Draw Flag pattern inside
  drawFlagPattern(ctx, country, size);

  // 3. 3D Spherical Shading & Shadow (inner dark rim + sphere lighting)
  const sphereGrad = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    radius * 0.05,
    cx,
    cy,
    radius
  );
  sphereGrad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
  sphereGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.08)');
  sphereGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.22)');
  sphereGrad.addColorStop(1, 'rgba(0, 0, 0, 0.78)');

  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // 4. Glossy Specular Highlight on top-left
  const highlightGrad = ctx.createRadialGradient(
    cx - radius * 0.38,
    cy - radius * 0.38,
    0,
    cx - radius * 0.38,
    cy - radius * 0.38,
    radius * 0.52
  );
  highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  highlightGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.4)');
  highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = highlightGrad;
  ctx.beginPath();
  ctx.arc(cx - radius * 0.38, cy - radius * 0.38, radius * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 5. Crisp Outer Border Ring & Specular Rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = Math.max(2, size * 0.03);
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1.5, 0, Math.PI * 2);
  ctx.stroke();

  return canvas;
}

/**
 * Procedural flag drawing based on country colors and standard geometric layouts
 */
function drawFlagPattern(ctx: CanvasRenderingContext2D, country: Country, size: number) {
  const colors = country.flagColors;
  const numColors = colors.length;

  if (numColors === 1) {
    ctx.fillStyle = colors[0];
    ctx.fillRect(0, 0, size, size);
  } else if (numColors === 2) {
    // Check specific flag layouts: Japan, Switzerland, Turkey, Canada, Indonesia, Poland, etc.
    if (country.id === 'JP') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#BC002D';
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (country.id === 'CH') {
      ctx.fillStyle = '#D52B1E';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#FFFFFF';
      const armW = size * 0.18;
      const armL = size * 0.55;
      ctx.fillRect((size - armW) / 2, (size - armL) / 2, armW, armL);
      ctx.fillRect((size - armL) / 2, (size - armW) / 2, armL, armW);
    } else if (country.id === 'SE' || country.id === 'FI' || country.id === 'DK') {
      // Nordic Cross
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = colors[1];
      const crossW = size * 0.18;
      const crossX = size * 0.35;
      ctx.fillRect(crossX - crossW / 2, 0, crossW, size);
      ctx.fillRect(0, size / 2 - crossW / 2, size, crossW);
    } else if (country.id === 'PL' || country.id === 'ID' || country.id === 'MC' || country.id === 'UA') {
      // Horizontal bi-band
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, size, size / 2);
      ctx.fillStyle = colors[1];
      ctx.fillRect(0, size / 2, size, size / 2);
    } else {
      // Default 2-color horizontal split
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, size, size / 2);
      ctx.fillStyle = colors[1];
      ctx.fillRect(0, size / 2, size, size / 2);
    }
  } else if (numColors === 3) {
    // Check if vertical or horizontal tricolor
    const verticalTricolors = ['FR', 'IT', 'BE', 'RO', 'TD', 'IE', 'ML', 'GN', 'CI', 'NG'];
    if (verticalTricolors.includes(country.id)) {
      const colW = size / 3;
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, colW, size);
      ctx.fillStyle = colors[1];
      ctx.fillRect(colW, 0, colW, size);
      ctx.fillStyle = colors[2];
      ctx.fillRect(colW * 2, 0, colW, size);
    } else if (country.id === 'DE' || country.id === 'NL' || country.id === 'RU' || country.id === 'HU' || country.id === 'AM' || country.id === 'AT' || country.id === 'BG' || country.id === 'EE' || country.id === 'LT' || country.id === 'LU' || country.id === 'SI' || country.id === 'SK' || country.id === 'EG' || country.id === 'YE' || country.id === 'SY' || country.id === 'IQ') {
      // Horizontal tricolor
      const rowH = size / 3;
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, size, rowH);
      ctx.fillStyle = colors[1];
      ctx.fillRect(0, rowH, size, rowH);
      ctx.fillStyle = colors[2];
      ctx.fillRect(0, rowH * 2, size, rowH);
    } else if (country.id === 'NO' || country.id === 'IS') {
      // Nordic double cross
      ctx.fillStyle = colors[0];
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = colors[1];
      const w1 = size * 0.26;
      const x1 = size * 0.35;
      ctx.fillRect(x1 - w1 / 2, 0, w1, size);
      ctx.fillRect(0, size / 2 - w1 / 2, size, w1);
      ctx.fillStyle = colors[2];
      const w2 = size * 0.14;
      ctx.fillRect(x1 - w2 / 2, 0, w2, size);
      ctx.fillRect(0, size / 2 - w2 / 2, size, w2);
    } else if (country.id === 'CZ') {
      ctx.fillStyle = colors[0]; // white
      ctx.fillRect(0, 0, size, size / 2);
      ctx.fillStyle = colors[1]; // red
      ctx.fillRect(0, size / 2, size, size / 2);
      ctx.fillStyle = colors[2]; // blue triangle
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.5, size / 2);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();
    } else {
      // Default 3 horizontal stripes
      const h = size / 3;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = colors[i] || colors[0];
        ctx.fillRect(0, i * h, size, h);
      }
    }
  } else {
    // 4+ colors (like US, UK, South Africa, Brazil, etc.)
    if (country.id === 'BR') {
      ctx.fillStyle = colors[0]; // Green
      ctx.fillRect(0, 0, size, size);
      // Yellow Rhombus
      ctx.fillStyle = colors[1];
      ctx.beginPath();
      ctx.moveTo(size / 2, size * 0.15);
      ctx.lineTo(size * 0.85, size / 2);
      ctx.lineTo(size / 2, size * 0.85);
      ctx.lineTo(size * 0.15, size / 2);
      ctx.closePath();
      ctx.fill();
      // Blue Circle
      ctx.fillStyle = colors[2];
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (country.id === 'US' || country.id === 'MY' || country.id === 'LR') {
      // Stripes + Canton
      const stripeH = size / 7;
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 === 0 ? colors[0] : colors[1];
        ctx.fillRect(0, i * stripeH, size, stripeH);
      }
      ctx.fillStyle = colors[2] || '#002868';
      ctx.fillRect(0, 0, size * 0.45, size * 0.45);
    } else if (country.id === 'GB') {
      ctx.fillStyle = colors[0]; // Blue
      ctx.fillRect(0, 0, size, size);
      // White Diagonals
      ctx.strokeStyle = colors[1];
      ctx.lineWidth = size * 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size, size);
      ctx.moveTo(size, 0);
      ctx.lineTo(0, size);
      ctx.stroke();
      // Red Diagonals
      ctx.strokeStyle = colors[2];
      ctx.lineWidth = size * 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size, size);
      ctx.moveTo(size, 0);
      ctx.lineTo(0, size);
      ctx.stroke();
      // White Cross
      ctx.fillStyle = colors[1];
      ctx.fillRect(size * 0.38, 0, size * 0.24, size);
      ctx.fillRect(0, size * 0.38, size, size * 0.24);
      // Red Cross
      ctx.fillStyle = colors[2];
      ctx.fillRect(size * 0.42, 0, size * 0.16, size);
      ctx.fillRect(0, size * 0.42, size, size * 0.16);
    } else {
      // Multiple stripes fallback
      const h = size / numColors;
      for (let i = 0; i < numColors; i++) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(0, i * h, size, h);
      }
    }
  }

  // Draw High-Contrast Country ID Badge in center for instant recognition during broadcast
  ctx.save();
  const badgeW = size * 0.58;
  const badgeH = size * 0.32;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath();
  ctx.roundRect((size - badgeW) / 2, (size - badgeH) / 2, badgeW, badgeH, size * 0.08);
  ctx.fill();
  ctx.stroke();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(size * 0.22)}px 'Segoe UI', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(country.id, size / 2, size / 2 + 1);
  ctx.restore();
}

/**
 * Gets or creates the cached marble canvas
 */
export function getMarbleCanvas(country: Country, size: number = 192): HTMLCanvasElement {
  const key = `${country.id}_${size}`;
  if (!marbleCache.has(key)) {
    const canvas = createMarbleTexture(country, size);
    marbleCache.set(key, canvas);
  }
  return marbleCache.get(key)!;
}

/**
 * Draws a gorgeous, realistic animated waving country flag on a flagpole
 */
export function drawWavingFlag(
  ctx: CanvasRenderingContext2D,
  country: Country,
  poleX: number,
  poleY: number,
  flagWidth: number = 44,
  flagHeight: number = 28,
  time: number = 0,
  isWinner: boolean = false
): void {
  ctx.save();

  // 1. Flagpole (metallic golden pole for winner, polished chrome for standard)
  const poleLen = flagHeight * 1.85;
  const poleTopY = poleY - poleLen;
  
  ctx.strokeStyle = isWinner ? '#FFD700' : '#E2E8F0';
  ctx.lineWidth = isWinner ? 3.5 : 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(poleX, poleY);
  ctx.lineTo(poleX, poleTopY);
  ctx.stroke();

  // 2. Gold Finial Ball at top of pole
  ctx.fillStyle = '#FFD700';
  ctx.beginPath();
  ctx.arc(poleX, poleTopY - 2, isWinner ? 4.5 : 3, 0, Math.PI * 2);
  ctx.fill();

  // 3. Waving Cloth Flag Simulation
  const slices = 16;
  const sliceWidth = flagWidth / slices;
  const waveFreq = 0.006;
  const waveSpeed = 0.005;
  const waveAmp = isWinner ? 5.5 : 4.0;

  const colors = country.flagColors;
  const numColors = colors.length;

  for (let s = 0; s < slices; s++) {
    const x0 = poleX + s * sliceWidth;
    const x1 = poleX + (s + 1) * sliceWidth;

    // Sinusoidal wave offset for ripple
    const phase0 = (s / slices) * Math.PI * 2.2 - time * waveSpeed;
    const phase1 = ((s + 1) / slices) * Math.PI * 2.2 - time * waveSpeed;

    const yWave0 = Math.sin(phase0) * waveAmp * (0.3 + (s / slices) * 0.7);
    const yWave1 = Math.sin(phase1) * waveAmp * (0.3 + ((s + 1) / slices) * 0.7);

    // Light shading multiplier based on slope for realistic 3D silk folds
    const slope = Math.cos(phase0);
    const shade = 1.0 + slope * 0.18;

    for (let c = 0; c < numColors; c++) {
      const cFracTop = c / numColors;
      const cFracBottom = (c + 1) / numColors;

      const topY0 = poleTopY + cFracTop * flagHeight + yWave0;
      const botY0 = poleTopY + cFracBottom * flagHeight + yWave0;
      const topY1 = poleTopY + cFracTop * flagHeight + yWave1;
      const botY1 = poleTopY + cFracBottom * flagHeight + yWave1;

      ctx.fillStyle = colors[c];
      ctx.beginPath();
      ctx.moveTo(x0, topY0);
      ctx.lineTo(x1, topY1);
      ctx.lineTo(x1, botY1);
      ctx.lineTo(x0, botY0);
      ctx.closePath();
      ctx.fill();

      // Ripple shadow overlay
      ctx.fillStyle = slope > 0 ? `rgba(255, 255, 255, ${slope * 0.16})` : `rgba(0, 0, 0, ${-slope * 0.22})`;
      ctx.fill();
    }
  }

  // 4. Crisp Country Code Badge on Flag
  const midX = poleX + flagWidth * 0.45;
  const midY = poleTopY + flagHeight * 0.5 + Math.sin(-time * waveSpeed + 1.0) * waveAmp * 0.6;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(midX - 11, midY - 6.5, 22, 13);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold 9px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(country.id, midX, midY);

  ctx.restore();
}

/**
 * Preloads all 195 country marble textures
 */
export function preloadAllMarbles(countries: Country[], size: number = 128): void {
  for (const c of countries) {
    getMarbleCanvas(c, size);
  }
}
