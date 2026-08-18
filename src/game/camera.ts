import { MarbleCompetitor } from '../types';

export class CinematicCamera {
  public x: number = 700;
  public y: number = 600;
  public targetX: number = 700;
  public targetY: number = 600;
  public zoom: number = 0.65;
  public targetZoom: number = 0.65;
  public userZoomMultiplier: number = 1.0;
  public isManualZoomActive: boolean = false;
  public shakeAmount: number = 0;

  private canvasWidth: number = 1920;
  private canvasHeight: number = 1080;
  private focusedCompetitorId: string | null = null;

  constructor() {}

  public resize(width: number, height: number) {
    this.canvasWidth = width;
    this.canvasHeight = height;
  }

  public setFocusCountry(countryId: string | null) {
    this.focusedCompetitorId = countryId;
  }

  public getFocusCountry(): string | null {
    return this.focusedCompetitorId;
  }

  public addScreenShake(amount: number) {
    // Canvas is kept rock-solid stable: no camera shake on screen
    this.shakeAmount = 0;
  }

  public adjustUserZoom(deltaFactor: number) {
    const next = Math.max(0.35, Math.min(2.8, this.userZoomMultiplier * deltaFactor));
    this.userZoomMultiplier = next;
    this.isManualZoomActive = Math.abs(this.userZoomMultiplier - 1.0) > 0.05;
  }

  public setUserZoomMultiplier(multiplier: number) {
    this.userZoomMultiplier = Math.max(0.35, Math.min(2.8, multiplier));
    this.isManualZoomActive = Math.abs(this.userZoomMultiplier - 1.0) > 0.05;
  }

  public resetUserZoom() {
    this.userZoomMultiplier = 1.0;
    this.isManualZoomActive = false;
  }

  /**
   * Updates camera position & zoom based on live competitor dynamics
   */
  public update(
    competitors: MarbleCompetitor[],
    arenaWidth: number,
    arenaHeight: number,
    delta: number,
    speedMult: number
  ) {
    const activeCompetitors = competitors.filter((c) => !c.qualified && !c.eliminated);

    // 1. If user selected a specific country to follow
    if (this.focusedCompetitorId) {
      const target = competitors.find((c) => c.country.id === this.focusedCompetitorId);
      if (target && !target.eliminated) {
        this.targetX = target.x;
        this.targetY = target.y;
        this.targetZoom = 1.35;
      } else {
        // Lost/eliminated, fallback to auto
        this.focusedCompetitorId = null;
      }
    }

    // 2. Auto Broadcast Tracking
    if (!this.focusedCompetitorId) {
      if (activeCompetitors.length === 0) {
        // Point towards exit portal
        this.targetX = arenaWidth / 2;
        this.targetY = arenaHeight - 200;
        this.targetZoom = 0.9;
      } else if (activeCompetitors.length === 1) {
        // Solo survivor finale!
        const solo = activeCompetitors[0];
        this.targetX = solo.x;
        this.targetY = solo.y;
        this.targetZoom = 1.45;
      } else if (activeCompetitors.length <= 4) {
        // Final few duels: tight tracking on leader & chaser
        let minY = Infinity;
        let maxY = -Infinity;
        let sumX = 0;
        let sumY = 0;

        for (const c of activeCompetitors) {
          sumX += c.x;
          sumY += c.y;
          if (c.y < minY) minY = c.y;
          if (c.y > maxY) maxY = c.y;
        }

        this.targetX = sumX / activeCompetitors.length;
        this.targetY = sumY / activeCompetitors.length;
        const spread = Math.max(200, maxY - minY);
        this.targetZoom = Math.min(1.3, Math.max(0.85, (this.canvasHeight * 0.55) / spread));
      } else {
        // High marble count: track center of mass of the lead 60% of pack
        const sortedByY = [...activeCompetitors].sort((a, b) => b.y - a.y);
        const topCount = Math.max(4, Math.floor(sortedByY.length * 0.6));
        const leadPack = sortedByY.slice(0, topCount);

        let sumX = 0;
        let sumY = 0;
        let minY = Infinity;
        let maxY = -Infinity;
        let minX = Infinity;
        let maxX = -Infinity;

        for (const c of leadPack) {
          sumX += c.x;
          sumY += c.y;
          if (c.x < minX) minX = c.x;
          if (c.x > maxX) maxX = c.x;
          if (c.y < minY) minY = c.y;
          if (c.y > maxY) maxY = c.y;
        }

        const avgX = sumX / leadPack.length;
        const avgY = sumY / leadPack.length;

        // Weight towards the leader
        const leader = sortedByY[0];
        this.targetX = avgX * 0.6 + leader.x * 0.4;
        this.targetY = avgY * 0.65 + leader.y * 0.35;

        // Scale zoom based on pack dispersion and mobile/desktop aspect ratio
        const isMobile = this.canvasWidth < this.canvasHeight || this.canvasWidth < 768;
        const spreadY = Math.max(380, maxY - minY + 220);
        const spreadX = Math.max(300, maxX - minX + 160);
        const baseZoom = activeCompetitors.length > 80 ? (isMobile ? 0.48 : 0.62) : activeCompetitors.length > 30 ? (isMobile ? 0.58 : 0.75) : (isMobile ? 0.75 : 0.95);
        const targetFitZoom = Math.min((this.canvasHeight * 0.65) / spreadY, (this.canvasWidth * 0.85) / spreadX);
        this.targetZoom = Math.min(baseZoom, Math.max(isMobile ? 0.42 : 0.55, targetFitZoom));
      }
    }

    // Apply user manual pinch / touch zoom multiplier
    const effectiveTargetZoom = this.targetZoom * this.userZoomMultiplier;

    // Clamp targets within arena bounds + padding
    this.targetX = Math.max(arenaWidth * 0.15, Math.min(arenaWidth * 0.85, this.targetX));
    this.targetY = Math.max(300, Math.min(arenaHeight - 200, this.targetY));

    // Smooth Lerp
    const lerpSpeed = 0.08 * (delta / 16.66);
    this.x += (this.targetX - this.x) * lerpSpeed;
    this.y += (this.targetY - this.y) * lerpSpeed;
    this.zoom += (effectiveTargetZoom - this.zoom) * (lerpSpeed * 0.8);

    // Screen Shake is zeroed out for perfectly stable canvas
    this.shakeAmount = 0;
  }

  /**
   * Applies camera transformation to 2D Canvas context (completely stable without shake)
   */
  public applyTransform(ctx: CanvasRenderingContext2D) {
    ctx.translate(this.canvasWidth / 2, this.canvasHeight / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
